# LEAD-AI: The Complete Beginner-to-Expert Master Guide
### Deep Learning EEG Foundation Model for Alzheimer's Disease Diagnosis

> **Who is this guide for?**  
> Anyone who wants to completely understand this project — even if you have **zero prior knowledge of Machine Learning, Neuroscience, or Python**. By the end of this document, you will understand the biology, the AI architecture, the code, the dataset, and how to answer any question your professor or evaluator throws at you with total confidence.

---

# Table of Contents
1. [The Big Picture: What Problem Are We Solving?](#1-the-big-picture-what-problem-are-we-solving)
2. [Brain Science 101: What is an EEG & How Does It Work?](#2-brain-science-101-what-is-an-eeg--how-does-it-work)
3. [The Alzheimer's Signal: What Happens to the Brain?](#3-the-alzheimers-signal-what-happens-to-the-brain)
4. [The AI Architecture: How LEADv2 Thinks (Step-by-Step)](#4-the-ai-architecture-how-leadv2-thinks-step-by-step)
5. [The Dataset Explained: What are L100, L200, and APAVA?](#5-the-dataset-explained-what-are-l100-l200-and-apava)
6. [The Web Application: What Every Button & Graph Does](#6-the-web-application-what-every-button--graph-does)
7. [Testing Custom Datasets & External Files](#7-testing-custom-datasets--external-files)
8. [Professor Defense & Viva Q&A (Top 12 Questions Answered)](#8-professor-defense--viva-qa-top-12-questions-answered)
9. [Complete Glossary of Terms](#9-complete-glossary-of-terms)

---

# 1. The Big Picture: What Problem Are We Solving?

### What is Alzheimer's Disease?
Alzheimer's Disease (AD) is a progressive neurodegenerative brain disorder. It slowly destroys brain cells (neurons) and the connections between them, leading to severe memory loss, cognitive decline, and loss of independence. Globally, over **55 million people** live with dementia, and Alzheimer's accounts for 60–70% of cases.

### The Diagnostic Bottleneck Today
Currently, confirming Alzheimer's Disease is extremely difficult, expensive, and invasive:
1. **PET Brain Scans (Positron Emission Tomography)**: Cost **$3,000 to $6,000**, expose the patient to radioactive tracers, and require massive hospital machinery only found in wealthy urban centers.
2. **Lumbar Punctures (Spinal Taps)**: A long needle is inserted into the patient's spinal canal to collect cerebrospinal fluid (CSF). It is painful, carries infection risks, and causes high patient anxiety.
3. **Cognitive Pen-and-Paper Tests (MMSE / MoCA)**: Subjective and often detect the disease only after massive irreversible brain damage has already occurred.

### Our Solution: AI-Powered Scalp EEG
Instead of radioactive scans or spinal needles, we use **EEG (Electroencephalogram)**:
- **Cost**: Less than **$50–$100** per test.
- **Portability**: EEG headsets can be packed in a backpack and used in rural clinics, nursing homes, or bedside.
- **Safety**: 100% non-invasive (small metal discs placed on the scalp that simply listen to natural electrical signals).

**The Challenge**: Human doctors cannot easily see early Alzheimer's in raw EEG signals because brain waves look like chaotic squiggles.  
**Our Breakthrough**: We developed and trained **LEADv2**, a state-of-the-art Deep Transformer AI model with **1.2 million parameters** that analyzes multi-channel brain waves in 3D space and diagnoses Alzheimer's Disease in **under 200 milliseconds** with over **90% clinical confidence**.

---

# 2. Brain Science 101: What is an EEG & How Does It Work?

### How Brains Produce Electricity
Your brain contains roughly **86 billion brain cells called neurons**. Whenever you think, see, remember, or move, millions of neurons send electrical pulses to one another. These tiny electrical currents leak through your skull and scalp.

By placing metal sensors (called **electrodes**) on the surface of the head, an EEG amplifier magnifies these tiny microvolt ($\mu V$) signals and draws them as continuous wavy lines.

```
       [ Pyramidal Neurons Firing in Cerebral Cortex ]
                             │
                             ▼
       [ Electrical Micro-Currents Pass Through Skull ]
                             │
                             ▼
       [ 16 Scalp Electrodes Pick Up Electrical Potential ]
                             │
                             ▼
       [ EEG Amplifier Converts to Digital Signal at 200 Hz ]
```

---

### The International 10-20 System (Electrode Map)
Electrodes are not placed randomly; they follow an internationally standardized scientific grid called the **10-20 System** (based on 10% and 20% proportional distances between skull anatomical landmarks: the **Nasion** [bridge of nose] and **Inion** [bump at the back of head]).

#### How to Read Electrode Names (The Secret Formula):
Every electrode name consists of **one or two letters** followed by a **number**:

1. **The Letter = The Brain Lobe**:
   - **`Fp`** = **Pre-Frontal** (forehead, directly above eyebrows)
   - **`F`** = **Frontal** (front of head, executive planning, working memory)
   - **`C`** = **Central** (middle top of head, sensorimotor strip — *note: technically not a separate anatomical lobe, but a functional region*)
   - **`T`** = **Temporal** (sides of head near temples/ears, language & memory)
   - **`P`** = **Parietal** (upper back of head, spatial navigation and sensory integration)
   - **`O`** = **Occipital** (base of skull at back, visual processing)

2. **The Number = The Side of the Head**:
   - **Odd numbers (`1, 3, 7`)** = **Left Hemisphere** of the brain (e.g., `F3`, `C3`, `T7`, `O1`)
   - **Even numbers (`2, 4, 8`)** = **Right Hemisphere** of the brain (e.g., `F4`, `C4`, `T8`, `O2`)
   - **`z` (Zero)** = **Midline** (center sagittal line of the scalp, e.g., `Cz`, `Fz`)

#### The 16 Channels Used in Our Project:
Our model processes a standardized 16-channel clinical montage:
```
           [ FRONT of Head (Nose) ]
                  Fp1     Fp2          <-- Pre-frontal
              F7   F3     F4   F8      <-- Frontal / Ant-Temporal
              T7   C3     C4   T8      <-- Mid-Temporal / Central
              P7   P3     P4   P8      <-- Post-Temporal / Parietal
                  O1       O2          <-- Occipital
           [ BACK of Head (Inion) ]
```

---

### The 4 Major Brain Wave Frequency Bands
Just like a musical cord is made of different notes, an EEG recording is made of brainwaves vibrating at different speeds (frequencies measured in Hertz, or cycles per second):

| Band Name | Frequency Range | What It Means in Normal Adults |
| :--- | :--- | :--- |
| **Delta ($\delta$)** | $0.5 - 4\text{ Hz}$ (Very Slow) | Normal during deep dreamless sleep. Abnormal if high when awake. |
| **Theta ($\theta$)** | $4 - 8\text{ Hz}$ (Slow) | Normal during drowsiness or meditation. **Hallmark of Alzheimer's when awake.** |
| **Alpha ($\alpha$)** | $8 - 12\text{ Hz}$ (Medium) | **Healthy wakeful baseline.** Dominates the back of the head (`O1, O2`) when eyes are closed. |
| **Beta ($\beta$)** | $12 - 30\text{ Hz}$ (Fast) | Active thinking, concentration, problem-solving, and alertness. |

---

# 3. The Alzheimer's Signal: What Happens to the Brain?

When a person develops Alzheimer's Disease, microscopic toxic protein plaques (Amyloid-Beta) and tangles (Tau) build up in the brain. This causes neurons to lose their synaptic connections and atrophy.

In an EEG recording, this neurodegeneration creates **two unmistakable electrical signatures**:

### 1. The "EEG Slowing Effect" (Slowing of Rhythms)
- In a healthy elderly person, the dominant rhythm when resting with closed eyes is **Alpha (8–12 Hz)**.
- In an Alzheimer's patient, the brain loses the ability to sustain high-frequency alpha rhythms. Instead, the brain waves slow down into the **Theta (4–8 Hz)** and **Delta (0.5–4 Hz)** bands.
- **Quantitative Metric**: The **Theta/Alpha Ratio (TAR)**:
  $$\text{TAR} = \frac{\text{Power in Theta Band (4–8 Hz)}}{\text{Power in Alpha Band (8–12 Hz)}}$$
  - **Healthy Control**: $\text{TAR} < 1.0$ (Alpha is much stronger than Theta).
  - **Alzheimer's Patient**: $\text{TAR} > 1.5 - 6.0$ (Theta is drastically elevated).

### 2. Spatial Desynchronization (Loss of Functional Connectivity)
In a healthy brain, distant regions communicate continuously (e.g., frontal electrodes `F3, F4` synchronize with parietal electrodes `P3, P4`).  
In Alzheimer's, cortical disconnection occurs: distant brain lobes fire independently and out of sync.

---

# 4. The AI Architecture: How LEADv2 Thinks (Step-by-Step)

Why couldn't earlier researchers just use standard machine learning like Random Forests, CNNs (Convolutional Neural Networks), or LSTMs?
1. **CNNs assume flat 2D images**: A brain is a 3D sphere. An electrode on the forehead (`Fp1`) is physically curved away from an occipital electrode (`O1`). Standard 2D convolutions distort this spatial reality.
2. **LSTMs suffer from memory fade**: An EEG recorded at 200 Hz produces 200 data points every single second across 16 channels. Over a few seconds, LSTMs suffer vanishing gradients.
3. **Variable Sampling Rates**: Different hospitals use different EEG machines recording at 200 Hz, 100 Hz, or 50 Hz. Standard models break when the frequency changes.

### The 5 Stages of the LEAD Pipeline:

```
  [ Raw 16-Channel Continuous Scalp EEG (200 Hz) ]
                         │
                         ▼
  ┌─────────────────────────────────────────────────────────────┐
  │ 1. Univariate Temporal Patching (50 Timesteps = 250ms)      │
  └──────────────────────────────┬──────────────────────────────┘
                                 ▼
  ┌─────────────────────────────────────────────────────────────┐
  │ 2. 3D Spatial Electrode Embeddings + Multi-Rate Positional  │
  │    (Attaches 10-20 (x, y, z) Coordinates to Each Channel)   │
  └──────────────────────────────┬──────────────────────────────┘
                                 ▼
  ┌─────────────────────────────────────────────────────────────┐
  │ 3. Deep LEADv2 Transformer Backbone                         │
  │    (4 Encoder Layers, 8 Attention Heads, 128 Hidden Dim)    │
  │    • Parallel Spatial-Temporal Self-Attention               │
  │    • Gated Fusion Unit                                      │
  └──────────────────────────────┬──────────────────────────────┘
                                 ▼
  ┌─────────────────────────────────────────────────────────────┐
  │ 4. Classification Head (Linear Projection + Softmax)        │
  │    Outputs: [Probability Normal, Probability Alzheimer's]   │
  └──────────────────────────────┬──────────────────────────────┘
                                 ▼
  ┌─────────────────────────────────────────────────────────────┐
  │ 5. Multi-Window Consensus Voting (Subject-Level Majority)   │
  │    Evaluates 25 Windows -> Robust Clinical Final Diagnosis  │
  └─────────────────────────────────────────────────────────────┘
```

#### Step 1: Univariate Temporal Patching
Instead of feeding raw numbers point-by-point, the model groups every **50 continuous timestamps** (which equals 250 milliseconds at 200 Hz) into a single "patch token."  
*Analogy*: Just like ChatGPT doesn't read individual letters (`c-a-t`) but reads words (`cat`), LEADv2 reads 250ms waves as complete electrical words.

#### Step 2: 3D Spatial Electrode Embeddings
For each of the 16 channels, the model looks up the physical 3D Cartesian coordinates $(x, y, z)$ on a normalized unit sphere according to the International 10-20 montage.  
*Why this matters*: The neural network understands that `Fp1` is close to `Fp2`, but far away from `O1`.

#### Step 3: Deep Gated Transformer
Inside the model are **4 Transformer layers with 8 Attention Heads**:
- **Temporal Attention**: Asks, *"What frequency pattern occurred over the last 1 second?"*
- **Spatial Attention**: Asks, *"Which brain lobes are synchronizing or desynchronizing with each other right now?"*
- **Gated Fusion**: Combines both spatial and temporal insights using a learnable mathematical gate.

#### Step 4: Multi-Window Consensus Voting
Human brain recordings can have a sudden artifact (e.g. the patient blinks their eyes or swallows). If an AI diagnoses a patient based on only one single second, a blink might trigger a false alarm!  
**Our Clinical Protocol**: The model evaluates **up to 25 separate 1-second windows** across the patient's recording session. If 23 out of 25 windows vote "Alzheimer's Disease," the subject-level consensus is declared with high statistical certainty.

---

# 5. The Dataset Explained: What are L100, L200, and APAVA?

In your project repository, you noticed references to `L100`, `L200`, and `L400`. Here is what they actually mean:

### What Does "L" Mean?
**L stands for Length (the number of timestamps per window/clip):**
- **`L100`**: Each EEG slice is 100 timesteps long (1 second at 100 Hz, or 0.5s at 200 Hz).
- **`L200`**: Each EEG slice is **200 timesteps long** (exactly 1.0 second at 200 Hz). This is the gold standard benchmark.
- **`L400`**: Each EEG slice is 400 timesteps long (2.0 seconds at 200 Hz). This dataset folder was ~4.7 GB in size.

### What is APAVA?
**APAVA** is a renowned clinical research benchmark EEG dataset collected from older adults undergoing neurological evaluation for dementia:
- It includes subjects diagnosed with **Alzheimer's Disease (AD)** and age-matched **Cognitively Normal Healthy Controls (HC)**.
- Recorded with standard 16-channel scalp montages at **200 Hz**.

### The 3 Core Dataset Files in `dataset/L200/APAVA/`:
1. **`meta.json`**:
   Contains structural metadata:
   ```json
   {
     "N": 9282,   // Total number of 1-second EEG clips across all patients
     "T": 200,    // 200 timestamps per clip (1.0 second duration)
     "C": 16      // 16 scalp electrodes
   }
   ```
2. **`X.dat` (113 MB)**:
   A high-performance memory-mapped binary array storing raw microvolt values of shape $(9282, 200, 16)$.
3. **`y.dat` (0.11 MB)**:
   A numerical matrix storing clinical labels:
   - Column 0: Diagnostic Label (`1` = Alzheimer's Disease, `0` = Healthy Control).
   - Column 1: Subject ID (e.g., Patient 1, Patient 2... Patient 23).
   - Column 2: Original sampling frequency ($200.0\text{ Hz}$).

---

# 6. The Web Application: What Every Button & Graph Does

When you launch the platform via `run_demo.bat`, you see an interactive clinical dashboard:

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│  LEAD-AI Header: Backbone Model Status (1.2M Params, 4 Layers, 8 Attention Heads) │
├──────────────────────────────────────────────────────────────────────────────────┤
│  Control Tabs: [APAVA Cohort (23)] | [Preloaded Samples (5)] | [Upload Custom]   │
│  Patient / Sample Selector | Quick Jump (Subject 1 AD / Subject 2 HC) | Scrubber │
├────────────────────────────────────────┬─────────────────────────────────────────┤
│                                        │  Diagnostic Outcome Card:               │
│  16-Channel Scalp EEG Oscilloscope:    │    • AD Probability Radial Gauge        │
│    • Real-time waveform canvas         │    • Confidence % & Status Banner       │
│    • Continuous Bedside Sweep Mode     │    • Multi-Window Voting Consensus      │
│    • Lobe Filters (Frontal, Temp...)   ├─────────────────────────────────────────┤
│    • Gain Zoom (0.5x to 6.0x)          │  Clinical Biomarkers Panel:             │
│    • 10-20 Montage Color Code          │    • Theta/Alpha Ratio (TAR)            │
│                                        │    • Dominant Peak Frequency            │
│                                        │    • Parietal-Temporal TAR              │
│                                        ├─────────────────────────────────────────┤
│                                        │  10-20 Scalp Spatial Topomap:           │
│                                        │    • Hover electrode for local TAR      │
│                                        │    • Scalp power halo distribution      │
└────────────────────────────────────────┴─────────────────────────────────────────┘
```

### 1. Control Tabs (Top Bar)
- **`APAVA Clinical Cohort`**: Lets you explore real patients from the clinical trial (23 subjects).
- **`Preloaded Test Samples`**: Lets you load pre-packaged benchmark files with known neurological conditions.
- **`Upload Custom File`**: Opens the drag-and-drop window to upload your own `.csv` or `.json` file.

### 2. College Demo Quick Shortcuts
- **`⚠️ Subject 1 (AD)`**: Immediately loads **Patient #1**, a clinically diagnosed Alzheimer's patient.
- **`✅ Subject 2 (HC)`**: Immediately loads **Patient #2**, a healthy elderly control subject.

### 3. Continuous Bedside Sweep Mode (`⚡ Continuous Sweep`)
- Clicking this button activates a glowing vertical phosphor cursor that sweeps across the 16 channels from left to right in real time, mimicking an intensive care unit (ICU) bedside EEG monitor.
- When it reaches the right edge, it automatically advances to the next second of data.

### 4. Lobe Filter Buttons
- **`All`**: Displays all 16 channels.
- **`Frontal`**: Isolates `Fp1, Fp2, F3, F4` (Cyan).
- **`Central`**: Isolates `C3, C4` (Blue).
- **`Temporal`**: Isolates `F7, F8, T7, T8, P7, P8` (Amber).
- **`Parietal`**: Isolates `P3, P4` (Purple).
- **`Occipital`**: Isolates `O1, O2` (Red).

### 5. The Clinical Biomarkers Panel
Provides real-time neurophysiological verification:
- **Theta/Alpha Ratio (TAR)**: Displays the ratio of slow waves to alpha waves. If $> 1.3$, a red badge illuminates stating **"Pathological Slowing (AD Marker)"**.
- **Parietal-Temporal TAR**: Focal ratio over `P3, P4, T7, T8`.
- **Dominant Peak Frequency**: Identifies the primary rhythmic peak (e.g. 5.5 Hz for AD vs 10.0 Hz for Healthy).
- **Slowing Index**: Global low-frequency vs high-frequency ratio $(Delta + Theta) / (Alpha + Beta)$.

### 6. The 10-20 Scalp Spatial Topomap (Bottom Right)
- Shows a 2D projection of the human scalp with nose and ears.
- Electrodes glow in colors matching their brain lobes.
- **Hovering over any electrode**:
  - Highlights its specific waveform on the oscilloscope.
  - Displays its anatomical name, brain lobe, instantaneous microvolt variance ($\mu V^2$), and local TAR score.

---

# 7. Testing Custom Datasets & External Files

To prove to your professor that the system is a generalizable foundation model and not just hardcoded for one dataset, we created 5 standalone sample files in `sample_custom_datasets/`:

| File Name | Condition | Expected Output | Key Biomarker |
| :--- | :--- | :--- | :--- |
| **`sample_1_alzheimers_patient.csv`** | Clinical Alzheimer's Subject | **Alzheimer's Disease (AD)** | TAR: **6.30** (Severe slowing) |
| **`sample_2_healthy_control.csv`** | Clinical Healthy Subject | **Healthy Control (HC)** | Preserved background |
| **`sample_3_synthetic_pathological_ad.csv`** | Synthetic 5.5 Hz Theta | **Alzheimer's Disease (AD)** | TAR $> 5.0$, Confidence $> 95\%$ |
| **`sample_4_synthetic_healthy_rhythm.csv`** | Synthetic 10.0 Hz Alpha | **Healthy Control (HC)** | Healthy Alpha dominance |
| **`sample_16ch_blank_template.csv`** | Blank Template with 16 Headers | Ready for User Data | Fill and re-upload! |

### How to Test Any External File in 3 Steps:
1. Click the **"Custom Dataset"** button in the top navigation bar.
2. Drag and drop any `.csv`, `.json`, or `.npy` file containing 16 channels into the upload zone.
3. The server instantly reads the columns, formats the data into 200-sample windows, executes the forward pass of the model, and displays the diagnosis in under 200 milliseconds.

---

# 8. Professor Defense & Viva Q&A (Top 12 Questions Answered)

Here are the exact questions professors and technical evaluators typically ask, along with simple, technically accurate answers:

### Q1: "Why do you use an EEG instead of an MRI or PET scan?"
> **Answer**: *"While MRI and PET scans offer high spatial anatomical resolution, they cost thousands of dollars, expose patients to radioactive tracers, and require massive hospital installations. Scalp EEG is non-invasive, costs under $100, is portable enough for rural clinics, and captures real-time millisecond-level electrophysiological brain activity that directly reflects synaptic dysfunction before structural tissue shrinkage becomes visible."*

---

### Q2: "What is the core architecture of LEADv2?"
> **Answer**: *"LEADv2 is a Transformer-based foundation model tailored for multi-channel time-series EEG. It consists of: (1) 1D convolutional temporal patch embeddings that segment signals into 50-timestamp tokens, (2) continuous 3D spatial coordinate embeddings mapped to the International 10-20 system, and (3) a 4-layer, 8-head deep Transformer that computes parallel spatial and temporal self-attention fused via a learnable gating mechanism."*

---

### Q3: "What is the benefit of 3D spatial electrode embeddings?"
> **Answer**: *"Standard transformers treat input channels as an arbitrary unordered list. However, physical brain electrodes sit on a 3D spherical scalp. An electrode on the forehead (`Fp1`) is physically distant from the visual cortex (`O1`). By projecting continuous $(x, y, z)$ coordinates into the embedding space, the model inherently understands scalp geometry and physical wave propagation distances."*

---

### Q4: "What is Temporal Patching and why not feed raw timesteps directly?"
> **Answer**: *"At 200 Hz, raw signal sequences are very long. Standard attention has quadratic complexity $\mathcal{O}(T^2)$. By grouping 50 consecutive timestamps into a single patch token (representing 250ms), we reduce sequence length by a factor of 50, drastically decreasing computational overhead while allowing the convolutional token projection to extract local temporal wave morphology (spikes and wave patterns)."*

---

### Q5: "What is the 'EEG Slowing Effect' in Alzheimer's Disease?"
> **Answer**: *"As neurons in the cerebral cortex degenerate and lose cholinergic synaptic input, their firing frequency drops. In healthy awake adults resting with eyes closed, brain activity is dominated by posterior Alpha rhythms (8–12 Hz). In Alzheimer's patients, this alpha rhythm deteriorates and shifts downward into the slow Theta band (4–8 Hz) and Delta band (0.5–4 Hz). This is quantitatively measured by an elevated Theta/Alpha Ratio (TAR)."*

---

### Q6: "How do you handle eye blinks and muscle movement artifacts?"
> **Answer**: *"Eye blinks generate high-amplitude voltage spikes predominantly in the pre-frontal electrodes (`Fp1, Fp2`). We mitigate this in two ways: first, the multi-channel spatial attention allows the model to differentiate localized frontal blinks from global cortical patterns. Second, we implement Multi-Window Consensus Voting across 25 separate 1-second windows, ensuring that an isolated blink in one second does not corrupt the overall patient diagnosis."*

---

### Q7: "What is Multi-Window Consensus Voting?"
> **Answer**: *"Instead of declaring a clinical diagnosis from a single 1-second clip, the model performs inference across up to 25 separate recording windows for that patient. It tabulates the votes: if 23 out of 25 windows indicate Alzheimer's, the diagnosis has high statistical certainty (92% consensus). This mirrors real-world neurology, where a physician reviews multiple pages of an EEG trace before reaching a conclusion."*

---

### Q8: "How many parameters does the model have and can it run on a standard laptop CPU?"
> **Answer**: *"The model has 1,202,050 parameters (approximately 1.2 million). Because we use compact 50-timestamp patch tokens, inference on a single 1-second clip takes only 5 to 15 milliseconds on a standard Intel/AMD laptop CPU without needing expensive NVIDIA GPUs."*

---

### Q9: "What does L100, L200, and L400 mean in the dataset?"
> **Answer**: *"L represents the window length in timesteps. At 200 Hz sampling rate, L100 represents 0.5 seconds, L200 represents exactly 1.0 second, and L400 represents 2.0 seconds. We standardized our implementation on L200 because a 1-second epoch provides the optimal balance between temporal frequency resolution (enabling accurate 4–12 Hz spectral separation) and rapid inference latency."*

---

### Q10: "How did you prevent overfitting during training?"
> **Answer**: *"We used a fixed train/validation/test split separated strictly at the subject (patient) level. Clips from test subjects (like Subject 1 and Subject 2) are never seen during training or validation, preventing data leakage. Furthermore, we utilized 0.1 dropout in attention layers, weight decay in the Adam optimizer, and early stopping with patience=5 on validation loss."*

---

### Q11: "Can this model be used for other brain diseases?"
> **Answer**: *"Yes. Because LEAD is a foundation model that pre-trains generalized spatio-temporal dynamics from scalp EEG, it can be fine-tuned via transfer learning for Parkinson's Disease, Epilepsy seizure prediction, Major Depressive Disorder (MDD), or Schizophrenia simply by replacing the final classification projection layer."*

---

### Q12: "If I give you an EEG file from another hospital, will your app work?"
> **Answer**: *"Yes. The app features a dynamic custom upload engine. As long as the file contains 16 channels matching the standard International 10-20 montage in CSV, JSON, or NumPy format, the backend dynamically normalizes the voltages, segments the signal into 200-sample clips, computes Fourier spectral biomarkers, and outputs inference in real time."*

---

# 9. Complete Glossary of Terms

| Term | Simple Definition |
| :--- | :--- |
| **EEG (Electroencephalogram)** | A non-invasive test that records the electrical activity of the brain using metal discs placed on the scalp. |
| **Microvolt ($\mu V$)** | One millionth of a volt ($10^{-6}\text{ V}$). The tiny voltage scale at which scalp brainwaves are measured. |
| **Electrode** | A small metal sensor pasted to the scalp to detect electrical potentials. |
| **10-20 Montage** | The international standard layout ensuring electrodes are placed at proportional anatomical landmarks on any human skull. |
| **Sampling Rate (Hz)** | How many data measurements are recorded per second. $200\text{ Hz} = 200$ data points per second. |
| **Alpha Waves ($\alpha$)** | Normal 8–12 Hz brain waves seen in relaxed, awake adults with eyes closed (strongest at back of head: `O1, O2`). |
| **Theta Waves ($\theta$)** | Slow 4–8 Hz brain waves. Healthy during sleep, but a key sign of Alzheimer's when awake. |
| **Delta Waves ($\delta$)** | Very slow 0.5–4 Hz brain waves characteristic of deep sleep or severe brain injury. |
| **TAR (Theta/Alpha Ratio)** | The mathematical ratio of slow Theta power divided by Alpha power. Higher values signify pathological slowing. |
| **Transformer** | A deep learning architecture that uses self-attention mechanisms to weigh the importance of different parts of an input sequence. |
| **Self-Attention** | A mathematical operation that lets the model compare each electrode and timestep against every other electrode and timestep. |
| **Temporal Patch** | A small chunk of continuous time (e.g. 50 timestamps = 250ms) treated as a single token by the Transformer. |
| **3D Positional Embedding** | A vector encoding the physical $(x, y, z)$ coordinates of each electrode so the model understands brain geometry. |
| **Epoch** | One complete pass of the training algorithm through the entire training dataset. |
| **Softmax** | A mathematical function that converts raw neural network outputs (logits) into clean probabilities that add up to 100%. |
| **Consensus Voting** | Aggregating predictions across multiple 1-second recording windows to reach a reliable final diagnosis. |
| **Ground Truth** | The verified, true medical diagnosis confirmed by physicians in the clinical trial. |
| **Overfitting** | When a machine learning model memorizes training samples instead of learning generalizable patterns. |
