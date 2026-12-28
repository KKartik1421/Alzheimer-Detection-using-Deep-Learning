// ============================================================================
// LOGIN PAGE: doctor (log in / sign up), patient or user (asked first:
// patient = doctor reg. no. + Patient ID + access code; user = a student or
// researcher with an email account) and developer (sign up with the developer key).
// ?next=/path sends the person back to where they came from (e.g. the Studio).
// ============================================================================

const LOGIN_ROLES = [
  { id: 'doctor', label: 'Doctor', icon: <Activity className="h-4 w-4" />, blurb: 'Upload patients\' EEG recordings, explore them in the Launch Studio, write reports and stay in touch with patients and developers.' },
  { id: 'patient', label: 'Patient / User', icon: <CircleUserRound className="h-4 w-4" />, blurb: 'Patients see the reports their doctor released and explore their EEG in the Launch Studio. Users (students, researchers) analyse their own EEG files in the Launch Studio.' },
  { id: 'developer', label: 'Developer', icon: <Layers className="h-4 w-4" />, blurb: 'Read and answer doctors\' suggestions, and access de-identified recordings shared for improving the model.' },
];

// Only same-site paths, never another site
const nextPath = () => {
  const next = new URLSearchParams(window.location.search).get('next') || '';
  try {
    const url = new URL(next, window.location.origin);
    if (next.startsWith('/') && url.origin === window.location.origin) return url.pathname + url.search + url.hash;
  } catch (e) { /* not an address */ }
  return '/dashboard';
};
const goNext = () => { window.location.href = nextPath(); };

// Forgotten password: email + recovery code set a new one, then a new code is shown
function ForgotPassword({ role, email, onBack }) {
  const [f, setF] = useState({ email, recovery_code: '', new_password: '', again: '' });
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (f.new_password !== f.again) { setErr('The two new passwords are not the same.'); return; }
    setBusy(true); setErr('');
    try {
      const d = await api('/api/auth/reset-password', { method: 'POST', body: { role, email: f.email, recovery_code: f.recovery_code, new_password: f.new_password } });
      setCode(d.recovery_code);
    } catch (ex) { setErr(ex.message); setBusy(false); }
  };

  if (code) {
    return (
      <div className="space-y-4">
        <Alert kind="success">Your password is changed and you are logged in. Your old recovery code is used up; this is your new one.</Alert>
        <RecoveryCode code={code} onDone={goNext} doneLabel="I have saved it, continue" />
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="text-base font-semibold text-white">Set a new password</div>
      <Field label="Email"><TextInput type="email" value={f.email} onChange={set('email')} autoComplete="username" required /></Field>
      <Field label="Recovery code" hint="(shown when you signed up)"><TextInput value={f.recovery_code} onChange={set('recovery_code')} placeholder="XXXX-XXXX-XXXX" autoComplete="off" required /></Field>
      <Field label="New password" hint="(at least 8 characters)"><TextInput type="password" minLength={8} value={f.new_password} onChange={set('new_password')} autoComplete="new-password" required /></Field>
      <Field label="New password again"><TextInput type="password" value={f.again} onChange={set('again')} autoComplete="new-password" required /></Field>
      <Alert>{err}</Alert>
      <Button type="submit" disabled={busy} className="w-full">{busy ? 'Please wait…' : 'Set new password'}</Button>
      <p className="text-xs text-white/70 text-center leading-relaxed">No recovery code? The person who runs this app can set a new password with reset_password.py.</p>
      <div className="text-center text-sm"><button type="button" onClick={onBack} className="text-cyan-300 hover:text-cyan-200">Back to log in</button></div>
    </form>
  );
}

const ForgotLink = ({ onClick }) => (
  <div className="!mt-2 text-right"><button type="button" onClick={onClick} className="text-xs text-cyan-300 hover:text-cyan-200">Forgot password?</button></div>
);

