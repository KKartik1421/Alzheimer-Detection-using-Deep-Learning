import io
import os
import json
import glob
import zipfile
from flask import Flask, abort, render_template, jsonify, request, send_file
import numpy as np
import pandas as pd
import scipy.signal as signal
import torch
from werkzeug.exceptions import HTTPException

from data_provider.uea import normalize_batch_ts
from engine_loader import EngineBay, predict_clips
import eeg_import

app = Flask(__name__, template_folder='templates', static_folder='static')
app.config['TEMPLATES_AUTO_RELOAD'] = True
app.jinja_env.auto_reload = True
app.config['MAX_CONTENT_LENGTH'] = 310 * 1024 * 1024  # just above the portal's 300 MB EEG limit

# Base paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# The repository stores X.dat in parts (GitHub's 100 MB file limit); join them on first start.
from prepare_data import ensure_apava_data
ensure_apava_data()

CHECKPOINT_DIR = os.path.join(BASE_DIR, 'checkpoints')
SAMPLE_DIR = os.path.join(BASE_DIR, 'sample_custom_datasets')
os.makedirs(SAMPLE_DIR, exist_ok=True)

# The AI model and its dataset. A new one can be put in the engine/ folder while the app runs,
# so each request takes engine_bay.current() once and uses only that.
engine_bay = EngineBay()

CHANNEL_NAMES = eeg_import.MODEL_CHANNELS

# Standard 10-20 2D coordinates normalized to [-1, 1] for topomap with brain lobes
ELECTRODE_COORDS_2D = {
    'Fp1': {'x': -0.30, 'y':  0.78, 'region': 'Pre-Frontal', 'lobe': 'Frontal', 'color': '#00f0ff'},
    'Fp2': {'x':  0.30, 'y':  0.78, 'region': 'Pre-Frontal', 'lobe': 'Frontal', 'color': '#00f0ff'},
    'F7':  {'x': -0.72, 'y':  0.42, 'region': 'Anterior Temporal', 'lobe': 'Temporal', 'color': '#f59e0b'},
    'F3':  {'x': -0.38, 'y':  0.42, 'region': 'Frontal Left', 'lobe': 'Frontal', 'color': '#00f0ff'},
    'F4':  {'x':  0.38, 'y':  0.42, 'region': 'Frontal Right', 'lobe': 'Frontal', 'color': '#00f0ff'},
    'F8':  {'x':  0.72, 'y':  0.42, 'region': 'Anterior Temporal', 'lobe': 'Temporal', 'color': '#f59e0b'},
    'T7':  {'x': -0.82, 'y':  0.00, 'region': 'Mid Temporal Left', 'lobe': 'Temporal', 'color': '#f59e0b'},
    'C3':  {'x': -0.38, 'y':  0.00, 'region': 'Central Left', 'lobe': 'Central', 'color': '#3b82f6'},
    'C4':  {'x':  0.38, 'y':  0.00, 'region': 'Central Right', 'lobe': 'Central', 'color': '#3b82f6'},
    'T8':  {'x':  0.82, 'y':  0.00, 'region': 'Mid Temporal Right', 'lobe': 'Temporal', 'color': '#f59e0b'},
    'P7':  {'x': -0.72, 'y': -0.42, 'region': 'Posterior Temporal Left', 'lobe': 'Temporal', 'color': '#f59e0b'},
    'P3':  {'x': -0.38, 'y': -0.42, 'region': 'Parietal Left', 'lobe': 'Parietal', 'color': '#a855f7'},
    'P4':  {'x':  0.38, 'y': -0.42, 'region': 'Parietal Right', 'lobe': 'Parietal', 'color': '#a855f7'},
    'P8':  {'x':  0.72, 'y': -0.42, 'region': 'Posterior Temporal Right', 'lobe': 'Temporal', 'color': '#f59e0b'},
    'O1':  {'x': -0.30, 'y': -0.78, 'region': 'Occipital Left', 'lobe': 'Occipital', 'color': '#f43f5e'},
    'O2':  {'x':  0.30, 'y': -0.78, 'region': 'Occipital Right', 'lobe': 'Occipital', 'color': '#f43f5e'},
}

