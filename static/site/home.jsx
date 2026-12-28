// ============================================================================
// HOME PAGE: what EEG is, where medicine uses it, how it reveals Alzheimer's,
// and an interactive demo of raw EEG becoming machine-readable model input.
// Uses shared pieces from shell.jsx (SiteShell, Section, GlassCard, icons...).
// ============================================================================

const EEG_BANDS = [
  { name: 'Delta', range: '0.5–4 Hz', hz: 2, color: '#a855f7', meaning: 'Deep sleep. In awake adults, excess delta points to brain dysfunction.' },
  { name: 'Theta', range: '4–8 Hz', hz: 6, color: '#f59e0b', meaning: 'Drowsiness and memory processes. Rises abnormally in Alzheimer\'s disease.' },
  { name: 'Alpha', range: '8–12 Hz', hz: 10, color: '#00f0ff', meaning: 'Relaxed wakefulness with eyes closed, strongest over the back of the head.' },
  { name: 'Beta', range: '12–30 Hz', hz: 20, color: '#3b82f6', meaning: 'Active thinking, focus and alertness.' },
  { name: 'Gamma', range: '30–45 Hz', hz: 38, color: '#f43f5e', meaning: 'Fast activity linked to attention and binding information together.' },
];

const MEDICAL_USES = [
  { title: 'Epilepsy & seizures', text: 'The main clinical use: spotting seizure activity, locating where seizures start and guiding treatment or surgery.' },
  { title: 'Sleep medicine', text: 'Part of polysomnography, which stages sleep and diagnoses insomnia, narcolepsy and sleep apnea.' },
  { title: 'Anesthesia & ICU', text: 'Continuous monitoring of sedation depth and of unconscious patients for hidden seizures.' },
  { title: 'Coma & brain death', text: 'Helps judge brain function after cardiac arrest or severe injury, alongside clinical examination.' },
  { title: 'Encephalopathy & delirium', text: 'Generalized slowing reveals brain dysfunction caused by infection, metabolic problems or drugs.' },
  { title: 'Stroke & brain injury', text: 'Shows areas of reduced activity and tracks recovery after stroke or trauma.' },
  { title: 'Dementia & cognitive decline', text: 'Slowing of brain rhythms supports the assessment of Alzheimer\'s and other dementias. This project\'s focus.' },
  { title: 'Brain–computer interfaces', text: 'Lets people control devices with brain signals, and powers neurofeedback therapy and research.' },
];

const AD_MARKERS = [
  { title: 'More slow waves', text: 'Delta and theta power increase, especially over the temporal and parietal lobes that Alzheimer\'s damages first.' },
  { title: 'Fewer fast waves', text: 'Alpha and beta power decrease as the cortical networks that generate them lose neurons and connections.' },
  { title: 'A slower main rhythm', text: 'The dominant rhythm at the back of the head drops from about 10 Hz in healthy adults toward 8 Hz or lower.' },
  { title: 'Weaker connections', text: 'Distant brain regions stay less in step with each other, reflecting damaged long-range connections.' },
];

