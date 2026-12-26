"""Scanner fuer das Agenten-Buero.

1. Guenstiger Vorfilter (ohne KI, nur Kursdaten von Yahoo): bewertet viele Maerkte nach Trend, Schwung,
   Ausbruchsnaehe und Volumen und waehlt die spannendsten Kandidaten.
2. Nur diese Kandidaten (Standard: 3) bekommen die volle Agenten-Analyse. Das Trading-Playbook wird
   dabei NICHT verwendet: die Agenten urteilen selbst.
Nur Anzeige und Analyse. Es wird nichts gekauft oder verkauft. Keine Anlageberatung.
"""
from __future__ import annotations

import json
import math
import re
import threading
import time
import traceback
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date

# Gruppe -> Liste (Anzeigename, Yahoo-Symbol)
UNIVERSE = {
    "Futures": [("S&P 500 (ES)", "ES=F"), ("Nasdaq 100 (NQ)", "NQ=F"), ("Dow Jones (YM)", "YM=F"),
                ("Russell 2000 (RTY)", "RTY=F"), ("Rohöl (CL)", "CL=F"), ("Erdgas (NG)", "NG=F"),
                ("Gold Micro Futures (MGC1)", "MGC=F"), ("Silber Micro Futures (SIL1)", "SIL=F")],
    "Gold/Silber": [("Gold Spot (XAUUSD)", "GC=F"), ("Silber Spot (XAGUSD)", "SI=F")],
    "Krypto": [("Bitcoin", "BTC-USD"), ("Ethereum", "ETH-USD"), ("Solana", "SOL-USD")],
    "US-Aktien": [(n, n) for n in (
        "AAPL MSFT NVDA AMZN GOOGL META TSLA AVGO AMD NFLX JPM V LLY XOM COST ORCL CRM ADBE "
        "BAC WMT UNH HD PLTR COIN UBER SHOP MU INTC DIS BA").split()],
}
# Wie die Agenten das Instrument kennen (wie im Agenten-Buero)
FW_MAP = {"GC=F": "MGC=F"}
CFD_TV = {"GC=F": "CAPITALCOM:XAUUSD", "SI=F": "CAPITALCOM:SILVER", "BTC-USD": "CAPITALCOM:BTCUSD",
          "ETH-USD": "CAPITALCOM:ETHUSD", "NQ=F": "CAPITALCOM:US100"}

SCAN: dict = {"running": False, "phase": "bereit", "mode": "demo", "started": 0, "candidates": [], "picks": [],
              "results": [], "current": "", "log": [], "error": "", "playbook": False, "stop": False, "updated": 0}
LOCK = threading.Lock()


def log(text: str):
    with LOCK:
        SCAN["log"].append({"t": time.strftime("%H:%M:%S"), "text": text})
        SCAN["log"] = SCAN["log"][-60:]
        SCAN["updated"] = time.time()


# --------------------------------------------------------------------------- Daten + Kennzahlen
def fetch_daily(symbol: str):
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?interval=1d&range=9mo"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=15) as r:
        j = json.loads(r.read().decode("utf-8"))
    res = j["chart"]["result"][0]
    q = res["indicators"]["quote"][0]
    rows = []
    for i, t in enumerate(res["timestamp"]):
        o, h, l, c, v = q["open"][i], q["high"][i], q["low"][i], q["close"][i], (q.get("volume") or [None] * len(res["timestamp"]))[i]
        if None in (o, h, l, c):
            continue
        rows.append((t, o, h, l, c, v or 0))
    return rows


def ema(vals, n):
    k = 2 / (n + 1)
    e = vals[0]
    for v in vals[1:]:
        e = v * k + e * (1 - k)
    return e