def compute_spectral_features(raw_sample, fs=200.0):
    """
    Compute neurophysiological EEG biomarkers from 16-channel array of shape (T, 16),
    or (N, T, 16) for several clips (their spectra are averaged):
    - Theta band (4-8 Hz) vs Alpha band (8-12 Hz) ratio (TAR)
    - Slowing Factor: (Delta + Theta) / (Alpha + Beta)
    - Dominant posterior rhythm: the strongest frequency within 4-13 Hz (outside that
      range slow drift and mains hum always win)
    - Share of the 0.5-30 Hz power in each band
    - Parietal-Temporal TAR (primary Alzheimer's marker)
    """
    try:
        raw_sample = np.asarray(raw_sample)
        n_samples = raw_sample.shape[-2]
        nperseg = min(n_samples, int(fs * 0.8))
        if nperseg < 32:
            nperseg = n_samples
        freqs, psd = signal.welch(raw_sample, fs=fs, nperseg=nperseg, axis=-2)
        if psd.ndim == 3:
            psd = psd.mean(axis=0)
        if not np.isfinite(psd).all() or not (psd.sum(axis=0) > 0).any():
            raise ValueError('no usable signal')

        delta_m = (freqs >= 0.5) & (freqs < 4.0)
        theta_m = (freqs >= 4.0) & (freqs < 8.0)
        alpha_m = (freqs >= 8.0) & (freqs < 12.0)
        beta_m  = (freqs >= 12.0) & (freqs < 30.0)
        
        delta_p = np.mean(psd[delta_m], axis=0) if np.any(delta_m) else np.zeros(16)
        theta_p = np.mean(psd[theta_m], axis=0) if np.any(theta_m) else np.zeros(16)
        alpha_p = np.mean(psd[alpha_m], axis=0) if np.any(alpha_m) else np.zeros(16)
        beta_p  = np.mean(psd[beta_m], axis=0)  if np.any(beta_m)  else np.zeros(16)
        
        # Tiny floor relative to the signal, so the ratios don't depend on the units
        eps = 1e-9 * float(psd.max())
        tar_channels = (theta_p / (alpha_p + eps)).tolist()
        avg_tar = float(np.mean(tar_channels))
        
        pt_indices = [CHANNEL_NAMES.index(c) for c in ['P3', 'P4', 'T7', 'T8'] if c in CHANNEL_NAMES]
        pt_tar = float(np.mean([tar_channels[i] for i in pt_indices])) if pt_indices else avg_tar
        
        slowing_index = float(np.mean((delta_p + theta_p) / (alpha_p + beta_p + eps)))
        
        post_indices = [CHANNEL_NAMES.index(c) for c in ['O1', 'O2', 'P3', 'P4'] if c in CHANNEL_NAMES]
        post_psd = np.mean(psd[:, post_indices], axis=1) if post_indices else np.mean(psd, axis=1)
        rhythm = (freqs >= 4.0) & (freqs <= 13.0)
        dom_freq = float(freqs[rhythm][np.argmax(post_psd[rhythm])])

        band_sums = {name: float(psd[m].sum()) for name, m in
                     (('delta', delta_m), ('theta', theta_m), ('alpha', alpha_m), ('beta', beta_m))}
        band_total = sum(band_sums.values()) or 1.0

        return {
            'avg_tar': round(avg_tar, 2),
            'pt_tar': round(pt_tar, 2),
            'slowing_index': round(slowing_index, 2),
            'dominant_frequency_hz': round(dom_freq, 1),
            'tar_interpretation': 'Pathological Slowing (AD Marker)' if avg_tar >= 1.3 else ('Borderline Rhythms' if avg_tar >= 0.9 else 'Normal Rhythms (Healthy)'),
            'tar_channels': {CHANNEL_NAMES[i]: round(tar_channels[i], 2) for i in range(len(CHANNEL_NAMES))},
            'band_power': {name: round(v / band_total, 3) for name, v in band_sums.items()}
        }
    except Exception:
        # Never invent normal-looking values: the pages show a dash for null
        return {
            'avg_tar': None,
            'pt_tar': None,
            'slowing_index': None,
            'dominant_frequency_hz': None,
            'tar_interpretation': None,
            'tar_channels': {},
            'band_power': None
        }

@app.after_request
def add_header(response):
    if request.path.startswith('/static/'):
        response.headers['Cache-Control'] = 'no-cache'  # keep a copy, but check it is still current (304)
    else:
        response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate, max-age=0'
        response.headers['Pragma'] = 'no-cache'
        response.headers['Expires'] = '0'
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['X-Frame-Options'] = 'SAMEORIGIN'
    response.headers['Referrer-Policy'] = 'same-origin'
    return response

