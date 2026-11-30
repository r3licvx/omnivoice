<div align="center">

<img src="./screenshots/omnivoice-logo.svg" alt="OmniVoice Studio Logo" width="88" height="88" />

# OmniVoice Studio

**2026-Grade AI Voice Cloning, Natural Hindi Video Dubbing & Multi-Character Dialogue Studio**

[![AI Engine](https://img.shields.io/badge/Engine-k2--fsa%2FOmniVoice-6366F1?style=for-the-badge&logoColor=white)](https://github.com/k2-fsa/OmniVoice)
[![VoiceStudio](https://img.shields.io/badge/Core-debpalash%2FVoiceStudio-8B5CF6?style=for-the-badge&logoColor=white)](https://github.com/debpalash/VoiceStudio)
[![Built By](https://img.shields.io/badge/Architect-UmangSattawan-06B6D4?style=for-the-badge&logo=github&logoColor=white)](https://github.com/UmangSattawan)
[![Cloud GPU](https://img.shields.io/badge/Free_GPU-Colab_%26_Kaggle-10B981?style=for-the-badge)](https://colab.research.google.com/)

<p align="center">
  <em>Zero-Shot Voice Cloning · 1-Click Trending Instagram &amp; YouTube Voices · Speaker-Preserving Video Dubbing · Multi-Character Scene Builder · Persistent Global Background GPU Queue</em>
</p>

</div>

---

## ✨ Visual Tour — Desktop & Mobile Studio

### 🖥️ Desktop Workspace (`1440px` Obsidian + Aurora Motion Design)

| **1. AI Voice & Cloning Studio** | **2. AI Video Dubbing Studio** |
| :---: | :---: |
| ![Desktop Voice Studio](./screenshots/desktop-studio.png) | ![Desktop Video Dub](./screenshots/desktop-video-dub.png) |
| **3. Multi-Character Scene Dubbing** | **4. Voice Vault & Creator Library** |
| ![Desktop Scene Dub](./screenshots/desktop-scene-dub.png) | ![Desktop Voice Vault](./screenshots/desktop-voice-vault.png) |

<div align="center">
  <img src="./screenshots/desktop-setup-guide.png" alt="Interactive Google Colab & Kaggle Server Setup Guide" width="88%" />
  <p><sub><em>Interactive 1-Click Colab &amp; Kaggle GPU Server Setup Guide inside OmniVoice Studio</em></sub></p>
</div>

---

### 📱 Mobile Touch-First Experience (`Zero Accidental Touch Steppers`)

| **Mobile Studio** | **Mobile Video Dub** | **Mobile Scene Dub** | **Mobile Setup Guide** |
| :---: | :---: | :---: | :---: |
| ![Mobile Studio](./screenshots/mobile-studio.png) | ![Mobile Video Dub](./screenshots/mobile-video-dub.png) | ![Mobile Scene Dub](./screenshots/mobile-scene-dub.png) | ![Mobile Setup Guide](./screenshots/mobile-setup-guide.png) |

---

## 🔥 Pre-Loaded "Trending on Instagram & YouTube" Voices (`/samples`)

OmniVoice Studio ships with **8 viral Hindi creator & commercial voice samples** inside [`/samples`](./samples). Select any voice in the UI and synthesize immediately—no manual file upload required:

| Character | Style / Role | Gender | File Path | Sample Reference Transcript |
| :--- | :--- | :---: | :--- | :--- |
| **Viraj** | Dramatic & Epic | Male | [`samples/viraj.mp3`](./samples/viraj.mp3) | *"उसने सालों तक जो बात कभी नहीं कही, आख़िर आज वो बोल दी..."* |
| **Monika Sogam** | Premium Commercial | Female | [`samples/monika-sogam.mp3`](./samples/monika-sogam.mp3) | *"देशभर में सिर्फ़ एक हफ्ते में दो करोड़ बॉटल बिकीं..."* |
| **Shardul K** | Mythology Storyteller | Male | [`samples/shardul-k.mp3`](./samples/shardul-k.mp3) | *"हनुमान जी जब समुद्र पार करने के लिए उठे, तो उनके भीतर का विश्वास..."* |
| **Tara** | Romantic & Expressive | Female | [`samples/tara.mp3`](./samples/tara.mp3) | *"अरे मेरे कुचू पुचू, इतना सीरियस क्यों हो? थोड़ा स्माइल करो ना..."* |
| **Aarush** | Creator & Podcast | Male | [`samples/aarush.mp3`](./samples/aarush.mp3) | *"सोचो, अगर कल अचानक तुम्हारा फोन बंद हो जाए..."* |
| **Bunty** | Smart & Witty | Male | [`samples/bunty.mp3`](./samples/bunty.mp3) | *"बॉस, मीटिंग दस मिनट में है। आज स्नूज़ का ऑप्शन नहीं है..."* |
| **Saavi** | Calm Explainer | Female | [`samples/saavi.mp3`](./samples/saavi.mp3) | *"तो अभी आपका जो प्लान है, उसमें हर महीने 300 जीबी डेटा मिलता है..."* |
| **Nivaan** | Warm & Crisp | Male | [`samples/nivaan.mp3`](./samples/nivaan.mp3) | *"आपका ऑर्डर अभी थोड़ा लेट हो गया है, पर मैंने इसे प्रायोरिटी में डाल दिया है..."* |

---

## 🚀 How to Run the GPU Backend (`server.py`) on Google Colab & Kaggle

OmniVoice Studio connects to your own free cloud GPU server via [`server.py`](./server.py). Your Endpoint URL and Bearer API Key are stored strictly in your browser's `localStorage`.

### Option A: Google Colab (Free T4 GPU)

1. Open [Google Colab](https://colab.research.google.com/) and create a new notebook.
2. In the top menu, click **`Runtime` → `Change runtime type` → Select `T4 GPU`** and click **Save**.
3. Paste and execute this single command in a code cell:

```bash
!curl -sL https://raw.githubusercontent.com/UmangSattawan/OmniVoice-Studio/main/server.py -o server.py && python3 server.py
```

4. Once the server boots, copy the printed **`Endpoint URL`** and **`API Key`** from the Colab output, click **Server Config** in OmniVoice Studio, and click **Save & Connect**.

---

### Option B: Kaggle Notebooks (30 Hrs/Week Free Dual T4 GPU)

1. Go to [Kaggle Code](https://www.kaggle.com/code) and click **+ New Notebook**.
2. Open the right-hand **Settings** sidebar:
   - Turn **Internet** → **`ON`**
   - Set **Accelerator** → **`GPU T4 x2`**
3. Paste and execute the exact same command in the first cell:

```bash
!curl -sL https://raw.githubusercontent.com/UmangSattawan/OmniVoice-Studio/main/server.py -o server.py && python3 server.py
```

4. Copy the generated **`Endpoint URL`** and **`API Key`** into OmniVoice Studio's **Server Config** drawer.

---

## 🛠️ Architectural Highlights

- **Persistent Global Background Job Engine (`StudioContext`):** Every TTS, Video Dub, and Multi-Character Scene job returns a `job_id` and polls `GET /api/v1/jobs/{job_id}` every 2 seconds above the tab router. Switching tabs never interrupts or resets an active generation.
- **Zero-Accidental-Touch Stepper Controls:** Replaces slippery mobile range sliders with tactile `-` / `+` stepper buttons (`touch-manipulation`) locked to `1.0x` by default.
- **Custom 28-Bar WebAudio Equalizer Player:** Bespoke studio audio player with decoded WAV waveform peaks, interactive seek scrubber, speed toggle (`1x`, `1.25x`, `1.5x`), direct `.WAV` download, and `window.showSaveFilePicker` folder export.
- **Side-by-Side Video Dubbing Monitor:** Compare the original video and the Hindi-dubbed `.MP4` side-by-side alongside the extracted **Original Transcript** and **Natural Hindi Translation** cards.

---

## 💻 Local Frontend Development

```bash
# 1. Install dependencies
npm install

# 2. Start the development server on http://localhost:3000
npm run dev

# 3. Build for production
npm run build
```

---

## 🏆 Credits & Attribution

- **Foundational Speech & Zero-Shot TTS Model:** [k2-fsa/OmniVoice](https://github.com/k2-fsa/OmniVoice)
- **VoiceStudio Open-Source Local AI Voice Toolkit:** [debpalash/VoiceStudio](https://github.com/debpalash/VoiceStudio) created by [**Palash Deb (`@debpalash`)**](https://github.com/debpalash)
- **OmniVoice Studio Web UI, Motion Architecture & Cloud GPU Workflow:** Built by [**Umang Sattawan (`@UmangSattawan`)**](https://github.com/UmangSattawan)
