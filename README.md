<div align="center">

# 🧠 Alzheimer's Detection using Deep Learning

**Screening scalp EEG for signs of Alzheimer's disease with a transformer model, inside a complete web platform for doctors, patients and researchers.**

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
- [Screenshots](#-screenshots)
- [Quick start](#-quick-start)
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

New to EEG or machine learning? Start with
[**Understanding the Project for Dummies**](docs/Understanding_the_Project_for_Dummies.pdf). It explains every
idea with everyday examples, no background needed.

---

## 📸 Screenshots

| Launch Studio: EEG viewer and AI result | Doctor dashboard |
|:---:|:---:|
| <img src="docs/screenshots/launch_studio.jpg" width="440"> | <img src="docs/screenshots/doctor_dashboard.jpg" width="440"> |
| **Patient portal** | **Developer console** |
| <img src="docs/screenshots/patient_portal.jpg" width="440"> | <img src="docs/screenshots/developer_console.jpg" width="440"> |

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
| Per-person result (averaging all clips) | **4 of 4 people correct** |

The test set has only 4 people, so these numbers come with wide uncertainty. Treat the model as a research
prototype.

> [!NOTE]
> The project report in `docs/` was written with an earlier version of the model (62 % clip accuracy,
> AUROC 0.71). That version was trained on unfiltered, unbalanced data. The numbers above are for the
> improved model included in this repository.

---

## 🛠 Tech stack

| Part | Technology |
|---|---|
| **Frontend** | React 18 (in the browser, via Babel), Tailwind CSS, HTML canvas for the EEG viewer |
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
| `templates/`, `static/` | ⭐ Frontend: every web page and the Launch Studio |
| `dataset/L200/APAVA/` | The cleaned APAVA training data (`X.dat` is stored in 3 parts, see below) |
| `run.py`, `exp/`, `data_provider/`, `utils/` | Training code: data loading, training loop, scores |
| `train_apava.bat` / `.ps1` | Retrain the model with one command |
| `prepare_data.py` | Joins `X.dat.part1–3` back into `X.dat` (runs automatically) |
| `data_preprocessing/APAVA/` | How the raw APAVA data was prepared and cleaned |
| `sample_custom_datasets/` | Sample recordings to try, including two hospital-style EDF files |
| `results/` | Training and test scores of the included model |
| `tools/` | Script that rebuilds the sample recordings |
| `scripts/` | Experiment scripts from the original LEAD research project |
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
This project adds the data cleaning, class balancing, the EEG file importer and the complete web platform.

**License:** [CC BY-NC-SA 4.0](LICENSE), the same license as the original LEAD code: free to use, share and
adapt **for non-commercial purposes**, with credit, under the same license.
