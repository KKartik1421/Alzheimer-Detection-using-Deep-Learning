import os
import json
import glob
import io
import re
from types import SimpleNamespace
from flask import Flask, render_template, jsonify, request, send_file
import numpy as np
import pandas as pd
import scipy.signal as signal
import torch

from models import LEADv2
from data_provider.uea import normalize_batch_ts
import eeg_import

app = Flask(__name__, template_folder='templates', static_folder='static')
app.config['TEMPLATES_AUTO_RELOAD'] = True
app.jinja_env.auto_reload = True

# Base paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_DIR = os.path.join(BASE_DIR, 'dataset', 'L200', 'APAVA')

# The repository stores X.dat in parts (GitHub's 100 MB file limit); join them on first start.
from prepare_data import ensure_apava_data
ensure_apava_data()

CHECKPOINT_DIR = os.path.join(BASE_DIR, 'checkpoints')
SAMPLE_DIR = os.path.join(BASE_DIR, 'sample_custom_datasets')
os.makedirs(SAMPLE_DIR, exist_ok=True)

# Global model state
current_model = None
current_checkpoint_path = None
model_meta = {}

CHANNEL_NAMES = [
    'C3', 'C4', 'F3', 'F4', 'F7', 'F8', 'Fp1', 'Fp2',
    'O1', 'O2', 'P3', 'P4', 'T7', 'T8', 'P7', 'P8'
]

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
    Compute neurophysiological EEG biomarkers from 16-channel array of shape (T, 16):
    - Theta band (4-8 Hz) vs Alpha band (8-12 Hz) ratio (TAR)
    - Slowing Factor: (Delta + Theta) / (Alpha + Beta)
    - Dominant peak frequency in Hz
    - Parietal-Temporal TAR (primary Alzheimer's marker)
    """
    try:
        nperseg = min(len(raw_sample), int(fs * 0.8))
        if nperseg < 32:
            nperseg = len(raw_sample)
        freqs, psd = signal.welch(raw_sample, fs=fs, nperseg=nperseg, axis=0)
        
        delta_m = (freqs >= 0.5) & (freqs < 4.0)
        theta_m = (freqs >= 4.0) & (freqs < 8.0)
        alpha_m = (freqs >= 8.0) & (freqs < 12.0)
        beta_m  = (freqs >= 12.0) & (freqs < 30.0)
        
        delta_p = np.mean(psd[delta_m], axis=0) if np.any(delta_m) else np.zeros(16)
        theta_p = np.mean(psd[theta_m], axis=0) if np.any(theta_m) else np.zeros(16)
        alpha_p = np.mean(psd[alpha_m], axis=0) if np.any(alpha_m) else np.zeros(16)
        beta_p  = np.mean(psd[beta_m], axis=0)  if np.any(beta_m)  else np.zeros(16)
        
        tar_channels = (theta_p / (alpha_p + 1e-6)).tolist()
        avg_tar = float(np.mean(tar_channels))
        
        pt_indices = [CHANNEL_NAMES.index(c) for c in ['P3', 'P4', 'T7', 'T8'] if c in CHANNEL_NAMES]
        pt_tar = float(np.mean([tar_channels[i] for i in pt_indices])) if pt_indices else avg_tar
        
        slowing_index = float(np.mean((delta_p + theta_p) / (alpha_p + beta_p + 1e-6)))
        
        post_indices = [CHANNEL_NAMES.index(c) for c in ['O1', 'O2', 'P3', 'P4'] if c in CHANNEL_NAMES]
        post_psd = np.mean(psd[:, post_indices], axis=1) if post_indices else np.mean(psd, axis=1)
        dom_freq = float(freqs[np.argmax(post_psd)])
        
        return {
            'avg_tar': round(avg_tar, 2),
            'pt_tar': round(pt_tar, 2),
            'slowing_index': round(slowing_index, 2),
            'dominant_frequency_hz': round(dom_freq, 1),
            'tar_interpretation': 'Pathological Slowing (AD Marker)' if avg_tar >= 1.3 else ('Borderline Rhythms' if avg_tar >= 0.9 else 'Normal Rhythms (Healthy)'),
            'tar_channels': {CHANNEL_NAMES[i]: round(tar_channels[i], 2) for i in range(len(CHANNEL_NAMES))}
        }
    except Exception as e:
        return {
            'avg_tar': 1.0,
            'pt_tar': 1.0,
            'slowing_index': 1.0,
            'dominant_frequency_hz': 10.0,
            'tar_interpretation': 'Standard',
            'tar_channels': {}
        }

def find_best_checkpoint():
    checkpoints = glob.glob(os.path.join(CHECKPOINT_DIR, '**', 'checkpoint.pth'), recursive=True)
    if not checkpoints:
        return None
    for ckpt in checkpoints:
        if 'APAVA' in ckpt:
            return ckpt
    return checkpoints[0]

def load_checkpoint(ckpt_path):
    global current_model, current_checkpoint_path, model_meta
    if not os.path.exists(ckpt_path):
        return False, f"File not found: {ckpt_path}"
    
    try:
        state_dict = torch.load(ckpt_path, map_location='cpu')
        
        d_model = state_dict['enc_embedding.pos_embedding'].shape[2]
        patch_len = state_dict['enc_embedding.value_embedding.weight'].shape[1]
        e_layers = max([int(k.split('.')[2]) for k in state_dict.keys() if 'encoder.attn_layers' in k]) + 1
        num_classes = state_dict['classifier.weight'].shape[0] if 'classifier.weight' in state_dict else 2
        # conv2 maps d_ff -> d_model (conv1 outputs 2*d_ff for the SwiGLU split)
        d_ff = state_dict['encoder.attn_layers.0.conv2.weight'].shape[1] if 'encoder.attn_layers.0.conv2.weight' in state_dict else d_model * 2
        # The head count leaves no trace in the weight shapes; run.py records it
        # in the checkpoint folder name (e.g. nh4_el4_dm128_df256_seed41).
        nh_match = re.search(r'nh(\d+)_', os.path.basename(os.path.dirname(ckpt_path)))
        n_heads = int(nh_match.group(1)) if nh_match else 4

        args = SimpleNamespace(
            task_name='supervised',
            output_attention=False,
            seq_len=200,
            enc_in=len(CHANNEL_NAMES),
            c_out=num_classes,
            num_class=num_classes,
            d_model=d_model,
            n_heads=n_heads,
            e_layers=e_layers,
            d_ff=d_ff,
            patch_len=patch_len,
            stride=patch_len,
            dropout=0.1,
            activation='gelu',
            montage_name='standard_1005',
            channel_names=','.join(CHANNEL_NAMES),
            sampling_rate_list='200,100,50',
            use_gpu=False,
            augmentations='none'
        )
        
        model = LEADv2.Model(args)
        model.load_state_dict(state_dict)
        model.eval()
        
        current_model = model
        current_checkpoint_path = ckpt_path
        total_params = sum(p.numel() for p in model.parameters())
        model_meta = {
            'checkpoint_path': os.path.relpath(ckpt_path, BASE_DIR),
            'd_model': d_model,
            'patch_len': patch_len,
            'e_layers': e_layers,
            'n_heads': n_heads,
            'd_ff': d_ff,
            'total_params': total_params,
            'channels': CHANNEL_NAMES,
            'seq_len': 200,
            'classes': ['Healthy Control (Normal)', 'Alzheimer\'s Disease (AD)']
        }
        return True, "Loaded successfully"
    except Exception as e:
        return False, str(e)

# Load default checkpoint
default_ckpt = find_best_checkpoint()
if default_ckpt:
    load_checkpoint(default_ckpt)

@app.after_request
def add_header(response):
    response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate, max-age=0"
    response.headers["Pragma"] = "no-cache"
    response.headers["Expires"] = "0"
    return response

# Public website pages. Each one renders the shared shell (site.html) plus
# its own page script in static/site/<page>.jsx; they open in the same tab.
SITE_PAGES = {
    'home': 'Home',
    'workflow': 'Workflow',
    'architecture': 'Architecture',
    'contact': 'Feedback & Contact',
    'login': 'Log in',
    'dashboard': 'Dashboard',
}

# Extra page scripts loaded (in order) before the page's own script
SITE_PAGE_SCRIPTS = {
    'dashboard': ['portal_common', 'doctor', 'patient', 'developer', 'researcher'],
    'login': ['portal_common'],
}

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

@app.route('/contact')
def contact_page():
    return render_site_page('contact')

@app.route('/login')
def login_page():
    return render_site_page('login')

@app.route('/dashboard')
def dashboard_page():
    return render_site_page('dashboard')

@app.route('/diagnostic')
@app.route('/studio')
def diagnostic():
    return render_template('diagnostic.html')

@app.route('/api/status', methods=['GET'])
def get_status():
    available_ckpts = [
        os.path.relpath(p, BASE_DIR)
        for p in glob.glob(os.path.join(CHECKPOINT_DIR, '**', 'checkpoint.pth'), recursive=True)
    ]
    return jsonify({
        'model_loaded': current_model is not None,
        'model_meta': model_meta,
        'available_checkpoints': available_ckpts,
        'dataset_available': os.path.exists(os.path.join(DATASET_DIR, 'meta.json')),
        'channels': CHANNEL_NAMES,
        'electrodes_2d': ELECTRODE_COORDS_2D
    })

@app.route('/api/load-checkpoint', methods=['POST'])
def api_load_checkpoint():
    data = request.json or {}
    ckpt_rel = data.get('checkpoint_path')
    if not ckpt_rel:
        return jsonify({'success': False, 'error': 'No checkpoint path provided'}), 400
    full_path = os.path.join(BASE_DIR, ckpt_rel)
    success, msg = load_checkpoint(full_path)
    return jsonify({'success': success, 'message': msg, 'meta': model_meta})

@app.route('/api/patients', methods=['GET'])
def get_patients():
    meta_path = os.path.join(DATASET_DIR, 'meta.json')
    y_path = os.path.join(DATASET_DIR, 'y.dat')
    
    if not os.path.exists(meta_path) or not os.path.exists(y_path):
        return jsonify({'error': 'Dataset not found'}), 404
        
    with open(meta_path, 'r') as f:
        meta = json.load(f)
    N = int(meta['N'])
    
    y_mem = np.memmap(y_path, dtype=np.float32, mode='r', shape=(N, 3))
    labels = y_mem[:, 0].astype(int)
    sids = y_mem[:, 1].astype(int)
    
    test_ids = [1, 2, 17, 18]
    val_ids = [15, 16, 19, 20]
    
    patients = []
    for sid in np.unique(sids):
        sid = int(sid)
        idx = np.where(sids == sid)[0]
        lab = int(labels[idx[0]])
        
        split_group = "Train"
        if sid in test_ids:
            split_group = "Test"
        elif sid in val_ids:
            split_group = "Validation"
            
        patients.append({
            'subject_id': sid,
            'label': lab,
            'diagnosis': 'Alzheimer\'s Disease (AD)' if lab == 1 else 'Healthy Control (HC)',
            'clip_count': int(len(idx)),
            'split_group': split_group,
            'is_test': sid in test_ids
        })
        
    patients.sort(key=lambda p: (0 if p['is_test'] else 1, p['subject_id']))
    return jsonify({'patients': patients, 'total_patients': len(patients)})

@app.route('/api/eeg-sample', methods=['GET'])
def get_eeg_sample():
    sid = int(request.args.get('subject_id', 1))
    clip_idx = int(request.args.get('clip_idx', 0))
    
    meta_path = os.path.join(DATASET_DIR, 'meta.json')
    X_path = os.path.join(DATASET_DIR, 'X.dat')
    y_path = os.path.join(DATASET_DIR, 'y.dat')
    
    with open(meta_path, 'r') as f:
        meta = json.load(f)
    N, T, C = int(meta['N']), int(meta['T']), int(meta['C'])
    
    X_mem = np.memmap(X_path, dtype=np.float32, mode='r', shape=(N, T, C))
    y_mem = np.memmap(y_path, dtype=np.float32, mode='r', shape=(N, 3))
    
    sids = y_mem[:, 1].astype(int)
    subject_indices = np.where(sids == sid)[0]
    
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
        'duration_seconds': T / fs,
        'timestamps': T,
        'channels': CHANNEL_NAMES,
        'traces': traces,
        'channel_powers': channel_powers,
        'spectral_metrics': spectral_metrics
    })

@app.route('/api/predict', methods=['POST'])
def predict():
    if current_model is None:
        return jsonify({'error': 'No model checkpoint loaded'}), 500
        
    data = request.json or {}
    sid = int(data.get('subject_id', 1))
    active_clip_idx = int(data.get('clip_idx', 0))
    run_full_subject = bool(data.get('run_full_subject', True))
    
    meta_path = os.path.join(DATASET_DIR, 'meta.json')
    X_path = os.path.join(DATASET_DIR, 'X.dat')
    y_path = os.path.join(DATASET_DIR, 'y.dat')
    
    with open(meta_path, 'r') as f:
        meta = json.load(f)
    N, T, C = int(meta['N']), int(meta['T']), int(meta['C'])
    
    X_mem = np.memmap(X_path, dtype=np.float32, mode='r', shape=(N, T, C))
    y_mem = np.memmap(y_path, dtype=np.float32, mode='r', shape=(N, 3))
    
    sids = y_mem[:, 1].astype(int)
    subject_indices = np.where(sids == sid)[0]
    
    if len(subject_indices) == 0:
        return jsonify({'error': f'Subject {sid} not found'}), 404
        
    active_clip_idx = max(0, min(active_clip_idx, len(subject_indices) - 1))
    
    # 1. Inference on active clip
    active_global_idx = subject_indices[active_clip_idx]
    active_raw = X_mem[active_global_idx]
    active_sample = X_mem[active_global_idx:active_global_idx+1]
    norm_active = normalize_batch_ts(active_sample)
    active_fs = float(y_mem[active_global_idx, 2])
    true_label = int(y_mem[active_global_idx, 0])
    
    with torch.no_grad():
        x_tensor = torch.tensor(norm_active, dtype=torch.float32)
        fs_tensor = torch.tensor([active_fs], dtype=torch.float32)
        logits = current_model(x_tensor, None, None, None, fs_tensor, None)
        active_probs = torch.softmax(logits, dim=-1)[0].numpy().tolist()
        
    clip_pred_label = int(np.argmax(active_probs))
    spectral_metrics = compute_spectral_features(active_raw, fs=active_fs)
    
    # 2. Subject-level prediction across patient's clips
    num_eval_clips = min(len(subject_indices), 25) if run_full_subject else 1
    eval_indices = subject_indices[:num_eval_clips]
    
    eval_samples = X_mem[eval_indices]
    norm_eval = normalize_batch_ts(eval_samples)
    eval_fs = torch.tensor(y_mem[eval_indices, 2], dtype=torch.float32)
    
    with torch.no_grad():
        eval_x = torch.tensor(norm_eval, dtype=torch.float32)
        all_logits = current_model(eval_x, None, None, None, eval_fs, None)
        all_probs = torch.softmax(all_logits, dim=-1).numpy()
        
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
    file_path = os.path.join(SAMPLE_DIR, filename)
    
    if not os.path.exists(file_path):
        return jsonify({'error': f'Sample file {filename} not found'}), 404
        
    try:
        df = pd.read_csv(file_path)
        if len(df) == 0:
            return jsonify({'error': 'Template is empty. Please enter your data into this CSV and re-upload.'}), 400
            
        arr = parse_eeg_matrix(df)
        clip_idx = int(request.args.get('clip_idx', 0))
        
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
        prediction_result = analyze_eeg_array(arr)['prediction'] if current_model is not None else None
            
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

class UnsupportedEEGFormat(ValueError):
    pass

def read_eeg_file(filename, data_bytes):
    """Parse an uploaded EEG recording into a (T, 16) array at 200 Hz.
    .csv/.json/.npy keep the original Studio parsing; clinical exports
    (EDF, BDF, BrainVision, EEGLAB, ...) go through eeg_import."""
    name = (filename or '').lower()
    if name.endswith(eeg_import.CLINICAL_EXTENSIONS) or name.endswith(('.txt', '.tsv')):
        try:
            return eeg_import.convert_recording(filename, data_bytes)[0]
        except eeg_import.EEGImportError as e:
            raise UnsupportedEEGFormat(str(e))
    if name.endswith('.csv'):
        return parse_eeg_matrix(pd.read_csv(io.BytesIO(data_bytes)))
    if name.endswith('.json'):
        content = json.loads(data_bytes.decode('utf-8'))
        if isinstance(content, dict) and 'data' in content:
            return parse_eeg_matrix(np.array(content['data']))
        return parse_eeg_matrix(np.array(content))
    if name.endswith('.npy'):
        return parse_eeg_matrix(np.load(io.BytesIO(data_bytes)))
    raise UnsupportedEEGFormat('Unsupported format. Upload .edf, .bdf, .csv, .txt, .json or .npy '
                               '(or a .zip of BrainVision/EEGLAB files).')

def analyze_eeg_array(arr, clip_indices=None, max_clips=25):
    """Spectral biomarkers plus the model's patient-level prediction averaged
    over several 1-second clips.

    Default (Studio): the first `max_clips` clips, biomarkers from clip 1.
    With clip_indices (portal, long clinical recordings): up to `max_clips`
    clips spread evenly over the usable clips, biomarkers over 30 of them."""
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
        spectral_source = np.concatenate([get_clip(i) for i in clip_indices[:30]])
    spectral_metrics = compute_spectral_features(spectral_source, fs=200.0)

    traces = {}
    for c_idx, ch_name in enumerate(CHANNEL_NAMES):
        traces[ch_name] = raw_clip[:, c_idx].tolist()

    prediction_result = None
    if current_model is not None:
        eval_clips = len(clip_indices)
        clips_3d = np.array([get_clip(i) for i in clip_indices], dtype=np.float32)
        norm_clips = normalize_batch_ts(clips_3d)

        with torch.no_grad():
            x_t = torch.tensor(norm_clips, dtype=torch.float32)
            fs_t = torch.tensor([200.0] * eval_clips, dtype=torch.float32)
            all_logits = current_model(x_t, None, None, None, fs_t, None)
            all_probs = torch.softmax(all_logits, dim=-1).numpy()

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
        arr = read_eeg_file(uploaded_file.filename, uploaded_file.read())
    except UnsupportedEEGFormat as e:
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

        if current_model is not None:
            with torch.no_grad():
                x_t = torch.tensor(norm, dtype=torch.float32)
                fs_t = torch.tensor([200.0], dtype=torch.float32)
                tokens = current_model.enc_embedding(x_t, fs_t)[0]  # (16*4, d_model), channel-major
                probs = torch.softmax(current_model(x_t, None, None, None, fs_t, None), dim=-1)[0]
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
    data = request.json or {}
    message = str(data.get('message', '')).strip()
    if not message:
        return jsonify({'success': False, 'error': 'Please write a message.'}), 400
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
    print(f"  Active Checkpoint: {model_meta.get('checkpoint_path', 'None')}")
    print("  Developer sign-up key: see instance/developer_key.txt")
    print("  Starting server at: http://127.0.0.1:5000")
    print("==============================================================")
    app.run(host='127.0.0.1', port=5000, debug=False)
