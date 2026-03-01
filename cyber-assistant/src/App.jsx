import { useState, useEffect } from "react";

export default function App() {
  const [analysis, setAnalysis] = useState("");
  const [loading, setLoading] = useState(false);
  const [visibleSteps, setVisibleSteps] = useState(0);
  const [riskScore, setRiskScore] = useState(null);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const attackSteps = [
    "🖱 User clicks suspicious link",
    "🌐 Fake login page loads",
    "🔑 Credentials captured silently",
    "👤 Attacker accesses student account",
    "📨 Sensitive data misuse begins",
  ];

  async function handleClick() {
    setLoading(true);
    setAnalysis("");
    setVisibleSteps(0);

    setRiskScore(Math.floor(Math.random() * 20) + 80);

    const res = await fetch("http://127.0.0.1:8000/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "User clicked internship email link",
        context:
          "Urgent message, unknown sender, newly registered website requesting login credentials",
      }),
    });

    const data = await res.json();

    setAnalysis(data.analysis);
    setLoading(false);
  }

  useEffect(() => {
    if (!analysis) return;

    let i = 0;
    const interval = setInterval(() => {
      i++;
      setVisibleSteps(i);
      if (i >= attackSteps.length) clearInterval(interval);
    }, 900);

    return () => clearInterval(interval);
  }, [analysis]);

  return (
    <div
      style={{
        fontFamily: "Arial",
        padding: "40px",
        backgroundColor: "#121212",
        minHeight: "100vh",
        color: "white",
      }}
    >
      <h1>🛡️ Explainable Security Assistant</h1>

      <p>Simulated Student Inbox</p>

      {/* EMAIL */}
      <div
        style={{
          border: "1px solid gray",
          padding: "20px",
          width: "420px",
          borderRadius: "8px",
          background: "#1e1e1e",
        }}
      >
        <h3>Internship Offer Email</h3>

        <p>
          Congratulations! Immediate action required to confirm your placement.
        </p>

        <button
          onClick={handleClick}
          style={{
            padding: "10px 16px",
            backgroundColor: "#2b6cff",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
          }}
        >
          Open Link
        </button>
      </div>

      {loading && <p>🤖 AI analyzing decision risk...</p>}

      {/* RISK SCORE */}
      {riskScore && (
        <div
          style={{
            marginTop: "20px",
            padding: "15px",
            background: "#222",
            borderRadius: "8px",
            width: "420px",
          }}
        >
          Decision Risk:
          <span style={{ color: "red", fontSize: "20px", marginLeft: "8px" }}>
            {riskScore}% HIGH
          </span>
        </div>
      )}

      {/* AI EXPLANATION */}
      {analysis && (
        <div
          style={{
            marginTop: "25px",
            padding: "20px",
            border: "2px solid red",
            background: "#ffffff",
            borderRadius: "8px",
            color: "black",
            maxWidth: "700px",
          }}
        >
          <h3>⚠ AI Intervention</h3>
          <p style={{ whiteSpace: "pre-line", lineHeight: "1.6" }}>
            {analysis}
          </p>
        </div>
      )}

      {/* ATTACK SIMULATION */}
      {analysis && (
        <div
          style={{
            marginTop: "30px",
            padding: "20px",
            background: "#1e1e1e",
            borderRadius: "8px",
            maxWidth: "700px",
            border: "1px solid #444",
          }}
        >
          <h3>🔍 Predicted Attack Simulation</h3>

          <ul style={{ lineHeight: "2" }}>
            {attackSteps.slice(0, visibleSteps).map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ul>
        </div>
      )}

      {/* FLOATING AI BUTTON */}
      <div
        onClick={() => setAssistantOpen(!assistantOpen)}
        style={{
          position: "fixed",
          bottom: "25px",
          right: "25px",
          background: "#2b6cff",
          padding: "15px 20px",
          borderRadius: "40px",
          cursor: "pointer",
          boxShadow: "0 0 15px rgba(0,0,0,0.6)",
          fontWeight: "bold",
        }}
      >
        🤖 AI Guardian
      </div>

      {/* FLOATING PANEL */}
      {assistantOpen && (
        <div
          style={{
            position: "fixed",
            bottom: "90px",
            right: "25px",
            width: "300px",
            background: "#1e1e1e",
            borderRadius: "10px",
            padding: "15px",
            border: "1px solid #444",
          }}
        >
          <h4>AI Assistant</h4>
          <p style={{ fontSize: "14px", color: "#ccc" }}>
            I monitor risky actions in real time and explain consequences before
            attacks happen.
          </p>
        </div>
      )}
    </div>
  );
}