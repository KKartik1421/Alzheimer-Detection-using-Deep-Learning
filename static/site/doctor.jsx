// ============================================================================
// DOCTOR DASHBOARD
// Patients · EEG upload + AI screening · report writing and release ·
// messages with patients · sharing with developers · suggestions to developers
// ============================================================================

// Reports with text that isn't saved yet. Leaving them asks first.
const unsavedReports = new Set();
const okToLeave = () => unsavedReports.size === 0
  || window.confirm('This report has changes that are not saved. Leave without saving them?');

// Name, age, sex and contact: the same fields for a new patient and for corrections
function PatientFields({ f, set }) {
  return (
    <>
      <Field label="Full name"><TextInput value={f.name} onChange={set('name')} maxLength={120} required autoFocus /></Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Age" hint="(optional)"><TextInput type="number" min="0" max="120" value={f.age} onChange={set('age')} /></Field>
        <Field label="Sex" hint="(optional)">
          <select className={inputClass} value={f.sex} onChange={set('sex')}>
            <option value="">–</option><option>Female</option><option>Male</option><option>Other</option>
          </select>
        </Field>
      </div>
      <Field label="Phone or email" hint="(optional, for your records only)"><TextInput value={f.contact} onChange={set('contact')} maxLength={200} /></Field>
    </>
  );
}

function EditPatientModal({ patient, onClose, onSaved }) {
  const [f, setF] = useState({ name: patient.name, age: patient.age ?? '', sex: patient.sex, contact: patient.contact });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await api(`/api/doctor/patients/${patient.id}`, { method: 'PUT', body: f });
      onSaved();
      onClose();
    } catch (ex) { setErr(ex.message); setBusy(false); }
  };

  return (
    <Modal title={`Edit details: ${patient.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <PatientFields f={f} set={set} />
        <p className="text-xs text-white/70 leading-relaxed">The Patient ID and access code stay the same. Prescriptions show the corrected details, including ones already released.</p>
        <Alert>{err}</Alert>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</Button>
        </div>
      </form>
    </Modal>
  );
}

function NewPatientModal({ onClose, onCreated }) {
  const [f, setF] = useState({ name: '', age: '', sex: '', contact: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const d = await api('/api/doctor/patients', { method: 'POST', body: f });
      setCreated(d);
      onCreated(d.patient.id);
    } catch (ex) { setErr(ex.message); }
    setBusy(false);
  };

  if (created) {
    return (
      <Modal sticky title={`Patient created: ${created.patient.name}`} onClose={onClose}>
        <PatientCredentials registrationNo={created.registration_no} patientCode={created.patient.patient_code}
          accessCode={created.access_code} patientName={created.patient.name} />
        <div className="mt-5 flex justify-end"><Button onClick={onClose}>Done</Button></div>
      </Modal>
    );
  }
  return (
    <Modal title="New patient" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <PatientFields f={f} set={set} />
        <Alert>{err}</Alert>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create patient'}</Button>
        </div>
      </form>
    </Modal>
  );
}

function ResetCodeModal({ patient, onClose }) {
  const [result, setResult] = useState(null);
  const [err, setErr] = useState('');
  const reset = async () => {
    try { setResult(await api(`/api/doctor/patients/${patient.id}/reset-code`, { method: 'POST' })); }
    catch (ex) { setErr(ex.message); }
  };
  return (
    <Modal sticky={!!result} title={`New access code for ${patient.name}`} onClose={onClose}>
      {result ? (
        <PatientCredentials registrationNo={result.registration_no} patientCode={result.patient_code}
          accessCode={result.access_code} patientName={patient.name} />
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-white/80">This creates a new access code. The patient's old code stops working immediately.</p>
          <Alert>{err}</Alert>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button onClick={reset}>Generate new code</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function ShareModal({ evaluation, onClose, onDone }) {
  const [consent, setConsent] = useState(false);
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const share = async () => {
    try {
      await api(`/api/doctor/evaluations/${evaluation.id}/share`, { method: 'POST', body: { consent, note } });
      onDone();
    } catch (ex) { setErr(ex.message); }
  };
  return (
    <Modal title="Share with developers" onClose={onClose}>
      <div className="space-y-4 text-sm text-white/80">
        <p>Developers use shared recordings to test and improve the model. They will receive:</p>
        <ul className="list-disc pl-5 space-y-1 text-white/75">
          <li>The EEG signal only, converted to 16 channels at 200 Hz (CSV), under a case number</li>
          <li>The AI result and biomarkers, the patient's age and sex</li>
          <li>Your diagnosis text, and your name and hospital so they can follow up</li>
        </ul>
        <p className="text-white/70">They will <b>not</b> get the original file (EDF headers can hold the patient's name and birth date), the patient's name, Patient ID, contact details, prescriptions, attachments or your private notes. Don't write identifying details in the diagnosis or note.</p>
        <Field label="Note for developers" hint="(optional)">
          <TextArea value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. AI result disagrees with the clinical picture" />
        </Field>
        <label className="flex items-start gap-3 cursor-pointer">
          <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} className="mt-1 h-4 w-4 accent-cyan-400" />
          <span>The patient has agreed to share their de-identified EEG recording for improving this software.</span>
        </label>
        <Alert>{err}</Alert>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={share} disabled={!consent}>Share recording</Button>
        </div>
      </div>
    </Modal>
  );
}

// Archive: tidies the doctor's list only. Reversible, nothing is deleted and
// the patient's access does not change.
function ArchivePatientModal({ patient, onClose, onDone }) {
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const archive = async () => {
    setBusy(true); setErr('');
    try { await api(`/api/doctor/patients/${patient.id}/archive`, { method: 'POST' }); onDone(); }
    catch (ex) { setErr(ex.message); setBusy(false); }
  };
  return (
    <Modal title={`Archive ${patient.name}?`} onClose={onClose}>
      <div className="space-y-4 text-sm text-white/80">
        <ul className="list-disc pl-5 space-y-1 text-white/75">
          <li>The patient moves from your active list to <b>Archived</b>.</li>
          <li>Nothing changes for the patient: they can still log in, see their released reports and message you.</li>
          <li>Nothing is deleted, and you can restore the patient at any time.</li>
        </ul>
        <Alert>{err}</Alert>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={archive} disabled={busy}>{busy ? 'Archiving…' : 'Archive patient'}</Button>
        </div>
      </div>
    </Modal>
  );
}

// Delete from the doctor's account: only for archived patients, confirmed by
// typing the Patient ID. Released reports stay with the patient.
function DeletePatientModal({ patient, evaluations, onClose, onDone }) {
  const released = evaluations.filter(e => e.released).length;
  const drafts = evaluations.length - released;
  const shared = evaluations.filter(e => e.shared).length;
  const [typed, setTyped] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const matches = typed.trim().toUpperCase() === patient.patient_code;
  const remove = async () => {
    setBusy(true); setErr('');
    try {
      await api(`/api/doctor/patients/${patient.id}`, { method: 'DELETE', body: { confirm_patient_code: typed.trim() } });
      onDone();
    } catch (ex) { setErr(ex.message); setBusy(false); }
  };
  return (
    <Modal title={`Delete ${patient.name} from your account?`} onClose={onClose}>
      <div className="space-y-4 text-sm text-white/80">
        <Alert kind="warning">This cannot be undone. The patient disappears from your account and you can't open their record again. Check your hospital's record-keeping rules first.</Alert>
        <div>
          <p className="text-white/85">Deleted now:</p>
          <ul className="mt-1 list-disc pl-5 space-y-1 text-white/75">
            <li>The patient from your Patients and Archived lists</li>
            <li>{drafts} unreleased draft report{drafts === 1 ? '' : 's'} with their EEG files</li>
            <li>Your private notes</li>
            {released === 0 && <li>EEG files the patient uploaded to the Launch Studio themselves</li>}
            {shared > 0 && <li>{shared} recording{shared === 1 ? '' : 's'} shared with developers</li>}
          </ul>
        </div>
        {released > 0 ? (
          <div>
            <p className="text-white/85">The patient keeps:</p>
            <ul className="mt-1 list-disc pl-5 space-y-1 text-white/75">
              <li>{released} released report{released === 1 ? '' : 's'}, with EEG signals, prescriptions and attachments</li>
              <li>Their login, and your message history (read-only; they can no longer send you messages)</li>
            </ul>
          </div>
        ) : (
          <p className="text-white/75">No report was released to this patient, so their login and messages are deleted too.</p>
        )}
        <Field label={<>Type <span className="font-mono text-rose-200">{patient.patient_code}</span> to confirm</>}>
          <TextInput value={typed} onChange={e => setTyped(e.target.value)} autoFocus placeholder={patient.patient_code} />
        </Field>
        <Alert>{err}</Alert>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="danger" onClick={remove} disabled={!matches || busy}>{busy ? 'Deleting…' : 'Delete permanently'}</Button>
        </div>
      </div>
    </Modal>
  );
}

function DeleteReportModal({ evaluation, onClose, onDone }) {
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    setBusy(true); setErr('');
    try { await api(`/api/doctor/evaluations/${evaluation.id}`, { method: 'DELETE', body: { confirm: true } }); onDone(); }
    catch (ex) { setErr(ex.message); setBusy(false); }
  };
  return (
    <Modal title={`Delete report #${evaluation.id}?`} onClose={onClose}>
      <div className="space-y-4 text-sm text-white/80">
        <p>This permanently deletes the report from {formatDate(evaluation.created_at)}: the EEG file <span className="font-mono text-white/85">{evaluation.original_filename}</span>, the AI result, your diagnosis, medicines and attachments. It cannot be undone.</p>
        {evaluation.released && <Alert kind="warning">This report was released, so the patient will no longer see it.</Alert>}
        {evaluation.shared && <Alert kind="warning">It is shared with developers; their copy is removed too.</Alert>}
        <Alert>{err}</Alert>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="danger" onClick={remove} disabled={busy}>{busy ? 'Deleting…' : 'Delete report'}</Button>
        </div>
      </div>
    </Modal>
  );
}

