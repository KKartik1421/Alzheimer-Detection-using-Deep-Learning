// ============================================================================
// AI ENGINE PAGE: which engine is running, where to put a new one and how to
// train it. The page follows the engine/ folder live (see engine_watch.js).
// ============================================================================

const ENGINE_FILE_NOTES = {
  'checkpoint.pth': ['The trained AI model', 'needed'],
  'engine.json': ['Its name, settings and test result', 'needed'],
  'meta.json': ['The size of the dataset', 'dataset'],
  'X.dat': ['The cleaned one-second EEG clips', 'dataset'],
  'y.dat': ['Which person each clip belongs to, healthy or Alzheimer\'s', 'dataset'],
};

const ENGINE_STATES = {
  builtin: ['Built-in engine', 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200'],
  custom: ['Your engine', 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'],
  checking: ['Checking new files…', 'border-amber-400/40 bg-amber-500/10 text-amber-200'],
  problem: ['New files have a problem', 'border-rose-400/40 bg-rose-500/10 text-rose-200'],
};

const PACKAGES = 'mne einops timm reformer-pytorch linear-attention-transformer';
const COLAB_CODE = `!python -m zipfile -e /content/code.zip /content/project
!python -m zipfile -e /content/recordings.zip /content/data
%cd /content/project
!pip install -q ${PACKAGES}
!python train_engine.py --recordings /content/data --name "My engine" --zip
from google.colab import files
files.download('engine_ready/my-engine.zip')`;
const KAGGLE_CODE = `import glob, os, shutil, zipfile
for z in glob.glob('/kaggle/input/**/*.zip', recursive=True):
    if os.path.basename(z) in ('code.zip', 'recordings.zip'):
        zipfile.ZipFile(z).extractall('/tmp/unzipped/' + os.path.basename(z)[:-4])
def find(name):
    return next(f for root in ('/tmp/unzipped', '/kaggle/input') for f in glob.glob(f'{root}/**/{name}', recursive=True))
shutil.copytree(os.path.dirname(find('train_engine.py')), '/tmp/project', dirs_exist_ok=True)
data = os.path.dirname(find('alzheimers'))
%cd /tmp/project
!pip install -q ${PACKAGES}
!python train_engine.py --recordings "{data}" --name "My engine" --zip
shutil.copy('engine_ready/my-engine.zip', '/kaggle/working/')`;
const OTHER_CODE = `!python -m zipfile -e code.zip project
!python -m zipfile -e recordings.zip data
%cd project
!pip install -q torch torchvision numpy pandas scipy scikit-learn matplotlib tqdm sympy natsort ${PACKAGES}
!python train_engine.py --recordings ../data --name "My engine" --zip`;

const fileSize = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

function CopyBox({ text, label }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (e) { /* the text can still be selected by hand */ }
  };
  return (
    <div className="rounded-xl border border-white/15 bg-black/70 min-w-0">
      <div className="flex items-center justify-between gap-3 px-4 pt-2.5">
        <span className="text-[11px] text-white/70">{label}</span>
        <button onClick={copy} className="text-xs text-cyan-300 hover:text-cyan-200">{copied ? 'Copied' : 'Copy'}</button>
      </div>
      <pre className="px-4 pb-3 pt-1 text-xs leading-relaxed text-white/90 font-mono whitespace-pre-wrap [overflow-wrap:anywhere] select-text">{text}</pre>
    </div>
  );
}

function EngineStatus({ status }) {
  if (!status) return <GlassCard>Looking at the engine…</GlassCard>;
  const [stateLabel, stateClass] = ENGINE_STATES[status.state];
  const t = status.test;
  const facts = [
    ['Running now', status.name],
    ['People in its data', status.people ? `${status.people.total} (${status.people.ad} Alzheimer's, ${status.people.hc} healthy)` : 'No dataset'],
    ['One-second clips', status.people ? status.people.clips.toLocaleString() : '–'],
  ];
  if (t) facts.push(['Test on people it never saw', `${t.right} of ${t.people} right, ${t.uncertain} uncertain, ${t.wrong} wrong`]);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <GlassCard className="min-w-0">
        <span className={`inline-block rounded-full border px-3 py-1 text-xs font-medium ${stateClass}`} aria-live="polite">{stateLabel}</span>
        <dl className="mt-5 space-y-3">
          {facts.map(([k, v]) => (
            <div key={k} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 border-b border-white/10 pb-2.5">
              <dt className="text-sm text-white/75">{k}</dt>
              <dd className="text-sm font-medium text-white break-words min-w-0">{v}</dd>
            </div>
          ))}
        </dl>
        {status.state === 'checking' && <p className="mt-4 text-sm text-amber-100">New files found. The app waits until they are fully copied, then checks them. This takes a few seconds, longer for big files.</p>}
        {status.state === 'problem' && (
          <div role="alert" className="mt-4 rounded-xl border border-rose-400/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
            <strong>What to fix:</strong> {status.message}
            <div className="mt-1 text-rose-100/80">Until then the built-in engine does the predictions.</div>
          </div>
        )}
        {status.warnings.map((w) => <div key={w} className="mt-4 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">{w}</div>)}
      </GlassCard>

      <GlassCard className="min-w-0">
        <h3 className="text-lg font-semibold text-white">Put your engine files here</h3>
        <div className="mt-3"><CopyBox text={status.folder} label="Folder on this computer" /></div>
        <ul className="mt-4 space-y-2.5">
          {status.files.map((f) => {
            const [note, kind] = ENGINE_FILE_NOTES[f.name];
            const found = f.size !== null;
            return (
              <li key={f.name} className="flex items-start gap-3 text-sm">
                <span className={`mt-0.5 flex-none ${found ? 'text-emerald-300' : 'text-white/65'}`} aria-hidden="true">{found ? '✓' : '○'}</span>
                <span className="min-w-0 flex-1"><span className="font-mono text-white">{f.name}</span> <span className="text-white/75">{note}{kind === 'dataset' ? ' (dataset)' : ''}</span></span>
                <span className={`flex-none text-xs mt-0.5 ${found ? 'text-emerald-200' : 'text-white/70'}`}>{found ? fileSize(f.size) : 'not there'}</span>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-xs text-white/75 leading-relaxed">
          The three dataset files belong together. Without them the new model still makes the predictions, but the Studio keeps showing the APAVA people.
          An empty folder is normal: it means the built-in engine is running.
        </p>
      </GlassCard>
    </div>
  );
}

const MIN_PEOPLE = 5; // per group, the same number as in train_engine.py
const Path = ({ children }) => <span className="font-mono text-white/95 [overflow-wrap:anywhere]">{children}</span>;

function Steps({ items }) {
  return (
    <ol className="space-y-3">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3 text-sm text-white/80 leading-relaxed">
          <span className="flex-none h-6 w-6 rounded-full border border-cyan-400/40 bg-cyan-500/10 text-cyan-200 text-xs font-semibold flex items-center justify-center">{i + 1}</span>
          <div className="min-w-0 flex-1 space-y-3">{item}</div>
        </li>
      ))}
    </ol>
  );
}

const Note = ({ children }) => <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100 leading-relaxed">{children}</div>;

// Step 1: the two folders, with a live count of the people in them
function SortRecordings({ rec }) {
  const groups = [['alzheimers', "Alzheimer's patients", rec.ad], ['healthy', 'Healthy people', rec.hc]];
  const missing = groups.filter(([, , n]) => n < MIN_PEOPLE).map(([folder, , n]) => `${MIN_PEOPLE - n} more in ${folder}`);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <GlassCard className="min-w-0">
        <h3 className="text-lg font-semibold text-white">Put the raw recordings here</h3>
        <p className="mt-2 text-sm text-white/75 leading-relaxed">The app already made this folder, with two folders inside. Copy each person's recording into the right one.</p>
        <div className="mt-4"><CopyBox text={rec.folder} label="Folder on this computer" /></div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {groups.map(([folder, who, n]) => (
            <div key={folder} className="rounded-xl border border-white/15 bg-black/50 p-4 min-w-0">
              <Path>{folder}</Path>
              <div className={`mt-1 text-2xl font-semibold ${n >= MIN_PEOPLE ? 'text-emerald-300' : 'text-white'}`}>{n}</div>
              <div className="text-xs text-white/75">{who}</div>
            </div>
          ))}
        </div>
        <p className={`mt-4 text-sm ${missing.length ? 'text-amber-100' : 'text-emerald-200'}`} aria-live="polite">
          {missing.length ? `Training needs at least ${MIN_PEOPLE} people in each folder. Still missing: ${missing.join(' and ')}.` : 'Enough people to start. Go to step 2.'}
        </p>
      </GlassCard>
      <GlassCard className="min-w-0">
        <h3 className="text-lg font-semibold text-white">What to put in</h3>
        <ul className="mt-3 space-y-3 text-sm text-white/80 leading-relaxed list-disc pl-5">
          <li><strong className="text-white">Raw files are fine.</strong> Use the file the EEG machine made: EDF, BDF, GDF, SET, CNT or FIF. CSV works too.</li>
          <li><strong className="text-white">Do not clean or convert anything.</strong> The training removes the noise, picks the 16 electrodes and cuts one-second pieces by itself.</li>
          <li><strong className="text-white">One file per person.</strong> If a person has several files, put them in one folder with that person's name, inside the right group.</li>
          <li><strong className="text-white">BrainVision recordings</strong> are three files (.vhdr, .vmrk, .eeg). Zip the three together, one ZIP per person.</li>
          <li><strong className="text-white">Check the folder twice.</strong> The folder is how the AI learns who is ill and who is healthy. A person in the wrong folder teaches it something wrong.</li>
          <li><strong className="text-white">Keep the groups similar in size.</strong> Otherwise the AI leans towards the bigger group.</li>
        </ul>
      </GlassCard>
    </div>
  );
}

