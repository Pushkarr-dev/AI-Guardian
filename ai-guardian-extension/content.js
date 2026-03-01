console.log("AI Guardian v2 — Gmail + WhatsApp + QR Protection Active");

// ================= STATE =================
let aiAnalysis = "";
let lastSignature = null;
let cooldown = false;
let chatHistory = [];
let qrScanInterval = null;
let lastQRContent = null;

// ================= STYLE INJECTION =================
const style = document.createElement("style");
style.innerHTML = `
  @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600&display=swap');

  /* ---- ORB ---- */
  #ai-orb {
    position: fixed;
    bottom: 28px;
    right: 28px;
    width: 44px;
    height: 44px;
    background: #0a0a0a;
    border: 1px solid #333;
    border-radius: 4px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    cursor: pointer;
    z-index: 999999;
    gap: 3px;
    transition: border-color 0.15s, background 0.15s;
    box-shadow: 0 4px 16px rgba(0,0,0,0.5);
  }

  #ai-orb:hover {
    background: #111;
    border-color: #e03535;
  }

  #ai-orb .orb-icon {
    font-size: 16px;
    line-height: 1;
  }

  #ai-orb .orb-dot-row {
    display: flex;
    align-items: center;
    gap: 3px;
  }

  #ai-orb .orb-blink {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: #e03535;
    animation: orbBlink 1.4s ease-in-out infinite;
  }

  #ai-orb .orb-label {
    font-family: 'IBM Plex Mono', monospace;
    font-size: 7px;
    color: #e03535;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    line-height: 1;
  }

  @keyframes orbBlink {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.2; }
  }

  /* source badge */
  #ai-orb .orb-source-badge {
    position: absolute;
    top: -7px;
    right: -7px;
    background: #e03535;
    color: #fff;
    font-family: 'IBM Plex Mono', monospace;
    font-size: 8px;
    font-weight: 600;
    padding: 2px 5px;
    border-radius: 2px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    z-index: 2;
  }

  /* ---- PANEL ---- */
  #ai-panel {
    position: fixed;
    right: 20px;
    bottom: 84px;
    width: 380px;
    height: 560px;
    background: #0a0a0a;
    border: 1px solid #222;
    border-radius: 6px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    z-index: 999999;
    font-family: 'IBM Plex Sans', sans-serif;
    color: #e8e8e8;
    animation: panelReveal 0.22s ease both;
    transform-origin: bottom right;
    box-shadow: 0 16px 48px rgba(0,0,0,0.7);
  }

  @keyframes panelReveal {
    from { opacity: 0; transform: translateY(10px) scale(0.97); }
    to   { opacity: 1; transform: translateY(0) scale(1); }
  }

  /* ---- HEADER ---- */
  .ai-header {
    padding: 0 14px;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid #1e1e1e;
    flex-shrink: 0;
    background: #0d0d0d;
  }

  .ai-header-left {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .ai-header-icon {
    width: 20px;
    height: 20px;
    background: #e03535;
    border-radius: 2px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    flex-shrink: 0;
  }

  .ai-header-title {
    font-family: 'IBM Plex Mono', monospace;
    font-weight: 600;
    font-size: 12px;
    letter-spacing: 0.06em;
    color: #fff;
    text-transform: uppercase;
  }

  .ai-header-sub {
    font-family: 'IBM Plex Mono', monospace;
    font-size: 10px;
    color: #444;
    margin-left: 4px;
    font-weight: 400;
  }

  .ai-close-btn {
    width: 24px;
    height: 24px;
    border-radius: 2px;
    border: 1px solid #222;
    background: transparent;
    color: #555;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    transition: border-color 0.15s, color 0.15s;
    line-height: 1;
    flex-shrink: 0;
  }

  .ai-close-btn:hover { border-color: #e03535; color: #e03535; }

  /* ---- SOURCE TAG ---- */
  .source-tag {
    margin: 10px 14px 0;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 8px;
    border-radius: 2px;
    font-family: 'IBM Plex Mono', monospace;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    width: fit-content;
    border: 1px solid;
  }

  .source-tag.gmail     { color: #ea4335; border-color: rgba(234,67,53,0.3);  background: rgba(234,67,53,0.06); }
  .source-tag.whatsapp  { color: #25d366; border-color: rgba(37,211,102,0.3); background: rgba(37,211,102,0.05); }
  .source-tag.qr        { color: #d97706; border-color: rgba(217,119,6,0.3);  background: rgba(217,119,6,0.05); }

  /* ---- THREAT BANNER ---- */
  .threat-banner {
    margin: 8px 14px 0;
    padding: 9px 12px;
    border-radius: 3px;
    background: rgba(224,53,53,0.06);
    border: 1px solid rgba(224,53,53,0.2);
    border-left: 3px solid #e03535;
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .threat-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #e03535;
    animation: dotBlink 1.2s ease-in-out infinite;
    flex-shrink: 0;
  }

  @keyframes dotBlink {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.2; }
  }

  .threat-label {
    font-family: 'IBM Plex Mono', monospace;
    font-size: 11px;
    font-weight: 600;
    color: #e03535;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .threat-conf {
    margin-left: auto;
    font-family: 'IBM Plex Mono', monospace;
    font-size: 10px;
    color: #555;
    flex-shrink: 0;
  }

  /* ---- CHAT AREA ---- */
  .chat-area {
    flex: 1;
    padding: 12px 14px 8px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
    scroll-behavior: smooth;
  }

  .chat-area::-webkit-scrollbar { width: 3px; }
  .chat-area::-webkit-scrollbar-track { background: transparent; }
  .chat-area::-webkit-scrollbar-thumb { background: #222; border-radius: 2px; }

  /* ---- MESSAGES ---- */
  .msg {
    max-width: 85%;
    padding: 9px 12px;
    border-radius: 3px;
    line-height: 1.5;
    font-size: 13px;
    animation: msgIn 0.18s ease both;
    white-space: pre-wrap;
    word-break: break-word;
    border: 1px solid;
  }

  @keyframes msgIn {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .msg.user {
    align-self: flex-end;
    background: #1a1a1a;
    color: #e8e8e8;
    border-color: #2a2a2a;
    border-bottom-right-radius: 0;
  }

  .msg.ai {
    align-self: flex-start;
    background: #0d0d0d;
    color: #c8c8c8;
    border-color: #1e1e1e;
    border-bottom-left-radius: 0;
  }

  .msg.sim {
    align-self: flex-start;
    background: rgba(224,53,53,0.05);
    color: #e8a0a0;
    border-color: rgba(224,53,53,0.15);
    border-bottom-left-radius: 0;
    font-family: 'IBM Plex Mono', monospace;
    font-size: 12px;
  }

  /* ---- TYPING INDICATOR ---- */
  .typing-indicator {
    align-self: flex-start;
    display: flex;
    gap: 4px;
    padding: 10px 14px;
    background: #0d0d0d;
    border: 1px solid #1e1e1e;
    border-radius: 3px;
    border-bottom-left-radius: 0;
    animation: msgIn 0.18s ease both;
  }

  .typing-indicator span {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: #444;
    animation: typingDot 1.2s ease-in-out infinite;
  }

  .typing-indicator span:nth-child(2) { animation-delay: 0.2s; }
  .typing-indicator span:nth-child(3) { animation-delay: 0.4s; }

  @keyframes typingDot {
    0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
    40%           { transform: translateY(-4px); opacity: 1; }
  }

  /* ---- INPUT AREA ---- */
  .input-area {
    display: flex;
    align-items: center;
    padding: 10px 12px;
    gap: 6px;
    border-top: 1px solid #1a1a1a;
    background: #0d0d0d;
    flex-shrink: 0;
  }

  .input-area input {
    flex: 1;
    background: #111;
    border: 1px solid #222;
    color: #e8e8e8;
    padding: 8px 12px;
    border-radius: 3px;
    outline: none;
    font-family: 'IBM Plex Sans', sans-serif;
    font-size: 13px;
    transition: border-color 0.15s;
  }

  .input-area input::placeholder { color: #333; }
  .input-area input:focus { border-color: #444; }

  .send-btn {
    width: 34px;
    height: 34px;
    border-radius: 3px;
    border: 1px solid #333;
    background: #1a1a1a;
    color: #888;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    flex-shrink: 0;
    transition: border-color 0.15s, color 0.15s, background 0.15s;
  }

  .send-btn:hover { border-color: #e03535; color: #e03535; background: rgba(224,53,53,0.08); }
  .send-btn:active { opacity: 0.7; }

  /* ---- ACTION BAR ---- */
  .action-bar {
    display: flex;
    gap: 6px;
    padding: 10px 12px 12px;
    flex-shrink: 0;
    border-top: 1px solid #1a1a1a;
    background: #0d0d0d;
  }

  .action-btn {
    flex: 1;
    padding: 8px 10px;
    border-radius: 3px;
    cursor: pointer;
    font-family: 'IBM Plex Mono', monospace;
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.04em;
    transition: background 0.15s, border-color 0.15s, color 0.15s;
    text-transform: uppercase;
    background: transparent;
  }

  .btn-safe {
    color: #16a34a;
    border: 1px solid rgba(22,163,74,0.3);
  }
  .btn-safe:hover { background: rgba(22,163,74,0.08); border-color: rgba(22,163,74,0.5); }

  .btn-simulate {
    color: #d97706;
    border: 1px solid rgba(217,119,6,0.3);
  }
  .btn-simulate:hover { background: rgba(217,119,6,0.08); border-color: rgba(217,119,6,0.5); }
`;
document.head.appendChild(style);