const MEDICINE_KEYS = ['name', 'dose', 'frequency', 'duration', 'instructions'];
const EMPTY_MEDICINE = { name: '', dose: '', frequency: '', duration: '', instructions: '' };
const FREQUENCIES = ['Once daily (morning)', 'Once daily (night)', 'Twice daily', 'Three times daily', 'Every 8 hours', 'Weekly', 'As needed'];

function MedicineEditor({ medicines, onChange }) {
  const update = (i, k, v) => onChange(medicines.map((m, j) => (j === i ? { ...m, [k]: v } : m)));
  const remove = (i) => onChange(medicines.filter((_, j) => j !== i));
  const cls = 'w-full rounded-lg bg-black/60 border border-white/15 px-2.5 py-2 text-sm text-white placeholder-white/55 focus:outline-none focus:border-cyan-400/60';
  return (
    <div className="space-y-2">
      {medicines.length === 0 && <div className="text-xs text-white/65">No medicines added.</div>}
      {medicines.map((m, i) => (
        <div key={i} className="grid grid-cols-2 md:grid-cols-[1.6fr_0.9fr_1.5fr_0.9fr_1.4fr_auto] gap-2 items-center rounded-xl border border-white/10 bg-black/40 p-2">
          <input className={`${cls} col-span-2 md:col-span-1`} placeholder="Medicine (e.g. Donepezil)" aria-label="Medicine" maxLength={120} value={m.name} onChange={e => update(i, 'name', e.target.value)} />
          <input className={cls} placeholder="Dose (5 mg)" aria-label="Dose" maxLength={60} value={m.dose} onChange={e => update(i, 'dose', e.target.value)} />
          <input className={cls} list="rx-frequencies" placeholder="How often" aria-label="How often" maxLength={80} value={m.frequency} onChange={e => update(i, 'frequency', e.target.value)} />
          <input className={cls} placeholder="For (4 weeks)" aria-label="For" maxLength={60} value={m.duration} onChange={e => update(i, 'duration', e.target.value)} />
          <input className={cls} placeholder="Instructions" aria-label="Instructions" maxLength={200} value={m.instructions} onChange={e => update(i, 'instructions', e.target.value)} />
          <button type="button" onClick={() => remove(i)} className="text-xs text-rose-300/80 hover:text-rose-200 px-1">Remove</button>
        </div>
      ))}
      <datalist id="rx-frequencies">{FREQUENCIES.map(f => <option key={f} value={f} />)}</datalist>
      <Button type="button" variant="ghost" className="!py-1.5 !px-4 text-xs" disabled={medicines.length >= 30} onClick={() => onChange([...medicines, { ...EMPTY_MEDICINE }])}>+ Add medicine</Button>
    </div>
  );
}

