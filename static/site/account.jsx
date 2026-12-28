// ============================================================================
// PASSWORD & ACCOUNT: change the password and create a recovery code (doctors,
// users and developers). Patients use an access code from their doctor instead.
// ============================================================================

function ChangePassword({ email }) {
  const [f, setF] = useState({ current_password: '', new_password: '', again: '' });
  const [msg, setMsg] = useState({ kind: '', text: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setMsg({ kind: '', text: '' }); };

  const submit = async (e) => {
    e.preventDefault();
    if (f.new_password !== f.again) { setMsg({ kind: 'error', text: 'The two new passwords are not the same.' }); return; }
    setBusy(true);
    try {
      await api('/api/auth/change-password', { method: 'POST', body: { current_password: f.current_password, new_password: f.new_password } });
      setF({ current_password: '', new_password: '', again: '' });
      setMsg({ kind: 'success', text: 'Password changed. Any other device that was logged in is now logged out.' });
    } catch (ex) { setMsg({ kind: 'error', text: ex.message }); }
    setBusy(false);
  };

  return (
    <GlassCard className="!bg-black/80">
      <h2 className="text-lg font-semibold text-white">Change password</h2>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
        <Field label="Current password"><TextInput type="password" value={f.current_password} onChange={set('current_password')} autoComplete="current-password" required /></Field>
        <Field label="New password" hint="(at least 8 characters)"><TextInput type="password" minLength={8} value={f.new_password} onChange={set('new_password')} autoComplete="new-password" required /></Field>
        <Field label="New password again"><TextInput type="password" value={f.again} onChange={set('again')} autoComplete="new-password" required /></Field>
        {msg.text && <Alert kind={msg.kind}>{msg.text}</Alert>}
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</Button>
      </form>
    </GlassCard>
  );
}

function RecoveryCodeCard({ hasCode }) {
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [exists, setExists] = useState(hasCode);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      setCode((await api('/api/auth/recovery-code', { method: 'POST', body: { current_password: password } })).recovery_code);
      setExists(true);
      setPassword('');
    } catch (ex) { setErr(ex.message); }
    setBusy(false);
  };

  return (
    <GlassCard className="!bg-black/80">
      <h2 className="text-lg font-semibold text-white">Recovery code</h2>
      <p className="mt-2 text-sm text-white/75 leading-relaxed">If you forget your password, this code lets you set a new one from the login page. It works once.</p>
      <div className="mt-4">
        {code ? <RecoveryCode code={code} onDone={() => setCode('')} doneLabel="I have saved it" /> : (
          <form onSubmit={submit} className="space-y-4">
            {exists
              ? <Alert kind="info">You have a recovery code. Creating a new one makes the old one stop working.</Alert>
              : <Alert kind="warning">You don't have a recovery code yet. Without one, a forgotten password can only be reset by the person who runs this app.</Alert>}
            <Field label="Your password"><TextInput type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required /></Field>
            <Alert>{err}</Alert>
            <Button type="submit" disabled={busy}>{busy ? 'Please wait…' : exists ? 'Create a new code' : 'Create a recovery code'}</Button>
          </form>
        )}
      </div>
    </GlassCard>
  );
}

function AccountPage() {
  const [me, setMe] = useState(null);
  const [err, setErr] = useState('');
  const load = async () => {
    try {
      const m = await api('/api/auth/me');
      if (!m.role) window.location.href = '/login?next=/account';
      else { setMe(m); setErr(''); }
    } catch (ex) { setErr(ex.message); }
  };
  useEffect(() => { load(); }, []);

  return (
    <DashboardFrame>
      <div className="max-w-xl mx-auto space-y-5">
        <div>
          <h1 className="text-4xl sm:text-5xl font-normal tracking-[-0.04em] text-white">Password & account</h1>
          {me && <p className="mt-3 text-sm text-white/75">{me.user.name}{me.user.email ? ` · ${me.user.email}` : ''}</p>}
        </div>
        <RetryNotice error={err} onRetry={load} />
        {!me && !err && <div className="text-white/70 animate-pulse">Loading…</div>}
        {me && me.role === 'patient' && <Alert kind="info">You log in with an access code instead of a password. To change it, or if you lost it, ask your doctor for a new access code.</Alert>}
        {me && me.role !== 'patient' && <><ChangePassword email={me.user.email} /><RecoveryCodeCard hasCode={me.user.has_recovery_code} /></>}
      </div>
    </DashboardFrame>
  );
}

renderSitePage(AccountPage);
