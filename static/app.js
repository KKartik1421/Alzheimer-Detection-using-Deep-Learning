/**
 * LEAD-AI: Deep Learning EEG Diagnostic Platform
 * 4-Stage Presentation Controller & Oscilloscope Canvas Renderer
 */

// Application State
const state = {
  currentStage: 'stageWelcome', // 'stageWelcome', 'stageArchitecture', 'stageConcepts', 'stageDashboard'
  dataSourceMode: 'apava', // 'apava', 'sample', 'upload'
  activeSubjectId: 1,
  activeSampleFile: 'sample_1_alzheimers_patient.csv',
  activeClipIdx: 0,
  totalClips: 1,
  currentTraces: null,
  channelNames: [],
  channelPowers: [],
  spectralMetrics: null,
  electrodes2D: {},
  gainScale: 1.0,
  activeLobeFilter: 'all',
  isSweeping: false,
  sweepAnimId: null,
  sweepProgress: 0.0,
  highlightedChannel: null,
  lastPrediction: null,
  isAnalyzing: false
};

// Lobe to Channel mappings
const LOBE_CHANNELS = {
  'Frontal': ['Fp1', 'Fp2', 'F3', 'F4'],
  'Central': ['C3', 'C4'],
  'Temporal': ['F7', 'F8', 'T7', 'T8', 'P7', 'P8'],
  'Parietal': ['P3', 'P4'],
  'Occipital': ['O1', 'O2']
};

const LOBE_COLORS = {
  'Frontal': '#00f0ff',
  'Central': '#3b82f6',
  'Temporal': '#f59e0b',
  'Parietal': '#a855f7',
  'Occipital': '#f43f5e'
};

// DOM Elements
const el = {
  btnGoHome: document.getElementById('btnGoHome'),
  btnQuickToDashboard: document.getElementById('btnQuickToDashboard'),
  modelStatusText: document.getElementById('modelStatusText'),
  paramCountBadge: document.getElementById('paramCountBadge'),
  btnStartTour: document.getElementById('btnStartTour'),
  btnDirectDashboard: document.getElementById('btnDirectDashboard'),
  btnBackToWelcome: document.getElementById('btnBackToWelcome'),
  btnToConcepts: document.getElementById('btnToConcepts'),
  btnBackToArchitecture: document.getElementById('btnBackToArchitecture'),
  btnLaunchDashboard: document.getElementById('btnLaunchDashboard'),
  tabApava: document.getElementById('tabApava'),
  tabCustomSamples: document.getElementById('tabCustomSamples'),
  tabUploadCustom: document.getElementById('tabUploadCustom'),
  groupPatientSelect: document.getElementById('groupPatientSelect'),
  groupSampleSelect: document.getElementById('groupSampleSelect'),
  patientSelect: document.getElementById('patientSelect'),
  sampleSelect: document.getElementById('sampleSelect'),
  btnQuickAD: document.getElementById('btnQuickAD'),
  btnQuickHC: document.getElementById('btnQuickHC'),
  clipSlider: document.getElementById('clipSlider'),
  clipTimeLabel: document.getElementById('clipTimeLabel'),
  clipCounterBadge: document.getElementById('clipCounterBadge'),
  btnPrevClip: document.getElementById('btnPrevClip'),
  btnNextClip: document.getElementById('btnNextClip'),
  btnSweepMode: document.getElementById('btnSweepMode'),
  sweepCursor: document.getElementById('sweepCursor'),
  sweepLabel: document.getElementById('sweepLabel'),
  btnRunInference: document.getElementById('btnRunInference'),
  eegCanvas: document.getElementById('eegCanvas'),
  gainDisplay: document.getElementById('gainDisplay'),
  btnGainUp: document.getElementById('btnGainUp'),
  btnGainDown: document.getElementById('btnGainDown'),
  btnGainReset: document.getElementById('btnGainReset'),
  samplingRateTag: document.getElementById('samplingRateTag'),
  trueLabelBadge: document.getElementById('trueLabelBadge'),
  diagnosisBanner: document.getElementById('diagnosisBanner'),
  diagnosisIcon: document.getElementById('diagnosisIcon'),
  diagnosisTitle: document.getElementById('diagnosisTitle'),
  gaugeProgress: document.getElementById('gaugeProgress'),
  gaugePercent: document.getElementById('gaugePercent'),
  probAdText: document.getElementById('probAdText'),
  probControlText: document.getElementById('probControlText'),
  barAd: document.getElementById('barAd'),
  barControl: document.getElementById('barControl'),
  votingRatio: document.getElementById('votingRatio'),
  voteSegAd: document.getElementById('voteSegAd'),
  voteSegHc: document.getElementById('voteSegHc'),
  adVotesCount: document.getElementById('adVotesCount'),
  hcVotesCount: document.getElementById('hcVotesCount'),
  bioTarVal: document.getElementById('bioTarVal'),
  bioTarBadge: document.getElementById('bioTarBadge'),
  bioPtTarVal: document.getElementById('bioPtTarVal'),
  bioDomFreqVal: document.getElementById('bioDomFreqVal'),
  bioRhythmType: document.getElementById('bioRhythmType'),
  bioSlowingVal: document.getElementById('bioSlowingVal'),
  electrodesGroup: document.getElementById('electrodesGroup'),
  infoElectrodeName: document.getElementById('infoElectrodeName'),
  infoElectrodeRegion: document.getElementById('infoElectrodeRegion'),
  infoElectrodePower: document.getElementById('infoElectrodePower'),
  infoElectrodeTar: document.getElementById('infoElectrodeTar'),
  customDatasetModal: document.getElementById('customDatasetModal'),
  btnCloseCustomModal: document.getElementById('btnCloseCustomModal'),
  btnDismissCustomModal: document.getElementById('btnDismissCustomModal'),
  sampleCardsContainer: document.getElementById('sampleCardsContainer'),
  dropZone: document.getElementById('dropZone'),
  fileUploadInput: document.getElementById('fileUploadInput'),
  btnBrowseFile: document.getElementById('btnBrowseFile')
};

