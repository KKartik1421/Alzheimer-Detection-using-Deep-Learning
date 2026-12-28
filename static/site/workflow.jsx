// ============================================================================
// WORKFLOW PAGE: the full, detailed story of how the project was built,
// from defining the problem to the packaged web application.
// All figures below come from the project's own notebooks, scripts and results.
// ============================================================================

const WORKFLOW_PHASES = [
  {
    group: 'Plan',
    title: 'Define the problem',
    summary: 'Alzheimer\'s disease is usually confirmed with expensive PET scans or invasive spinal-fluid tests. The goal was a cheaper, non-invasive screening aid: given a short scalp EEG, estimate whether the brain activity looks like Alzheimer\'s disease (AD) or a healthy control (HC).',
    points: [
      'Task: binary classification, AD vs HC',
      'Input: multi-channel resting-state scalp EEG',
      'Output: a probability per 1-second clip and per patient',
      'Constraint: must run on an ordinary laptop CPU, with no GPU',
    ],
  },
  {
    group: 'Plan',
    title: 'Choose the approach',
    summary: 'We built on the open-source LEAD research framework, an EEG foundation model for Alzheimer\'s detection. It provides the LEADv2 transformer, data loaders for 18 public EEG datasets and a tested training pipeline. LEADv2 was chosen because it handles any number of channels, any recording length and several sampling rates, and it encodes where each electrode sits on the head.',
    points: [
      'Baselines available in the codebase: EEGNet, TCN, Transformer, PatchTST, BIOT, LaBraM and others',
      'LEADv2 adds 3D electrode embeddings and gated temporal + spatial attention',
      'Trained from scratch on one dataset (supervised), without large-scale pre-training',
    ],
  },
  {
    group: 'Data',
    title: 'Collect the dataset (APAVA)',
    summary: 'The APAVA dataset is a public clinical EEG dataset of Alzheimer\'s patients and age-matched healthy controls, published on the Open Science Framework (OSF).',
    points: [
      '23 subjects: 12 with Alzheimer\'s disease, 11 healthy controls',
      '16 electrodes: Fp1, Fp2, F3, F4, F7, F8, C3, C4, T7, T8, P3, P4, P7, P8, O1, O2',
      'Recorded at 256 Hz and supplied as 5-second artifact-free epochs (1,280 samples each)',
      'Older channel names T3/T4/T5/T6 correspond to today\'s T7/T8/P7/P8',
    ],
    detail: 'Input: .mat files, one per subject · Label 1 = AD, 0 = HC',
  },
  {
    group: 'Data',
    title: 'Preprocess the signals',
    summary: 'The preprocessing notebook (data_preprocessing/APAVA) turns each subject\'s epochs into fixed-size training samples. The recordings are then filtered (0.5–45 Hz band-pass and 50 Hz notch), exactly as the app filters an uploaded recording, so the model trains on the same kind of signal it sees in use.',
    points: [
      'Multi-rate resampling: every epoch is resampled from 256 Hz to 200, 100 and 50 Hz',
      'Segmentation: windows of 200 time steps with 50% overlap (step of 100)',
      'So one window covers 1 s at 200 Hz, 2 s at 100 Hz or 4 s at 50 Hz',
      'Each window gets a label row: [diagnosis, subject ID, sampling rate]',
    ],
    detail: 'Why several sampling rates? The model sees the same brain activity at different time scales, and it can read recordings made at different rates.',
  },
  {
    group: 'Data',
    title: 'Store the processed dataset',
    summary: 'All windows are written to disk as memory-mapped NumPy files, so training can read any sample instantly without loading the whole dataset into RAM.',
    points: [
      'X.dat: 9,282 samples × 200 time steps × 16 channels (float32)',
      'y.dat: 9,282 rows × [label, subject ID, sampling rate]',
      'meta.json: sample count, window length, channel count and sampling rates',
    ],
    detail: 'Location: dataset/L200/APAVA/ (L200 = 200 time steps per window)',
  },
  {
    group: 'Data',
    title: 'Split by patient, not by sample',
    summary: 'Windows from the same person look very similar. If one person\'s windows ended up in both training and testing, the model could "recognize the person" instead of the disease and scores would look falsely high. So the split is made at the patient level, and nobody appears in more than one set.',
    points: [
      'Training: 15 subjects',
      'Validation: subjects 15, 16, 19, 20 (2 AD + 2 HC), used to choose the best model',
      'Test: subjects 1, 2, 17, 18 (2 AD + 2 HC), never seen during training',
    ],
    detail: 'Fixed split defined in data_provider/dataset_loader/apava_loader.py',
  },
  {
    group: 'Model',
    title: 'Normalize and augment at load time',
    summary: 'When a sample is loaded, each channel is z-score normalized (mean 0, standard deviation 1), so the model learns wave shapes rather than recording loudness. During training only, random augmentations make the model more robust to noise and variation.',
    points: [
      'z = (x − mean) / std, per sample and per channel',
      'Augmentations (one picked at random per batch): time reversal, frequency masking, jitter (added noise), time masking, channel masking, random dropout',
      'Augmentation is switched off for validation, testing and the web app',
    ],
  },
  {
    group: 'Model',
    title: 'Configure the LEADv2 model',
    summary: 'The network splits each channel into patches, embeds them as tokens and processes them with transformer layers that attend across time and across electrodes. The Architecture page shows the structure.',
    points: [
      '4 encoder layers · 4 attention heads · 128-dimensional tokens · feed-forward size 256',
      'Patch length 50 → 4 patches per channel → 64 tokens per sample',
      'Dropout 0.1 · SwiGLU feed-forward blocks · 1,202,050 trainable parameters',
    ],
    detail: 'Code: models/LEADv2.py, layers/Embed.py, layers/LEAD_EncDec.py, layers/SelfAttention_Family.py',
  },
  {
    group: 'Training',
    title: 'Train the model',
    summary: 'Training runs through run.py (train_apava.bat on Windows). After every epoch the model is scored on the validation patients, and only the best version is kept.',
    points: [
      'Loss: cross-entropy, balanced so both groups count equally · Optimizer: AdamW, learning rate 1e-4',
      'Learning-rate schedule: cosine annealing',
      'Batch size 64 · up to 60 epochs · gradient clipping at 4.0',
      'Early stopping: stop after 15 epochs without improvement in validation F1',
      'Fixed random seed (41) for reproducibility · trained on CPU',
    ],
    detail: 'Best weights: checkpoints/LEADv2/supervised/LEADv2/S-APAVA-Run/nh4_el4_dm128_df256_seed41/checkpoint.pth',
  },
  {
    group: 'Training',
    title: 'Evaluate on unseen patients',
    summary: 'The saved model is evaluated on the validation and test patients with standard classification metrics, calculated per 1-second sample. Results are written to results/…/S-APAVA-Run/results.txt.',
    results: true,
    detail: 'With only 15 training subjects the model is a working prototype, not a clinical tool. It gets about 3 in 10 single clips wrong, in both directions; averaged per person, 4 of the 8 people it was not trained on are clearly right and the other 4 are too close to 50% to call, which the app shows as Uncertain. Larger datasets and LEAD\'s pre-trained weights are the most promising ways to improve it.',
  },
  {
    group: 'Application',
    title: 'Build the inference service',
    summary: 'A Flask server (app.py) loads the trained checkpoint once at start-up and serves predictions through a small JSON API.',
    points: [
      'Clip prediction: normalize → LEADv2 → softmax → probability of AD vs HC',
      'Patient prediction: averages probabilities over up to 25 clips (up to 120 for recordings uploaded to an account) and also reports the majority vote',
      'Spectral biomarkers from Welch power spectra: theta/alpha ratio, slowing index, dominant frequency',
      'Accepts clinical recordings (EDF, BDF, GDF, EEGLAB, Neuroscan, FIF, BrainVision) and CSV files, and converts them to 16 channels at 200 Hz',
    ],
    detail: 'Endpoints: /api/status · /api/patients · /api/eeg-sample · /api/predict · /api/upload-custom · /api/sample-datasets',
  },
  {
    group: 'Application',
    title: 'Design the web interface',
    summary: 'A React front end lets anyone explore the data and the model without writing code.',
    points: [
      'Diagnostic Studio: 16-channel EEG viewer, brain-lobe filters, signal gain and a sweeping cursor',
      'Prediction panel with confidence gauge and multi-clip consensus',
      'Interactive 10-20 scalp map with per-electrode theta/alpha ratio',
      'Upload your own recording · printable report',
      'Accounts for doctors, patients, users and developers, with reports, prescriptions and messages (portal.py, SQLite)',
      'This website: background on EEG, the workflow, the architecture and feedback',
    ],
  },
  {
    group: 'Application',
    title: 'Package and document',
    summary: 'The project is packaged so it can be installed and run on another computer in a few steps (Windows, macOS or Linux).',
    points: [
      'install.bat / install.ps1: creates a Python virtual environment and installs dependencies',
      'run_demo.bat / run_demo.ps1: starts the server and opens the browser',
      'train_apava.bat / train_apava.ps1: retrains the model from scratch',
      'Ready-made sample recordings and a blank 16-channel CSV template',
      'Software Requirements Specification (SRS) and a beginner\'s guide',
    ],
  },
];

