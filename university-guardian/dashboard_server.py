"""
AI Guardian — University Admin Dashboard Server
Receives alerts from all student PC agents.
Serves the admin dashboard webpage.
Run this on the admin/IT PC.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import json
import os

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ================= STORAGE =================
# In-memory store — all alerts and connected PCs
alerts = []          # list of alert dicts
connected_pcs = {}   # pc_id -> {last_seen, status}

MAX_ALERTS = 500     # keep last 500 alerts in memory


# ================= MODELS =================
class Alert(BaseModel):
    pc_id: str
    threat_type: str     # USB | DOWNLOAD | WIFI
    title: str
    description: str
    severity: str        # HIGH | MEDIUM | LOW
    timestamp: str

class Ping(BaseModel):
    pc_id: str
    timestamp: str
    status: str


# ================= ENDPOINTS =================

@app.post("/alert")
async def receive_alert(alert: Alert):
    """Receive a threat alert from a student PC agent."""
    alert_dict = alert.dict()
    alert_dict["id"] = len(alerts) + 1
    alerts.insert(0, alert_dict)  # newest first

    # Trim if too many
    if len(alerts) > MAX_ALERTS:
        alerts.pop()

    print(f"[ALERT] {alert.pc_id} — {alert.threat_type}: {alert.title}")
    return {"status": "received", "id": alert_dict["id"]}


@app.post("/ping")
async def receive_ping(ping: Ping):
    """Receive a startup/heartbeat ping from a student PC agent."""
    connected_pcs[ping.pc_id] = {
        "last_seen": ping.timestamp,
        "status": ping.status
    }
    print(f"[PING] {ping.pc_id} is online")
    return {"status": "ok"}


@app.get("/alerts")
async def get_alerts(
    threat_type: Optional[str] = None,
    severity: Optional[str] = None,
    pc_id: Optional[str] = None
):
    """Get all alerts, optionally filtered."""
    filtered = alerts

    if threat_type:
        filtered = [a for a in filtered if a["threat_type"] == threat_type.upper()]
    if severity:
        filtered = [a for a in filtered if a["severity"] == severity.upper()]
    if pc_id:
        filtered = [a for a in filtered if pc_id.lower() in a["pc_id"].lower()]

    return {
        "alerts": filtered,
        "total": len(filtered),
        "high": len([a for a in alerts if a["severity"] == "HIGH"]),
        "medium": len([a for a in alerts if a["severity"] == "MEDIUM"]),
        "low": len([a for a in alerts if a["severity"] == "LOW"]),
    }


@app.get("/pcs")
async def get_pcs():
    """Get all connected PCs."""
    return {
        "pcs": [
            {"pc_id": pc_id, **info}
            for pc_id, info in connected_pcs.items()
        ],
        "total": len(connected_pcs)
    }


@app.get("/stats")
async def get_stats():
    """Get summary stats for the dashboard."""
    threat_counts = {"USB": 0, "DOWNLOAD": 0, "WIFI": 0}
    for a in alerts:
        t = a.get("threat_type", "")
        if t in threat_counts:
            threat_counts[t] += 1

    return {
        "total_alerts": len(alerts),
        "total_pcs": len(connected_pcs),
        "high_severity": len([a for a in alerts if a["severity"] == "HIGH"]),
        "threat_breakdown": threat_counts,
        "latest_alert": alerts[0] if alerts else None
    }


@app.delete("/alerts")
async def clear_alerts():
    """Clear all alerts (admin only)."""
    alerts.clear()
    return {"status": "cleared"}


# ================= SERVE DASHBOARD =================
@app.get("/")
async def serve_dashboard():
    return FileResponse("dashboard.html")


# ================= MAIN =================
if __name__ == "__main__":
    import uvicorn
    print("=" * 50)
    print("  AI Guardian — Admin Dashboard Server")
    print("  Open http://localhost:9000 in your browser")
    print("=" * 50)
    uvicorn.run(app, host="0.0.0.0", port=9000)