# How to Install and Run

This guide takes you from nothing to a running app in about 10 minutes. No programming knowledge is needed.

> **Reminder:** this is a research and education project. The AI result is a screening aid, **not a diagnosis**.

---

## What you need

| Item | Details |
|---|---|
| Computer | Windows 10/11, macOS or Linux. 8 GB RAM is enough. No graphics card needed. |
| Python | **3.10, 3.11 or 3.12** from <https://www.python.org/downloads/>. Python 3.13 is not supported yet. On Windows, tick **"Add Python to PATH"** during installation. |
| Disk space | About 3 GB (most of it is PyTorch). |
| Internet | Needed for the first install only. After that the app works offline (only the moving brain background needs internet). Your EEG data never leaves your computer. |

---

## Step 1: Download the project

**Option A, with Git:**

```bash
git clone https://github.com/KKartik1421/Alzheimer-Detection-using-Deep-Learning.git
cd Alzheimer-Detection-using-Deep-Learning
```

**Option B, without Git:** on the GitHub page click **Code → Download ZIP**, then unzip it to a folder whose path
has no special characters, for example `C:\Alzheimer-Detection`.

---

## Step 2: Install (first time only)

### Windows

Double-click **`install.bat`**, or in Command Prompt:

```cmd
cd /d C:\path\to\Alzheimer-Detection-using-Deep-Learning
install.bat
```

PowerShell users can run `.\install.ps1` instead.

### macOS / Linux

```bash
chmod +x install.sh run_demo.sh
./install.sh
```

The installer creates a private Python environment in the `.venv` folder and installs PyTorch and the other
libraries. It takes 3–10 minutes, depending on your internet speed.

---

## Step 3: Start the app

### Windows

Double-click **`run_demo.bat`**, or in Command Prompt:

```cmd
run_demo.bat
```

### macOS / Linux

```bash
./run_demo.sh
```

Your browser opens **<http://localhost:5000>**. Keep the black terminal window open while you use the app.

**To stop the app:** click the terminal window and press **Ctrl + C** (or just close the window).

> **First start:** the training data is stored on GitHub in three parts (GitHub does not accept files over
> 100 MB). The app joins them into `dataset/L200/APAVA/X.dat` automatically the first time it starts. This
> takes a few seconds and happens only once.

You can also start the server directly: `.venv\Scripts\python.exe app.py` (Windows) or
`.venv/bin/python app.py` (macOS/Linux).

---

## Step 4: Use it

### Launch Studio (no login needed)

Click **Launch Studio** in the top menu.

- **APAVA cohort:** pick any of the 23 real subjects and click **Run Diagnostic AI**.
- **Samples:** ready-made recordings, including two hospital-style EDF files.
- **Upload** (after logging in): a raw EEG recording (EDF/EDF+, BDF, GDF, EEGLAB `.set`, Neuroscan `.cnt`,
  FIF or a BrainVision `.zip`) or a 16-column CSV file.

### Accounts (top-right **Log in**)

A fresh installation has **no accounts**. Create them from the Login page:

| Role | How to create the account | What they can do |
|---|---|---|
| **Doctor** | *Log in → Doctor → Create a doctor account* (a medical registration number is required) | Add patients, upload their EEG, run the AI, write reports and prescriptions, release reports, message patients |
| **Patient** | The doctor creates the patient and gives them a **Patient ID** and **access code**. The patient logs in with the doctor's registration number, the Patient ID and the code | See released reports, view their EEG, message their doctor |
| **User** (student / researcher) | *Log in → Patient / User → I'm a user → Create a free user account* | Upload and analyse their own EEG files, download converted CSVs |
| **Developer** | *Log in → Developer*, using the key in `instance/developer_key.txt` (created on first start) | See account activity, answer doctors' suggestions, download de-identified shared recordings |

When you sign up, the app shows a **recovery code** once. Write it down: it lets you set a new password if you
forget yours. Change your password or get a new code under the account menu → **Password & account**.

### Where your data is stored

Everything stays on your computer, in the `instance/` folder (created on first start, never uploaded to GitHub):

- `portal.db`: accounts, patients, reports and messages. Passwords are stored only as secure hashes.
- `uploads/`: converted EEG signals and attachments.
- `secret_key.txt` and `developer_key.txt`: keep these private.

To start completely fresh, stop the app and delete the `instance/` folder.

---

## Optional: train the model again