const TRAIN_WAYS = [
  ['laptop', 'This computer', 'Simplest. Nothing leaves your computer, but it is busy while it trains.'],
  ['colab', 'Google Colab', 'Trains on Google\'s computer, so yours stays free for work or games.'],
  ['kaggle', 'Kaggle', 'Also online. It can keep running after you close the browser.'],
  ['other', 'Another platform', 'Any paid or free service that gives you a Python notebook.'],
];

// The two files every online platform needs
function OnlineFiles() {
  return (
    <GlassCard className="min-w-0">
      <h3 className="text-lg font-semibold text-white">First, get two files ready</h3>
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-white/15 bg-black/50 p-4 min-w-0">
          <Path>code.zip</Path>
          <p className="mt-1 text-sm text-white/75 leading-relaxed">The training code, less than 1 MB. It holds no patients and no accounts.</p>
          <a href="/api/engine/code.zip" download="code.zip" className="mt-3 inline-block rounded-full border border-cyan-400/50 bg-cyan-500/15 px-4 py-2 text-sm font-semibold text-cyan-100 hover:bg-cyan-500/25">Download code.zip</a>
        </div>
        <div className="rounded-xl border border-white/15 bg-black/50 p-4 min-w-0">
          <Path>recordings.zip</Path>
          <p className="mt-1 text-sm text-white/75 leading-relaxed">Your data. Right-click the <Path>recordings</Path> folder from step 1 and choose “Compress to ZIP file” (Windows 10: Send to → Compressed folder).</p>
        </div>
      </div>
      <p className="mt-4 text-sm text-white/80 leading-relaxed">The names must be exactly <Path>code.zip</Path> and <Path>recordings.zip</Path>, not “code (1).zip”.</p>
      <div className="mt-4"><Note><strong>Protect the patients.</strong> Hospital files often contain names, and file names can too. Remove them, and only upload recordings you are allowed to share. Never upload the <Path>instance</Path> folder: it holds this app's accounts and patients.</Note></div>
    </GlassCard>
  );
}

