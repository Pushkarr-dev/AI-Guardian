"""
AI Guardian — University PC Agent
Runs silently on each student PC.
Monitors USB drives, file downloads, and WiFi networks.
Sends all alerts to the admin dashboard server.
"""

import os
import sys
import time
import json
import socket
import hashlib
import requests
import threading
import subprocess
import win32api
import win32con
import win32gui
import win32process
import wmi
import psutil
import watchdog.observers
import watchdog.events
from pathlib import Path
from datetime import datetime
from plyer import notification

# ================= CONFIG =================
# Change this to the IP of the PC running dashboard_server.py
# If all PCs are on the same network, use the admin PC's local IP
# Example: ADMIN_SERVER = "http://192.168.1.100:9000"
ADMIN_SERVER = "http://127.0.0.1:9000"

# Gemini backend (your existing backend)
GEMINI_BACKEND = "http://127.0.0.1:8000"

# How often to check WiFi (seconds)
WIFI_CHECK_INTERVAL = 30

# Downloads folder to watch
DOWNLOADS_FOLDER = str(Path.home() / "Downloads")

# This PC's identifier (uses computer name + username)
PC_ID = f"{socket.gethostname()} / {os.getlogin()}"

# ================= DANGEROUS FILE TYPES =================
DANGEROUS_EXTENSIONS = {
    ".exe", ".bat", ".cmd", ".ps1", ".vbs", ".js", ".wsf",
    ".msi", ".scr", ".pif", ".com", ".hta", ".jar", ".reg",
    ".dll", ".sys", ".drv", ".lnk"
}

# Suspicious patterns in filenames
SUSPICIOUS_KEYWORDS = [
    "crack", "keygen", "hack", "cheat", "patch", "loader",
    "activator", "bypass", "inject", "exploit", "payload",
    "ransomware", "trojan", "virus", "malware", "spyware",
    "free_money", "invoice", "urgent", "password", "bank"
]

# Known legitimate university WiFi names — edit these to match your university
TRUSTED_WIFI_NAMES = [
    "University_WiFi",
    "UniSecure",
    "Campus_Network",
    "EDU_Network",
    # Add your university's actual WiFi name here
]

# ================= ALERT SENDER =================
def send_alert(threat_type: str, title: str, description: str, severity: str = "HIGH"):
    """Send alert to admin dashboard and show popup to student."""

    alert = {
        "pc_id": PC_ID,
        "threat_type": threat_type,   # USB | DOWNLOAD | WIFI
        "title": title,
        "description": description,
        "severity": severity,          # HIGH | MEDIUM | LOW
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }

    # Send to admin dashboard
    try:
        requests.post(
            f"{ADMIN_SERVER}/alert",
            json=alert,
            timeout=5
        )
        print(f"[ALERT SENT] {threat_type}: {title}")
    except Exception as e:
        print(f"[WARNING] Could not reach admin server: {e}")
        # Save alert locally if admin server is unreachable
        save_alert_locally(alert)

    # Show popup notification to student
    show_student_popup(threat_type, title, description)


def save_alert_locally(alert: dict):
    """Save alert to local file if admin server is unreachable."""
    try:
        log_path = Path.home() / "ai_guardian_alerts.json"
        existing = []
        if log_path.exists():
            with open(log_path, "r") as f:
                existing = json.load(f)
        existing.append(alert)
        with open(log_path, "w") as f:
            json.dump(existing, f, indent=2)
    except Exception as e:
        print(f"[ERROR] Could not save alert locally: {e}")


def show_student_popup(threat_type: str, title: str, description: str):
    """Show a Windows notification popup to the student."""
    icons = {"USB": "🔌", "DOWNLOAD": "📥", "WIFI": "📶"}
    icon = icons.get(threat_type, "⚠")

    try:
        notification.notify(
            title=f"{icon} AI Guardian — {title}",
            message=description[:200],
            app_name="AI Guardian Security",
            timeout=10
        )
    except Exception as e:
        print(f"[WARNING] Could not show popup: {e}")