function DoctorAuth() {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '', registration_no: '', specialization: '', hospital: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      if (mode === 'login') await api('/api/auth/login', { method: 'POST', body: { role: 'doctor', email: f.email, password: f.password } });
      else { setCode((await api('/api/auth/doctor/register', { method: 'POST', body: f })).recovery_code); return; }
      goNext();
    } catch (ex) { setErr(ex.message); setBusy(false); }
  };

  if (code) return <RecoveryCode code={code} onDone={goNext} doneLabel="I have saved it, continue" />;
  if (mode === 'forgot') return <ForgotPassword role="doctor" email={f.email} onBack={() => setMode('login')} />;
  return (
    <form onSubmit={submit} className="space-y-4">
      {mode === 'register' && (
        <>
          <Field label="Full name"><TextInput value={f.name} onChange={set('name')} placeholder="Dr. Jane Smith" required /></Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Medical registration no."><TextInput value={f.registration_no} onChange={set('registration_no')} placeholder="e.g. MCI-123456" required /></Field>
            <Field label="Specialization" hint="(optional)"><TextInput value={f.specialization} onChange={set('specialization')} placeholder="Neurology" /></Field>
          </div>
          <Field label="Hospital / clinic" hint="(optional)"><TextInput value={f.hospital} onChange={set('hospital')} /></Field>
        </>
      )}
      <Field label="Email"><TextInput type="email" value={f.email} onChange={set('email')} autoComplete="username" required /></Field>
      <Field label="Password" hint={mode === 'register' ? '(at least 8 characters)' : ''}>
        <TextInput type="password" value={f.password} onChange={set('password')} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} required />
      </Field>
      {mode === 'login' && <ForgotLink onClick={() => { setMode('forgot'); setErr(''); }} />}
      <Alert>{err}</Alert>
      <Button type="submit" disabled={busy} className="w-full">{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create doctor account'}</Button>
      <div className="text-center text-sm text-white/70">
        {mode === 'login' ? 'New here? ' : 'Already have an account? '}
        <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }} className="text-cyan-300 hover:text-cyan-200">
          {mode === 'login' ? 'Create a doctor account' : 'Log in'}
        </button>
      </div>
    </form>
  );
}

function PatientAuth() {
  const [f, setF] = useState({ registration_no: '', patient_code: '', access_code: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await api('/api/auth/patient/login', { method: 'POST', body: f });
      goNext();
    } catch (ex) { setErr(ex.message); setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Alert kind="info">Your doctor gives you these three details when they create your record.</Alert>
      <Field label="Your doctor's registration number"><TextInput value={f.registration_no} onChange={set('registration_no')} placeholder="e.g. MCI-123456" required /></Field>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Patient ID"><TextInput value={f.patient_code} onChange={set('patient_code')} placeholder="P-XXXXXX" required /></Field>
        <Field label="Access code"><TextInput type="password" value={f.access_code} onChange={set('access_code')} placeholder="6 characters" autoComplete="off" required /></Field>
      </div>
      <Alert>{err}</Alert>
      <Button type="submit" variant="success" disabled={busy} className="w-full">{busy ? 'Checking…' : 'View my report'}</Button>
      <p className="text-xs text-white/65 text-center">Lost your access code? Ask your doctor to generate a new one.</p>
    </form>
  );
}

function UserAuth() {
  const params = new URLSearchParams(window.location.search);
  const [mode, setMode] = useState(params.get('mode') === 'register' ? 'register' : 'login');
  const [f, setF] = useState({ name: '', email: '', password: '', institution: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      if (mode === 'login') await api('/api/auth/login', { method: 'POST', body: { role: 'researcher', email: f.email, password: f.password } });
      else { setCode((await api('/api/auth/user/register', { method: 'POST', body: f })).recovery_code); return; }
      goNext();
    } catch (ex) { setErr(ex.message); setBusy(false); }
  };

  if (code) return <RecoveryCode code={code} onDone={goNext} doneLabel="I have saved it, continue" />;
  if (mode === 'forgot') return <ForgotPassword role="researcher" email={f.email} onBack={() => setMode('login')} />;
  return (
    <form onSubmit={submit} className="space-y-4">
      {mode === 'register' && (
        <>
          <Field label="Full name"><TextInput value={f.name} onChange={set('name')} required /></Field>
          <Field label="University / institution" hint="(optional)"><TextInput value={f.institution} onChange={set('institution')} placeholder="e.g. your university or lab" /></Field>
        </>
      )}
      <Field label="Email"><TextInput type="email" value={f.email} onChange={set('email')} autoComplete="username" required /></Field>
      <Field label="Password" hint={mode === 'register' ? '(at least 8 characters)' : ''}>
        <TextInput type="password" value={f.password} onChange={set('password')} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} required />
      </Field>
      {mode === 'login' && <ForgotLink onClick={() => { setMode('forgot'); setErr(''); }} />}
      <Alert>{err}</Alert>
      <Button type="submit" disabled={busy} className="w-full">{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create user account'}</Button>
      <div className="text-center text-sm text-white/70">
        {mode === 'login' ? 'New here? ' : 'Already have an account? '}
        <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }} className="text-cyan-300 hover:text-cyan-200">
          {mode === 'login' ? 'Create a free user account' : 'Log in'}
        </button>
      </div>
    </form>
  );
}

