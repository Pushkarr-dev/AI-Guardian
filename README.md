# 🛡️ AI Guardian — Explainable AI-Powered Cyber Threat Detection

> **AMD Slingshot 2025 Hackathon Project**

AI Guardian is a real-time, explainable AI-powered cybersecurity suite that protects users from phishing emails, WhatsApp scams, malicious UPI QR codes, suspicious downloads, and rogue WiFi networks — built specifically for India's threat landscape.

---

## 🚨 Problem We're Solving

India loses over **₹1.25 lakh crore per year** to cybercrime. Existing tools are either too technical or don't explain *why* something is dangerous. AI Guardian fixes both — it detects threats AND explains them in plain language.

---

## ✨ Features

| Feature | What it does |
|---|---|
| 📧 Phishing Email Detector | Scans email content for phishing patterns in real time |
| 📱 WhatsApp Scam Detector | Detects KYC fraud, lottery scams, fake job offers |
| 📷 UPI QR Code Scanner | Flags malicious QR codes trying to steal money |
| 💾 USB / Download Scanner | Detects malware in files before they execute |
| 📡 Rogue WiFi Detector | Alerts when connected to suspicious networks |
| 🏫 University Guardian | Enterprise-level monitoring agent for institutions |

---

## 🏗️ Project Structure

```
AMD-AI-Security/
├── ai-guardian-extension/    # Chrome Extension (frontend)
│   ├── manifest.json
│   ├── background.js
│   ├── content.js
│   ├── jsQR.js
│   └── styles.css
│
├── backend/                  # Python FastAPI Backend
│   ├── main.py
│   ├── check_models.py
│   └── .env.example
│
├── cyber-assistant/          # React Chat UI (Vite)
│   ├── src/
│   └── package.json
│
└── university-guardian/      # Enterprise Monitoring Agent
    ├── agent.py
    ├── dashboard_server.py
    └── dashboard.html
```

---

## ⚙️ Tech Stack

- **AI Engine:** Google Gemini 2.5 Flash
- **Backend:** Python, FastAPI, Uvicorn
- **Chrome Extension:** Vanilla JS, Manifest V3
- **Frontend Chat UI:** React, Vite
- **Enterprise Agent:** Python, psutil, watchdog, plyer

---

## 🚀 Installation & Setup

### Prerequisites
- Python 3.10 or higher
- Node.js 18 or higher
- Google Chrome browser
- A Gemini API Key (free at [aistudio.google.com](https://aistudio.google.com))

---

### Step 1 — Set Up the Backend

```bash
cd backend
pip install -r requirements.txt
```

Create a `.env` file inside the `backend/` folder:
```
GEMINI_API_KEY=your_api_key_here
```

Start the backend server:
```bash
uvicorn main:app --reload
```
The server will run at `http://localhost:8000`

---

### Step 2 — Install the Chrome Extension

1. Open Google Chrome and go to `chrome://extensions`
2. Enable **Developer Mode** (toggle in top-right corner)
3. Click **"Load unpacked"**
4. Select the `ai-guardian-extension/` folder
5. The extension icon will appear in your Chrome toolbar ✅

---

### Step 3 — Run the Cyber Assistant (Chat UI)

```bash
cd cyber-assistant
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

### Step 4 — Run the University Guardian Agent (Optional)

```bash
cd university-guardian
pip install -r agent_requirements.txt
```

Create a `.env` file inside the `university-guardian/` folder:
```
GEMINI_API_KEY=your_api_key_here
```

```bash
python agent.py
```

---

## 🔑 Getting a Gemini API Key (Free)

1. Go to [https://aistudio.google.com](https://aistudio.google.com)
2. Sign in with your Google account
3. Click **"Get API Key"**
4. Copy the key and paste it in your `.env` file

---

## 🧠 How It Works

```
User Input (email/message/QR/file)
        ↓
  Chrome Extension
        ↓
  FastAPI Backend
        ↓
  Gemini AI Analysis
        ↓
  SAFE / MALICIOUS + Explanation
        ↓
  Real-time Alert to User
```

---

## 👨‍💻 Built With ❤️ for AMD Slingshot 2025