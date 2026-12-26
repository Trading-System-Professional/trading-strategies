"""Startet das Agenten-Buero mit Echtzeit-Kerzen aus TradingView (ein Doppelklick).

1. Laeuft das Buero schon (Port 8765), wird nur der Browser geoeffnet.
2. Ist der Debug-Port von TradingView (Standard 9224) offen, passiert nichts weiter.
   Sonst wird TradingView mit dem Debug-Port gestartet (laeuft es ohne Port, wird es neu gestartet).
3. Das Buero (server.py) startet, der Browser oeffnet sich von selbst.
Ohne TradingView laeuft das Buero trotzdem, die Kurse kommen dann von Yahoo (verzoegert).
"""
import os
import socket
import subprocess
import sys
import threading
import time
import webbrowser
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
TV_PORT = int(os.environ.get("CDP_PORT", "9224"))
BUERO_PORT = int(os.environ.get("AGENTENBUERO_PORT", "8765"))
URL = f"http://127.0.0.1:{BUERO_PORT}" + os.environ.get("AGENTENBUERO_SEITE", "")
DETACHED = getattr(subprocess, "DETACHED_PROCESS", 0) | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)


def port_open(port, timeout=1.0):
    try:
        socket.create_connection(("127.0.0.1", port), timeout=timeout).close()
        return True
    except OSError:
        return False


def powershell(cmd):
    try:
        out = subprocess.run(["powershell", "-NoProfile", "-Command", cmd], capture_output=True,
                             text=True, timeout=30)
        return (out.stdout or "").strip()
    except Exception:  # noqa: BLE001
        return ""


def tradingview_running():
    out = powershell("(Get-Process | Where-Object { $_.ProcessName -like 'TradingView*' } | Measure-Object).Count")
    return out not in ("", "0")


def find_exe():
    return powershell(
        "$p = Get-Process | Where-Object { $_.ProcessName -like 'TradingView*' } | Select-Object -First 1; "
        "if ($p) { $p.Path } else { $k = Get-AppxPackage | Where-Object { $_.Name -like '*TradingView*' } "
        "| Select-Object -First 1; if ($k) { Join-Path $k.InstallLocation 'TradingView.exe' } }")


def ensure_tradingview():
    if port_open(TV_PORT):
        print(f"TradingView laeuft bereits mit Debug-Port {TV_PORT}.")
        return True
    exe = find_exe()
    if not exe:
        print("TradingView wurde nicht gefunden. Bitte installieren oder einmal normal starten.")
        return False
    if tradingview_running():
        print("TradingView laeuft ohne Debug-Port und wird in 5 Sekunden neu gestartet (Strg+C = abbrechen).")
        time.sleep(5)
        subprocess.run(["taskkill", "/F", "/IM", "TradingView.exe", "/T"], capture_output=True)
        time.sleep(3)
    print(f"Starte TradingView mit Debug-Port {TV_PORT} ...")
    subprocess.Popen([exe, f"--remote-debugging-port={TV_PORT}"], stdin=subprocess.DEVNULL,
                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=DETACHED, close_fds=True)
    for _ in range(60):
        if port_open(TV_PORT):
            return True
        time.sleep(1)
    print(f"Der Debug-Port {TV_PORT} wurde nicht geoeffnet.")
    return False


def open_browser_when_ready():
    for _ in range(90):
        if port_open(BUERO_PORT):
            webbrowser.open(URL)
            return
        time.sleep(1)


def start_hidden():
    """Startet das Buero unsichtbar im Hintergrund (ohne schwarzes Fenster). Ausgaben gehen in server.log."""
    exe = Path(sys.executable)
    pw = exe.with_name("pythonw.exe")
    if pw.exists():
        exe = pw
    env = dict(os.environ, PYTHONUTF8="1", PYTHONIOENCODING="utf-8")
    log = open(HERE / "server.log", "ab")
    return subprocess.Popen([str(exe), str(HERE / "server.py")], cwd=str(ROOT), env=env, stdin=subprocess.DEVNULL,
                            stdout=log, stderr=log, creationflags=DETACHED | 0x08000000, close_fds=True)


def main():
    print("=== Agenten-Buero ===")
    if port_open(BUERO_PORT):
        print("Das Agenten-Buero laeuft schon.")
        ensure_tradingview()  # auch nach TradingView-Update/Neustart wieder mit Debug-Port verbinden
        print("Oeffne den Browser ...")
        webbrowser.open(URL)
        return 0
    if ensure_tradingview():
        print("TradingView ist bereit (Echtzeit-Kerzen).")
        time.sleep(5)
    else:
        print("Weiter ohne TradingView: Die Kurse kommen dann von Yahoo (verzoegert).")
    print("Das Buero startet im Hintergrund (ohne Fenster). Es laeuft weiter, auch wenn du den Browser schliesst.")
    start_hidden()
    for _ in range(90):
        if port_open(BUERO_PORT):
            webbrowser.open(URL)
            print("Fertig. Dieses Fenster schliesst sich gleich.")
            time.sleep(2)
            return 0
        time.sleep(1)
    print("Das Buero antwortet nicht. Bitte agentenbuero\\server.log ansehen.")
    return 1


if __name__ == "__main__":
    sys.exit(main())