@app.errorhandler(HTTPException)
def api_http_error(e):
    """API errors as JSON, so the pages can always show a message."""
    if not request.path.startswith('/api/'):
        return e
    messages = {404: 'Not found.', 413: 'File is too large (limit 300 MB).', 500: 'Something went wrong on the server.'}
    return jsonify({'success': False, 'error': messages.get(e.code, e.description)}), e.code

def json_body():
    """The request's JSON object; anything else counts as empty."""
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}

def int_param(source, key, default):
    try:
        return int(source.get(key, default))
    except (TypeError, ValueError):
        abort(400, description=f'{key} must be a whole number.')

# Public website pages. Each one renders the shared shell (site.html) plus
# its own page script in static/site/<page>.jsx; they open in the same tab.
SITE_PAGES = {
    'home': 'Home',
    'workflow': 'Workflow',
    'architecture': 'Architecture',
    'engine': 'AI Engine',
    'contact': 'Feedback & Contact',
    'login': 'Log in',
    'account': 'Password & account',
    'dashboard': 'Dashboard',
}

# Extra page scripts loaded (in order) before the page's own script
SITE_PAGE_SCRIPTS = {
    'dashboard': ['portal_common', 'doctor', 'patient', 'developer', 'researcher'],
    'login': ['portal_common'],
    'account': ['portal_common'],
}

@app.context_processor
def engine_for_pages():
    """engine_watch.js compares this with the running engine and refreshes the page after a change."""
    return {'engine_id': engine_bay.current().id}

def render_site_page(page):
    scripts = SITE_PAGE_SCRIPTS.get(page, []) + [page]
    return render_template('site.html', page=page, page_title=SITE_PAGES[page], scripts=scripts)

@app.route('/')
def index():
    return render_site_page('home')

@app.route('/workflow')
def workflow_page():
    return render_site_page('workflow')

@app.route('/architecture')
def architecture_page():
    return render_site_page('architecture')

@app.route('/engine')
def engine_page():
    return render_site_page('engine')

@app.route('/contact')
def contact_page():
    return render_site_page('contact')

@app.route('/login')
def login_page():
    return render_site_page('login')

@app.route('/account')
def account_page():
    return render_site_page('account')

@app.route('/dashboard')
def dashboard_page():
    return render_site_page('dashboard')

@app.route('/diagnostic')
@app.route('/studio')
def diagnostic():
    return render_template('diagnostic.html')

@app.route('/api/status', methods=['GET'])
def get_status():
    engine = engine_bay.current()
    available_ckpts = [
        os.path.relpath(p, BASE_DIR)
        for p in glob.glob(os.path.join(CHECKPOINT_DIR, '**', 'checkpoint.pth'), recursive=True)
    ]
    return jsonify({
        'model_loaded': engine.model is not None,
        'model_meta': engine.meta,
        'engine': engine_bay.status(),
        'available_checkpoints': available_ckpts,
        'dataset_available': engine.data is not None,
        'channels': CHANNEL_NAMES,
        'electrodes_2d': ELECTRODE_COORDS_2D
    })

@app.route('/api/engine', methods=['GET'])
def get_engine():
    """Which engine is running and what the engine/ folder holds (asked every few seconds by open pages)."""
    return jsonify(engine_bay.status())

# Everything train_engine.py needs on another machine, and nothing else (no accounts, no data)
TRAINING_CODE = ('run.py', 'train_engine.py', 'engine_loader.py', 'eeg_import.py', 'prepare_data.py', 'requirements.txt',
                 'data_provider', 'exp', 'layers', 'models', 'utils')

@app.route('/api/engine/code.zip', methods=['GET'])
def download_training_code():
    """The training code as one small file, to upload to Google Colab or Kaggle."""
    out = io.BytesIO()
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for name in TRAINING_CODE:
            path = os.path.join(BASE_DIR, name)
            files = [path] if os.path.isfile(path) else glob.glob(os.path.join(path, '**', '*.py'), recursive=True)
            for f in files:
                z.write(f, os.path.relpath(f, BASE_DIR))
    out.seek(0)
    return send_file(out, mimetype='application/zip', as_attachment=True, download_name='code.zip')

def engine_with_data():
    engine = engine_bay.current()
    if engine.data is None:
        abort(404, description='Dataset not found')
    return engine