# ================= GEMINI ANALYSIS =================
def analyze_with_ai(content: str, action: str = "detect") -> str:
    """Send content to Gemini backend for analysis."""
    try:
        res = requests.post(
            f"{GEMINI_BACKEND}/analyze",
            json={"action": action, "context": content},
            timeout=15
        )
        data = res.json()
        return data.get("analysis", "")
    except Exception as e:
        print(f"[ERROR] Gemini analysis failed: {e}")
        return ""


def is_malicious(analysis_text: str) -> bool:
    t = analysis_text.upper()
    if "RISK_LEVEL:SAFE" in t or "RISK_LEVEL: SAFE" in t:
        return False
    if "MALICIOUS" in t:
        return True
    return False


# ================= USB MONITOR =================
class USBMonitor:
    def __init__(self):
        self.known_drives = set(self.get_removable_drives())
        print(f"[USB] Monitoring started. Known drives: {self.known_drives}")

    def get_removable_drives(self):
        """Get list of currently connected removable drives."""
        drives = []

        # Method 1: Fast win32api fallback — works in any thread, no CoInitialize needed
        try:
            for letter in "DEFGHIJKLMNOPQRSTUVWXYZ":
                drive = f"{letter}:"
                if os.path.exists(drive + "\\"):
                    try:
                        drive_type = win32api.GetDriveType(drive + "\\")
                        if drive_type == win32con.DRIVE_REMOVABLE:
                            drives.append(drive)
                    except Exception:
                        pass
            if drives:
                return drives
        except Exception:
            pass

        # Method 2: WMI — requires pythoncom CoInitialize when called from a thread
        try:
            import pythoncom
            pythoncom.CoInitialize()
            c = wmi.WMI()
            for disk in c.Win32_LogicalDisk():
                if disk.DriveType == 2:
                    drives.append(disk.DeviceID)
            pythoncom.CoUninitialize()
        except Exception as e:
            print(f"[USB] WMI error: {e}")

        return drives

    def scan_usb_drive(self, drive_letter: str):
        """Scan a newly plugged USB drive for dangerous files."""
        print(f"[USB] Scanning drive: {drive_letter}")
        dangerous_files = []

        try:
            for root, dirs, files in os.walk(drive_letter + "\\"):
                # Skip deep folders (avoid infinite loops)
                depth = root.replace(drive_letter + "\\", "").count(os.sep)
                if depth > 4:
                    continue

                for filename in files:
                    ext = Path(filename).suffix.lower()
                    name_lower = filename.lower()

                    is_dangerous_ext = ext in DANGEROUS_EXTENSIONS
                    has_suspicious_keyword = any(kw in name_lower for kw in SUSPICIOUS_KEYWORDS)

                    if is_dangerous_ext or has_suspicious_keyword:
                        dangerous_files.append(filename)

        except PermissionError:
            pass
        except Exception as e:
            print(f"[USB] Scan error: {e}")

        if dangerous_files:
            file_list = ", ".join(dangerous_files[:5])
            if len(dangerous_files) > 5:
                file_list += f" and {len(dangerous_files) - 5} more"

            # Ask Gemini to explain the risk
            context = f"USB drive plugged into university PC. Suspicious files found: {file_list}"
            analysis = analyze_with_ai(context, "detect")

            send_alert(
                threat_type="USB",
                title=f"Suspicious USB Drive Detected",
                description=f"Drive {drive_letter} contains {len(dangerous_files)} suspicious file(s): {file_list}. Do NOT open these files.",
                severity="HIGH"
            )
        else:
            print(f"[USB] Drive {drive_letter} appears clean.")

            # Still alert admin that a USB was plugged in (for audit purposes)
            send_alert(
                threat_type="USB",
                title=f"USB Drive Connected",
                description=f"A USB drive was connected to {PC_ID}. No immediately suspicious files detected, but admin should be aware.",
                severity="LOW"
            )

    def monitor(self):
        """Continuously monitor for new USB drives."""
        while True:
            try:
                current_drives = set(self.get_removable_drives())
                new_drives = current_drives - self.known_drives

                for drive in new_drives:
                    print(f"[USB] New drive detected: {drive}")
                    threading.Thread(
                        target=self.scan_usb_drive,
                        args=(drive,),
                        daemon=True
                    ).start()

                self.known_drives = current_drives
            except Exception as e:
                print(f"[USB] Monitor error: {e}")

            time.sleep(3)