const RESULT_ROWS = [
  ['Accuracy', '68.3%', '69.5%'],
  ['Precision', '67.3%', '69.2%'],
  ['Recall (sensitivity)', '67.2%', '69.9%'],
  ['F1 score', '67.3%', '69.2%'],
  ['AUROC', '74.1%', '74.1%'],
  ['AUPRC', '71.6%', '69.9%'],
];

const GROUP_COLORS = {
  Plan: 'text-cyan-300 border-cyan-400/40 bg-cyan-500/10',
  Data: 'text-amber-300 border-amber-400/40 bg-amber-500/10',
  Model: 'text-purple-300 border-purple-400/40 bg-purple-500/10',
  Training: 'text-rose-300 border-rose-400/40 bg-rose-500/10',
  Application: 'text-emerald-300 border-emerald-400/40 bg-emerald-500/10',
};

const TECH_STACK = [
  ['Python 3', 'Core language'],
  ['PyTorch', 'Model and training'],
  ['NumPy · SciPy', 'Signal processing, resampling, spectra'],
  ['MNE-Python', 'EEG montages and preprocessing'],
  ['scikit-learn', 'Evaluation metrics'],
  ['Flask', 'Web server and API'],
  ['React · Tailwind CSS', 'User interface'],
  ['Jupyter', 'Data preprocessing notebooks'],
];