@app.route('/api/patients', methods=['GET'])
def get_patients():
    engine = engine_with_data()
    patients = []
    for p in engine.data.people:
        if engine.split is None:
            split_group = 'Dataset'  # not known who this model was trained on
        elif p['id'] in engine.split['test']:
            split_group = 'Test'
        else:
            split_group = 'Validation' if p['id'] in engine.split['val'] else 'Train'
        patients.append({
            'subject_id': p['id'],
            'label': p['label'],
            'diagnosis': 'Alzheimer\'s Disease (AD)' if p['label'] == 1 else 'Healthy Control (HC)',
            'clip_count': p['clips'],
            'split_group': split_group,
            'is_test': split_group == 'Test'
        })

    patients.sort(key=lambda p: (0 if p['is_test'] else 1, p['subject_id']))
    return jsonify({'patients': patients, 'total_patients': len(patients)})

@app.route('/api/eeg-sample', methods=['GET'])
def get_eeg_sample():
    sid = int_param(request.args, 'subject_id', 1)
    clip_idx = int_param(request.args, 'clip_idx', 0)
    
    data = engine_with_data().data
    X_mem, y_mem = data.x(), data.y
    subject_indices = data.clips_of(sid)
    
    if len(subject_indices) == 0:
        return jsonify({'error': f'Subject {sid} not found'}), 404
        
    clip_idx = max(0, min(clip_idx, len(subject_indices) - 1))
    target_sample_idx = subject_indices[clip_idx]
    
    raw_sample = X_mem[target_sample_idx]  # (200, 16)
    true_label = int(y_mem[target_sample_idx, 0])
    fs = float(y_mem[target_sample_idx, 2])
    
    channel_powers = np.var(raw_sample, axis=0).tolist()
    spectral_metrics = compute_spectral_features(raw_sample, fs=fs)
    
    traces = {}
    for c_idx, ch_name in enumerate(CHANNEL_NAMES):
        traces[ch_name] = raw_sample[:, c_idx].tolist()
        
    return jsonify({
        'subject_id': sid,
        'clip_idx': clip_idx,
        'total_clips': len(subject_indices),
        'true_label': true_label,
        'true_diagnosis': 'Alzheimer\'s Disease (AD)' if true_label == 1 else 'Healthy Control (HC)',
        'sampling_rate': fs,
        'duration_seconds': len(raw_sample) / fs,
        'timestamps': len(raw_sample),
        'channels': CHANNEL_NAMES,
        'traces': traces,
        'channel_powers': channel_powers,
        'spectral_metrics': spectral_metrics
    })

@app.route('/api/predict', methods=['POST'])
def predict():
    engine = engine_with_data()
    if engine.model is None:
        return jsonify({'error': 'No model checkpoint loaded'}), 500
        
    data = json_body()
    sid = int_param(data, 'subject_id', 1)
    active_clip_idx = int_param(data, 'clip_idx', 0)
    run_full_subject = bool(data.get('run_full_subject', True))
    
    X_mem, y_mem = engine.data.x(), engine.data.y
    subject_indices = engine.data.clips_of(sid)
    
    if len(subject_indices) == 0:
        return jsonify({'error': f'Subject {sid} not found'}), 404
        
    active_clip_idx = max(0, min(active_clip_idx, len(subject_indices) - 1))
    
    # 1. Inference on active clip
    active_global_idx = subject_indices[active_clip_idx]
    active_raw = X_mem[active_global_idx]
    active_fs = float(y_mem[active_global_idx, 2])
    true_label = int(y_mem[active_global_idx, 0])
    
    active_probs = predict_clips(engine.model, active_raw[np.newaxis], [active_fs])[0].tolist()
    clip_pred_label = int(np.argmax(active_probs))
    spectral_metrics = compute_spectral_features(active_raw, fs=active_fs)
    
    # 2. Subject-level prediction across patient's clips
    num_eval_clips = min(len(subject_indices), 25) if run_full_subject else 1
    eval_indices = subject_indices[:num_eval_clips]
    
    all_probs = predict_clips(engine.model, X_mem[eval_indices], y_mem[eval_indices, 2])
    clip_predictions = np.argmax(all_probs, axis=1)
    votes_ad = int(np.sum(clip_predictions == 1))
    votes_control = int(np.sum(clip_predictions == 0))
    avg_probs = np.mean(all_probs, axis=0).tolist()
    subject_pred_label = int(np.argmax(avg_probs))
    
    confidence = float(avg_probs[subject_pred_label] * 100)
    
    return jsonify({
        'subject_id': sid,
        'true_label': true_label,
        'true_diagnosis': 'Alzheimer\'s Disease (AD)' if true_label == 1 else 'Healthy Control (HC)',
        'active_clip': {
            'clip_idx': active_clip_idx,
            'prob_control': float(active_probs[0]),
            'prob_ad': float(active_probs[1]),
            'pred_label': clip_pred_label,
            'pred_diagnosis': 'Alzheimer\'s Disease (AD)' if clip_pred_label == 1 else 'Healthy Control (HC)'
        },
        'subject_level': {
            'evaluated_clips': num_eval_clips,
            'total_clips': len(subject_indices),
            'prob_control': float(avg_probs[0]),
            'prob_ad': float(avg_probs[1]),
            'pred_label': subject_pred_label,
            'pred_diagnosis': 'Alzheimer\'s Disease (AD)' if subject_pred_label == 1 else 'Healthy Control (HC)',
            'confidence': confidence,
            'votes_ad': votes_ad,
            'votes_control': votes_control,
            'consensus_ratio': float((max(votes_ad, votes_control) / num_eval_clips) * 100),
            'is_correct': (subject_pred_label == true_label)
        },
        'spectral_metrics': spectral_metrics
    })

