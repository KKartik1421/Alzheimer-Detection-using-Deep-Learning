// ============================================================================
// Shared website shell: background video, top navigation, footer and small
// building blocks reused by every page (home, workflow, architecture, contact).
// Loaded before the page script, so everything declared here is visible there.
// Page scripts must NOT redeclare these names (e.g. useState, SiteShell).
// ============================================================================

const { useState, useEffect, useRef } = React;

// --- Pure React SVG Icons ---
const Icon = ({ className = "h-4 w-4", strokeWidth = 2, children }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);
const CircleUserRound = ({ className = "h-5 w-5" }) => (
  <Icon className={className} strokeWidth={1.5}><path d="M18 20a6 6 0 0 0-12 0" /><circle cx="12" cy="10" r="4" /><circle cx="12" cy="12" r="10" /></Icon>
);
const MenuIcon = ({ className = "h-5 w-5" }) => (
  <Icon className={className}><line x1="4" x2="20" y1="12" y2="12" /><line x1="4" x2="20" y1="6" y2="6" /><line x1="4" x2="20" y1="18" y2="18" /></Icon>
);
const CloseIcon = ({ className = "h-5 w-5" }) => (
  <Icon className={className}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>
);
const Activity = ({ className = "h-4 w-4" }) => (
  <Icon className={className}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></Icon>
);
const Layers = ({ className = "h-4 w-4" }) => (
  <Icon className={className}><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></Icon>
);
const Sparkles = ({ className = "h-4 w-4" }) => (
  <Icon className={className}><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3z" /></Icon>
);
const ExternalLink = ({ className = "h-4 w-4" }) => (
  <Icon className={className}><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></Icon>
);
const ArrowRight = ({ className = "h-4 w-4" }) => (
  <Icon className={className}><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></Icon>
);
const MessageIcon = ({ className = "h-4 w-4" }) => (
  <Icon className={className}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></Icon>
);
const BrainIcon = ({ className = "h-4 w-4" }) => (
  <Icon className={className}><path d="M9.5 2A2.5 2.5 0 0 0 7 4.5v.5a3 3 0 0 0-3 3v1a3 3 0 0 0 0 6v1a3 3 0 0 0 3 3h.5A2.5 2.5 0 0 0 10 21.5V2.5A.5.5 0 0 0 9.5 2Z" /><path d="M14.5 2A2.5 2.5 0 0 1 17 4.5v.5a3 3 0 0 1 3 3v1a3 3 0 0 1 0 6v1a3 3 0 0 1-3 3h-.5a2.5 2.5 0 0 1-2.5 2.5V2.5a.5.5 0 0 1 .5-.5Z" /></Icon>
);

// Open the Diagnostic Studio in a separate browser tab
const launchStudio = (e) => {
  if (e && e.preventDefault) e.preventDefault();
  const win = window.open('/diagnostic', '_blank');
  if (win) win.focus();
};

// Navigation entries. Pages open in the same tab; the studio opens in a new one.
const NAV_ITEMS = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'workflow', label: 'Workflow', href: '/workflow' },
  { id: 'architecture', label: 'Architecture', href: '/architecture' },
  { id: 'engine', label: 'AI Engine', href: '/engine' },
  { id: 'studio', label: 'Launch Studio', studio: true },
  { id: 'contact', label: 'Feedback & Contact', href: '/contact' },
];

const BACKGROUND_VIDEO = "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260715_082433_69699cf8-444b-4484-93cc-053e57896dfd.mp4";

function SiteBackground() {
  return (
    // The video comes from the internet; offline, the same colours show as a still glow
    <div className="fixed inset-0 w-full h-full -z-10 overflow-hidden pointer-events-none" style={{ background: "radial-gradient(ellipse 20% 24% at 54% 30%, rgba(190, 24, 48, 0.55) 0%, transparent 75%), radial-gradient(ellipse 42% 62% at 56% 52%, rgba(24, 40, 150, 0.6) 0%, transparent 78%), #04050c" }}>
      <video
        autoPlay
        loop
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
        style={{ filter: 'brightness(0.5) contrast(1.8) saturate(1.3)' }}
      >
        <source src={BACKGROUND_VIDEO} type="video/mp4" />
      </video>
      {/* Glossy black vignette: hides the video's pale backdrop, keeps the brain visible */}
      <div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(160deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0) 35%), radial-gradient(ellipse 50% 65% at 55% 45%, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.8) 70%, rgba(0,0,0,0.97) 100%)' }}
      />
    </div>
  );
}