function TrainEngine({ status }) {
  const [way, setWay] = useState('laptop');
  const windows = status.project.includes('\\');
  const sep = windows ? '\\' : '/';
  const quote = (p) => (/\s/.test(p) ? `"${p}"` : p);
  const command = `${quote(status.python)} ${quote(status.project + sep + 'train_engine.py')} --recordings ${quote(status.recordings.folder)} --name "My engine"`;
  const ready = `${status.project}${sep}engine_ready${sep}my-engine`;
  const unzip = <p>Unzip <Path>my-engine.zip</Path>. The five engine files are inside. Go to step 3.</p>;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" role="group" aria-label="Where do you want to train?">
        {TRAIN_WAYS.map(([key, title, text]) => (
          <button key={key} onClick={() => setWay(key)} aria-pressed={way === key}
            className={`text-left rounded-2xl border p-4 transition ${way === key ? 'border-cyan-400/70 bg-cyan-500/15' : 'border-white/15 bg-black/40 hover:border-white/35'}`}>
            <div className="text-sm font-semibold text-white">{title}</div>
            <div className="mt-1 text-xs text-white/75 leading-relaxed">{text}</div>
          </button>
        ))}
      </div>

      {way !== 'laptop' && <OnlineFiles />}

      <GlassCard className="min-w-0">
        {way === 'laptop' && (
          <Steps items={[
            windows ? <p>Press the <strong className="text-white">Windows key</strong>, type <Path>cmd</Path> and press Enter. A black window opens.</p>
              : <p>Open the <strong className="text-white">Terminal</strong>.</p>,
            <><p>Copy this line, paste it into that window and press Enter. It is made for this computer, so you do not need to change anything.</p>
              <CopyBox text={command} label={windows ? 'Command Prompt' : 'Terminal'} /></>,
            <p>Wait, and keep the window open. About 10 people take very roughly 10 to 30 minutes, 50 people 30 minutes to 2 hours. It counts rounds (“epochs”) and stops by itself.</p>,
            <><p>When it says <strong className="text-white">Done</strong>, your engine is in this folder. Go to step 3.</p><CopyBox text={ready} label="Your finished engine" /></>,
          ]} />
        )}
        {way === 'colab' && (
          <Steps items={[
            <p>Open <a className="text-cyan-300 underline" href="https://colab.research.google.com" target="_blank" rel="noreferrer">colab.research.google.com</a>, sign in with a Google account and make a new notebook.</p>,
            <p>In the menu choose <strong className="text-white">Runtime → Change runtime type → GPU</strong> and save.</p>,
            <p>Click the <strong className="text-white">folder icon</strong> on the left and drag <Path>code.zip</Path> and <Path>recordings.zip</Path> into the list. Wait until both have finished uploading.</p>,
            <><p>Paste this into the empty cell and press the Play button.</p><CopyBox text={COLAB_CODE} label="One Colab cell" /></>,
            <p>Use your computer for anything else, but <strong className="text-white">keep the Colab tab open</strong>. If Colab disconnects, it deletes the uploaded files and you have to start again.</p>,
            <p>At the end <Path>my-engine.zip</Path> downloads by itself.</p>,
            unzip,
          ]} />
        )}
        {way === 'kaggle' && (
          <Steps items={[
            <p>Open <a className="text-cyan-300 underline" href="https://www.kaggle.com" target="_blank" rel="noreferrer">kaggle.com</a>, sign in and verify your phone number in the settings. Kaggle asks for this before it gives you a GPU and internet.</p>,
            <p>Choose <strong className="text-white">Create → New Dataset</strong>, add both ZIP files and keep it <strong className="text-white">Private</strong>.</p>,
            <p>Choose <strong className="text-white">Create → New Notebook</strong> and add your dataset with <strong className="text-white">Add Input</strong>. In the notebook settings switch on a <strong className="text-white">GPU</strong> and <strong className="text-white">Internet</strong>.</p>,
            <><p>Delete the example code and paste this into the cell.</p><CopyBox text={KAGGLE_CODE} label="One Kaggle cell" /></>,
            <p>Choose <strong className="text-white">Save Version → Save & Run All</strong>. Now you can close the browser; it keeps running.</p>,
            <p>When it has finished, open the notebook's <strong className="text-white">Output</strong> tab and download <Path>my-engine.zip</Path>.</p>,
            unzip,
          ]} />
        )}
        {way === 'other' && (
          <Steps items={[
            <p>Rent or open a computer with Python 3.10 or newer, an NVIDIA GPU and a notebook (Jupyter).</p>,
            <p>Upload <Path>code.zip</Path> and <Path>recordings.zip</Path> into the folder where the notebook is.</p>,
            <><p>Paste this into a cell and run it.</p><CopyBox text={OTHER_CODE} label="One notebook cell" /></>,
            <p>Download <Path>project/engine_ready/my-engine.zip</Path>. On a paid service, switch the computer off afterwards, or it keeps costing money. Delete the recordings there too.</p>,
            unzip,
          ]} />
        )}
      </GlassCard>
      {way !== 'laptop' && <p className="text-xs text-white/70 leading-relaxed">Menus on these websites change from time to time, so a button may have a slightly different name. For your first try, use about 5 people per group.</p>}
    </div>
  );
}

