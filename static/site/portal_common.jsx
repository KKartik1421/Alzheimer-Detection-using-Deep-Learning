// ============================================================================
// Shared building blocks for the login page and the three dashboards
// (doctor, patient, developer). Loaded after shell.jsx.
// ============================================================================

// True once this page has shown data: a later logout must not wipe what was typed
let hadSession = false;
const announceSession = (ended) => window.dispatchEvent(new CustomEvent('session-ended', { detail: ended }));

// JSON API helper: returns parsed JSON, throws Error(message) on failure
async function api(url, { method = 'GET', body, form } = {}) {
  const opts = { method, headers: {} };
  if (form) {
    opts.body = form;
  } else if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(url, opts);
  } catch (e) {
    throw new Error('Could not reach the server. Is app.py running?');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    if (res.status === 401 && !url.startsWith('/api/auth/')) {
      if (hadSession) {
        announceSession(true);
        throw new Error('You have been logged out. Log in again, then retry; nothing you typed here is lost.');
      }
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
    }
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  if (!url.startsWith('/api/auth/')) {
    if (hadSession) announceSession(false);
    hadSession = true;
  }
  return data;
}

const formatDate = (iso, withTime = true) => {
  if (!iso) return '';
  const d = new Date(iso);
  return withTime
    ? d.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

const pct = (p) => (p === null || p === undefined ? '–' : `${(p * 100).toFixed(1)}%`);

const inputClass = 'w-full rounded-xl bg-black/60 border border-white/15 px-4 py-2.5 text-sm text-white placeholder-white/55 focus:outline-none focus:border-cyan-400/60';

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="text-xs text-white/75">{label}{hint && <span className="text-white/65"> {hint}</span>}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

function TextInput(props) {
  return <input {...props} className={`${inputClass} ${props.className || ''}`} />;
}

function TextArea(props) {
  return <textarea {...props} className={`${inputClass} min-h-[90px] resize-y ${props.className || ''}`} />;
}

function Button({ children, variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-50 hover:bg-cyan-500/25',
    ghost: 'border-white/15 text-white/80 hover:text-white hover:border-white/30',
    danger: 'border-rose-400/40 text-rose-200 hover:bg-rose-500/15',
    success: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-50 hover:bg-emerald-500/25',
  }[variant];
  return (
    <button
      {...props}
      className={`rounded-full px-5 py-2.5 text-sm font-medium border transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${styles} ${className}`}
    >{children}</button>
  );
}

function Alert({ kind = 'error', children }) {
  if (!children) return null;
  const styles = {
    error: 'border-rose-400/40 bg-rose-500/10 text-rose-100',
    success: 'border-emerald-400/40 bg-emerald-500/10 text-emerald-100',
    info: 'border-cyan-400/30 bg-cyan-500/10 text-cyan-50',
    warning: 'border-amber-400/40 bg-amber-500/10 text-amber-100',
  }[kind];
  return <div role={kind === 'error' ? 'alert' : undefined} className={`rounded-xl border px-4 py-3 text-sm ${styles}`}>{children}</div>;
}

// Shown above a dashboard when a refresh failed: the data already on screen stays
function RetryNotice({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="mb-5"><Alert>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span>{error}</span>
        <button onClick={onRetry} className="underline hover:text-white">Try again</button>
      </div>
    </Alert></div>
  );
}

function Badge({ children, color = 'cyan' }) {
  const styles = {
    cyan: 'text-cyan-200 border-cyan-400/40 bg-cyan-500/10',
    emerald: 'text-emerald-200 border-emerald-400/40 bg-emerald-500/10',
    rose: 'text-rose-200 border-rose-400/40 bg-rose-500/10',
    amber: 'text-amber-200 border-amber-400/40 bg-amber-500/10',
    purple: 'text-purple-200 border-purple-400/40 bg-purple-500/10',
    gray: 'text-white/75 border-white/15 bg-white/5',
  }[color];
  return <span className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border ${styles}`}>{children}</span>;
}

function Tabs({ tabs, active, onChange }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {tabs.map(t => (
        <button
          key={t.id}
          aria-pressed={active === t.id}
          onClick={() => onChange(t.id)}
          className={`rounded-full px-4 py-2 text-sm border transition flex items-center gap-2 ${
            active === t.id ? 'bg-white/10 border-white/30 text-white' : 'border-white/10 text-white/70 hover:text-white'
          }`}
        >
          {t.label}
          {t.count ? <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-cyan-400 text-black text-[11px] font-bold flex items-center justify-center">{t.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

// `sticky`: only its own buttons close it (for things that are shown once)
function Modal({ title, onClose, children, wide, sticky }) {
  const boxRef = useRef(null);
  const live = useRef({});
  live.current = { onClose, sticky };
  useEffect(() => {
    const before = document.activeElement;
    if (!boxRef.current.contains(document.activeElement)) boxRef.current.focus();
    const onKey = (e) => {
      if (e.key === 'Escape' && !live.current.sticky) { live.current.onClose(); return; }
      if (e.key !== 'Tab' || !boxRef.current) return;
      const items = [...boxRef.current.querySelectorAll('a[href], button:not([disabled]), input, select, textarea')];
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === boxRef.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); if (before && before.focus) before.focus(); };
  }, []);
  // Rendered into <body> so parent cards (overflow/backdrop-filter) can't clip it
  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-center justify-center p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !sticky) onClose(); }}>
      <div ref={boxRef} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined} tabIndex={-1} className={`site-content focus:outline-none w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} max-h-[90vh] overflow-y-auto rounded-2xl border border-white/15 bg-zinc-950 p-6 shadow-2xl`}>
        <div className="flex items-start justify-between gap-4 mb-5">
          <h3 className="text-lg font-semibold text-white">{title}</h3>
          <button onClick={onClose} className="text-white/70 hover:text-white" aria-label="Close"><CloseIcon className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

// Probability of Alzheimer's as a labelled bar
function RiskBar({ probAd }) {
  const p = probAd || 0;
  const verdict = verdictOf(p);
  const color = { ad: '#f43f5e', hc: '#10b981', uncertain: '#f59e0b' }[verdict];
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5">
        <span className="text-white/75">AI-estimated probability of Alzheimer's</span>
        <span className="font-mono font-semibold" style={{ color: VERDICT_TEXT_COLOR[verdict] }}>{verdict === 'uncertain' ? 'Uncertain · ' : ''}{pct(p)}</span>
      </div>
      <div className="h-2.5 rounded-full bg-white/10 overflow-hidden relative">
        <div className="h-full rounded-full" style={{ width: `${p * 100}%`, background: color }} />
        <div className="absolute top-0 bottom-0 w-px bg-white/40" style={{ left: '50%' }} />
      </div>
      {verdict === 'uncertain' && (
        <p className="mt-2 text-xs text-amber-200 leading-relaxed">Too close to 50% to call: the AI cannot tell whether this looks more like Alzheimer's or healthy. It is not a result in either direction.</p>
      )}
    </div>
  );
}

function Stat({ label, value, accent = 'text-white' }) {
  return (
    <div className="rounded-xl bg-black/50 border border-white/10 px-3 py-2.5">
      <div className="text-[11px] text-white/70">{label}</div>
      <div className={`text-base font-mono ${accent}`}>{value}</div>
    </div>
  );
}

// Doctor <-> patient conversation. `me` is 'doctor' or 'patient'.
function MessageThread({ messages, me, otherName, onSend, placeholder }) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState('');
  const endRef = useRef(null);
  const busyRef = useRef(false); // Ctrl+Enter twice must not send twice
  useEffect(() => { if (endRef.current) endRef.current.scrollIntoView({ block: 'nearest' }); }, [messages.length]);

  const send = async (e) => {
    e.preventDefault();
    if (!draft.trim() || busyRef.current) return;
    busyRef.current = true;
    setSending(true); setErr('');
    try {
      await onSend(draft.trim());
      setDraft('');
    } catch (ex) { setErr(ex.message); }
    busyRef.current = false;
    setSending(false);
  };

  return (
    <div className="flex flex-col">
      <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
        {messages.length === 0 && <div className="text-sm text-white/65 py-6 text-center">No messages yet.</div>}
        {messages.map(m => {
          const mine = m.sender === me;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${mine ? 'bg-cyan-500/20 border border-cyan-400/30 text-cyan-50' : 'bg-white/5 border border-white/10 text-white/85'}`}>
                <div className="whitespace-pre-wrap break-words">{m.body}</div>
                <div className="text-[10px] mt-1 text-white/65">{mine ? 'You' : otherName} · {formatDate(m.created_at)}</div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      {onSend && (
        <form onSubmit={send} className="mt-4 flex gap-2 items-end">
          <TextArea value={draft} onChange={e => setDraft(e.target.value)} placeholder={placeholder} aria-label="Message" className="!min-h-[48px]" rows={2}
            onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(e); }} />
          <Button type="submit" disabled={sending || !draft.trim()}><MessageIcon className="h-4 w-4" />Send</Button>
        </form>
      )}
      <Alert>{err}</Alert>
    </div>
  );
}

