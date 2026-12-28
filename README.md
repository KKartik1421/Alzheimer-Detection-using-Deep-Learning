<div align="center">

# 🧠 Alzheimer's Detection using Deep Learning

**Screening scalp EEG for signs of Alzheimer's disease with a transformer model, inside a complete web platform for doctors, patients and researchers.**

![Version](https://img.shields.io/badge/Version-2.0-10b981)
![Python](https://img.shields.io/badge/Python-3.10–3.12-3776AB?logo=python&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-LEADv2-EE4C2C?logo=pytorch&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-backend-000000?logo=flask&logoColor=white)
![React](https://img.shields.io/badge/React_18-frontend-61DAFB?logo=react&logoColor=black)
![License](https://img.shields.io/badge/License-CC_BY--NC--SA_4.0-lightgrey)

[**📘 Understanding the Project (for Dummies)**](docs/Understanding_the_Project_for_Dummies.pdf) ·
[**⚙️ How to Install and Run**](docs/HOW_TO_INSTALL_AND_RUN.md) ·
[**📄 Project Report**](docs/LEAD_Minor_Project_Report.pdf)

<img src="docs/screenshots/home.jpg" alt="Home page of the app" width="900">

</div>

> [!IMPORTANT]
> This is a student research and education project. The AI gives a **screening aid, not a diagnosis**.
> Only a qualified doctor can diagnose Alzheimer's disease. It is not a certified medical device.

---

## 📌 Table of contents

- [What this project does](#-what-this-project-does)
- [What's new in version 2](#-whats-new-in-version-2)
- [Screenshots](#-screenshots)
- [Quick start](#-quick-start)
- [Use your own data: the AI engine](#-use-your-own-data-the-ai-engine)
- [How it works](#-how-it-works)
- [The model and its results](#-the-model-and-its-results)
- [Tech stack](#-tech-stack)
- [Project structure](#-project-structure)
- [Documents](#-documents)
- [Data source (please read)](#data-source-please-read)
- [Credits and license](#-credits-and-license)

---

## 💡 What this project does

Alzheimer's disease slowly damages the brain, and one early sign shows up in the brain's electrical activity:
**the brain waves slow down**. An **EEG** (electroencephalogram) records this activity with small electrodes
on the scalp. It is cheap, quick, painless and available in most hospitals, unlike MRI or PET scans.

This project:

1. **Reads an EEG recording** in hospital formats (EDF, BDF, GDF, EEGLAB, FIF, BrainVision…) or as a CSV file.
2. **Cleans and standardises it**: picks 16 electrodes, filters out noise, resamples to 200 Hz and cuts it into
   one-second clips.
3. **Runs a deep-learning model (LEADv2)** on every clip and averages the results into one answer per person:
   the **probability of Alzheimer's** vs **healthy**.
4. **Shows everything in a web app**: a live EEG viewer (the *Launch Studio*), simple brain-wave measures
   such as the theta/alpha ratio, and portals for **doctors, patients, users and developers**.
5. **Lets you change the AI engine**: train the model on your own recordings, put the result in a folder, and the
   app switches to it by itself.

New to EEG or machine learning? Start with
[**Understanding the Project for Dummies**](docs/Understanding_the_Project_for_Dummies.pdf). It explains every
idea with everyday examples, no background needed.

---

## ✨ What's new in version 2

**The short version:** you can now put in your own trained AI without changing the app, the results are more honest,
many bugs are fixed, and the app works without internet.

### 🚗 A changeable AI engine
Think of the app as a car. The AI model and its data are the **engine**; now you can change it and keep the rest of the car.

- Put five files in the `engine/` folder. The app checks them, switches by itself and refreshes its pages. No restart.
- A broken, missing or half-copied file never stops the app: it says what to fix and keeps the built-in engine running.
- `train_engine.py` cleans raw recordings, trains the model, tests it and packs the result, in one command.
- The new **AI Engine** page teaches every step, for your own computer, Google Colab, Kaggle or any other platform.
- Every new report says which engine made it.

### 🩺 More honest results
- Results between 45 % and 55 % are now shown as **Uncertain** instead of picking a side.
- If the AI fails, or a recording is blank, the app says so. Before, it could still show a result.
- The **dominant frequency** was wrong for many recordings and is now measured in the clinical 4–13 Hz range.
- Clicking quickly between people can no longer mix up their results.

### 👩‍⚕️ Doctor and patient pages
- **AI results over time:** a chart of all reports of one patient, with a table view.
- Doctors can **edit patient details**.
- Unsaved report text survives switching tabs, being logged out and an engine change.
- Messages count as read only when the doctor opens them.
- A short connection problem shows a "Try again" button instead of an empty page.

### 🔐 Accounts and privacy
- **Change password**, and **Forgot password** with a one-time recovery code.
- Login pauses after several wrong passwords. Logging out or making a new access code really ends the old login.
- Patient names and IDs are hidden in the text developers see.

### 🎨 Design
- An opening animation on every page, brighter and easier-to-read text, and pages and prescriptions that fit on phones.
- The spelling mistake in the site name is corrected, and old accuracy numbers on the website are updated.

### ⚙️ Installation
- **Works without internet** after the installation: all libraries and fonts are included.
- The installer picks a Python version that works (3.10–3.12) instead of failing on a newer one.

The built-in model and its probabilities are **the same as in version 1**; only the app around it changed.

---

## 📸 Screenshots

| Launch Studio: EEG viewer and AI result | Doctor dashboard |
|:---:|:---:|
| <img src="docs/screenshots/launch_studio.jpg" width="440"> | <img src="docs/screenshots/doctor_dashboard.jpg" width="440"> |
| **Patient portal** | **Developer console** |
| <img src="docs/screenshots/patient_portal.jpg" width="440"> | <img src="docs/screenshots/developer_console.jpg" width="440"> |
| **AI Engine: the step-by-step training guide** | **Workflow: how a recording becomes a result** |
| <img src="docs/screenshots/ai_engine.jpg" width="440"> | <img src="docs/screenshots/workflow.jpg" width="440"> |

*All people in the screenshots are invented. Their reports use the sample recordings in this repository.*

---

## 🚀 Quick start

You need **Python 3.10, 3.11 or 3.12** ([download](https://www.python.org/downloads/); on Windows tick
*"Add Python to PATH"*). No graphics card is needed.

```bash
git clone https://github.com/KKartik1421/Alzheimer-Detection-using-Deep-Learning.git
cd Alzheimer-Detection-using-Deep-Learning
```

| | Windows | macOS / Linux |
|---|---|---|
| **1. Install** (first time only, 3–10 min) | double-click `install.bat` | `./install.sh` |
| **2. Run** | double-click `run_demo.bat` | `./run_demo.sh` |
| **3. Open** | <http://localhost:5000> | <http://localhost:5000> |

Then click **Launch Studio**, pick a subject or a sample and press **Run Diagnostic AI**.
To stop the app, press **Ctrl + C** in the terminal window.

👉 Full step-by-step instructions, accounts and troubleshooting:
[**How to Install and Run**](docs/HOW_TO_INSTALL_AND_RUN.md).

---

## 🚗 Use your own data: the AI engine

You can train the AI on your own recordings. No programming and no manual cleaning is needed.

| Step | What you do | What happens by itself |
|---|---|---|
| **1. Sort** | Put the raw EEG files in `recordings/alzheimers/` and `recordings/healthy/`, one file per person, at least 5 people in each | The **AI Engine** page counts the people and tells you if some are missing |
| **2. Train** | Run one command (below), or train online with the page's Colab and Kaggle steps | Filters the noise, cuts one-second clips, trains the model, tests it on people it never saw and packs five files in `engine_ready/my-engine/` |
| **3. Put in** | Copy the five files into `engine/` | The app checks them, switches to the new engine and refreshes its pages |

```cmd
.venv\Scripts\python.exe train_engine.py --recordings recordings --name "My engine"
```

To go back to the built-in engine, move the files out of `engine/`. The app never publishes these folders:
`recordings/`, `engine_ready/` and your files in `engine/` are ignored by git.

> [!WARNING]
> An engine is only as good as its data. Five people per group is enough to try it out, **not** to trust it.
> If you train online, remove patient names first and only upload recordings you are allowed to share.
> The training was tested on a normal computer; the Colab and Kaggle steps have not yet been run on those websites.

👉 Details and file formats: [**Use your own AI engine**](docs/HOW_TO_INSTALL_AND_RUN.md#optional-use-your-own-ai-engine-new-data-and-model).

---

## 🔬 How it works

```mermaid
flowchart LR
    A["EEG recording<br/>(EDF, BDF, CSV…)"] --> B["Pick 16 electrodes<br/>convert to µV"]
    B --> C["Filter 0.5–45 Hz<br/>remove 50/60 Hz hum"]
    C --> D["Resample to 200 Hz<br/>cut into 1-second clips"]
    D --> E["Normalise each clip<br/>(z-score)"]
    E --> F["LEADv2 transformer<br/>one prediction per clip"]
    F --> G["Average up to 120 clips<br/>one result per person"]
    G --> H["Alzheimer's probability<br/>+ brain-wave measures"]
```

**Inside the model.** Each one-second clip (16 electrodes × 200 readings) is cut into small patches of a
quarter second, like words in a sentence. Each patch gets "name tags" for its time position, the 3-D position
of its electrode on the head and the recording speed. A transformer then compares the patches **across time**
and **across electrodes**, and a learned gate combines the two views to decide: Alzheimer's or healthy.

**Why EEG?** Alzheimer's slows the brain's rhythms: more slow *theta* and *delta* waves, less of the calm
10 Hz *alpha* rhythm. The app also reports this directly as the **theta/alpha ratio** and the
**dominant frequency**, so a doctor can see *why* the AI leans one way.

---

## 📊 The model and its results

**LEADv2**: a gated temporal-spatial transformer (4 layers, 4 attention heads, ~1.2 million parameters),
trained with supervision on the **APAVA** dataset: 23 people (12 with Alzheimer's, 11 healthy), 9,282
one-second clips.

- People are split so that nobody appears in two groups: **15 for training**, **4 for validation** (choosing
  the best version during training) and **4 for the final test** (never seen during training).
- The training data is filtered exactly like uploaded files, and the two classes are **balanced** so the model
  does not lean towards the larger group.

| Test set (people never seen in training) | Result |
|---|---|
| Accuracy on single 1-second clips | **69.5 %** |
| AUROC on single clips (0.5 = guessing, 1.0 = perfect) | **0.74** |
| Per-person result (averaging 25 clips, as the app does) | **2 of 4 clearly correct, 2 too close to 50 % to call, none clearly wrong** |

When a result falls between 45 % and 55 %, the app says **Uncertain** instead of naming a group. Over all 23
people (including the ones it was trained on), 5 are uncertain, 17 are correct and 1 is wrong.

The test set has only 4 people, so these numbers come with wide uncertainty. Treat the model as a research
prototype.

> [!NOTE]
> The project report and the beginner's guide in `docs/` describe **version 1** of the app and an earlier model
> (62 % clip accuracy, AUROC 0.71), which was trained on unfiltered, unbalanced data. The numbers above are for the
> improved model included in this repository.

---

## 🛠 Tech stack

| Part | Technology |
|---|---|
| **Frontend** | React 18 (in the browser, via Babel), Tailwind CSS, HTML canvas for the EEG viewer. All libraries and fonts are in `static/vendor/`, so the app runs without internet |
| **Backend** | Python, Flask (REST API and web server) |
| **Database** | SQLite (`instance/portal.db`), passwords stored as secure hashes |
| **Deep learning** | PyTorch, LEADv2 transformer |
| **Signal processing** | MNE-Python, SciPy (Butterworth and notch filters, polyphase resampling, Welch spectrum), NumPy, pandas |

---

## 📁 Project structure

| Path | What it contains |
|---|---|
| `app.py` | ⭐ Backend web server: loads the model, runs the analysis, serves the pages |
| `portal.py` | ⭐ Accounts and database: doctor, patient, user and developer portals |
| `eeg_import.py` | ⭐ Converts hospital EEG files into the clean 16-channel format |
| `models/LEADv2.py`, `layers/` | ⭐ The AI model and its building blocks |
| `checkpoints/` | ⭐ The trained model weights the app uses |
| `engine/` | Put your own trained model and data here; the app switches to it by itself ([how](docs/HOW_TO_INSTALL_AND_RUN.md#optional-use-your-own-ai-engine-new-data-and-model)) |
| `engine_loader.py`, `train_engine.py` | Checks and loads the engine / trains a new one on your own recordings |
| `templates/`, `static/` | ⭐ Frontend: every web page and the Launch Studio |
| `dataset/L200/APAVA/` | The cleaned APAVA training data (`X.dat` is stored in 3 parts, see below) |
| `run.py`, `exp/`, `data_provider/`, `utils/` | Training code: data loading, training loop, scores |
| `train_apava.bat` / `.ps1` | Retrain the model with one command |
| `reset_password.py` | Sets a new password for an account that lost both its password and its recovery code |
| `prepare_data.py` | Joins `X.dat.part1–3` back into `X.dat` (runs automatically) |
| `data_preprocessing/APAVA/` | How the raw APAVA data was prepared and cleaned |
| `sample_custom_datasets/` | Sample recordings to try, including two hospital-style EDF files |
| `results/` | Training and test scores of the included model |
| `tools/` | Script that rebuilds the sample recordings |
| `scripts/` | Experiment scripts from the original LEAD research project |
| `recordings/` | Created on first start: your own raw recordings to train on (never published) |
| `docs/` | Report, beginner's guide, install guide, requirements spec and screenshots |
| `install.*`, `run_demo.*` | One-click install and start scripts (Windows, PowerShell, macOS/Linux) |

⭐ = needed for the app to run. The beginner's guide has a
[full map of every file](docs/Understanding_the_Project_for_Dummies.pdf), explained simply.

**Why is `X.dat` in three parts?** GitHub does not accept files larger than 100 MB, and `X.dat` is 119 MB.
`prepare_data.py` joins the parts automatically the first time you start the app or the training.

---

## 📚 Documents

| Document | What it is |
|---|---|
| [**Understanding the Project for Dummies**](docs/Understanding_the_Project_for_Dummies.pdf) ([Word](docs/Understanding_the_Project_for_Dummies.docx)) | Every idea behind the project, EEG, signal cleaning and machine learning, explained with everyday examples. Includes a map of every file and practice questions. |
| [**How to Install and Run**](docs/HOW_TO_INSTALL_AND_RUN.md) | Step-by-step setup for Windows, macOS and Linux, accounts, retraining and troubleshooting. |
| [**Project Report**](docs/LEAD_Minor_Project_Report.pdf) ([Word](docs/LEAD_Minor_Project_Report.docx)) | The full minor-project report: design, diagrams, testing, implementation and results. |
| [**Software Requirements Specification**](docs/Software_Requirements_Specification_SRS.pdf) | The SRS document for the system. |
| [**Complete Project Guide for Beginners**](docs/COMPLETE_PROJECT_GUIDE_FOR_BEGINNERS.md) | A text walkthrough of the machine-learning pipeline. |
| [**Original research README**](docs/RESEARCH_README.md) | The README of the LEAD research project this work builds on. |

---

## Data source (please read)

This project uses the **APAVA** EEG dataset (23 people: 12 with Alzheimer's disease, 11 healthy controls),
in the form prepared by the **LEAD** research project.

| | Link |
|---|---|
| Original LEAD code and data preparation (GitHub) | <https://github.com/DL4mHealth/LEAD> |
| LEAD paper (arXiv) | <https://arxiv.org/abs/2502.01678> |
| APAVA raw EEG data (OSF) | <https://osf.io/jbysn/> |

> [!WARNING]
> **The data from the original sources is not clean.** The raw APAVA recordings, and the processed files
> prepared by the original LEAD scripts, are **unfiltered**: they still contain slow drift (electrode offsets of
> hundreds of µV) and **50 Hz mains hum** from the room's wiring. The model then learns from noise, and it
> no longer matches the cleaned files the app produces from uploads.
>
> The copy in **this** repository (`dataset/L200/APAVA/`) is **already cleaned**. If you download the data
> yourself from the links above, **you must clean it yourself** before training. After preparing it with
> `data_preprocessing/APAVA/APAVA_preprocessing.ipynb`, run:
>
> ```bash
> python data_preprocessing/APAVA/filter_apava_l200.py
> ```
>
> This applies the same 0.5–45 Hz band-pass and 50/60 Hz notch filters the app uses. It runs only once:
> it refuses to filter data that is already filtered.

---

## 🙏 Credits and license

**Team:** Kumar Kartik, Drona Bopche, Shivanshu Kumar and Biradar Vivekanand Balaji,
Department of Information Technology, North-Eastern Hill University (NEHU), under the supervision of
**Mrs. S Neog**.

**Built on:** the [LEAD](https://github.com/DL4mHealth/LEAD) model and code by its original authors, and the
APAVA EEG dataset by its original authors. All credit for the model architecture and the dataset goes to them.
This project adds the data cleaning, class balancing, the EEG file importer, the changeable AI engine and the
complete web platform.

**License:** [CC BY-NC-SA 4.0](LICENSE), the same license as the original LEAD code: free to use, share and
adapt **for non-commercial purposes**, with credit, under the same license.
