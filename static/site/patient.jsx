// ============================================================================
// PATIENT DASHBOARD
// Which doctor evaluated me · released reports (diagnosis, remarks, generated
// and handwritten prescription, original EEG signals, documents) ·
// the Launch Studio (my released recordings and files I upload myself) ·
// messages with my doctor
// ============================================================================

function PatientReport({ report, doctor, patient }) {
  const r = report;
  const sheetRef = useRef(null);
  const [showSignal, setShowSignal] = useState(false);
  const handwritten = (r.attachments || []).filter(a => a.kind === 'prescription');
  const documents = (r.attachments || []).filter(a => a.kind !== 'prescription');
  const hasGenerated = (r.medicines && r.medicines.length > 0) || r.prescription || r.follow_up;
  const rec = r.recording || {};

  return (
    <GlassCard className="!bg-black/85">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <div className="text-xs text-white/65">EEG report · uploaded {formatDate(r.created_at, false)}</div>
          <div className="text-sm text-white/80 mt-1">Reviewed by <b className="text-white">{doctor.name}</b> on {formatDate(r.released_at, false)}</div>
        </div>
        <Badge color="emerald">Released by your doctor</Badge>
      </div>

      {/* 1. Final result */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-cyan-300/80 mb-1.5">Doctor's diagnosis</div>
            <div className="text-base text-white whitespace-pre-wrap">{r.diagnosis}</div>
          </div>
          {r.prescription && (
            <div>
              <div className="text-xs uppercase tracking-wider text-cyan-300/80 mb-1.5">Doctor's remarks & advice</div>
              <div className="rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white/85 whitespace-pre-wrap">{r.prescription}</div>
            </div>
          )}
          {r.follow_up && <div className="text-sm text-white/80"><span className="text-white/70">Next visit:</span> <b>{formatDate(r.follow_up, false)}</b></div>}
        </div>
        <div className="space-y-3">
          <div className="text-xs uppercase tracking-wider text-white/65">Supporting AI screening result</div>
          <RiskBar probAd={r.prob_ad} />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Recording analysed" value={`${r.evaluated_clips} × 1-second clips`} />
            <Stat label="Theta/alpha ratio" value={r.avg_tar ?? '–'} />
          </div>
          <p className="text-[11px] text-white/65 leading-relaxed">
            {DISCLAIMER} Your doctor's diagnosis above takes into account your examination, history and other tests. Please ask your doctor if anything is unclear.
          </p>
        </div>
      </div>

      {/* 2. Prescription: handwritten copy and/or generated sheet */}
      <div className="mt-6 border-t border-white/10 pt-5 space-y-4">
        <div className="text-xs uppercase tracking-wider text-cyan-300/80">Your prescription</div>
        {handwritten.length > 0 && (
          <div>
            <div className="text-sm text-white/80 mb-2">Prescription written by your doctor</div>
            <AttachmentGallery attachments={handwritten} />
          </div>
        )}
        {hasGenerated ? (
          <div>
            {handwritten.length > 0 && <div className="text-sm text-white/80 mb-2">Typed copy</div>}
            <PrescriptionSheet doctor={doctor} patient={patient} report={r} sheetRef={sheetRef} />
            <div className="mt-3 flex justify-end">
              <Button variant="ghost" onClick={() => printElement(sheetRef.current, `Prescription ${patient.name}`)}>Print / save as PDF</Button>
            </div>
          </div>
        ) : handwritten.length === 0 && (
          <div className="text-sm text-white/65">Your doctor has not added a prescription to this report.</div>
        )}
      </div>

      {/* 3. Original EEG recording and documents */}
      <div className="mt-6 border-t border-white/10 pt-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-wider text-cyan-300/80">Your EEG recording</div>
            <div className="text-xs text-white/70 mt-1">
              {formatDuration(rec.duration_s)} of brain activity from 16 electrodes{rec.source_format ? ` · ${rec.source_format}` : ''}.
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button className="!py-1.5 text-xs" onClick={() => { window.location.href = studioUrl('evaluation', r.id); }}><Sparkles className="h-4 w-4" />Open in Launch Studio</Button>
            <Button variant="ghost" className="!py-1.5 text-xs" onClick={() => setShowSignal(!showSignal)}><Activity className="h-4 w-4" />{showSignal ? 'Hide signals' : 'View my EEG signals'}</Button>
            <a href={`/api/studio/csv?source=evaluation&id=${r.id}`} className="rounded-full px-4 py-1.5 text-xs font-medium border transition border-white/15 text-white/80 hover:text-white hover:border-white/30 flex items-center">Download as CSV</a>
          </div>
        </div>
        {showSignal && (
          <>
            <EEGViewer url={`/api/patient/reports/${r.id}/signal`} />
            <p className="text-[11px] text-white/65 leading-relaxed">
              Each line is one electrode on your scalp (Fp = front, F = frontal, T = temporal, C = central, P = parietal, O = back of the head; odd numbers left, even numbers right).
              Signals are shown after the standard clean-up (filtered 0.5–45 Hz). Only your doctor can interpret them; ask them about anything you see.
            </p>
          </>
        )}
        {documents.length > 0 && (
          <div className="pt-2">
            <div className="text-sm text-white/80 mb-2">Documents from your doctor</div>
            <AttachmentGallery attachments={documents} />
          </div>
        )}
      </div>
    </GlassCard>
  );
}

function PatientDashboard() {
  const [data, setData] = useState(null);
  const [uploads, setUploads] = useState([]);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState('reports');

  const loadUploads = async () => {
    try { setUploads((await api('/api/studio/session')).sources.filter(s => s.source === 'recording')); } catch (ex) { /* list stays empty */ }
  };
  const load = async () => {
    try { setData(await api('/api/patient/overview')); setErr(''); } catch (ex) { setErr(ex.message); }
    loadUploads();
  };
  useEffect(() => { load(); }, []);

  if (err && !data) return <DashboardFrame><RetryNotice error={err} onRetry={load} /></DashboardFrame>;
  if (!data) return <DashboardFrame><div className="text-white/70 animate-pulse">Loading your reports…</div></DashboardFrame>;
  const { patient, doctor, reports, messages, pending_reports, doctor_removed } = data;

  return (
    <DashboardFrame>
      <RetryNotice error={err} onRetry={load} />
      <Badge color="emerald">Patient</Badge>
      <h1 className="mt-3 text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-white">Hello, {patient.name}</h1>
      <div className="mt-2 text-sm text-white/70">Patient ID <span className="font-mono text-white/80">{patient.patient_code}</span></div>

      {/* Doctor identity */}
      <GlassCard className="mt-8 !bg-black/85">
        <div className="flex flex-wrap items-center gap-5">
          <div className="h-14 w-14 rounded-full bg-gradient-to-br from-cyan-500/30 to-emerald-500/30 border border-white/15 flex items-center justify-center">
            <Activity className="h-6 w-6 text-cyan-200" />
          </div>
          <div className="flex-1 min-w-[200px]">
            <div className="text-xs text-white/65">Your evaluating doctor</div>
            <div className="text-xl font-semibold text-white">{doctor.name}</div>
            <div className="text-sm text-white/75 flex flex-wrap gap-x-4 mt-0.5">
              <span>Registration no. <span className="font-mono text-white/85">{doctor.registration_no}</span></span>
              {doctor.specialization && <span>{doctor.specialization}</span>}
              {doctor.hospital && <span>{doctor.hospital}</span>}
            </div>
          </div>
          {!doctor_removed && <Button variant="ghost" onClick={() => setTab('messages')}><MessageIcon className="h-4 w-4" />Message your doctor</Button>}
        </div>
      </GlassCard>
      {doctor_removed && (
        <div className="mt-4">
          <Alert kind="info">{doctor.name} has closed this record on their account. Your released reports, EEG recordings and prescriptions stay here for you to view, print or save. Messages can no longer be sent here; please contact the clinic directly.</Alert>
        </div>
      )}

      <div className="mt-4">
        <StudioBanner title="Launch Studio" text={reports.length
          ? 'See your EEG the way your doctor does: the live 16-channel signal, the AI result and the brain map. You can also analyse EEG files you have.'
          : "Analyse an EEG file you have (a raw recording or a CSV). Your doctor's reports will also open here once released."}>
          {reports.length > 0 && <Button onClick={() => { window.location.href = studioUrl('evaluation', reports[0].id); }}><Sparkles className="h-4 w-4" />Open my latest EEG</Button>}
          <Button variant="ghost" onClick={() => { window.location.href = '/studio?upload=1'; }}>Upload an EEG file</Button>
        </StudioBanner>
      </div>

      <div className="mt-8">
        <Tabs active={tab} onChange={setTab} tabs={[
          { id: 'reports', label: `My reports (${reports.length})` },
          { id: 'uploads', label: `My uploads (${uploads.length})` },
          { id: 'messages', label: 'Messages' },
        ]} />
      </div>

      <div className="mt-6 space-y-4">
        {tab === 'reports' && (
          <>
            {pending_reports > 0 && (
              <Alert kind="info">
                Your doctor is still reviewing {pending_reports} recording{pending_reports > 1 ? 's' : ''}. It will appear here once they release the report.
              </Alert>
            )}
            {reports.length === 0 && pending_reports === 0 && (
              <GlassCard className="!bg-black/85 text-sm text-white/70">No reports yet. Your doctor will release your report here after your EEG has been reviewed.</GlassCard>
            )}
            <ResultsChart evaluations={reports} />
            {reports.map(r => <PatientReport key={r.id} report={r} doctor={doctor} patient={patient} />)}
          </>
        )}
        {tab === 'uploads' && (
          <>
            <p className="text-xs text-white/65">EEG files you uploaded yourself in the Launch Studio. Only you can see them; they are not added to your medical record. Share anything important with your doctor.</p>
            <MyRecordings recordings={uploads} onChanged={loadUploads}
              emptyText="No uploads yet. If you have an EEG file (a raw recording such as EDF, or a CSV), upload it in the Launch Studio to see its analysis." />
          </>
        )}
        <div className={tab === 'messages' ? '' : 'hidden'}>
          <GlassCard className="!bg-black/85">
            <MessageThread
              messages={messages}
              me="patient"
              otherName={doctor.name}
              placeholder={`Write to ${doctor.name}… (Ctrl+Enter to send)`}
              onSend={doctor_removed ? null : async (body) => { await api('/api/patient/messages', { method: 'POST', body: { body } }); await load(); }}
            />
            <p className="mt-4 text-xs text-white/65">For emergencies, call your local emergency number. Do not wait for a reply here.</p>
          </GlassCard>
        </div>
      </div>
    </DashboardFrame>
  );
}