// Canvas 2D Context
const ctx = el.eegCanvas.getContext('2d');

/* ==========================================================================
   Initialization
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  setupStageNavigation();
  setupEventListeners();
  
  // Check if URL hash specifies stage
  const hash = window.location.hash.replace('#', '');
  if (['stageWelcome', 'stageArchitecture', 'stageConcepts', 'stageDashboard'].includes(hash)) {
    goToStage(hash);
  } else {
    goToStage('stageWelcome');
  }

  window.addEventListener('resize', () => {
    if (state.currentStage === 'stageDashboard') {
      initCanvasSize();
      renderEEGTraces();
    }
  });

  await fetchModelStatus();
  await loadPatientsList();
  await loadSampleDatasetsList();
});

function initCanvasSize() {
  const container = el.eegCanvas.parentElement;
  if (!container) return;
  const dpr = window.devicePixelRatio || 1;
  const rect = container.getBoundingClientRect();
  
  if (rect.width > 0 && rect.height > 0) {
    el.eegCanvas.width = rect.width * dpr;
    el.eegCanvas.height = (rect.height - 24) * dpr;
    ctx.scale(dpr, dpr);
  }
}

/* ==========================================================================
   4-Stage Presentation Navigation
   ========================================================================== */

function setupStageNavigation() {
  // Top Header Stepper Click
  document.querySelectorAll('.step-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-target');
      goToStage(target);
    });
  });

  // Stage 1 Welcome buttons
  if (el.btnStartTour) el.btnStartTour.addEventListener('click', () => goToStage('stageArchitecture'));
  if (el.btnDirectDashboard) el.btnDirectDashboard.addEventListener('click', () => goToStage('stageDashboard'));
  if (el.btnGoHome) el.btnGoHome.addEventListener('click', () => goToStage('stageWelcome'));
  if (el.btnQuickToDashboard) el.btnQuickToDashboard.addEventListener('click', () => goToStage('stageDashboard'));

  // Stage 2 Architecture buttons
  if (el.btnBackToWelcome) el.btnBackToWelcome.addEventListener('click', () => goToStage('stageWelcome'));
  if (el.btnToConcepts) el.btnToConcepts.addEventListener('click', () => goToStage('stageConcepts'));

  // Stage 3 Concepts buttons
  if (el.btnBackToArchitecture) el.btnBackToArchitecture.addEventListener('click', () => goToStage('stageArchitecture'));
  if (el.btnLaunchDashboard) el.btnLaunchDashboard.addEventListener('click', () => goToStage('stageDashboard'));
}