# ================= DOWNLOAD MONITOR =================
class DownloadEventHandler(watchdog.events.FileSystemEventHandler):
    def __init__(self):
        self.recently_alerted = set()

    def on_created(self, event):
        if event.is_directory:
            return

        filepath = event.src_path
        filename = Path(filepath).name
        ext = Path(filepath).suffix.lower()
        name_lower = filename.lower()

        # Skip temp/incomplete download files
        if filename.endswith(".crdownload") or filename.endswith(".tmp"):
            return

        # Skip if already alerted about this file
        if filepath in self.recently_alerted:
            return

        is_dangerous_ext = ext in DANGEROUS_EXTENSIONS
        has_suspicious_keyword = any(kw in name_lower for kw in SUSPICIOUS_KEYWORDS)

        if is_dangerous_ext or has_suspicious_keyword:
            self.recently_alerted.add(filepath)

            reason = []
            if is_dangerous_ext:
                reason.append(f"dangerous file type ({ext})")
            if has_suspicious_keyword:
                matched = [kw for kw in SUSPICIOUS_KEYWORDS if kw in name_lower]
                reason.append(f"suspicious name ({', '.join(matched)})")

            reason_str = " and ".join(reason)

            # Ask Gemini
            context = f"File downloaded on university PC: '{filename}'. Reasons flagged: {reason_str}."
            analysis = analyze_with_ai(context, "detect")

            send_alert(
                threat_type="DOWNLOAD",
                title=f"Suspicious Download Detected",
                description=f"File '{filename}' was downloaded and flagged for: {reason_str}. Do NOT open this file until verified.",
                severity="HIGH" if is_dangerous_ext else "MEDIUM"
            )

            print(f"[DOWNLOAD] Flagged: {filename} — {reason_str}")


class DownloadMonitor:
    def __init__(self):
        self.observer = watchdog.observers.Observer()
        self.handler = DownloadEventHandler()
        print(f"[DOWNLOAD] Monitoring folder: {DOWNLOADS_FOLDER}")

    def start(self):
        self.observer.schedule(self.handler, DOWNLOADS_FOLDER, recursive=False)
        self.observer.start()
        print("[DOWNLOAD] Monitor started.")

    def stop(self):
        self.observer.stop()
        self.observer.join()