# =========================================================================
# Custom Datasets & Sample Files API
# =========================================================================

SAMPLE_METADATA = [
    {
        'id': 'sample_1_alzheimers_patient.csv',
        'title': "Sample 1: Alzheimer's Disease (Clinical APAVA Patient)",
        'description': "25 seconds of real 16-channel scalp EEG from an Alzheimer's subject (APAVA test subject 1). Demonstrates slowing and reduced alpha rhythms.",
        'category': "Clinical Patient",
        'expected_outcome': "Alzheimer's Disease (AD) [Confidence ~80%]"
    },
    {
        'id': 'sample_2_healthy_control.csv',
        'title': "Sample 2: Healthy Control (Clinical APAVA Subject)",
        'description': "25 seconds of real EEG from an age-matched healthy control (APAVA test subject 18) showing preserved background organization.",
        'category': "Clinical Patient",
        'expected_outcome': "Healthy Control (HC)"
    },
    {
        'id': 'sample_3_synthetic_pathological_ad.csv',
        'title': "Sample 3: Pathological AD Slowing (Synthetic 5.5 Hz Theta)",
        'description': "Pure experimental sample designed to demonstrate severe pathological slowing in parietal and temporal channels.",
        'category': "Pathological EEG",
        'expected_outcome': "Alzheimer's Disease (AD) [Confidence ~95%]"
    },
    {
        'id': 'sample_4_synthetic_healthy_rhythm.csv',
        'title': "Sample 4: Healthy Alpha Rhythm (Synthetic 10.2 Hz Alpha)",
        'description': "Experimental benchmark exhibiting classical posterior dominant alpha waves (8-12 Hz) in occipital electrodes O1, O2.",
        'category': "Normal EEG",
        'expected_outcome': "Healthy Control (HC) [Confidence >75%]"
    },
    {
        'id': 'sample_16ch_blank_template.csv',
        'title': "Sample 5: Blank 16-Channel CSV Template",
        'description': "Empty template with 16 column headers for professors/students to insert their own lab or test recordings.",
        'category': "Template",
        'expected_outcome': "User Data Template"
    }
]

@app.route('/api/sample-datasets', methods=['GET'])
def get_sample_datasets():
    return jsonify({
        'samples': SAMPLE_METADATA,
        'channels': CHANNEL_NAMES,
        'format_info': {
            'expected_channels': CHANNEL_NAMES,
            'sampling_rate': 200,
            'window_length': 200,
            'unit': 'microvolts (uV)'
        }
    })

