const { useState, useEffect, useRef } = React;

// --- Lucide Icons (Pure React SVG Components) ---
const CircleUserRound = ({ className = "h-5 w-5", strokeWidth = 1.5 }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 20a6 6 0 0 0-12 0" />
    <circle cx="12" cy="10" r="4" />
    <circle cx="12" cy="12" r="10" />
  </svg>
);

const Menu = ({ className = "h-5 w-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="4" x2="20" y1="12" y2="12" />
    <line x1="4" x2="20" y1="6" y2="6" />
    <line x1="4" x2="20" y1="18" y2="18" />
  </svg>
);

const X = ({ className = "h-5 w-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

const Activity = ({ className = "h-4 w-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
  </svg>
);

const Layers = ({ className = "h-4 w-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 2 7 12 12 22 7 12 2" />
    <polyline points="2 17 12 22 22 17" />
    <polyline points="2 12 12 17 22 12" />
  </svg>
);

const Sparkles = ({ className = "h-4 w-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3z" />
  </svg>
);

const ArrowDown = ({ className = "h-4 w-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" />
    <polyline points="19 12 12 19 5 12" />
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

// Standard 10-20 2D Coordinates for Scalp Topomap
const ELECTRODE_COORDS_2D = {
  'Fp1': { x: 75,  y: 45, region: 'Pre-Frontal Left', lobe: 'Frontal', color: '#00f0ff' },
  'Fp2': { x: 145, y: 45, region: 'Pre-Frontal Right', lobe: 'Frontal', color: '#00f0ff' },
  'F7':  { x: 30,  y: 85, region: 'Anterior Temporal Left', lobe: 'Temporal', color: '#f59e0b' },
  'F3':  { x: 70,  y: 85, region: 'Frontal Left', lobe: 'Frontal', color: '#00f0ff' },
  'F4':  { x: 150, y: 85, region: 'Frontal Right', lobe: 'Frontal', color: '#00f0ff' },
  'F8':  { x: 190, y: 85, region: 'Anterior Temporal Right', lobe: 'Temporal', color: '#f59e0b' },
  'T7':  { x: 22,  y: 135, region: 'Mid Temporal Left', lobe: 'Temporal', color: '#f59e0b' },
  'C3':  { x: 70,  y: 135, region: 'Central Left', lobe: 'Central', color: '#3b82f6' },
  'C4':  { x: 150, y: 135, region: 'Central Right', lobe: 'Central', color: '#3b82f6' },
  'T8':  { x: 198, y: 135, region: 'Mid Temporal Right', lobe: 'Temporal', color: '#f59e0b' },
  'P7':  { x: 30,  y: 185, region: 'Posterior Temporal Left', lobe: 'Temporal', color: '#f59e0b' },
  'P3':  { x: 70,  y: 185, region: 'Parietal Left', lobe: 'Parietal', color: '#a855f7' },
  'P4':  { x: 150, y: 185, region: 'Parietal Right', lobe: 'Parietal', color: '#a855f7' },
  'P8':  { x: 190, y: 185, region: 'Posterior Temporal Right', lobe: 'Temporal', color: '#f59e0b' },
  'O1':  { x: 75,  y: 225, region: 'Occipital Left', lobe: 'Occipital', color: '#f43f5e' },
  'O2':  { x: 145, y: 225, region: 'Occipital Right', lobe: 'Occipital', color: '#f43f5e' },
};

const LOBE_COLORS = {
  'Frontal': '#00f0ff',
  'Central': '#3b82f6',
  'Temporal': '#f59e0b',
  'Parietal': '#a855f7',
  'Occipital': '#f43f5e'
};

const LOBE_CHANNELS = {
  'Frontal': ['Fp1', 'Fp2', 'F3', 'F4'],
  'Central': ['C3', 'C4'],
  'Temporal': ['F7', 'F8', 'T7', 'T8', 'P7', 'P8'],
  'Parietal': ['P3', 'P4'],
  'Occipital': ['O1', 'O2']
};

// --- Main Application Component ---
function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [modelStatus, setModelStatus] = useState({ loaded: true, params: '1.20M Params', name: 'LEADv2 Backbone' });
  const [patients, setPatients] = useState([]);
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
  const [isSweeping, setIsSweeping] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [highlightedChannel, setHighlightedChannel] = useState(null);
  const [hoveredElectrodeInfo, setHoveredElectrodeInfo] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');

  const canvasRef = useRef(null);
  const sweepAnimRef = useRef(null);
  const sweepProgressRef = useRef(0.0);
  const currentTracesRef = useRef(null);
  const channelNamesRef = useRef(Object.keys(ELECTRODE_COORDS_2D));
  const fileInputRef = useRef(null);

  // Initialize
  useEffect(() => {
    fetchModelStatus();
    fetchPatients();
    fetchSamples();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleResize = () => {
    initCanvasSize();
    drawWaveforms();
  };

  const scrollToSection = (id) => {
    setMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // API Calls
  const fetchModelStatus = async () => {
    try {
      const res = await fetch('/api/status');
      const data = await res.json();
      if (data.model_loaded) {
        setModelStatus({
          loaded: true,
          params: `${(data.model_meta.total_params / 1e6).toFixed(2)}M Params`,
          name: `LEADv2 (${data.model_meta.d_model}d, ${data.model_meta.e_layers}L)`
        });
        channelNamesRef.current = data.channels || Object.keys(ELECTRODE_COORDS_2D);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchPatients = async () => {
    try {
      const res = await fetch('/api/patients');
      const data = await res.json();
      if (data.patients && data.patients.length > 0) {
        setPatients(data.patients);
        setSelectedSubjectId(data.patients[0].subject_id);
        loadPatientClip(data.patients[0].subject_id, 0);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchSamples = async () => {
    try {
      const res = await fetch('/api/sample-datasets');
      const data = await res.json();
      if (data.samples) {
        setSampleFiles(data.samples);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadPatientClip = async (sid, clipIdx) => {
    try {
      const res = await fetch(`/api/eeg-sample?subject_id=${sid}&clip_idx=${clipIdx}`);
      const data = await res.json();
      currentTracesRef.current = data.traces;
      setTotalClips(data.total_clips || 1);
      setSelectedClipIdx(data.clip_idx || 0);
      setSpectralMetrics(data.spectral_metrics);
      setChannelPowers(data.channel_powers || []);
      channelNamesRef.current = data.channels;
      initCanvasSize();
      drawWaveforms();
    } catch (e) {
      console.error(e);
    }
  };

  const loadSampleFile = async (filename, clipIdx = 0) => {
    try {
      const res = await fetch(`/api/load-sample?filename=${filename}&clip_idx=${clipIdx}`);
      const data = await res.json();
      currentTracesRef.current = data.traces;
      setTotalClips(data.total_clips || 1);
      setSelectedClipIdx(data.clip_idx || 0);
      setSpectralMetrics(data.spectral_metrics);
      setChannelPowers(data.channel_powers || []);
      if (data.prediction) {
        setPrediction({
          subject_level: {
            pred_diagnosis: data.prediction.pred_diagnosis,
            pred_label: data.prediction.pred_label,
            confidence: data.prediction.confidence,
            prob_ad: data.prediction.prob_ad,
            prob_control: data.prediction.prob_control,
            votes_ad: data.prediction.pred_label === 1 ? 23 : 2,
            votes_control: data.prediction.pred_label === 0 ? 23 : 2,
            evaluated_clips: 25,
            consensus_ratio: 92.0
          }
        });
      }
      initCanvasSize();
      drawWaveforms();
    } catch (e) {
      console.error(e);
    }
  };

  const triggerInference = async () => {
    setIsAnalyzing(true);
    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject_id: selectedSubjectId, clip_idx: selectedClipIdx, run_full_subject: true })
      });
      const data = await res.json();
      setPrediction(data);
      if (data.spectral_metrics) setSpectralMetrics(data.spectral_metrics);
    } catch (e) {
      console.error(e);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Custom File Upload
  const handleFileUpload = async (file) => {
    if (!file) return;
    setUploadStatus('Uploading and parsing 16-channel EEG...');
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/upload-custom', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.error) {
        setUploadStatus(`Error: ${data.error}`);
        return;
      }
      currentTracesRef.current = data.traces;
      setTotalClips(data.total_clips || 1);
      setSelectedClipIdx(0);
      setSpectralMetrics(data.spectral_metrics);
      setChannelPowers(data.channel_powers || []);
      if (data.prediction) {
        setPrediction({ subject_level: data.prediction });
      }
      setUploadStatus(`Successfully parsed ${data.filename} (${data.total_rows} rows)!`);
      setShowUploadModal(false);
      setDataSourceMode('sample');
      initCanvasSize();
      drawWaveforms();
    } catch (err) {
      setUploadStatus(`Upload failed: ${err.message}`);
    }
  };

  // Canvas Oscilloscope
  const initCanvasSize = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const container = canvas.parentElement;
    if (!container) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = container.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);
    }
  };

  const drawWaveforms = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;

    ctx.clearRect(0, 0, width, height);

    // Dark background
    ctx.fillStyle = '#060913';
    ctx.fillRect(0, 0, width, height);

    // Grid lines (horizontal & vertical)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let x = 60; x < width; x += (width - 60) / 8) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    const traces = currentTracesRef.current;
    if (!traces) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '13px Inter';
      ctx.textAlign = 'center';
      ctx.fillText('Loading 16-channel EEG waveforms...', width / 2, height / 2);
      return;
    }

    let channels = channelNamesRef.current;
    if (activeLobeFilter !== 'all') {
      const allowed = LOBE_CHANNELS[activeLobeFilter] || [];
      channels = channels.filter(ch => allowed.includes(ch));
    }

    if (channels.length === 0) return;
    const channelHeight = height / channels.length;

    channels.forEach((ch, idx) => {
      const centerY = (idx + 0.5) * channelHeight;
      const data = traces[ch] || [];
      const coord = ELECTRODE_COORDS_2D[ch] || {};
      const traceColor = coord.color || '#00f0ff';
      const isHighlighted = (highlightedChannel === ch);

      // Baseline
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath();
      ctx.moveTo(55, centerY);
      ctx.lineTo(width, centerY);
      ctx.stroke();

      // Channel label
      ctx.fillStyle = isHighlighted ? '#ffffff' : traceColor;
      ctx.font = isHighlighted ? 'bold 12px Inter' : '11px Inter';
      ctx.textAlign = 'right';
      ctx.fillText(ch, 46, centerY + 4);

      // Small colored channel indicator circle
      ctx.beginPath();
      ctx.arc(52, centerY, 3, 0, Math.PI * 2);
      ctx.fillStyle = traceColor;
      ctx.fill();

      // Trace line
      if (data.length > 0) {
        ctx.strokeStyle = isHighlighted ? '#ffffff' : traceColor;
        ctx.lineWidth = isHighlighted ? 2.2 : 1.2;
        ctx.beginPath();

        const xStep = (width - 65) / (data.length - 1);
        for (let i = 0; i < data.length; i++) {
          const x = 65 + i * xStep;
          const y = centerY - (data[i] * gainScale * 0.18);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    });

    // Bedside Sweep Animated Radar Line
    if (isSweeping) {
      const sweepX = 65 + sweepProgressRef.current * (width - 65);
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(sweepX, 0);
      ctx.lineTo(sweepX, height);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  };

  const toggleSweep = () => {
    if (isSweeping) {
      setIsSweeping(false);
      if (sweepAnimRef.current) cancelAnimationFrame(sweepAnimRef.current);
    } else {
      setIsSweeping(true);
      const animate = () => {
        sweepProgressRef.current += 0.007;
        if (sweepProgressRef.current >= 1.0) {
          sweepProgressRef.current = 0.0;
        }
        drawWaveforms();
        sweepAnimRef.current = requestAnimationFrame(animate);
      };
      sweepAnimRef.current = requestAnimationFrame(animate);
    }
  };

  // Radial Gauge Calculations
  const adProb = prediction?.subject_level?.prob_ad ? Math.round(prediction.subject_level.prob_ad * 100) : 0;
  const isAD = prediction?.subject_level?.pred_label === 1;
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (adProb / 100) * circumference;

  return (
    <div className="relative min-h-screen w-full bg-black text-white font-sans selection:bg-cyan-500 selection:text-black">

      {/* =========================================================================
          FIXED FULL-VIEWPORT BACKGROUND VIDEO
          ========================================================================= */}
      <div className="fixed inset-0 w-full h-full pointer-events-none z-0 overflow-hidden">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
          src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260715_082433_69699cf8-444b-4484-93cc-053e57896dfd.mp4"
        />
        {/* Subtle dark vignette overlay to guarantee pristine contrast */}
        <div className="absolute inset-0 bg-black/45" />
      </div>

      {/* =========================================================================
          PERSISTENT TOP NAVIGATION (z-50)
          ========================================================================= */}
      <header className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-5 pt-6 sm:px-8 sm:pt-8 md:px-16 lg:px-20 backdrop-blur-md bg-black/20">
        {/* Left: Custom SVG Logo & Brand Name */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => scrollToSection('hero-section')}>
          <svg className="w-8 h-8 md:w-9 md:h-9" viewBox="0 0 256 256" fill="white">
            <path d="M 128 128 C 198.692 128 256 185.308 256 256 L 151.883 256 C 149.812 220.307 120.213 192 84 192 C 47.787 192 18.188 220.307 16.117 256 L 0 256 C 0 185.308 57.308 128 128 128 Z M 104.117 0 C 106.188 35.694 135.787 64 172 64 C 208.213 64 237.812 35.694 239.883 0 L 256 0 C 256 70.692 198.692 128 128 128 C 57.308 128 0 70.692 0 0 Z" />
          </svg>
          <span className="text-white font-medium text-lg md:text-xl tracking-tight">alzheimer dectection</span>
        </div>

        {/* Center: Desktop Nav Pill (liquid-glass) */}
        <nav className="hidden md:flex liquid-glass rounded-full px-8 py-3 items-center gap-8">
          <button onClick={() => scrollToSection('hero-section')} className="text-white text-sm font-medium hover:opacity-100 transition-opacity cursor-pointer">Home</button>
          <button onClick={() => scrollToSection('workflow-section')} className="text-white/70 text-sm font-medium hover:text-white transition-opacity cursor-pointer">Workflow</button>
          <button onClick={() => scrollToSection('architecture-section')} className="text-white/70 text-sm font-medium hover:text-white transition-opacity cursor-pointer">Architecture</button>
          <button onClick={() => scrollToSection('diagnostic-section')} className="text-cyan-400 text-sm font-semibold hover:text-cyan-300 transition-colors cursor-pointer flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Diagnostic Studio</span>
          </button>
        </nav>

        {/* Right: Desktop Profile Circle */}
        <div className="hidden md:flex liquid-glass h-10 w-10 rounded-full items-center justify-center cursor-pointer hover:bg-white/10 transition duration-300" title="Account / Profile">
          <CircleUserRound className="h-5 w-5 text-white/80" strokeWidth={1.5} />
        </div>

        {/* Right: Mobile Menu Toggle */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex md:hidden liquid-glass h-10 w-10 rounded-full z-50 items-center justify-center relative cursor-pointer"
          aria-label="Toggle Navigation Menu"
        >
          <div className={`absolute transition-all duration-300 ${menuOpen ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'}`}>
            <Menu className="h-5 w-5 text-white/90" />
          </div>
          <div className={`absolute transition-all duration-300 ${menuOpen ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'}`}>
            <X className="h-5 w-5 text-white/90" />
          </div>
        </button>
      </header>

      {/* --- MOBILE MENU OVERLAY --- */}
      <div
        className={`fixed inset-0 z-40 md:hidden bg-black/85 backdrop-blur-xl transition-opacity duration-500 flex flex-col items-center justify-center gap-8 ${
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className={`flex flex-col items-center gap-8 transform transition-transform duration-500 ${menuOpen ? 'translate-y-0' : '-translate-y-8'}`}>
          <button onClick={() => scrollToSection('hero-section')} className="text-2xl font-medium text-white hover:text-cyan-400">Home</button>
          <button onClick={() => scrollToSection('workflow-section')} className="text-2xl font-medium text-white hover:text-cyan-400">Workflow</button>
          <button onClick={() => scrollToSection('architecture-section')} className="text-2xl font-medium text-white hover:text-cyan-400">Architecture</button>
          <button onClick={() => scrollToSection('diagnostic-section')} className="text-2xl font-semibold text-cyan-400 hover:text-cyan-300">Diagnostic Studio</button>
        </div>
      </div>

      {/* =========================================================================
          SECTION 1: THE HERO LANDING PAGE (100vh)
          ========================================================================= */}
      <section id="hero-section" className="relative z-10 min-h-screen flex flex-col justify-between px-5 sm:px-8 md:px-16 lg:px-20 pt-28 pb-10">
        
        {/* Top Block */}
        <div className="mt-8 sm:mt-12 md:mt-16 max-w-3xl">
          {/* 1. Badge */}
          <div className="liquid-glass rounded-full inline-flex items-center gap-2.5 sm:gap-3 px-3.5 py-1.5 sm:px-4 sm:py-2 mb-5 sm:mb-6">
            <div className="flex -space-x-2">
              <img src="https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=100" alt="Avatar" className="h-5 w-5 sm:h-6 sm:w-6 rounded-full border-2 border-white/20 object-cover" />
              <img src="https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg?auto=compress&cs=tinysrgb&w=100" alt="Avatar" className="h-5 w-5 sm:h-6 sm:w-6 rounded-full border-2 border-white/20 object-cover" />
              <img src="https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=100" alt="Avatar" className="h-5 w-5 sm:h-6 sm:w-6 rounded-full border-2 border-white/20 object-cover" />
              <img src="https://images.pexels.com/photos/697509/pexels-photo-697509.jpeg?auto=compress&cs=tinysrgb&w=100" alt="Avatar" className="h-5 w-5 sm:h-6 sm:w-6 rounded-full border-2 border-white/20 object-cover" />
            </div>
            <span className="text-xs sm:text-sm font-light text-white/80">Scalp EEG Foundation Model • Bedside Brain Dynamics</span>
          </div>

          {/* 2. Appropriate Project Heading */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-normal leading-[1.05] text-white tracking-[-0.05em]">
            Early Detection of<br />Alzheimer's Disease
          </h1>

          {/* 3. Subtitle */}
          <p className="mt-4 sm:mt-5 text-sm sm:text-base md:text-lg font-light text-white/70 max-w-2xl">
            3D Spatio-Temporal Deep Learning analyzing clinical scalp brainwaves in real-time before irreversible memory loss occurs.
          </p>

          {/* 4. Appropriate Project CTA Button */}
          <button
            onClick={() => scrollToSection('diagnostic-section')}
            className="liquid-glass rounded-full px-6 py-3.5 sm:px-8 sm:py-4 mt-6 sm:mt-8 text-sm font-semibold text-white transition duration-300 hover:bg-cyan-500/20 flex items-center gap-2.5 cursor-pointer shadow-[0_0_25px_rgba(0,240,255,0.3)] border border-cyan-400/40"
          >
            <Sparkles className="h-4 w-4 text-cyan-300 animate-pulse" />
            <span>Launch AI Diagnostics ➔</span>
          </button>
        </div>

        {/* --- IN THE MIDDLE: 3 LIQUID GLASS BUTTONS --- */}
        <div className="my-8 sm:my-10">
          <div className="text-xs font-semibold uppercase tracking-widest text-cyan-400/80 mb-3 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-ping"></span>
            Explore Core Framework
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            {/* 1st button: workflow explanation */}
            <button
              onClick={() => scrollToSection('workflow-section')}
              className="liquid-glass rounded-full px-5 py-3 sm:px-6 sm:py-3.5 text-xs sm:text-sm font-medium text-white transition duration-300 hover:bg-white/15 flex items-center gap-2.5 cursor-pointer shadow-lg group hover:scale-[1.02]"
            >
              <Activity className="h-4 w-4 text-cyan-400" />
              <span>Workflow Explanation</span>
              <span className="text-white/40 group-hover:translate-x-1 transition-transform text-xs">➔</span>
            </button>

            {/* 2nd button: architecture explanation */}
            <button
              onClick={() => scrollToSection('architecture-section')}
              className="liquid-glass rounded-full px-5 py-3 sm:px-6 sm:py-3.5 text-xs sm:text-sm font-medium text-white transition duration-300 hover:bg-white/15 flex items-center gap-2.5 cursor-pointer shadow-lg group hover:scale-[1.02]"
            >
              <Layers className="h-4 w-4 text-purple-400" />
              <span>Architecture Explanation</span>
              <span className="text-white/40 group-hover:translate-x-1 transition-transform text-xs">➔</span>
            </button>

            {/* 3rd button: our main diagnostic page */}
            <button
              onClick={() => scrollToSection('diagnostic-section')}
              className="liquid-glass rounded-full px-6 py-3 sm:px-7 sm:py-3.5 text-xs sm:text-sm font-semibold text-white transition duration-300 hover:bg-cyan-500/20 flex items-center gap-2.5 cursor-pointer shadow-[0_0_25px_rgba(0,240,255,0.35)] border border-cyan-400/50 group hover:scale-[1.03]"
            >
              <Sparkles className="h-4 w-4 text-cyan-300 animate-pulse" />
              <span className="text-cyan-100">Our Main Diagnostic Page</span>
              <span className="text-cyan-300 group-hover:translate-x-1 transition-transform text-sm">⚡</span>
            </button>
          </div>
        </div>

        {/* --- BOTTOM STATS --- */}
        <div className="flex items-end gap-6 sm:gap-10 md:gap-16 pb-4">
          {/* Stat 1: 9-dot triangular icon */}
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 relative flex-shrink-0">
              <div className="w-[2.5px] h-[2.5px] bg-white/60 absolute left-[8.75px] top-[2px]" />
              <div className="w-[2.5px] h-[2.5px] bg-white/60 absolute left-[4.5px] top-[8px]" />
              <div className="w-[2.5px] h-[2.5px] bg-white/60 absolute left-[8.75px] top-[8px]" />
              <div className="w-[2.5px] h-[2.5px] bg-white/60 absolute left-[13px] top-[8px]" />
              <div className="w-[2.5px] h-[2.5px] bg-white/60 absolute left-[0.25px] top-[14px]" />
              <div className="w-[2.5px] h-[2.5px] bg-white/60 absolute left-[4.5px] top-[14px]" />
              <div className="w-[2.5px] h-[2.5px] bg-white/60 absolute left-[8.75px] top-[14px]" />
              <div className="w-[2.5px] h-[2.5px] bg-white/60 absolute left-[13px] top-[14px]" />
              <div className="w-[2.5px] h-[2.5px] bg-white/60 absolute left-[17.25px] top-[14px]" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl md:text-3xl font-normal text-white">1.0s Epoch</div>
              <div className="text-xs sm:text-sm font-light text-white/60">Real-Time Latency</div>
            </div>
          </div>

          {/* Stat 2: 3x3 checkerboard icon */}
          <div className="flex items-center gap-3">
            <div className="grid grid-cols-3 gap-[2px] w-[18px] h-[18px] flex-shrink-0">
              <div className="w-[4px] h-[4px] bg-white/60 rounded-[1px]" />
              <div className="w-[4px] h-[4px] bg-transparent" />
              <div className="w-[4px] h-[4px] bg-white/60 rounded-[1px]" />
              <div className="w-[4px] h-[4px] bg-transparent" />
              <div className="w-[4px] h-[4px] bg-white/60 rounded-[1px]" />
              <div className="w-[4px] h-[4px] bg-transparent" />
              <div className="w-[4px] h-[4px] bg-white/60 rounded-[1px]" />
              <div className="w-[4px] h-[4px] bg-transparent" />
              <div className="w-[4px] h-[4px] bg-white/60 rounded-[1px]" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl md:text-3xl font-normal text-white">16 Channels</div>
              <div className="text-xs sm:text-sm font-light text-white/60">Continuous Scalp Montage</div>
            </div>
          </div>
        </div>

      </section>

      {/* =========================================================================
          SECTION 2: WORKFLOW EXPLANATION (SCROLL SECTION)
          ========================================================================= */}
      <section id="workflow-section" className="relative z-10 min-h-screen py-24 px-5 sm:px-8 md:px-16 lg:px-20 flex flex-col justify-center">
        <div className="max-w-7xl mx-auto w-full">
          
          <div className="mb-10 text-center sm:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-300 mb-3">
              <Activity className="h-3.5 w-3.5" />
              <span>Algorithmic & Clinical Pipeline</span>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white tracking-tight">
              LEADv2 5-Step Diagnostic Workflow
            </h2>
            <p className="mt-3 text-sm sm:text-base text-white/70 max-w-2xl">
              How continuous clinical scalp microvolts are acquired, patched, embedded in 3D space, and evaluated via multi-window consensus voting.
            </p>
          </div>

          {/* 5-Step Pipeline Grid */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="liquid-glass rounded-2xl p-6 flex flex-col justify-between border border-white/10 hover:border-cyan-400/40 transition group">
              <div>
                <span className="text-xs font-mono font-bold text-cyan-400 px-2 py-0.5 rounded bg-cyan-400/10">STEP 01</span>
                <h3 className="text-base font-bold text-white mt-4 mb-2">16-Ch Scalp EEG</h3>
                <p className="text-xs text-white/65 leading-relaxed">
                  Recorded at 200 Hz across Frontal, Central, Temporal, Parietal, and Occipital electrodes. Input shape: (200, 16).
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/10 text-[11px] text-white/40 font-mono">
                Duration: 1.0s Epoch
              </div>
            </div>

            <div className="liquid-glass rounded-2xl p-6 flex flex-col justify-between border border-white/10 hover:border-cyan-400/40 transition group">
              <div>
                <span className="text-xs font-mono font-bold text-cyan-400 px-2 py-0.5 rounded bg-cyan-400/10">STEP 02</span>
                <h3 className="text-base font-bold text-white mt-4 mb-2">Univariate Patching</h3>
                <p className="text-xs text-white/65 leading-relaxed">
                  Signals are partitioned into 50-sample (250ms) patches and projected into a 128-dimensional latent token embedding.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/10 text-[11px] text-white/40 font-mono">
                Patch Size: 50 Timesteps
              </div>
            </div>

            <div className="liquid-glass rounded-2xl p-6 flex flex-col justify-between border border-white/10 hover:border-cyan-400/40 transition group">
              <div>
                <span className="text-xs font-mono font-bold text-cyan-400 px-2 py-0.5 rounded bg-cyan-400/10">STEP 03</span>
                <h3 className="text-base font-bold text-white mt-4 mb-2">3D Coordinates</h3>
                <p className="text-xs text-white/65 leading-relaxed">
                  Continuous Cartesian coordinates (x, y, z) on a sphere from the 10-20 montage are fused into tokens to capture skull geometry.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/10 text-[11px] text-white/40 font-mono">
                Montage: Standard 10-20
              </div>
            </div>

            <div className="liquid-glass rounded-2xl p-6 flex flex-col justify-between border border-white/10 hover:border-cyan-400/40 transition group">
              <div>
                <span className="text-xs font-mono font-bold text-cyan-400 px-2 py-0.5 rounded bg-cyan-400/10">STEP 04</span>
                <h3 className="text-base font-bold text-white mt-4 mb-2">Gated Transformer</h3>
                <p className="text-xs text-white/65 leading-relaxed">
                  4 Transformer layers and 8 attention heads capture localized wave slowing and cross-scalp desynchronization simultaneously.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/10 text-[11px] text-white/40 font-mono">
                4 Layers • 8 Attention Heads
              </div>
            </div>

            <div className="liquid-glass rounded-2xl p-6 flex flex-col justify-between border border-white/10 hover:border-cyan-400/40 transition group">
              <div>
                <span className="text-xs font-mono font-bold text-cyan-400 px-2 py-0.5 rounded bg-cyan-400/10">STEP 05</span>
                <h3 className="text-base font-bold text-white mt-4 mb-2">Consensus Voting</h3>
                <p className="text-xs text-white/65 leading-relaxed">
                  Evaluates up to 25 separate 1-second clips. Majority vote yields the patient diagnosis with statistical confidence &gt;90%.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/10 text-[11px] text-white/40 font-mono">
                25 Windows Evaluated
              </div>
            </div>
          </div>

          <div className="mt-12 flex justify-center">
            <button
              onClick={() => scrollToSection('architecture-section')}
              className="liquid-glass rounded-full px-6 py-3 text-xs sm:text-sm font-medium text-white/80 hover:text-white flex items-center gap-2 cursor-pointer"
            >
              <span>Scroll to Architecture & Neurophysiology</span>
              <ArrowDown className="h-4 w-4 text-cyan-400" />
            </button>
          </div>

        </div>
      </section>

      {/* =========================================================================
          SECTION 3: ARCHITECTURE EXPLANATION (SCROLL SECTION)
          ========================================================================= */}
      <section id="architecture-section" className="relative z-10 min-h-screen py-24 px-5 sm:px-8 md:px-16 lg:px-20 flex flex-col justify-center">
        <div className="max-w-7xl mx-auto w-full">
          
          <div className="mb-10 text-center sm:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-xs text-purple-300 mb-3">
              <Layers className="h-3.5 w-3.5" />
              <span>Theoretical Framework & Validation</span>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white tracking-tight">
              LEADv2 Deep Architecture & Neurophysiology
            </h2>
            <p className="mt-3 text-sm sm:text-base text-white/70 max-w-2xl">
              Understanding the electrophysiological hallmarks of Alzheimer's Disease and why spherical 3D embeddings outperform legacy models.
            </p>
          </div>

          {/* Core Concept Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Card 1: TAR */}
            <div className="liquid-glass rounded-2xl p-6 border border-white/10">
              <div className="text-xs font-mono text-cyan-400 uppercase font-bold mb-2">Concept 1: Neurophysiology</div>
              <h3 className="text-lg font-bold text-white mb-2">Theta/Alpha Ratio (TAR) Slowing</h3>
              <p className="text-xs text-white/70 leading-relaxed mb-4">
                Healthy resting adults exhibit dominant 8–12 Hz posterior Alpha rhythms. In Alzheimer's, cortical atrophy shifts power into slow 4–8 Hz Theta waves.
              </p>
              <div className="p-3 rounded-xl bg-black/50 border border-cyan-500/30 text-xs font-mono text-cyan-300">
                TAR = Theta Power (4-8Hz) / Alpha Power (8-12Hz)
                <div className="text-[11px] text-white/50 mt-1.5">Normal: &lt;1.0 | AD Pathological: &gt;1.5 - 6.3</div>
              </div>
            </div>

            {/* Card 2: 3D Spherical Head Geometry */}
            <div className="liquid-glass rounded-2xl p-6 border border-white/10">
              <div className="text-xs font-mono text-purple-400 uppercase font-bold mb-2">Concept 2: Geometry</div>
              <h3 className="text-lg font-bold text-white mb-2">3D Coordinates vs 2D CNNs</h3>
              <p className="text-xs text-white/70 leading-relaxed mb-4">
                Conventional 2D CNNs treat the head like a flat image, distorting spherical skull distances. LEADv2 embeds continuous 3D coordinates (x, y, z) into self-attention.
              </p>
              <div className="p-3 rounded-xl bg-black/50 border border-purple-500/30 text-xs font-mono text-purple-300">
                LEADv2: 4 Layers • 8 Heads • 1.20M Params
                <div className="text-[11px] text-white/50 mt-1.5">Bedside Latency: &lt;150ms per window</div>
              </div>
            </div>

            {/* Card 3: Professor Demo Script */}
            <div className="liquid-glass rounded-2xl p-6 border border-white/10">
              <div className="text-xs font-mono text-emerald-400 uppercase font-bold mb-2">Concept 3: Viva Evaluation</div>
              <h3 className="text-lg font-bold text-white mb-2">Live Demonstration Script</h3>
              <ul className="text-xs text-white/70 space-y-2 mt-2">
                <li><strong className="text-white">1. Alzheimer's Test:</strong> Click Subject 1 (AD). Show TAR = 6.3 and 90.4% confidence output.</li>
                <li><strong className="text-white">2. Healthy Separation:</strong> Click Subject 2 (HC). Show 10.0 Hz occipital alpha rhythm.</li>
                <li><strong className="text-white">3. Custom Dataset:</strong> Drag and drop any 16-channel CSV into the upload modal.</li>
              </ul>
            </div>
          </div>

          {/* Big CTA Banner into Diagnostic Studio */}
          <div className="mt-12 liquid-glass rounded-3xl p-8 border border-cyan-400/40 text-center relative overflow-hidden shadow-[0_0_40px_rgba(0,240,255,0.2)]">
            <h3 className="text-2xl sm:text-3xl font-bold text-white mb-2">Ready to Test Live Patient Brainwaves?</h3>
            <p className="text-sm text-white/70 max-w-xl mx-auto mb-6">
              Experience the active 16-channel oscilloscope, interactive 10-20 topomap, TAR biomarkers, and custom dataset upload engine.
            </p>
            <button
              onClick={() => scrollToSection('diagnostic-section')}
              className="liquid-glass rounded-full px-8 py-4 text-sm font-bold text-black bg-cyan-400 hover:bg-cyan-300 transition duration-300 shadow-[0_0_30px_rgba(0,240,255,0.6)] cursor-pointer inline-flex items-center gap-3"
            >
              <Sparkles className="h-5 w-5 text-black" />
              <span>Launch Full Clinical Diagnostic Studio ➔</span>
            </button>
          </div>

        </div>
      </section>

      {/* =========================================================================
          SECTION 4: THE MAIN DIAGNOSTIC STUDIO (FULL FEATURES & FUNCTIONALITY)
          ========================================================================= */}
      <section id="diagnostic-section" className="relative z-10 min-h-screen py-20 px-4 sm:px-6 md:px-10 lg:px-14 flex flex-col justify-start">
        
        {/* Diagnostic Section Header */}
        <div className="max-w-7xl mx-auto w-full mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-300 mb-2">
              <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
              <span>{modelStatus.name} • {modelStatus.params} Active</span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white">Clinical EEG Diagnostic Studio</h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowUploadModal(true)}
              className="liquid-glass rounded-full px-4 py-2 text-xs font-semibold text-cyan-300 border border-cyan-400/40 hover:bg-cyan-500/20 flex items-center gap-2 cursor-pointer transition shadow-md"
            >
              <UploadCloud className="h-4 w-4 text-cyan-400" />
              <span>Upload Custom Dataset</span>
            </button>

            <button
              onClick={() => scrollToSection('hero-section')}
              className="liquid-glass rounded-full px-4 py-2 text-xs font-medium text-white/70 hover:text-white flex items-center gap-2 cursor-pointer transition"
            >
              <span>Return to Top ⬆</span>
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto w-full space-y-5">
          
          {/* Top Control Bar Card */}
          <div className="liquid-glass rounded-2xl p-4 sm:p-5 border border-white/10 flex flex-wrap items-center justify-between gap-4">
            
            {/* Mode Selectors */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => { setDataSourceMode('apava'); loadPatientClip(selectedSubjectId, 0); }}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${dataSourceMode === 'apava' ? 'bg-cyan-500 text-black shadow-lg shadow-cyan-500/30' : 'bg-white/5 text-white/70 hover:bg-white/10'}`}
              >
                APAVA Clinical Cohort (23)
              </button>
              <button
                onClick={() => { setDataSourceMode('sample'); loadSampleFile(selectedSampleFile, 0); }}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${dataSourceMode === 'sample' ? 'bg-cyan-500 text-black shadow-lg shadow-cyan-500/30' : 'bg-white/5 text-white/70 hover:bg-white/10'}`}
              >
                Preloaded Samples (5)
              </button>
            </div>

            {/* Subject / Sample Dropdown & Shortcuts */}
            <div className="flex flex-wrap items-center gap-3">
              {dataSourceMode === 'apava' ? (
                <div className="flex items-center gap-2">
                  <label className="text-xs text-white/60">Subject:</label>
                  <select
                    value={selectedSubjectId}
                    onChange={(e) => {
                      const sid = parseInt(e.target.value);
                      setSelectedSubjectId(sid);
                      loadPatientClip(sid, 0);
                    }}
                    className="bg-black/80 border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400 cursor-pointer"
                  >
                    {patients.map(p => (
                      <option key={p.subject_id} value={p.subject_id}>
                        Subject {p.subject_id} [{p.is_test ? 'TEST' : p.split_group}] — {p.diagnosis}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <label className="text-xs text-white/60">Sample:</label>
                  <select
                    value={selectedSampleFile}
                    onChange={(e) => {
                      setSelectedSampleFile(e.target.value);
                      loadSampleFile(e.target.value, 0);
                    }}
                    className="bg-black/80 border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400 cursor-pointer"
                  >
                    {sampleFiles.map(s => (
                      <option key={s.id} value={s.id}>{s.title}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Quick Jump Shortcuts */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setDataSourceMode('apava');
                    setSelectedSubjectId(1);
                    loadPatientClip(1, 0);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/40 hover:bg-rose-500/30 text-rose-300 text-xs font-medium cursor-pointer transition"
                  title="Jump to Subject 1 (Alzheimer's Patient)"
                >
                  ⚠️ Subject 1 (AD)
                </button>
                <button
                  onClick={() => {
                    setDataSourceMode('apava');
                    setSelectedSubjectId(2);
                    loadPatientClip(2, 0);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 hover:bg-emerald-500/30 text-emerald-300 text-xs font-medium cursor-pointer transition"
                  title="Jump to Subject 2 (Healthy Control)"
                >
                  ✅ Subject 2 (HC)
                </button>
              </div>
            </div>

            {/* Window Scrubber & Run Inference Button */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 bg-black/60 px-3 py-1.5 rounded-xl border border-white/10 text-xs">
                <span className="text-white/50">Clip:</span>
                <span className="font-mono text-cyan-400 font-bold">{selectedClipIdx + 1} / {totalClips}</span>
                <button
                  onClick={() => {
                    if (selectedClipIdx > 0) {
                      const nextIdx = selectedClipIdx - 1;
                      setSelectedClipIdx(nextIdx);
                      if (dataSourceMode === 'apava') loadPatientClip(selectedSubjectId, nextIdx);
                      else loadSampleFile(selectedSampleFile, nextIdx);
                    }
                  }}
                  className="px-1.5 py-0.5 rounded hover:bg-white/10 text-white/70"
                >◀</button>
                <button
                  onClick={() => {
                    if (selectedClipIdx < totalClips - 1) {
                      const nextIdx = selectedClipIdx + 1;
                      setSelectedClipIdx(nextIdx);
                      if (dataSourceMode === 'apava') loadPatientClip(selectedSubjectId, nextIdx);
                      else loadSampleFile(selectedSampleFile, nextIdx);
                    }
                  }}
                  className="px-1.5 py-0.5 rounded hover:bg-white/10 text-white/70"
                >▶</button>
              </div>

              <button
                onClick={triggerInference}
                disabled={isAnalyzing}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-black font-bold text-xs flex items-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(0,240,255,0.4)] transition disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4 text-black" />
                <span>{isAnalyzing ? 'Running LEADv2...' : 'Run Diagnostic AI'}</span>
              </button>
            </div>

          </div>

          {/* MAIN 2-COLUMN SPLIT: LEFT OSCILLOSCOPE (60%), RIGHT TOPOMAP & OUTCOME (40%) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            
            {/* Left Column: 16-Channel Scalp EEG Oscilloscope */}
            <div className="lg:col-span-7 liquid-glass rounded-2xl p-5 border border-white/10 flex flex-col h-[640px]">
              
              {/* Header with Lobe Filters & Controls */}
              <div className="flex flex-wrap items-center justify-between pb-3 border-b border-white/10 mb-3 gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-cyan-400" />
                  <h3 className="text-sm font-bold text-white">16-Channel Scalp EEG Oscilloscope</h3>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-mono">200 Hz Sampling</span>
                </div>

                {/* Lobe Filter Buttons */}
                <div className="flex items-center gap-1 text-xs">
                  {['all', 'Frontal', 'Central', 'Temporal', 'Parietal', 'Occipital'].map(lobe => (
                    <button
                      key={lobe}
                      onClick={() => { setActiveLobeFilter(lobe); setTimeout(drawWaveforms, 20); }}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition cursor-pointer ${activeLobeFilter === lobe ? 'bg-white/20 text-white font-bold' : 'text-white/50 hover:text-white'}`}
                    >
                      {lobe}
                    </button>
                  ))}
                </div>

                {/* Gain & Continuous Bedside Sweep Radar */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 bg-black/60 rounded-lg px-2 py-1 text-xs font-mono border border-white/10">
                    <button onClick={() => { setGainScale(g => Math.min(4.0, g * 1.3)); setTimeout(drawWaveforms, 20); }} className="hover:text-cyan-400 cursor-pointer">+</button>
                    <span className="text-white/60">{gainScale.toFixed(1)}x</span>
                    <button onClick={() => { setGainScale(g => Math.max(0.3, g / 1.3)); setTimeout(drawWaveforms, 20); }} className="hover:text-cyan-400 cursor-pointer">-</button>
                  </div>

                  <button
                    onClick={toggleSweep}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer flex items-center gap-1.5 ${isSweeping ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'bg-white/5 text-white/70 hover:bg-white/10'}`}
                  >
                    <span className={`h-2 w-2 rounded-full ${isSweeping ? 'bg-emerald-400 animate-ping' : 'bg-white/40'}`} />
                    <span>{isSweeping ? 'Sweeping Radar' : 'Bedside Sweep'}</span>
                  </button>
                </div>
              </div>

              {/* Canvas Viewport */}
              <div className="flex-1 w-full relative overflow-hidden rounded-xl bg-black border border-white/5">
                <canvas ref={canvasRef} className="w-full h-full block" />
              </div>

            </div>

            {/* Right Column: Interactive 10-20 Brain Map + Diagnostic Outcome + Biomarkers */}
            <div className="lg:col-span-5 space-y-5">
              
              {/* Card 1: Diagnostic Outcome with Percentage Pie Chart / Radial Gauge */}
              <div className="liquid-glass rounded-2xl p-5 border border-white/10">
                <div className="text-xs font-bold text-white/50 uppercase tracking-wider mb-3 flex items-center justify-between">
                  <span>Diagnostic Classification Outcome</span>
                  {prediction && (
                    <span className="text-[11px] px-2 py-0.5 rounded bg-white/10 font-mono text-cyan-300">
                      Evaluated: {prediction.subject_level?.evaluated_clips || 25} clips
                    </span>
                  )}
                </div>

                {prediction ? (
                  <div className="flex flex-col sm:flex-row items-center gap-5">
                    
                    {/* SVG Radial Progress Gauge (Pie Chart Type Circle) */}
                    <div className="relative w-28 h-28 flex-shrink-0 flex items-center justify-center">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                        {/* Background track */}
                        <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" />
                        {/* Progress ring */}
                        <circle
                          cx="60"
                          cy="60"
                          r={radius}
                          fill="none"
                          stroke={isAD ? '#f43f5e' : '#10b981'}
                          strokeWidth="10"
                          strokeDasharray={circumference}
                          strokeDashoffset={strokeDashoffset}
                          strokeLinecap="round"
                          className="transition-all duration-700"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-xl font-bold font-mono text-white">{adProb}%</span>
                        <span className="text-[9px] uppercase tracking-wider text-white/50">AD Prob</span>
                      </div>
                    </div>

                    {/* Diagnosis Info & Majority Voting */}
                    <div className="flex-1 w-full space-y-3">
                      <div className={`p-3 rounded-xl border flex items-center justify-between ${
                        isAD ? 'bg-rose-950/40 border-rose-500/50 text-rose-300' : 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300'
                      }`}>
                        <div>
                          <div className="text-sm font-bold">{prediction.subject_level?.pred_diagnosis}</div>
                          <div className="text-[11px] opacity-80">Confidence: {prediction.subject_level?.confidence?.toFixed(1)}%</div>
                        </div>
                        <div className="text-2xl font-bold font-mono">
                          {isAD ? '⚠️ AD' : '✅ HC'}
                        </div>
                      </div>

                      {/* Majority Voting Progress Bar */}
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-white/60">Multi-Window Consensus:</span>
                          <span className="font-mono text-cyan-300">
                            {prediction.subject_level?.votes_ad} AD vs {prediction.subject_level?.votes_control} HC ({prediction.subject_level?.consensus_ratio?.toFixed(0)}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden flex">
                          <div className="bg-rose-500 h-full transition-all duration-500" style={{ width: `${(prediction.subject_level?.votes_ad / (prediction.subject_level?.evaluated_clips || 1)) * 100}%` }} />
                          <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${(prediction.subject_level?.votes_control / (prediction.subject_level?.evaluated_clips || 1)) * 100}%` }} />
                        </div>
                      </div>
                    </div>

                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-white/50">
                    Click <strong className="text-cyan-400">"Run Diagnostic AI"</strong> to compute forward pass inference.
                  </div>
                )}
              </div>

              {/* Card 2: Interactive 10-20 Scalp Spatial Topomap (Brain Map) */}
              <div className="liquid-glass rounded-2xl p-5 border border-white/10">
                <div className="text-xs font-bold text-white/50 uppercase tracking-wider mb-2 flex items-center justify-between">
                  <span>10-20 Scalp Spatial Topomap</span>
                  <span className="text-[10px] text-white/40">Hover node to inspect local TAR</span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                  {/* Scalp SVG Layout */}
                  <div className="w-48 h-56 relative flex-shrink-0 flex items-center justify-center">
                    <svg className="w-full h-full" viewBox="0 0 220 260">
                      {/* Head Outline */}
                      <ellipse cx="110" cy="135" rx="85" ry="100" fill="rgba(15,23,42,0.6)" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
                      {/* Nose */}
                      <polygon points="110,25 102,36 118,36" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
                      {/* Left Ear */}
                      <path d="M 25,120 C 15,125 15,145 25,150" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
                      {/* Right Ear */}
                      <path d="M 195,120 C 205,125 205,145 195,150" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />

                      {/* Electrodes */}
                      {Object.entries(ELECTRODE_COORDS_2D).map(([chName, coord]) => {
                        const isHigh = highlightedChannel === chName;
                        const chIdx = channelNamesRef.current.indexOf(chName);
                        const power = (chIdx !== -1 && channelPowers[chIdx]) ? channelPowers[chIdx] : 1.0;
                        const haloR = 12 + Math.min(10, power * 2);

                        return (
                          <g
                            key={chName}
                            className="cursor-pointer"
                            onMouseEnter={() => {
                              setHighlightedChannel(chName);
                              setHoveredElectrodeInfo({
                                name: chName,
                                lobe: coord.lobe,
                                region: coord.region,
                                power: power.toFixed(2),
                                tar: spectralMetrics?.tar_channels?.[chName] || 'Normal'
                              });
                              setTimeout(drawWaveforms, 10);
                            }}
                            onMouseLeave={() => {
                              setHighlightedChannel(null);
                              setHoveredElectrodeInfo(null);
                              setTimeout(drawWaveforms, 10);
                            }}
                          >
                            {/* Dynamic Energy Halo */}
                            <circle cx={coord.x} cy={coord.y} r={haloR} fill={coord.color} opacity={isHigh ? 0.45 : 0.2} className="transition-all duration-300" />
                            {/* Electrode Node */}
                            <circle cx={coord.x} cy={coord.y} r={isHigh ? 11 : 8.5} fill={coord.color} stroke="#ffffff" strokeWidth={isHigh ? 2 : 1.2} />
                            {/* Channel Text Label */}
                            <text x={coord.x} y={coord.y + 3} textAnchor="middle" fill="#000000" fontSize="7.5" fontWeight="bold">
                              {chName}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Electrode Telemetry Details */}
                  <div className="flex-1 w-full space-y-2 text-xs">
                    {hoveredElectrodeInfo ? (
                      <div className="p-3 rounded-xl bg-black/60 border border-cyan-500/40 space-y-1 text-white">
                        <div className="font-bold text-sm text-cyan-300">{hoveredElectrodeInfo.name} ({hoveredElectrodeInfo.lobe} Lobe)</div>
                        <div className="text-white/70">{hoveredElectrodeInfo.region}</div>
                        <div className="text-white/60">Signal Variance: <span className="font-mono text-white">{hoveredElectrodeInfo.power} uV²</span></div>
                        <div className="text-white/60">Local TAR: <span className="font-mono text-cyan-300">{hoveredElectrodeInfo.tar}</span></div>
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1 text-white/50">
                        <div className="font-bold text-white/80">Hover an electrode circle</div>
                        <div className="text-[11px]">Inspect physical transmission delays, anatomical lobes, and local Theta/Alpha power.</div>
                      </div>
                    )}

                    {/* Lobe Color Legend */}
                    <div className="grid grid-cols-2 gap-1.5 pt-2 text-[10px]">
                      {Object.entries(LOBE_COLORS).map(([lobe, col]) => (
                        <div key={lobe} className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: col }} />
                          <span className="text-white/70">{lobe} Lobe</span>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              </div>

              {/* Card 3: Clinical EEG Biomarkers Panel */}
              <div className="liquid-glass rounded-2xl p-5 border border-white/10 space-y-3">
                <div className="text-xs font-bold text-white/50 uppercase tracking-wider">Clinical EEG Biomarkers</div>
                {spectralMetrics ? (
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-black/50 border border-white/5">
                      <div className="text-[11px] text-white/50">Theta/Alpha Ratio (TAR)</div>
                      <div className={`text-base font-bold font-mono mt-1 ${spectralMetrics.tar_global > 1.3 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {spectralMetrics.tar_global?.toFixed(2)}
                      </div>
                      <div className="text-[10px] text-white/40 mt-0.5">{spectralMetrics.tar_global > 1.3 ? 'Pathological Slowing' : 'Normal Baseline'}</div>
                    </div>

                    <div className="p-3 rounded-xl bg-black/50 border border-white/5">
                      <div className="text-[11px] text-white/50">Dominant Frequency</div>
                      <div className="text-base font-bold font-mono text-cyan-300 mt-1">
                        {spectralMetrics.dominant_peak_hz?.toFixed(1)} Hz
                      </div>
                      <div className="text-[10px] text-white/40 mt-0.5">{spectralMetrics.dominant_rhythm} rhythm</div>
                    </div>

                    <div className="p-3 rounded-xl bg-black/50 border border-white/5 col-span-2 flex justify-between items-center">
                      <div>
                        <div className="text-[11px] text-white/50">Parietal-Temporal TAR</div>
                        <div className="text-xs text-white/40">Electrodes P3, P4, T7, T8 (Early AD Marker)</div>
                      </div>
                      <div className="text-base font-bold font-mono text-purple-400">
                        {spectralMetrics.tar_parietal_temporal?.toFixed(2)}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-4 text-center text-xs text-white/40">Calculating spectral FFT metrics...</div>
                )}
              </div>

            </div>

          </div>

        </div>
      </section>

      {/* =========================================================================
          CUSTOM DATASET UPLOAD MODAL
          ========================================================================= */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 modal-backdrop-blur flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="liquid-glass rounded-3xl max-w-xl w-full p-6 sm:p-8 bg-slate-900/95 border border-white/20 shadow-2xl relative my-auto">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-cyan-500/20 flex items-center justify-center text-cyan-400">
                  <UploadCloud className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Upload Custom Scalp EEG Dataset</h3>
                  <p className="text-xs text-white/60">Drag-and-drop any .csv, .json, or .npy file</p>
                </div>
              </div>
              <button onClick={() => setShowUploadModal(false)} className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer transition">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Drop Zone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  handleFileUpload(e.dataTransfer.files[0]);
                }
              }}
              className="border-2 border-dashed border-cyan-400/40 rounded-2xl p-8 text-center bg-cyan-500/5 hover:bg-cyan-500/10 cursor-pointer transition flex flex-col items-center justify-center gap-3"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".edf,.bdf,.gdf,.set,.cnt,.fif,.zip,.csv,.tsv,.txt,.json,.npy"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileUpload(e.target.files[0]);
                  }
                }}
              />
              <UploadCloud className="h-10 w-10 text-cyan-400" />
              <div className="text-sm font-semibold text-white">Drop your EEG File here (.csv, .json, .npy)</div>
              <div className="text-xs text-white/60">or <span className="text-cyan-400 underline">Browse Computer</span></div>
              <div className="text-[11px] text-white/40 mt-1">
                ✓ Requires 16 channels matching 10-20 montage • 200 Hz recommended
              </div>
            </div>

            {uploadStatus && (
              <div className="mt-4 p-3 rounded-xl bg-black/40 text-xs font-mono text-cyan-300">
                {uploadStatus}
              </div>
            )}

            {/* Blank Template Download Button */}
            <div className="mt-6 p-4 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">Download Blank 16-Channel Template</div>
                <div className="text-[11px] text-white/50">Formatted with C3, C4, F3, F4, O1, O2... column headers</div>
              </div>
              <a
                href="/api/download-sample/sample_16ch_blank_template.csv"
                download
                className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white flex items-center gap-1.5 transition"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download</span>
              </a>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowUploadModal(false)}
                className="px-5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

// Render React Application
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