// The three details a patient needs to log in. Shown once to the doctor.
function PatientCredentials({ registrationNo, patientCode, accessCode, patientName }) {
  const [copied, setCopied] = useState(false);
  const text = `Patient login for ${patientName}\nWebsite: ${window.location.origin}/login?role=patient\nDoctor registration no.: ${registrationNo}\nPatient ID: ${patientCode}\nAccess code: ${accessCode}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch (e) { /* clipboard blocked */ }
  };
  const print = () => {
    const w = window.open('', '_blank', 'width=480,height=420');
    if (!w) return;
    w.document.write(`<pre style="font:16px/1.6 monospace;padding:24px">${text.replace(/</g, '&lt;')}</pre>`);
    w.document.close();
    w.print();
  };
  return (
    <div className="space-y-4">
      <Alert kind="warning">Give these details to the patient now. For security the access code is shown only once. If it's lost, you can generate a new one.</Alert>
      <div className="rounded-xl border border-white/15 bg-black/60 p-4 space-y-2 font-mono text-sm">
        <div className="flex justify-between gap-4"><span className="text-white/70">Doctor reg. no.</span><span className="text-white">{registrationNo}</span></div>
        <div className="flex justify-between gap-4"><span className="text-white/70">Patient ID</span><span className="text-white">{patientCode}</span></div>
        <div className="flex justify-between gap-4"><span className="text-white/70">Access code</span><span className="text-cyan-300 text-lg tracking-[0.25em]">{accessCode}</span></div>
      </div>
      <div className="flex gap-2">
        <Button variant="ghost" onClick={copy}>{copied ? 'Copied ✓' : 'Copy details'}</Button>
        <Button variant="ghost" onClick={print}>Print</Button>
      </div>
    </div>
  );
}

// AI results of one patient, oldest to newest. Reports are evenly spaced because
// the date is when a file was uploaded, not when the EEG was recorded.
function ResultsChart({ evaluations }) {
  const boxRef = useRef(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState(null);
  const rows = evaluations.filter(e => e.prob_ad !== null && e.prob_ad !== undefined).sort((a, b) => a.id - b.id);
  const enough = rows.length > 1;
  const mixedEngines = new Set(rows.map(r => r.engine || '')).size > 1;

  useEffect(() => {
    if (!enough) return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, [enough]);
  if (!enough) return null;

  const COLOR = { ad: '#f43f5e', hc: '#10b981', uncertain: '#f59e0b' };
  const NAME = { ad: "Alzheimer's pattern", hc: 'Healthy pattern', uncertain: 'Uncertain' };
  const H = 200, top = 12, bottom = 28, left = 40, right = 16, pad = 28;
  const step = (width - left - right - 2 * pad) / (rows.length - 1);
  const x = (i) => left + pad + i * step;
  const y = (p) => top + (1 - p) * (H - top - bottom);
  const last = rows.length - 1;
  const every = Math.max(1, Math.ceil(84 / Math.max(step, 1)));
  const hovered = active === null ? null : rows[active];

  return (
    <GlassCard className="!bg-black/85 !p-5">
      <h3 className="text-sm font-semibold text-white">AI results over time</h3>
      <p className="mt-1 text-xs text-white/75">Alzheimer's probability in each report, oldest to newest by upload date.</p>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/80">
        {[['ad', 'above 55%'], ['uncertain', '45–55%, shaded'], ['hc', 'below 45%']].map(([k, range]) => (
          <span key={k} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: COLOR[k] }} />{NAME[k]} ({range})</span>
        ))}
      </div>
      <div ref={boxRef} className="relative mt-3" style={{ height: H }} onPointerLeave={() => setActive(null)}>
        {width > 0 && (
          <svg width={width} height={H} className="block" role="group" aria-label={`AI results of ${rows.length} reports`}>
            <rect x={left} y={y(UNCERTAIN_TO)} width={width - left - right} height={y(UNCERTAIN_FROM) - y(UNCERTAIN_TO)} fill="#f59e0b" opacity="0.16" />
            {[0, 0.5, 1].map(t => (
              <g key={t}>
                <line x1={left} x2={width - right} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.16)" />
                <text x={left - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="rgba(255,255,255,0.7)">{t * 100}%</text>
              </g>
            ))}
            {active !== null && <line x1={x(active)} x2={x(active)} y1={top} y2={H - bottom} stroke="rgba(255,255,255,0.4)" />}
            <polyline points={rows.map((r, i) => `${x(i)},${y(r.prob_ad)}`).join(' ')} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            {rows.map((r, i) => (
              <g key={r.id}>
                <circle cx={x(i)} cy={y(r.prob_ad)} r={active === i ? 7 : 5} fill={COLOR[verdictOf(r.prob_ad)]} stroke="#0a0b10" strokeWidth="2" />
                {(last - i) % every === 0 && <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="rgba(255,255,255,0.7)">{new Date(r.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</text>}
              </g>
            ))}
            <text x={x(last)} y={y(rows[last].prob_ad) + (rows[last].prob_ad > 0.85 ? 22 : -12)} textAnchor="middle" fontSize="12" fontWeight="600" fill="#fff">{Math.round(rows[last].prob_ad * 100)}%</text>
            {rows.map((r, i) => (
              <rect key={r.id} x={x(i) - Math.max(step, 24) / 2} y={0} width={Math.max(step, 24)} height={H} fill="transparent" tabIndex={0} role="img" style={{ outline: 'none' }}
                aria-label={`${formatDate(r.created_at)}: ${pct(r.prob_ad)}, ${NAME[verdictOf(r.prob_ad)]}`}
                onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} />
            ))}
          </svg>
        )}
        {hovered && (
          <div className="absolute z-10 pointer-events-none rounded-lg border border-white/20 bg-[#12141c] px-3 py-2 text-xs whitespace-nowrap"
            style={{ left: Math.min(Math.max(x(active), 90), width - 90), top: hovered.prob_ad > 0.5 ? y(hovered.prob_ad) + 14 : y(hovered.prob_ad) - 74, transform: 'translateX(-50%)' }}>
            <div className="text-sm font-semibold text-white">{pct(hovered.prob_ad)}</div>
            <div className="text-white/80">{NAME[verdictOf(hovered.prob_ad)]}</div>
            <div className="text-white/80">{formatDate(hovered.created_at)}</div>
          </div>
        )}
      </div>
      <p className="mt-3 text-xs text-white/75 leading-relaxed">Two recordings of the same person can differ, so a rise or fall here does not show that the disease got worse or better.</p>
      {mixedEngines && <p className="mt-2 text-xs text-amber-200 leading-relaxed">These reports were not all made with the same AI engine (see the table), so their results cannot be compared directly.</p>}
      <details className="mt-2 text-xs text-white/80">
        <summary className="cursor-pointer text-cyan-300 hover:text-cyan-200">Show as a table</summary>
        <table className="mt-2 w-full text-left">
          <thead><tr className="text-white/75"><th className="py-1 pr-3 font-medium">Uploaded</th><th className="py-1 pr-3 font-medium">Probability</th><th className="py-1 pr-3 font-medium">Result</th>{mixedEngines && <th className="py-1 font-medium">AI engine</th>}</tr></thead>
          <tbody>{rows.map(r => <tr key={r.id} className="border-t border-white/10"><td className="py-1 pr-3">{formatDate(r.created_at)}</td><td className="py-1 pr-3 tabular-nums">{pct(r.prob_ad)}</td><td className="py-1 pr-3">{NAME[verdictOf(r.prob_ad)]}</td>{mixedEngines && <td className="py-1">{r.engine || 'Not recorded'}</td>}</tr>)}</tbody>
        </table>
      </details>
    </GlassCard>
  );
}

// The account's recovery code, shown once after sign-up, a reset or on request
function RecoveryCode({ code, onDone, doneLabel }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch (e) { /* clipboard blocked */ }
  };
  return (
    <div className="space-y-4">
      <Alert kind="warning">Write this code down and keep it safe. It is shown only once. If you forget your password, you need it to set a new one.</Alert>
      <div className="rounded-xl border border-white/15 bg-black/60 p-4 text-center font-mono text-lg sm:text-xl text-cyan-300 tracking-[0.12em]" style={{ userSelect: 'text' }}>{code}</div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={onDone}>{doneLabel}</Button>
        <Button variant="ghost" onClick={copy}>{copied ? 'Copied ✓' : 'Copy code'}</Button>
      </div>
    </div>
  );
}

// Page wrapper for dashboards: top padding for the fixed header
function DashboardFrame({ children }) {
  const [loggedOut, setLoggedOut] = useState(false);
  useEffect(() => {
    const on = (e) => setLoggedOut(e.detail);
    window.addEventListener('session-ended', on);
    return () => window.removeEventListener('session-ended', on);
  }, []);
  return (
    <div className="px-5 sm:px-8 md:px-12 lg:px-20 pt-32 sm:pt-36 pb-16"><div className="max-w-7xl mx-auto">
      {loggedOut && (
        <div className="fixed bottom-5 left-5 right-5 z-[70] max-w-xl mx-auto rounded-xl bg-zinc-950 shadow-2xl"><Alert kind="warning">
          You have been logged out. <a href="/login" target="_blank" rel="noopener" className="underline font-semibold">Log in again in a new tab</a>, then come back here and retry. What you typed stays on this page.
        </Alert></div>
      )}
      {children}
    </div></div>
  );
}

const DISCLAIMER = 'The AI result is a research screening aid, not a diagnosis. Only a qualified doctor can diagnose Alzheimer\'s disease.';

const formatDuration = (s) => {
  if (s === null || s === undefined) return '–';
  const total = Math.round(s);
  const m = Math.floor(total / 60), sec = total % 60;
  return m ? `${m} min ${sec.toString().padStart(2, '0')} s` : `${sec} s`;
};

// ----------------------------------------------------------------------------
// EEG signal viewer: 16 stacked traces like a clinical EEG review screen.
// `url` returns { fs, start, seconds, duration, channels, data[ch][samples] }
// for ?start=<s>&seconds=<s>.
// ----------------------------------------------------------------------------
const DISPLAY_ORDER = ['Fp1', 'Fp2', 'F7', 'F3', 'F4', 'F8', 'T7', 'C3', 'C4', 'T8', 'P7', 'P3', 'P4', 'P8', 'O1', 'O2'];
const REGION_COLOR = { F: '#67e8f9', T: '#c4b5fd', C: '#86efac', P: '#fcd34d', O: '#fda4af' };

function EEGViewer({ url, compact = false }) {
  const [win, setWin] = useState(10);
  const [start, setStart] = useState(0);
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [gain, setGain] = useState(null); // µV between neighbouring baselines
  const canvasRef = useRef(null);
  const boxRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    setErr('');
    api(`${url}?start=${start}&seconds=${win}`)
      .then(d => { if (!cancelled) { setData(d); setGain(g => g ?? autoGain(d)); } })
      .catch(ex => { if (!cancelled) setErr(ex.message); });
    return () => { cancelled = true; };
  }, [url, start, win, attempt]);

  useEffect(() => { draw(); }, [data, gain]);
  useEffect(() => {
    const onResize = () => draw();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  });

  function autoGain(d) {
    const spreads = d.data.map(ch => {
      const s = [...ch].sort((a, b) => a - b);
      return s[Math.floor(s.length * 0.98)] - s[Math.floor(s.length * 0.02)];
    }).sort((a, b) => a - b);
    const med = spreads[Math.floor(spreads.length / 2)] || 100;
    const steps = [10, 20, 30, 50, 70, 100, 150, 200, 300, 500, 700, 1000, 2000];
    return steps.find(v => v >= med * 1.4) || 2000;
  }

  function draw() {
    const canvas = canvasRef.current, box = boxRef.current;
    if (!canvas || !box || !data || !gain) return;
    const dpr = window.devicePixelRatio || 1;
    const labelW = 46, axisH = 22, rowH = compact ? 22 : 28;
    const W = box.clientWidth, H = DISPLAY_ORDER.length * rowH + axisH + 6;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const plotW = W - labelW - 8;
    const n = data.data[0].length;
    const xs = plotW / Math.max(1, win * data.fs);

    // one-second grid
    ctx.font = '10px ui-monospace, monospace';
    for (let s = 0; s <= win; s++) {
      const x = labelW + s * data.fs * xs;
      ctx.strokeStyle = s % 5 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.07)';
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H - axisH); ctx.stroke();
      const t = data.start + s;
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillText(`${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, Math.min(x - 12, W - 34), H - 8);
    }

    const scale = rowH / gain;
    DISPLAY_ORDER.forEach((name, row) => {
      const ci = data.channels.indexOf(name);
      if (ci < 0) return;
      const ch = data.data[ci];
      const mean = ch.reduce((a, v) => a + v, 0) / ch.length;
      const y0 = row * rowH + rowH / 2 + 3;
      ctx.fillStyle = REGION_COLOR[name[0] === 'F' ? 'F' : name[0]] || '#fff';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(name, 6, y0 + 4);
      ctx.strokeStyle = 'rgba(226,232,240,0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = labelW + i * xs;
        const y = y0 - (ch[i] - mean) * scale;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
  }

  const duration = data ? data.duration : 0;
  const maxStart = Math.max(0, Math.floor(duration - win));
  const go = (s) => setStart(Math.min(maxStart, Math.max(0, s)));

  return (
    <div className="rounded-2xl border border-white/10 bg-black/70 p-3 sm:p-4">
      <RetryNotice error={err} onRetry={() => setAttempt(a => a + 1)} />
      <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
        <button className="rounded-full border border-white/15 px-3 py-1.5 text-white/80 hover:text-white disabled:opacity-30" disabled={start <= 0} onClick={() => go(start - win)}>◀ Back</button>
        <button className="rounded-full border border-white/15 px-3 py-1.5 text-white/80 hover:text-white disabled:opacity-30" disabled={start >= maxStart} onClick={() => go(start + win)}>Next ▶</button>
        <span className="text-white/70 font-mono">{formatDuration(start)} – {formatDuration(Math.min(duration, start + win))} of {formatDuration(duration)}</span>
        <span className="sm:ml-auto flex flex-wrap items-center gap-1.5">
          <span className="text-white/65">Window</span>
          {[5, 10, 20].map(s => (
            <button key={s} onClick={() => { setWin(s); setStart(Math.min(start, Math.max(0, Math.floor(duration - s)))); }} className={`rounded-full px-2.5 py-1 border ${win === s ? 'border-cyan-400/50 text-cyan-200' : 'border-white/10 text-white/70'}`}>{s}s</button>
          ))}
          <span className="text-white/65 ml-2">Scale</span>
          <button className="rounded-full border border-white/10 px-2.5 py-1 text-white/80" onClick={() => setGain(g => g && Math.round(g * 1.5))} aria-label="Smaller waves" title="Smaller waves">−</button>
          <span className="font-mono text-white/80 w-[64px] text-center">{gain ? `${gain} µV` : '…'}</span>
          <button className="rounded-full border border-white/10 px-2.5 py-1 text-white/80" onClick={() => setGain(g => g && Math.max(2, Math.round(g / 1.5)))} aria-label="Bigger waves" title="Bigger waves">+</button>
        </span>
      </div>
      <div ref={boxRef} className="w-full">
        {!data ? <div className="h-[200px] flex items-center justify-center text-sm text-white/65 animate-pulse">Loading EEG…</div> : <canvas ref={canvasRef} />}
      </div>
      {duration > win && (
        <input type="range" min="0" max={maxStart} step="1" value={start} onChange={e => go(Number(e.target.value))}
          className="mt-3 w-full accent-cyan-400" aria-label="Position in recording" />
      )}
    </div>
  );
}

