const { useState, useEffect } = React;

// --- Pure React SVG Icons ---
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

const ExternalLink = ({ className = "h-4 w-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    <polyline points="15 3 21 3 21 9" />
    <line x1="10" y1="14" x2="21" y2="3" />
  </svg>
);

function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);

  const scrollToSection = (id) => {
    setMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Launch diagnostic studio in another page/tab
  const launchDiagnosticStudio = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const win = window.open('/diagnostic', '_blank');
    if (win) {
      win.focus();
    }
  };

  return (
    <div className="relative min-h-screen text-white font-sans antialiased overflow-x-hidden selection:bg-cyan-500/30">
      
      {/* --- FULL-VIEWPORT AUTOPLAYING BACKGROUND VIDEO --- */}
      <div className="fixed inset-0 w-full h-full -z-10 overflow-hidden pointer-events-none">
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
      </div>

      {/* --- PERSISTENT TOP NAVIGATION --- */}
      <header className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-5 pt-6 sm:px-8 sm:pt-8 md:px-16 lg:px-20 backdrop-blur-md bg-black/20">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => scrollToSection('hero-section')}>
          <svg className="w-8 h-8 md:w-9 md:h-9" viewBox="0 0 256 256" fill="white">
            <path d="M 128 128 C 198.692 128 256 185.308 256 256 L 151.883 256 C 149.812 220.307 120.213 192 84 192 C 47.787 192 18.188 220.307 16.117 256 L 0 256 C 0 185.308 57.308 128 128 128 Z M 104.117 0 C 106.188 35.694 135.787 64 172 64 C 208.213 64 237.812 35.694 239.883 0 L 256 0 C 256 70.692 198.692 128 128 128 C 57.308 128 0 70.692 0 0 Z" />
          </svg>
          <span className="text-white font-medium text-lg md:text-xl tracking-tight">alzheimer dectection</span>
        </div>

        <nav className="hidden md:flex liquid-glass rounded-full px-8 py-3 items-center gap-8">
          <button onClick={() => scrollToSection('hero-section')} className="text-white text-sm font-medium hover:opacity-100 transition-opacity cursor-pointer">Home</button>
          <button onClick={() => scrollToSection('workflow-section')} className="text-white/70 text-sm font-medium hover:text-white transition-opacity cursor-pointer">Workflow</button>
          <button onClick={() => scrollToSection('architecture-section')} className="text-white/70 text-sm font-medium hover:text-white transition-opacity cursor-pointer">Architecture</button>
          <button
            onClick={launchDiagnosticStudio}
            className="text-cyan-400 text-sm font-semibold hover:text-cyan-300 transition-colors cursor-pointer flex items-center gap-1.5"
            title="Launch Diagnostic Studio in new tab"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Launch Studio</span>
            <ExternalLink className="h-3 w-3 opacity-70" />
          </button>
        </nav>

        <div className="hidden md:flex liquid-glass h-10 w-10 rounded-full items-center justify-center cursor-pointer hover:bg-white/10 transition duration-300" title="Account / Profile">
          <CircleUserRound className="h-5 w-5 text-white/80" strokeWidth={1.5} />
        </div>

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
          <button
            onClick={() => { setMenuOpen(false); launchDiagnosticStudio(); }}
            className="text-2xl font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-2"
          >
            <span>Launch Studio</span>
            <ExternalLink className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* =========================================================================
          SECTION 1: THE HERO LANDING PAGE (100vh)
          ========================================================================= */}
      <section id="hero-section" className="relative z-10 min-h-screen flex flex-col justify-between px-5 sm:px-8 md:px-16 lg:px-20 pt-28 pb-10">
        
        <div className="mt-8 sm:mt-12 md:mt-16 max-w-3xl">
          {/* Badge */}
          <div className="liquid-glass rounded-full inline-flex items-center gap-2.5 sm:gap-3 px-3.5 py-1.5 sm:px-4 sm:py-2 mb-5 sm:mb-6">
            <div className="flex -space-x-2">
              <img src="https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=100" alt="Avatar" className="h-5 w-5 sm:h-6 sm:w-6 rounded-full border-2 border-white/20 object-cover" />
              <img src="https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg?auto=compress&cs=tinysrgb&w=100" alt="Avatar" className="h-5 w-5 sm:h-6 sm:w-6 rounded-full border-2 border-white/20 object-cover" />
              <img src="https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=100" alt="Avatar" className="h-5 w-5 sm:h-6 sm:w-6 rounded-full border-2 border-white/20 object-cover" />
              <img src="https://images.pexels.com/photos/697509/pexels-photo-697509.jpeg?auto=compress&cs=tinysrgb&w=100" alt="Avatar" className="h-5 w-5 sm:h-6 sm:w-6 rounded-full border-2 border-white/20 object-cover" />
            </div>
            <span className="text-xs sm:text-sm font-light text-white/80">Scalp EEG Foundation Model • Bedside Brain Dynamics</span>
          </div>

          {/* Heading */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-normal leading-[1.05] text-white tracking-[-0.05em]">
            Early Detection of<br />Alzheimer's Disease
          </h1>

          {/* Subtitle */}
          <p className="mt-4 sm:mt-5 text-sm sm:text-base md:text-lg font-light text-white/70 max-w-2xl">
            3D Spatio-Temporal Deep Learning analyzing clinical scalp brainwaves in real-time before irreversible memory loss occurs.
          </p>

          {/* Hero CTA Button -> Launches Diagnostic Studio in Another Page */}
          <button
            onClick={launchDiagnosticStudio}
            className="liquid-glass rounded-full px-6 py-3.5 sm:px-8 sm:py-4 mt-6 sm:mt-8 text-sm font-semibold text-white transition duration-300 hover:bg-cyan-500/20 flex items-center gap-2.5 cursor-pointer shadow-[0_0_25px_rgba(0,240,255,0.3)] border border-cyan-400/40"
          >
            <Sparkles className="h-4 w-4 text-cyan-300 animate-pulse" />
            <span>Launch AI Diagnostics ➔</span>
            <ExternalLink className="h-3.5 w-3.5 opacity-70" />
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

            {/* 3rd button: launches our main diagnostic page */}
            <button
              onClick={launchDiagnosticStudio}
              className="liquid-glass rounded-full px-6 py-3 sm:px-7 sm:py-3.5 text-xs sm:text-sm font-semibold text-white transition duration-300 hover:bg-cyan-500/20 flex items-center gap-2.5 cursor-pointer shadow-[0_0_25px_rgba(0,240,255,0.35)] border border-cyan-400/50 group hover:scale-[1.03]"
            >
              <Sparkles className="h-4 w-4 text-cyan-300 animate-pulse" />
              <span className="text-cyan-100">Launch Diagnostic Studio</span>
              <ExternalLink className="h-3.5 w-3.5 text-cyan-300" />
            </button>
          </div>
        </div>

        {/* --- BOTTOM STATS --- */}
        <div className="flex items-end gap-6 sm:gap-10 md:gap-16 pb-4">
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
              Clinical Biomarkers & 3D Spatial Geometry
            </h2>
            <p className="mt-3 text-sm sm:text-base text-white/70 max-w-2xl">
              Why 3D spherical positions outperform 2D CNNs and how the neurophysiological Theta/Alpha Ratio validates deep learning outputs.
            </p>
          </div>

          {/* Architecture Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Card 1: Quantitative TAR Biomarker */}
            <div className="liquid-glass rounded-2xl p-7 border border-white/10 space-y-4">
              <div className="h-10 w-10 rounded-xl bg-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold text-sm">
                TAR
              </div>
              <h3 className="text-lg font-bold text-white">Theta/Alpha Ratio (TAR) Biomarker</h3>
              <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
                Healthy resting adults exhibit dominant 8–12 Hz posterior Alpha rhythms. In Alzheimer's, cortical atrophy shifts power into slow 4–8 Hz Theta waves.
              </p>
              <div className="p-3.5 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-cyan-300">
                TAR = Power(4–8 Hz) / Power(8–12 Hz)<br />
                • Normal Baseline: TAR &lt; 1.0<br />
                • Pathological Slowing: TAR &gt; 1.3
              </div>
            </div>

            {/* Card 2: 3D vs 2D Projection */}
            <div className="liquid-glass rounded-2xl p-7 border border-white/10 space-y-4">
              <div className="h-10 w-10 rounded-xl bg-purple-500/20 flex items-center justify-center text-purple-400 font-bold text-sm">
                3D
              </div>
              <h3 className="text-lg font-bold text-white">3D Spherical vs 2D Flattening</h3>
              <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
                Traditional 2D CNNs flatten the scalp into a grid, distorting physical distances between electrodes (e.g. Fp1 to O1).
              </p>
              <div className="p-3.5 rounded-xl bg-black/60 border border-white/10 text-xs text-white/80 space-y-1.5">
                <div>✓ Preserves true skull curvature (x, y, z)</div>
                <div>✓ Eliminates edge distortion artifacts</div>
                <div>✓ Enables cross-subject transfer learning</div>
              </div>
            </div>

            {/* Card 3: Viva Questions Guide */}
            <div className="liquid-glass rounded-2xl p-7 border border-white/10 space-y-4">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold text-sm">
                VIVA
              </div>
              <h3 className="text-lg font-bold text-white">Professor Defense Script</h3>
              <ul className="text-xs sm:text-sm text-white/70 space-y-2.5">
                <li><strong className="text-white">1. Clinical Validation:</strong> Click Subject 1 (AD). Show TAR &gt; 1.8 and dominant frequency dropping to 5.5 Hz.</li>
                <li><strong className="text-white">2. Healthy Separation:</strong> Click Subject 2 (HC). Show 10.0 Hz occipital alpha rhythm.</li>
                <li><strong className="text-white">3. Robustness:</strong> Multi-window majority voting guarantees reliability over noisy single clips.</li>
              </ul>
            </div>

          </div>

          {/* Grand CTA Banner launching the Dedicated Diagnostic Studio */}
          <div className="mt-14 liquid-glass rounded-3xl p-8 sm:p-10 border border-cyan-400/30 text-center flex flex-col items-center justify-center relative overflow-hidden shadow-[0_0_50px_rgba(0,240,255,0.2)]">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-xs font-semibold text-cyan-300 mb-4">
              <Sparkles className="h-3.5 w-3.5 animate-spin" />
              <span>Full Workstation Ready</span>
            </div>
            <h3 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white max-w-2xl">
              Launch the Interactive Clinical EEG Diagnostic Workstation
            </h3>
            <p className="mt-3 text-xs sm:text-sm md:text-base text-white/70 max-w-xl">
              Inspect real-time 16-channel scalp waveforms, sweeping radar cursor, interactive 10-20 topomap brain map, biomarker FFT telemetry, and upload your custom datasets.
            </p>
            <button
              onClick={launchDiagnosticStudio}
              className="liquid-glass rounded-full px-8 py-4 sm:px-10 sm:py-4.5 mt-8 text-sm sm:text-base font-bold text-white transition duration-300 hover:bg-cyan-500/25 flex items-center gap-3 cursor-pointer shadow-[0_0_35px_rgba(0,240,255,0.4)] border border-cyan-400/60 hover:scale-105"
            >
              <Sparkles className="h-5 w-5 text-cyan-300 animate-pulse" />
              <span>Launch Diagnostic Studio ➔</span>
              <ExternalLink className="h-4 w-4 text-cyan-300" />
            </button>
          </div>

        </div>
      </section>

    </div>
  );
}

// Render React Landing Page
ReactDOM.createRoot(document.getElementById('root')).render(<LandingPage />);
