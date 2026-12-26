"""Passwort fuer die Handy-Ansicht (oder eine zweite Person im WLAN) setzen. Gespeichert wird nur Salz + Pruefsumme."""
import getpass, hashlib, json, secrets
from pathlib import Path

art = input("Wofuer? 1 = Handy, 2 = Gast im WLAN: ").strip()
datei = Path(__file__).resolve().parent / ("gast-zugang.json" if art == "2" else "handy-zugang.json")
pw = getpass.getpass("Neues Passwort (mindestens 10 Zeichen): ")
if len(pw) < 10 or pw != getpass.getpass("Noch einmal: "):
    raise SystemExit("Zu kurz oder nicht gleich. Nichts gespeichert.")
salz = secrets.token_bytes(16)
h = hashlib.pbkdf2_hmac("sha256", pw.encode("utf-8"), salz, 200_000).hex()
datei.write_text(json.dumps({"salz": salz.hex(), "hash": h}), encoding="utf-8")
print("Gespeichert. Starte das Programm jetzt neu.")