def parse_eeg_matrix(df_or_arr):
    if isinstance(df_or_arr, pd.DataFrame):
        matched_cols = []
        df_cols_upper = {str(c).strip().upper(): c for c in df_or_arr.columns}
        for ch in CHANNEL_NAMES:
            if ch.upper() in df_cols_upper:
                matched_cols.append(df_cols_upper[ch.upper()])
        
        if len(matched_cols) == len(CHANNEL_NAMES):
            arr = df_or_arr[matched_cols].values.astype(np.float32)
        elif df_or_arr.shape[1] >= 16:
            numeric_cols = df_or_arr.select_dtypes(include=[np.number]).columns
            if len(numeric_cols) >= 16:
                arr = df_or_arr[numeric_cols[:16]].values.astype(np.float32)
            else:
                arr = df_or_arr.iloc[:, :16].values.astype(np.float32)
        else:
            raise ValueError(f"Dataset has only {df_or_arr.shape[1]} columns, need 16.")
    else:
        arr = np.array(df_or_arr, dtype=np.float32)
        if arr.ndim == 3 and arr.shape[2] == 16:
            arr = arr[0]
        if arr.shape[1] < 16:
            raise ValueError(f"Array shape {arr.shape} has fewer than 16 channels.")
        arr = arr[:, :16]
        
    return arr

