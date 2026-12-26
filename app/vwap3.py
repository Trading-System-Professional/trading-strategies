"""Eigenes Signal "VWAP-Durchbruch 3 Min" fuer das 12er-Team KI (getrennt von der Wolken-Regel).

Regel: Im 3-Minuten-Chart durchbricht eine Kerze mit ihrem GANZEN KOERPER (Eroeffnung und Schluss) den Daily-VWAP:
- Long : gruene Kerze, Eroeffnung und Schluss beide ueber dem VWAP, die Kerze davor lag mit ihrem Koerper nicht komplett darueber.
- Short: rote Kerze, Eroeffnung und Schluss beide unter dem VWAP, die Kerze davor lag mit ihrem Koerper nicht komplett darunter.
Einstieg zum Schluss der Kerze, Stop 55 Ticks, Take Profit wie bei der Wolken-Regel (Orderfeld, sonst Ziel 1 der Einstellungen). Ab 50 Ticks im Plus wandert der Stop auf Break-Even (Einstieg).
Der Trade bleibt offen, bis Stop, Break-Even-Stop oder Take Profit getroffen wird. Je Markt hoechstens ein solcher Trade gleichzeitig.
Nur Gold und Gold Micro. Kein Sprachmodell, kostet nichts.
"""
from __future__ import annotations

import json
import time
from pathlib import Path

import dal_handel
import paper

QUELLE = "Agent (VWAP 3 Min)"
MARKE = "VWAP 3 Min"
DATEI = Path(__file__).resolve().parent / "vwap3.json"
STOP_TICKS, BE_AB = 55, 50
MAERKTE = ("GC=F", "MGC=F")
PER = 180

_Z = {"an": True, "letzt": {}}


def _laden():
    try:
        d = json.loads(DATEI.read_text(encoding="utf-8"))
        _Z["an"] = bool(d.get("an", True))
        _Z["letzt"] = {k: float(v) for k, v in (d.get("letzt") or {}).items()}
    except Exception:  # noqa: BLE001
        pass


def _speichern():
    try:
        tmp = DATEI.with_suffix(".tmp")
        tmp.write_text(json.dumps(_Z, ensure_ascii=False), encoding="utf-8")
        tmp.replace(DATEI)
    except Exception:  # noqa: BLE001
        pass


_laden()


def _log(text):
    try:
        paper._log("VWAP 3 Min: " + text)
    except Exception:  # noqa: BLE001
        pass


def signal(bars, vw, jetzt):
    """Gibt (index, 'buy'|'sell') der zuletzt GESCHLOSSENEN Kerze zurueck, wenn sie den VWAP mit dem ganzen Koerper durchbricht, sonst None."""
    i = len(bars) - 1
    while i >= 1 and bars[i][0] + PER > jetzt:   # laufende Kerze ueberspringen
        i -= 1
    if i < 1 or i >= len(vw) or vw[i] is None or vw[i - 1] is None:
        return None
    o, c = float(bars[i][1]), float(bars[i][4])
    po, pc = float(bars[i - 1][1]), float(bars[i - 1][4])
    if c > o and min(o, c) > vw[i] and not (min(po, pc) > vw[i - 1]):
        return i, "buy"
    if c < o and max(o, c) < vw[i] and not (max(po, pc) < vw[i - 1]):
        return i, "sell"
    return None