# ================= WIFI MONITOR =================
class WiFiMonitor:
    def __init__(self):
        self.last_network = None
        print("[WIFI] Monitoring started.")

    def get_current_wifi(self):
        """Get the currently connected WiFi network name."""
        try:
            result = subprocess.run(
                ["netsh", "wlan", "show", "interfaces"],
                capture_output=True, text=True, timeout=10
            )
            for line in result.stdout.split("\n"):
                if "SSID" in line and "BSSID" not in line:
                    parts = line.split(":")
                    if len(parts) >= 2:
                        return parts[1].strip()
        except Exception as e:
            print(f"[WIFI] Error getting WiFi name: {e}")
        return None

    def get_wifi_security(self):
        """Get security type of current WiFi connection."""
        try:
            result = subprocess.run(
                ["netsh", "wlan", "show", "interfaces"],
                capture_output=True, text=True, timeout=10
            )
            for line in result.stdout.split("\n"):
                if "Authentication" in line:
                    return line.split(":")[1].strip() if ":" in line else "Unknown"
        except Exception:
            pass
        return "Unknown"

    def is_suspicious_wifi(self, ssid: str) -> tuple:
        """
        Check if the WiFi network looks suspicious.
        Returns (is_suspicious: bool, reason: str)
        """
        if not ssid:
            return False, ""

        ssid_lower = ssid.lower()

        # Check 1: Is it a trusted network?
        trusted_lower = [t.lower() for t in TRUSTED_WIFI_NAMES]
        if ssid_lower in trusted_lower:
            return False, ""

        # Check 2: Does it look like it's impersonating a trusted network?
        for trusted in TRUSTED_WIFI_NAMES:
            trusted_l = trusted.lower()
            # Similar but not exact — possible evil twin attack
            if trusted_l in ssid_lower and ssid_lower != trusted_l:
                return True, f"Looks like it's impersonating trusted network '{trusted}' — possible Evil Twin attack"

        # Check 3: Suspicious keywords in WiFi name
        suspicious_wifi_keywords = [
            "free", "open", "guest", "public", "hack", "test",
            "unlimited", "bypass", "proxy", "vpn_free"
        ]
        for kw in suspicious_wifi_keywords:
            if kw in ssid_lower:
                return True, f"WiFi name contains suspicious keyword '{kw}' — may be a honeypot network"

        # Check 4: No security (open network)
        security = self.get_wifi_security()
        if security in ["Open", "None", ""]:
            return True, f"WiFi '{ssid}' has NO password/encryption — all your data is visible to attackers"

        return False, ""

    def monitor(self):
        """Continuously monitor WiFi connection."""
        while True:
            try:
                current_wifi = self.get_current_wifi()

                if current_wifi and current_wifi != self.last_network:
                    print(f"[WIFI] Connected to: {current_wifi}")
                    self.last_network = current_wifi

                    suspicious, reason = self.is_suspicious_wifi(current_wifi)

                    if suspicious:
                        # Ask Gemini to explain the risk
                        context = f"University PC connected to WiFi network: '{current_wifi}'. Reason flagged: {reason}"
                        analyze_with_ai(context, "detect")

                        send_alert(
                            threat_type="WIFI",
                            title=f"Suspicious WiFi Network: {current_wifi}",
                            description=f"{reason}. Disconnect immediately and connect to the official university network.",
                            severity="HIGH"
                        )

            except Exception as e:
                print(f"[WIFI] Monitor error: {e}")

            time.sleep(WIFI_CHECK_INTERVAL)


# ================= STARTUP PING =================
def send_startup_ping():
    """Tell admin server this PC is online."""
    try:
        requests.post(
            f"{ADMIN_SERVER}/ping",
            json={
                "pc_id": PC_ID,
                "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                "status": "online"
            },
            timeout=5
        )
        print(f"[STARTUP] Ping sent to admin server. PC ID: {PC_ID}")
    except Exception as e:
        print(f"[WARNING] Could not ping admin server: {e}")


# ================= MAIN =================
def main():
    print("=" * 50)
    print("  AI Guardian — University PC Agent")
    print(f"  PC: {PC_ID}")
    print(f"  Admin Server: {ADMIN_SERVER}")
    print(f"  Downloads: {DOWNLOADS_FOLDER}")
    print("=" * 50)

    # Ping admin server on startup
    send_startup_ping()

    # Start USB monitor in background thread
    usb_monitor = USBMonitor()
    usb_thread = threading.Thread(target=usb_monitor.monitor, daemon=True)
    usb_thread.start()
    print("[STARTUP] USB monitor running.")

    # Start download monitor
    download_monitor = DownloadMonitor()
    download_monitor.start()
    print("[STARTUP] Download monitor running.")

    # Start WiFi monitor in background thread
    wifi_monitor = WiFiMonitor()
    wifi_thread = threading.Thread(target=wifi_monitor.monitor, daemon=True)
    wifi_thread.start()
    print("[STARTUP] WiFi monitor running.")

    print("\n✅ AI Guardian is active. Press Ctrl+C to stop.\n")

    # Keep main thread alive
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n[SHUTDOWN] AI Guardian stopped.")
        download_monitor.stop()
        sys.exit(0)


if __name__ == "__main__":
    main()


    