def analyse(name: str, symbol: str, group: str, rows) -> dict:
    cl = [r[4] for r in rows]
    hi = [r[2] for r in rows]
    lo = [r[3] for r in rows]
    vo = [r[5] for r in rows]
    if len(cl) < 60:
        raise ValueError("zu wenig Daten")
    c = cl[-1]
    e20, e50 = ema(cl, 20), ema(cl, 50)
    trs = [max(hi[i] - lo[i], abs(hi[i] - cl[i - 1]), abs(lo[i] - cl[i - 1])) for i in range(len(cl) - 14, len(cl))]
    atr = sum(trs) / len(trs)
    atr_pct = atr / c * 100
    roc5 = c / cl[-6] - 1
    roc20 = c / cl[-21] - 1
    h20, l20 = max(hi[-20:]), min(lo[-20:])
    pos = (c - l20) / (h20 - l20) if h20 > l20 else 0.5
    base = sum(vo[-21:-1]) / 20 if sum(vo[-21:-1]) > 0 else 0
    vs = (vo[-1] / base) if base else 0
    trend = 1 if c > e20 > e50 else -1 if c < e20 < e50 else 0
    # Richtung: Trend zaehlt am meisten, dann Schwung
    d = trend * 2 + (1 if roc20 > 0 else -1) + (1 if roc5 > 0 else -1)
    richtung = "long" if d > 0 else "short" if d < 0 else "neutral"
    sgn = 1 if richtung == "long" else -1 if richtung == "short" else 0
    pts_trend = 30 if trend != 0 else (12 if (c > e50) == (sgn > 0) and sgn else 4)
    mom = abs(roc20) / (atr_pct / 100 * math.sqrt(20)) if atr_pct else 0
    pts_mom = min(30, mom * 15) if sgn and (roc20 > 0) == (sgn > 0) else min(8, mom * 4)
    if sgn > 0:
        pts_brk = 20 if pos > 0.9 else 12 if pos > 0.75 else 4
    elif sgn < 0:
        pts_brk = 20 if pos < 0.1 else 12 if pos < 0.25 else 4
    else:
        pts_brk = 0
    pts_vol = 10 if 0.7 <= atr_pct <= 5 else 5 if atr_pct < 0.7 or atr_pct <= 8 else 0
    pts_vs = min(10, max(0, (vs - 1) * 10)) if vs else 0
    score = int(round(min(100, pts_trend + pts_mom + pts_brk + pts_vol + pts_vs)))
    gruende = []
    if trend > 0:
        gruende.append("Kurs über EMA 20 und EMA 50: klarer Aufwärtstrend")
    elif trend < 0:
        gruende.append("Kurs unter EMA 20 und EMA 50: klarer Abwärtstrend")
    else:
        gruende.append("Kein sauberer Trend (Kurs zwischen den Durchschnitten)")
    gruende.append(f"Schwung 20 Tage: {roc20 * 100:+.1f} %, 5 Tage: {roc5 * 100:+.1f} %")
    if sgn > 0 and pos > 0.75:
        gruende.append(f"Nahe am 20-Tage-Hoch ({pos * 100:.0f} % der Spanne): Ausbruchsnähe")
    elif sgn < 0 and pos < 0.25:
        gruende.append(f"Nahe am 20-Tage-Tief ({pos * 100:.0f} % der Spanne): Ausbruchsnähe nach unten")
    if vs > 1.3:
        gruende.append(f"Handelsvolumen {vs:.1f}-mal so hoch wie üblich")
    gruende.append(f"Tägliche Schwankung (ATR): {atr_pct:.1f} % des Kurses")
    stop_d = 1.5 * atr
    ziel_d = 3.0 * atr
    return {
        "name": name, "symbol": symbol, "group": group, "preis": round(c, 4), "score": score, "richtung": richtung,
        "trend": trend, "roc20": round(roc20 * 100, 2), "roc5": round(roc5 * 100, 2), "atr": round(atr, 4),
        "atr_pct": round(atr_pct, 2), "pos20": round(pos, 2), "vol_faktor": round(vs, 2), "gruende": gruende,
        "demo_stop": round(c - sgn * stop_d, 4) if sgn else None,
        "demo_ziel": round(c + sgn * ziel_d, 4) if sgn else None,
    }


def prefilter(groups) -> list:
    jobs = [(n, s, g) for g in groups for (n, s) in UNIVERSE.get(g, [])]

    def one(job):
        n, s, g = job
        try:
            return analyse(n, s, g, fetch_daily(s))
        except Exception as exc:  # noqa: BLE001
            return {"name": n, "symbol": s, "group": g, "fehler": f"{type(exc).__name__}: {exc}"[:120], "score": -1}

    with ThreadPoolExecutor(max_workers=8) as ex:
        out = list(ex.map(one, jobs))
    out.sort(key=lambda x: -x["score"])
    return out


def choose(cands, top: int) -> list:
    """Beste Kandidaten, aber moeglichst aus verschiedenen Maerkten."""
    ok = [c for c in cands if c.get("score", -1) >= 0 and c.get("richtung") != "neutral"]
    picks, used = [], set()
    for c in ok:
        if c["group"] not in used and len(picks) < top:
            picks.append(c)
            used.add(c["group"])
    for c in ok:
        if c not in picks and len(picks) < top:
            picks.append(c)
    return picks


# --------------------------------------------------------------------------- Auswertung der Agenten-Ergebnisse
def _num(txt: str, label: str):
    m = re.search(r"\*\*" + label + r"\*\*:\s*\$?([\d.,]+)", txt or "")
    if not m:
        return None
    try:
        return float(m.group(1).replace(",", ""))
    except ValueError:
        return None