def einstieg(S, jetzt=None) -> str:
    if not _Z["an"]:
        return "aus"
    sym = S.ysym_from_tv(S.TV_SYM)
    if sym not in MAERKTE:
        return "nur Gold"
    dat = S.chart_data(sym, "3m", False, "alma")
    if not dat.get("ok") or len(dat.get("bars") or []) < 5:
        return "keine Daten"
    ind = dat.get("ind") or {}
    vw = ind.get("vw")
    if not vw or ind.get("vw_ok") is False:
        return "VWAP ungenau"
    jetzt = jetzt if jetzt is not None else time.time()
    bars = dat["bars"]
    s = signal(bars, vw, jetzt)
    if not s:
        return "kein Signal"
    idx, seite = s
    t = int(bars[idx][0])
    if t <= _Z["letzt"].get(sym, 0):
        return "kein neues Signal"
    _Z["letzt"][sym] = float(t)
    _speichern()
    try:   # Zahlen ins Protokoll, damit man spaeter nachpruefen kann, warum das Signal ausgeloest hat
        o_, c_ = float(bars[idx][1]), float(bars[idx][4])
        po_, pc_ = float(bars[idx - 1][1]), float(bars[idx - 1][4])
        _log(f"Signal {'Long' if seite == 'buy' else 'Short'} (Kerze {time.strftime('%H:%M', time.localtime(t))}): Eröffnung {o_:.2f}, Schluss {c_:.2f}, VWAP {vw[idx]:.2f}; Kerze davor {po_:.2f} bis {pc_:.2f}, VWAP dort {vw[idx - 1]:.2f}")
    except Exception:  # noqa: BLE001
        pass
    if jetzt - (t + PER) > 120:
        return "Signal zu alt"
    if any(p.get("quelle") == QUELLE and p["sym"] == sym for p in paper.K.get("positionen", [])):
        _log(f"{'Long' if seite == 'buy' else 'Short'}-Durchbruch ignoriert, es ist schon ein VWAP-Trade offen.")
        return "Position offen"
    feeds = S.feeds_for([sym])
    f = feeds.get(sym)
    if not f:
        return "kein Kurs"
    pr = paper.preise(sym, f)
    lang = seite == "buy"
    px = pr["ask"] if lang else pr["bid"]
    tick = paper.meta(sym)["tick"]
    dr = 1 if lang else -1
    w = paper.regel_werte(sym)   # Gold Spot: Stop und Einheiten aus dem Orderfeld
    st_t = w["sl"] if w else STOP_TICKS
    t1 = dal_handel.bereinigt(S.AUTO.get("dal"))["t1"]
    zi_t = (w["tp"] or t1) if w else t1   # Take Profit genau wie bei der Wolken-Regel
    res = {"einheiten": (w or {}).get("einheiten"), "entscheidung": "KAUFEN" if lang else "VERKAUFEN", "stop": round(px - dr * st_t * tick, 4), "ziel": round(px + dr * zi_t * tick, 4),
           "zusammenfassung": f"{MARKE} {'Long' if lang else 'Short'}: 3-Min-Kerze durchbricht den Daily-VWAP mit dem ganzen Körper, Stop {st_t} Ticks, Break-Even ab {BE_AB * st_t / STOP_TICKS:g} Ticks, Ziel {zi_t} Ticks"}
    ok, msg = paper.agent_trade(res, sym, feeds, quelle=QUELLE, tf="3m")
    _log(("Trade eröffnet: " if ok else "keine Order: ") + str(msg)[:160])
    return "eröffnet" if ok else "keine Order"


def verwalten(S) -> int:
    """Ab BE_AB Ticks im Plus den Stop auf den Einstieg ziehen (nur einmal, nur in Gewinnrichtung)."""
    n = 0
    for p in [p for p in paper.K.get("positionen", []) if p.get("quelle") == QUELLE]:
        try:
            feeds = S.feeds_for([p["sym"]])
            f = feeds.get(p["sym"])
            if not f:
                continue
            pr = paper.preise(p["sym"], f)
            lang = p["seite"] == "buy"
            px = pr["bid"] if lang else pr["ask"]
            tick = paper.meta(p["sym"])["tick"]
            dr = 1 if lang else -1
            w = paper.regel_werte(p["sym"])
            if ((px - p["einstieg"]) * dr) / tick < (BE_AB * w["sl"] / STOP_TICKS if w else BE_AB):
                continue
            neu, alt = round(p["einstieg"], 4), p.get("sl")
            if alt is not None and ((neu <= alt) if lang else (neu >= alt)):
                continue
            ok, _ = paper.aendern(p["id"], neu, p.get("tp"), feeds)
            if ok:
                _log(f"Stop auf Break-Even gezogen ({neu}).")
                n += 1
        except Exception:  # noqa: BLE001
            import traceback
            traceback.print_exc()
    return n