function goToStage(stageId) {
  state.currentStage = stageId;
  window.location.hash = stageId;

  // Toggle active stage
  document.querySelectorAll('.page-stage').forEach(sec => {
    sec.classList.remove('active');
  });
  const targetSec = document.getElementById(stageId);
  if (targetSec) targetSec.classList.add('active');

  // Update Stepper in header
  document.querySelectorAll('.step-nav-btn').forEach(btn => {
    const isTarget = (btn.getAttribute('data-target') === stageId);
    btn.classList.toggle('active', isTarget);
  });

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // If entering dashboard, initialize canvas after DOM layout paint
  if (stageId === 'stageDashboard') {
    setTimeout(() => {
      initCanvasSize();
      renderEEGTraces();
      updateTopomapHalos();
    }, 60);
  }
}

/* ==========================================================================
   Dashboard Event Listeners
   ========================================================================== */

function setupEventListeners() {
  // Mode Tabs
  el.tabApava.addEventListener('click', () => switchDataSourceMode('apava'));
  el.tabCustomSamples.addEventListener('click', () => switchDataSourceMode('sample'));
  el.tabUploadCustom.addEventListener('click', () => {
    el.customDatasetModal.style.display = 'flex';
  });

  // Patient Selector
  el.patientSelect.addEventListener('change', (e) => {
    state.activeSubjectId = parseInt(e.target.value);
    state.activeClipIdx = 0;
    fetchClipData(state.activeSubjectId, 0, true);
  });

  // Sample Selector
  el.sampleSelect.addEventListener('change', (e) => {
    state.activeSampleFile = e.target.value;
    state.activeClipIdx = 0;
    loadCustomSample(state.activeSampleFile, 0);
  });

  // Quick Demo Shortcuts
  el.btnQuickAD.addEventListener('click', () => {
    switchDataSourceMode('apava');
    el.patientSelect.value = '1';
    state.activeSubjectId = 1;
    state.activeClipIdx = 0;
    fetchClipData(1, 0, true);
  });

  el.btnQuickHC.addEventListener('click', () => {
    switchDataSourceMode('apava');
    el.patientSelect.value = '2';
    state.activeSubjectId = 2;
    state.activeClipIdx = 0;
    fetchClipData(2, 0, true);
  });

  // Scrubber Controls
  el.clipSlider.addEventListener('input', (e) => {
    state.activeClipIdx = parseInt(e.target.value);
    if (state.dataSourceMode === 'apava') {
      fetchClipData(state.activeSubjectId, state.activeClipIdx, false);
    } else {
      loadCustomSample(state.activeSampleFile, state.activeClipIdx);
    }
  });

  el.btnPrevClip.addEventListener('click', () => {
    if (state.activeClipIdx > 0) {
      state.activeClipIdx--;
      el.clipSlider.value = state.activeClipIdx;
      if (state.dataSourceMode === 'apava') {
        fetchClipData(state.activeSubjectId, state.activeClipIdx, false);
      } else {
        loadCustomSample(state.activeSampleFile, state.activeClipIdx);
      }
    }
  });

  el.btnNextClip.addEventListener('click', () => {
    if (state.activeClipIdx < state.totalClips - 1) {
      state.activeClipIdx++;
      el.clipSlider.value = state.activeClipIdx;
      if (state.dataSourceMode === 'apava') {
        fetchClipData(state.activeSubjectId, state.activeClipIdx, false);
      } else {
        loadCustomSample(state.activeSampleFile, state.activeClipIdx);
      }
    }
  });

  // Continuous Sweep Toggle
  el.btnSweepMode.addEventListener('click', toggleSweepMode);

  // Gain Zoom Controls
  el.btnGainUp.addEventListener('click', () => {
    state.gainScale = Math.min(6.0, state.gainScale * 1.3);
    el.gainDisplay.textContent = state.gainScale.toFixed(1) + 'x';
    renderEEGTraces();
  });

  el.btnGainDown.addEventListener('click', () => {
    state.gainScale = Math.max(0.2, state.gainScale / 1.3);
    el.gainDisplay.textContent = state.gainScale.toFixed(1) + 'x';
    renderEEGTraces();
  });

  el.btnGainReset.addEventListener('click', () => {
    state.gainScale = 1.0;
    el.gainDisplay.textContent = '1.0x';
    renderEEGTraces();
  });

  // Lobe Filter Buttons
  document.querySelectorAll('.pill-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      state.activeLobeFilter = e.target.getAttribute('data-lobe');
      renderEEGTraces();
    });
  });

  // Run Inference Action Button
  el.btnRunInference.addEventListener('click', triggerDiagnosisInference);

  // Custom Dataset Modal Open/Close
  el.btnCloseCustomModal.addEventListener('click', () => {
    el.customDatasetModal.style.display = 'none';
  });
  el.btnDismissCustomModal.addEventListener('click', () => {
    el.customDatasetModal.style.display = 'none';
  });

  // Drag & Drop File Upload
  setupFileUpload();
}