// Small animated sine wave used to illustrate one EEG band
function BandWave({ hz, color }) {
  const points = [];
  const cycles = Math.max(1, hz / 4);
  for (let i = 0; i <= 120; i++) {
    const x = (i / 120) * 240;
    const y = 20 + Math.sin((i / 120) * cycles * 2 * Math.PI) * 13;
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return (
    <svg viewBox="0 0 240 40" className="w-full h-10" preserveAspectRatio="none">
      <polyline points={points.join(' ')} fill="none" stroke={color} strokeWidth="1.8" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Interactive demo: raw EEG -> normalized -> patches -> tokens -> prediction
// ---------------------------------------------------------------------------

const DEMO_STAGES = [
  { id: 'raw', step: '01', title: 'Raw EEG signal', short: 'Raw signal' },
  { id: 'norm', step: '02', title: 'Normalized signal', short: 'Normalize' },
  { id: 'patch', step: '03', title: 'Cut into patches', short: 'Patch' },
  { id: 'tokens', step: '04', title: 'Token embeddings', short: 'Embed' },
  { id: 'predict', step: '05', title: 'Model prediction', short: 'Predict' },
];

const PATCH_COLORS = ['rgba(0,240,255,0.10)', 'rgba(168,85,247,0.10)', 'rgba(245,158,11,0.10)', 'rgba(244,63,94,0.10)'];

// Stacked multi-channel traces. scaleMode 'global' keeps real amplitude
// differences between channels (raw); 'fixed' uses a fixed z-score range.
function TraceView({ channels, data, scaleMode, showPatches, color }) {
  const W = 800, rowH = 24, left = 44, top = showPatches ? 22 : 6;
  const H = top + channels.length * rowH + 6;
  const T = data[0].length;
  let scale;
  if (scaleMode === 'global') {
    // Raw EEG carries a constant offset per channel; remove it for drawing only,
    // then use one shared scale so real amplitude differences stay visible.
    data = data.map(row => { const m = row.reduce((a, b) => a + b, 0) / row.length; return row.map(v => v - m); });
    const maxAbs = Math.max(...data.map(row => Math.max(...row.map(v => Math.abs(v))))) || 1;
    scale = (rowH * 0.95) / maxAbs;
  } else {
    scale = (rowH * 0.45) / 2.5;
  }
  const xOf = (t) => left + (t / (T - 1)) * (W - left - 6);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
      {showPatches && [0, 1, 2, 3].map(p => (
        <g key={p}>
          <rect x={xOf(p * 50)} y={top - 4} width={xOf(p * 50 + 49) - xOf(p * 50)} height={channels.length * rowH + 6} fill={PATCH_COLORS[p]} />
          <text x={(xOf(p * 50) + xOf(p * 50 + 49)) / 2} y={13} textAnchor="middle" fontSize="11" fill="rgba(255,255,255,0.75)" fontFamily="JetBrains Mono, monospace">Patch {p + 1}</text>
          {p > 0 && <line x1={xOf(p * 50)} x2={xOf(p * 50)} y1={top - 4} y2={H} stroke="rgba(255,255,255,0.35)" strokeDasharray="4 4" />}
        </g>
      ))}
      {channels.map((ch, c) => {
        const mid = top + c * rowH + rowH / 2;
        const pts = data[c].map((v, t) => `${xOf(t).toFixed(1)},${(mid - v * scale).toFixed(1)}`).join(' ');
        return (
          <g key={ch}>
            <text x={4} y={mid + 4} fontSize="11" fill="rgba(255,255,255,0.55)" fontFamily="JetBrains Mono, monospace">{ch}</text>
            <line x1={left} x2={W - 6} y1={mid} y2={mid} stroke="rgba(255,255,255,0.05)" />
            <polyline points={pts} fill="none" stroke={color} strokeWidth="1.1" strokeLinejoin="round" />
          </g>
        );
      })}
    </svg>
  );
}

// 64 tokens (16 channels x 4 patches) as a grid of mini waveforms
function PatchGrid({ channels, data }) {
  return (
    <div className="grid gap-[3px]" style={{ gridTemplateColumns: '38px repeat(4, minmax(0, 1fr))' }}>
      <div />
      {[1, 2, 3, 4].map(p => (
        <div key={p} className="text-[10px] font-mono text-white/75 text-center pb-1">Patch {p}</div>
      ))}
      {channels.map((ch, c) => (
        <React.Fragment key={ch}>
          <div className="text-[10px] font-mono text-white/70 flex items-center">{ch}</div>
          {[0, 1, 2, 3].map(p => {
            const seg = data[c].slice(p * 50, p * 50 + 50);
            const pts = seg.map((v, t) => `${(t / 49 * 100).toFixed(1)},${(12 - Math.max(-2.6, Math.min(2.6, v)) * 4.2).toFixed(1)}`).join(' ');
            return (
              <div key={p} className="rounded-[3px] border border-white/10" style={{ background: PATCH_COLORS[p] }} title={`Token ${c * 4 + p + 1}: ${ch}, patch ${p + 1} (50 values)`}>
                <svg viewBox="0 0 100 24" className="w-full h-5" preserveAspectRatio="none">
                  <polyline points={pts} fill="none" stroke="#e2e8f0" strokeWidth="1.2" />
                </svg>
              </div>
            );
          })}
        </React.Fragment>
      ))}
    </div>
  );
}

// Heatmap of the 64 x d_model token matrix the transformer actually receives
function TokenHeatmap({ tokens, channels }) {
  const canvasRef = useRef(null);
  const [hover, setHover] = useState(null);
  const rows = tokens.length, cols = tokens[0].length;
  const absVals = tokens.flat().map(Math.abs).sort((a, b) => a - b);
  const vmax = absVals[Math.floor(absVals.length * 0.98)] || 1;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(cols, rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const v = Math.max(-1, Math.min(1, tokens[r][c] / vmax));
        const i = (r * cols + c) * 4;
        // negative -> cyan, zero -> black, positive -> rose
        if (v < 0) {
          img.data[i] = 0; img.data[i + 1] = Math.round(240 * -v); img.data[i + 2] = Math.round(255 * -v);
        } else {
          img.data[i] = Math.round(244 * v); img.data[i + 1] = Math.round(63 * v); img.data[i + 2] = Math.round(94 * v);
        }
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [tokens]);

  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const c = Math.floor(((e.clientX - rect.left) / rect.width) * cols);
    const r = Math.floor(((e.clientY - rect.top) / rect.height) * rows);
    if (r >= 0 && r < rows && c >= 0 && c < cols) setHover({ r, c, v: tokens[r][c] });
  };

  return (
    <div>
      <div className="flex gap-2">
        <div className="flex flex-col justify-between text-[9px] font-mono text-white/70 py-[2px]" style={{ height: 320 }}>
          {channels.map(ch => <div key={ch} className="leading-none">{ch}</div>)}
        </div>
        <div className="flex-1 relative">
          <canvas
            ref={canvasRef}
            width={cols}
            height={rows}
            onMouseMove={onMove}
            onMouseLeave={() => setHover(null)}
            className="w-full rounded border border-white/10 cursor-crosshair"
            style={{ height: 320, imageRendering: 'pixelated' }}
          />
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-white/75">
        <span>
          {hover
            ? `Token ${hover.r + 1} (${channels[Math.floor(hover.r / 4)]}, patch ${hover.r % 4 + 1}) · feature ${hover.c + 1} = ${hover.v.toFixed(3)}`
            : `${rows} tokens (rows) × ${cols} features (columns). Hover to read a value.`}
        </span>
        <span className="flex items-center gap-1.5">
          <span>−</span>
          <span className="inline-block h-2 w-24 rounded" style={{ background: 'linear-gradient(90deg, #00f0ff, #000, #f43f5e)' }} />
          <span>+</span>
        </span>
      </div>
    </div>
  );
}

// A few real numbers so visitors see what the data literally looks like
function DataPeek({ title, header, rows }) {
  return (
    <div className="mt-4">
      <div className="text-xs font-medium text-white/70 mb-1.5">{title}</div>
      <div className="overflow-x-auto rounded-lg border border-white/10 bg-black/60">
        <table className="w-full text-[11px] font-mono">
          <thead>
            <tr>{header.map(h => <th key={h} className="px-2.5 py-1.5 text-left text-white/70 font-medium border-b border-white/10 whitespace-nowrap">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>{r.map((v, j) => <td key={j} className={`px-2.5 py-1 whitespace-nowrap ${j === 0 ? 'text-white/70' : 'text-cyan-200'}`}>{v}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TransformDemo() {
  const [source, setSource] = useState('ad');
  const [stage, setStage] = useState(0);
  const [demo, setDemo] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setDemo(null);
    setError('');
    let cancelled = false; // switching quickly must not show the other person's signal
    fetch(`/api/eeg-transform-demo?source=${source}`)
      .then(r => r.json())
      .then(d => { if (!cancelled) { if (d.error) setError(d.error); else setDemo(d); } })
      .catch(() => { if (!cancelled) setError('Could not reach the server. Is app.py running?'); });
    return () => { cancelled = true; };
  }, [source]);

  const s = DEMO_STAGES[stage];
  const peekChannels = [0, 1, 8, 12]; // C3, C4, O1, T7

  const fmt = (v, d = 2) => (v >= 0 ? ' ' : '') + v.toFixed(d);

  let visual = null, explanation = null;
  if (demo) {
    const chs = demo.channels;
    if (s.id === 'raw') {
      visual = <TraceView channels={chs} data={demo.raw} scaleMode="global" color="#94a3b8" />;
      explanation = (
        <>
          <p>This is one real second of brain activity from the APAVA dataset ({demo.source === 'ad' ? "a patient with Alzheimer's disease" : 'a healthy control'}): 16 electrodes, each measured 200 times per second. The values are voltages in <b>microvolts (µV)</b>, millionths of a volt.</p>
          <p>Computers can't learn much from this directly. Amplitudes differ hugely between electrodes and between people, depending on skull thickness, electrode contact and the recording equipment.</p>
          <DataPeek
            title="First samples, in microvolts (µV)"
            header={['time', ...peekChannels.map(c => chs[c])]}
            rows={[0, 1, 2, 3, 4].map(t => [`${(t * 5)} ms`, ...peekChannels.map(c => fmt(demo.raw[c][t]))])}
          />
          <div className="mt-3 text-xs font-mono text-white/70">Shape: 200 time steps × 16 channels</div>
        </>
      );
    } else if (s.id === 'norm') {
      visual = <TraceView channels={chs} data={demo.normalized} scaleMode="fixed" color="#00f0ff" />;
      explanation = (
        <>
          <p>Each channel is <b>z-score normalized</b>: its average is subtracted and the result is divided by its standard deviation. Every channel now has mean 0 and spread 1.</p>
          <p>This removes differences in loudness and keeps the <b>shape</b> of the waves, which is where the rhythms that matter for Alzheimer's live.</p>
          <div className="mt-3 p-3 rounded-lg bg-black/60 border border-white/10 text-xs font-mono text-cyan-300">z = (x − mean) / std</div>
          <DataPeek
            title="Same samples after normalization"
            header={['time', ...peekChannels.map(c => chs[c])]}
            rows={[0, 1, 2, 3, 4].map(t => [`${(t * 5)} ms`, ...peekChannels.map(c => fmt(demo.normalized[c][t]))])}
          />
        </>
      );
    } else if (s.id === 'patch') {
      visual = (
        <div className="space-y-5">
          <TraceView channels={chs} data={demo.normalized} scaleMode="fixed" showPatches color="#00f0ff" />
          <PatchGrid channels={chs} data={demo.normalized} />
        </div>
      );
      explanation = (
        <>
          <p>Each channel's 200 values are cut into <b>4 patches of 50 samples</b> (a quarter of a second each). Each patch becomes one <b>token</b>, much like a word in a sentence for a language model.</p>
          <p>16 channels × 4 patches = <b>64 tokens</b>. Each token is a short piece of one electrode's signal, small enough to capture a few wave cycles.</p>
          <div className="mt-3 text-xs font-mono text-white/70">Shape: 16 channels × 4 patches × 50 values</div>
        </>
      );
    } else if (s.id === 'tokens') {
      visual = demo.tokens
        ? <TokenHeatmap tokens={demo.tokens} channels={chs} />
        : <div className="text-white/75 text-sm">No model checkpoint is loaded, so token embeddings can't be shown.</div>;
      explanation = (
        <>
          <p>The model turns each 50-value patch into a <b>{demo.d_model || 128}-number vector</b> using weights it learned in training, then adds three more pieces of information:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><b>Time position</b>: which quarter-second the patch came from</li>
            <li><b>3D electrode position</b>: where on the skull the electrode sits (x, y, z)</li>
            <li><b>Sampling rate</b>: 200, 100 or 50 Hz recordings</li>
          </ul>
          <p>The result is a 64 × {demo.d_model || 128} grid of numbers: the machine-readable form of the brain signal that the transformer reads. These are the real values from the trained model.</p>
          {demo.tokens && (
            <DataPeek
              title={`Token 1 (${chs[0]}, patch 1): first 6 of ${demo.d_model} numbers`}
              header={['feature', '1', '2', '3', '4', '5', '6']}
              rows={[['value', ...demo.tokens[0].slice(0, 6).map(v => fmt(v, 3))]]}
            />
          )}
        </>
      );
    } else if (s.id === 'predict') {
      const pAd = demo.prob_ad, pHc = demo.prob_control;
      visual = pAd === undefined ? (
        <div className="text-white/75 text-sm">No model checkpoint is loaded.</div>
      ) : (
        <div className="py-6 space-y-6">
          {[
            { label: "Alzheimer's Disease (AD)", p: pAd, color: '#f43f5e' },
            { label: 'Healthy Control (HC)', p: pHc, color: '#10b981' },
          ].map(row => (
            <div key={row.label}>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-white/80">{row.label}</span>
                <span className="font-mono" style={{ color: row.color }}>{(row.p * 100).toFixed(1)}%</span>
              </div>
              <div className="h-4 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${row.p * 100}%`, background: row.color }} />
              </div>
            </div>
          ))}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[11px] font-mono">
            {['64 tokens', '4 transformer layers', '16 channel summaries', '2 probabilities'].map((t, i) => (
              <div key={t} className="rounded-lg border border-white/10 bg-black/50 px-2 py-3 text-white/80">
                <div className="text-cyan-400 mb-1">{i + 1}</div>{t}
              </div>
            ))}
          </div>
        </div>
      );
      const predictedAd = pAd !== undefined && pAd >= 0.5;
      const misclassified = pAd !== undefined && predictedAd !== (demo.source === 'ad');
      explanation = (
        <>
          {misclassified && (
            <p className="p-3 rounded-lg border border-amber-400/40 bg-amber-500/10 text-amber-100 text-xs">
              The model gets this clip wrong: the recording is from a {demo.source === 'ad' ? "patient with Alzheimer's" : 'healthy person'}. {demo.custom_engine ? 'Single clips are often judged wrong.' : 'The model learned from only 15 people and gets about 3 in 10 single clips wrong, in both directions.'} That is why the Studio averages many clips.
            </p>
          )}
          <p>The tokens pass through <b>4 transformer layers</b>. In each layer, every token compares itself with the other time patches of its own electrode (<b>temporal attention</b>) and with the same moment on all other electrodes (<b>spatial attention</b>).</p>
          <p>The model then keeps one summary vector per electrode, joins all 16 together and turns them into two scores. Softmax converts the scores into probabilities that add up to 100%.</p>
          <p className="text-white/70 text-xs">This is the result for one 1-second clip. The Diagnostic Studio averages many clips per person (up to 25, or up to 120 for uploaded recordings) for a steadier answer. The model is a research prototype and its output is not a diagnosis.</p>
        </>
      );
    }
  }

  return (
    <GlassCard className="!p-0 overflow-hidden !bg-black/75 backdrop-blur-md">
      {/* Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-5 sm:px-6 pt-5 pb-4 border-b border-white/10">
        <div className="flex flex-wrap gap-1.5">
          {DEMO_STAGES.map((st, i) => (
            <button
              key={st.id}
              onClick={() => setStage(i)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition ${
                i === stage ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200' : 'border-white/10 text-white/75 hover:text-white hover:border-white/30'
              }`}
            >
              <span className="font-mono mr-1.5 opacity-70">{st.step}</span>{st.short}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-white/70">Recording:</span>
          {[['ad', "Alzheimer's patient"], ['hc', 'Healthy control']].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setSource(key)}
              className={`rounded-full px-3 py-1.5 border transition ${
                source === key
                  ? (key === 'ad' ? 'bg-rose-500/20 border-rose-400/60 text-rose-200' : 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200')
                  : 'border-white/10 text-white/75 hover:text-white'
              }`}
            >{label}</button>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="grid grid-cols-1 lg:grid-cols-5">
        <div className="lg:col-span-3 p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-white/10 bg-black/50 min-h-[380px]">
          {error && <div className="text-rose-300 text-sm">{error}</div>}
          {!error && !demo && <div className="text-white/70 text-sm animate-pulse">Loading recording…</div>}
          {visual}
        </div>
        <div className="lg:col-span-2 p-5 sm:p-6 text-sm text-white/80 leading-relaxed space-y-3">
          <div className="text-xs font-mono text-cyan-400">STEP {s.step}</div>
          <h4 className="text-xl font-semibold text-white">{s.title}</h4>
          {explanation}
          <div className="flex gap-2 pt-3">
            <button disabled={stage === 0} onClick={() => setStage(stage - 1)} className="rounded-full px-4 py-2 text-xs border border-white/15 text-white/80 hover:text-white disabled:opacity-30">Back</button>
            <button disabled={stage === DEMO_STAGES.length - 1} onClick={() => setStage(stage + 1)} className="rounded-full px-4 py-2 text-xs border border-cyan-400/50 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25 disabled:opacity-30 flex items-center gap-1.5">
              Next step <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

function HomePage() {
  return (
    <>
      {/* ---------------- HERO ---------------- */}
      <section className="relative min-h-screen flex flex-col justify-between px-5 sm:px-8 md:px-12 lg:px-20 pt-36 pb-12">
        <div className="mt-6 sm:mt-10 max-w-3xl">
          <div className="liquid-glass rounded-full inline-flex items-center gap-2.5 px-4 py-2 mb-6">
            <BrainIcon className="h-4 w-4 text-cyan-300" />
            <span className="text-xs sm:text-sm font-light text-white/80">Scalp EEG · Deep learning · Alzheimer's screening</span>
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-normal leading-[1.05] text-white tracking-[-0.05em]">
            Early Detection of<br />Alzheimer's Disease
          </h1>
          <p className="mt-5 text-sm sm:text-base md:text-lg font-light text-white/80 max-w-2xl">
            A deep learning model that reads the brain's electrical rhythms from a standard scalp EEG and looks for the slowing patterns linked to Alzheimer's disease.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              onClick={launchStudio}
              className="liquid-glass rounded-full px-7 py-3.5 text-sm font-semibold text-white hover:bg-cyan-500/20 flex items-center gap-2.5 cursor-pointer shadow-[0_0_25px_rgba(0,240,255,0.3)] border border-cyan-400/40 transition"
            >
              <Sparkles className="h-4 w-4 text-cyan-300" />
              <span>Launch Diagnostic Studio</span>
              <ExternalLink className="h-3.5 w-3.5 opacity-70" />
            </button>
            <a href="#eeg-to-data" className="liquid-glass rounded-full px-6 py-3.5 text-sm font-medium text-white hover:bg-white/10 flex items-center gap-2.5 transition">
              <Activity className="h-4 w-4 text-cyan-400" />
              <span>See how EEG becomes data</span>
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-8 sm:gap-12 md:gap-16 pt-12">
          {[
            ['16 channels', 'Standard 10-20 scalp montage'],
            ['1-second clips', '200 samples per channel'],
            ['1.2M parameters', 'LEADv2 transformer'],
          ].map(([big, small]) => (
            <div key={big}>
              <div className="text-xl sm:text-2xl md:text-3xl font-normal text-white">{big}</div>
              <div className="text-xs sm:text-sm font-light text-white/75">{small}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- WHAT IS EEG ---------------- */}
      <Section
        id="what-is-eeg"
        eyebrow="The signal"
        title="What is an EEG?"
        intro="Electroencephalography (EEG) records the brain's electrical activity through small metal electrodes placed on the scalp. It is painless, uses no radiation, and has been a standard hospital test for nearly a century."
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <GlassCard>
            <h3 className="text-lg font-semibold text-white mb-2">Where the signal comes from</h3>
            <p className="text-sm text-white/80 leading-relaxed">
              Billions of neurons communicate with tiny electrical currents. When large groups of neurons in the cortex fire together, their combined activity is strong enough to be picked up through the skull as voltage changes of a few to about a hundred <b>microvolts</b>.
            </p>
          </GlassCard>
          <GlassCard>
            <h3 className="text-lg font-semibold text-white mb-2">How it is recorded</h3>
            <p className="text-sm text-white/80 leading-relaxed">
              Electrodes are placed using the international <b>10-20 system</b>, so each one sits over the same brain region on every person. Each electrode becomes one <b>channel</b>, measured hundreds of times per second. This project uses 16 channels covering the frontal, central, temporal, parietal and occipital lobes.
            </p>
          </GlassCard>
          <GlassCard>
            <h3 className="text-lg font-semibold text-white mb-2">What the signal looks like</h3>
            <p className="text-sm text-white/80 leading-relaxed">
              An EEG is a set of wavy lines, one per channel. The waves are a mix of <b>rhythms</b> at different speeds, measured in hertz (cycles per second). How much of each rhythm is present tells doctors a lot about the state of the brain.
            </p>
          </GlassCard>
        </div>

        <h3 className="mt-12 mb-4 text-lg font-semibold text-white">The five brain rhythms</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {EEG_BANDS.map(b => (
            <GlassCard key={b.name} className="!p-5">
              <div className="flex items-baseline justify-between">
                <span className="font-semibold" style={{ color: b.color }}>{b.name}</span>
                <span className="text-[11px] font-mono text-white/70">{b.range}</span>
              </div>
              <div className="my-3"><BandWave hz={b.hz} color={b.color} /></div>
              <p className="text-xs text-white/75 leading-relaxed">{b.meaning}</p>
            </GlassCard>
          ))}
        </div>
      </Section>

      {/* ---------------- MEDICAL USES ---------------- */}
      <Section
        eyebrow="In medicine"
        title="Where EEG is used"
        intro="Because it is safe, cheap, portable and shows brain activity millisecond by millisecond, EEG is used across many areas of medicine and research."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {MEDICAL_USES.map((u, i) => (
            <GlassCard key={u.title} className={`!p-5 ${i === 6 ? 'border-cyan-400/40 shadow-[0_0_25px_rgba(0,240,255,0.12)]' : ''}`}>
              <h3 className={`text-sm font-semibold mb-2 ${i === 6 ? 'text-cyan-300' : 'text-white'}`}>{u.title}</h3>
              <p className="text-xs text-white/75 leading-relaxed">{u.text}</p>
            </GlassCard>
          ))}
        </div>
      </Section>

      {/* ---------------- EEG AND ALZHEIMER'S ---------------- */}
      <Section
        eyebrow="The disease"
        title="How EEG reveals Alzheimer's disease"
        intro="Alzheimer's disease destroys neurons and the connections between them. As networks break down, the brain's electrical rhythms slow down in a recognizable way, often before memory loss becomes severe."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {AD_MARKERS.map((m, i) => (
            <GlassCard key={m.title} className="!p-5">
              <div className="text-xs font-mono text-rose-300 mb-2">MARKER {i + 1}</div>
              <h3 className="text-base font-semibold text-white mb-2">{m.title}</h3>
              <p className="text-xs text-white/75 leading-relaxed">{m.text}</p>
            </GlassCard>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
          <GlassCard>
            <h3 className="text-lg font-semibold text-white mb-2">Theta/Alpha Ratio (TAR)</h3>
            <p className="text-sm text-white/80 leading-relaxed">
              One simple number that captures the slowing. Healthy resting adults have more alpha than theta. In Alzheimer's, power shifts from alpha into theta. The Diagnostic Studio computes this ratio for every channel next to the model's prediction.
            </p>
            <div className="mt-4 p-3.5 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-cyan-300 leading-relaxed">
              TAR = power(4–8 Hz) / power(8–12 Hz)<br />
              · below 1.0: typical of healthy rhythms<br />
              · above 1.3: suggests pathological slowing
            </div>
          </GlassCard>
          <GlassCard>
            <h3 className="text-lg font-semibold text-white mb-2">Why use EEG for screening?</h3>
            <ul className="text-sm text-white/80 space-y-2 leading-relaxed">
              <li>✓ <b>Low cost and widely available</b>, unlike PET scans or spinal-fluid tests</li>
              <li>✓ <b>Non-invasive</b>: no needles, no radiation, no injected tracers</li>
              <li>✓ <b>Fast and portable</b>: a few minutes of recording, even at the bedside</li>
              <li>✓ <b>Repeatable</b>, so changes can be tracked over time</li>
            </ul>
            <p className="mt-3 text-xs text-white/70">
              EEG supports but does not replace clinical diagnosis. Doctors combine it with cognitive tests, imaging and lab work.
            </p>
          </GlassCard>
        </div>
      </Section>

      {/* ---------------- EEG -> MACHINE-READABLE DATA ---------------- */}
      <Section
        id="eeg-to-data"
        eyebrow="Our model"
        title="From brainwaves to machine-readable data"
        intro="A deep learning model can't look at wavy lines the way a neurologist does. It needs numbers in a fixed, consistent format. Step through how one real second of EEG is turned into exactly what the LEADv2 model reads, and what it predicts."
      >
        <TransformDemo />
      </Section>

      <StudioBanner />
    </>
  );
}

renderSitePage(HomePage);