// Patient / User: ask who they are first
const WHO_OPTIONS = [
  { id: 'patient', title: "I'm a patient", text: 'My doctor gave me a Patient ID and an access code. See my reports, prescriptions and EEG.', color: 'emerald' },
  { id: 'user', title: "I'm a user", text: 'Student or researcher. Upload my own EEG files (raw or CSV) and analyse them in the Launch Studio.', color: 'cyan' },
];

function PatientOrUserAuth({ who, onChoose }) {
  if (!who) {
    return (
      <div className="space-y-3">
        <div className="text-sm font-medium text-white">Are you a patient or a user?</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {WHO_OPTIONS.map(o => (
            <button key={o.id} type="button" onClick={() => onChoose(o.id)}
              className={`text-left rounded-2xl border px-4 py-4 transition border-white/12 bg-black/50 hover:bg-white/[0.04] ${o.color === 'emerald' ? 'hover:border-emerald-400/50' : 'hover:border-cyan-400/50'}`}>
              <div className={`text-sm font-semibold ${o.color === 'emerald' ? 'text-emerald-200' : 'text-cyan-200'}`}>{o.title}</div>
              <div className="mt-1.5 text-xs text-white/70 leading-relaxed">{o.text}</div>
            </button>
          ))}
        </div>
      </div>
    );
  }
  const option = WHO_OPTIONS.find(o => o.id === who);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5">
        <span className="text-sm text-white">{option.title}</span>
        <button type="button" onClick={() => onChoose(null)} className="text-xs text-cyan-300 hover:text-cyan-200">Change</button>
      </div>
      {who === 'patient' ? <PatientAuth key="patient" /> : <UserAuth key="user" />}
    </div>
  );
}

function DeveloperAuth() {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '', developer_key: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      if (mode === 'login') await api('/api/auth/login', { method: 'POST', body: { role: 'developer', email: f.email, password: f.password } });
      else { setCode((await api('/api/auth/developer/register', { method: 'POST', body: f })).recovery_code); return; }
      goNext();
    } catch (ex) { setErr(ex.message); setBusy(false); }
  };

  if (code) return <RecoveryCode code={code} onDone={goNext} doneLabel="I have saved it, continue" />;
  if (mode === 'forgot') return <ForgotPassword role="developer" email={f.email} onBack={() => setMode('login')} />;
  return (
    <form onSubmit={submit} className="space-y-4">
      {mode === 'register' && (
        <>
          <Field label="Full name"><TextInput value={f.name} onChange={set('name')} required /></Field>
          <Field label="Developer key" hint="(from instance/developer_key.txt on the server)">
            <TextInput value={f.developer_key} onChange={set('developer_key')} placeholder="DEV-…" autoComplete="off" required />
          </Field>
        </>
      )}
      <Field label="Email"><TextInput type="email" value={f.email} onChange={set('email')} autoComplete="username" required /></Field>
      <Field label="Password" hint={mode === 'register' ? '(at least 8 characters)' : ''}>
        <TextInput type="password" value={f.password} onChange={set('password')} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} required />
      </Field>
      {mode === 'login' && <ForgotLink onClick={() => { setMode('forgot'); setErr(''); }} />}
      <Alert>{err}</Alert>
      <Button type="submit" disabled={busy} className="w-full">{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create developer account'}</Button>
      <div className="text-center text-sm text-white/70">
        {mode === 'login' ? 'First time? ' : 'Already have an account? '}
        <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }} className="text-cyan-300 hover:text-cyan-200">
          {mode === 'login' ? 'Sign up with the developer key' : 'Log in'}
        </button>
      </div>
    </form>
  );
}

