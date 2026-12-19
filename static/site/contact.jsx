// ============================================================================
// FEEDBACK & CONTACT PAGE
// Feedback is saved by the Flask server to feedback/feedback.jsonl.
// ============================================================================

// ---------------------------------------------------------------------------
// DEVELOPER DETAILS: edit this list to add real names, roles, emails and links.
// Leave a field as an empty string ('') to hide it.
// ---------------------------------------------------------------------------
const DEVELOPERS = [
  { name: 'Developer 1', role: 'Machine learning & model training', email: '', github: '', linkedin: '' },
  { name: 'Developer 2', role: 'Data preprocessing & evaluation', email: '', github: '', linkedin: '' },
  { name: 'Developer 3', role: 'Web application & interface', email: '', github: '', linkedin: '' },
];

const PROJECT_CONTACT = {
  institution: '', // e.g. 'Department of Computer Science, XYZ University'
  email: '',       // e.g. a shared project email
};

const FEEDBACK_ROLES = ['Student', 'Teacher / Professor', 'Researcher', 'Clinician', 'Other'];

function StarRating({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n === value ? 0 : n)}
          onMouseEnter={() => setHover(n)}
          className={`text-2xl leading-none transition ${(hover || value) >= n ? 'text-amber-300' : 'text-white/20'}`}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
        >★</button>
      ))}
    </div>
  );
}

function FeedbackForm() {
  const [form, setForm] = useState({ name: '', email: '', role: '', rating: 0, message: '' });
  const [status, setStatus] = useState({ state: 'idle', text: '' });
  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.message.trim()) {
      setStatus({ state: 'error', text: 'Please write a message before sending.' });
      return;
    }
    setStatus({ state: 'sending', text: '' });
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setStatus({ state: 'sent', text: 'Thank you! Your feedback has been saved.' });
        setForm({ name: '', email: '', role: '', rating: 0, message: '' });
      } else {
        setStatus({ state: 'error', text: data.error || 'Something went wrong.' });
      }
    } catch (err) {
      setStatus({ state: 'error', text: 'Could not reach the server. Is app.py running?' });
    }
  };

  const inputClass = 'w-full rounded-xl bg-black/60 border border-white/15 px-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-cyan-400/60';

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block">
          <span className="text-xs text-white/60">Name <span className="text-white/35">(optional)</span></span>
          <input className={`${inputClass} mt-1.5`} value={form.name} onChange={update('name')} placeholder="Your name" />
        </label>
        <label className="block">
          <span className="text-xs text-white/60">Email <span className="text-white/35">(optional, if you'd like a reply)</span></span>
          <input type="email" className={`${inputClass} mt-1.5`} value={form.email} onChange={update('email')} placeholder="you@example.com" />
        </label>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block">
          <span className="text-xs text-white/60">I am a…</span>
          <select className={`${inputClass} mt-1.5`} value={form.role} onChange={update('role')}>
            <option value="">Select (optional)</option>
            {FEEDBACK_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
        <div>
          <span className="text-xs text-white/60">How useful was the project?</span>
          <div className="mt-2"><StarRating value={form.rating} onChange={(rating) => setForm({ ...form, rating })} /></div>
        </div>
      </div>
      <label className="block">
        <span className="text-xs text-white/60">Message</span>
        <textarea
          className={`${inputClass} mt-1.5 min-h-[140px] resize-y`}
          value={form.message}
          onChange={update('message')}
          placeholder="Suggestions, bugs, questions, or what you liked…"
        />
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={status.state === 'sending'}
          className="liquid-glass rounded-full px-7 py-3 text-sm font-semibold text-white border border-cyan-400/50 hover:bg-cyan-500/20 transition disabled:opacity-50 flex items-center gap-2"
        >
          <MessageIcon className="h-4 w-4 text-cyan-300" />
          {status.state === 'sending' ? 'Sending…' : 'Send feedback'}
        </button>
        {status.text && (
          <span className={`text-sm ${status.state === 'sent' ? 'text-emerald-300' : 'text-rose-300'}`}>{status.text}</span>
        )}
      </div>
    </form>
  );
}

function DeveloperCard({ dev }) {
  const initials = dev.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const links = [
    dev.email && { label: dev.email, href: `mailto:${dev.email}` },
    dev.github && { label: 'GitHub', href: dev.github },
    dev.linkedin && { label: 'LinkedIn', href: dev.linkedin },
  ].filter(Boolean);
  return (
    <GlassCard className="!p-5 flex gap-4 items-start">
      <div className="h-12 w-12 flex-shrink-0 rounded-full bg-gradient-to-br from-cyan-500/30 to-purple-500/30 border border-white/15 flex items-center justify-center text-sm font-semibold text-white/90">
        {initials}
      </div>
      <div className="min-w-0">
        <div className="text-base font-semibold text-white">{dev.name}</div>
        <div className="text-xs text-white/55 mt-0.5">{dev.role}</div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {links.length > 0
            ? links.map(l => <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="text-cyan-300 hover:text-cyan-200 break-all">{l.label}</a>)
            : <span className="text-white/35 italic">Contact details coming soon</span>}
        </div>
      </div>
    </GlassCard>
  );
}

function ContactPage() {
  return (
    <>
      <PageHero
        badge="Get in touch"
        badgeIcon={<MessageIcon className="h-3.5 w-3.5" />}
        accent="emerald"
        title="Feedback & contact"
        subtitle="Tried the Diagnostic Studio, found a bug or have an idea? Tell us. Every message is read and helps improve the project."
      />

      <Section className="!pt-2">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <GlassCard className="lg:col-span-3 !p-6 sm:!p-8">
            <h2 className="text-xl font-semibold text-white mb-1">Send feedback</h2>
            <p className="text-sm text-white/55 mb-6">Only the message is required.</p>
            <FeedbackForm />
          </GlassCard>

          <div className="lg:col-span-2 flex flex-col gap-4">
            <h2 className="text-xl font-semibold text-white">The team</h2>
            {DEVELOPERS.map(dev => <DeveloperCard key={dev.name} dev={dev} />)}
            {(PROJECT_CONTACT.institution || PROJECT_CONTACT.email) && (
              <GlassCard className="!p-5 text-sm text-white/70">
                {PROJECT_CONTACT.institution && <div>{PROJECT_CONTACT.institution}</div>}
                {PROJECT_CONTACT.email && <a href={`mailto:${PROJECT_CONTACT.email}`} className="text-cyan-300">{PROJECT_CONTACT.email}</a>}
              </GlassCard>
            )}
            <GlassCard className="!p-5">
              <h3 className="text-sm font-semibold text-white mb-1.5">Please note</h3>
              <p className="text-xs text-white/60 leading-relaxed">
                This is a research and education project, not a medical device. We can't give medical advice or interpret personal EEG results. Please talk to a doctor about any health concerns.
              </p>
            </GlassCard>
          </div>
        </div>
      </Section>
    </>
  );
}

renderSitePage(ContactPage);