const QUESTIONS = [
  ['Should I use the Upload button in the Launch Studio instead?', 'No. That button tests one person: "does this EEG look like Alzheimer\'s?" It teaches the AI nothing. To teach it, use the recordings folder on this page.'],
  ['Do I have to convert my files to CSV?', 'No. The training reads the raw hospital files and does everything itself: it cleans them, picks the electrodes and cuts them.'],
  ['I only have new data, no trained model. Is that enough?', 'Not yet. Data is like fuel, and the trained model is the engine that runs on it. Do step 2 first; it makes the model from your data.'],
  ['My graphics card is weak. Can I still train here?', 'Yes. This AI is small. On Windows the installed version trains on the processor and does not use the graphics card or its memory. A game can still slow down, because it needs the processor too. Then train online.'],
  ['When is training online the better choice?', 'When you have hundreds of people, or when you want your computer free while it trains.'],
  ['Can I use 2-second or 4-second pieces?', 'No. The AI, the training and the uploads all use one-second pieces, and an engine with another length is refused. One second gives the AI more examples, and the app averages many pieces for each person.'],
  ['How many people do I need?', `At least ${MIN_PEOPLE} in each group, or training does not start. That is enough to try it out, not to trust it. The built-in engine learned from 15 people and is still often unsure, so a better one needs many more.`],
  ['It stopped or says SKIPPED. What now?', 'Read the line after STOPPED or SKIPPED; it says what is wrong. Usually an electrode is missing, a recording is too short, or a group has too few people. A skipped person is left out and the others are still used.'],
  ['It says the folder already holds a finished engine.', 'You trained with this name before. Change "My engine" at the end of the command to another name. The finished folder gets that name too.'],
  ['The page says my new files have a problem.', 'The box at the top says what to fix. Usually a file is missing, or files from two different engines were mixed. The built-in engine keeps working until it is fixed.'],
  ['How do I go back to the old engine?', 'Move your files out of the engine folder. The built-in engine is never deleted. If Windows says a file is in use, click Try again.'],
  ['What happens to old reports?', 'They keep their result and say which engine made them. To analyse a recording with the new engine, upload it again.'],
  ['Can I trust the new engine?', 'Look at "Test on people it never saw" at the top of this page after the switch. With only a few test people this is a rough hint. The result is always a screening aid, never a diagnosis.'],
  ['My data is already cleaned and cut.', 'If you have meta.json, X.dat and y.dat, use --data and that folder in the command instead of --recordings. The data must be cleaned like uploads in this app (0.5–45 Hz, mains hum removed); the training checks this.'],
  ['Are my recordings published on GitHub?', 'No. The recordings, engine_ready and engine folders are set to stay out of GitHub.'],
];