function AttachmentUpload({ evaluationId, onUploaded }) {
  const [kind, setKind] = useState('prescription');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const inputRef = useRef(null);
  const upload = async () => {
    if (!file) return;
    setBusy(true); setErr('');
    const form = new FormData();
    form.append('file', file); form.append('kind', kind); form.append('title', title);
    try {
      await api(`/api/doctor/evaluations/${evaluationId}/attachments`, { method: 'POST', form });
      setFile(null); setTitle('');
      if (inputRef.current) inputRef.current.value = '';
      onUploaded();
    } catch (ex) { setErr(ex.message); }
    setBusy(false);
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <select className="rounded-lg bg-black/60 border border-white/15 px-2.5 py-2 text-sm text-white" aria-label="Kind of attachment" value={kind} onChange={e => setKind(e.target.value)}>
          <option value="prescription">Handwritten prescription</option>
          <option value="eeg_report">EEG lab report</option>
          <option value="other">Other document</option>
        </select>
        <input className="flex-1 min-w-[140px] rounded-lg bg-black/60 border border-white/15 px-2.5 py-2 text-sm text-white placeholder-white/55" placeholder="Title (optional)" aria-label="Attachment title" value={title} onChange={e => setTitle(e.target.value)} />
        <input ref={inputRef} type="file" aria-label="File to attach" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={e => setFile(e.target.files[0] || null)}
          className="text-xs text-white/80 file:mr-2 file:rounded-full file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-white" />
        <Button type="button" variant="ghost" className="!py-1.5 !px-4 text-xs" onClick={upload} disabled={!file || busy}>{busy ? 'Uploading…' : 'Attach'}</Button>
      </div>
      <div className="text-[11px] text-white/65">Photo or scan (JPG, PNG, WEBP) or PDF, up to 15 MB. The patient sees it once the report is released.</div>
      {err && <Alert>{err}</Alert>}
    </div>
  );
}

function SectionTitle({ children, hint }) {
  return <div className="text-xs uppercase tracking-wider text-cyan-300/80 mb-2">{children}{hint && <span className="normal-case tracking-normal text-white/65"> {hint}</span>}</div>;
}

