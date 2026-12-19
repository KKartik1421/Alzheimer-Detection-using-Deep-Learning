# Sample EEG Datasets for LEAD-AI Testing

This directory contains standalone, pre-formatted 16-channel scalp EEG recording files ready to test immediately with the LEAD-AI platform or in your own Python scripts.

## File Descriptions

1. **`sample_1_alzheimers_patient.csv`**
   - **Origin**: Clinical patient diagnosed with Alzheimer's Disease (APAVA test subject 1, never used for training). 25 seconds (25 one-second clips).
   - **Characteristics**: Prominent temporal-parietal theta wave slowing (4-8 Hz), reduced background alpha rhythm (8-12 Hz), and decreased inter-electrode synchrony.
   - **Expected Model Output**: **Alzheimer's Disease (AD)** (about 82%, all 25 clips vote AD).
   - **Clinical Biomarker**: Average Theta/Alpha Ratio (TAR) of the first clip = **6.3** (Pathological slowing).

2. **`sample_2_healthy_control.csv`**
   - **Origin**: Clinical age-matched Healthy Control (APAVA test subject 18, never used for training). 25 seconds (25 one-second clips).
   - **Characteristics**: Preserved background alpha rhythm (8-12 Hz) predominantly in occipital electrodes (`O1`, `O2`) with low delta/theta intrusion.
   - **Expected Model Output**: **Healthy Control (HC)** (about 36% AD, 21 of 25 clips vote healthy).
   - **Clinical Biomarker**: Average Theta/Alpha Ratio (TAR) of the first clip = **0.72** (Healthy normal).

3. **`sample_3_synthetic_pathological_ad.csv`**
   - **Origin**: Synthetic benchmark with engineered 5.5 Hz theta wave intrusion.
   - **Expected Model Output**: **Alzheimer's Disease (AD)** (about 95%).

4. **`sample_4_synthetic_healthy_rhythm.csv`**
   - **Origin**: Synthetic benchmark with engineered 10.2 Hz posterior alpha waves.
   - **Expected Model Output**: **Healthy Control (HC)** (about 83%).

5. **`sample_16ch_blank_template.csv`**
   - **Origin**: Empty template with 16 column headers.
   - **How to Use**: Open this file in Excel or VSCode, paste your own microvolt ($\mu V$) numbers under each channel column, and drag-and-drop it into the LEAD-AI web app!

---

## 16-Channel Montage Reference (Standard International 10-20)

| Channel | Brain Region | Anatomical Lobe | Clinical Significance |
| :--- | :--- | :--- | :--- |
| **`Fp1`, `Fp2`** | Pre-Frontal | Frontal | Executive function, blink/eye movement tracking |
| **`F3`, `F4`** | Mid-Frontal | Frontal | Working memory, frontal lobe dynamics |
| **`F7`, `F8`** | Anterior Temporal | Temporal | Auditory & linguistic processing |
| **`T7`, `T8`** | Mid-Temporal | Temporal | Memory encoding (heavily affected in early AD) |
| **`C3`, `C4`** | Central / Rolandic | Central | Sensorimotor cortex |
| **`P3`, `P4`** | Parietal | Parietal | Spatial orientation, associative processing (AD marker) |
| **`P7`, `P8`** | Posterior Temporal | Temporal | Higher visual-auditory integration |
| **`O1`, `O2`** | Occipital | Occipital | Primary visual cortex, posterior dominant Alpha rhythm |

---

## Clinical EDF samples (hospital-style exports)

| File | Source | What it shows |
| :--- | :--- | :--- |
| `sample_5_clinical_edf_alzheimers.edf` | APAVA test subject 17 (AD), about 5 min | A file as an EEG machine exports it |
| `sample_6_clinical_edf_healthy.edf` | APAVA test subject 18 (healthy), about 3 min | Same, for a healthy control |

Expected results: sample 5 about 61% AD (20 of 25 clips vote AD), sample 6 about 36% AD (22 of 25 vote healthy).

Both are EDF+ at 256 Hz with 20 channels and vendor-style labels using the old 10-20 names (`EEG T3-REF`, `EEG Fp1-REF`, …). They also have extra Fz/Cz/Pz channels (derived from neighbours), a synthetic ECG channel, electrode DC offsets and 50 Hz mains hum. These are the things the importer (`eeg_import.py`) has to handle. Rebuild them (and samples 1 and 2) with `tools/build_clinical_edf_samples.py`, after filtering the training data with `data_preprocessing/APAVA/filter_apava_l200.py`.

## How to Test Your Own EEG File
1. **From a hospital EEG system:** export the recording as **EDF/EDF+** (every clinical system can), using a referential montage, and upload it as-is. The software finds the 16 electrodes (old names T3/T4/T5/T6 are fine), converts to µV, filters 0.5–45 Hz, removes mains hum and resamples to 200 Hz.
2. BDF, GDF, EEGLAB `.set`, Neuroscan `.cnt` and FIF also work. For BrainVision, zip the `.vhdr`, `.vmrk` and `.eeg` files together.
3. **For a table (CSV/TXT):** name the columns after the electrodes above. Give the sampling rate in the upload form if it isn't 200 Hz (or include a `time` column). Units should be microvolts (µV).
4. In the Studio click **"Upload Custom Dataset"**, or in the doctor dashboard use **"Analyze a new EEG recording"**.
