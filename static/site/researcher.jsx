// ============================================================================
// USER DASHBOARD (role 'researcher': a student or researcher who is neither a
// doctor nor a patient). Their own EEG uploads, opened in the Launch Studio.
// ============================================================================

function ResearcherDashboard() {
  const [me, setMe] = useState(null);
  const [session, setSession] = useState(null);
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const [m, s] = await Promise.all([api('/api/auth/me'), api('/api/studio/session')]);
      setMe(m.user); setSession(s); setErr('');
    } catch (ex) { setErr(ex.message); }
  };
  useEffect(() => { load(); }, []);

  if (err && !session) return <DashboardFrame><RetryNotice error={err} onRetry={load} /></DashboardFrame>;
  if (!session) return <DashboardFrame><div className="text-white/70 animate-pulse">Loading your recordings…</div></DashboardFrame>;
  const recordings = session.sources.filter(s => s.source === 'recording');

  return (
    <DashboardFrame>
      <RetryNotice error={err} onRetry={load} />
      <Badge color="cyan">User</Badge>
      <h1 className="mt-3 text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-white">Welcome, {me.name}</h1>
      <div className="mt-2 text-sm text-white/70 flex flex-wrap gap-x-4">
        <span>{me.email}</span>
        {me.institution && <span>{me.institution}</span>}
      </div>

      <div className="mt-8">
        <StudioBanner title="Launch Studio" text="Explore the APAVA cohort and sample recordings, or upload your own EEG: a raw recording (EDF, BDF…) is converted to the model's 16-channel CSV for you.">
          <Button onClick={() => { window.location.href = '/studio?upload=1'; }}>Upload EEG data</Button>
          <Button variant="ghost" onClick={() => { window.location.href = '/studio'; }}><Sparkles className="h-4 w-4" />Open Launch Studio</Button>
        </StudioBanner>
      </div>

      <div className="mt-8 flex items-end justify-between gap-3">
        <h2 className="text-xl font-semibold text-white">My recordings <span className="text-white/65 font-normal text-base">({recordings.length})</span></h2>
      </div>
      <div className="mt-4">
        <MyRecordings recordings={recordings} onChanged={load}
          emptyText="No recordings yet. Upload a raw EEG file or a CSV in the Launch Studio; it will be listed here with its AI result." />
      </div>

      <p className="mt-6 text-xs text-white/65 leading-relaxed max-w-3xl">
        {DISCLAIMER} Your recordings are stored on this computer only, as the converted 16-channel signal; the original file is not kept. Only you can see them.
      </p>
    </DashboardFrame>
  );
}
