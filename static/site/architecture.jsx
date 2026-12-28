// ============================================================================
// ARCHITECTURE PAGE: a short overview of the system and the LEADv2 model.
// ============================================================================

const MODEL_FLOW = [
  { title: 'EEG clip', shape: '200 × 16', text: '1 second of 16-channel EEG, z-score normalized', color: '#94a3b8' },
  { title: 'Patching', shape: '16 × 4 × 50', text: 'Each channel cut into 4 patches of 50 samples', color: '#00f0ff' },
  { title: 'Token embedding', shape: '64 × 128', text: 'Patch values + time position + 3D electrode position + sampling rate', color: '#3b82f6' },
  { title: 'Gated transformer ×4', shape: '64 × 128', text: 'Temporal and spatial attention in parallel, merged by a learned gate', color: '#a855f7' },
  { title: 'Channel summaries', shape: '16 × 128', text: 'The last token of each electrode summarizes that channel', color: '#f59e0b' },
  { title: 'Classifier', shape: '2048 → 2', text: 'Linear layer + softmax gives P(AD) and P(HC)', color: '#f43f5e' },
];

const SYSTEM_LAYERS = [
  { title: 'Data layer', text: 'Preprocessed APAVA dataset stored as memory-mapped arrays (X.dat, y.dat, meta.json), plus sample CSV recordings.', color: 'text-amber-300' },
  { title: 'Model layer', text: 'LEADv2 in PyTorch. Trained with run.py; the best checkpoint is loaded for inference. Model and data can be exchanged together (see AI Engine).', color: 'text-purple-300' },
  { title: 'Service layer', text: 'Flask server (app.py): prediction, patient-level averaging, spectral biomarkers and file upload, served as a JSON API. portal.py adds accounts, reports and messages, stored in SQLite.', color: 'text-cyan-300' },
  { title: 'Presentation layer', text: 'React pages: this website, the dashboards and the Diagnostic Studio, styled with Tailwind CSS.', color: 'text-emerald-300' },
];

const KEY_NUMBERS = [
  ['Parameters', '1,202,050'],
  ['Encoder layers', '4'],
  ['Attention heads', '4'],
  ['Token size', '128'],
  ['Tokens per clip', '64'],
  ['Input', '200 × 16'],
];

function FlowArrow() {
  return (
    <div className="flex items-center justify-center text-white/30 lg:rotate-0 rotate-90 py-1 lg:py-0">
      <ArrowRight className="h-5 w-5" />
    </div>
  );
}

// Close-up of one gated temporal-spatial encoder layer
function EncoderLayerDiagram() {
  const box = (label, sub, color, extra = '') => (
    <div className={`rounded-xl border px-3 py-2.5 text-center bg-black/60 ${extra}`} style={{ borderColor: color }}>
      <div className="text-sm font-semibold text-white">{label}</div>
      {sub && <div className="text-[11px] text-white/70 mt-0.5">{sub}</div>}
    </div>
  );
  const down = <div className="flex justify-center text-white/30 text-lg leading-none py-1">↓</div>;
  return (
    <div className="max-w-xl mx-auto">
      {box('64 tokens in', '16 channels × 4 patches', 'rgba(255,255,255,0.25)')}
      {down}
      <div className="grid grid-cols-2 gap-3">
        {box('Temporal attention', 'each electrode looks across its own 4 time patches', '#00f0ff')}
        {box('Spatial attention', 'each time patch looks across all 16 electrodes', '#a855f7')}
      </div>
      {down}
      {box('Gated fusion', 'a learned gate decides how much of each view to keep', '#f59e0b')}
      {down}
      {box('Feed-forward (SwiGLU) + residual + LayerNorm', null, 'rgba(255,255,255,0.25)')}
      {down}
      {box('64 tokens out', 'repeated 4 times', 'rgba(255,255,255,0.25)')}
    </div>
  );
}

function ArchitecturePage() {
  return (
    <>
      <PageHero
        badge="System design"
        badgeIcon={<Layers className="h-3.5 w-3.5" />}
        accent="purple"
        title="Architecture"
        subtitle="A short overview of how the system fits together and how the LEADv2 model turns an EEG clip into a prediction."
      />

      {/* Model flow */}
      <Section eyebrow="The model" title="LEADv2 at a glance">
        <div className="flex flex-col lg:flex-row items-stretch gap-2">
          {MODEL_FLOW.map((b, i) => (
            <React.Fragment key={b.title}>
              <div className="flex-1 liquid-glass rounded-2xl p-4 border border-white/10 bg-black/40" style={{ boxShadow: `inset 0 -2px 0 ${b.color}` }}>
                <div className="text-[11px] font-mono" style={{ color: b.color }}>{b.shape}</div>
                <div className="text-sm font-semibold text-white mt-1">{b.title}</div>
                <div className="text-xs text-white/75 mt-1.5 leading-relaxed">{b.text}</div>
              </div>
              {i < MODEL_FLOW.length - 1 && <FlowArrow />}
            </React.Fragment>
          ))}
        </div>
        <p className="mt-5 text-xs text-white/70">
          For a patient, this runs on many clips (up to 25, or up to 120 for uploaded recordings) and the probabilities are averaged into one patient-level result.
        </p>
      </Section>

      {/* Encoder layer + key numbers */}
      <Section className="!pt-2">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <GlassCard className="lg:col-span-3">
            <h3 className="text-lg font-semibold text-white mb-1">Inside one transformer layer</h3>
            <p className="text-sm text-white/75 mb-5">
              Alzheimer's shows up both as slower waves over time and as weaker coordination between brain regions, so each layer looks along both directions at once.
            </p>
            <EncoderLayerDiagram />
          </GlassCard>
          <div className="lg:col-span-2 flex flex-col gap-5">
            <GlassCard>
              <h3 className="text-lg font-semibold text-white mb-3">Key numbers</h3>
              <div className="grid grid-cols-2 gap-3">
                {KEY_NUMBERS.map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-black/60 border border-white/10 px-3 py-2.5">
                    <div className="text-[11px] text-white/70">{k}</div>
                    <div className="text-base font-mono text-cyan-300">{v}</div>
                  </div>
                ))}
              </div>
            </GlassCard>
            <GlassCard>
              <h3 className="text-lg font-semibold text-white mb-2">Why 3D electrode positions?</h3>
              <p className="text-sm text-white/75 leading-relaxed">
                Each electrode's real (x, y, z) position on the head is encoded into its tokens. The model knows which electrodes are neighbours on the curved skull rather than in a flat grid, and the same model can read recordings with different electrode layouts.
              </p>
            </GlassCard>
          </div>
        </div>
      </Section>

      {/* System layers */}
      <Section eyebrow="The application" title="System layers">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SYSTEM_LAYERS.map((l, i) => (
            <GlassCard key={l.title} className="!p-5">
              <div className="text-[11px] font-mono text-white/65">{String(i + 1).padStart(2, '0')}</div>
              <h3 className={`text-base font-semibold mt-1 mb-2 ${l.color}`}>{l.title}</h3>
              <p className="text-xs text-white/75 leading-relaxed">{l.text}</p>
            </GlassCard>
          ))}
        </div>
      </Section>

      <StudioBanner />
    </>
  );
}

renderSitePage(ArchitecturePage);