@app.route('/api/load-sample', methods=['GET'])
def load_sample():
    filename = request.args.get('filename', 'sample_1_alzheimers_patient.csv')
    if filename not in {m['id'] for m in SAMPLE_METADATA}:  # only the listed samples, never a path
        return jsonify({'error': 'Sample file not found'}), 404
    file_path = os.path.join(SAMPLE_DIR, filename)
    if not os.path.exists(file_path):
        return jsonify({'error': f'Sample file {filename} not found'}), 404
    clip_idx = int_param(request.args, 'clip_idx', 0)

    try:
        df = pd.read_csv(file_path)
        if len(df) == 0:
            return jsonify({'error': 'Template is empty. Please enter your data into this CSV and re-upload.'}), 400
            
        arr = parse_eeg_matrix(df)
        
        total_clips = max(1, len(arr) // 200)
        clip_idx = max(0, min(clip_idx, total_clips - 1))
        
        start_idx = clip_idx * 200
        end_idx = min(start_idx + 200, len(arr))
        raw_clip = arr[start_idx:end_idx]
        
        if len(raw_clip) < 200:
            pad_len = 200 - len(raw_clip)
            raw_clip = np.pad(raw_clip, ((0, pad_len), (0, 0)), mode='edge')
            
        channel_powers = np.var(raw_clip, axis=0).tolist()
        spectral_metrics = compute_spectral_features(raw_clip, fs=200.0)
        
        traces = {}
        for c_idx, ch_name in enumerate(CHANNEL_NAMES):
            traces[ch_name] = raw_clip[:, c_idx].tolist()
            
        # Person-level result, as everywhere else in the app: the model's
        # probabilities averaged over the sample's clips (up to 25), not just
        # the 1-second clip on screen. A 1-clip sample gives the same as before.
        prediction_result = analyze_eeg_array(arr)['prediction']
            
        meta = next((m for m in SAMPLE_METADATA if m['id'] == filename), None)
        
        return jsonify({
            'filename': filename,
            'meta': meta,
            'clip_idx': clip_idx,
            'total_clips': total_clips,
            'sampling_rate': 200,
            'duration_seconds': 200 / 200.0,
            'channels': CHANNEL_NAMES,
            'traces': traces,
            'channel_powers': channel_powers,
            'spectral_metrics': spectral_metrics,
            'prediction': prediction_result
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

def analyze_eeg_array(arr, clip_indices=None, max_clips=25):
    """Spectral biomarkers plus the model's patient-level prediction averaged
    over several 1-second clips.

    Default (Studio): the first `max_clips` clips, biomarkers from clip 1.
    With clip_indices (portal, long clinical recordings): up to `max_clips`
    clips spread evenly over the usable clips, biomarkers over 30 of those."""
    total_clips = max(1, len(arr) // 200)
    if clip_indices:
        clip_indices = list(clip_indices)
        if len(clip_indices) > max_clips:
            picks = np.linspace(0, len(clip_indices) - 1, max_clips).round().astype(int)
            clip_indices = [clip_indices[i] for i in picks]
    else:
        clip_indices = list(range(min(total_clips, max_clips)))

    def get_clip(i):
        c = arr[i * 200:(i + 1) * 200]
        if len(c) < 200:
            c = np.pad(c, ((0, 200 - len(c)), (0, 0)), mode='edge')
        return c

    raw_clip = get_clip(clip_indices[0])
    channel_powers = np.var(raw_clip, axis=0).tolist()
    spectral_source = raw_clip
    if len(clip_indices) > 1 and max_clips > 25:
        spread = np.linspace(0, len(clip_indices) - 1, min(30, len(clip_indices))).round().astype(int)
        spectral_source = np.stack([get_clip(clip_indices[i]) for i in spread])
    spectral_metrics = compute_spectral_features(spectral_source, fs=200.0)

    traces = {}
    for c_idx, ch_name in enumerate(CHANNEL_NAMES):
        traces[ch_name] = raw_clip[:, c_idx].tolist()

    prediction_result = None
    engine = engine_bay.current()
    if engine.model is not None:
        eval_clips = len(clip_indices)
        clips_3d = np.array([get_clip(i) for i in clip_indices], dtype=np.float32)
        all_probs = predict_clips(engine.model, clips_3d, [200.0] * eval_clips)

        clip_predictions = np.argmax(all_probs, axis=1)
        votes_ad = int(np.sum(clip_predictions == 1))
        votes_hc = int(np.sum(clip_predictions == 0))
        avg_probs = np.mean(all_probs, axis=0).tolist()
        pred_label = int(np.argmax(avg_probs))

        prediction_result = {
            'prob_control': float(avg_probs[0]),
            'prob_ad': float(avg_probs[1]),
            'pred_label': pred_label,
            'pred_diagnosis': "Alzheimer's Disease (AD)" if pred_label == 1 else 'Healthy Control (HC)',
            'confidence': float(avg_probs[pred_label] * 100),
            'evaluated_clips': eval_clips,
            'total_clips': total_clips,
            'votes_ad': votes_ad,
            'votes_control': votes_hc,
            'consensus_ratio': float((max(votes_ad, votes_hc) / eval_clips) * 100)
        }

    return {
        'total_clips': total_clips,
        'traces': traces,
        'channel_powers': channel_powers,
        'spectral_metrics': spectral_metrics,
        'prediction': prediction_result,
        'engine': engine.label,
    }

@app.route('/api/upload-custom', methods=['POST'])
def upload_custom():
    if studio_owner() is None:
        return jsonify({'error': 'Please log in to upload your own EEG data.'}), 401
    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded in form-data key "file"'}), 400
        
    uploaded_file = request.files['file']
    if uploaded_file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
        
    try:
        arr = eeg_import.convert_recording(uploaded_file.filename, uploaded_file.read())[0]
    except eeg_import.EEGImportError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Parsing failed: {str(e)}'}), 400
    try:
        if len(arr) == 0:
            return jsonify({'error': 'Uploaded file contains no rows.'}), 400
        analysis = analyze_eeg_array(arr)
        total_clips = analysis['total_clips']
        traces = analysis['traces']
        channel_powers = analysis['channel_powers']
        spectral_metrics = analysis['spectral_metrics']
        prediction_result = analysis['prediction']

        return jsonify({
            'success': True,
            'filename': uploaded_file.filename,
            'total_rows': len(arr),
            'total_clips': total_clips,
            'clip_idx': 0,
            'channels': CHANNEL_NAMES,
            'traces': traces,
            'channel_powers': channel_powers,
            'spectral_metrics': spectral_metrics,
            'prediction': prediction_result
        })
    except Exception as e:
        return jsonify({'error': f'Parsing failed: {str(e)}'}), 400

# =========================================================================
# Home page: "raw EEG -> machine-readable data" demonstration
# =========================================================================

DEMO_SOURCES = {
    'ad': ('sample_1_alzheimers_patient.csv', "Alzheimer's Disease patient (APAVA)"),
    'hc': ('sample_2_healthy_control.csv', 'Healthy control (APAVA)'),
}

@app.route('/api/eeg-transform-demo', methods=['GET'])
def eeg_transform_demo():
    """Run one real 1-second clip through the same steps the model uses and
    return every intermediate stage: raw microvolts, z-scored signal, patch
    layout, the token embedding matrix and the final prediction."""
    key = request.args.get('source', 'ad')
    if key not in DEMO_SOURCES:
        return jsonify({'error': f'Unknown source {key}'}), 400
    filename, label = DEMO_SOURCES[key]
    file_path = os.path.join(SAMPLE_DIR, filename)
    if not os.path.exists(file_path):
        return jsonify({'error': f'Sample file {filename} not found'}), 404
    try:
        raw = parse_eeg_matrix(pd.read_csv(file_path))[:200]
        if len(raw) < 200:
            raw = np.pad(raw, ((0, 200 - len(raw)), (0, 0)), mode='edge')
        norm = normalize_batch_ts(raw[np.newaxis, :, :].copy())  # (1, 200, 16)

        result = {
            'source': key,
            'label': label,
            'sampling_rate': 200,
            'channels': CHANNEL_NAMES,
            'raw': np.round(raw.T, 2).tolist(),            # (16, 200) microvolts
            'normalized': np.round(norm[0].T, 3).tolist(), # (16, 200) z-scores
            'patch_len': 50,
            'patches_per_channel': 4,
        }

        engine = engine_bay.current()
        model = engine.model
        result['custom_engine'] = engine.custom
        if model is not None:
            with torch.no_grad():
                x_t = torch.tensor(norm, dtype=torch.float32)
                fs_t = torch.tensor([200.0], dtype=torch.float32)
                tokens = model.enc_embedding(x_t, fs_t)[0]  # (16*4, d_model), channel-major
                probs = torch.softmax(model(x_t, None, None, None, fs_t, None), dim=-1)[0]
            result['tokens'] = np.round(tokens.numpy(), 3).tolist()
            result['d_model'] = int(tokens.shape[1])
            result['prob_control'] = float(probs[0])
            result['prob_ad'] = float(probs[1])
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# =========================================================================
# Feedback form (stored locally, one JSON object per line)
# =========================================================================

FEEDBACK_DIR = os.path.join(BASE_DIR, 'feedback')
FEEDBACK_FILE = os.path.join(FEEDBACK_DIR, 'feedback.jsonl')

@app.route('/api/feedback', methods=['POST'])
def submit_feedback():
    data = json_body()
    message = str(data.get('message', '')).strip()
    if not message:
        return jsonify({'success': False, 'error': 'Please write a message.'}), 400
    # shortcut: one global cap on the local file, use a per-visitor limit if this is ever hosted
    if os.path.exists(FEEDBACK_FILE) and os.path.getsize(FEEDBACK_FILE) > 20 * 1024 * 1024:
        return jsonify({'success': False, 'error': 'The feedback box is full. Please contact the team directly.'}), 503
    try:
        rating = int(data.get('rating', 0))
    except (TypeError, ValueError):
        rating = 0
    entry = {
        'timestamp': pd.Timestamp.now().isoformat(timespec='seconds'),
        'name': str(data.get('name', '')).strip()[:100],
        'email': str(data.get('email', '')).strip()[:200],
        'role': str(data.get('role', '')).strip()[:50],
        'rating': max(0, min(rating, 5)),
        'message': message[:5000],
    }
    os.makedirs(FEEDBACK_DIR, exist_ok=True)
    with open(FEEDBACK_FILE, 'a', encoding='utf-8') as f:
        f.write(json.dumps(entry, ensure_ascii=False) + '\n')
    return jsonify({'success': True})

@app.route('/api/download-sample/<filename>', methods=['GET'])
def download_sample_file(filename):
    # Only plain file names inside the samples folder (blocks "..\" on Windows)
    if filename != os.path.basename(filename) or filename.startswith('.') or '\\' in filename:
        return jsonify({'error': 'File not found'}), 404
    file_path = os.path.join(SAMPLE_DIR, filename)
    if not os.path.isfile(file_path):
        return jsonify({'error': 'File not found'}), 404
    return send_file(file_path, as_attachment=True, download_name=filename)

def describe_clip(raw_clip):
    """Traces, per-channel power and biomarkers of one (200, 16) clip, as the Studio shows them."""
    return {
        'traces': {ch: raw_clip[:, i].tolist() for i, ch in enumerate(CHANNEL_NAMES)},
        'channel_powers': np.var(raw_clip, axis=0).tolist(),
        'spectral_metrics': compute_spectral_features(raw_clip, fs=200.0),
    }

# Doctor / patient / developer / user accounts (see portal.py)
from portal import init_portal, studio_owner
init_portal(app, BASE_DIR, eeg_import, analyze_eeg_array, describe_clip)

if __name__ == '__main__':
    print("==============================================================")
    print("  LEAD-AI: Alzheimer's Disease EEG Diagnostic Web App")
    print(f"  Active Checkpoint: {engine_bay.engine.meta.get('checkpoint_path', 'None')}")
    print("  Developer sign-up key: see instance/developer_key.txt")
    print("  Starting server at: http://127.0.0.1:5000")
    print("==============================================================")
    app.run(host='127.0.0.1', port=5000, debug=False)