function EvaluationCard({ evaluation, onChanged, doctor, patient, focused }) {
  const e = evaluation;
  const initial = () => ({ diagnosis: e.diagnosis, prescription: e.prescription, private_notes: e.private_notes,
    medicines: e.medicines || [], follow_up: e.follow_up || '' });
  const [f, setF] = useState(initial);
  const [msg, setMsg] = useState({ kind: '', text: '' });
  const [sharing, setSharing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showSignal, setShowSignal] = useState(false);
  const [preview, setPreview] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const sheetRef = useRef(null);
  // Field-by-field snapshot (the server returns JSON with sorted keys)
  const snapshot = (v) => JSON.stringify([v.diagnosis, v.prescription, v.private_notes, v.follow_up,
    (v.medicines || []).map(m => MEDICINE_KEYS.map(k => m[k] || ''))]);
  const dirty = snapshot(f) !== snapshot(initial());
  const edit = (patch) => { setF(cur => ({ ...cur, ...patch })); setMsg({ kind: '', text: '' }); };
  const set = (k) => (ev) => edit({ [k]: ev.target.value });

  useEffect(() => {
    if (dirty) unsavedReports.add(e.id); else unsavedReports.delete(e.id);
    return () => { unsavedReports.delete(e.id); };
  }, [dirty, e.id]);

  const save = async (released) => {
    if (saving) return;
    setMsg({ kind: '', text: '' });
    setSaving(true);
    const sent = snapshot(f);
    try {
      const { evaluation: s } = await api(`/api/doctor/evaluations/${e.id}`, { method: 'PUT', body: { ...f, released } });
      // Show the text as it was stored, unless more was typed meanwhile
      setF(cur => (snapshot(cur) !== sent ? cur : { diagnosis: s.diagnosis, prescription: s.prescription,
        private_notes: s.private_notes, medicines: s.medicines || [], follow_up: s.follow_up || '' }));
      setMsg({ kind: 'success', text: released && !e.released ? 'Report released to the patient.' : released === false && e.released ? 'Report withdrawn from the patient.' : 'Saved.' });
      onChanged();
    } catch (ex) { setMsg({ kind: 'error', text: ex.message }); }
    setSaving(false);
  };
  const unshare = async () => {
    try { await api(`/api/doctor/evaluations/${e.id}/share`, { method: 'DELETE' }); onChanged(); }
    catch (ex) { setMsg({ kind: 'error', text: ex.message }); }
  };
  const removeAttachment = async (a) => {
    try { await api(`/api/doctor/attachments/${a.id}`, { method: 'DELETE' }); onChanged(); }
    catch (ex) { setMsg({ kind: 'error', text: ex.message }); }
  };

  return (
    <div id={`report-${e.id}`} className={`scroll-mt-28 rounded-[2rem] transition-shadow duration-700 ${focused ? 'ring-2 ring-indigo-400/60 shadow-[0_0_40px_-8px_rgba(129,140,248,0.6)]' : ''}`}>
    <GlassCard className="!bg-black/85">
      {focused && (
        <div className="mb-4"><Alert kind="info">Back from the Launch Studio. Write your diagnosis, remarks and prescription below, then save or release the report.</Alert></div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <div className="text-sm font-semibold text-white">Report #{e.id} · {formatDate(e.created_at)}</div>
          <div className="text-xs text-white/65 mt-0.5 font-mono">{e.original_filename}</div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {e.released ? <Badge color="emerald">Released to patient</Badge> : <Badge color="gray">Not released</Badge>}
          {e.shared && <Badge color="purple">Shared with developers</Badge>}
        </div>
      </div>

      <ConversionSummary conversion={e.conversion} />

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* AI result */}
        <div className="space-y-3">
          <RiskBar probAd={e.prob_ad} />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Stat label="Clips analysed" value={`${e.evaluated_clips}/${e.total_clips}`} />
            <Stat label="Clip votes AD/HC" value={`${e.votes_ad}/${e.votes_control}`} />
            <Stat label="Theta/alpha" value={e.avg_tar ?? '–'} accent={e.avg_tar >= 1.3 ? 'text-rose-300' : 'text-white'} />
            <Stat label="Dominant freq." value={`${e.dominant_frequency_hz ?? '–'} Hz`} />
          </div>
          {e.rejected_clips > 0 && <div className="text-[11px] text-amber-200/80">{e.rejected_clips} noisy clip{e.rejected_clips > 1 ? 's were' : ' was'} left out of the analysis.</div>}
          <p className="text-[11px] text-white/65 leading-relaxed">{DISCLAIMER} {!e.engine || e.engine.startsWith('Built-in') ? 'On single one-second clips the model is wrong about 3 times in 10, in both directions, and it was tested on only 4 people.' : `This result was made by another AI engine, ${e.engine}. The error rates of the built-in model do not apply to it.`}</p>
          <div className="flex flex-wrap gap-2">
            <Button className="!py-1.5 text-xs" onClick={() => { window.location.href = studioUrl('evaluation', e.id); }}><Sparkles className="h-4 w-4" />Open in Launch Studio</Button>
            <Button variant="ghost" className="!py-1.5 text-xs" onClick={() => setShowSignal(!showSignal)}><Activity className="h-4 w-4" />{showSignal ? 'Hide EEG signal' : 'View EEG signal'}</Button>
          </div>
        </div>

        {/* Diagnosis */}
        <div className="space-y-3">
          <Field label="Diagnosis" hint="(shown to the patient when released)"><TextArea maxLength={4000} value={f.diagnosis} onChange={set('diagnosis')} rows={2} /></Field>
          <Field label="Remarks & advice" hint="(shown to the patient)"><TextArea maxLength={4000} value={f.prescription} onChange={set('prescription')} rows={2} placeholder="Lifestyle advice, tests to book, what to watch for…" /></Field>
        </div>
      </div>

      {showSignal && <div className="mt-4"><EEGViewer url={`/api/doctor/evaluations/${e.id}/signal`} /></div>}

      <div className="mt-5 border-t border-white/10 pt-4">
        <SectionTitle hint="(printed on the patient's prescription)">Medicines</SectionTitle>
        <MedicineEditor medicines={f.medicines} onChange={(medicines) => edit({ medicines })} />
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field label="Next visit" hint="(optional)"><TextInput type="date" value={f.follow_up} onChange={set('follow_up')} /></Field>
          <div className="sm:col-span-2">
            <Field label="Private notes" hint="(only you can see these)"><TextArea maxLength={4000} value={f.private_notes} onChange={set('private_notes')} rows={1} className="!min-h-[44px]" /></Field>
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-white/10 pt-4 space-y-3">
        <SectionTitle hint="(handwritten prescription, EEG lab report…)">Attachments</SectionTitle>
        <AttachmentGallery attachments={e.attachments} onDelete={removeAttachment} />
        <AttachmentUpload evaluationId={e.id} onUploaded={onChanged} />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Button variant="ghost" onClick={() => save(e.released)} disabled={!dirty || saving}>{saving ? 'Saving…' : 'Save'}</Button>
        {e.released
          ? <Button variant="danger" disabled={saving} onClick={() => save(false)}>Withdraw from patient</Button>
          : <Button variant="success" disabled={saving} onClick={() => save(true)}>Save & release to patient</Button>}
        <Button variant="ghost" onClick={() => setPreview(true)}>Preview prescription</Button>
        {e.shared
          ? <Button variant="ghost" onClick={unshare}>Stop sharing</Button>
          : <Button variant="ghost" onClick={() => setSharing(true)}><Layers className="h-4 w-4" />Share with developers</Button>}
        <Button variant="danger" className="sm:ml-auto" onClick={() => setDeleting(true)}>Delete report</Button>
        {dirty && !msg.text && <span className="text-sm text-amber-200">Not saved yet</span>}
        {msg.text && <span role="status" className={`text-sm ${msg.kind === 'error' ? 'text-rose-300' : 'text-emerald-300'}`}>{msg.text}</span>}
      </div>
      {sharing && <ShareModal evaluation={e} onClose={() => setSharing(false)} onDone={() => { setSharing(false); onChanged(); }} />}
      {deleting && <DeleteReportModal evaluation={e} onClose={() => setDeleting(false)} onDone={() => { setDeleting(false); onChanged(); }} />}
      {preview && (
        <Modal title="Prescription preview" wide onClose={() => setPreview(false)}>
          {dirty && <div className="mb-3"><Alert kind="warning">You have unsaved changes; the preview shows them, but the patient only sees what you save.</Alert></div>}
          <PrescriptionSheet doctor={doctor} patient={patient} report={{ ...e, ...f }} sheetRef={sheetRef} />
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => printElement(sheetRef.current, `Prescription ${patient.name}`)}>Print / save as PDF</Button>
            <Button onClick={() => setPreview(false)}>Close</Button>
          </div>
        </Modal>
      )}
    </GlassCard>
    </div>
  );
}

const TABLE_FORMATS = ['.csv', '.tsv', '.txt', '.json', '.npy'];