function EnginePage() {
  const [status, setStatus] = useState(null);
  useEffect(() => {
    const update = (e) => setStatus(e.detail);
    window.addEventListener('engine-status', update);
    fetch('/api/engine').then(r => r.json()).then(setStatus).catch(() => {});
    return () => window.removeEventListener('engine-status', update);
  }, []);
  const folders = [
    ['recordings', 'Raw vegetables', 'You put the raw EEG files here.'],
    ['train_engine.py', 'The cook', 'Washes, cuts and cooks: it cleans the files and trains the AI.'],
    ['engine_ready', 'The finished dish', 'Your new engine appears here.'],
    ['engine', 'The dining table', 'You put the finished engine here, and the app uses it.'],
  ];
  return (
    <>
      <PageHero
        badge="Change the AI"
        badgeIcon={<BrainIcon className="h-3.5 w-3.5" />}
        accent="emerald"
        title="AI Engine"
        subtitle="Think of this app as a car. The AI model and its data are the engine. You can put in a bigger engine, and the rest of the car stays the same. This page shows you how, step by step."
      />
      <Section className="!pt-2"><EngineStatus status={status} /></Section>

      <Section eyebrow="Overview" title="How it works" className="!pt-2"
        intro="You need no programming. You copy files, run one command and copy files again. It works like cooking:">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {folders.map(([name, like, text]) => (
            <GlassCard key={name} className="!p-5 min-w-0">
              <Path>{name}</Path>
              <h3 className="mt-2 text-base font-semibold text-white">{like}</h3>
              <p className="mt-1 text-sm text-white/75 leading-relaxed">{text}</p>
            </GlassCard>
          ))}
        </div>
      </Section>

      {status && (
        <>
          <Section id="recordings" eyebrow="Step 1" title="Sort your recordings" className="!pt-2"><SortRecordings rec={status.recordings} /></Section>
          <Section id="train" eyebrow="Step 2" title="Train your engine" className="!pt-2"
            intro="Training means the AI studies your recordings. It happens outside this app. Choose where:"><TrainEngine status={status} /></Section>
          <Section id="install" eyebrow="Step 3" title="Put the engine in the app" className="!pt-2">
            <GlassCard className="min-w-0">
              <Steps items={[
                <p>Open the folder with your finished engine. You see five files: <Path>checkpoint.pth</Path>, <Path>engine.json</Path>, <Path>meta.json</Path>, <Path>X.dat</Path> and <Path>y.dat</Path>.</p>,
                <><p>Copy all five into this folder. Keep the <Path>README.txt</Path> that is already there.</p><CopyBox text={status.folder} label="The engine folder on this computer" /></>,
                <p>That is all. The app checks the files, switches to your engine and refreshes its pages. No restart is needed. The box at the top of this page then says <strong className="text-white">Your engine</strong>, and the Launch Studio shows your people.</p>,
              ]} />
            </GlassCard>
          </Section>
        </>
      )}

      <Section eyebrow="Help" title="Questions and problems" className="!pt-2">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
          {QUESTIONS.map(([q, a]) => (
            <details key={q} className="group rounded-2xl border border-white/15 bg-black/40 px-5 py-4 open:border-cyan-400/40">
              <summary className="cursor-pointer text-sm font-semibold text-white">{q}</summary>
              <p className="mt-3 text-sm text-white/80 leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
      </Section>
      <StudioBanner />
    </>
  );
}

renderSitePage(EnginePage);