function switchDataSourceMode(mode) {
  state.dataSourceMode = mode;
  el.tabApava.classList.toggle('active', mode === 'apava');
  el.tabCustomSamples.classList.toggle('active', mode === 'sample');

  if (mode === 'apava') {
    el.groupPatientSelect.style.display = 'flex';
    el.groupSampleSelect.style.display = 'none';
    fetchClipData(state.activeSubjectId, 0, true);
  } else if (mode === 'sample') {
    el.groupPatientSelect.style.display = 'none';
    el.groupSampleSelect.style.display = 'flex';
    loadCustomSample(state.activeSampleFile, 0);
  }
}

/* ==========================================================================
   API Calls: Status, Patients & Samples
   ========================================================================== */

async function fetchModelStatus() {
  try {
    const res = await fetch('/api/status');
    const data = await res.json();
    if (data.model_loaded) {
      el.modelStatusText.textContent = `Model: LEADv2 (${data.model_meta.d_model}d, ${data.model_meta.e_layers}L)`;
      el.paramCountBadge.textContent = `${(data.model_meta.total_params / 1e6).toFixed(2)}M Params`;
      state.channelNames = data.channels;
      state.electrodes2D = data.electrodes_2d;
      renderTopomapElectrodes();
    }
  } catch (err) {
    el.modelStatusText.textContent = 'Server Disconnected';
  }
}

async function loadPatientsList() {
  try {
    const res = await fetch('/api/patients');
    const data = await res.json();
    if (data.patients && data.patients.length > 0) {
      el.patientSelect.innerHTML = '';
      data.patients.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.subject_id;
        const testTag = p.is_test ? '★ TEST SET' : p.split_group.toUpperCase();
        opt.textContent = `Subject ${p.subject_id} [${testTag}] — ${p.diagnosis} (${p.clip_count} clips)`;
        el.patientSelect.appendChild(opt);
      });
      state.activeSubjectId = data.patients[0].subject_id;
      el.patientSelect.value = state.activeSubjectId;
      await fetchClipData(state.activeSubjectId, 0, true);
    }
  } catch (err) {
    el.patientSelect.innerHTML = '<option>Dataset Offline</option>';
  }
}

