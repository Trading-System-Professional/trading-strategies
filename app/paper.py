"""Demo-Konto (Spielgeld) fuer das Agenten-Buero.

Ein Papier-Konto in diesem Programm: Kontostand, Positionen, Limit-/Stop-Orders, Stop-Loss, Take-Profit, Verlauf.
Die Kurse kommen aus deinem TradingView-Chart (sonst Yahoo). Du kannst von Hand handeln, und die Agenten koennen das
Konto bedienen (nur wenn du es einschaltest). Einstellungen wie im TradingView-Strategie-Fenster: Anfangskapital,
Waehrung, Standard-Ordergroesse, Pyramiding, Provision, Long-/Short-Hebel, Slippage, Limit-Ausfuehrung, Verzoegerung.
Es gibt KEINE Verbindung zu einem Broker. Es wird nichts mit echtem Geld gekauft oder verkauft.
Vereinfachungen: keine Uebernachtkosten, keine Waehrungsumrechnung (die Waehrung ist nur eine Beschriftung),
Pruefung von Stop-Loss/Take-Profit alle 2 Sekunden. Keine Anlageberatung.
"""
from __future__ import annotations

import json
import math
import sys
import os
import threading
import time
from pathlib import Path

LOCK = threading.RLock()

# tick = kleinste Preisstufe, mult = Wert pro Preispunkt und Einheit, spread = Standard-Spread (Preis), einheit = Name der Einheit
META = {
    "GC=F": {"name": "XAUUSD", "tick": 0.01, "mult": 1, "spread": 0.30, "einheit": "Unzen"},
    "SI=F": {"name": "XAGUSD", "tick": 0.001, "mult": 1, "spread": 0.03, "einheit": "Unzen"},
    "BTC-USD": {"name": "BTCUSD", "tick": 0.01, "mult": 1, "spread": 25.0, "einheit": "Coins"},
    "ETH-USD": {"name": "ETHUSD", "tick": 0.01, "mult": 1, "spread": 1.5, "einheit": "Coins"},
    "SOL-USD": {"name": "SOLUSD", "tick": 0.01, "mult": 1, "spread": 0.1, "einheit": "Coins"},
    "ES=F": {"name": "ES", "tick": 0.25, "mult": 50, "spread": 0.5, "einheit": "Kontrakte"},
    "NQ=F": {"name": "NQ", "tick": 0.25, "mult": 20, "spread": 1.0, "einheit": "Kontrakte"},
    "YM=F": {"name": "YM", "tick": 1.0, "mult": 5, "spread": 2.0, "einheit": "Kontrakte"},
    "RTY=F": {"name": "RTY", "tick": 0.1, "mult": 50, "spread": 0.2, "einheit": "Kontrakte"},
    "CL=F": {"name": "CL", "tick": 0.01, "mult": 1000, "spread": 0.03, "einheit": "Kontrakte"},
    "NG=F": {"name": "NG", "tick": 0.001, "mult": 10000, "spread": 0.004, "einheit": "Kontrakte"},
    # Micro-Futures (COMEX): MGC = 10 Unzen Gold (1 Tick 0,10 = 1 $), SIL = 1.000 Unzen Silber (1 Tick 0,005 = 5 $)
    "MGC=F": {"name": "MGC1", "tick": 0.10, "mult": 10, "spread": 0.20, "einheit": "Kontrakte"},
    "SIL=F": {"name": "SIL1", "tick": 0.005, "mult": 1000, "spread": 0.01, "einheit": "Kontrakte"},
}
STANDARD_META = {"tick": 0.01, "mult": 1, "spread": 0.05, "einheit": "Aktien"}
SCHRITT = 0.01  # kleinste Mengen-Stufe
WAEHRUNGEN = ["USD", "EUR", "GBP", "CHF", "JPY"]

PFAD: Path | None = None
K: dict = {}


# Margin je Markt: "hebel" (Margin = Wert / Hebel) oder "fest" (fester Betrag in Kontowaehrung je Einheit/Kontrakt, so rechnen Futures-Broker).
# Vorbelegt mit grosszuegigen Profi-Werten, du stellst sie nach den Angaben deines Brokers ein. Maerkte ohne Eintrag: Hebel aus leverage_long/short.
MARGIN_STANDARD = {
    "GC=F": {"typ": "hebel", "wert": 500.0}, "SI=F": {"typ": "hebel", "wert": 100.0},      # VT Markets: Gold bis 1:500 (global), Silber 1:100
    "BTC-USD": {"typ": "hebel", "wert": 25.0}, "ETH-USD": {"typ": "hebel", "wert": 25.0}, "SOL-USD": {"typ": "hebel", "wert": 10.0},
    "ES=F": {"typ": "fest", "wert": 500.0}, "NQ=F": {"typ": "fest", "wert": 500.0},
    "YM=F": {"typ": "fest", "wert": 400.0}, "RTY=F": {"typ": "fest", "wert": 400.0},
    "CL=F": {"typ": "fest", "wert": 1000.0}, "NG=F": {"typ": "fest", "wert": 1000.0},
    "MGC=F": {"typ": "fest", "wert": 150.0}, "SIL=F": {"typ": "fest", "wert": 250.0},        # Micro-Futures: fester Betrag je Kontrakt (anpassbar)
}


def _std_presets() -> list:
    return [{"name": "Standard", "sl": 300, "tp": 600}, {"name": "Option 2", "sl": 500, "tp": 1500},
            {"name": "Option 3", "sl": 900, "tp": 2000}]


def _preset_ok(lst) -> list:
    """Bringt die gespeicherten Voreinstellungen in Form: Name, SL, TP; mindestens 3, hoechstens 6."""
    neu = []
    for x in (lst or [])[:6]:
        try:
            sl, tp = int(float(x.get("sl"))), int(float(x.get("tp")))
        except (TypeError, ValueError, AttributeError):
            continue
        if 1 <= sl <= 10_000_000 and 1 <= tp <= 10_000_000:
            neu.append({"name": (str(x.get("name") or "").strip()[:16] or ("Standard" if not neu else f"Option {len(neu) + 1}")), "sl": sl, "tp": tp})
    for d in _std_presets()[len(neu):3]:
        neu.append(d)
    return neu


def _standard_settings() -> dict:
    return {
        "ordergroesse": 1.0, "ordergroesse_typ": "menge", "menge_sym": {"GC=F": 50.0},   # eigene Standard-Menge je Markt (Gold: 50)
              # menge | eigenkapital (%) | betrag (Waehrung)
        "pyramiding": 100,                                      # max. Positionen pro Markt und Richtung (praktisch unbegrenzt)
        "provision": 0.0, "provision_typ": "kontrakt",          # kontrakt | prozent | order, je Seite (Eroeffnen und Schliessen)
        "leverage_long": 50.0, "leverage_short": 50.0,
        "margin_sym": {k: dict(v) for k, v in MARGIN_STANDARD.items()},   # Margin je Markt (siehe MARGIN_STANDARD)
        "slippage": 0.0,                                        # in Ticks, gegen dich bei Markt-, Stop- und Stop-Loss-Ausfuehrung
        "limit_ausfuehrung": "angefordert",                     # angefordert | best
        "verzoegerung": 0,                                      # Sekunden bis Markt-Orders ausgefuehrt werden
        "spread": {},
        "presets": _std_presets(),   # gespeicherte Stop-Loss/Take-Profit-Paare (Ticks), mindestens 3
        "be_auto": {},               # Break-even-Automatik je Markt: {sym: {an, modus (r|ticks|usd), wert, puffer (Ticks)}}
        "tag_an": True,              # Schloss: Tagesverlust-Grenze ein/aus
        "tag_ziel": 1500.0,          # Tagesziel Gewinn (geschlossene Trades); bei Erreichen blinkt die Box "Heute" den ganzen Tag (0 = aus)
        "tag_limit": 0.0,            # maximaler Tagesverlust in Kontowaehrung (0 = aus); bei Erreichen: neue Orders bis zum naechsten Tag gesperrt
        "presets_sym": {},           # eigene Voreinstellungen je Markt (in Ticks des Marktes), aus "Auf alle Märkte übertragen"
        # Agenten
        "auto_agent": False, "size_mode": "fest", "agent_einheiten": 1.0, "risk_pct": 1.0, "max_open": 1, "max_day_loss_pct": 5.0,
    }


def meta(sym: str) -> dict:
    m = dict(STANDARD_META)
    m.update(META.get(sym, {"name": sym}))
    m.setdefault("name", sym)
    sp = (K.get("settings", {}).get("spread") or {}).get(sym)
    if sp:
        m["spread"] = float(sp)
    return m


def _neu(kapital: float = 10000.0, waehrung: str = "USD") -> dict:
    return {"balance": float(kapital), "start": float(kapital), "waehrung": waehrung, "naechste_id": 1,
            "positionen": [], "orders": [], "verlauf": [], "log": [], "kurve": [], "settings": _standard_settings()}


def start(pfad: Path):
    global PFAD, K
    PFAD = pfad
    try:   # Sicherungskopie der letzten Fassung beim Start (eine Kopie, wird ueberschrieben)
        if pfad.exists() and pfad.stat().st_size > 200:
            import shutil
            shutil.copy2(pfad, pfad.with_name(pfad.stem + ".sicherung" + pfad.suffix))
    except Exception:  # noqa: BLE001
        pass
    with LOCK:
        roh, fehler = None, None
        for _v in range(8):   # beim Neustart kann die alte Instanz die Datei noch halten oder schreiben: mehrfach versuchen, nie einfach ein leeres Konto anlegen
            try:
                roh = json.loads(pfad.read_text(encoding="utf-8"))
                break
            except FileNotFoundError:
                roh = None
                break
            except Exception as e:  # noqa: BLE001
                fehler = e
                time.sleep(0.5)
        if fehler is not None and roh is None and pfad.exists():
            # Datei da, aber nicht lesbar: NICHT ueberschreiben. Kopie sichern und das Programm mit Fehler stoppen lassen statt Trades zu verlieren.
            try:
                import shutil
                shutil.copy2(pfad, pfad.with_name(pfad.stem + ".defekt-" + time.strftime("%Y%m%d-%H%M%S") + pfad.suffix))
            except Exception:  # noqa: BLE001
                pass
            raise RuntimeError(f"Konto-Datei {pfad.name} nicht lesbar ({fehler}); nichts ueberschrieben")
        try:
            if roh is None:
                raise FileNotFoundError(str(pfad))
            K = roh
            base = _neu()
            s = _standard_settings()
            s.update(K.get("settings", {}))
            s["presets"] = _preset_ok(s.get("presets"))
            if int(s.get("pyramiding", 1)) < 100:  # frueher: 1. Jetzt: mehrere Positionen gleichzeitig erlaubt
                s["pyramiding"] = 100
            for k, v in base.items():
                K.setdefault(k, v)
            K["settings"] = s
            if _zeiten_nachtragen():
                _speichern()
        except FileNotFoundError:
            K = _neu()
            _speichern()
        except Exception:  # noqa: BLE001
            import traceback
            traceback.print_exc()   # Fehler beim Aufbereiten: das geladene Konto BEHALTEN (frueher: leeres Konto, Trades weg)
            if isinstance(roh, dict):
                K = roh