function SiteLogo() {
  return (
    <a href="/" className="flex items-center gap-3">
      <svg className="w-8 h-8 md:w-9 md:h-9" viewBox="0 0 256 256" fill="white">
        <path d="M 128 128 C 198.692 128 256 185.308 256 256 L 151.883 256 C 149.812 220.307 120.213 192 84 192 C 47.787 192 18.188 220.307 16.117 256 L 0 256 C 0 185.308 57.308 128 128 128 Z M 104.117 0 C 106.188 35.694 135.787 64 172 64 C 208.213 64 237.812 35.694 239.883 0 L 256 0 C 256 70.692 198.692 128 128 128 C 57.308 128 0 70.692 0 0 Z" />
      </svg>
      <span className="text-white font-medium text-lg md:text-xl tracking-tight">alzheimer detection</span>
    </a>
  );
}

function NavLink({ item, active, mobile, onNavigate }) {
  if (item.studio) {
    return (
      <button
        onClick={(e) => { if (onNavigate) onNavigate(); launchStudio(e); }}
        className={mobile
          ? "text-2xl font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-2"
          : "text-cyan-400 text-sm font-semibold hover:text-cyan-300 transition-colors cursor-pointer flex items-center gap-1.5"}
        title="Opens the Diagnostic Studio in a new tab"
      >
        <Sparkles className={mobile ? "h-5 w-5" : "h-3.5 w-3.5"} />
        <span>{item.label}</span>
        <ExternalLink className={mobile ? "h-5 w-5" : "h-3 w-3 opacity-70"} />
      </button>
    );
  }
  const isActive = item.id === active;
  if (mobile) {
    return (
      <a href={item.href} className={`text-2xl font-medium ${isActive ? 'text-cyan-400' : 'text-white hover:text-cyan-400'}`}>
        {item.label}
      </a>
    );
  }
  return (
    <a
      href={item.href}
      className={`text-sm font-medium transition-colors whitespace-nowrap ${isActive ? 'text-white' : 'text-white/75 hover:text-white'}`}
      aria-current={isActive ? 'page' : undefined}
    >
      {item.label}
      <span className={`block h-[2px] mt-1 rounded-full bg-cyan-400 transition-all ${isActive ? 'w-full opacity-100' : 'w-0 opacity-0'}`} />
    </a>
  );
}

// --- Account menu on the profile icon: log in as doctor / patient / developer ---
const ROLE_LABELS = { doctor: 'Doctor', patient: 'Patient', researcher: 'User', developer: 'Developer' };

function useAccount() {
  const [account, setAccount] = useState({ loading: true, role: null, user: null });
  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.json())
      .then(d => setAccount({ loading: false, role: d.role, user: d.user }))
      .catch(() => setAccount({ loading: false, role: null, user: null }));
  }, []);
  return account;
}

const logOut = async () => {
  try {
    const res = await fetch('/api/auth/logout', { method: 'POST' });
    if (!res.ok) throw new Error();
  } catch (e) {
    window.alert('Could not log out: the server did not answer. Please try again.');
    return;
  }
  window.location.href = '/';
};