def _field(txt: str, label: str):
    m = re.search(r"\*\*" + label + r"\*\*:\s*(.+)", txt or "")
    return m.group(1).strip() if m else ""


RATING_DE = {"buy": "KAUFEN", "overweight": "EHER KAUFEN", "hold": "HALTEN", "underweight": "EHER VERKAUFEN",
             "sell": "VERKAUFEN"}


def snapshot(S, pick: dict, mode: str) -> dict:
    """Haelt das Ergebnis eines Durchgangs fuer die Uebersicht fest."""
    with S.LOCK:
        st = json.loads(json.dumps(S.STATE, ensure_ascii=False))
    ag = st.get("agents", {})
    pm = (ag.get("Portfolio Manager") or {}).get("report", "")
    tr = (ag.get("Trader") or {}).get("report", "")
    rm = (ag.get("Research Manager") or {}).get("report", "")
    dec = str(st.get("decision") or "")
    rating = _field(pm, "Rating") or dec
    key = re.sub(r"[^a-z]", "", rating.lower().split("(")[0])
    de = RATING_DE.get(key, dec.upper())
    res = {
        "symbol": pick["symbol"], "name": pick["name"], "group": pick["group"], "mode": mode,
        "vorfilter": {k: pick.get(k) for k in ("score", "richtung", "gruende", "preis", "atr_pct")},
        "entscheidung": de, "entscheidung_roh": dec,
        "einstieg": _num(tr, "Entry Price"), "stop": _num(tr, "Stop Loss"), "ziel": _num(pm, "Price Target"),
        "zeithorizont": _field(pm, "Time Horizon"), "groesse": _field(tr, "Position Sizing"),
        "zusammenfassung": _field(pm, "Executive Summary") or (st.get("summary") or "")[:600],
        "begruendung": _field(pm, "Investment Thesis")[:1500],
        "trader_grund": _field(tr, "Reasoning")[:800],
        "forschung": _field(rm, "Recommendation"),
        "kosten": st.get("cost"), "fehler": st.get("error", ""),
        "agenten": {n: {"label": a["label"], "team": a["team"], "status": a["status"], "report": (a.get("report") or "")[:2500]}
                    for n, a in ag.items() if a.get("enabled", True)},
        "zeit": time.strftime("%H:%M"),
    }
    return res


def demo_texte(S, pick: dict):
    """Demo: kleine, nachvollziehbare Texte aus den echten Vorfilter-Zahlen (keine KI, keine Kosten)."""
    r = pick["richtung"]
    long_ = r == "long"
    word = "Kaufen" if long_ else "Verkaufen"
    gr = "; ".join(pick["gruende"][:3])
    p, st, zi = pick["preis"], pick["demo_stop"], pick["demo_ziel"]
    T = S.DEMO_TEXT
    T["Market Analyst"] = ("Kurs und Indikatoren lesen", f"{gr}. (Demo-Text aus den Vorfilter-Zahlen)")
    T["News Analyst"] = ("Nachrichten prüfen", "Demo: keine echte Nachrichtenabfrage; im echten Lauf liest dieser Agent aktuelle Meldungen. (Demo-Text)")
    T["Fundamentals Analyst"] = ("Kennzahlen prüfen", "Demo: keine echte Bilanzabfrage. (Demo-Text)")
    T["Bull Researcher"] = ("Argumente für Kauf sammeln", ("Der Trend und der Schwung sprechen dafür. " if long_ else "Der Gegenwind ist nur ein Rücksetzer. ") + "(Demo-Text)")
    T["Bear Researcher"] = ("Argumente dagegen sammeln", ("Nach einem Anstieg droht ein Rücksetzer. " if long_ else "Der Abwärtstrend kann sich plötzlich drehen. ") + "(Demo-Text)")
    T["Research Manager"] = ("Urteil fällen", f"**Recommendation**: {'Buy' if long_ else 'Sell'}\n\n**Rationale**: Die Vorfilter-Zahlen zeigen ein {'Long' if long_ else 'Short'}-Bild. (Demo-Text)")
    T["Trader"] = ("Handelsvorschlag formulieren", f"**Action**: {'Buy' if long_ else 'Sell'}\n\n**Reasoning**: Einstieg nahe aktuellem Kurs, Stop 1,5 ATR, Ziel 3 ATR (Demo-Regel).\n\n**Entry Price**: {p}\n\n**Stop Loss**: {st}\n\n**Position Sizing**: klein, höchstens 1 % Risiko (Demo)")
    T["Aggressive Analyst"] = ("Vorschlag mutig prüfen", "Man kann sofort einsteigen, der Stop ist eng. (Demo-Text)")
    T["Neutral Analyst"] = ("Vorschlag abwägen", "Einstieg ok, aber nicht zu groß. (Demo-Text)")
    T["Conservative Analyst"] = ("Vorschlag vorsichtig prüfen", "Nur mit festem Stop und kleiner Größe. (Demo-Text)")
    T["Portfolio Manager"] = ("Endentscheidung treffen", f"**Rating**: {'Buy' if long_ else 'Sell'}\n\n**Executive Summary**: {word} nahe {p}, Stop {st}, Ziel {zi}. (Demo, keine Anlageberatung)\n\n**Investment Thesis**: {gr}.\n\n**Price Target**: {zi}\n\n**Time Horizon**: einige Tage")