The trained model is already included in `checkpoints/`, so you **don't need to train** to use the app.
To retrain it on the APAVA data:

| System | Command |
|---|---|
| Windows (cmd) | `train_apava.bat` |
| Windows (PowerShell) | `.\train_apava.ps1` |
| macOS / Linux | see the command inside `train_apava.ps1` and run it with `.venv/bin/python run.py ...` |

- Training takes about **10–25 minutes** on a normal laptop CPU.
- After each round (epoch) it checks the model on 4 validation people and keeps the best version.
  It stops when 15 rounds in a row bring no improvement.
- The new model **replaces** the one in `checkpoints/`. Restart the app to use it.
- Scores are written to `results/LEADv2/supervised/LEADv2/S-APAVA-Run/results.txt`.

**The included APAVA data is already cleaned** (0.5–45 Hz band-pass filter and 50/60 Hz mains-hum notch).
If you download the raw data from the original source instead, clean it first; see
[Data source](../README.md#data-source-please-read) in the main README.

---

## Optional: use your own AI engine (new data and model)

Think of the app as a car: the AI model and its data are the engine. You can put in another engine; the rest of
the app stays the same. The **AI Engine** page in the app shows the same steps, with the exact folder on your
computer and a live check of the files.

**1. Sort your recordings.** The app makes these folders when it starts. Put the raw files in; do not clean or convert
them. One file or one folder per person, at least 5 people in each group (many more is better):

```
recordings/
├── alzheimers/
└── healthy/
```

**2. Train** (outside the app). Raw EDF, BDF, SET… files are cleaned the same way the app cleans uploads.

```cmd
.venv\Scripts\python.exe train_engine.py --recordings recordings --name "My engine"
```

To keep your own computer free, train online instead (Google Colab, Kaggle or another notebook service). You need two
files: `code.zip`, which the **AI Engine** page downloads for you, and `recordings.zip`, your zipped `recordings`
folder. The page has the steps and the cell to copy for each platform. Remove patient names first, and never upload
`instance/`.

If your data is already prepared as `meta.json`, `X.dat` and `y.dat`, use `--data path\to\folder` instead of `--recordings`.

**3. Copy the files** from `engine_ready/my-engine/` into the `engine/` folder. The app checks them, switches and
refreshes its pages by itself. If a file is missing or wrong, it says so on the AI Engine page and keeps using the
built-in engine. To go back, move the files out of `engine/`. If Windows says a file is in use, click **Try again**.

| File | What it is |
|---|---|
| `checkpoint.pth` | The trained model (LEADv2: 16 electrodes, 200 samples, 2 classes) |
| `engine.json` | Name, settings, which people were kept for testing, and the test result |
| `meta.json` | `N` clips, `T` = 200, `C` = 16 |
| `X.dat` | float32, `N × 200 × 16`, µV, cleaned; electrodes in the order C3, C4, F3, F4, F7, F8, Fp1, Fp2, O1, O2, P3, P4, T7, T8, P7, P8 |
| `y.dat` | float32, `N × 3`: label (0 = healthy, 1 = Alzheimer's), person number, sampling rate |

- Saved reports keep the result of the engine that made them.
- `engine/`, `engine_ready/` and `recordings/` are ignored by git, so they are never published.
- The 45–55% "Uncertain" range was chosen for the built-in model; a new engine may need its own check.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "Python was not found" | Reinstall Python 3.10–3.12 with **Add Python to PATH** ticked, then run the installer again. |
| Installation stops with an error | Check your internet connection and run the installer again; it continues where it stopped. |
| "Port 5000 is in use" or the page does not open | Close other copies of the app (or restart the computer), then start it again. |
| The page is blank | Use an up-to-date Chrome, Edge or Firefox, and check that the `static/vendor` folder was downloaded. |
| "X.dat and its parts are missing" | The download is incomplete. Download or clone the repository again. |
| An EDF upload is refused | The recording must contain the 16 electrodes Fp1, Fp2, F3, F4, F7, F8, C3, C4, P3, P4, O1, O2, T7/T3, T8/T4, P7/T5 and P8/T6. |
| Forgot a password | On the login page click **Forgot password?** and enter your recovery code (shown at sign-up, or created under **Password & account**). |
| Lost the recovery code too | On the computer that runs the app: `.venv\Scripts\python.exe reset_password.py` (macOS/Linux: `.venv/bin/python reset_password.py`). |
| A patient lost the access code | The doctor opens the patient and clicks **New access code**. |