// ================= CLEAR =================
function clearUI() {
  const orb = document.getElementById("ai-orb");
  const panel = document.getElementById("ai-panel");
  if (orb) orb.remove();
  if (panel) panel.remove();
}

// ================= FLOATING ORB =================
function showBubble(source) {
  if (document.getElementById("ai-orb")) return;
  const sourceNames = { gmail: "EMAIL", whatsapp: "WA", qr: "QR" };
  const orb = document.createElement("div");
  orb.id = "ai-orb";
  orb.innerHTML = `
    <span class="orb-source-badge">${sourceNames[source] || "THREAT"}</span>
    <span class="orb-icon">🛡</span>
    <div class="orb-dot-row">
      <div class="orb-blink"></div>
      <span class="orb-label">threat</span>
    </div>
  `;
  orb.onclick = openPanel;
  document.body.appendChild(orb);
}

// ================= FORMAT AI OUTPUT =================
function formatAnalysis(text) {
  const riskMatch = text.match(/RISK_LEVEL:([^\n\]]+)/);
  const confMatch  = text.match(/CONFIDENCE:([^\n\]]+)/);
  const expMatch   = text.match(/EXPLANATION:([\s\S]+?)(?:\n\[|$)/);

  const risk = riskMatch ? riskMatch[1].trim() : "UNKNOWN";
  const conf = confMatch ? confMatch[1].trim() : "—";
  const exp  = expMatch  ? expMatch[1].trim()  : text;

  return `${risk === "MALICIOUS" ? "⚠ Threat Detected" : "ℹ Analysis Result"}\nConfidence: ${conf}%\n\n${exp}`;
}