# --------------------------------------------------------------------------- Ablauf
def analysts_for(pick: dict):
    return ["market", "news", "fundamentals"] if pick["group"] == "US-Aktien" else ["market", "news"]


def wait_run(S, timeout=1500):
    t0 = time.time()
    while time.time() - t0 < timeout:
        with S.LOCK:
            fin, run, err = S.STATE.get("finished"), S.STATE.get("running"), S.STATE.get("error")
        if err or (fin and not run):
            return
        if SCAN["stop"]:
            return
        time.sleep(1.0)


def run_scan(S, mode: str, top: int, groups):
    original_demo = dict(S.DEMO_TEXT)
    try:
        with LOCK:
            SCAN.update(running=True, phase="vorfilter", mode=mode, started=time.time(), candidates=[], picks=[],
                        results=[], current="", error="", playbook=False, stop=False)
        log(f"Vorfilter: {sum(len(UNIVERSE.get(g, [])) for g in groups)} Märkte werden bewertet …")
        cands = prefilter(groups)
        bad = sum(1 for c in cands if c.get("score", 0) < 0)
        with LOCK:
            SCAN["candidates"] = cands
        log(f"Vorfilter fertig: {len(cands) - bad} bewertet" + (f", {bad} ohne Daten" if bad else "") + ".")
        picks = choose(cands, top)
        if not picks:
            raise RuntimeError("Der Vorfilter hat keinen klaren Kandidaten gefunden. Versuche es später noch einmal.")
        with LOCK:
            SCAN["picks"] = [p["symbol"] for p in picks]
            SCAN["phase"] = "analyse"
        log("Ausgewählt: " + ", ".join(f"{p['name']} ({'Long' if p['richtung'] == 'long' else 'Short'}, {p['score']})" for p in picks))
        for pick in picks:
            if SCAN["stop"]:
                break
            with LOCK:
                SCAN["current"] = pick["symbol"]
            log(f"Agenten analysieren {pick['name']} …")
            if mode == "demo":
                demo_texte(S, pick)
            fw = FW_MAP.get(pick["symbol"], pick["symbol"])
            ok, msg = S.start_run(mode, fw, str(date.today()), analysts_for(pick), False, False)
            if not ok:
                for _ in range(120):  # ein anderer Durchgang laeuft noch
                    time.sleep(1)
                    ok, msg = S.start_run(mode, fw, str(date.today()), analysts_for(pick), False, False)
                    if ok:
                        break
            if not ok:
                raise RuntimeError(msg)
            wait_run(S)
            res = snapshot(S, pick, mode)
            with LOCK:
                SCAN["results"].append(res)
            log(f"{pick['name']}: {res['entscheidung'] or res['fehler'] or 'fertig'}")
        with LOCK:
            SCAN.update(phase="fertig", running=False, current="")
        log("Scan fertig.")
    except Exception as exc:  # noqa: BLE001
        traceback.print_exc()
        with LOCK:
            SCAN.update(phase="fehler", running=False, current="", error=f"{type(exc).__name__}: {exc}")
        log(f"FEHLER: {exc}")
    finally:
        S.DEMO_TEXT.clear()
        S.DEMO_TEXT.update(original_demo)


def start(S, mode: str = "demo", top: int = 3, groups=None):
    if SCAN["running"]:
        return False, "Es läuft schon ein Scan."
    groups = [g for g in (groups or list(UNIVERSE)) if g in UNIVERSE] or list(UNIVERSE)
    top = max(1, min(5, int(top or 3)))
    threading.Thread(target=run_scan, args=(S, "real" if mode == "real" else "demo", top, groups), daemon=True).start()
    return True, "gestartet"


def stop():
    SCAN["stop"] = True
    return "wird nach dem aktuellen Kandidaten beendet"


def status() -> dict:
    with LOCK:
        d = json.loads(json.dumps(SCAN, ensure_ascii=False))
    d["gruppen"] = {g: len(v) for g, v in UNIVERSE.items()}
    d["maerkte"] = {g: [{"name": n, "symbol": s} for n, s in v] for g, v in UNIVERSE.items()}
    return d
