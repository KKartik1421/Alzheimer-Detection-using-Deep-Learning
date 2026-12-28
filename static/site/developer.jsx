// ============================================================================
// DEVELOPER DASHBOARD
// Doctors' suggestions (status + reply) · de-identified shared recordings ·
// account activity (who logged in, when, and for how long)
// ============================================================================

const ACTIVITY_ROLES = [
  { id: 'doctor', label: 'Doctors' },
  { id: 'patient', label: 'Patients' },
  { id: 'researcher', label: 'Users' },
  { id: 'developer', label: 'Developers' },
];

const formatUsage = (sec) => {
  if (sec === null || sec === undefined) return '–';
  if (sec < 60) return `${sec} s`;
  const m = Math.round(sec / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
};

function SessionEnd({ s }) {
  if (s.online) return <span className="text-emerald-300">Still logged in</span>;
  if (s.ended_by === 'logout') return <span>{formatDate(s.logout_at)}</span>;
  if (s.ended_by === 'new login') return <span>{formatDate(s.logout_at)} <span className="text-white/65">(another login on the same browser)</span></span>;
  if (s.ended_by === 'password changed') return <span>{formatDate(s.logout_at)} <span className="text-white/65">(the password was changed)</span></span>;
  if (s.ended_by === 'new access code') return <span>{formatDate(s.logout_at)} <span className="text-white/65">(the doctor made a new access code)</span></span>;
  return <span>{formatDate(s.last_seen_at)} <span className="text-white/65">(closed without logging out; last activity)</span></span>;
}

function PeopleStat({ label, value, onClick, active }) {
  return (
    <button onClick={onClick} title={`See ${label.toLowerCase()}: emails, logins and time used`}
      className={`text-left rounded-xl bg-black/50 border px-3 py-2.5 transition hover:border-cyan-400/60 hover:bg-cyan-500/10 ${active ? 'border-cyan-400/70 bg-cyan-500/10' : 'border-white/10'}`}>
      <div className="text-[11px] text-white/70 flex items-center gap-1">{label}<span className="text-cyan-300">›</span></div>
      <div className="text-base font-mono text-white">{value}</div>
    </button>
  );
}

function AccountRow({ a, role }) {
  const [open, setOpen] = useState(false);
  const last = a.last;
  return (
    <>
      <tr className="border-t border-white/5 align-top cursor-pointer hover:bg-white/[0.03]" onClick={() => setOpen(!open)}>
        <td className="px-4 py-3">
          {role === 'patient'
            ? <div className="font-mono text-cyan-300">{a.patient_code}</div>
            : <a href={`mailto:${a.email}`} onClick={e => e.stopPropagation()} className="text-cyan-300 hover:text-cyan-200">{a.email}</a>}
          <div className="text-xs text-white/65">
            {role === 'patient' ? (a.email ? `Contact: ${a.email}` : 'No contact saved') : a.name}
            {a.detail ? ` · ${a.detail}` : ''}
          </div>
        </td>
        <td className="px-4 py-3 whitespace-nowrap">
          {a.online ? <Badge color="emerald">Online now</Badge> : last ? <Badge color="gray">Offline</Badge> : <Badge color="gray">Never logged in</Badge>}
        </td>
        <td className="px-4 py-3 text-white/80 whitespace-nowrap">{last ? formatDate(last.login_at) : '–'}</td>
        <td className="px-4 py-3 text-white/80 min-w-[170px]">{last ? <SessionEnd s={last} /> : '–'}</td>
        <td className="px-4 py-3 font-mono text-white/80 whitespace-nowrap">{last ? formatUsage(last.active_seconds) : '–'}</td>
        <td className="px-4 py-3 font-mono text-white/80 whitespace-nowrap">{formatUsage(a.total_active_seconds)}</td>
        <td className="px-4 py-3 font-mono text-white/80">{a.login_count}</td>
        <td className="px-4 py-3 text-xs whitespace-nowrap">{a.login_count
          ? <button aria-expanded={open} onClick={e => { e.stopPropagation(); setOpen(!open); }} className="text-white/75 hover:text-white">{open ? 'Hide ▲' : 'History ▼'}</button> : ''}</td>
      </tr>
      {open && a.sessions.length > 0 && (
        <tr className="bg-white/[0.02]">
          <td colSpan={8} className="px-4 pb-4 pt-1">
            <div className="text-xs text-white/70 mb-2">Login history{a.login_count > a.sessions.length ? ` (latest ${a.sessions.length} of ${a.login_count})` : ''}</div>
            <table className="w-full text-xs">
              <thead><tr className="text-white/65 text-left">
                {['Logged in', 'Logged out', 'Time used', 'Logged in for'].map(h => <th key={h} className="py-1.5 pr-4 font-medium">{h}</th>)}
              </tr></thead>
              <tbody>
                {a.sessions.map((s, i) => (
                  <tr key={i} className="border-t border-white/5 text-white/80">
                    <td className="py-1.5 pr-4 whitespace-nowrap">{formatDate(s.login_at)}</td>
                    <td className="py-1.5 pr-4"><SessionEnd s={s} /></td>
                    <td className="py-1.5 pr-4 font-mono">{formatUsage(s.active_seconds)}</td>
                    <td className="py-1.5 pr-4 font-mono">{formatUsage(s.length_seconds)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </td>
        </tr>
      )}
    </>
  );
}

function AccountActivity({ role, onRole }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const load = async () => { try { setData(await api('/api/developer/activity')); setErr(''); } catch (ex) { setErr(ex.message); } };
  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, []);

  if (!data) return err ? <RetryNotice error={err} onRetry={load} /> : <div className="text-white/70 animate-pulse">Loading…</div>;
  const rows = data.accounts[role] || [];
  const roleLabel = ACTIVITY_ROLES.find(r => r.id === role).label.toLowerCase();

  return (
    <div className="space-y-4">
      <RetryNotice error={err} onRetry={load} />
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {ACTIVITY_ROLES.map(r => {
          const list = data.accounts[r.id] || [];
          const online = list.filter(a => a.online).length;
          return (
            <button key={r.id} onClick={() => onRole(r.id)} className={`rounded-full px-3 py-1.5 border ${role === r.id ? 'border-white/30 text-white bg-white/10' : 'border-white/10 text-white/70'}`}>
              {r.label} ({list.length}){online ? <span className="text-emerald-300"> · {online} online</span> : null}
            </button>
          );
        })}
        <Button variant="ghost" className="ml-auto !py-1.5 !text-xs" onClick={load}>Refresh</Button>
      </div>
      <p className="text-sm text-white/70 max-w-3xl">
        Every login is recorded. <span className="text-white/80">Time used</span> counts only the minutes a page of the app was open and in front of the person; idle time is left out.
        {role === 'patient' ? ' Patients have no email address: they are shown by their Patient ID and the contact their doctor saved.' : ''} Click a row for its login history.
      </p>
      {rows.length === 0
        ? <GlassCard className="!bg-black/85 text-sm text-white/70">No {roleLabel} yet.</GlassCard>
        : (
          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-black/70">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-white/70 text-left">
                  {[role === 'patient' ? 'Patient' : 'Email', 'Status', 'Last login', 'Last logout', 'Time used (last)', 'Total time used', 'Logins', ''].map(h =>
                    <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>)}
                </tr>
              </thead>
              <tbody>{rows.map(a => <AccountRow key={`${role}-${a.id}`} a={a} role={role} />)}</tbody>
            </table>
          </div>
        )}
    </div>
  );
}

const SUGGESTION_STATUS_COLORS = { 'Open': 'cyan', 'In progress': 'amber', 'Done': 'emerald', 'Declined': 'gray' };

function SuggestionItem({ suggestion, statuses, onSaved }) {
  const s = suggestion;
  const [status, setStatus] = useState(s.status);
  const [reply, setReply] = useState(s.developer_reply);
  const [msg, setMsg] = useState({ kind: '', text: '' });
  const dirty = status !== s.status || reply !== s.developer_reply;

  const save = async () => {
    try {
      setReply(reply.trim());
      await api(`/api/developer/suggestions/${s.id}`, { method: 'PUT', body: { status, developer_reply: reply.trim() } });
      setMsg({ kind: 'success', text: 'Saved. The doctor will see your reply.' });
      onSaved();
    } catch (ex) { setMsg({ kind: 'error', text: ex.message }); }
  };

  return (
    <GlassCard className="!bg-black/85 !p-5">
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <Badge color={SUGGESTION_STATUS_COLORS[s.status] || 'gray'}>{s.status}</Badge>
        <Badge color="gray">{s.category}</Badge>
        {s.related_evaluation_id && <Badge color="purple">Case #{s.related_evaluation_id}</Badge>}
        <span className="text-xs text-white/65 ml-auto">{formatDate(s.created_at)}</span>
      </div>
      <div className="text-base font-semibold text-white">{s.title}</div>
      <div className="text-sm text-white/80 mt-1 whitespace-pre-wrap">{s.body}</div>
      <div className="text-xs text-white/65 mt-2">
        From {s.doctor.name}{s.doctor.specialization ? ` · ${s.doctor.specialization}` : ''}{s.doctor.hospital ? ` · ${s.doctor.hospital}` : ''} ·{' '}
        <a href={`mailto:${s.doctor.email}`} className="text-cyan-300 hover:text-cyan-200">{s.doctor.email}</a>
      </div>
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-start">
        <select className={inputClass} value={status} onChange={e => { setStatus(e.target.value); setMsg({ kind: '', text: '' }); }} aria-label="Status">
          {statuses.map(st => <option key={st}>{st}</option>)}
        </select>
        <TextArea className="sm:col-span-3 !min-h-[48px]" rows={2} maxLength={6000} aria-label="Reply to the doctor" value={reply} onChange={e => { setReply(e.target.value); setMsg({ kind: '', text: '' }); }} placeholder="Reply to the doctor…" />
      </div>
      <div className="mt-3 flex items-center gap-3">
        <Button onClick={save} disabled={!dirty}>Save reply</Button>
        {msg.text && <span className={`text-sm ${msg.kind === 'error' ? 'text-rose-300' : 'text-emerald-300'}`}>{msg.text}</span>}
      </div>
    </GlassCard>
  );
}

function exportCasesCsv(cases) {
  const cols = ['id', 'shared_at', 'age', 'sex', 'prob_ad', 'prob_control', 'votes_ad', 'votes_control', 'evaluated_clips',
    'avg_tar', 'slowing_index', 'dominant_frequency_hz', 'diagnosis', 'share_note', 'doctor_name', 'doctor_hospital'];
  const esc = (v) => {
    const t = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const csv = [cols.join(','), ...cases.map(c => cols.map(k => esc(c[k])).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'shared_cases.csv'; a.click();
  URL.revokeObjectURL(url);
}

function SharedCases({ cases }) {
  if (cases.length === 0) {
    return <GlassCard className="!bg-black/85 text-sm text-white/70">No recordings have been shared yet. Doctors can share a de-identified recording from any report, with the patient's consent.</GlassCard>;
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-white/70 max-w-2xl">De-identified: no patient names, IDs, contact details or original file names. Use these recordings to test the model against the doctor's diagnosis.</p>
        <Button variant="ghost" onClick={() => exportCasesCsv(cases)}>Export table as CSV</Button>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-black/70">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-white/70 text-left">
              {['Case', 'Shared', 'Age / sex', 'AI P(AD)', 'Votes AD/HC', 'TAR', "Doctor's diagnosis", 'Note', 'Doctor', ''].map(h =>
                <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {cases.map(c => (
              <tr key={c.id} className="border-t border-white/5 align-top">
                <td className="px-4 py-3 font-mono text-cyan-300">#{c.id}</td>
                <td className="px-4 py-3 text-white/75 whitespace-nowrap">{formatDate(c.shared_at, false)}</td>
                <td className="px-4 py-3 text-white/80 whitespace-nowrap">{c.age ?? '–'} / {c.sex || '–'}</td>
                <td className="px-4 py-3 font-mono whitespace-nowrap" style={{ color: VERDICT_TEXT_COLOR[verdictOf(c.prob_ad)] }}>{pct(c.prob_ad)}{verdictOf(c.prob_ad) === 'uncertain' && <div className="text-[11px] font-sans">Uncertain</div>}</td>
                <td className="px-4 py-3 font-mono text-white/80">{c.votes_ad}/{c.votes_control}</td>
                <td className="px-4 py-3 font-mono text-white/80">{c.avg_tar ?? '–'}</td>
                <td className="px-4 py-3 text-white/80 min-w-[180px]">{c.diagnosis || <span className="text-white/65">Not written</span>}</td>
                <td className="px-4 py-3 text-white/75 min-w-[160px]">{c.share_note || '–'}</td>
                <td className="px-4 py-3 text-white/75 whitespace-nowrap">{c.doctor_name}{c.doctor_hospital ? <div className="text-xs text-white/65">{c.doctor_hospital}</div> : null}</td>
                <td className="px-4 py-3">
                  <a href={`/api/developer/cases/${c.id}/download`} className="text-xs rounded-full border border-cyan-400/40 px-3 py-1.5 text-cyan-200 hover:bg-cyan-500/15 whitespace-nowrap">
                    Download .{c.file_type}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DeveloperDashboard() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState('suggestions');
  const [filter, setFilter] = useState('active');
  const [activityRole, setActivityRole] = useState('doctor');
  const showPeople = (role) => { setActivityRole(role); setTab('activity'); };

  const load = async () => { try { setData(await api('/api/developer/overview')); setErr(''); } catch (ex) { setErr(ex.message); } };
  useEffect(() => { load(); }, []);

  if (err && !data) return <DashboardFrame><RetryNotice error={err} onRetry={load} /></DashboardFrame>;
  if (!data) return <DashboardFrame><div className="text-white/70 animate-pulse">Loading…</div></DashboardFrame>;

  const suggestions = data.suggestions.filter(s => filter === 'all' || ['Open', 'In progress'].includes(s.status));

  return (
    <DashboardFrame>
      <RetryNotice error={err} onRetry={load} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge color="purple">Developer</Badge>
          <h1 className="mt-3 text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-white">Developer console</h1>
          <div className="mt-2 text-sm text-white/70">Logged in as {data.developer.name}</div>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          <PeopleStat label="Doctors" value={data.stats.doctors} onClick={() => showPeople('doctor')} active={tab === 'activity' && activityRole === 'doctor'} />
          <PeopleStat label="Patients" value={data.stats.patients} onClick={() => showPeople('patient')} active={tab === 'activity' && activityRole === 'patient'} />
          <PeopleStat label="Users" value={data.stats.users} onClick={() => showPeople('researcher')} active={tab === 'activity' && activityRole === 'researcher'} />
          <Stat label="Reports" value={data.stats.evaluations} />
          <Stat label="Shared" value={data.stats.shared} accent="text-purple-300" />
          <Stat label="Open suggestions" value={data.stats.open_suggestions} accent="text-cyan-300" />
        </div>
      </div>

      <div className="mt-8">
        <Tabs active={tab} onChange={setTab} tabs={[
          { id: 'suggestions', label: 'Doctor suggestions', count: data.stats.open_suggestions },
          { id: 'cases', label: `Shared recordings (${data.shared_cases.length})` },
          { id: 'activity', label: 'Accounts & activity' },
        ]} />
      </div>

      <div className="mt-6">
        {tab === 'suggestions' && (
          <div className="space-y-4">
            <div className="flex gap-2 text-xs">
              {[['active', 'Open & in progress'], ['all', 'All']].map(([id, label]) => (
                <button key={id} onClick={() => setFilter(id)} className={`rounded-full px-3 py-1.5 border ${filter === id ? 'border-white/30 text-white bg-white/10' : 'border-white/10 text-white/70'}`}>{label}</button>
              ))}
            </div>
            {suggestions.length === 0 && <GlassCard className="!bg-black/85 text-sm text-white/70">Nothing here. Doctors' suggestions will appear in this list.</GlassCard>}
            {suggestions.map(s => <SuggestionItem key={s.id} suggestion={s} statuses={data.statuses} onSaved={load} />)}
          </div>
        )}
        {tab === 'cases' && <SharedCases cases={data.shared_cases} />}
        {tab === 'activity' && <AccountActivity role={activityRole} onRole={setActivityRole} />}
      </div>
    </DashboardFrame>
  );
}