function ResultsTable() {
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-white/10 bg-black/60">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-white/70 text-xs uppercase tracking-wider">
            <th className="text-left px-4 py-2.5 font-medium">Metric</th>
            <th className="text-right px-4 py-2.5 font-medium">Validation (4 patients)</th>
            <th className="text-right px-4 py-2.5 font-medium">Test (4 patients)</th>
          </tr>
        </thead>
        <tbody>
          {RESULT_ROWS.map(([m, v, t]) => (
            <tr key={m} className="border-t border-white/5">
              <td className="px-4 py-2 text-white/80">{m}</td>
              <td className="px-4 py-2 text-right font-mono text-white/80">{v}</td>
              <td className="px-4 py-2 text-right font-mono text-cyan-300">{t}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function WorkflowPage() {
  const groups = Object.keys(GROUP_COLORS);
  return (
    <>
      <PageHero
        badge="How the project was built"
        badgeIcon={<Activity className="h-3.5 w-3.5" />}
        title="Project workflow"
        subtitle="Every stage of the project, from defining the problem and preparing the EEG data to training, evaluating and deploying the model as a web application. It describes the built-in AI engine, trained on APAVA."
      />

      {/* Phase overview */}
      <Section>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {groups.map((g) => {
            const phases = WORKFLOW_PHASES.map((p, i) => ({ ...p, n: i + 1 })).filter(p => p.group === g);
            return (
              <a key={g} href={`#phase-${phases[0].n}`} className="liquid-glass rounded-2xl p-4 border border-white/10 bg-black/40 hover:border-white/30 transition block">
                <span className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full border ${GROUP_COLORS[g]}`}>{g}</span>
                <div className="mt-2 text-xs text-white/75">Steps {phases[0].n}–{phases[phases.length - 1].n}</div>
                <div className="mt-1 text-sm text-white/85">{phases.map(p => p.title).join(' · ')}</div>
              </a>
            );
          })}
        </div>
      </Section>

      {/* Detailed timeline */}
      <Section className="!pt-4">
        <ol className="relative border-l border-white/15 ml-4 sm:ml-6 space-y-8">
          {WORKFLOW_PHASES.map((p, i) => (
            <li key={p.title} id={`phase-${i + 1}`} className="pl-8 sm:pl-10 scroll-mt-32">
              <span className="absolute -left-[17px] flex h-[34px] w-[34px] items-center justify-center rounded-full bg-black border border-cyan-400/60 text-xs font-mono text-cyan-300 shadow-[0_0_15px_rgba(0,240,255,0.25)]">
                {String(i + 1).padStart(2, '0')}
              </span>
              <GlassCard>
                <div className="flex flex-wrap items-center gap-3 mb-2">
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${GROUP_COLORS[p.group]}`}>{p.group}</span>
                  <h3 className="text-lg sm:text-xl font-semibold text-white">{p.title}</h3>
                </div>
                <p className="text-sm text-white/80 leading-relaxed max-w-4xl">{p.summary}</p>
                {p.points && (
                  <ul className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
                    {p.points.map(pt => (
                      <li key={pt} className="text-sm text-white/80 flex gap-2.5">
                        <span className="text-cyan-400 mt-[3px] text-xs">▸</span><span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {p.results && <ResultsTable />}
                {p.detail && (
                  <div className="mt-4 pt-3 border-t border-white/10 text-xs font-mono text-white/70 leading-relaxed">{p.detail}</div>
                )}
              </GlassCard>
            </li>
          ))}
        </ol>
      </Section>

      {/* Tech stack */}
      <Section eyebrow="Tools" title="Technology stack">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {TECH_STACK.map(([name, use]) => (
            <GlassCard key={name} className="!p-4">
              <div className="text-sm font-semibold text-white">{name}</div>
              <div className="text-xs text-white/70 mt-1">{use}</div>
            </GlassCard>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="/architecture" className="liquid-glass rounded-full px-6 py-3 text-sm text-white hover:bg-white/10 flex items-center gap-2 transition">
            <Layers className="h-4 w-4 text-purple-400" /> Next: model architecture <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </Section>

      <StudioBanner />
    </>
  );
}

renderSitePage(WorkflowPage);