function EEGFileHelp() {
  return (
    <div className="mt-3 rounded-xl border border-white/10 bg-black/50 p-4 text-xs text-white/80 space-y-3 leading-relaxed">
      <div>
        <div className="text-white font-semibold text-sm mb-1">Which file do I upload?</div>
        Upload the recording exactly as your EEG system exports it. Every clinical EEG system can export
        <b className="text-white"> EDF / EDF+</b> (European Data Format), the standard file for sharing EEG between hospitals.
        There is no need to convert anything yourself.
      </div>
      <div>
        <div className="text-white/85 font-medium mb-1">How to export EDF</div>
        <ul className="list-disc pl-5 space-y-0.5">
          <li>Open the patient's study in your EEG review software (Natus/XLTEK NeuroWorks, Nihon Kohden, Compumedics Profusion, Cadwell Arc, Micromed, NicoletOne…).</li>
          <li>Choose <i>File → Export</i> (sometimes <i>Save as</i> or <i>Convert</i>) and pick <b>EDF</b> or <b>EDF+</b>.</li>
          <li>Use a <b>referential montage</b> (each electrode against a reference, e.g. "Fp1-REF" or "Fp1-A1"), not a bipolar one. A resting, eyes-closed segment of a few minutes works best.</li>
        </ul>
      </div>
      <div>
        <div className="text-white/85 font-medium mb-1">What the software does with it</div>
        <ol className="list-decimal pl-5 space-y-0.5">
          <li>Reads the file and finds the 16 electrodes the model uses (Fp1, Fp2, F3, F4, F7, F8, C3, C4, P3, P4, O1, O2, T7/T3, T8/T4, P7/T5, P8/T6). Extra channels such as Fz, Cz, ECG or EMG are ignored.</li>
          <li>Converts to microvolts, filters 0.5–45 Hz and removes 50/60 Hz mains hum.</li>
          <li>Resamples to 200 Hz, cuts the recording into 1-second pieces and skips noisy ones.</li>
          <li>Runs the AI on up to 120 pieces spread over the whole recording and averages the result.</li>
        </ol>
      </div>
      <div className="text-white/70">
        Also accepted: BDF, GDF, EEGLAB (.set), Neuroscan (.cnt), FIF, and BrainVision (put the .vhdr, .vmrk and .eeg files in one .zip).
        Text exports (CSV/TXT) work too if the columns are named after the electrodes.
      </div>
    </div>
  );
}

function UploadRecording({ patientId, onUploaded, visible }) {
  const [file, setFile] = useState(null);
  const [fs, setFs] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [help, setHelp] = useState(false);
  const [opening, setOpening] = useState(false);
  const [ready, setReady] = useState(null);
  const here = useRef(false);
  useEffect(() => { here.current = visible; }, [visible]);
  useEffect(() => () => { here.current = false; }, []);
  const inputRef = useRef(null);
  const isTable = file && TABLE_FORMATS.some(x => file.name.toLowerCase().endsWith(x));

  const upload = async () => {
    if (!file) return;
    setBusy(true); setErr(''); setReady(null);
    const form = new FormData();
    form.append('file', file);
    if (isTable && fs) form.append('sampling_rate', fs);
    try {
      const d = await api(`/api/doctor/patients/${patientId}/evaluations`, { method: 'POST', form });
      // The result opens in the Launch Studio; its "Generate report" button comes back here.
      // Not if the doctor moved on or is writing: then it waits behind a button.
      if (here.current && unsavedReports.size === 0) {
        setOpening(true);
        window.location.href = studioUrl('evaluation', d.evaluation.id);
        return;
      }
      setReady(d.evaluation.id);
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
      onUploaded();
    } catch (ex) { setErr(ex.message); }
    setBusy(false);
  };

  return (
    <div className="rounded-2xl border border-dashed border-cyan-400/30 bg-cyan-500/5 p-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1">
          <div className="text-sm font-semibold text-white">Analyze a new EEG recording</div>
          <div className="text-xs text-white/70 mt-1">Upload the EDF/EDF+ file exported from your EEG machine. Conversion to the model's format is automatic, and the result opens in the Launch Studio.</div>
        </div>
        <input ref={inputRef} type="file" aria-label="EEG recording" accept=".edf,.bdf,.gdf,.set,.cnt,.fif,.zip,.csv,.tsv,.txt,.json,.npy" onChange={e => setFile(e.target.files[0] || null)}
          className="text-xs text-white/80 file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-white hover:file:bg-white/20" />
        <Button onClick={upload} disabled={!file || busy}><Sparkles className="h-4 w-4" />{opening ? 'Opening Launch Studio…' : busy ? 'Converting & analysing…' : 'Run AI analysis'}</Button>
      </div>
      {isTable && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-white/75">
          <span>Sampling rate of this file:</span>
          <input type="number" min="20" max="20000" value={fs} onChange={e => setFs(e.target.value)} placeholder="200"
            className="w-24 rounded-lg bg-black/60 border border-white/15 px-2 py-1.5 text-white" />
          <span>Hz (leave empty if 200 Hz or if the file has a time column)</span>
        </div>
      )}
      {err && <div className="mt-3"><Alert>{err}</Alert></div>}
      {ready && <div className="mt-3"><Alert kind="success">The new recording is analysed and listed below as report #{ready}. <a className="underline font-semibold" href={studioUrl('evaluation', ready)}>Open it in the Launch Studio</a></Alert></div>}
      <div className="mt-3 text-xs text-white/65 flex flex-wrap gap-x-4 gap-y-1">
        <button className="underline hover:text-white" onClick={() => setHelp(!help)}>{help ? 'Hide help' : 'Which file do I upload?'}</button>
        <span>
          Try a sample: <a className="underline hover:text-white" href="/api/download-sample/sample_5_clinical_edf_alzheimers.edf">clinical EDF (AD)</a>
          {' · '}<a className="underline hover:text-white" href="/api/download-sample/sample_6_clinical_edf_healthy.edf">clinical EDF (healthy)</a>
          {' · '}<a className="underline hover:text-white" href="/api/download-sample/sample_1_alzheimers_patient.csv">CSV</a>
        </span>
      </div>
      {help && <EEGFileHelp />}
    </div>
  );
}