async function loadSampleDatasetsList() {
  try {
    const res = await fetch('/api/sample-datasets');
    const data = await res.json();
    if (data.samples) {
      el.sampleCardsContainer.innerHTML = '';
      data.samples.forEach(s => {
        const card = document.createElement('div');
        card.className = 'sample-card';
        card.innerHTML = `
          <div class="sample-card-info">
            <h4>${s.title}</h4>
            <p>${s.description}</p>
            <span class="tag tag-cyan">${s.expected_outcome}</span>
          </div>
          <button class="btn btn-sm btn-primary">Load & Inspect</button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          el.customDatasetModal.style.display = 'none';
          switchDataSourceMode('sample');
          el.sampleSelect.value = s.id;
          state.activeSampleFile = s.id;
          loadCustomSample(s.id, 0);
        });
        el.sampleCardsContainer.appendChild(card);
      });
    }
  } catch (err) {
    console.error('Failed to load sample list:', err);
  }
}

async function fetchClipData(subjectId, clipIdx, autoPredict = false) {
  try {
    const res = await fetch(`/api/eeg-sample?subject_id=${subjectId}&clip_idx=${clipIdx}`);
    const data = await res.json();
    if (data.error) return;

    state.currentTraces = data.traces;
    state.channelPowers = data.channel_powers;
    state.spectralMetrics = data.spectral_metrics;
    state.totalClips = data.total_clips;
    state.activeClipIdx = data.clip_idx;

    el.clipSlider.max = Math.max(0, data.total_clips - 1);
    el.clipSlider.value = data.clip_idx;
    const startSec = (data.clip_idx * data.duration_seconds).toFixed(1);
    const endSec = ((data.clip_idx + 1) * data.duration_seconds).toFixed(1);
    el.clipTimeLabel.textContent = `${startSec}s - ${endSec}s`;
    el.clipCounterBadge.textContent = `Clip ${data.clip_idx + 1} / ${data.total_clips}`;
    el.samplingRateTag.textContent = `${data.sampling_rate} Hz Sampling`;

    el.trueLabelBadge.textContent = `Ground Truth: ${data.true_diagnosis}`;
    el.trueLabelBadge.className = 'badge ' + (data.true_label === 1 ? 'badge-ad' : 'badge-control');

    updateBiomarkersDisplay(data.spectral_metrics);
    renderEEGTraces();
    updateTopomapHalos();

    if (autoPredict) {
      await triggerDiagnosisInference();
    }
  } catch (err) {
    console.error('Failed to fetch clip:', err);
  }
}

async function loadCustomSample(filename, clipIdx = 0) {
  try {
    const res = await fetch(`/api/load-sample?filename=${filename}&clip_idx=${clipIdx}`);
    const data = await res.json();
    if (data.error) {
      alert(data.error);
      return;
    }

    state.currentTraces = data.traces;
    state.channelPowers = data.channel_powers;
    state.spectralMetrics = data.spectral_metrics;
    state.totalClips = data.total_clips;
    state.activeClipIdx = data.clip_idx;

    el.clipSlider.max = Math.max(0, data.total_clips - 1);
    el.clipSlider.value = data.clip_idx;
    el.clipCounterBadge.textContent = `Clip ${data.clip_idx + 1} / ${data.total_clips}`;
    el.clipTimeLabel.textContent = `${(data.clip_idx * 1.0).toFixed(1)}s - ${((data.clip_idx + 1) * 1.0).toFixed(1)}s`;

    el.trueLabelBadge.textContent = `File: ${filename}`;
    el.trueLabelBadge.className = 'badge';

    updateBiomarkersDisplay(data.spectral_metrics);
    renderEEGTraces();
    updateTopomapHalos();

    if (data.prediction) {
      renderPredictionResults({
        subject_level: {
          confidence: data.prediction.confidence,
          prob_ad: data.prediction.prob_ad,
          prob_control: data.prediction.prob_control,
          pred_diagnosis: data.prediction.pred_diagnosis,
          pred_label: data.prediction.pred_label,
          votes_ad: data.prediction.pred_label === 1 ? 1 : 0,
          votes_control: data.prediction.pred_label === 0 ? 1 : 0,
          evaluated_clips: 1
        }
      });
    }
  } catch (err) {
    console.error('Failed to load sample:', err);
  }
}

/* ==========================================================================
   File Upload Handling
   ========================================================================== */

function setupFileUpload() {
  el.btnBrowseFile.addEventListener('click', (e) => {
    e.stopPropagation();
    el.fileUploadInput.click();
  });

  el.dropZone.addEventListener('click', () => {
    el.fileUploadInput.click();
  });

  el.dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    el.dropZone.classList.add('dragover');
  });

  el.dropZone.addEventListener('dragleave', () => {
    el.dropZone.classList.remove('dragover');
  });

  el.dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    el.dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
      uploadCustomFile(e.dataTransfer.files[0]);
    }
  });

  el.fileUploadInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      uploadCustomFile(e.target.files[0]);
    }
  });
}

async function uploadCustomFile(file) {
  const formData = new FormData();
  formData.append('file', file);

  try {
    el.dropZone.innerHTML = `<h4>Uploading and analyzing ${file.name}...</h4><p>Running LEAD model inference...</p>`;
    const res = await fetch('/api/upload-custom', {
      method: 'POST',
      body: formData
    });
    const data = await res.json();
    if (data.error) {
      alert('Upload failed: ' + data.error);
      resetDropZoneUI();
      return;
    }

    el.customDatasetModal.style.display = 'none';
    resetDropZoneUI();

    state.currentTraces = data.traces;
    state.channelPowers = data.channel_powers;
    state.spectralMetrics = data.spectral_metrics;
    state.totalClips = data.total_clips;
    state.activeClipIdx = 0;

    el.trueLabelBadge.textContent = `Uploaded: ${data.filename}`;
    el.clipSlider.max = Math.max(0, data.total_clips - 1);
    el.clipSlider.value = 0;
    el.clipCounterBadge.textContent = `Clip 1 / ${data.total_clips}`;

    updateBiomarkersDisplay(data.spectral_metrics);
    renderEEGTraces();
    updateTopomapHalos();

    if (data.prediction) {
      renderPredictionResults({
        subject_level: data.prediction
      });
    }
  } catch (err) {
    alert('Upload error: ' + err.message);
    resetDropZoneUI();
  }
}

function resetDropZoneUI() {
  el.dropZone.innerHTML = `
    <input type="file" id="fileUploadInput" accept=".csv,.json,.npy" style="display: none;">
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
    <h4>Drag & Drop your EEG File here (.csv, .json, .npy)</h4>
    <p>or <button class="btn btn-sm btn-outline" id="btnBrowseFile">Browse Computer</button></p>
    <div class="file-requirements">
      <span>✓ Requires 16 channels matching standard 10-20 montage</span>
      <span>✓ 200 Hz recommended (200 rows = 1 second)</span>
    </div>
  `;
  setupFileUpload();
}

/* ==========================================================================
   Continuous Bedside Sweep Mode
   ========================================================================== */

function toggleSweepMode() {
  state.isSweeping = !state.isSweeping;
  el.btnSweepMode.classList.toggle('active', state.isSweeping);
  el.sweepCursor.style.display = state.isSweeping ? 'block' : 'none';
  el.sweepLabel.textContent = state.isSweeping ? 'Sweeping (Bedside)' : 'Continuous Sweep';

  if (state.isSweeping) {
    state.sweepProgress = 0.0;
    runSweepLoop();
  } else {
    if (state.sweepAnimId) cancelAnimationFrame(state.sweepAnimId);
  }
}

function runSweepLoop() {
  if (!state.isSweeping) return;

  state.sweepProgress += 0.007;
  const canvasWidth = el.eegCanvas.clientWidth;
  el.sweepCursor.style.left = `${state.sweepProgress * canvasWidth}px`;

  if (state.sweepProgress >= 1.0) {
    state.sweepProgress = 0.0;
    if (state.activeClipIdx < state.totalClips - 1) {
      state.activeClipIdx++;
    } else {
      state.activeClipIdx = 0;
    }
    el.clipSlider.value = state.activeClipIdx;
    if (state.dataSourceMode === 'apava') {
      fetchClipData(state.activeSubjectId, state.activeClipIdx, false);
    } else {
      loadCustomSample(state.activeSampleFile, state.activeClipIdx);
    }
  }

  state.sweepAnimId = requestAnimationFrame(runSweepLoop);
}

/* ==========================================================================
   Oscilloscope Canvas Rendering
   ========================================================================== */

function renderEEGTraces() {
  if (!state.currentTraces) return;

  const w = el.eegCanvas.clientWidth;
  const h = el.eegCanvas.clientHeight;
  if (w <= 0 || h <= 0) return;

  ctx.clearRect(0, 0, w, h);

  let displayChannels = state.channelNames;
  if (state.activeLobeFilter !== 'all') {
    const targetLobeChannels = LOBE_CHANNELS[state.activeLobeFilter] || [];
    displayChannels = state.channelNames.filter(ch => targetLobeChannels.includes(ch));
  }

  const numChannels = displayChannels.length;
  if (numChannels === 0) return;

  const rowHeight = h / numChannels;
  const paddingLeft = 58;
  const plotWidth = w - paddingLeft - 20;

  // Background Grid Lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= numChannels; i++) {
    const y = Math.floor(i * rowHeight) + 0.5;
    ctx.beginPath();
    ctx.moveTo(paddingLeft - 10, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Vertical time grid lines (every 0.25s)
  for (let s = 0; s <= 4; s++) {
    const x = Math.floor(paddingLeft + (s / 4) * plotWidth) + 0.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  // Draw Channel Waves
  displayChannels.forEach((chName, idx) => {
    const data = state.currentTraces[chName];
    if (!data || data.length === 0) return;

    const centerY = rowHeight * idx + rowHeight / 2;
    const lobeInfo = state.electrodes2D[chName] ? state.electrodes2D[chName].lobe : 'Frontal';
    const traceColor = LOBE_COLORS[lobeInfo] || '#00f0ff';
    const isHighlighted = (state.highlightedChannel === chName);

    ctx.fillStyle = isHighlighted ? '#ffffff' : traceColor;
    ctx.font = isHighlighted ? 'bold 12px "JetBrains Mono"' : '11px "JetBrains Mono"';
    ctx.textAlign = 'right';
    ctx.fillText(chName, paddingLeft - 16, centerY + 4);

    ctx.beginPath();
    ctx.arc(paddingLeft - 10, centerY, 3, 0, Math.PI * 2);
    ctx.fillStyle = traceColor;
    ctx.fill();

    ctx.beginPath();
    ctx.strokeStyle = isHighlighted ? '#ffffff' : traceColor;
    ctx.lineWidth = isHighlighted ? 2.2 : 1.2;

    const stepX = plotWidth / (data.length - 1);
    for (let t = 0; t < data.length; t++) {
      const val = data[t];
      const y = centerY - val * 0.18 * state.gainScale;
      const x = paddingLeft + t * stepX;
      if (t === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  });
}

/* ==========================================================================
   10-20 Scalp Topomap SVG
   ========================================================================== */

function renderTopomapElectrodes() {
  el.electrodesGroup.innerHTML = '';
  Object.entries(state.electrodes2D).forEach(([name, coord]) => {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'electrode-node');
    g.setAttribute('data-name', name);

    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', coord.x);
    circle.setAttribute('cy', coord.y);
    circle.setAttribute('r', '0.09');
    circle.setAttribute('fill', coord.color || '#3b82f6');
    circle.setAttribute('stroke', '#ffffff');
    circle.setAttribute('stroke-width', '0.015');

    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', coord.x);
    text.setAttribute('y', coord.y);
    text.textContent = name;

    g.appendChild(circle);
    g.appendChild(text);

    g.addEventListener('mouseenter', () => {
      state.highlightedChannel = name;
      renderEEGTraces();
      el.infoElectrodeName.textContent = `Electrode: ${name} (${coord.lobe} Lobe)`;
      el.infoElectrodeRegion.textContent = `Region: ${coord.region}`;

      const chIdx = state.channelNames.indexOf(name);
      if (chIdx !== -1 && state.channelPowers[chIdx] !== undefined) {
        el.infoElectrodePower.textContent = `Signal Variance: ${state.channelPowers[chIdx].toFixed(2)} uV²`;
      }
      if (state.spectralMetrics && state.spectralMetrics.tar_channels && state.spectralMetrics.tar_channels[name]) {
        el.infoElectrodeTar.textContent = `Local TAR: ${state.spectralMetrics.tar_channels[name]} (Theta/Alpha)`;
      }
    });

    g.addEventListener('mouseleave', () => {
      state.highlightedChannel = null;
      renderEEGTraces();
      el.infoElectrodeName.textContent = 'Electrode: None';
      el.infoElectrodeRegion.textContent = 'Region: Hover over an electrode circle';
      el.infoElectrodePower.textContent = 'Signal Energy: --';
      el.infoElectrodeTar.textContent = 'Electrode TAR: --';
    });

    el.electrodesGroup.appendChild(g);
  });
}

function updateTopomapHalos() {
  if (!state.channelPowers || state.channelPowers.length === 0) return;
  const maxPower = Math.max(...state.channelPowers, 1.0);

  state.channelNames.forEach((ch, idx) => {
    const node = el.electrodesGroup.querySelector(`[data-name="${ch}"] circle`);
    if (node) {
      const powerNorm = state.channelPowers[idx] / maxPower;
      const r = 0.08 + powerNorm * 0.04;
      node.setAttribute('r', r.toFixed(3));
    }
  });
}

/* ==========================================================================
   Clinical Biomarkers Update
   ========================================================================== */

function updateBiomarkersDisplay(bm) {
  if (!bm) return;

  el.bioTarVal.textContent = bm.avg_tar;
  el.bioPtTarVal.textContent = bm.pt_tar;
  el.bioDomFreqVal.textContent = `${bm.dominant_frequency_hz} Hz`;
  el.bioSlowingVal.textContent = bm.slowing_index;

  if (bm.avg_tar >= 1.3) {
    el.bioTarBadge.textContent = 'Pathological Slowing';
    el.bioTarBadge.className = 'bio-badge pathological';
    el.bioRhythmType.textContent = 'Theta Dominated (4-8Hz)';
  } else {
    el.bioTarBadge.textContent = 'Normal Alpha Rhythm';
    el.bioTarBadge.className = 'bio-badge normal';
    el.bioRhythmType.textContent = 'Alpha Dominated (8-12Hz)';
  }
}

/* ==========================================================================
   AI Diagnostic Inference
   ========================================================================== */

async function triggerDiagnosisInference() {
  if (state.isAnalyzing) return;
  state.isAnalyzing = true;

  el.btnRunInference.disabled = true;
  el.btnRunInference.innerHTML = `
    <span class="spinner"></span>
    Analyzing Brain Dynamics...
  `;

  try {
    const res = await fetch('/api/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subject_id: state.activeSubjectId,
        clip_idx: state.activeClipIdx,
        run_full_subject: true
      })
    });
    const data = await res.json();
    if (data.error) {
      alert(data.error);
      return;
    }

    renderPredictionResults(data);
    if (data.spectral_metrics) {
      updateBiomarkersDisplay(data.spectral_metrics);
    }
  } catch (err) {
    console.error('Diagnosis failed:', err);
  } finally {
    state.isAnalyzing = false;
    el.btnRunInference.disabled = false;
    el.btnRunInference.innerHTML = `
      <svg class="sparkle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3z"/>
      </svg>
      Run Diagnostic AI
    `;
  }
}

function renderPredictionResults(data) {
  const sub = data.subject_level;
  const isAD = sub.pred_label === 1;

  el.diagnosisBanner.className = `diagnosis-banner ${isAD ? 'ad' : 'healthy'}`;
  el.diagnosisIcon.textContent = isAD ? '⚠️' : '✅';
  el.diagnosisTitle.textContent = sub.pred_diagnosis;

  const adPercent = Math.round(sub.prob_ad * 100);
  const controlPercent = Math.round(sub.prob_control * 100);
  el.gaugePercent.textContent = `${adPercent}%`;

  const circumference = 2 * Math.PI * 50;
  const offset = circumference - (adPercent / 100) * circumference;
  el.gaugeProgress.style.strokeDashoffset = offset;
  el.gaugeProgress.style.stroke = isAD ? '#f43f5e' : '#10b981';

  el.probAdText.textContent = `${adPercent}%`;
  el.probControlText.textContent = `${controlPercent}%`;
  el.barAd.style.width = `${adPercent}%`;
  el.barControl.style.width = `${controlPercent}%`;

  const totalVotes = (sub.votes_ad + sub.votes_control) || 1;
  const adVotePct = (sub.votes_ad / totalVotes) * 100;
  const hcVotePct = (sub.votes_control / totalVotes) * 100;

  el.votingRatio.textContent = `${Math.max(sub.votes_ad, sub.votes_control)} / ${sub.evaluated_clips} clips (${sub.consensus_ratio ? sub.consensus_ratio.toFixed(0) : 100}%)`;
  el.voteSegAd.style.width = `${adVotePct}%`;
  el.voteSegHc.style.width = `${hcVotePct}%`;
  el.adVotesCount.textContent = sub.votes_ad;
  el.hcVotesCount.textContent = sub.votes_control;
}