function LoginPage() {
  const params = new URLSearchParams(window.location.search);
  const initial = params.get('role');
  // ?role=user opens Patient / User with "user" already chosen
  const [role, setRole] = useState(initial === 'user' ? 'patient' : LOGIN_ROLES.some(r => r.id === initial) ? initial : 'doctor');
  const [who, setWho] = useState(initial === 'user' ? 'user' : null);
  const [me, setMe] = useState(null);

  useEffect(() => { fetch('/api/auth/me').then(r => r.json()).then(setMe).catch(() => {}); }, []);

  const updateUrl = (roleParam) => {
    const q = new URLSearchParams(window.location.search);
    q.set('role', roleParam);
    q.delete('mode');
    window.history.replaceState(null, '', `/login?${q.toString()}`);
  };
  const choose = (id) => {
    setRole(id);
    if (id !== 'patient') setWho(null);
    updateUrl(id);
  };
  const chooseWho = (w) => {
    setWho(w);
    updateUrl(w === 'user' ? 'user' : 'patient');
  };
  const info = LOGIN_ROLES.find(r => r.id === role);

  return (
    <DashboardFrame>
      <div className="max-w-xl mx-auto">
        <h1 className="text-4xl sm:text-5xl font-normal tracking-[-0.04em] text-white">Log in</h1>
        <p className="mt-3 text-sm text-white/75">Choose how you use the platform.</p>

        {me && me.role && (
          <div className="mt-6">
            <Alert kind="info">
              You're already logged in as <b>{me.user.name}</b>. <a href={nextPath()} className="underline">{nextPath() === '/dashboard' ? 'Open your dashboard' : 'Continue'}</a>.
            </Alert>
          </div>
        )}

        <div className="mt-6 grid grid-cols-3 gap-2">
          {LOGIN_ROLES.map(r => (
            <button
              key={r.id}
              onClick={() => choose(r.id)}
              className={`rounded-2xl border px-3 py-3 text-sm font-medium flex items-center justify-center gap-2 transition ${
                role === r.id ? 'border-cyan-400/60 bg-cyan-500/15 text-white' : 'border-white/10 bg-black/40 text-white/70 hover:text-white'
              }`}
            >{r.icon}{r.label}</button>
          ))}
        </div>

        <GlassCard className="mt-4 !bg-black/70 backdrop-blur-md !p-6 sm:!p-8">
          <p className="text-sm text-white/75 mb-6">{info.blurb}</p>
          {role === 'doctor' && <DoctorAuth key="doctor" />}
          {role === 'patient' && <PatientOrUserAuth who={who} onChoose={chooseWho} />}
          {role === 'developer' && <DeveloperAuth key="developer" />}
        </GlassCard>

        <p className="mt-6 text-xs text-white/65 leading-relaxed">
          Local demonstration system. Data is stored on this computer only. Passwords and access codes are stored as secure hashes. This is not a certified medical records system.
        </p>
      </div>
    </DashboardFrame>
  );
}

renderSitePage(LoginPage);