def _zeiten_nachtragen() -> int:
    """Eroeffnungszeit fuer aeltere Trades aus dem Protokoll zurueckholen (soweit die Eroeffnungszeile noch im Protokoll steht)."""
    import re
    offen = []
    for l in K.get("log", []):
        m = re.match(r"^(.+?): (Kauf|Verkauf) ([\d.]+) (\S+) zu ([\d.]+)", str(l.get("text", "")))
        if not m:
            continue
        try:
            t = time.mktime(time.strptime(str(l.get("d")) + " " + str(l.get("t")), "%Y-%m-%d %H:%M:%S"))
        except (ValueError, TypeError):
            continue
        offen.append({"t": t, "seite": "buy" if m.group(2) == "Kauf" else "sell", "u": float(m.group(3)), "name": m.group(4), "px": float(m.group(5))})
    n = 0
    for v in K.get("verlauf", []):
        if v.get("zeit_auf"):
            continue
        kand = [o for o in offen if o["seite"] == v["seite"] and o["name"] == v["name"] and abs(o["px"] - float(v["einstieg"])) < 0.006
                and o["t"] <= float(v["zeit"]) and o["u"] >= float(v["einheiten"]) - 1e-6]
        if kand:
            v["zeit_auf"] = max(kand, key=lambda o: o["t"])["t"]
            n += 1
    return n


_LETZT = {"punkt": 0.0, "save": 0.0}