function AccountMenu({ account }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const loggedIn = !!account.role;
  const item = 'flex items-start gap-3 px-4 py-3 rounded-xl hover:bg-white/10 transition text-left w-full';
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className={`liquid-glass h-10 rounded-full flex items-center justify-center gap-2 cursor-pointer hover:bg-white/10 transition ${loggedIn ? 'pl-2 pr-4' : 'w-10'}`}
        title={loggedIn ? `Logged in as ${account.user.name}` : 'Log in'}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <CircleUserRound className={`h-5 w-5 ${loggedIn ? 'text-cyan-300' : 'text-white/80'}`} />
        {loggedIn && <span className="text-xs font-medium text-white/90 max-w-[140px] truncate">{account.user.name}</span>}
      </button>
      {open && (
        <div className="absolute right-0 mt-3 w-72 rounded-2xl border border-white/15 bg-black/90 backdrop-blur-xl p-2 shadow-2xl z-50" role="menu">
          {loggedIn ? (
            <>
              <div className="px-4 py-3 border-b border-white/10 mb-1">
                <div className="text-sm font-semibold text-white truncate">{account.user.name}</div>
                <div className="text-xs text-cyan-300 mt-0.5">{ROLE_LABELS[account.role]} account</div>
              </div>
              <a href="/dashboard" className={item}>
                <Layers className="h-4 w-4 text-cyan-300 mt-0.5" />
                <div><div className="text-sm text-white">Open my dashboard</div></div>
              </a>
              {account.role !== 'patient' && (
                <a href="/account" className={item}>
                  <CircleUserRound className="h-4 w-4 text-cyan-300 mt-0.5" />
                  <div>
                    <div className="text-sm text-white">Password & account</div>
                    <div className="text-xs text-white/70">Change password, get a recovery code</div>
                  </div>
                </a>
              )}
              <button onClick={logOut} className={item}>
                <CloseIcon className="h-4 w-4 text-rose-300 mt-0.5" />
                <div><div className="text-sm text-white">Log out</div></div>
              </button>
            </>
          ) : (
            <>
              <a href="/login?role=doctor" className={item}>
                <Activity className="h-4 w-4 text-cyan-300 mt-0.5" />
                <div>
                  <div className="text-sm text-white">Doctor login</div>
                  <div className="text-xs text-white/70">Analyze patient EEGs, write reports</div>
                </div>
              </a>
              <a href="/login?role=patient" className={item}>
                <CircleUserRound className="h-4 w-4 text-emerald-300 mt-0.5" />
                <div>
                  <div className="text-sm text-white">Patient login</div>
                  <div className="text-xs text-white/70">See your report and message your doctor</div>
                </div>
              </a>
              <div className="border-t border-white/10 my-1" />
              <a href="/login?role=developer" className={item}>
                <Layers className="h-4 w-4 text-purple-300 mt-0.5" />
                <div>
                  <div className="text-sm text-white/80">Developer login</div>
                  <div className="text-xs text-white/65">Doctor suggestions and shared data</div>
                </div>
              </a>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function SiteHeader({ active }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const account = useAccount();
  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-5 py-4 sm:px-8 sm:py-5 md:px-12 lg:px-20 backdrop-blur-md bg-black/30 border-b border-white/5">
        <SiteLogo />

        <nav className="hidden xl:flex liquid-glass rounded-full px-8 py-3 items-center gap-7">
          {NAV_ITEMS.map((item) => <NavLink key={item.id} item={item} active={active} />)}
        </nav>

        <div className="hidden xl:block">
          <AccountMenu account={account} />
        </div>

        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex xl:hidden liquid-glass h-10 w-10 rounded-full z-50 items-center justify-center relative cursor-pointer"
          aria-label="Toggle Navigation Menu"
          aria-expanded={menuOpen}
        >
          <div className={`absolute transition-all duration-300 ${menuOpen ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'}`}>
            <MenuIcon className="h-5 w-5 text-white/90" />
          </div>
          <div className={`absolute transition-all duration-300 ${menuOpen ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'}`}>
            <CloseIcon className="h-5 w-5 text-white/90" />
          </div>
        </button>
      </header>

      {/* Mobile menu overlay */}
      <div
        className={`fixed inset-0 z-40 xl:hidden bg-black/90 backdrop-blur-xl transition-opacity duration-500 flex flex-col items-center justify-center ${
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none invisible'
        }`}
      >
        <div className={`flex flex-col items-center gap-8 transform transition-transform duration-500 ${menuOpen ? 'translate-y-0' : '-translate-y-8'}`}>
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.id} item={item} active={active} mobile onNavigate={() => setMenuOpen(false)} />
          ))}
          <div className="border-t border-white/15 w-40" />
          {account.role ? (
            <>
              <a href="/dashboard" className="text-xl font-medium text-white hover:text-cyan-400">My dashboard</a>
              {account.role !== 'patient' && <a href="/account" className="text-base text-white/80 hover:text-white">Password & account</a>}
              <button onClick={logOut} className="text-base text-white/75 hover:text-white">Log out</button>
            </>
          ) : (
            <>
              <a href="/login?role=doctor" className="text-xl font-medium text-white hover:text-cyan-400">Doctor login</a>
              <a href="/login?role=patient" className="text-xl font-medium text-white hover:text-cyan-400">Patient login</a>
              <a href="/login?role=developer" className="text-base text-white/75 hover:text-white">Developer login</a>
            </>
          )}
        </div>
      </div>
    </>
  );
}