function extractConfidence(text) {
  const m = text.match(/CONFIDENCE:([^\n\]]+)/);
  return m ? m[1].trim() : null;
}

// ================= DETECT SOURCE FROM STATE =================
let currentSource = "gmail"; // tracks what triggered the current alert

// ================= PANEL =================
function openPanel() {
  if (document.getElementById("ai-panel")) return;

  const conf = extractConfidence(aiAnalysis);

  const sourceLabelMap = {
    gmail:     { icon: "📧", label: "Email Threat", color: "gmail",     threatText: "Phishing Email Detected" },
    whatsapp:  { icon: "💬", label: "WhatsApp Scam", color: "whatsapp", threatText: "WhatsApp Scam Detected" },
    qr:        { icon: "📷", label: "QR Code Fraud", color: "qr",       threatText: "Fraudulent QR Code Detected" },
  };

  const src = sourceLabelMap[currentSource] || sourceLabelMap.gmail;

  const panel = document.createElement("div");
  panel.id = "ai-panel";

  panel.innerHTML = `
    <div class="ai-header">
      <div class="ai-header-left">
        <div class="ai-header-icon">🛡</div>
        <div>
          <span class="ai-header-title">AI Guardian</span>
          <span class="ai-header-sub">/ threat detected</span>
        </div>
      </div>
      <button class="ai-close-btn" id="close-ai">✕</button>
    </div>

    <div class="source-tag ${src.color}">${src.label}</div>

    <div class="threat-banner">
      <div class="threat-dot"></div>
      <div class="threat-label">${src.threatText}</div>
      ${conf ? `<div class="threat-conf">${conf}%</div>` : ""}
    </div>

    <div id="chat-area" class="chat-area"></div>

    <div class="input-area">
      <input id="chat-input" placeholder="Ask anything about this threat…" />
      <button class="send-btn" id="send-btn" title="Send">↑</button>
    </div>

    <div class="action-bar">
      <button class="action-btn btn-safe" id="safe-btn">Got it, dismiss</button>
      <button class="action-btn btn-simulate" id="risk-btn">What if I proceed?</button>
    </div>
  `;

  document.body.appendChild(panel);

  document.getElementById("close-ai").onclick = clearUI;
  document.getElementById("safe-btn").onclick  = clearUI;
  document.getElementById("risk-btn").onclick  = simulateAttack;
  document.getElementById("send-btn").onclick  = sendMessage;

  document.getElementById("chat-input").addEventListener("keydown", e => {
    if (e.key === "Enter") sendMessage();
  });

  addMessage(formatAnalysis(aiAnalysis), false);
}