function PatientDetail({ patientId, onListChanged, onDeleted, doctor, focusReport, visible }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState('reports');
  const [resetting, setResetting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [restoreErr, setRestoreErr] = useState('');
  const scrolled = useRef(false);
  const refresh = () => { load(); onListChanged(); };

  const load = async () => {
    try { setData(await api(`/api/doctor/patients/${patientId}`)); setErr(''); }
    catch (ex) { setErr(ex.message); }
  };
  // Mounted with key={patientId}: a late reply can never show another patient's record
  useEffect(() => { load(); }, []);
  const unread = data ? data.messages.filter(m => m.sender === 'patient' && !m.read).length : 0;
  useEffect(() => {
    if (tab !== 'messages' || !unread) return;
    api(`/api/doctor/patients/${patientId}/messages/read`, { method: 'POST' }).then(refresh).catch(() => { /* stays unread */ });
  }, [tab, unread]);
  // Coming back from the Studio's "Generate report": scroll to that report
  useEffect(() => {
    if (!data || !focusReport || scrolled.current) return;
    const el = document.getElementById(`report-${focusReport}`);
    if (el) scrolled.current = true; // once, not after every save
    if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
  }, [data, focusReport]);

  if (!data) return err ? <RetryNotice error={err} onRetry={load} /> : <div className="text-white/70 text-sm animate-pulse">Loading patient…</div>;
  const p = data.patient;
  const archived = !!p.archived_at;
  const restore = async () => {
    setRestoreErr('');
    try { await api(`/api/doctor/patients/${p.id}/archive`, { method: 'DELETE' }); refresh(); }
    catch (ex) { setRestoreErr(ex.message); }
  };

  return (
    <div className="space-y-5">
      <RetryNotice error={err} onRetry={load} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-white flex items-center gap-3">{p.name}{archived && <Badge color="amber">Archived</Badge>}</h2>
          <div className="mt-1 text-sm text-white/70 flex flex-wrap gap-x-4 gap-y-1">
            <span className="font-mono text-cyan-300">{p.patient_code}</span>
            {p.age !== null && <span>{p.age} years</span>}
            {p.sex && <span>{p.sex}</span>}
            {p.contact && <span>{p.contact}</span>}
            <span>Added {formatDate(p.created_at, false)}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={() => setEditing(true)}>Edit details</Button>
          {archived ? (
            <>
              <Button onClick={restore}>Restore patient</Button>
              <Button variant="ghost" onClick={() => setResetting(true)}>New access code</Button>
              <Button variant="danger" onClick={() => setDeleting(true)}>Delete permanently</Button>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setResetting(true)}>New access code</Button>
              <Button variant="ghost" onClick={() => setArchiving(true)}>Archive patient</Button>
            </>
          )}
        </div>
      </div>
      <Alert>{restoreErr}</Alert>
      {archived && (
        <Alert kind="info">Archived on {formatDate(p.archived_at)}. Nothing changed for the patient: they can still log in, see their released reports and message you. Restore the patient to upload new recordings, or delete them from your account.</Alert>
      )}

      <Tabs active={tab} onChange={setTab} tabs={[
        { id: 'reports', label: `Reports (${data.evaluations.length})` },
        { id: 'messages', label: 'Messages', count: unread },
      ]} />

      {/* Hidden, not removed: switching tabs keeps what the doctor typed */}
        <div className={`space-y-4 ${tab === 'reports' ? '' : 'hidden'}`}>
          {!archived && <UploadRecording patientId={p.id} onUploaded={refresh} visible={visible && tab === 'reports'} />}
          {data.evaluations.length === 0 && <div className="text-sm text-white/65">{archived ? 'No reports.' : 'No reports yet. Upload an EEG recording to start.'}</div>}
          <ResultsChart evaluations={data.evaluations} />
          {data.evaluations.map(e => <EvaluationCard key={e.id} evaluation={e} onChanged={refresh} doctor={doctor} patient={p} focused={e.id === focusReport} />)}
        </div>
      <div className={tab === 'messages' ? '' : 'hidden'}>
        <GlassCard className="!bg-black/85">
          <MessageThread
            messages={data.messages}
            me="doctor"
            otherName={p.name}
            placeholder={`Write to ${p.name}… (Ctrl+Enter to send)`}
            onSend={async (body) => { await api(`/api/doctor/patients/${p.id}/messages`, { method: 'POST', body: { body } }); await load(); }}
          />
        </GlassCard>
      </div>
      {editing && <EditPatientModal patient={p} onClose={() => setEditing(false)} onSaved={refresh} />}
      {resetting && <ResetCodeModal patient={p} onClose={() => setResetting(false)} />}
      {archiving && <ArchivePatientModal patient={p} onClose={() => setArchiving(false)} onDone={() => { setArchiving(false); refresh(); }} />}
      {deleting && <DeletePatientModal patient={p} evaluations={data.evaluations} onClose={() => setDeleting(false)}
        onDone={() => { setDeleting(false); onDeleted(); }} />}
    </div>
  );
}