// ----------------------------------------------------------------------------
// Generated prescription, styled as a printable sheet (inline styles so the
// same markup prints correctly in a separate window).
// ----------------------------------------------------------------------------
function PrescriptionSheet({ doctor, patient, report, sheetRef }) {
  const r = report;
  const meds = r.medicines || [];
  const issued = r.released_at || new Date().toISOString();
  const cell = { padding: '6px 8px', borderBottom: '1px solid #e2e8f0', verticalAlign: 'top', fontSize: 13 };
  const head = { ...cell, fontWeight: 600, color: '#475569', fontSize: 11, textTransform: 'uppercase', letterSpacing: '.04em', borderBottom: '2px solid #cbd5e1' };
  const label = { fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 };
  return (
    <div ref={sheetRef} style={{ background: '#fff', color: '#0f172a', borderRadius: 12, padding: '28px 30px', fontFamily: 'Inter, system-ui, sans-serif', lineHeight: 1.45 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, borderBottom: '2px solid #0e7490', paddingBottom: 14 }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{doctor.name}</div>
          <div style={{ fontSize: 13, color: '#334155' }}>{[doctor.specialization, doctor.hospital].filter(Boolean).join(' · ')}</div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Medical registration no. {doctor.registration_no}</div>
        </div>
        <div style={{ textAlign: 'right', fontSize: 12, color: '#475569' }}>
          <div style={{ fontSize: 30, fontWeight: 700, color: '#0e7490', lineHeight: 1, fontFamily: 'Georgia, serif' }}>℞</div>
          <div style={{ marginTop: 6 }}>Date: {formatDate(issued, false)}</div>
          <div>Report #{r.id}</div>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 24px', fontSize: 13, padding: '12px 0', borderBottom: '1px solid #e2e8f0' }}>
        <span><b>Patient:</b> {patient.name}</span>
        <span><b>ID:</b> {patient.patient_code}</span>
        {patient.age !== null && patient.age !== undefined && patient.age !== '' && <span><b>Age:</b> {patient.age}</span>}
        {patient.sex && <span><b>Sex:</b> {patient.sex}</span>}
      </div>

      {r.diagnosis && (
        <div style={{ marginTop: 14 }}>
          <div style={label}>Diagnosis</div>
          <div style={{ fontSize: 14, whiteSpace: 'pre-wrap' }}>{r.diagnosis}</div>
        </div>
      )}

      <div style={{ marginTop: 16 }}>
        <div style={label}>Medicines</div>
        {meds.length === 0 ? (
          <div style={{ fontSize: 13, color: '#64748b' }}>No medicines prescribed.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', minWidth: 520, borderCollapse: 'collapse' }}>
            <thead><tr>
              <th style={{ ...head, width: 24, textAlign: 'left' }}>#</th>
              <th style={{ ...head, textAlign: 'left' }}>Medicine</th>
              <th style={{ ...head, textAlign: 'left' }}>Dose</th>
              <th style={{ ...head, textAlign: 'left' }}>How often</th>
              <th style={{ ...head, textAlign: 'left' }}>For</th>
              <th style={{ ...head, textAlign: 'left' }}>Instructions</th>
            </tr></thead>
            <tbody>
              {meds.map((m, i) => (
                <tr key={i}>
                  <td style={cell}>{i + 1}</td>
                  <td style={{ ...cell, fontWeight: 600 }}>{m.name}</td>
                  <td style={cell}>{m.dose}</td>
                  <td style={cell}>{m.frequency}</td>
                  <td style={cell}>{m.duration}</td>
                  <td style={cell}>{m.instructions}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>

      {r.prescription && (
        <div style={{ marginTop: 16 }}>
          <div style={label}>Doctor's remarks & advice</div>
          <div style={{ fontSize: 13.5, whiteSpace: 'pre-wrap' }}>{r.prescription}</div>
        </div>
      )}

      {r.follow_up && (
        <div style={{ marginTop: 14, fontSize: 13.5 }}><b>Next visit:</b> {formatDate(r.follow_up, false)}</div>
      )}

      <div style={{ marginTop: 26, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 26 }}>
        <div style={{ fontSize: 11, color: '#64748b', flex: '1 1 220px', maxWidth: 360 }}>
          Issued electronically through the EEG screening portal. Confirm any change to your medicines with your doctor.
        </div>
        <div style={{ textAlign: 'center', minWidth: 180 }}>
          <div style={{ borderTop: '1px solid #334155', paddingTop: 4, fontSize: 12 }}>{doctor.name}</div>
        </div>
      </div>
    </div>
  );
}

function printElement(el, title) {
  if (!el) return;
  const w = window.open('', '_blank', 'width=820,height=900');
  if (!w) return;
  w.document.write(`<!DOCTYPE html><html><head><title>${title.replace(/</g, '&lt;')}</title>
    <style>@page{margin:14mm} body{margin:0;padding:16px;background:#fff}</style></head><body>${el.outerHTML}</body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 300);
}

// Handwritten prescriptions, EEG lab reports and other documents
function AttachmentGallery({ attachments, onDelete }) {
  const [confirmId, setConfirmId] = useState(null);
  if (!attachments || attachments.length === 0) return null;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {attachments.map(a => (
        <div key={a.id} className="rounded-xl border border-white/10 bg-black/50 overflow-hidden">
          {a.mime.startsWith('image/') ? (
            <a href={a.url} target="_blank" rel="noopener noreferrer" className="block bg-white/5">
              <img src={a.url} alt={a.title || a.kind_label} className="w-full max-h-[340px] object-contain" />
            </a>
          ) : (
            <a href={a.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center h-32 bg-white/5 text-white/80 hover:text-white">
              <span className="text-sm">📄 Open PDF</span>
            </a>
          )}
          <div className="px-3 py-2 flex items-center gap-2 text-xs">
            <Badge color={a.kind === 'prescription' ? 'emerald' : a.kind === 'eeg_report' ? 'cyan' : 'gray'}>{a.kind_label}</Badge>
            <span className="text-white/75 truncate flex-1">{a.title}</span>
            <a href={`${a.url}?download=1`} className="text-white/70 hover:text-white">Download</a>
            {onDelete && (confirmId === a.id
              ? <>
                  <button onClick={() => { setConfirmId(null); onDelete(a); }} className="font-semibold text-rose-300 hover:text-rose-200">Delete for good</button>
                  <button onClick={() => setConfirmId(null)} className="text-white/75 hover:text-white">Keep</button>
                </>
              : <button onClick={() => setConfirmId(a.id)} className="text-rose-300/80 hover:text-rose-200">Remove</button>)}
          </div>
        </div>
      ))}
    </div>
  );
}

// How the uploaded file was turned into model input (doctor view)
function ConversionSummary({ conversion }) {
  const [open, setOpen] = useState(false);
  if (!conversion || !conversion.steps) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-xs">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-white/75">
        <span className="text-white/85 font-medium">{conversion.source_format}</span>
        <span>{conversion.source_fs} Hz</span>
        <span>{conversion.source_channels} channels</span>
        <span>{formatDuration(conversion.duration_s)}</span>
        <button onClick={() => setOpen(!open)} className="ml-auto text-cyan-300 hover:text-cyan-200">{open ? 'Hide conversion' : 'How it was converted'}</button>
      </div>
      {open && (
        <div className="mt-3 space-y-3">
          <ol className="space-y-1">
            {conversion.steps.map((s, i) => <li key={i} className="flex gap-2 text-white/80"><span className="text-emerald-300">✓</span>{s}</li>)}
          </ol>
          {conversion.renamed && conversion.renamed.length > 0 && (
            <div className="text-white/70">Old electrode names updated: <span className="font-mono text-white/80">{conversion.renamed.join(', ')}</span></div>
          )}
          {conversion.warnings && conversion.warnings.map((w, i) => <Alert key={i} kind="warning">{w}</Alert>)}
          {conversion.channel_map && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 font-mono text-[11px]">
              {conversion.channel_map.map(c => (
                <div key={c.model} className="rounded bg-white/5 px-2 py-1 text-white/75"><span className="text-white/90">{c.model}</span> ← {c.file}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------------
// Launch Studio helpers shared by the dashboards
// ----------------------------------------------------------------------------
const studioUrl = (source, id) => (source ? `/studio?${source}=${id}` : '/studio');

function StudioBanner({ title, text, children }) {
  return (
    <GlassCard className="!bg-gradient-to-r !from-indigo-500/15 !via-black/80 !to-black/85 border-indigo-400/20">
      <div className="flex flex-wrap items-center gap-5">
        <div className="h-12 w-12 rounded-2xl bg-indigo-500/20 border border-indigo-300/30 flex items-center justify-center flex-shrink-0">
          <Sparkles className="h-5 w-5 text-indigo-200" />
        </div>
        <div className="flex-1 min-w-[220px]">
          <div className="text-base font-semibold text-white">{title}</div>
          <div className="text-sm text-white/75 mt-0.5">{text}</div>
        </div>
        <div className="flex flex-wrap gap-2">{children}</div>
      </div>
    </GlassCard>
  );
}

// The account's own uploads to the Studio (from /api/studio/session)
function MyRecordings({ recordings, onChanged, emptyText }) {
  const [confirmId, setConfirmId] = useState(null);
  const [err, setErr] = useState('');
  const remove = async (r) => {
    setErr('');
    try { await api(`/api/studio/recordings/${r.id}`, { method: 'DELETE' }); setConfirmId(null); onChanged(); }
    catch (ex) { setErr(ex.message); }
  };
  if (!recordings.length) {
    return <GlassCard className="!bg-black/85 text-sm text-white/70">{emptyText}</GlassCard>;
  }
  return (
    <div className="space-y-3">
      <Alert>{err}</Alert>
      {recordings.map(r => {
        const p = r.prediction;
        const rec = r.recording || {};
        return (
          <GlassCard key={r.id} className="!bg-black/85 !p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate font-mono">{r.filename}</div>
                <div className="mt-1 text-xs text-white/70 flex flex-wrap gap-x-4 gap-y-1">
                  <span>Uploaded {formatDate(r.created_at)}</span>
                  <span>{r.upload_mode === 'raw' ? 'Raw EEG, converted' : 'CSV file'}{rec.source_format ? ` · ${rec.source_format}` : ''}</span>
                  <span>{formatDuration(rec.duration_s)}</span>
                  <span>{r.total_clips} clips</span>
                </div>
              </div>
              {p && (
                <Badge color={{ ad: 'rose', hc: 'emerald', uncertain: 'amber' }[verdictOf(p.prob_ad)]}>
                  AI: {{ ad: 'Alzheimer\'s pattern', hc: 'Healthy pattern', uncertain: 'Uncertain' }[verdictOf(p.prob_ad)]} · {pct(p.prob_ad)} AD
                </Badge>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button onClick={() => { window.location.href = studioUrl('recording', r.id); }}><Sparkles className="h-4 w-4" />Open in Studio</Button>
              <a href={r.csv_url} className="rounded-full px-5 py-2.5 text-sm font-medium border transition border-white/15 text-white/80 hover:text-white hover:border-white/30">Download CSV</a>
              {confirmId === r.id ? (
                <>
                  <Button variant="danger" onClick={() => remove(r)}>Delete for good</Button>
                  <Button variant="ghost" onClick={() => setConfirmId(null)}>Keep</Button>
                </>
              ) : (
                <Button variant="ghost" className="sm:ml-auto" onClick={() => setConfirmId(r.id)}>Delete</Button>
              )}
            </div>
          </GlassCard>
        );
      })}
    </div>
  );
}