// ================= CHAT =================
function addMessage(text, isUser, simMode = false) {
  const area = document.getElementById("chat-area");
  if (!area) return;

  const msg = document.createElement("div");
  msg.className = `msg ${simMode ? "sim" : (isUser ? "user" : "ai")}`;
  msg.innerText = text;

  area.appendChild(msg);
  area.scrollTop = area.scrollHeight;
}

function showTyping() {
  const area = document.getElementById("chat-area");
  if (!area) return;
  const el = document.createElement("div");
  el.className = "typing-indicator";
  el.id = "typing-dots";
  el.innerHTML = "<span></span><span></span><span></span>";
  area.appendChild(el);
  area.scrollTop = area.scrollHeight;
}

function removeTyping() {
  const el = document.getElementById("typing-dots");
  if (el) el.remove();
}

// ================= SEND =================
async function sendMessage() {
  const input = document.getElementById("chat-input");
  const question = input.value.trim();
  if (!question) return;

  input.value = "";
  addMessage(question, true);
  chatHistory.push({ role: "user", content: question });

  const context =
    aiAnalysis +
    "\n\n[Conversation]\n" +
    chatHistory.map(m => `${m.role}: ${m.content}`).join("\n");

  showTyping();

  try {
    const res = await fetch("http://127.0.0.1:8000/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "explain", context })
    });

    const data = await res.json();
    removeTyping();
    chatHistory.push({ role: "assistant", content: data.analysis });
    addMessage(data.analysis, false);
  } catch (err) {
    removeTyping();
    addMessage("⚠ Could not reach analysis server.", false);
  }
}

// ================= SIMULATION =================
function simulateAttack() {
  const simMap = {
    gmail: [
      ["🔗", "You click the phishing link…"],
      ["🖥", "A convincing fake login page appears"],
      ["🔑", "Your credentials are silently captured"],
      ["👤", "Attacker gains full account access"],
      ["💀", "Sensitive data is harvested & misused"]
    ],
    whatsapp: [
      ["💬", "You reply or click the link in the message…"],
      ["🎭", "Scammer confirms you're an active target"],
      ["🏦", "Fake bank/KYC page asks for your details"],
      ["🔑", "OTP or account credentials are stolen"],
      ["💸", "Your bank account is drained silently"]
    ],
    qr: [
      ["📷", "You scan the QR code thinking you'll receive money…"],
      ["🏦", "Your UPI app opens a PAYMENT screen — not receive"],
      ["💸", "You unknowingly authorize sending your own money"],
      ["📵", "Scammer disappears — no refund possible in UPI"],
      ["💀", "Money is gone. UPI transfers are irreversible."]
    ]
  };

  const steps = simMap[currentSource] || simMap.gmail;

  steps.forEach(([icon, text], i) => {
    setTimeout(() => {
      addMessage(`${icon}  ${text}`, false, true);
    }, 700 * i);
  });
}

// ================= MALICIOUS CHECK =================
// Flexible — works regardless of how Gemini formats its response
function isMalicious(analysisText) {
  const t = analysisText.toUpperCase();

  // Explicit SAFE signals — if these appear, it's safe
  if (t.includes("RISK_LEVEL:SAFE") || t.includes("RISK_LEVEL: SAFE")) return false;

  // Explicit MALICIOUS signals
  if (t.includes("RISK_LEVEL:MALICIOUS") || t.includes("RISK_LEVEL: MALICIOUS")) return true;

  // Gemini sometimes returns just "MALICIOUS." or "AI RESPONSE: MALICIOUS"
  if (t.includes("MALICIOUS")) return true;

  return false;
}