function SuggestionsPanel() {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ category: 'Model accuracy', title: '', body: '', related_evaluation_id: '' });
  const [msg, setMsg] = useState({ kind: '', text: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const load = async () => { try { setData(await api('/api/doctor/suggestions')); } catch (ex) { setMsg({ kind: 'error', text: ex.message }); } };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await api('/api/doctor/suggestions', { method: 'POST', body: f });
      setF({ ...f, title: '', body: '', related_evaluation_id: '' });
      setMsg({ kind: 'success', text: 'Sent to the developers.' });
      load();
    } catch (ex) { setMsg({ kind: 'error', text: ex.message }); }
    setBusy(false);
  };

  const statusColor = { 'Open': 'cyan', 'In progress': 'amber', 'Done': 'emerald', 'Declined': 'gray' };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <GlassCard className="lg:col-span-2 !bg-black/85 h-fit">
        <h3 className="text-lg font-semibold text-white">Suggest an improvement</h3>
        <p className="text-sm text-white/70 mt-1 mb-5">Tell the developers what would make the software more accurate, faster or easier to use in your practice.</p>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Category">
            <select className={inputClass} value={f.category} onChange={set('category')}>
              {(data ? data.categories : ['Model accuracy']).map(c => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Title"><TextInput maxLength={200} value={f.title} onChange={set('title')} placeholder="Short summary" required /></Field>
          <Field label="Details"><TextArea maxLength={6000} value={f.body} onChange={set('body')} rows={4} placeholder="What happened, what you expected, what would help…" required /></Field>
          {data && data.shared_reports.length > 0 && (
            <Field label="Related shared recording" hint="(optional)">
              <select className={inputClass} value={f.related_evaluation_id} onChange={set('related_evaluation_id')}>
                <option value="">None</option>
                {data.shared_reports.map(r => <option key={r.id} value={r.id}>Case #{r.id} · {formatDate(r.created_at, false)}</option>)}
              </select>
            </Field>
          )}
          {msg.text && <Alert kind={msg.kind === 'error' ? 'error' : 'success'}>{msg.text}</Alert>}
          <Button type="submit" className="w-full" disabled={busy}><MessageIcon className="h-4 w-4" />{busy ? 'Sending…' : 'Send to developers'}</Button>
        </form>
      </GlassCard>

      <div className="lg:col-span-3 space-y-3">
        <h3 className="text-lg font-semibold text-white">Your suggestions</h3>
        {!data && <div className="text-white/70 text-sm animate-pulse">Loading…</div>}
        {data && data.suggestions.length === 0 && <div className="text-sm text-white/65">You haven't sent any suggestions yet.</div>}
        {data && data.suggestions.map(s => (
          <GlassCard key={s.id} className="!bg-black/85 !p-5">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge color={statusColor[s.status] || 'gray'}>{s.status}</Badge>
              <Badge color="gray">{s.category}</Badge>
              {s.unseen_reply && <Badge color="rose">New reply</Badge>}
              <span className="text-xs text-white/65 ml-auto">{formatDate(s.created_at)}</span>
            </div>
            <div className="text-sm font-semibold text-white">{s.title}</div>
            <div className="text-sm text-white/75 mt-1 whitespace-pre-wrap">{s.body}</div>
            {s.related_evaluation_id && <div className="text-xs text-purple-300 mt-2">Linked to shared case #{s.related_evaluation_id}</div>}
            {s.developer_reply && (
              <div className="mt-3 rounded-xl border border-purple-400/30 bg-purple-500/10 px-4 py-3">
                <div className="text-[11px] text-purple-300 mb-1">Developer reply · {formatDate(s.updated_at)}</div>
                <div className="text-sm text-white/85 whitespace-pre-wrap">{s.developer_reply}</div>
              </div>
            )}
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

// Search by name, Patient ID or phone/email. Every word typed must match;
// phone numbers match with or without spaces and dashes.
function patientMatches(p, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const text = `${p.name} ${p.patient_code} ${p.patient_code.replace('-', '')} ${p.contact}`.toLowerCase();
  const digits = (p.contact || '').replace(/\D/g, '');
  return words.every(w => text.includes(w) || (/^\+?[\d\s()-]{3,}$/.test(w) && w.replace(/\D/g, '') && digits.includes(w.replace(/\D/g, ''))));
}

const PATIENT_SORTS = {
  recent: { label: 'Newest first', fn: (a, b) => b.id - a.id },
  activity: { label: 'Latest report', fn: (a, b) => (b.last_evaluation || '').localeCompare(a.last_evaluation || '') || b.id - a.id },
  name: { label: 'Name A–Z', fn: (a, b) => a.name.localeCompare(b.name) },
  unread: { label: 'Unread messages', fn: (a, b) => b.unread - a.unread || b.id - a.id },
};

// /dashboard?patient=<id>&report=<id> (from the Studio's "Generate report")
const DEEP_LINK = (() => {
  const q = new URLSearchParams(window.location.search);
  const num = (k) => (/^\d+$/.test(q.get(k) || '') ? Number(q.get(k)) : null);
  return { patient: num('patient'), report: num('report') };
})();

function DoctorDashboard() {
  const [overview, setOverview] = useState(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState('patients');
  const [selected, setSelected] = useState(DEEP_LINK.patient);
  const [focusReport] = useState(DEEP_LINK.report);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('recent');
  const [view, setView] = useState('active');
  const [examFrom, setExamFrom] = useState('');
  const [examTo, setExamTo] = useState('');

  const load = async () => {
    try {
      const d = await api('/api/doctor/overview');
      setOverview(d); setErr('');
      if (DEEP_LINK.patient) {
        const linked = d.patients.find(p => p.id === DEEP_LINK.patient);
        if (linked && linked.archived_at) setView('archived');
        if (!linked) setSelected(null);
        DEEP_LINK.patient = null;
        window.history.replaceState(null, '', '/dashboard');
      }
      const firstActive = d.patients.find(p => !p.archived_at);
      setSelected(sel => sel ?? (firstActive ? firstActive.id : null));
    } catch (ex) { setErr(ex.message); }
  };
  const choose = (id) => { if (id !== selected && okToLeave()) setSelected(id); };
  const switchView = (v) => {
    if (v === view || !okToLeave()) return;
    setView(v);
    const first = overview.patients.filter(p => (v === 'archived') === !!p.archived_at).sort(PATIENT_SORTS[sort].fn)[0];
    setSelected(first ? first.id : null);
  };
  useEffect(() => {
    load();
    const warn = (e) => { if (unsavedReports.size) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  if (err && !overview) return <DashboardFrame><RetryNotice error={err} onRetry={load} /></DashboardFrame>;
  if (!overview) return <DashboardFrame><div className="text-white/70 animate-pulse">Loading dashboard…</div></DashboardFrame>;

  const doc = overview.doctor;
  const totalUnread = overview.patients.reduce((a, p) => a + p.unread, 0);
  const pool = overview.patients.filter(p => (view === 'archived') === !!p.archived_at);
  const dateFiltered = !!(examFrom || examTo);
  const examinedInRange = (p) => (p.exam_dates || []).some(d => (!examFrom || d >= examFrom) && (!examTo || d <= examTo));
  const shown = pool.filter(p => patientMatches(p, search) && (!dateFiltered || examinedInRange(p))).sort(PATIENT_SORTS[sort].fn);
  const filtering = !!search || dateFiltered;
  const setRange = (days) => {
    const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const today = new Date();
    setExamTo(iso(today));
    setExamFrom(iso(new Date(today.getTime() - days * 86400000)));
  };

  return (
    <DashboardFrame>
      <RetryNotice error={err} onRetry={load} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge color="cyan">Doctor</Badge>
          <h1 className="mt-3 text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-white">Welcome, {doc.name}</h1>
          <div className="mt-2 text-sm text-white/70 flex flex-wrap gap-x-4">
            <span>Reg. no. <span className="font-mono text-white/80">{doc.registration_no}</span></span>
            {doc.specialization && <span>{doc.specialization}</span>}
            {doc.hospital && <span>{doc.hospital}</span>}
          </div>
        </div>
        <div className="flex flex-col items-stretch sm:items-end gap-3">
        <Button onClick={() => { window.location.href = '/studio'; }}><Sparkles className="h-4 w-4" />Open Launch Studio</Button>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 min-w-[280px]">
          <Stat label="Patients" value={overview.stats.active_patients} />
          <Stat label="Reports" value={overview.stats.evaluations} />
          <Stat label="Unread messages" value={totalUnread} accent={totalUnread ? 'text-cyan-300' : 'text-white'} />
          <Stat label="Shared recordings" value={overview.stats.shared} />
        </div>
        </div>
      </div>

      <div className="mt-8">
        <Tabs active={tab} onChange={(t) => { setTab(t); if (t === 'patients') load(); }} tabs={[
          { id: 'patients', label: 'Patients', count: totalUnread },
          { id: 'suggestions', label: 'Suggestions to developers', count: overview.stats.new_replies },
        ]} />
      </div>

      <div className="mt-6">
          <div className={`grid grid-cols-1 lg:grid-cols-4 gap-6 ${tab === 'patients' ? '' : 'hidden'}`}>
            <div className="lg:col-span-1 space-y-3 lg:sticky lg:top-24 self-start">
              <Button className="w-full" onClick={() => setCreating(true)}>+ New patient</Button>
              <div className="flex gap-1.5 text-xs">
                {[['active', `Active (${overview.stats.active_patients})`], ['archived', `Archived (${overview.stats.archived_patients})`]].map(([id, label]) => (
                  <button key={id} onClick={() => switchView(id)}
                    className={`flex-1 rounded-full px-3 py-1.5 border transition ${view === id ? 'bg-white/10 border-white/30 text-white' : 'border-white/10 text-white/70 hover:text-white'}`}>{label}</button>
                ))}
              </div>
              <div className="relative">
                <TextInput type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, Patient ID or phone" aria-label="Search patients" />
              </div>
              <details className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white/75" open={dateFiltered || undefined}>
                <summary className="cursor-pointer select-none text-white/80">Report date{dateFiltered && <span className="ml-2 text-cyan-300">filter on</span>}</summary>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <label className="space-y-1"><span>From</span>
                    <input type="date" value={examFrom} max={examTo || undefined} onChange={e => setExamFrom(e.target.value)} aria-label="Report uploaded from"
                      className="w-full bg-black/60 border border-white/15 rounded-lg px-2 py-1.5 text-white/85 focus:outline-none focus:border-cyan-400/60" /></label>
                  <label className="space-y-1"><span>To</span>
                    <input type="date" value={examTo} min={examFrom || undefined} onChange={e => setExamTo(e.target.value)} aria-label="Report uploaded to"
                      className="w-full bg-black/60 border border-white/15 rounded-lg px-2 py-1.5 text-white/85 focus:outline-none focus:border-cyan-400/60" /></label>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[['Last 7 days', 7], ['Last 30 days', 30], ['Last year', 365]].map(([label, days]) => (
                    <button key={days} type="button" onClick={() => setRange(days)} className="rounded-full border border-white/15 px-2.5 py-1 hover:text-white hover:border-white/30">{label}</button>
                  ))}
                  {dateFiltered && <button type="button" onClick={() => { setExamFrom(''); setExamTo(''); }} className="rounded-full border border-rose-400/30 text-rose-200 px-2.5 py-1 hover:bg-rose-500/10">Clear</button>}
                </div>
                <p className="mt-2 text-[11px] text-white/65">Shows patients with at least one EEG report uploaded in this period.</p>
              </details>
              <div className="flex items-center justify-between gap-2 text-[11px] text-white/65">
                <span>{filtering ? `Showing ${shown.length} of ${pool.length}` : `${pool.length} patient${pool.length === 1 ? '' : 's'}`}</span>
                <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort patients"
                  className="bg-black/60 border border-white/15 rounded-lg px-2 py-1 text-[11px] text-white/80 focus:outline-none focus:border-cyan-400/60">
                  {Object.entries(PATIENT_SORTS).map(([id, o]) => <option key={id} value={id}>{o.label}</option>)}
                </select>
              </div>
              {pool.length === 0 && (
                <div className="text-sm text-white/65">{view === 'archived' ? 'No archived patients.' : 'No patients yet. Create one to get started.'}</div>
              )}
              {pool.length > 0 && shown.length === 0 && (
                <div className="text-sm text-white/65">No patients match{search && <> "{search}"</>}{dateFiltered && ' in this date range'}.{view === 'active' && overview.stats.archived_patients > 0 && ' Archived patients are listed under Archived.'}</div>
              )}
              <div className="space-y-2 max-h-[62vh] overflow-y-auto pr-1">
                {shown.map(p => (
                  <button key={p.id} onClick={() => choose(p.id)}
                    className={`w-full text-left rounded-2xl border px-4 py-3 transition ${selected === p.id ? 'border-cyan-400/50 bg-cyan-500/10' : 'border-white/10 bg-black/50 hover:border-white/25'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-white truncate">{p.name}</span>
                      {p.unread > 0 && <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-cyan-400 text-black text-[11px] font-bold flex items-center justify-center">{p.unread}</span>}
                    </div>
                    <div className="text-xs text-white/65 mt-0.5 flex justify-between gap-2">
                      <span className="font-mono">{p.patient_code}</span>
                      <span>{p.evaluation_count} report{p.evaluation_count === 1 ? '' : 's'}</span>
                    </div>
                    {p.last_evaluation && <div className="text-[11px] mt-1 text-white/65">Last report {formatDate(p.last_evaluation, false)}</div>}
                    {p.last_prob_ad !== null && (
                      <div className="text-[11px] mt-1" style={{ color: VERDICT_TEXT_COLOR[verdictOf(p.last_prob_ad)] }}>Latest AI: {verdictOf(p.last_prob_ad) === 'uncertain' ? 'uncertain, ' : ''}{pct(p.last_prob_ad)} AD</div>
                    )}
                  </button>
                ))}
              </div>
            </div>
            <div className="lg:col-span-3 min-w-0">
              {selected
                ? <PatientDetail key={selected} patientId={selected} visible={tab === 'patients'} onListChanged={load} doctor={doc} focusReport={focusReport}
                    onDeleted={() => { setSelected(null); load(); }} />
                : <GlassCard className="!bg-black/85 text-sm text-white/70">Select or create a patient.</GlassCard>}
            </div>
          </div>
        {tab === 'suggestions' && <SuggestionsPanel />}
      </div>

      {creating && <NewPatientModal onClose={() => { setCreating(false); load(); }} onCreated={(id) => { load(); setView('active'); choose(id); }} />}
    </DashboardFrame>
  );
}