function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-white/10 bg-black/60 backdrop-blur-md mt-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 md:px-12 lg:px-20 py-10 flex flex-col md:flex-row gap-8 md:items-center md:justify-between">
        <div>
          <SiteLogo />
          <p className="mt-3 text-xs text-white/70 max-w-md leading-relaxed">
            EEG-based Alzheimer's disease screening with the LEADv2 deep learning model.
            A research and education project, not a medical device: results must not be used for diagnosis.
          </p>
          <p className="mt-2 text-xs text-white/70 max-w-md leading-relaxed">
            Developed by Kumar Kartik. Model and training code from{' '}
            <a href="https://github.com/DL4mHealth/LEAD" target="_blank" rel="noreferrer" className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2">DL4mHealth/LEAD</a>.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
          {NAV_ITEMS.map((item) => item.studio ? (
            <button key={item.id} onClick={launchStudio} className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5">
              {item.label} <ExternalLink className="h-3 w-3" />
            </button>
          ) : (
            <a key={item.id} href={item.href} className="text-white/75 hover:text-white">{item.label}</a>
          ))}
        </div>
      </div>
    </footer>
  );
}

// Page frame: background, navigation, page content, footer
function SiteShell({ active, children }) {
  return (
    <div className="relative min-h-screen text-white font-sans antialiased overflow-x-hidden selection:bg-cyan-500/30">
      <SiteBackground />
      <SiteHeader active={active} />
      <main className="site-content relative z-10">{children}</main>
      <SiteFooter />
    </div>
  );
}

// --- Reusable content blocks ---

// Big page title block at the top of inner pages
function PageHero({ badge, badgeIcon, title, subtitle, accent = 'cyan' }) {
  const accentClasses = {
    cyan: 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300',
    purple: 'bg-purple-500/10 border-purple-500/30 text-purple-300',
    emerald: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300',
  }[accent];
  return (
    <section className="px-5 sm:px-8 md:px-12 lg:px-20 pt-36 sm:pt-40 pb-10">
      <div className="max-w-7xl mx-auto">
        <div className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-full border text-xs mb-4 ${accentClasses}`}>
          {badgeIcon}
          <span>{badge}</span>
        </div>
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-normal leading-[1.05] tracking-[-0.04em] text-white max-w-4xl">{title}</h1>
        {subtitle && <p className="mt-5 text-sm sm:text-base md:text-lg font-light text-white/80 max-w-3xl leading-relaxed">{subtitle}</p>}
      </div>
    </section>
  );
}

// A titled content section with consistent page padding
function Section({ id, eyebrow, title, intro, children, className = '' }) {
  return (
    <section id={id} className={`px-5 sm:px-8 md:px-12 lg:px-20 py-14 sm:py-16 ${className}`}>
      <div className="max-w-7xl mx-auto">
        {eyebrow && <div className="text-xs font-semibold uppercase tracking-widest text-cyan-400/80 mb-3">{eyebrow}</div>}
        {title && <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-white max-w-4xl">{title}</h2>}
        {intro && <p className="mt-3 text-sm sm:text-base text-white/75 max-w-3xl leading-relaxed">{intro}</p>}
        <div className={title || intro ? 'mt-8' : ''}>{children}</div>
      </div>
    </section>
  );
}

function GlassCard({ children, className = '' }) {
  return (
    <div className={`liquid-glass rounded-2xl p-6 border border-white/10 bg-black/40 ${className}`}>{children}</div>
  );
}

// Call-to-action banner that opens the Diagnostic Studio
function StudioBanner() {
  return (
    <Section>
      <div className="liquid-glass rounded-3xl p-8 sm:p-10 border border-cyan-400/30 text-center flex flex-col items-center shadow-[0_0_50px_rgba(0,240,255,0.15)] bg-black/40">
        <h3 className="text-2xl sm:text-3xl md:text-4xl font-semibold text-white max-w-2xl">Try it on real EEG recordings</h3>
        <p className="mt-3 text-sm md:text-base text-white/80 max-w-xl">
          The Diagnostic Studio shows 16-channel waveforms, a 10-20 scalp map, spectral biomarkers and the model's prediction. You can also upload your own recordings.
        </p>
        <button
          onClick={launchStudio}
          className="liquid-glass rounded-full px-8 py-4 mt-8 text-sm sm:text-base font-semibold text-white hover:bg-cyan-500/25 flex items-center gap-3 cursor-pointer shadow-[0_0_35px_rgba(0,240,255,0.35)] border border-cyan-400/60 hover:scale-105 transition"
        >
          <Sparkles className="h-5 w-5 text-cyan-300" />
          <span>Launch Diagnostic Studio</span>
          <ExternalLink className="h-4 w-4 text-cyan-300" />
        </button>
      </div>
    </Section>
  );
}

// Each page script calls this with its content component
function renderSitePage(PageComponent) {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <SiteShell active={window.SITE_PAGE}>
      <PageComponent />
    </SiteShell>
  );
}