// ================= CORE ANALYZE =================
async function analyze(text, action = "detect") {
  const signature = text.slice(0, 200);
  if (signature === lastSignature || cooldown) return;

  lastSignature = signature;
  cooldown = true;
  setTimeout(() => (cooldown = false), 20000);

  try {
    const res = await fetch("http://127.0.0.1:8000/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, context: text })
    });

    const data = await res.json();

    console.log("AI Guardian raw response:", data.analysis);

    if (!isMalicious(data.analysis)) {
      console.log("AI Guardian: SAFE — no orb shown");
      return;
    }

    console.log("AI Guardian: MALICIOUS — showing orb");
    aiAnalysis = data.analysis;
    showBubble(currentSource);
  } catch (err) {
    console.error("AI Guardian: analysis failed", err);
  }
}

// ================= GMAIL DETECTOR =================
function waitForEmail() {
  currentSource = "gmail";
  const interval = setInterval(() => {
    const body = document.querySelector(".a3s");
    if (!body) return;

    const text = body.innerText;
    if (text.length < 50) return;

    clearInterval(interval);
    analyze(text, "detect");
  }, 1000);
}

// ================= WHATSAPP DETECTOR =================
function waitForWhatsApp() {
  currentSource = "whatsapp";

  let lastScannedText = "";

  const interval = setInterval(() => {
    // WhatsApp Web — grab all visible incoming messages in the open chat
    const messageEls = document.querySelectorAll(
      '[data-testid="msg-container"] .copyable-text span[dir="ltr"], ' +
      '.message-in .copyable-text span'
    );

    if (messageEls.length === 0) return;

    // Collect last 10 incoming messages and join them
    const messages = Array.from(messageEls)
      .slice(-10)
      .map(el => el.innerText.trim())
      .filter(t => t.length > 5)
      .join("\n");

    if (!messages || messages === lastScannedText) return;
    lastScannedText = messages;

    // Only analyze if there's a decent amount of text (avoid scanning empty chats)
    if (messages.length < 30) return;

    clearInterval(interval);
    analyze(messages, "whatsapp");
  }, 2000);
}

// ================= QR CODE DETECTOR =================
function startQRScanner() {
  // Don't run if jsQR library isn't loaded
  if (typeof jsQR === "undefined") {
    console.warn("AI Guardian: jsQR not loaded, QR scanning disabled");
    return;
  }

  if (qrScanInterval) clearInterval(qrScanInterval);

  qrScanInterval = setInterval(() => {
    const images = document.querySelectorAll("img");

    images.forEach(img => {
      // Only scan images that look like QR codes (roughly square, reasonable size)
      if (!img.complete || img.naturalWidth < 50 || img.naturalHeight < 50) return;

      const ratio = img.naturalWidth / img.naturalHeight;
      if (ratio < 0.7 || ratio > 1.3) return; // skip non-square images

      try {
        const canvas = document.createElement("canvas");
        canvas.width  = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);

        if (!code) return;

        const qrText = code.data;

        // Skip if we already checked this QR
        if (qrText === lastQRContent) return;
        lastQRContent = qrText;

        console.log("AI Guardian: QR detected →", qrText);

        // Only send to backend if it looks like a UPI link or payment QR
        // (avoid analyzing random QR codes like app download links)
        const looksLikePayment =
          qrText.startsWith("upi://") ||
          qrText.includes("pa=") ||
          qrText.includes("upi") ||
          qrText.includes("pay") ||
          qrText.includes("bhim") ||
          qrText.includes("paytm") ||
          qrText.includes("phonepe") ||
          qrText.includes("gpay") ||
          qrText.includes("amount=") ||
          qrText.includes("am=");

        if (!looksLikePayment) return;

        currentSource = "qr";
        analyze(qrText, "qr");

      } catch (e) {
        // Cross-origin images will throw — silently ignore
      }
    });
  }, 4000); // scan every 4 seconds
}

// ================= URL CHANGE WATCHER =================
let lastURL = location.href;

setInterval(() => {
  if (location.href !== lastURL) {
    lastURL = location.href;
    clearUI();
    lastSignature = null;
    lastQRContent = null;
    chatHistory = [];

    if (location.hostname.includes("mail.google.com")) {
      waitForEmail();
    }

    if (location.hostname.includes("web.whatsapp.com")) {
      waitForWhatsApp();
    }
  }
}, 1000);

// ================= INIT =================
if (location.hostname.includes("mail.google.com")) {
  waitForEmail();
}

if (location.hostname.includes("web.whatsapp.com")) {
  waitForWhatsApp();
}

// QR scanner runs everywhere — emails and WhatsApp both can contain QR images
startQRScanner();