def _kurve_verdichten(k: list, jetzt: float) -> list:
    """Letzte 6 Stunden alle 10 s, bis 3 Tage alle Minute, bis 35 Tage alle 10 Minuten; Aelteres faellt weg."""
    out, last = [], None
    for t, e in k:
        alter = jetzt - t
        if alter > 35 * 86400:
            continue
        schritt = 10 if alter < 6 * 3600 else 60 if alter < 3 * 86400 else 600
        b = (schritt, int(t // schritt))
        if b != last:
            out.append([t, e])
            last = b
    if k and (not out or out[-1][0] != k[-1][0]):
        out.append(k[-1])
    return out


def kurve_bereich(bereich: str, maxp: int = 420) -> dict:
    """Kurve des Eigenkapitals fuer 'heute', 'woche', 'monat' oder 'alles' (auf hoechstens maxp Punkte verdichtet)."""
    with LOCK:
        k = [list(p) for p in K.get("kurve", [])]
        waeh, start = K.get("waehrung", "USD"), K.get("start")
    jetzt = time.time()
    lt = time.localtime(jetzt)
    mitternacht = time.mktime((lt.tm_year, lt.tm_mon, lt.tm_mday, 0, 0, 0, 0, 0, -1))
    von = {"heute": mitternacht, "woche": jetzt - 7 * 86400, "monat": jetzt - 30 * 86400}.get(bereich, 0)
    pts = [p for p in k if p[0] >= von]
    vor = [p for p in k if p[0] < von]
    out = {"ok": True, "bereich": bereich, "waehrung": waeh, "start": start, "bis": jetzt, "von": von}
    if not pts:
        out.update(punkte=[], bezug=vor[-1][1] if vor else start, hoch=None, tief=None)
        return out
    bezug = vor[-1][1] if vor else pts[0][1]
    hoch, tief = max(p[1] for p in pts), min(p[1] for p in pts)
    if len(pts) > maxp:
        t0, t1 = pts[0][0], pts[-1][0]
        breite = (t1 - t0) / maxp or 1
        neu, last_b = [], None
        for p in pts:
            b = int((p[0] - t0) // breite)
            if b == last_b:
                neu[-1] = p
            else:
                neu.append(p)
                last_b = b
        pts = neu
    out.update(punkte=pts, bezug=bezug, hoch=hoch, tief=tief)
    return out


def kurve_punkt(feeds: dict):
    """Haelt alle ~10 Sekunden das Eigenkapital fuer die Kurve fest (Speichern hoechstens jede Minute)."""
    with LOCK:
        jetzt = time.time()
        if jetzt - _LETZT["punkt"] < 10:
            return
        _LETZT["punkt"] = jetzt
        if any(not _quelle_passt(p, feeds.get(p["sym"])) for p in K["positionen"]):
            return  # Kurs aus anderer Quelle als beim Eroeffnen: keinen falschen Kurvenpunkt speichern
        eq = konto_werte(feeds)["equity"]
        k = K.setdefault("kurve", [])
        k.append([int(jetzt), round(eq, 2)])
        if len(k) > 2500 and jetzt - _LETZT.get("verd", 0) > 600:  # alte Punkte verdichten: Woche und Monat bleiben sichtbar
            _LETZT["verd"] = jetzt
            k[:] = _kurve_verdichten(k, jetzt)
        if jetzt - _LETZT["save"] > 60:
            _LETZT["save"] = jetzt
            _speichern()


def _speichern():
    if not PFAD:
        return
    tmp = PFAD.with_suffix(".tmp")
    sauber = dict(K)
    sauber["positionen"] = [{k: v for k, v in x.items() if not k.startswith("_")} for x in K["positionen"]]
    tmp.write_text(json.dumps(sauber, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, PFAD)


def _log(text: str):
    K["log"] = (K["log"] + [{"t": time.strftime("%H:%M:%S"), "d": time.strftime("%Y-%m-%d"), "text": text}])[-80:]


def _r(x, d=4):
    return round(float(x), d)


def _zahl(x):
    if x is None or x == "":
        return None
    try:
        v = float(str(x).replace(",", "."))
    except (TypeError, ValueError):
        return None
    return v if math.isfinite(v) and v > 0 else None


# --------------------------------------------------------------------------- Preise, Kosten, Margin
def preise(sym: str, feed: dict) -> dict:
    m = meta(sym)
    mid = float(feed["mid"])
    sp = float(m["spread"])
    return {"mid": mid, "bid": mid - sp / 2, "ask": mid + sp / 2, "spread": sp}


def _slip(sym: str) -> float:
    return float(K["settings"]["slippage"]) * meta(sym)["tick"]


def _komm(sym: str, units: float, px: float) -> float:
    s = K["settings"]
    v = float(s["provision"])
    if v <= 0:
        return 0.0
    if s["provision_typ"] == "prozent":
        return units * px * meta(sym)["mult"] * v / 100
    if s["provision_typ"] == "order":
        return v
    return units * v


def _lev(seite: str) -> float:
    return max(1.0, float(K["settings"]["leverage_long" if seite == "buy" else "leverage_short"]))


def margin_regel(sym: str, seite: str) -> dict:
    """Wie die Margin fuer diesen Markt berechnet wird: {'typ': 'hebel'|'fest', 'wert': Zahl}."""
    r = (K["settings"].get("margin_sym") or {}).get(sym) or MARGIN_STANDARD.get(sym)   # neue Maerkte (Micro-Futures) nehmen die Vorbelegung, solange nichts gespeichert ist
    try:
        if r and r.get("typ") in ("hebel", "fest") and float(r.get("wert")) > 0:
            return {"typ": r["typ"], "wert": float(r["wert"])}
    except (TypeError, ValueError):
        pass
    return {"typ": "hebel", "wert": _lev(seite)}


def margin_text(sym: str, seite: str) -> str:
    r = margin_regel(sym, seite)
    return f"Hebel 1:{r['wert']:g}" if r["typ"] == "hebel" else f"feste Margin {r['wert']:,.2f} {K['waehrung']} je Einheit/Kontrakt"


def _margin(sym: str, units: float, px: float, seite: str) -> float:
    r = margin_regel(sym, seite)
    if r["typ"] == "fest":
        return units * r["wert"]
    return units * px * meta(sym)["mult"] / max(1.0, r["wert"])


def max_einheiten(sym: str, px: float, seite: str, frei: float) -> float:
    """Wie viele Einheiten mit der freien Margin hoechstens moeglich sind (inklusive Provision je Einheit)."""
    je = _margin(sym, 1.0, px, seite) + _komm(sym, 1.0, px)
    return math.floor(max(0.0, frei) / je / SCHRITT) * SCHRITT if je > 0 else 0.0


def _pnl(p: dict, exit_px: float) -> float:
    d = 1 if p["seite"] == "buy" else -1
    return d * (exit_px - p["einstieg"]) * p["einheiten"] * meta(p["sym"])["mult"]


def _exit_px(p: dict, pr: dict) -> float:
    return pr["bid"] if p["seite"] == "buy" else pr["ask"]


_LETZTER: dict = {}   # Positions-Nr. -> letzter Ausstiegskurs aus der richtigen Quelle
KEIN_KURS = "Gerade kein TradingView-Kurs für diesen Markt (nur ein ungenauer Ersatzkurs). Zeige den Markt in TradingView und versuche es gleich noch einmal."


def kurse_echt(feeds: dict) -> bool:
    """True, wenn fuer ALLE offenen Positionen ein Kurs aus derselben Quelle wie beim Eroeffnen vorliegt."""
    return all(_quelle_passt(p, feeds.get(p["sym"])) for p in K["positionen"])


def konto_werte(feeds: dict) -> dict:
    offen = 0.0
    marg = 0.0
    for p in K["positionen"]:
        f = feeds.get(p["sym"])
        if _quelle_passt(p, f):
            px = _LETZTER[p["id"]] = _exit_px(p, preise(p["sym"], f))
        else:   # Ersatzkurs oder keiner: nie damit rechnen, sondern den letzten echten Stand zeigen
            px = _LETZTER.get(p["id"], p["einstieg"])
        brutto = _pnl(p, px)
        schluss = _komm(p["sym"], p["einheiten"], px)
        p["_aktuell"] = px
        p["_pnl"] = brutto - schluss - p.get("kosten_auf", 0.0)
        offen += brutto - schluss
        marg += _margin(p["sym"], p["einheiten"], p["einstieg"], p["seite"])
    eq = K["balance"] + offen
    return {"balance": K["balance"], "equity": eq, "offen": offen, "margin": marg, "frei": eq - marg,
            "level": (eq / marg * 100) if marg > 0 else None, "start": K["start"], "waehrung": K["waehrung"]}


TEAM_TAGESLIMIT = 500.0   # Tagesverlust-Grenze nur fuer Trades des 12er-Teams (in Kontowaehrung), deine manuellen Trades zaehlen nicht mit


def _heute_pnl() -> float:
    d = time.strftime("%Y-%m-%d")
    return sum(t["pnl"] for t in K["verlauf"] if t.get("datum") == d)


def std_einheiten(sym: str, px: float, eigenkapital: float) -> float:
    s = K["settings"]
    v = float(s["ordergroesse"])
    mult = meta(sym)["mult"]
    if s["ordergroesse_typ"] == "eigenkapital":
        u = eigenkapital * v / 100 / (px * mult)
    elif s["ordergroesse_typ"] == "betrag":
        u = v / (px * mult)
    else:
        u = v
    return max(SCHRITT, math.floor(u / SCHRITT + 1e-9) * SCHRITT)


def tag_sperre(feeds: dict) -> dict:
    """Tagesverlust-Grenze: Verlust heute = geschlossene Trades + offene Positionen. Ist die Grenze erreicht, bleibt das Konto
    fuer neue Orders bis zum naechsten Kalendertag gesperrt (auch wenn der Kurs danach wieder zurueckkommt)."""
    with LOCK:
        limit = float(K["settings"].get("tag_limit") or 0)
        an = K["settings"].get("tag_an", True) is not False
        d = time.strftime("%Y-%m-%d")
        erg = _heute_pnl() + konto_werte(feeds)["offen"]
        echt = kurse_echt(feeds)   # mit Ersatzkursen wird nie neu gesperrt
        if echt and an and limit > 0 and K.get("tag_frei") != d and K.get("tag_sperre") != d and erg <= -limit:
            K["tag_sperre"] = d
            _log(f"Tagesverlust-Grenze erreicht ({erg:.2f} {K['waehrung']}, Grenze {limit:g}): Neue Orders sind bis morgen gesperrt.")
            _speichern()
        # Merker fuer den ganzen Tag (blinkende Box "Heute"): Verlustgrenze bzw. Gewinnziel wurden erreicht
        ziel = float(K["settings"].get("tag_ziel", 1500) or 0)
        if an and limit > 0 and K.get("tag_verlust_am") != d and ((echt and erg <= -limit) or K.get("tag_sperre") == d or K.get("tag_frei") == d):
            K["tag_verlust_am"] = d
            _speichern()
        if ziel > 0 and K.get("tag_ziel_am") != d and _heute_pnl() >= ziel:
            K["tag_ziel_am"] = d
            _log(f"Tagesziel erreicht ({_heute_pnl():.2f} {K['waehrung']}, Ziel {ziel:g}).")
            _speichern()
        return {"ziel": ziel, "ziel_erreicht": ziel > 0 and K.get("tag_ziel_am") == d,
                "verlust_erreicht": an and limit > 0 and K.get("tag_verlust_am") == d,
                "limit": limit, "ergebnis": round(erg, 2), "gesperrt": an and limit > 0 and K.get("tag_sperre") == d, "an": an, "frei": K.get("tag_frei") == d, "waehrung": K["waehrung"]}


def zusammenfassung(feeds: dict, sym: str | None = None) -> dict:
    with LOCK:
        w = konto_werte(feeds)
        pos = [{k: v for k, v in p.items() if not k.startswith("_")} | {"aktuell": _r(p["_aktuell"]), "pnl": _r(p["_pnl"], 2),
                                                                      "mult": meta(p["sym"])["mult"], "tick": meta(p["sym"])["tick"]}
               for p in K["positionen"]]
        gew = [t for t in K["verlauf"] if t["pnl"] > 0]
        out = {"konto": w, "positionen": pos, "orders": list(K["orders"]), "verlauf": [dict(t, tick=meta(t["sym"])["tick"]) for t in K["verlauf"][::-1]],
               "tage": _tagessummen(), "log": K["log"][-30:][::-1], "kurve": K.get("kurve", [])[-400:], "settings": K["settings"], "waehrungen": WAEHRUNGEN,
               "statistik": {"trades": len(K["verlauf"]),
                             "gewinnrate": round(len(gew) / n_gv * 100) if (n_gv := sum(1 for t in K["verlauf"] if t["pnl"] != 0)) else None,   # Break-Even zaehlt nicht
                             "gesamt": round(sum(t["pnl"] for t in K["verlauf"]), 2), "heute": round(_heute_pnl(), 2)}}
        out["tag"] = tag_sperre(feeds)
        out["ohne_kurs"] = sorted({meta(x["sym"])["name"] for x in list(K["positionen"]) + list(K["orders"]) if x["sym"] not in feeds})   # Maerkte mit offener Position/Order, aber ohne aktuellen Kurs
        out["margin_maerkte"] = [{"sym": k, "name": v["name"], "einheit": v.get("einheit", ""), **margin_regel(k, "buy"),
                                  "std": MARGIN_STANDARD.get(k)} for k, v in META.items()]
        if sym and sym in feeds:
            pr = preise(sym, feeds[sym])
            m = meta(sym)
            frei = max(0.0, w["frei"])
            out["markt"] = {"sym": sym, **m, **{k: _r(v) for k, v in pr.items()}, "quelle": feeds[sym].get("quelle"),
                            "live": feeds[sym].get("live"), "lev_long": _lev("buy"), "lev_short": _lev("sell"),
                            "max_kauf": max_einheiten(sym, pr["ask"], "buy", frei),
                            "max_verkauf": max_einheiten(sym, pr["bid"], "sell", frei),
                            "mreg_long": margin_regel(sym, "buy"), "mreg_short": margin_regel(sym, "sell"),
                            "margin_text": margin_text(sym, "buy"),
                            "std_einheiten": std_einheiten(sym, pr["mid"], w["equity"])}
        return out


# --------------------------------------------------------------------------- Orders und Positionen
def _pruefe_sl_tp(seite: str, px: float, sl, tp):
    if sl is not None and ((seite == "buy" and sl >= px) or (seite == "sell" and sl <= px)):
        return "Stop-Loss liegt auf der falschen Seite des Preises."
    if tp is not None and ((seite == "buy" and tp <= px) or (seite == "sell" and tp >= px)):
        return "Take-Profit liegt auf der falschen Seite des Preises."
    return ""


def _pyramiding_ok(sym: str, seite: str) -> bool:
    return sum(1 for p in K["positionen"] if p["sym"] == sym and p["seite"] == seite) < int(K["settings"]["pyramiding"])


SPOT = ("GC=F", "SI=F")   # XAUUSD und XAGUSD: Yahoo hat dafuer nur den Future (= Gold Mikro / Silber Mikro), das ist ein anderer Kurs


def _spot_ohne_kurs(sym, f) -> bool:
    return sym in SPOT and not (f or {}).get("live")


def _quelle_passt(x: dict, f) -> bool:
    """Stammt der Kurs aus derselben Quelle wie beim Eroeffnen (TradingView-Spot oder Yahoo-Future)? Sonst nicht pruefen:
    Der Yahoo-Future liegt rund 10 USD ueber dem Spot und wuerde Stop-Loss/Take-Profit faelschlich ausloesen."""
    if not f or bool(f.get("live")) != bool(x.get("live", True)) or _spot_ohne_kurs(x.get("sym"), f):
        return False
    ref = x.get("einstieg") or x.get("preis")  # letzte Sicherung: ein Kurs, der >25 % vom Einstieg entfernt ist, kann nicht stimmen
    try:
        mid = float(f.get("mid"))
    except (TypeError, ValueError):
        return True
    return not (ref and mid and abs(mid / ref - 1) > 0.25)


MAX_STUFEN = 5
NACH_MODI = ("keine", "be", "trail")


def _stufen_pruefen(seite: str, px: float, stufen, nach, tick: float, bisher_pz: float = 0.0):
    """Prueft Take-Profit-Stufen (bis 5): je Stufe Preis und Prozent der Ausgangsmenge. Gibt (Liste, nach, Fehler) zurueck.
    Die Stufen werden nach Abstand zum Kurs sortiert (TP1 = naechste). bisher_pz: schon ausgefuehrte Prozent (bei offener Position)."""
    out = []
    for x in (stufen or [])[:MAX_STUFEN + 1]:
        pr, pz = _zahl((x or {}).get("preis")), _zahl((x or {}).get("pz"))
        if not pr or not pz:
            continue
        if pz <= 0 or pz > 100:
            return [], None, "Prozent einer Stufe: 1 bis 100."
        out.append({"preis": _r(round(pr / tick) * tick) if tick else _r(pr), "pz": float(pz), "ok": bool((x or {}).get("ok"))})
    if len(out) > MAX_STUFEN:
        return [], None, f"Höchstens {MAX_STUFEN} Take-Profit-Stufen."
    for x in out:
        if not x["ok"] and ((seite == "buy" and x["preis"] <= px) or (seite == "sell" and x["preis"] >= px)):
            return [], None, "Eine Take-Profit-Stufe liegt auf der falschen Seite des Preises."
    if bisher_pz + sum(x["pz"] for x in out) > 100.0001:
        return [], None, "Die Prozent aller Stufen ergeben mehr als 100 %."
    out.sort(key=lambda x: (not x["ok"], (x["preis"] if seite == "buy" else -x["preis"])))
    n = nach if isinstance(nach, dict) else {}
    modus = n.get("modus") if n.get("modus") in NACH_MODI else "keine"
    ticks = _zahl(n.get("ticks")) or 0
    if modus == "trail" and ticks <= 0:
        return [], None, "Für den Trailing-Stop nach TP1 bitte Ticks angeben."
    return out, {"modus": modus, "ticks": ticks}, ""


def _eroeffne(sym, seite, units, px, sl, tp, quelle, notiz="", live=True, ordertyp="markt", tf="", stufen=None, nach=None):
    if not sl or sl <= 0:
        raise ValueError("Stop-Loss fehlt: Trade wird nicht eröffnet.")
    kosten = _komm(sym, units, px)
    K["balance"] = max(0.0, K["balance"] - kosten)   # das Konto geht nie ins Minus
    p = {"id": K["naechste_id"], "sym": sym, "name": meta(sym)["name"], "seite": seite, "einheiten": units,
         "einstieg": _r(px), "sl": sl, "sl0": sl, "tp": tp, "live": bool(live), "zeit": time.time(), "quelle": quelle, "notiz": notiz, "kosten_auf": round(kosten, 4), "ordertyp": ordertyp, "tf": tf}
    if stufen:   # Take-Profit-Stufen: ersetzen das einzelne Ziel; je Stufe wird ein Teil der Ausgangsmenge geschlossen
        p["stufen"], p["einheiten0"], p["nach"], p["tp"] = [dict(x) for x in stufen], units, nach or {"modus": "keine", "ticks": 0}, None
    K["naechste_id"] += 1
    K["positionen"].append(p)
    _log(f"{quelle}: {'Kauf' if seite == 'buy' else 'Verkauf'} {units:g} {p['name']} zu {px:.4f}"
         + (f", Stop {sl}" if sl else "") + (f", Ziel {tp}" if tp else "") + (f", Provision {kosten:.2f}" if kosten else ""))
    return p


def _marke(f):
    """Merkt den Stand der laufenden Kerze, ab dem eine wartende Order gilt (beim Anlegen und Verschieben)."""
    bars = (f or {}).get("bars") or []
    if not bars:
        return None
    return {"t": bars[-1][0], "h": bars[-1][2], "l": bars[-1][3], "s": bars[-1][0] - bars[-2][0] if len(bars) > 1 else 0}


def _spanne(o: dict, f: dict):
    """Hoechster und tiefster Kurs seit Anlegen/Verschieben der Order, damit auch kurze Beruehrungen zwischen zwei Pruefungen zaehlen."""
    hi = lo = float(f["mid"])
    m = o.get("marke")
    bars = f.get("bars") or []
    if not m or not bars:
        return hi, lo
    abstand = bars[-1][0] - bars[-2][0] if len(bars) > 1 else 0
    for b in bars:
        if b[0] > m["t"]:
            hi, lo = max(hi, b[2]), min(lo, b[3])
        elif b[0] == m["t"] and abstand == m["s"]:   # laufende Kerze beim Anlegen: nur NEUE Hochs/Tiefs zaehlen
            if b[2] > m["h"]:
                hi = max(hi, b[2])
            if b[3] < m["l"]:
                lo = min(lo, b[3])
    return hi, lo


def order(sym: str, seite: str, units, typ: str, preis, sl, tp, feeds: dict, quelle: str = "Manuell", notiz: str = "", tf: str = "", stufen=None, nach=None):
    """Neue Order. Gibt (ok, Meldung) zurueck."""
    with LOCK:
        s = K["settings"]
        if seite not in ("buy", "sell") or typ not in ("market", "limit", "stop"):
            return False, "Ungültige Order."
        f = feeds.get(sym)
        if not f:
            return False, "Kein Kurs für diesen Markt. Ist TradingView offen oder Yahoo erreichbar?"
        if _spot_ohne_kurs(sym, f):
            name = META[sym]["name"]
            return False, f"Kein Spot-Kurs: TradingView zeigt nicht {name}. Stelle TradingView auf {name}, sonst würde der Future-Kurs (Mikro) genommen."
        if f.get("ersatz"):
            return False, KEIN_KURS
        units = _zahl(units)
        if not units:
            return False, "Bitte eine Menge größer als 0 eingeben."
        units = math.floor(units / SCHRITT + 1e-9) * SCHRITT
        if units < SCHRITT:
            return False, "Menge zu klein."
        sl, tp, preis = _zahl(sl), _zahl(tp), _zahl(preis)
        if not sl or sl <= 0:   # Sicherheitsregel: ohne gueltigen Stop-Loss wird nie ein Trade eroeffnet (gilt fuer manuell, Agenten und Orders)
            return False, "Stop-Loss ist Pflicht: Ohne Stop-Loss wird kein Trade eröffnet."
        ts = tag_sperre(feeds)
        if ts["gesperrt"]:
            return False, f"Tagesverlust-Grenze ({ts['limit']:g} {ts['waehrung']}) erreicht: Neue Orders sind bis morgen gesperrt."
        pr = preise(sym, f)
        w = konto_werte(feeds)
        if typ == "market":
            px = (pr["ask"] + _slip(sym)) if seite == "buy" else (pr["bid"] - _slip(sym))
        else:
            if not preis:
                return False, "Bitte einen Preis für die Order eingeben."
            px = preis
            if typ == "limit" and ((seite == "buy" and px >= pr["ask"]) or (seite == "sell" and px <= pr["bid"])):
                return False, "Limit-Preis liegt auf der falschen Seite (Kauf-Limit unter, Verkaufs-Limit über dem Kurs)."
            if typ == "stop" and ((seite == "buy" and px <= pr["ask"]) or (seite == "sell" and px >= pr["bid"])):
                return False, "Stop-Preis liegt auf der falschen Seite (Kauf-Stop über, Verkaufs-Stop unter dem Kurs)."
        if stufen:
            stufen, nach, fehler = _stufen_pruefen(seite, px, stufen, nach, meta(sym)["tick"])
            if fehler:
                return False, fehler
            tp = None
        fehler = _pruefe_sl_tp(seite, px, sl, tp)
        if fehler:
            return False, fehler
        if sl is not None:   # Stop innerhalb des Spreads: die Position wuerde schon beim Eroeffnen ausgestoppt (Stop prueft gegen den Gegenkurs)
            luecke = pr["spread"] + _slip(sym)
            if abs(px - sl) <= luecke:
                t = meta(sym)["tick"]
                z = lambda v: f"{round(v / t):,}".replace(",", ".")   # Ticks mit Punkt als Tausendertrenner
                return False, (f"Stop-Loss zu eng: Der Spread von {meta(sym)['name']} ist {pr['spread']:g} ({z(pr['spread'])} Ticks), "
                               f"mit Slippage {z(luecke)} Ticks. Dein Stop liegt nur {z(abs(px - sl))} Ticks entfernt und würde sofort auslösen. "
                               f"Wähle mindestens {z(2 * luecke)} Ticks.")
        if not _pyramiding_ok(sym, seite):
            return False, f"Pyramiding: höchstens {int(s['pyramiding'])} Position(en) je Markt und Richtung erlaubt."
        need = _margin(sym, units, px, seite) + _komm(sym, units, px)
        if need > w["frei"]:
            mx = max_einheiten(sym, px, seite, w["frei"])
            return False, (f"Nicht genug freie Margin: nötig {need:,.2f}, frei {w['frei']:,.2f} {K['waehrung']} ({margin_text(sym, seite)}). "
                           f"Höchstens möglich: {mx:g} {meta(sym).get('einheit', 'Einheiten')}.")
        if typ == "market" and int(s["verzoegerung"]) <= 0:
            p = _eroeffne(sym, seite, units, px, sl, tp, quelle, notiz, live=bool(f.get("live")), ordertyp="markt", tf=tf, stufen=stufen or None, nach=nach)
            _speichern()
            return True, f"Position eröffnet: {'Kauf' if seite == 'buy' else 'Verkauf'} {units:g} {p['name']} zu {px:.4f}."
        o = {"id": K["naechste_id"], "sym": sym, "name": meta(sym)["name"], "seite": seite,
             "typ": typ if typ != "market" else "markt_wartet", "einheiten": units, "preis": _r(px) if typ != "market" else None,
             "sl": sl, "tp": tp, "live": bool(f.get("live")), "zeit": time.time(), "fill_at": time.time() + int(s["verzoegerung"]), "quelle": quelle, "notiz": notiz, "marke": _marke(f), "tf": tf}
        if stufen:
            o["stufen"], o["nach"] = stufen, nach
        K["naechste_id"] += 1
        K["orders"].append(o)
        _log(f"{quelle}: {typ}-Order {seite} {units:g} {o['name']}" + (f" bei {px:.4f}" if typ != "market" else f", Ausführung in {int(s['verzoegerung'])} s"))
        _speichern()
        if typ == "market":
            return True, f"Order angenommen, Ausführung in {int(s['verzoegerung'])} Sekunden."
        return True, f"{typ.capitalize()}-Order platziert bei {px:.4f}."


def _tag_dazu(tage: dict, t: dict):
    """Zaehlt einen geschlossenen Trade in die Summen seines Tages (Grundlage fuer Kalender, Wochen-, Monats- und Jahresbericht)."""
    d = tage.setdefault(t.get("datum") or "?", {"n": 0, "g": 0, "r": 0, "s": 0.0, "pos": 0.0, "neg": 0.0, "tn": 0, "tg": 0, "tr": 0, "ts": 0.0, "tpos": 0.0, "tneg": 0.0, "best": None, "worst": None})
    v, q = float(t.get("pnl") or 0), str(t.get("quelle") or "")
    for vor in (("", "t") if q.startswith("Agent") or "Golden DAL" in q else ("",)):
        d[vor + "n"] += 1
        d[vor + "g"] += v > 0
        d[vor + "r"] += v < 0
        d[vor + "s"] = round(d[vor + "s"] + v, 2)
        d[vor + "pos"] = round(d[vor + "pos"] + max(v, 0), 2)
        d[vor + "neg"] = round(d[vor + "neg"] + min(v, 0), 2)
    for vor in ("", "t" if q.startswith("Agent") or "Golden DAL" in q else "e"):   # e = deine eigenen Trades
        d[vor + "best"] = v if d.get(vor + "best") is None else max(d[vor + "best"], v)
        d[vor + "worst"] = v if d.get(vor + "worst") is None else min(d[vor + "worst"], v)


def _verlauf_kuerzen():
    """Die Trade-Liste bleibt bei 500; aeltere Trades bleiben als Tagessummen im Archiv, damit der Jahresbericht vollstaendig ist."""
    for t in K["verlauf"][:-500]:
        _tag_dazu(K.setdefault("archiv", {}), t)
    K["verlauf"] = K["verlauf"][-500:]


def _tagessummen() -> dict:
    tage = {k: dict(v) for k, v in K.get("archiv", {}).items()}
    for t in K["verlauf"]:
        _tag_dazu(tage, t)
    return tage


def _schliesse(p: dict, px: float, grund: str):
    brutto = _pnl(p, px)
    schluss = _komm(p["sym"], p["einheiten"], px)
    K["balance"] = max(0.0, K["balance"] + brutto - schluss)   # das Konto geht nie ins Minus
    netto = brutto - schluss - p.get("kosten_auf", 0.0)
    K["positionen"] = [x for x in K["positionen"] if x["id"] != p["id"]]
    K["verlauf"].append({"id": p["id"], "sym": p["sym"], "name": p["name"], "seite": p["seite"], "einheiten": p["einheiten"],
                         "einstieg": p["einstieg"], "ausstieg": _r(px), "pnl": round(netto, 2),
                         "provision": round(p.get("kosten_auf", 0.0) + schluss, 2), "grund": grund, "quelle": p["quelle"],
                         "zeit": time.time(), "zeit_auf": p.get("zeit"), "ordertyp": p.get("ordertyp"), "tf": p.get("tf"), "datum": time.strftime("%Y-%m-%d"), "uhr": time.strftime("%H:%M:%S")})
    _verlauf_kuerzen()
    _log(f"{grund}: {p['name']} {p['einheiten']:g} geschlossen bei {px:.4f}, Ergebnis {netto:+,.2f} {K['waehrung']} (nach Provision)")


def _aus(p: dict, pr: dict) -> float:
    """Ausstiegspreis zum Markt inklusive Slippage."""
    sl_ = _slip(p["sym"])
    return pr["bid"] - sl_ if p["seite"] == "buy" else pr["ask"] + sl_


def stornieren(pid: int):
    """Nur fuer eine falsch gebuchte Spot-Position (zum Future-Kurs eroeffnet): ohne Gewinn und Verlust entfernen, Provision zurueck."""
    with LOCK:
        p = next((x for x in K["positionen"] if x["id"] == pid), None)
        if not p or p["sym"] not in SPOT or p.get("live", True):
            return False, "Nur eine zum falschen Kurs eröffnete Spot-Position kann storniert werden."
        K["positionen"].remove(p)
        K["balance"] += float(p.get("kosten_auf") or 0)
        _log(f"Storniert: {p['einheiten']:g} {p['name']} zu {p['einstieg']:.4f} (falscher Kurs vom Future), ohne Gewinn und Verlust")
        _speichern()
        return True, "Position storniert."


def schliessen(pid: int, feeds: dict, grund: str = "Manuell geschlossen"):
    with LOCK:
        p = next((x for x in K["positionen"] if x["id"] == pid), None)
        if not p:
            return False, "Position nicht gefunden."
        f = feeds.get(p["sym"])
        if not f:
            return False, "Kein Kurs für diesen Markt."
        if not _quelle_passt(p, f):
            return False, KEIN_KURS
        _schliesse(p, _aus(p, preise(p["sym"], f)), grund)
        _speichern()
        return True, "Position geschlossen."


def teil_schliessen(pid: int, feeds: dict, prozent=None, einheiten=None, grund: str = "Manueller Teilverkauf", preis=None):
    """Schliesst nur einen Teil einer offenen Position (in Prozent oder in Einheiten)."""
    with LOCK:
        p = next((x for x in K["positionen"] if x["id"] == pid), None)
        if not p:
            return False, "Position nicht gefunden."
        f = feeds.get(p["sym"])
        if not f:
            return False, "Kein Kurs für diesen Markt."
        if not _quelle_passt(p, f):
            return False, KEIN_KURS
        total = float(p["einheiten"])
        pz, eh = _zahl(prozent), _zahl(einheiten)
        if pz:
            if pz > 100:
                return False, "Mehr als 100 % geht nicht."
            u = total * pz / 100
        elif eh:
            u = eh
        else:
            return False, "Bitte Prozent oder Menge angeben."
        u = math.floor(u / SCHRITT + 1e-9) * SCHRITT
        if u < SCHRITT:
            return False, "Die Menge ist zu klein (mindestens 0,01)."
        if u >= total - 1e-9 or total - u < SCHRITT:
            return schliessen(pid, feeds, "Manuell geschlossen")
        px = preis if preis else _aus(p, preise(p["sym"], f))
        brutto = _pnl(dict(p, einheiten=u), px)
        schluss = _komm(p["sym"], u, px)
        anteil = u / total
        auf = p.get("kosten_auf", 0.0) * anteil
        K["balance"] = max(0.0, K["balance"] + brutto - schluss)   # das Konto geht nie ins Minus
        netto = brutto - schluss - auf
        p["einheiten"] = round(total - u, 4)
        if pz in (25, 50, 75) and grund == "Manueller Teilverkauf":
            p["teil"] = sorted(set(p.get("teil") or []) | {int(pz)})   # fuer das Blinken der Knoepfe auf PC und Handy
        p["kosten_auf"] = round(p.get("kosten_auf", 0.0) - auf, 4)
        K["verlauf"].append({"id": p["id"], "sym": p["sym"], "name": p["name"], "seite": p["seite"], "einheiten": round(u, 4),
                             "einstieg": p["einstieg"], "ausstieg": _r(px), "pnl": round(netto, 2),
                             "provision": round(auf + schluss, 2), "grund": grund, "quelle": p["quelle"],
                             "zeit": time.time(), "zeit_auf": p.get("zeit"), "ordertyp": p.get("ordertyp"), "tf": p.get("tf"), "datum": time.strftime("%Y-%m-%d"), "uhr": time.strftime("%H:%M:%S")})
        _verlauf_kuerzen()
        _log(f"{grund}: {p['name']} {u:g} von {total:g} bei {px:.4f}, Ergebnis {netto:+,.2f} {K['waehrung']}; Rest {p['einheiten']:g}")
        _speichern()
        return True, f"{u:g} von {total:g} geschlossen, Ergebnis {netto:+,.2f} {K['waehrung']}. Rest: {p['einheiten']:g}."


def _stufen_ausloesen(p: dict, f: dict, feeds: dict, pr: dict, sp2: float) -> bool:
    """Take-Profit-Stufen: erreicht der Kurs eine Stufe, wird genau ihr Prozentanteil der Ausgangsmenge geschlossen.
    Nach der ersten erreichten Stufe greift die gewaehlte Regel (Stop auf Break-Even oder Trailing-Stop). Aufruf unter LOCK."""
    long_ = p["seite"] == "buy"
    ex = pr["bid"] if long_ else pr["ask"]
    t0 = max(p["zeit"], p.get("zeit_stufe", 0))
    bars = [b for b in (f.get("bars") or []) if b[0] > t0]
    hit = False
    for n, st in enumerate(p["stufen"], 1):
        if st.get("ok"):
            continue
        preis = st["preis"]
        erreicht = (ex >= preis) if long_ else (ex <= preis)
        if not erreicht:
            erreicht = any((b[2] - sp2 >= preis) if long_ else (b[3] + sp2 <= preis) for b in bars)
        if not erreicht:
            break   # TP2 vor TP1 gibt es nicht: die Stufen werden der Reihe nach erreicht
        total = float(p["einheiten"])
        u = math.floor(float(p.get("einheiten0", total)) * st["pz"] / 100 / SCHRITT + 1e-9) * SCHRITT
        st["ok"] = True
        hit = True
        if u < SCHRITT:
            continue
        if u >= total - 1e-9 or total - u < SCHRITT:
            _schliesse(p, preis, f"Take-Profit {n}")
            return True
        teil_schliessen(p["id"], feeds, einheiten=u, grund=f"Take-Profit {n}", preis=preis)
    if hit and p in K["positionen"] and not p.get("nach_getan"):
        p["nach_getan"] = True
        nach = p.get("nach") or {}
        m = meta(p["sym"])
        if nach.get("modus") == "be":
            be = _r(round(p["einstieg"] / m["tick"]) * m["tick"])
            sl = p.get("sl")
            if sl is None or (long_ and be > sl) or (not long_ and be < sl):
                p["sl"] = be
                p["zeit_sltp"] = time.time()
                _log(f"Nach Stufe 1: Stop von {p['name']} auf Break-Even {be}")
        elif nach.get("modus") == "trail" and nach.get("ticks"):
            p["trail_t"] = nach["ticks"]
            _log(f"Nach Stufe 1: Trailing Stop {nach['ticks']:g} Ticks bei {p['name']}")
    return hit


def stufen_aendern(pid: int, stufen, nach, feeds: dict):
    """Aendert die noch offenen Take-Profit-Stufen einer Position (bis 5) und die Regel nach Stufe 1."""
    with LOCK:
        p = next((x for x in K["positionen"] if x["id"] == pid), None)
        if not p:
            return False, "Position nicht gefunden."
        f = feeds.get(p["sym"])
        if f and not _quelle_passt(p, f):
            return False, KEIN_KURS
        px = p["einstieg"]
        if f:
            pr = preise(p["sym"], f)
            px = pr["bid"] if p["seite"] == "buy" else pr["ask"]
        erledigt = [x for x in (p.get("stufen") or []) if x.get("ok")]
        neu, nach2, fehler = _stufen_pruefen(p["seite"], px, [dict(x, ok=False) for x in (stufen or [])], nach, meta(p["sym"])["tick"],
                                              bisher_pz=sum(x["pz"] for x in erledigt))
        if fehler:
            return False, fehler
        if neu:
            p["stufen"] = erledigt + neu
            p.setdefault("einheiten0", float(p["einheiten"]))
            p["tp"] = None
        else:
            p.pop("stufen", None)
        p["nach"] = nach2
        p["zeit_stufe"] = time.time()   # Kerzen VOR dieser Aenderung zaehlen fuer die Stufen nicht mehr
        _log(f"Take-Profit-Stufen geändert: {p['name']} {len(neu)} Stufe(n)")
        _speichern()
        return True, "Gespeichert."


def abbrechen(oid: int):
    with LOCK:
        n = len(K["orders"])
        K["orders"] = [o for o in K["orders"] if o["id"] != oid]
        ok = len(K["orders"]) < n
        if ok:
            _log(f"Order {oid} von Hand abgebrochen.")
        _speichern()
        return ok, ("Order abgebrochen." if ok else "Order nicht gefunden.")


def aendern(pid: int, sl, tp, feeds: dict):
    with LOCK:
        p = next((x for x in K["positionen"] if x["id"] == pid), None)
        if not p:
            return False, "Position nicht gefunden."
        sl, tp = _zahl(sl), _zahl(tp)
        px = p["einstieg"]
        f = feeds.get(p["sym"])
        if f and not _quelle_passt(p, f):
            return False, KEIN_KURS
        if f:
            pr = preise(p["sym"], f)
            px = pr["bid"] if p["seite"] == "buy" else pr["ask"]
        fehler = _pruefe_sl_tp(p["seite"], px, sl, tp)
        if fehler:
            return False, fehler
        if (sl, tp) != (p.get("sl"), p.get("tp")):
            p["zeit_sltp"] = time.time()  # Kerzen VOR dieser Aenderung zaehlen fuer Stop und Ziel nicht mehr
        p["sl"], p["tp"] = sl, tp
        _log(f"SL/TP geändert: {p['name']} Stop {sl}, Ziel {tp}")
        _speichern()
        return True, "Gespeichert."


def order_preis(oid: int, preis, feeds: dict):
    """Verschiebt den Preis einer wartenden Limit-/Stop-Order (im Chart per Maus)."""
    with LOCK:
        o = next((x for x in K["orders"] if x["id"] == oid), None)
        if not o or o.get("typ") not in ("limit", "stop"):
            return False, "Order nicht gefunden."
        preis = _zahl(preis)
        if not preis:
            return False, "Kein gültiger Preis."
        f = feeds.get(o["sym"])
        if f and not _quelle_passt(o, f):
            return False, KEIN_KURS
        if f:
            pr = preise(o["sym"], f)
            buy = o["seite"] == "buy"
            if (o["typ"] == "limit" and ((buy and preis >= pr["ask"]) or (not buy and preis <= pr["bid"]))) or \
               (o["typ"] == "stop" and ((buy and preis <= pr["ask"]) or (not buy and preis >= pr["bid"]))):
                return False, "Der Preis liegt auf der falschen Seite des Kurses."
            if _pruefe_sl_tp(o["seite"], preis, o.get("sl"), o.get("tp")):
                return False, "Stop-Loss/Take-Profit passen nicht zum neuen Preis."
        o["preis"] = _r(preis)
        o["marke"] = _marke(f)
        _log(f"Order {oid} verschoben auf {preis:.4f}")
        _speichern()
        return True, "Order verschoben."


def order_sltp(oid: int, sl, tp, feeds: dict):
    """Aendert Stop-Loss und Take-Profit einer wartenden Limit-/Stop-Order (im Chart per Maus). Stop-Loss bleibt Pflicht."""
    with LOCK:
        o = next((x for x in K["orders"] if x["id"] == oid), None)
        if not o or o.get("typ") not in ("limit", "stop"):
            return False, "Order nicht gefunden."
        sl, tp = _zahl(sl), _zahl(tp)
        if not sl or sl <= 0:
            return False, "Stop-Loss ist Pflicht: Ohne Stop-Loss gibt es keine Order."
        fehler = _pruefe_sl_tp(o["seite"], o["preis"], sl, tp)
        if fehler:
            return False, fehler
        o["sl"], o["tp"] = sl, tp
        _log(f"Order {oid}: SL/TP geändert (Stop {sl}, Ziel {tp})")
        _speichern()
        return True, "Gespeichert."


def breakeven(sym: str, feeds: dict, pid_nur: int = 0):
    """Setzt den Stop aller offenen Positionen (eines Marktes, oder aller bei leerem sym), die im Plus stehen, auf den Einstiegskurs."""
    with LOCK:
        ids = [(p["id"], p["einstieg"], p.get("tp")) for p in K["positionen"]
               if (p["id"] == pid_nur if pid_nur else (not sym or p["sym"] == sym))]   # pid_nur: nur die im Chart gewaehlte Position, nie ersatzweise alle
    if not ids:
        return False, "Keine offene Position."
    ok_n = 0
    for pid, einstieg, tp in ids:
        ok, _m = aendern(pid, einstieg, tp, feeds)
        ok_n += 1 if ok else 0
        if ok:
            with LOCK:
                for p in K["positionen"]:
                    if p["id"] == pid:
                        p["be"] = True   # Break-Even-Knopf blinkt auf PC und Handy
                _speichern()
    if not ok_n and pid_nur:
        return False, "Break-Even nicht möglich: Die gewählte Position steht noch nicht im Plus."
    if not ok_n:
        return False, "Break-Even nicht möglich: keine Position steht im Plus (der Stop muss unter/über dem aktuellen Kurs liegen)."
    rest = len(ids) - ok_n
    return True, f"Break-Even gesetzt bei {ok_n} Position(en)" + (f", {rest} übersprungen (noch nicht im Plus)." if rest else ".")


def trailing(sym: str, ticks, feeds: dict):
    """Trailing Stop: Der Stop folgt dem Kurs im Abstand von `ticks` Ticks und wird nie weiter weg gerueckt (nur nachgezogen).
    Gilt fuer alle offenen Positionen DIESES Marktes (bei leerem sym: aller). ticks = 0 oder leer schaltet ihn aus."""
    with LOCK:
        t = _zahl(ticks)
        ps = [x for x in K["positionen"] if not sym or x["sym"] == sym]
        if not ps:
            return False, "Keine offene Position."
        if not t:
            for x in ps:
                x.pop("trail_t", None)
            _log(f"Trailing Stop aus ({len(ps)} Position(en))")
            _speichern()
            return True, f"Trailing Stop bei {len(ps)} Position(en) ausgeschaltet."
        if t <= 0:
            return False, "Bitte eine Tick-Zahl größer als 0 eingeben."
        for x in ps:
            if x.get("trail_t") and x["trail_t"] != t:
                x["trail_neu"] = True   # Abstand wurde geaendert: der Stop richtet sich einmal sofort nach dem neuen Abstand (auch weiter weg)
            x["trail_t"] = t
        _log(f"Trailing Stop an: {t:g} Ticks bei {len(ps)} Position(en)")
        _nachziehen(feeds)
        _speichern()
        return True, f"Trailing Stop an: {t:g} Ticks Abstand bei {len(ps)} Position(en). Der Stop wird mit dem Kurs nachgezogen, nie zurück; im Plus nie schlechter als Break-Even."


def _nachziehen(feeds: dict) -> bool:
    """Zieht den Stop aller Positionen mit Trailing Stop dem aktuellen Kurs nach (nur in die guenstige Richtung). Aufruf unter LOCK."""
    geaendert = False
    for p in K["positionen"]:
        t = p.get("trail_t")
        f = feeds.get(p["sym"])
        if not t or not f or not _quelle_passt(p, f):
            continue
        pr = preise(p["sym"], f)
        m = meta(p["sym"])
        dist = t * m["tick"]
        long_ = p["seite"] == "buy"
        ex = pr["bid"] if long_ else pr["ask"]
        neu = _r(round((ex - dist if long_ else ex + dist) / m["tick"]) * m["tick"])
        # Steht die Position im Plus, faellt der Stop nie hinter den Einstieg zurueck: Break-Even ist dann das Minimum (kein Verlust mehr moeglich)
        be = _r(round(p["einstieg"] / m["tick"]) * m["tick"])
        if (long_ and be < ex) or (not long_ and be > ex):
            neu = max(neu, be) if long_ else min(neu, be)
        sl = p.get("sl")
        if p.pop("trail_neu", False) and sl is not None and neu != sl:
            p["sl"] = neu
            p["zeit_sltp"] = time.time()
            geaendert = True
        elif sl is None or (long_ and neu > sl) or (not long_ and neu < sl):
            p["sl"] = neu
            p["zeit_sltp"] = time.time()
            geaendert = True
    return geaendert


BE_STD = {"an": False, "modus": "r", "wert": 1.0, "puffer": 2}


def _be_cfg(sym: str) -> dict:
    c = dict(BE_STD)
    c.update((K["settings"].get("be_auto") or {}).get(sym) or {})
    return c


def _be_auto(feeds: dict) -> bool:
    """Break-even-Automatik: Steht eine Position um den eingestellten Betrag (R, Ticks oder Geld) im Plus, wandert der Stop einmalig auf den
    Einstieg plus Puffer. Der Stop wird nur in die guenstige Richtung gesetzt (nie zurueck, ueberschreibt keinen besseren Stop). Aufruf unter LOCK."""
    geaendert = False
    for p in K["positionen"]:
        if p.get("be_done"):
            continue
        cfg = _be_cfg(p["sym"])
        f = feeds.get(p["sym"])
        if not cfg.get("an") or not f or not _quelle_passt(p, f):
            continue
        pr = preise(p["sym"], f)
        m = meta(p["sym"])
        long_ = p["seite"] == "buy"
        ex = pr["bid"] if long_ else pr["ask"]
        gewinn = (ex - p["einstieg"]) if long_ else (p["einstieg"] - ex)   # Punkte im Plus (zum Ausstiegskurs)
        wert = float(cfg.get("wert") or 0)
        if cfg["modus"] == "ticks":
            ziel = wert * m["tick"]
        elif cfg["modus"] == "usd":
            ziel = wert / max(p["einheiten"] * m["mult"], 1e-12)
        else:
            sl0 = p.get("sl0") or p.get("sl")
            if not sl0:
                continue
            ziel = wert * abs(p["einstieg"] - sl0)
        if ziel <= 0 or gewinn < ziel:
            continue
        off = int(cfg.get("puffer") or 0) * m["tick"]
        neu = _r(round((p["einstieg"] + off if long_ else p["einstieg"] - off) / m["tick"]) * m["tick"])
        if (long_ and neu >= ex) or (not long_ and neu <= ex):
            continue   # der Stop waere nicht mehr gueltig (Kurs zu nah): spaeter nochmal
        sl = p.get("sl")
        p["be_done"] = True
        geaendert = True
        if sl is None or (long_ and neu > sl) or (not long_ and neu < sl):
            p["sl"] = neu
            p["zeit_sltp"] = time.time()
            _log(f"Break-even-Automatik: Stop von {p['name']} (Nr. {p['id']}) auf {neu} gesetzt (Einstieg {p['einstieg']}, Puffer {int(cfg.get('puffer') or 0)} Ticks)")
    return geaendert


def alle_orders_loeschen():
    with LOCK:
        n = len(K["orders"])
        K["orders"] = []
        if n:
            _log(f"{n} wartende Order(s) von Hand gelöscht.")
        _speichern()
        return (n > 0), (f"{n} wartende Order(s) gelöscht." if n else "Keine wartende Order vorhanden.")


def alle_schliessen(feeds: dict):
    with LOCK:
        offen_geblieben = 0
        for p in list(K["positionen"]):
            f = feeds.get(p["sym"])
            if _quelle_passt(p, f):
                _schliesse(p, _aus(p, preise(p["sym"], f)), "Alles manuell geschlossen")
            else:
                offen_geblieben += 1
        _speichern()
        if offen_geblieben:
            return False, f"{offen_geblieben} Position(en) bleiben offen. " + KEIN_KURS
        return True, "Alle Positionen geschlossen."


def tages_ergebnis(feeds: dict) -> float:
    """Heutiger Gewinn/Verlust: abgeschlossene Trades von heute plus das, was gerade offen im Plus/Minus steht."""
    with LOCK:
        return _heute_pnl() + konto_werte(feeds)["offen"]


def agent_tages_ergebnis(feeds: dict) -> float:
    """Heutiger Gewinn/Verlust nur der Trades des 12er-Teams (abgeschlossen plus offen). Deine manuellen Trades zaehlen nicht."""
    with LOCK:
        d = time.strftime("%Y-%m-%d")
        erg = sum(t["pnl"] for t in K["verlauf"] if t.get("datum") == d and str(t.get("quelle", "")).startswith("Agent"))
        for p in K["positionen"]:
            f = feeds.get(p["sym"])
            if f and str(p.get("quelle", "")).startswith("Agent") and _quelle_passt(p, f):
                px = _exit_px(p, preise(p["sym"], f))
                erg += _pnl(p, px) - _komm(p["sym"], p["einheiten"], px) - p.get("kosten_auf", 0.0)
        return erg


def agent_schliessen(feeds: dict) -> int:
    """Schliesst nur die Positionen, die das 12er-Team eroeffnet hat."""
    with LOCK:
        n = 0
        for p in list(K["positionen"]):
            f = feeds.get(p["sym"])
            if _quelle_passt(p, f) and str(p.get("quelle", "")).startswith("Agent"):
                _schliesse(p, _aus(p, preise(p["sym"], f)), "Tagesgrenze")
                n += 1
        if n:
            _speichern()
        return n


# --------------------------------------------------------------------------- Pruefung (Schleife im Server)
def pruefen(feeds: dict):
    """Loest Orders aus und prueft Stop-Loss/Take-Profit. Aufruf alle ~2 Sekunden."""
    with LOCK:
        geaendert = False
        s = K["settings"]
        jetzt = time.time()
        if float(s.get("tag_limit") or 0) > 0 or float(s.get("tag_ziel", 1500) or 0) > 0:
            tag_sperre(feeds)   # Grenze auch ohne geoeffnete Oberflaeche ueberwachen
        for o in list(K["orders"]):
            f = feeds.get(o["sym"])
            if not f or not _quelle_passt(o, f):
                continue
            pr = preise(o["sym"], f)
            fill = None
            if o["typ"] in ("limit", "stop"):
                if not o.get("marke"):
                    o["marke"], geaendert = _marke(f), True
                hi, lo = _spanne(o, f)   # ausgeloest wird, sobald der Kurs im Chart die Linie beruehrt
                sp2 = pr["spread"] / 2
            if o["typ"] == "markt_wartet":
                if jetzt >= o.get("fill_at", 0):
                    fill = (pr["ask"] + _slip(o["sym"])) if o["seite"] == "buy" else (pr["bid"] - _slip(o["sym"]))
            elif o["typ"] == "limit":
                if o["seite"] == "buy" and lo <= o["preis"]:
                    fill = o["preis"] if s["limit_ausfuehrung"] == "angefordert" else min(pr["ask"], o["preis"])
                elif o["seite"] == "sell" and hi >= o["preis"]:
                    fill = o["preis"] if s["limit_ausfuehrung"] == "angefordert" else max(pr["bid"], o["preis"])
            elif o["typ"] == "stop":
                if o["seite"] == "buy" and hi >= o["preis"]:
                    fill = max(pr["ask"], o["preis"] + sp2) + _slip(o["sym"])
                elif o["seite"] == "sell" and lo <= o["preis"]:
                    fill = min(pr["bid"], o["preis"] - sp2) - _slip(o["sym"])
            if fill is None:
                continue
            K["orders"] = [x for x in K["orders"] if x["id"] != o["id"]]
            geaendert = True
            w = konto_werte(feeds)
            if tag_sperre(feeds)["gesperrt"]:
                _log(f"Order {o['id']} verworfen: Tagesverlust-Grenze erreicht.")
            elif not o.get("sl"):
                _log(f"Order {o['id']} verworfen: Stop-Loss fehlt (Pflicht).")
            elif not _pyramiding_ok(o["sym"], o["seite"]):
                _log(f"Order {o['id']} verworfen: Pyramiding-Grenze erreicht.")
            elif _margin(o["sym"], o["einheiten"], fill, o["seite"]) + _komm(o["sym"], o["einheiten"], fill) > w["frei"]:
                _log(f"Order {o['id']} verworfen: nicht genug freie Margin.")
            elif _pruefe_sl_tp(o["seite"], fill, o["sl"], o["tp"]):
                _log(f"Order {o['id']} verworfen: Stop-Loss/Take-Profit passt nicht mehr zum Ausführungskurs.")
            else:
                _eroeffne(o["sym"], o["seite"], o["einheiten"], fill, o["sl"], o["tp"], o["quelle"], o.get("notiz") or "Order ausgelöst", live=o.get("live", True),
                         ordertyp=o["typ"] if o.get("typ") in ("limit", "stop") else "markt", tf=o.get("tf", ""), stufen=o.get("stufen"), nach=o.get("nach"))
        if _nachziehen(feeds):   # Trailing Stop: Stop vor der Pruefung dem Kurs nachziehen
            geaendert = True
        if _be_auto(feeds):   # Break-even-Automatik (je Markt einstellbar)
            geaendert = True
        for p in list(K["positionen"]):
            f = feeds.get(p["sym"])
            if not f or not _quelle_passt(p, f):
                continue
            pr = preise(p["sym"], f)
            sp2 = pr["spread"] / 2
            sl_ = _slip(p["sym"])
            long_ = p["seite"] == "buy"
            sl, tp = p.get("sl"), p.get("tp")
            grund = px = None
            ex = pr["bid"] if long_ else pr["ask"]
            if sl and ((long_ and ex <= sl) or (not long_ and ex >= sl)):
                grund, px = "Stop-Loss", (ex - sl_ if long_ else ex + sl_)
            elif tp and ((long_ and ex >= tp) or (not long_ and ex <= tp)):
                grund, px = "Take-Profit", tp
            else:  # abgeschlossene Kerzen seit der Eroeffnung (Spitzen zwischen zwei Pruefungen)
                t0 = max(p["zeit"], p.get("zeit_sltp", 0))  # Stop/Ziel gelten erst ab der Eroeffnung bzw. der letzten Aenderung
                for b in (f.get("bars") or []):
                    if b[0] <= t0:
                        continue
                    hi, lo = b[2], b[3]
                    if sl and ((long_ and lo - sp2 <= sl) or (not long_ and hi + sp2 >= sl)):
                        grund, px = "Stop-Loss", (sl - sl_ if long_ else sl + sl_)
                        break
                    if tp and ((long_ and hi - sp2 >= tp) or (not long_ and lo + sp2 <= tp)):
                        grund, px = "Take-Profit", tp
                        break
            if grund:
                _schliesse(p, px, grund)
                geaendert = True
            elif p.get("stufen") and _stufen_ausloesen(p, f, feeds, pr, sp2):
                geaendert = True
        if geaendert:
            _speichern()


# --------------------------------------------------------------------------- Einstellungen
def einstellungen(d: dict):
    with LOCK:
        s = K["settings"]

        def num(key, lo, hi, cast=float):
            if key in d:
                try:
                    v = cast(str(d[key]).replace(",", "."))
                except (TypeError, ValueError):
                    raise ValueError(f"{key}: keine Zahl")
                if not (lo <= v <= hi):
                    raise ValueError(f"{key}: erlaubt sind {lo} bis {hi}")
                s[key] = v
        if isinstance(d.get("be_auto_sym"), dict):
            ba = dict(s.get("be_auto") or {})
            for k, v in d["be_auto_sym"].items():
                if isinstance(k, str) and v is None:
                    ba.pop(k, None)   # null = Einstellung dieses Marktes loeschen
                    continue
                if not (isinstance(k, str) and k and isinstance(v, dict)):
                    continue
                try:
                    modus = str(v.get("modus", "r"))
                    wert = float(str(v.get("wert", 1)).replace(",", "."))
                    puffer = int(float(str(v.get("puffer", 2)).replace(",", ".")))
                except ValueError:
                    return False, "Break-even-Automatik: Wert und Puffer müssen Zahlen sein."
                if modus not in ("r", "ticks", "usd") or not (0.01 <= wert <= 1e7) or not (0 <= puffer <= 100000):
                    return False, "Break-even-Automatik: Wert größer 0 und Puffer 0 oder mehr eintragen."
                an = bool(v.get("an")) and str(v.get("an")).lower() not in ("false", "0", "")
                ba[k] = {"an": an, "modus": modus, "wert": wert, "puffer": puffer}
            s["be_auto"] = ba
        if "tag_entsperren" in d:   # Sperre von Hand fuer HEUTE aufheben (mit Rueckfrage im Browser) bzw. wieder einschalten
            heute = time.strftime("%Y-%m-%d")
            if d["tag_entsperren"] and str(d["tag_entsperren"]).lower() not in ("false", "0"):
                K["tag_frei"] = heute
                K["tag_sperre"] = None
                _log("Tageslimit-Sperre von Hand aufgehoben (gilt nur heute).")
            else:
                K["tag_frei"] = None
                _log("Tageslimit wieder eingeschaltet.")
        if "tag_an" in d:
            neu_an = bool(d["tag_an"]) and str(d["tag_an"]).lower() not in ("false", "0", "")
            if not neu_an and K.get("tag_sperre") == time.strftime("%Y-%m-%d") and s.get("tag_an", True) is not False:
                return False, "Heute ist das Konto wegen der Tagesverlust-Grenze gesperrt. Das Schloss kann erst morgen geöffnet werden."
            if neu_an and not float(s.get("tag_limit") or 0) > 0 and not float(str(d.get("tag_limit") or 0).replace(",", ".") or 0) > 0:
                return False, "Bitte zuerst unter Einstellungen einen maximalen Tagesverlust eintragen."
            s["tag_an"] = neu_an
        if "tag_ziel" in d:
            try:
                neu_z = float(str(d["tag_ziel"] or 0).replace(",", "."))
            except ValueError:
                return False, "Tagesziel Gewinn: keine Zahl."
            if not 0 <= neu_z <= 1e9:
                return False, "Tagesziel Gewinn darf nicht negativ sein."
            if abs(neu_z - float(s.get("tag_ziel", 1500) or 0)) > 1e-9:
                K["tag_ziel_am"] = None
            s["tag_ziel"] = neu_z
        if "tag_limit" in d:
            try:
                neu_l = float(str(d["tag_limit"] or 0).replace(",", "."))
            except ValueError:
                return False, "Maximaler Tagesverlust: keine Zahl."
            if neu_l < 0:
                return False, "Maximaler Tagesverlust darf nicht negativ sein."
            if K.get("tag_sperre") == time.strftime("%Y-%m-%d") and abs(neu_l - float(s.get("tag_limit") or 0)) > 1e-9:
                return False, "Heute ist das Konto wegen der Tagesverlust-Grenze gesperrt. Die Grenze kann erst morgen geändert werden."
            s["tag_limit"] = neu_l
        try:
            num("ordergroesse", SCHRITT, 1e9)
            num("pyramiding", 1, 100, int)
            num("provision", 0, 1e6)
            num("leverage_long", 1, 500)
            num("leverage_short", 1, 500)
            num("slippage", 0, 1000)
            num("risk_pct", 0.05, 10)
            num("max_open", 1, 10, int)
            num("agent_einheiten", SCHRITT, 1e6)
            num("max_day_loss_pct", 0.5, 50)
            num("verzoegerung", 0, 60, int)
        except ValueError as exc:
            return False, f"Nicht gespeichert: {exc}"
        if d.get("ordergroesse_typ") in ("menge", "eigenkapital", "betrag"):
            s["ordergroesse_typ"] = d["ordergroesse_typ"]
        if d.get("provision_typ") in ("kontrakt", "prozent", "order"):
            s["provision_typ"] = d["provision_typ"]
        if d.get("limit_ausfuehrung") in ("angefordert", "best"):
            s["limit_ausfuehrung"] = d["limit_ausfuehrung"]
        if d.get("size_mode") in ("risk", "standard", "fest"):
            s["size_mode"] = d["size_mode"]
        if "auto_agent" in d:
            s["auto_agent"] = bool(d["auto_agent"])
            _log("Agenten-Handel " + ("EIN" if s["auto_agent"] else "AUS"))
        if isinstance(d.get("menge_sym"), dict):
            ms = dict(s.get("menge_sym") or {})
            for k, v in d["menge_sym"].items():
                try:
                    v = float(str(v).replace(",", "."))
                except ValueError:
                    return False, "Menge: bitte eine Zahl eingeben."
                if v <= 0:
                    ms.pop(k, None)   # 0 = keine eigene Menge, es gilt die Standard-Menge
                elif SCHRITT <= v <= 1e9:
                    ms[k] = v
                else:
                    return False, "Menge: zu klein oder zu groß."
            s["menge_sym"] = ms
        if isinstance(d.get("margin_sym"), dict):
            ms = dict(s.get("margin_sym") or {})
            for k, r in d["margin_sym"].items():
                try:
                    typ, wert = (r or {}).get("typ"), float(str((r or {}).get("wert") or 0).replace(",", "."))
                except (TypeError, ValueError, AttributeError):
                    return False, "Margin: bitte Zahlen eingeben."
                if wert <= 0:
                    ms.pop(k, None)    # leer oder 0 = Standard-Hebel des Kontos
                elif typ == "hebel" and 1 <= wert <= 3000:
                    ms[k] = {"typ": "hebel", "wert": wert}
                elif typ == "fest" and 0.01 <= wert <= 1e7:
                    ms[k] = {"typ": "fest", "wert": wert}
                else:
                    return False, "Margin: Hebel 1 bis 3000, fester Betrag 0,01 bis 10 Millionen."
            s["margin_sym"] = ms
        if d.get("margin_standard"):
            s["margin_sym"] = {k: dict(v) for k, v in MARGIN_STANDARD.items()}
        if "presets" in d:
            s["presets"] = _preset_ok(d.get("presets"))
        if isinstance(d.get("presets_sym"), dict):
            ps = dict(s.get("presets_sym") or {})
            for k, v in d["presets_sym"].items():
                if isinstance(k, str) and k:
                    if v is None:
                        ps.pop(k, None)   # null = eigene Voreinstellung dieses Marktes loeschen
                    else:
                        ps[k] = _preset_ok(v)
            s["presets_sym"] = ps
        if d.get("spread_sym") and _zahl(d.get("spread_wert")):
            s["spread"][d["spread_sym"]] = float(_zahl(d["spread_wert"]))
        _speichern()
        return True, "Gespeichert."


def zuruecksetzen(kapital, waehrung="USD"):
    global K
    with LOCK:
        kap = _zahl(kapital)
        if not kap:
            return False, "Bitte ein Anfangskapital größer als 0 eingeben."
        alt = K.get("settings") or {}
        K = _neu(kap, waehrung if waehrung in WAEHRUNGEN else "USD")
        K["settings"].update({k: v for k, v in alt.items() if k != "auto_agent"})
        K["settings"]["auto_agent"] = False
        _log(f"Konto neu gestartet mit {kap:,.2f} {K['waehrung']}")
        _speichern()
        return True, "Konto neu gestartet. Agenten-Handel ist aus."


# --------------------------------------------------------------------------- Agenten handeln im Demo-Konto
NUR_DAL = False   # True: Die zwoelf Agenten eroeffnen keine eigenen Trades, nur die feste Golden-DAL-Regel handelt


HAUPT = None   # Demo-Konto-Modul: aus ihm nimmt das 12er-Team die Gold-Spot-Werte (Standard-SL/TP, Einheiten)


def regel_werte(sym: str):
    """Fuer Gold Spot (GC=F) gelten die Werte aus dem Orderfeld (Standard-SL/TP in Ticks, Einheiten), nicht die Futures-Werte der Regeln."""
    if sym != "GC=F":
        return None
    try:
        s = (HAUPT or sys.modules[__name__]).K["settings"]
        st = ((s.get("presets_sym") or {}).get(sym) or s.get("presets") or [None])[0]
        if not st or not st.get("sl"):
            return None
        me = float((s.get("menge_sym") or {}).get(sym) or 0)
        return {"sl": int(st["sl"]), "tp": int(st.get("tp") or 0), "einheiten": me or None}
    except Exception:  # noqa: BLE001
        return None


def agent_trade(res: dict, sym: str, feeds: dict, quelle: str = "Agent (12er-Team)", tf: str = ""):
    """Setzt eine Entscheidung des 12er-Teams im Demo-Konto um (nur wenn eingeschaltet)."""
    with LOCK:
        s = K["settings"]
        dec = (res.get("entscheidung") or "").upper()
        seite = "buy" if dec in ("KAUFEN", "EHER KAUFEN") else "sell" if dec in ("VERKAUFEN", "EHER VERKAUFEN") else None

        def aus(text, kurz):
            _log("Agenten: " + text)
            _speichern()
            return False, kurz
        if NUR_DAL and quelle == "Agent (12er-Team)":
            return aus("Nur Golden DAL ist eingestellt: Die Agenten eröffnen keine eigenen Trades.", "nur Golden DAL")
        if not seite:
            return aus(f"Entscheidung '{res.get('entscheidung') or '–'}', keine Order.", "keine Order")
        if not s["auto_agent"]:
            return aus(f"Entscheidung {dec}, aber Agenten-Handel ist AUS. Keine Order.", "Agenten-Handel aus")
        f = feeds.get(sym)
        if not f:
            return aus("kein Kurs, keine Order.", "kein Kurs")
        w = konto_werte(feeds)
        _tag = time.strftime("%Y-%m-%d")
        _team_pnl = sum(t["pnl"] for t in K["verlauf"] if t.get("datum") == _tag and str(t.get("quelle", "")).startswith("Agent"))   # nur Trades des Teams zaehlen, deine manuellen nicht
        if _team_pnl <= -TEAM_TAGESLIMIT:
            return aus(f"Tagesverlust-Grenze des Teams ({TEAM_TAGESLIMIT:g}) erreicht, keine neue Order.", "Tagesgrenze")
        eigen = (lambda p: p["quelle"] == quelle) if quelle != "Agent (12er-Team)" else (lambda p: p["quelle"].startswith("Agent"))   # Regeln (Wolken, VWAP 3 Min) zaehlen nur ihre eigenen Positionen
        if sum(1 for p in K["positionen"] if eigen(p)) >= s["max_open"]:
            return aus(f"schon {s['max_open']} Agenten-Position(en) offen, keine neue Order.", "max offen")
        if any(p["sym"] == sym and p["seite"] != seite and eigen(p) for p in K["positionen"]):
            return aus("Gegen-Position des Teams ist noch offen (die Verwaltung entscheidet über das Schließen), keine neue Order.", "Gegenposition offen")
        pr = preise(sym, f)
        px = pr["ask"] if seite == "buy" else pr["bid"]
        stop, ziel = _zahl(res.get("stop")), _zahl(res.get("ziel"))
        if not stop or _pruefe_sl_tp(seite, px, stop, None):
            return aus("kein brauchbarer Stop-Loss in der Entscheidung, keine Order.", "kein Stop")
        if ziel and _pruefe_sl_tp(seite, px, None, ziel):
            ziel = None
        m = meta(sym)
        if s["size_mode"] == "fest":
            units = float(s.get("agent_einheiten") or 1.0)
        elif s["size_mode"] == "standard":
            units = std_einheiten(sym, px, w["equity"])
        else:
            risk = K["balance"] * s["risk_pct"] / 100
            je = abs(px - stop) * m["mult"]
            units = risk / je if je > 0 else 0
        if res.get("einheiten"):
            units = float(res["einheiten"])
        units = math.floor(units / SCHRITT + 1e-9) * SCHRITT
        maxu = max_einheiten(sym, px, seite, w["frei"])
        units = min(units, maxu)
        if units < SCHRITT:
            return aus("Menge wäre zu klein oder zu wenig Margin, keine Order.", "Menge")
        return order(sym, seite, units, "market", None, stop, ziel, feeds, quelle=quelle,
                     notiz=(res.get("zusammenfassung") or "")[:200], tf=tf)
