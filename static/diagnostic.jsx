const { useState, useEffect, useRef } = React;

// --- Pure React SVG Icons ---
const ArrowLeft = ({ className = "h-4 w-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </svg>
);

const Activity = ({ className = "h-4 w-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
  </svg>
);

const Sparkles = ({ className = "h-4 w-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3z" />
  </svg>
);

const UploadCloud = ({ className = "h-5 w-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="16 16 12 12 8 16" />
    <line x1="12" y1="12" x2="12" y2="21" />
    <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
    <polyline points="16 16 12 12 8 16" />
  </svg>
);

const Download = ({ className = "h-4 w-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const Printer = ({ className = "h-4 w-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 6 2 18 2 18 9" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </svg>
);

const X = ({ className = "h-5 w-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

const Play = ({ className = "h-3.5 w-3.5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <polygon points="5 3 19 12 5 21 5 3" />
  </svg>
);

const Pause = ({ className = "h-3.5 w-3.5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <rect x="6" y="4" width="4" height="16" />
    <rect x="14" y="4" width="4" height="16" />
  </svg>
);

// Standard 10-20 2D Coordinates for Scalp Topomap
const ELECTRODE_COORDS_2D = {
  'Fp1': { x: 75,  y: 45, region: 'Pre-Frontal Left', lobe: 'Frontal', color: '#38bdf8' },
  'Fp2': { x: 145, y: 45, region: 'Pre-Frontal Right', lobe: 'Frontal', color: '#38bdf8' },
  'F7':  { x: 30,  y: 85, region: 'Anterior Temporal Left', lobe: 'Temporal', color: '#fbbf24' },
  'F3':  { x: 70,  y: 85, region: 'Frontal Left', lobe: 'Frontal', color: '#38bdf8' },
  'F4':  { x: 150, y: 85, region: 'Frontal Right', lobe: 'Frontal', color: '#38bdf8' },
  'F8':  { x: 190, y: 85, region: 'Anterior Temporal Right', lobe: 'Temporal', color: '#fbbf24' },
  'T7':  { x: 22,  y: 135, region: 'Mid Temporal Left', lobe: 'Temporal', color: '#fbbf24' },
  'C3':  { x: 70,  y: 135, region: 'Central Left', lobe: 'Central', color: '#818cf8' },
  'C4':  { x: 150, y: 135, region: 'Central Right', lobe: 'Central', color: '#818cf8' },
  'T8':  { x: 198, y: 135, region: 'Mid Temporal Right', lobe: 'Temporal', color: '#fbbf24' },
  'P7':  { x: 30,  y: 185, region: 'Posterior Temporal Left', lobe: 'Temporal', color: '#fbbf24' },
  'P3':  { x: 70,  y: 185, region: 'Parietal Left', lobe: 'Parietal', color: '#c084fc' },
  'P4':  { x: 150, y: 185, region: 'Parietal Right', lobe: 'Parietal', color: '#c084fc' },
  'P8':  { x: 190, y: 185, region: 'Posterior Temporal Right', lobe: 'Temporal', color: '#fbbf24' },
  'O1':  { x: 75,  y: 225, region: 'Occipital Left', lobe: 'Occipital', color: '#fb7185' },
  'O2':  { x: 145, y: 225, region: 'Occipital Right', lobe: 'Occipital', color: '#fb7185' },
};

const LOBE_COLORS = {
  'Frontal': '#38bdf8',
  'Central': '#818cf8',
  'Temporal': '#fbbf24',
  'Parietal': '#c084fc',
  'Occipital': '#fb7185'
};

const LOBE_CHANNELS = {
  'Frontal': ['Fp1', 'Fp2', 'F3', 'F4'],
  'Central': ['C3', 'C4'],
  'Temporal': ['F7', 'F8', 'T7', 'T8', 'P7', 'P8'],
  'Parietal': ['P3', 'P4'],
  'Occipital': ['O1', 'O2']
};

// The server names its metrics avg_tar / pt_tar / dominant_frequency_hz;
// give them the names the Studio displays.
const rhythmName = (hz) => (hz == null ? '' : hz < 4 ? 'Delta' : hz < 8 ? 'Theta' : hz <= 13 ? 'Alpha' : 'Beta');
const withMetricNames = (m) => {
  if (!m) return m;
  const hz = m.dominant_peak_hz ?? m.dominant_frequency_hz;
  return {
    ...m,
    tar_global: m.tar_global ?? m.avg_tar,
    tar_parietal_temporal: m.tar_parietal_temporal ?? m.pt_tar,
    dominant_peak_hz: hz,
    dominant_rhythm: m.dominant_rhythm ?? rhythmName(hz),
  };
};

// Saved recordings (a doctor's report, a patient's released report or the
// account's own upload) open with ?evaluation=<id> or ?recording=<id>
const STUDIO_PARAMS = new URLSearchParams(window.location.search);
const LINKED_SOURCE = ['evaluation', 'recording']
  .map(k => (/^\d+$/.test(STUDIO_PARAMS.get(k) || '') ? { source: k, id: Number(STUDIO_PARAMS.get(k)) } : null))
  .find(Boolean) || null;
const ROLE_LABELS = { doctor: 'Doctor', patient: 'Patient', researcher: 'User', developer: 'Developer' };
const RAW_ACCEPT = '.edf,.bdf,.gdf,.set,.cnt,.fif,.zip';
const CSV_ACCEPT = '.csv,.tsv,.txt';
const fmtDuration = (s) => {
  if (s === null || s === undefined) return '–';
  const total = Math.round(s);
  const m = Math.floor(total / 60), sec = total % 60;
  return m ? `${m} min ${String(sec).padStart(2, '0')} s` : `${sec} s`;
};
// Recording-level biomarkers win over the current clip's, which still feed the electrode map
const mergeMetrics = (clip, recording) => {
  const rec = Object.fromEntries(Object.entries(recording || {}).filter(([, v]) => v !== null && v !== undefined));
  return withMetricNames({ ...(clip || {}), ...rec, band_power: clip?.band_power });
};

// Theta/alpha ratio from which the server reports slowing
const TAR_SLOWING = 1.3;
const fixed = (v, digits = 2, empty = '–') => (typeof v === 'number' && Number.isFinite(v) ? v.toFixed(digits) : empty);
// JSON reply, or an Error with the server's own message
const getJson = async (url, opts) => {
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(data.error || `The server could not answer (${res.status}).`);
  return data;
};
// Report text built from the measured values, never from the verdict alone
const interpretation = (level, m) => {
  const ad = level.pred_label === 1;
  const slowing = typeof m?.tar_global === 'number' ? m.tar_global >= TAR_SLOWING : null;
  const unsure = verdictOf(level.prob_ad) === 'uncertain';
  const parts = [unsure
    ? `The model cannot tell the two groups apart in this recording (${Math.round(level.prob_ad * 100)}% Alzheimer's probability over ${level.evaluated_clips} clips). This close to 50% it is often wrong, so this is not a result in either direction.`
    : `The model rates this recording as ${ad ? "more similar to the Alzheimer's group" : 'more similar to the healthy group'} (${Math.round(level.prob_ad * 100)}% Alzheimer's probability over ${level.evaluated_clips} clips).`];
  if (slowing !== null) {
    parts.push(`The theta/alpha ratio is ${m.tar_global.toFixed(2)}, ${slowing ? 'which points to slowing of the background rhythm' : `below the slowing threshold of ${TAR_SLOWING}`}${typeof m.dominant_peak_hz === 'number' ? `, with a dominant frequency of ${m.dominant_peak_hz.toFixed(1)} Hz` : ''}.`);
    if (!unsure && slowing !== ad) parts.push('The biomarkers and the model do not point the same way, so read this result with extra care.');
  }
  parts.push('This is a screening aid, not a diagnosis. A qualified clinician must review it.');
  return parts.join(' ');
};

// Display helpers (look only)
const shortRegion = (region = '') => region
  .replace('Pre-Frontal', 'Prefrontal')
  .replace('Anterior ', 'Ant. ')
  .replace('Posterior ', 'Post. ')
  .replace(/ Left$/, ' L')
  .replace(/ Right$/, ' R');

// Low → high activity: indigo → orchid → rose
const heatColor = (t) => {
  const stops = [[99, 102, 241], [217, 70, 239], [251, 113, 133]];
  const x = Math.max(0, Math.min(1, t)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  const f = x - i;
  const c = stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * f));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
};

function Dialog({ label, className = '', onClose, children }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const before = document.activeElement;
    ref.current.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { closeRef.current(); return; }
      if (e.key !== 'Tab' || !ref.current) return;
      const items = [...ref.current.querySelectorAll('a[href], button:not([disabled]), input:not(.hidden), select, [tabindex="0"]')];
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); if (before && before.focus) before.focus(); };
  }, []);
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}
      className={`fixed inset-0 z-50 modal-scrim flex items-center justify-center p-4 sm:p-6 overflow-y-auto focus:outline-none ${className}`}>
      {children}
    </div>
  );
}

function DiagnosticStudio() {
  const [modelStatus, setModelStatus] = useState({ loaded: null, params: 'Checking…', name: 'LEADv2' });
  const [patients, setPatients] = useState([]);
  const [engine, setEngine] = useState(null); // the running AI engine (see the AI Engine page)
  const [selectedSubjectId, setSelectedSubjectId] = useState(1);
  const [selectedClipIdx, setSelectedClipIdx] = useState(0);
  const [totalClips, setTotalClips] = useState(1);
  const [prediction, setPrediction] = useState(null);
  const [spectralMetrics, setSpectralMetrics] = useState(null);
  const [channelPowers, setChannelPowers] = useState([]);
  const [dataSourceMode, setDataSourceMode] = useState('apava'); // 'apava' | 'sample'
  const [sampleFiles, setSampleFiles] = useState([]);
  const [selectedSampleFile, setSelectedSampleFile] = useState('sample_1_alzheimers_patient.csv');
  const [gainScale, setGainScale] = useState(1.0);
  const [activeLobeFilter, setActiveLobeFilter] = useState('all');
  const [isSweeping, setIsSweeping] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [highlightedChannel, setHighlightedChannel] = useState(null);
  const [hoveredElectrodeInfo, setHoveredElectrodeInfo] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [account, setAccount] = useState(undefined); // undefined while loading, null when logged out
  const [mySources, setMySources] = useState([]);
  const [activeSource, setActiveSource] = useState(null);
  const [uploadMode, setUploadMode] = useState('raw');
  const [uploadFs, setUploadFs] = useState('');
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [sourceError, setSourceError] = useState('');
  const [windowInfo, setWindowInfo] = useState({ fs: 200, seconds: 1 });
  const [report, setReport] = useState(null); // values frozen when the report opens

  const canvasRef = useRef(null);
  const sweepAnimRef = useRef(null);
  const sweepProgressRef = useRef(0.0);
  const isSweepingRef = useRef(true);
  const currentTracesRef = useRef(null);
  const channelNamesRef = useRef(Object.keys(ELECTRODE_COORDS_2D));
  const fileInputRef = useRef(null);
  const activeClipIdxRef = useRef(0);
  const totalClipsRef = useRef(1);
  const dataSourceModeRef = useRef('apava');
  const selectedSubjectIdRef = useRef(1);
  const selectedSampleFileRef = useRef('sample_1_alzheimers_patient.csv');
  const activeLobeFilterRef = useRef('all');
  const gainScaleRef = useRef(1.0);
  const highlightedChannelRef = useRef(null);
  const activeSourceRef = useRef(null);
  const clipRequestRef = useRef(0);      // only the newest clip request may draw
  const inferenceRequestRef = useRef(0); // only the newest prediction may show
  const windowSecondsRef = useRef(1);
  const clipPendingRef = useRef(false);  // Live waits for the clip before asking for the next one
  const clipErrorRef = useRef('');

  // Keep refs in sync with state for animation loop
  useEffect(() => { isSweepingRef.current = isSweeping; }, [isSweeping]);
  useEffect(() => { activeClipIdxRef.current = selectedClipIdx; }, [selectedClipIdx]);
  useEffect(() => { totalClipsRef.current = totalClips; }, [totalClips]);
  useEffect(() => { dataSourceModeRef.current = dataSourceMode; }, [dataSourceMode]);
  useEffect(() => { selectedSubjectIdRef.current = selectedSubjectId; }, [selectedSubjectId]);
  useEffect(() => { selectedSampleFileRef.current = selectedSampleFile; }, [selectedSampleFile]);
  useEffect(() => { activeLobeFilterRef.current = activeLobeFilter; }, [activeLobeFilter]);
  useEffect(() => { gainScaleRef.current = gainScale; }, [gainScale]);
  useEffect(() => { highlightedChannelRef.current = highlightedChannel; }, [highlightedChannel]);

  const handleLobeFilterChange = (lobe) => {
    setActiveLobeFilter(lobe);
    activeLobeFilterRef.current = lobe;
    drawWaveforms();
  };

  const handleGainChange = (factor) => {
    setGainScale(prev => {
      const next = Math.max(0.3, Math.min(4.0, Number((prev * factor).toFixed(2))));
      gainScaleRef.current = next;
      return next;
    });
    drawWaveforms();
  };

  // Bulletproof Canvas Resolution Synchronizer
  const syncCanvasSize = () => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const displayWidth = Math.round(rect.width);
    const displayHeight = Math.round(rect.height);

    // Wait until layout produces a valid positive dimension
    if (displayWidth <= 0 || displayHeight <= 0) return null;

    const targetWidth = Math.round(displayWidth * dpr);
    const targetHeight = Math.round(displayHeight * dpr);

    // Synchronize canvas internal bitmap buffer with display geometry
    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    return { width: displayWidth, height: displayHeight, dpr };
  };

  // Initial mount & reactive layout listeners
  useEffect(() => {
    fetchModelStatus();
    fetchPatients(!LINKED_SOURCE);
    fetchSamples();
    fetchStudioSession();
    
    // Initial sync
    syncCanvasSize();
    startSweepLoop();

    const canvas = canvasRef.current;
    let resizeObserver = null;
    if (canvas && canvas.parentElement && window.ResizeObserver) {
      resizeObserver = new ResizeObserver(() => {
        syncCanvasSize();
        drawWaveforms();
      });
      resizeObserver.observe(canvas.parentElement);
    }

    const handleLayoutChange = () => {
      syncCanvasSize();
      drawWaveforms();
    };

    window.addEventListener('resize', handleLayoutChange);
    window.addEventListener('focus', handleLayoutChange);
    document.addEventListener('visibilitychange', handleLayoutChange);

    return () => {
      window.removeEventListener('resize', handleLayoutChange);
      window.removeEventListener('focus', handleLayoutChange);
      document.removeEventListener('visibilitychange', handleLayoutChange);
      if (resizeObserver) resizeObserver.disconnect();
      if (sweepAnimRef.current) cancelAnimationFrame(sweepAnimRef.current);
    };
  }, []);

  const cohort = engine?.cohort || 'APAVA';
  const savedEngine = dataSourceMode === 'mine' ? activeSource?.recording?.engine : null;
  const savedByOtherEngine = savedEngine && engine && savedEngine !== engine.label ? savedEngine : null;
  const firstAdSubject = patients.find(p => p.label === 1)?.subject_id ?? 1;

  // API Calls
  const fetchModelStatus = async () => {
    try {
      const res = await fetch('/api/status');
      const data = await res.json();
      setEngine(data.engine || null);
      if (data.model_loaded) {
        setModelStatus({
          loaded: true,
          params: `${(data.model_meta.total_params / 1e6).toFixed(2)}M Params`,
          name: data.engine?.custom ? data.engine.name : `LEADv2 (${data.model_meta.d_model}d, ${data.model_meta.e_layers}L)`
        });
        channelNamesRef.current = data.channels || Object.keys(ELECTRODE_COORDS_2D);
      } else {
        setModelStatus({ loaded: false, params: 'Not loaded', name: 'LEADv2' });
      }
    } catch (e) {
      setModelStatus({ loaded: false, params: 'Server offline', name: 'LEADv2' });
    }
  };

  const fetchPatients = async (loadFirst = true) => {
    try {
      const res = await fetch('/api/patients');
      const data = await res.json();
      if (data.patients && data.patients.length > 0) {
        setPatients(data.patients);
        setSelectedSubjectId(data.patients[0].subject_id);
        if (loadFirst) {
          loadPatientClip(data.patients[0].subject_id, 0, true);
        }
      }
    } catch (e) {
      setSourceError('Could not reach the server. Is app.py running?');
    }
  };

  const fetchSamples = async () => {
    try {
      const res = await fetch('/api/sample-datasets');
      const data = await res.json();
      if (data.samples) {
        // The blank template has no signal to show; it stays a download in the upload window
        setSampleFiles(data.samples.filter(s => !/template/i.test(s.id)));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const clearResult = () => {
    inferenceRequestRef.current += 1;
    setIsAnalyzing(false);
    setPrediction(null);
    setSpectralMetrics(null);
    setSourceError('');
  };

  // Shows one clip. `current` is false when a newer request was made meanwhile.
  const showClip = async (url, metricsOf = (d) => withMetricNames(d.spectral_metrics)) => {
    const request = ++clipRequestRef.current;
    clipPendingRef.current = true;
    let data;
    try {
      data = await getJson(url);
      if (!data.traces) throw new Error('This recording has no signal to show.');
    } catch (e) {
      if (request !== clipRequestRef.current) return { current: false, data: null };
      clipPendingRef.current = false;
      clipErrorRef.current = e.message;
      setSourceError(e.message);
      return { current: true, data: null };
    }
    if (request !== clipRequestRef.current) return { current: false, data: null };
    clipPendingRef.current = false;
    currentTracesRef.current = data.traces;
    if (data.channels) channelNamesRef.current = data.channels;
    const clip = data.clip_idx ?? 0;
    const clips = data.total_clips || 1;
    activeClipIdxRef.current = clip;
    totalClipsRef.current = clips;
    windowSecondsRef.current = data.duration_seconds || 1;
    setWindowInfo({ fs: data.sampling_rate || 200, seconds: data.duration_seconds || 1 });
    setChannelPowers(data.channel_powers || []);
    setTotalClips(clips);
    setSelectedClipIdx(clip);
    setSpectralMetrics(metricsOf(data));
    setSourceError(prev => (prev === clipErrorRef.current ? '' : prev));
    drawWaveforms();
    return { current: true, data };
  };

  // `fresh` = another subject was opened: clear the old result and run the model
  const loadPatientClip = async (sid, clipIdx, fresh = false) => {
    if (fresh) clearResult();
    const { current, data } = await showClip(`/api/eeg-sample?subject_id=${sid}&clip_idx=${clipIdx}`);
    if (fresh && current && data) triggerInference(sid);
  };

  const loadSampleFile = async (filename, clipIdx, fresh = false) => {
    if (fresh) clearResult();
    const { data } = await showClip(`/api/load-sample?filename=${encodeURIComponent(filename)}&clip_idx=${clipIdx}`);
    if (data?.prediction) setPrediction({ subject_level: data.prediction });
  };

  // --- The account's own data ---
  const fetchStudioSession = async () => {
    let session = { role: null, sources: [] };
    try {
      session = await (await fetch('/api/studio/session')).json();
    } catch (e) {
      console.error(e);
    }
    setAccount(session.role ? { role: session.role, name: session.name } : null);
    setMySources(session.sources || []);
    if (STUDIO_PARAMS.get('upload') === '1') setShowUploadModal(true);
    if (LINKED_SOURCE) {
      const listed = (session.sources || []).find(s => s.source === LINKED_SOURCE.source && s.id === LINKED_SOURCE.id);
      if (listed) {
        openMySource(listed);
      } else {
        try {
          const res = await fetch(`/api/studio/source?source=${LINKED_SOURCE.source}&id=${LINKED_SOURCE.id}`);
          const data = await res.json();
          if (res.ok) openMySource(data.source);
          else throw new Error(data.error || 'Recording not found.');
        } catch (e) {
          await fetchPatients();
          setSourceError(session.role
            ? `${e.message} Showing the study cohort instead.`
            : 'Log in to open this recording. Showing the study cohort instead.');
        }
      }
    }
  };

  const loadMyClip = (src, clipIdx) => showClip(
    `/api/studio/clip?source=${src.source}&id=${src.id}&clip_idx=${clipIdx}`,
    (d) => mergeMetrics(d.spectral_metrics, src.spectral_metrics));

  const openMySource = (src) => {
    setSourceError('');
    clearResult();
    activeSourceRef.current = src;
    dataSourceModeRef.current = 'mine';
    setActiveSource(src);
    setDataSourceMode('mine');
    setPrediction(src.prediction ? { subject_level: src.prediction } : null);
    setSpectralMetrics(mergeMetrics(null, src.spectral_metrics));
    sweepProgressRef.current = 0;
    window.history.replaceState(null, '', `/studio?${src.source}=${src.id}`);
    loadMyClip(src, 0);
  };

  // Show the saved AI result of the open recording again
  const refreshMyResult = async () => {
    const src = activeSourceRef.current;
    if (!src) return;
    const request = ++inferenceRequestRef.current;
    setIsAnalyzing(true);
    try {
      const data = await getJson(`/api/studio/source?source=${src.source}&id=${src.id}`);
      if (request !== inferenceRequestRef.current) return;
      activeSourceRef.current = data.source;
      setActiveSource(data.source);
      setPrediction(data.source.prediction ? { subject_level: data.source.prediction } : null);
      setSourceError('');
    } catch (e) {
      if (request === inferenceRequestRef.current) setSourceError(e.message);
    } finally {
      if (request === inferenceRequestRef.current) setIsAnalyzing(false);
    }
  };

  // Samples tab: analyse the open sample file again (not the last APAVA subject)
  const rerunSample = async () => {
    setIsAnalyzing(true);
    try {
      await loadSampleFile(selectedSampleFile, selectedClipIdx);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Reads the refs, so the live sweep and the buttons always use the open recording
  const loadClipForMode = (clipIdx) => {
    if (dataSourceModeRef.current === 'apava') loadPatientClip(selectedSubjectIdRef.current, clipIdx);
    else if (dataSourceModeRef.current === 'mine') { if (activeSourceRef.current) loadMyClip(activeSourceRef.current, clipIdx); }
    else loadSampleFile(selectedSampleFileRef.current, clipIdx);
  };
  const loadClipRef = useRef(loadClipForMode);
  loadClipRef.current = loadClipForMode;
  const stepClip = (step) => {
    const next = selectedClipIdx + step;
    if (next < 0 || next >= totalClips) return;
    sweepProgressRef.current = 0; // Live restarts from the clip that was picked
    loadClipForMode(next);
  };

  const leaveMyData = () => {
    activeSourceRef.current = null;
    sweepProgressRef.current = 0;
    if (window.location.search) window.history.replaceState(null, '', '/studio');
  };

  const triggerInference = async (sid = selectedSubjectId) => {
    const request = ++inferenceRequestRef.current;
    setIsAnalyzing(true);
    try {
      const data = await getJson('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject_id: sid })
      });
      if (request !== inferenceRequestRef.current) return;
      if (!data.subject_level) throw new Error('The model did not return a result.');
      setPrediction(data);
      setSourceError(prev => (prev.startsWith('The AI analysis failed') ? '' : prev));
    } catch (e) {
      if (request !== inferenceRequestRef.current) return;
      setPrediction(null); // never leave an old or empty verdict on screen
      setSourceError(`The AI analysis failed: ${e.message}`);
    } finally {
      if (request === inferenceRequestRef.current) setIsAnalyzing(false);
    }
  };

  const handleFileUpload = async (file) => {
    if (uploadBusy) return;
    setUploadStatus('');
    setUploadResult(null);
    setUploadBusy(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('mode', uploadMode);
    if (uploadMode === 'csv' && uploadFs) formData.append('sampling_rate', uploadFs);
    try {
      const res = await fetch('/api/studio/recordings', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setUploadResult(data.source);
        setMySources(prev => [data.source, ...prev]);
        openMySource(data.source);
      } else if (res.status === 401) {
        setAccount(null);
      } else {
        setUploadStatus(`Error: ${data.error}`);
      }
    } catch (e) {
      setUploadStatus(`Upload failed: ${e.message}`);
    } finally {
      setUploadBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const openReport = () => {
    const level = prediction?.subject_level;
    if (!level) return;
    setReport({
      subject: dataSourceMode === 'apava' ? `Subject #${selectedSubjectId} (${cohort})` : sourceLabel,
      level,
      metrics: spectralMetrics,
      scope: dataSourceMode === 'mine' ? 'whole recording' : `clip ${selectedClipIdx + 1} of ${totalClips}`,
      created: new Date().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }),
    });
    setShowReportModal(true);
  };

  const openUploadModal = () => {
    setUploadStatus('');
    setUploadResult(null);
    setShowUploadModal(true);
  };

  // --- 60 FPS Continuous Bedside Sweep Loop ---
  const startSweepLoop = () => {
    if (sweepAnimRef.current) cancelAnimationFrame(sweepAnimRef.current);

    let last = performance.now();
    const animate = (now) => {
      const elapsed = Math.min(100, Math.max(0, now - last)); // a hidden tab doesn't skip ahead
      last = now;
      if (isSweepingRef.current) {
        sweepProgressRef.current += elapsed / 1000 / (windowSecondsRef.current || 1);
        if (sweepProgressRef.current >= 1.0) {
          sweepProgressRef.current = 0.0;
          const clips = totalClipsRef.current || 1;
          if (clips > 1 && !clipPendingRef.current) loadClipRef.current((activeClipIdxRef.current + 1) % clips);
        }
      }

      drawWaveforms();
      sweepAnimRef.current = requestAnimationFrame(animate);
    };

    sweepAnimRef.current = requestAnimationFrame(animate);
  };

  const toggleSweep = () => {
    setIsSweeping(prev => !prev);
  };

  // --- High-Performance Oscilloscope Canvas Renderer ---
  const drawWaveforms = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Bulletproof resolution synchronizer prevents enlarged waveforms when opened in new tabs
    const size = syncCanvasSize();
    if (!size || size.width <= 0 || size.height <= 0) return;

    const ctx = canvas.getContext('2d');
    const width = size.width;
    const height = size.height;

    ctx.clearRect(0, 0, width, height);

    const traces = currentTracesRef.current;
    if (!traces || Object.keys(traces).length === 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = '500 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Loading 16-channel recording…', width / 2, height / 2);
      return;
    }

    // Read current values directly from REFS to prevent stale closure bugs in requestAnimationFrame
    const currentFilter = activeLobeFilterRef.current || 'all';
    const currentGain = gainScaleRef.current || 1.0;
    const currentHighlight = highlightedChannelRef.current;

    const allChannels = channelNamesRef.current;
    const activeChannels = currentFilter === 'all'
      ? allChannels
      : allChannels.filter(ch => (LOBE_CHANNELS[currentFilter] || []).includes(ch));

    const numVisible = activeChannels.length;
    if (numVisible === 0) return;

    const rowHeight = height / numVisible;
    const paddingLeft = 124;
    const plotWidth = width - paddingLeft - 16;
    const samplesCount = traces[activeChannels[0]] ? traces[activeChannels[0]].length : 200;
    const xStep = plotWidth / (samplesCount - 1);
    const showRegion = rowHeight >= 26;

    // 1. Soft alternating row bands and hairline dividers
    for (let i = 0; i < numVisible; i++) {
      if (i % 2 === 1) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.022)';
        ctx.fillRect(0, i * rowHeight, width, rowHeight);
      }
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 1; i < numVisible; i++) {
      const y = Math.floor(i * rowHeight) + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Label gutter divider
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.moveTo(paddingLeft - 10.5, 0);
    ctx.lineTo(paddingLeft - 10.5, height);
    ctx.stroke();

    // 2. Vertical Time Grid Lines (Every 0.25s)
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.10)';
    for (let s = 1; s < 4; s++) {
      const x = Math.floor(paddingLeft + (s / 4) * plotWidth) + 0.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    // 3. Amplitude scaling factor for clean, readable medical traces:
    // Scale baseline-centered microvolts so standard oscillations occupy ~42% of rowHeight
    const targetMaxAmp = Math.min(rowHeight * 0.42, 28);
    const scaleFactor = (targetMaxAmp / 35.0) * currentGain;

    // 4. Render each visible channel
    activeChannels.forEach((chName, rowIdx) => {
      const centerY = rowHeight * rowIdx + rowHeight / 2;
      const chCoord = ELECTRODE_COORDS_2D[chName] || { color: '#818cf8', lobe: 'Frontal', region: '' };
      const isHighlighted = (currentHighlight === chName);
      const dimmed = currentHighlight && !isHighlighted;

      // Subtle Centerline Zero-Guide
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.setLineDash([2, 5]);
      ctx.beginPath();
      ctx.moveTo(paddingLeft, centerY);
      ctx.lineTo(width, centerY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Lobe colour pill
      ctx.fillStyle = chCoord.color;
      ctx.globalAlpha = dimmed ? 0.35 : 1;
      ctx.beginPath();
      ctx.arc(14, centerY, isHighlighted ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();

      // Channel name + region
      ctx.textAlign = 'left';
      const labelY = showRegion ? centerY - 1.5 : centerY + 3.5;
      ctx.fillStyle = isHighlighted ? '#ffffff' : chCoord.color;
      ctx.font = `${isHighlighted ? 700 : 600} 11px Inter, sans-serif`;
      ctx.fillText(chName, 25, labelY);
      if (showRegion) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
        ctx.font = '500 9px Inter, sans-serif';
        ctx.fillText(shortRegion(chCoord.region), 25, centerY + 9.5);
      }

      // Waveform Trace
      const pts = traces[chName];
      if (pts && pts.length > 0) {
        // Calculate DC baseline offset to center waveform on centerY
        let sum = 0;
        for (let i = 0; i < pts.length; i++) sum += pts[i];
        const baselineMean = sum / pts.length;

        ctx.beginPath();
        ctx.strokeStyle = chCoord.color;
        ctx.lineWidth = isHighlighted ? 2.2 : 1.25;
        ctx.lineJoin = 'round';
        if (isHighlighted) {
          ctx.shadowColor = chCoord.color;
          ctx.shadowBlur = 8;
        } else {
          ctx.shadowBlur = 0;
        }

        for (let i = 0; i < pts.length; i++) {
          const x = paddingLeft + i * xStep;
          // Clean, centered oscillation without overlapping:
          const y = centerY - (pts[i] - baselineMean) * scaleFactor;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      ctx.globalAlpha = 1;
    });

    // --- CONTINUOUS BEDSIDE SWEEP ANIMATION ---
    if (isSweepingRef.current) {
      const sweepX = paddingLeft + sweepProgressRef.current * plotWidth;

      // 1. Soft trailing wash
      const trailWidth = 56;
      const grad = ctx.createLinearGradient(sweepX - trailWidth, 0, sweepX, 0);
      grad.addColorStop(0, 'rgba(99, 102, 241, 0)');
      grad.addColorStop(1, 'rgba(129, 140, 248, 0.16)');
      ctx.fillStyle = grad;
      ctx.fillRect(sweepX - trailWidth, 0, trailWidth, height);

      // 2. Sweep line
      ctx.strokeStyle = 'rgba(165, 180, 252, 0.95)';
      ctx.lineWidth = 1.5;
      ctx.shadowColor = 'rgba(129, 140, 248, 0.9)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(sweepX, 0);
      ctx.lineTo(sweepX, height);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // 3. Time badge
      const timeMs = Math.round(sweepProgressRef.current * 1000 * (windowSecondsRef.current || 1));
      const label = `${timeMs} ms`;
      ctx.font = '600 9px Inter, sans-serif';
      const tw = ctx.measureText(label).width + 12;
      const bx = Math.min(sweepX + 6, width - tw - 4);
      ctx.fillStyle = '#6366f1';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, 5, tw, 16, 8); else ctx.rect(bx, 5, tw, 16);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.fillText(label, bx + 6, 16);
    }
  };

  // Radial Gauge Calculations
  const adProb = prediction?.subject_level?.prob_ad ? Math.round(prediction.subject_level.prob_ad * 100) : 0;
  const verdict = verdictOf(prediction?.subject_level?.prob_ad ?? 0);
  const tar = spectralMetrics?.tar_global;
  const isSlowing = typeof tar === 'number' && tar >= TAR_SLOWING;
  const bandPower = spectralMetrics?.band_power;
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (adProb / 100) * circumference;

  // Display-only values
  const visibleChannelCount = activeLobeFilter === 'all'
    ? channelNamesRef.current.length
    : (LOBE_CHANNELS[activeLobeFilter] || []).length;
  const maxChannelPower = channelPowers.length ? Math.max(...channelPowers.map(p => p || 0), 0.0001) : 1;
  const sourceLabel = dataSourceMode === 'apava'
    ? `Subject ${selectedSubjectId}`
    : dataSourceMode === 'mine'
      ? (activeSource?.patient ? `${activeSource.patient.name} (${activeSource.patient.code})` : activeSource?.label || 'My data')
      : (sampleFiles.find(s => s.id === selectedSampleFile)?.title || selectedSampleFile);
  const sourceGroups = mySources.reduce((acc, src) => {
    (acc[src.group] = acc[src.group] || []).push(src);
    return acc;
  }, {});
  const loginNext = encodeURIComponent(window.location.pathname + window.location.search);

  return (
    <div className={`studio ${showReportModal ? 'report-open' : ''} relative min-h-screen text-white font-sans antialiased overflow-x-hidden`}>

      {/* Background Video */}
      <div className="studio-bg" aria-hidden="true" style={{ background: "radial-gradient(ellipse 20% 24% at 54% 30%, rgba(190, 24, 48, 0.55) 0%, transparent 75%), radial-gradient(ellipse 42% 62% at 56% 52%, rgba(24, 40, 150, 0.6) 0%, transparent 78%), #04050c" }}>
        <video
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
          style={{ filter: 'brightness(0.5) contrast(1.8) saturate(1.3)' }}
        >
          <source src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260715_082433_69699cf8-444b-4484-93cc-053e57896dfd.mp4" type="video/mp4" />
        </video>
        {/* Glossy black vignette: hides the video's pale backdrop, keeps the brain visible */}
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(160deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0) 35%), radial-gradient(ellipse 50% 65% at 55% 45%, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.8) 70%, rgba(0,0,0,0.97) 100%)' }}
        />
        <div className="studio-grid" />
      </div>

      {/* Persistent Studio Top Header */}
      <header className="sticky top-0 z-40 no-print">
        <div className="studio-header">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <a href="/" className="btn-soft !px-3" title="Back to the home page">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Home</span>
              </a>
              <div className="h-6 w-px bg-white/15 hidden sm:block" />
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-8 w-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] flex-shrink-0">
                  <svg className="w-4 h-4" viewBox="0 0 256 256" fill="white">
                    <path d="M 128 128 C 198.692 128 256 185.308 256 256 L 151.883 256 C 149.812 220.307 120.213 192 84 192 C 47.787 192 18.188 220.307 16.117 256 L 0 256 C 0 185.308 57.308 128 128 128 Z M 104.117 0 C 106.188 35.694 135.787 64 172 64 C 208.213 64 237.812 35.694 239.883 0 L 256 0 C 256 70.692 198.692 128 128 128 C 57.308 128 0 70.692 0 0 Z" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <h1 className="text-[15px] font-semibold tracking-tight text-white leading-tight truncate">Diagnostic Studio</h1>
                  <div className="text-[11px] text-white/70 leading-tight truncate">16-channel scalp EEG · Alzheimer's screening</div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden md:inline-flex flex-shrink-0 whitespace-nowrap items-center gap-2 h-9 px-3.5 rounded-full bg-white/[0.06] border border-white/10 text-[11px] text-white/75">
                <span className="relative flex h-2 w-2">
                  <span className={`absolute inline-flex h-full w-full rounded-full opacity-60 ${modelStatus.loaded ? 'bg-emerald-400 animate-ping' : modelStatus.loaded === false ? 'bg-rose-400' : 'bg-white/30'}`} />
                  <span className={`relative inline-flex h-2 w-2 rounded-full ${modelStatus.loaded ? 'bg-emerald-400' : modelStatus.loaded === false ? 'bg-rose-400' : 'bg-white/40'}`} />
                </span>
                <span className="font-medium text-white/90">{modelStatus.name}</span>
                <span className="hidden xl:inline text-white/65">·</span>
                <span className="hidden xl:inline">{modelStatus.params}</span>
              </div>

              {account === null && (
                <a href={`/login?next=${loginNext}`} className="btn-soft" title="Log in to upload and open your own recordings">
                  <span>Log in</span>
                </a>
              )}
              {account && (
                <a href="/dashboard" className="btn-soft max-w-[220px]" title="Open your dashboard">
                  <span className="h-5 w-5 rounded-full bg-indigo-500/30 border border-indigo-300/40 flex items-center justify-center text-[10px] font-semibold text-indigo-100 flex-shrink-0">
                    {(account.name || '?').trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden lg:inline truncate">{account.name}</span>
                  <span className="hidden sm:inline text-white/65">{ROLE_LABELS[account.role] || ''}</span>
                </a>
              )}

              <button onClick={openReport} disabled={!prediction?.subject_level} className="btn-soft disabled:opacity-40 disabled:cursor-not-allowed" title={prediction?.subject_level ? 'Export the diagnostic summary' : 'Run the AI first'} aria-label="Export report">
                <Printer className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Export report</span>
              </button>

              <button onClick={openUploadModal} className="btn-soft" aria-label="Upload" title="Upload your own EEG data (raw recording or CSV)">
                <UploadCloud className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Upload</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Studio Content */}
      <main className="relative px-4 sm:px-6 lg:px-8 py-6 max-w-[1400px] mx-auto space-y-5">

        {sourceError && (
          <div role="alert" className="glass-card px-5 py-3 text-xs text-amber-200 flex items-center justify-between gap-3">
            <span>{sourceError}</span>
            {account === null && /log in/i.test(sourceError) && <a href={`/login?next=${loginNext}`} className="btn-soft">Log in</a>}
          </div>
        )}

        {/* Open recording: whose it is, and the doctor's way back to the report */}
        {dataSourceMode === 'mine' && activeSource && (
          <div className="glass-card px-4 py-4 sm:px-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="icon-tile !h-10 !w-10">
                {activeSource.source === 'evaluation' ? <Activity className="h-4 w-4" /> : <UploadCloud className="h-4 w-4" />}
              </div>
              <div className="min-w-0">
                <div className="card-eyebrow">
                  {activeSource.patient ? 'Patient recording' : activeSource.source === 'evaluation' ? 'Your EEG report' : 'Your upload'}
                </div>
                <div className="text-sm font-semibold text-white truncate">
                  {activeSource.patient
                    ? <>{activeSource.patient.name} <span className="font-mono text-indigo-200/90 font-medium">{activeSource.patient.code}</span> · Report #{activeSource.id}</>
                    : activeSource.source === 'evaluation'
                      ? <>Uploaded {activeSource.created_at?.slice(0, 10)}{activeSource.doctor_name ? ` · reviewed by ${activeSource.doctor_name}` : ''}</>
                      : activeSource.filename}
                </div>
                <div className="text-[11px] text-white/70 mt-0.5 flex flex-wrap gap-x-3">
                  {activeSource.filename && activeSource.source === 'evaluation' && <span className="font-mono truncate max-w-[240px]">{activeSource.filename}</span>}
                  {activeSource.recording?.source_format && <span>{activeSource.recording.source_format}</span>}
                  <span>{fmtDuration(activeSource.recording?.duration_s)}</span>
                  <span>{activeSource.total_clips} clips</span>
                  {activeSource.patient && <span className={activeSource.released ? 'text-emerald-300' : 'text-amber-200'}>{activeSource.released ? 'Released to patient' : 'Report not released yet'}</span>}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a href={activeSource.csv_url} className="btn-soft" title="The recording as a 16-channel, 200 Hz CSV">
                <Download className="h-3.5 w-3.5" />
                <span>CSV</span>
              </a>
              {activeSource.patient ? (
                <a href={`/dashboard?patient=${activeSource.patient.id}&report=${activeSource.id}`} className="btn-ink" title="Back to the doctor dashboard to write the diagnosis and prescription">
                  <Printer className="h-4 w-4" />
                  <span>Generate report</span>
                </a>
              ) : (
                <a href="/dashboard" className="btn-soft">
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>{activeSource.source === 'evaluation' ? 'My reports' : 'My recordings'}</span>
                </a>
              )}
            </div>
          </div>
        )}

        {/* Top Control Bar */}
        <div className="glass-card px-4 py-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3">

          <div className="flex flex-wrap items-center gap-3 min-w-0 max-w-full">
            {/* Cohort Selector */}
            <div className="seg">
              <button
                onClick={() => { leaveMyData(); setDataSourceMode('apava'); loadPatientClip(selectedSubjectId, 0, true); }}
                className={`seg-btn ${dataSourceMode === 'apava' ? 'seg-btn-active' : ''}`}
              >
                <span className="max-w-[180px] truncate">{cohort === 'APAVA' ? 'APAVA cohort' : cohort}</span> <span className="seg-count">{patients.length || '…'}</span>
              </button>
              <button
                onClick={() => { leaveMyData(); setDataSourceMode('sample'); loadSampleFile(selectedSampleFile, 0, true); }}
                className={`seg-btn ${dataSourceMode === 'sample' ? 'seg-btn-active' : ''}`}
              >
                Samples <span className="seg-count">{sampleFiles.length || 4}</span>
              </button>
              {account && (
                <button
                  onClick={() => {
                    const src = activeSource || mySources[0];
                    if (src) openMySource(src);
                    else openUploadModal();
                  }}
                  className={`seg-btn ${dataSourceMode === 'mine' ? 'seg-btn-active' : ''}`}
                  title={mySources.length ? 'Recordings from your account' : 'Upload your first recording'}
                >
                  My data <span className="seg-count">{mySources.length}</span>
                </button>
              )}
            </div>

            {/* Subject / Sample Dropdown */}
            {dataSourceMode === 'apava' ? (
              <label className="field-pill min-w-0 max-w-full">
                <span className="field-pill-label">Subject</span>
                <select
                  value={selectedSubjectId}
                  onChange={(e) => {
                    const sid = parseInt(e.target.value);
                    setSelectedSubjectId(sid);
                    loadPatientClip(sid, 0, true);
                  }}
                  className="field-pill-select min-w-0"
                >
                  {patients.map(p => (
                    <option key={p.subject_id} value={p.subject_id}>
                      Subject {p.subject_id} [{p.is_test ? 'TEST' : p.split_group}] — {p.diagnosis}
                    </option>
                  ))}
                </select>
              </label>
            ) : dataSourceMode === 'mine' ? (
              <label className="field-pill min-w-0 max-w-full">
                <span className="field-pill-label">Recording</span>
                <select
                  value={activeSource?.key || ''}
                  onChange={(e) => {
                    const src = mySources.find(s => s.key === e.target.value);
                    if (src) openMySource(src);
                  }}
                  className="field-pill-select min-w-0"
                >
                  {activeSource && !mySources.some(s => s.key === activeSource.key) && (
                    <option value={activeSource.key}>{activeSource.label}</option>
                  )}
                  {Object.entries(sourceGroups).map(([group, items]) => (
                    <optgroup key={group} label={group}>
                      {items.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
            ) : (
              <label className="field-pill min-w-0 max-w-full">
                <span className="field-pill-label">Sample</span>
                <select
                  value={selectedSampleFile}
                  onChange={(e) => {
                    setSelectedSampleFile(e.target.value);
                    loadSampleFile(e.target.value, 0, true);
                  }}
                  className="field-pill-select min-w-0"
                >
                  {sampleFiles.map(s => (
                    <option key={s.id} value={s.id}>{s.title}</option>
                  ))}
                </select>
              </label>
            )}

            {/* Quick Jumps */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => {
                  leaveMyData();
                  setDataSourceMode('apava');
                  setSelectedSubjectId(firstAdSubject);
                  loadPatientClip(firstAdSubject, 0, true);
                }}
                className="quick-chip"
                title={`Jump to Subject ${firstAdSubject} (Alzheimer's Patient)`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                Subject {firstAdSubject} · AD
              </button>
              <button
                onClick={() => {
                  leaveMyData();
                  setDataSourceMode('sample');
                  setSelectedSampleFile('sample_4_synthetic_healthy_rhythm.csv');
                  loadSampleFile('sample_4_synthetic_healthy_rhythm.csv', 0, true);
                }}
                className="quick-chip"
                title="Jump to the synthetic healthy rhythm (Sample 4)"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Healthy · HC
              </button>
            </div>
          </div>

          {/* Window Scrubber & Run AI Button */}
          <div className="flex items-center gap-2.5">
            <div className="stepper">
              <button
                onClick={() => stepClip(-1)}
                disabled={selectedClipIdx <= 0}
                className="stepper-btn"
                aria-label="Previous clip"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
              </button>
              <div className="px-2 text-center leading-tight">
                <div className="text-[9px] uppercase tracking-[0.12em] text-white/65">Clip</div>
                <div className="text-xs font-semibold tabular-nums text-white/90">{selectedClipIdx + 1}<span className="text-white/65 font-normal"> / {totalClips}</span></div>
              </div>
              <button
                onClick={() => stepClip(1)}
                disabled={selectedClipIdx >= totalClips - 1}
                className="stepper-btn"
                aria-label="Next clip"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
              </button>
            </div>

            <button
              onClick={() => (dataSourceMode === 'mine' ? refreshMyResult() : dataSourceMode === 'apava' ? triggerInference() : rerunSample())}
              disabled={isAnalyzing}
              className="btn-ink"
            >
              {isAnalyzing
                ? <span className="h-3.5 w-3.5 rounded-full border-2 border-slate-300 border-t-slate-900 animate-spin" />
                : <Sparkles className="h-4 w-4 text-indigo-300" />}
              <span>{isAnalyzing ? 'Evaluating…' : 'Run Diagnostic AI'}</span>
            </button>
          </div>

        </div>

        {/* 2-Column Main Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

          {/* Left Column: 16-Channel EEG */}
          <div className="lg:col-span-7 min-w-0 glass-card p-4 sm:p-5 flex flex-col min-h-[680px] lg:h-[680px]">

            {/* Header with Filters & Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
              <div className="flex items-center gap-3">
                <div className="icon-tile">
                  <Activity className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white leading-tight">Scalp EEG</h3>
                  <div className="text-[11px] text-white/70 leading-tight">{sourceLabel} · {windowInfo.seconds.toFixed(1)} s window</div>
                </div>
              </div>

              {/* Gain Controls & Sweep Button */}
              <div className="flex items-center gap-2">
                <div className="stepper">
                  <button onClick={() => handleGainChange(0.77)} className="stepper-btn font-semibold" title="Zoom Out Waveforms">−</button>
                  <div className="px-1.5 text-center leading-tight min-w-[44px]">
                    <div className="text-[9px] uppercase tracking-[0.12em] text-white/65">Gain</div>
                    <div className="text-xs font-semibold tabular-nums text-white/90">{gainScale.toFixed(1)}×</div>
                  </div>
                  <button onClick={() => handleGainChange(1.3)} className="stepper-btn font-semibold" title="Zoom In Waveforms">+</button>
                </div>

                <button
                  onClick={toggleSweep}
                  className={`live-toggle ${isSweeping ? 'live-toggle-on' : ''}`}
                  title={isSweeping ? 'Pause the live sweep' : 'Resume the live sweep'}
                >
                  {isSweeping ? (
                    <>
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 animate-ping" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                      </span>
                      <span>Live</span>
                      <Pause className="h-3 w-3 text-emerald-300/80" />
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" />
                      <span>Paused</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Lobe Filter Buttons */}
            <div className="seg w-full overflow-x-auto mb-3">
              {['all', 'Frontal', 'Central', 'Temporal', 'Parietal', 'Occipital'].map(lobe => (
                <button
                  key={lobe}
                  onClick={() => handleLobeFilterChange(lobe)}
                  className={`seg-btn flex-1 justify-center ${activeLobeFilter === lobe ? 'seg-btn-active' : ''}`}
                >
                  {lobe !== 'all' && <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: LOBE_COLORS[lobe] }} />}
                  {lobe === 'all' ? 'All 16' : lobe}
                </button>
              ))}
            </div>

            {/* Canvas Viewport */}
            <div className="flex-1 w-full relative overflow-hidden rounded-2xl bg-black/50 border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),inset_0_8px_30px_rgba(0,0,0,0.45)] min-h-[380px]">
              <canvas ref={canvasRef} className="w-full h-full block" />
            </div>

            {/* Status strip */}
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[
                ['Montage', '10–20'],
                ['Sampling', `${windowInfo.fs} Hz`],
                ['Channels', `${visibleChannelCount} shown`],
                ['Window', `${windowInfo.seconds.toFixed(1)} s`],
                ['Clip', `${selectedClipIdx + 1} of ${totalClips}`],
              ].map(([label, value]) => (
                <div key={label} className="stat-cell">
                  <div className="stat-label">{label}</div>
                  <div className="stat-value">{value}</div>
                </div>
              ))}
            </div>

          </div>

          {/* Right Column: Diagnostic Outcome + Brain Map + Biomarkers */}
          <div className="lg:col-span-5 min-w-0 space-y-5">

            {/* Card 1: Diagnostic Outcome */}
            <div className="glass-card p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="card-eyebrow">AI diagnostic result</div>
                {isAnalyzing ? (
                  <span className="mini-chip !text-indigo-200 !bg-indigo-500/15 !border-indigo-400/30">
                    <span className="h-2.5 w-2.5 rounded-full border-2 border-indigo-300/30 border-t-indigo-300 animate-spin" />
                    Analysing
                  </span>
                ) : prediction && (
                  <span className="mini-chip">
                    {prediction.subject_level?.evaluated_clips} clips evaluated
                  </span>
                )}
              </div>

              {prediction ? (
                <div className="flex flex-col sm:flex-row items-center gap-5">

                  {/* Radial gauge */}
                  <div className="relative w-32 h-32 flex-shrink-0 flex items-center justify-center">
                    <div className={`absolute inset-3 rounded-full blur-xl opacity-40 ${{ ad: 'bg-rose-500', hc: 'bg-emerald-500', uncertain: 'bg-amber-500' }[verdict]}`} />
                    <svg className="relative w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                      <defs>
                        <linearGradient id="gaugeAD" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#fb7185" />
                          <stop offset="100%" stopColor="#e11d48" />
                        </linearGradient>
                        <linearGradient id="gaugeHC" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#34d399" />
                          <stop offset="100%" stopColor="#059669" />
                        </linearGradient>
                        <linearGradient id="gaugeUncertain" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#fcd34d" />
                          <stop offset="100%" stopColor="#d97706" />
                        </linearGradient>
                      </defs>
                      <circle cx="60" cy="60" r={radius} fill="rgba(0,0,0,0.35)" stroke="rgba(255,255,255,0.08)" strokeWidth="9" />
                      <circle
                        cx="60"
                        cy="60"
                        r={radius}
                        fill="none"
                        stroke={{ ad: 'url(#gaugeAD)', hc: 'url(#gaugeHC)', uncertain: 'url(#gaugeUncertain)' }[verdict]}
                        strokeWidth="9"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        className="transition-all duration-700"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-[26px] font-semibold tracking-tight tabular-nums text-white leading-none">{adProb}<span className="text-sm text-white/65 font-medium">%</span></span>
                      <span className="mt-1 text-[10px] text-white/75">AD probability</span>
                    </div>
                  </div>

                  {/* Verdict & voting */}
                  <div className="flex-1 w-full space-y-3">
                    <div className={`verdict verdict-${verdict}`}>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold leading-snug">{verdict === 'uncertain' ? 'Uncertain' : prediction.subject_level?.pred_diagnosis}</div>
                        <div className="text-[11px] opacity-75 mt-0.5">{verdict === 'uncertain' ? 'Too close to 50% to call' : `Confidence ${prediction.subject_level?.confidence?.toFixed(1)}%`}</div>
                      </div>
                      <span className={`verdict-badge ${{ ad: 'bg-rose-500', hc: 'bg-emerald-500', uncertain: 'bg-amber-600' }[verdict]}`}>{{ ad: 'AD', hc: 'HC', uncertain: '?' }[verdict]}</span>
                    </div>

                    <div>
                      <div className="flex justify-between items-baseline text-[11px] mb-1.5">
                        <span className="text-white/70">Multi-window consensus</span>
                        <span className="font-medium tabular-nums text-white/80">
                          {prediction.subject_level?.votes_ad} AD · {prediction.subject_level?.votes_control} HC <span className="text-white/65">({prediction.subject_level?.consensus_ratio?.toFixed(0)}%)</span>
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden flex gap-0.5">
                        <div className="bg-gradient-to-r from-rose-400 to-rose-500 h-full rounded-full transition-all duration-500" style={{ width: `${(prediction.subject_level?.votes_ad / (prediction.subject_level?.evaluated_clips || 1)) * 100}%` }} />
                        <div className="bg-gradient-to-r from-emerald-400 to-emerald-500 h-full rounded-full transition-all duration-500" style={{ width: `${(prediction.subject_level?.votes_control / (prediction.subject_level?.evaluated_clips || 1)) * 100}%` }} />
                      </div>
                      <div className="mt-1.5 flex gap-3 text-[10px] text-white/65">
                        <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-rose-500" />Alzheimer's</span>
                        <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Healthy control</span>
                      </div>
                      {savedByOtherEngine && (
                        <p className="mt-2 text-[11px] leading-relaxed text-amber-200">Saved result, made with the engine {savedByOtherEngine}. Upload the recording again to analyse it with the engine running now.</p>
                      )}
                    </div>
                  </div>

                </div>
              ) : (
                <div className="empty-state">
                  <div className="h-10 w-10 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-indigo-300">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div className="text-[13px] font-medium text-white/80">Ready to analyse</div>
                  <div className="text-[11px] text-white/70">Press <span className="font-semibold text-white/80">Run Diagnostic AI</span> to compute the result.</div>
                </div>
              )}
            </div>

            {/* Card 2: Scalp activity map */}
            <div className="glass-card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="card-eyebrow">Scalp activity map · 10–20</div>
                <div className="flex items-center gap-1.5 text-[10px] text-white/65">
                  <span>Low</span>
                  <span className="h-1.5 w-14 rounded-full" style={{ background: 'linear-gradient(90deg, #6366f1, #d946ef, #fb7185)' }} />
                  <span>High</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-5">
                <div className="w-52 h-60 relative flex-shrink-0 flex items-center justify-center">
                  <svg className="w-full h-full" viewBox="0 0 220 260">
                    <defs>
                      <radialGradient id="headFill" cx="50%" cy="38%" r="70%">
                        <stop offset="0%" stopColor="#1b1f33" />
                        <stop offset="100%" stopColor="#0a0c16" />
                      </radialGradient>
                      <clipPath id="headClip">
                        <ellipse cx="110" cy="135" rx="85" ry="100" />
                      </clipPath>
                      {Object.keys(ELECTRODE_COORDS_2D).map(chName => {
                        const chIdx = channelNamesRef.current.indexOf(chName);
                        const p = (chIdx !== -1 && channelPowers[chIdx]) ? channelPowers[chIdx] : 0;
                        const col = heatColor(Math.sqrt(Math.min(1, p / maxChannelPower)));
                        return (
                          <radialGradient key={chName} id={`heat-${chName}`}>
                            <stop offset="0%" stopColor={col} stopOpacity="0.95" />
                            <stop offset="55%" stopColor={col} stopOpacity="0.45" />
                            <stop offset="100%" stopColor={col} stopOpacity="0" />
                          </radialGradient>
                        );
                      })}
                    </defs>

                    {/* Head */}
                    <path d="M 98,37 L 110,20 L 122,37" fill="#12152a" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" strokeLinejoin="round" />
                    <path d="M 26,118 C 12,122 12,148 26,152" fill="#12152a" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
                    <path d="M 194,118 C 208,122 208,148 194,152" fill="#12152a" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
                    <ellipse cx="110" cy="135" rx="85" ry="100" fill="url(#headFill)" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />

                    {/* Activity heat */}
                    <g clipPath="url(#headClip)" style={{ mixBlendMode: 'screen' }}>
                      {Object.entries(ELECTRODE_COORDS_2D).map(([chName, coord]) => {
                        const chIdx = channelNamesRef.current.indexOf(chName);
                        const p = (chIdx !== -1 && channelPowers[chIdx]) ? channelPowers[chIdx] : 0;
                        const t = Math.sqrt(Math.min(1, p / maxChannelPower));
                        return <circle key={chName} cx={coord.x} cy={coord.y} r={24 + 22 * t} fill={`url(#heat-${chName})`} opacity={0.4 + 0.5 * t} />;
                      })}
                    </g>

                    {/* Guides */}
                    <line x1="110" y1="35" x2="110" y2="235" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="2 4" />
                    <line x1="25" y1="135" x2="195" y2="135" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="2 4" />

                    {Object.entries(ELECTRODE_COORDS_2D).map(([chName, coord]) => {
                      const isHigh = highlightedChannel === chName;
                      const chIdx = channelNamesRef.current.indexOf(chName);
                      const power = chIdx !== -1 ? channelPowers[chIdx] : null;
                      const enter = () => {
                        setHighlightedChannel(chName);
                        highlightedChannelRef.current = chName;
                        setHoveredElectrodeInfo({
                          name: chName,
                          lobe: coord.lobe,
                          region: coord.region,
                          power: fixed(power),
                          tar: fixed(spectralMetrics?.tar_channels?.[chName])
                        });
                        drawWaveforms();
                      };
                      const leave = () => {
                        setHighlightedChannel(null);
                        highlightedChannelRef.current = null;
                        setHoveredElectrodeInfo(null);
                        drawWaveforms();
                      };

                      return (
                        <g
                          key={chName}
                          className="cursor-pointer"
                          role="button"
                          tabIndex={0}
                          aria-label={`${chName}, ${coord.region}. Show the ${coord.lobe} lobe`}
                          onMouseEnter={enter}
                          onMouseLeave={leave}
                          onFocus={enter}
                          onBlur={leave}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleLobeFilterChange(coord.lobe); } }}
                          onClick={() => handleLobeFilterChange(coord.lobe)}
                        >
                          {isHigh && <circle cx={coord.x} cy={coord.y} r={16} fill={coord.color} opacity={0.18} />}
                          <circle cx={coord.x} cy={coord.y} r={isHigh ? 11 : 9} fill="#0b0e1a" stroke={coord.color} strokeWidth={isHigh ? 2.4 : 1.6} className="transition-all duration-200" style={{ filter: `drop-shadow(0 0 ${isHigh ? 6 : 3}px ${coord.color}88)` }} />
                          <text x={coord.x} y={coord.y + 2.6} textAnchor="middle" fill={coord.color} fontSize="7" fontWeight="700" fontFamily="Inter, sans-serif">
                            {chName}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                <div className="flex-1 w-full space-y-3 text-xs">
                  {hoveredElectrodeInfo ? (
                    <div className="p-3.5 rounded-2xl bg-white/[0.05] border border-white/10 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: LOBE_COLORS[hoveredElectrodeInfo.lobe] }} />
                        <span className="font-semibold text-sm text-white">{hoveredElectrodeInfo.name}</span>
                        <span className="text-white/65">{hoveredElectrodeInfo.lobe} lobe</span>
                      </div>
                      <div className="text-white/70">{hoveredElectrodeInfo.region}</div>
                      <div className="flex justify-between pt-1 border-t border-white/[0.08]"><span className="text-white/70">Signal variance</span><span className="font-medium tabular-nums text-white/90">{hoveredElectrodeInfo.power} µV²</span></div>
                      <div className="flex justify-between"><span className="text-white/70">Local TAR</span><span className="font-medium tabular-nums text-indigo-300">{hoveredElectrodeInfo.tar}</span></div>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-dashed border-white/10 space-y-1">
                      <div className="font-medium text-white/80">Hover an electrode</div>
                      <div className="text-[11px] text-white/70 leading-relaxed">See its lobe, signal power and local theta/alpha slowing. Click to filter that lobe.</div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                    {Object.entries(LOBE_COLORS).map(([lobe, col]) => (
                      <div key={lobe} className="flex items-center gap-1.5 text-white/75">
                        <span className="h-2 w-2 rounded-full ring-2 ring-black/40" style={{ backgroundColor: col }} />
                        <span>{lobe} lobe</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            </div>

            {/* Card 3: Clinical Biomarkers */}
            <div className="glass-card p-5 space-y-3">
              <div className="card-eyebrow">Clinical EEG biomarkers</div>
              {spectralMetrics ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="metric-tile">
                      <div className="metric-label">Theta / alpha ratio</div>
                      <div className="flex items-baseline justify-between gap-2 mt-1.5">
                        <div className="metric-value">{fixed(tar)}</div>
                        {typeof tar === 'number' && <span className={`status-pill ${isSlowing ? 'status-bad' : 'status-good'}`}>{isSlowing ? 'Slowing' : 'Normal'}</span>}
                      </div>
                      <div className="text-[10px] text-white/65 mt-1">{typeof tar !== 'number' ? 'Not measurable' : isSlowing ? 'Above the slowing threshold' : 'Below the slowing threshold'}</div>
                    </div>

                    <div className="metric-tile">
                      <div className="metric-label">Dominant frequency</div>
                      <div className="flex items-baseline gap-1 mt-1.5">
                        <div className="metric-value">{fixed(spectralMetrics.dominant_peak_hz, 1)}</div>
                        <span className="text-[11px] text-white/65">Hz</span>
                      </div>
                      <div className="text-[10px] text-white/65 mt-1">{spectralMetrics.dominant_rhythm ? `${spectralMetrics.dominant_rhythm} rhythm` : 'Not measurable'}</div>
                    </div>

                    <div className="metric-tile col-span-2 flex justify-between items-center">
                      <div>
                        <div className="metric-label">Parietal-temporal TAR</div>
                        <div className="text-[10px] text-white/65 mt-0.5">P3, P4, T7, T8 · early AD indicator</div>
                      </div>
                      <div className="metric-value text-violet-300">
                        {fixed(spectralMetrics.tar_parietal_temporal)}
                      </div>
                    </div>
                  </div>

                  {/* Frequency band distribution (measured share of each band) */}
                  {bandPower && typeof bandPower.alpha === 'number' && <div className="metric-tile space-y-2">
                    <div className="flex justify-between text-[11px]">
                      <span className="metric-label !normal-case !tracking-normal !text-[11px] !text-white/70">Rhythm bands in this clip</span>
                      <span className="text-white/65">δ · θ · α · β</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-white/[0.06] overflow-hidden flex gap-0.5">
                      {[['delta', 'bg-indigo-400', '0.5–4 Hz'], ['theta', isSlowing ? 'bg-rose-400' : 'bg-amber-400', '4–8 Hz'], ['alpha', 'bg-emerald-400', '8–12 Hz'], ['beta', 'bg-sky-400', '12–30 Hz']].map(([band, color, range]) => (
                        <div key={band} className={`${color} h-full rounded-full transition-all duration-500`} style={{ width: `${bandPower[band] * 100}%` }} title={`${band} (${range}): ${Math.round(bandPower[band] * 100)}%`} />
                      ))}
                    </div>
                    <div className="flex justify-between text-[10px] text-white/70">
                      {['delta', 'theta', 'alpha', 'beta'].map(band => (
                        <span key={band} className="capitalize">{band} {Math.round(bandPower[band] * 100)}%</span>
                      ))}
                    </div>
                  </div>}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="h-20 rounded-2xl skeleton" />
                    <div className="h-20 rounded-2xl skeleton" />
                  </div>
                  <div className="text-center text-[11px] text-white/65">Calculating spectral metrics…</div>
                </div>
              )}
            </div>

          </div>

        </div>

        <p className="text-center text-[11px] text-white/65 pb-2">Research screening aid, not a diagnosis. Results must be reviewed by a qualified clinician.</p>

      </main>

      {/* =========================================================================
          CUSTOM DATASET UPLOAD MODAL
          ========================================================================= */}
      {showUploadModal && (
        <Dialog label="Upload my EEG data" onClose={() => setShowUploadModal(false)}>
          <div className="modal-card max-w-xl w-full p-6 sm:p-7 relative my-auto">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="icon-tile !h-10 !w-10">
                  <UploadCloud className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">Upload my EEG data</h3>
                  <p className="text-xs text-white/70">A raw recording from an EEG machine, or a machine-readable CSV</p>
                </div>
              </div>
              <button onClick={() => setShowUploadModal(false)} className="close-btn" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>

            {account === undefined && <div className="skeleton h-40 rounded-2xl" />}

            {account === null && (
              <div className="empty-state !py-8">
                <div className="h-12 w-12 rounded-2xl bg-white/[0.06] border border-white/15 flex items-center justify-center text-indigo-300 mb-1">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <div className="text-sm font-semibold text-white">Log in to upload your EEG</div>
                <p className="text-xs text-white/70 max-w-sm leading-relaxed">
                  Uploads are saved to your account so only you can open them again. Doctors, patients and users can all upload.
                  The APAVA cohort and the samples stay open to everyone.
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  <a href={`/login?next=${encodeURIComponent('/studio?upload=1')}`} className="btn-ink"><span>Log in</span></a>
                  <a href={`/login?role=user&mode=register&next=${encodeURIComponent('/studio?upload=1')}`} className="btn-soft">Create a free user account</a>
                </div>
              </div>
            )}

            {account && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
                  {[
                    { id: 'raw', title: 'Raw EEG recording', text: 'EDF/EDF+, BDF, GDF, EEGLAB .set, Neuroscan .cnt, FIF or a BrainVision .zip. Converted to 16 channels at 200 Hz for you.' },
                    { id: 'csv', title: 'CSV file', text: 'Already machine-readable: one column per electrode (C3, C4, F3…), values in µV. A time column is optional.' },
                  ].map(o => (
                    <button
                      key={o.id}
                      onClick={() => { setUploadMode(o.id); setUploadStatus(''); }}
                      disabled={uploadBusy}
                      className={`text-left rounded-2xl px-4 py-3.5 border transition ${uploadMode === o.id
                        ? 'border-indigo-300/60 bg-indigo-500/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                        : 'border-white/10 bg-white/[0.03] hover:border-white/25'}`}
                    >
                      <div className="flex items-center gap-2 text-sm font-semibold text-white">
                        <span className={`h-3.5 w-3.5 rounded-full border-2 ${uploadMode === o.id ? 'border-indigo-300 bg-indigo-400 shadow-[0_0_0_2px_rgba(0,0,0,0.6)_inset]' : 'border-white/30'}`} />
                        {o.title}
                      </div>
                      <div className="mt-1.5 text-[11px] text-white/70 leading-relaxed">{o.text}</div>
                    </button>
                  ))}
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  aria-label={uploadMode === 'raw' ? 'Choose a raw EEG file to upload' : 'Choose a CSV file to upload'}
                  onClick={() => !uploadBusy && fileInputRef.current?.click()}
                  onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !uploadBusy) { e.preventDefault(); fileInputRef.current?.click(); } }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      handleFileUpload(e.dataTransfer.files[0]);
                    }
                  }}
                  className={`group rounded-2xl p-7 text-center transition flex flex-col items-center justify-center gap-2.5 border-2 border-dashed border-indigo-400/35 bg-gradient-to-b from-indigo-500/10 to-transparent ${uploadBusy ? 'cursor-progress opacity-80' : 'cursor-pointer hover:border-indigo-300/70 hover:from-indigo-500/15'}`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={uploadMode === 'raw' ? RAW_ACCEPT : CSV_ACCEPT}
                    className="hidden"
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFileUpload(e.target.files[0]);
                      }
                    }}
                  />
                  <div className="h-12 w-12 rounded-2xl bg-white/[0.06] border border-white/15 flex items-center justify-center text-indigo-300 group-hover:scale-105 transition">
                    {uploadBusy
                      ? <span className="h-5 w-5 rounded-full border-2 border-indigo-300/30 border-t-indigo-300 animate-spin" />
                      : <UploadCloud className="h-6 w-6" />}
                  </div>
                  <div className="text-sm font-semibold text-white/90">
                    {uploadBusy ? (uploadMode === 'raw' ? 'Converting and analysing…' : 'Reading and analysing…') : uploadMode === 'raw' ? 'Drop your raw EEG file here' : 'Drop your CSV file here'}
                  </div>
                  {!uploadBusy && <div className="text-xs text-white/70">or <span className="text-indigo-300 font-medium underline underline-offset-2">browse your computer</span></div>}
                  <div className="text-[11px] text-white/65">
                    {uploadMode === 'raw' ? 'Needs the 16 electrodes of the 10–20 montage · long recordings can take a minute' : '16 channels on the 10–20 montage · 200 Hz unless you say otherwise'}
                  </div>
                </div>

                {uploadMode === 'csv' && !uploadResult && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-white/75">
                    <span>Sampling rate</span>
                    <input
                      type="number" min="20" max="20000" value={uploadFs} placeholder="200"
                      onChange={(e) => setUploadFs(e.target.value)}
                      className="w-20 h-8 rounded-full bg-white/[0.05] border border-white/12 px-3 text-white text-xs focus:outline-none focus:border-indigo-300/60"
                    />
                    <span>Hz · leave empty for 200 Hz or if the file has a time column</span>
                  </div>
                )}

                {uploadStatus && (
                  <div role="alert" className="mt-4 px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-400/30 text-xs text-rose-100">
                    {uploadStatus}
                  </div>
                )}

                {uploadResult && (
                  <div className="mt-4 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-semibold text-emerald-100">
                        {uploadResult.upload_mode === 'raw' ? 'Converted and analysed' : 'Loaded and analysed'}
                      </div>
                      {uploadResult.prediction && (
                        <span className={`mini-chip ${{ ad: '!text-rose-200 !border-rose-400/40', hc: '!text-emerald-200 !border-emerald-400/40', uncertain: '!text-amber-200 !border-amber-400/40' }[verdictOf(uploadResult.prediction.prob_ad)]}`}>
                          {verdictOf(uploadResult.prediction.prob_ad) === 'uncertain' ? 'Uncertain · ' : ''}{(uploadResult.prediction.prob_ad * 100).toFixed(1)}% AD
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-white/80 flex flex-wrap gap-x-3 gap-y-1">
                      <span className="font-mono text-white/85">{uploadResult.filename}</span>
                      {uploadResult.recording?.source_format && <span>{uploadResult.recording.source_format}</span>}
                      <span>{fmtDuration(uploadResult.recording?.duration_s)}</span>
                      <span>{uploadResult.total_clips} clips · 16 channels · 200 Hz</span>
                    </div>
                    {uploadResult.steps?.length > 0 && (
                      <ol className="text-[11px] text-white/75 list-decimal pl-4 space-y-0.5">
                        {uploadResult.steps.map((step, i) => <li key={i}>{step}</li>)}
                      </ol>
                    )}
                    {uploadResult.warnings?.map((w, i) => <div key={i} className="text-[11px] text-amber-200/90">{w}</div>)}
                    <div className="pt-1 flex flex-wrap gap-2">
                      <button onClick={() => setShowUploadModal(false)} className="btn-ink"><Activity className="h-4 w-4" /><span>View in Studio</span></button>
                      <a href={uploadResult.csv_url} className="btn-soft"><Download className="h-3.5 w-3.5" /><span>Download converted CSV</span></a>
                    </div>
                  </div>
                )}

                {account.role === 'doctor' && (
                  <p className="mt-4 text-[11px] text-white/65 leading-relaxed">
                    This saves the file to your own uploads only. To add a recording to a patient's record, use Run AI analysis on the patient's page in your dashboard.
                  </p>
                )}
              </>
            )}

            <div className="mt-5 p-4 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-white/90">Blank 16-channel template</div>
                <div className="text-[11px] text-white/70">CSV with C3, C4, F3, F4, O1, O2… column headers</div>
              </div>
              <a href="/api/download-sample/sample_16ch_blank_template.csv" download className="btn-soft">
                <Download className="h-3.5 w-3.5" />
                <span>Download</span>
              </a>
            </div>

            <div className="mt-6 flex justify-end">
              <button onClick={() => setShowUploadModal(false)} className="btn-soft">Close</button>
            </div>
          </div>
        </Dialog>
      )}

      {/* =========================================================================
          CLINICAL DIAGNOSTIC REPORT MODAL
          ========================================================================= */}
      {showReportModal && report && (
        <Dialog label="Clinical diagnostic summary" className="report-modal" onClose={() => setShowReportModal(false)}>
          <div className="modal-card max-w-2xl w-full p-6 sm:p-7 relative my-auto">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="icon-tile !h-10 !w-10">
                  <Printer className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">Clinical diagnostic summary</h3>
                  <p className="text-xs text-white/70">LEADv2 spatio-temporal EEG report</p>
                </div>
              </div>
              <button onClick={() => setShowReportModal(false)} className="close-btn no-print" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Printable Report Sheet */}
            <div className="report-sheet space-y-4 text-xs bg-black/40 p-5 rounded-2xl border border-white/10">
              <div className="flex flex-wrap justify-between gap-2 border-b border-white/[0.08] pb-3">
                <div>
                  <span className="text-white/65 uppercase tracking-wider text-[10px]">Recording </span>
                  <span className="text-white font-semibold">{report.subject}</span>
                </div>
                <div>
                  <span className="text-white/65 uppercase tracking-wider text-[10px]">Created </span>
                  <span className="text-white/80 tabular-nums">{report.created}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 py-1 border-b border-white/[0.08] pb-4">
                <div>
                  <div className="text-white/65 uppercase tracking-wider text-[10px]">Predicted diagnosis</div>
                  <div className={`text-base font-semibold mt-1 ${{ ad: 'text-rose-300', hc: 'text-emerald-300', uncertain: 'text-amber-300' }[verdictOf(report.level.prob_ad)]}`}>
                    {verdictOf(report.level.prob_ad) === 'uncertain' ? 'Uncertain' : report.level.pred_diagnosis}
                  </div>
                  <div className="text-white/70 text-[11px]">{verdictOf(report.level.prob_ad) === 'uncertain' ? 'Too close to 50% to call' : `Confidence: ${fixed(report.level.confidence, 1)}%`}</div>
                </div>
                <div>
                  <div className="text-white/65 uppercase tracking-wider text-[10px]">Alzheimer's probability</div>
                  <div className="text-base font-semibold text-white mt-1">{Math.round(report.level.prob_ad * 100)}%</div>
                  <div className="text-white/70 text-[11px]">Consensus: {report.level.votes_ad} AD / {report.level.votes_control} HC</div>
                </div>
              </div>

              <div className="space-y-2 border-b border-white/[0.08] pb-4">
                <div className="text-white/65 uppercase tracking-wider text-[10px]">Quantitative EEG biomarkers (Welch FFT, {report.scope})</div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2.5 rounded-xl bg-white/[0.05]">
                    <div className="text-white/70 text-[10px]">Global TAR</div>
                    <div className="font-semibold text-white">{fixed(report.metrics?.tar_global, 2, 'N/A')}</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/[0.05]">
                    <div className="text-white/70 text-[10px]">Peak frequency</div>
                    <div className="font-semibold text-indigo-300">{fixed(report.metrics?.dominant_peak_hz, 1, 'N/A')} Hz</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/[0.05]">
                    <div className="text-white/70 text-[10px]">Parietal-temporal</div>
                    <div className="font-semibold text-violet-300">{fixed(report.metrics?.tar_parietal_temporal, 2, 'N/A')}</div>
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-white/75 leading-relaxed">
                <strong className="text-white/90">Clinical interpretation: </strong>
                {interpretation(report.level, report.metrics)}
              </div>
            </div>

            <div className="mt-6 flex justify-between items-center no-print">
              <button onClick={() => window.print()} className="btn-ink">
                <Printer className="h-4 w-4" />
                <span>Print / Save PDF</span>
              </button>
              <button onClick={() => setShowReportModal(false)} className="btn-soft">Close</button>
            </div>
          </div>
        </Dialog>
      )}

    </div>
  );
}

// Render React Diagnostic Studio
ReactDOM.createRoot(document.getElementById('root')).render(<DiagnosticStudio />);
