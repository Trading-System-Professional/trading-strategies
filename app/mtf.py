"""Zeitebenen-Analyse fuer das Agenten-Buero.

Fuer EINEN Markt wird in 8 Zeitebenen (1, 3, 5, 15 Min, 1, 4 Std, 1 Tag, 1 Woche) nach festen Regeln
(Trend, Schwung, Ausbruchsnaehe) bewertet: Kaufen / Verkaufen / Neutral. Daraus entsteht ein Gesamtbild:
die grossen Ebenen geben die Richtung vor, die kleinen zeigen das Timing.
Keine KI, keine Kosten. Kursdaten von Yahoo (Minuten-Kerzen koennen verzoegert sein).
Nur Anzeige. Es wird nichts gekauft oder verkauft. Keine Anlageberatung.
"""
from __future__ import annotations

import json
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from zoneinfo import ZoneInfo

import scanner

_BERLIN = ZoneInfo("Europe/Berlin")

# Kennung, Anzeigename, (Yahoo-Intervall, Zeitraum, wie viele Kerzen zusammenfassen)
# Dritter Wert: Ersatzquelle Yahoo (Intervall, Zeitraum, Sekunden pro zusammengefasster Kerze oder 0)
TIMEFRAMES = [
    ("1m", "1 Minute", 1, ("1m", "5d", 0)),
    ("3m", "3 Minuten", 3, ("1m", "5d", 180)),
    ("5m", "5 Minuten", 5, ("5m", "1mo", 0)),
    ("15m", "15 Minuten", 15, ("15m", "1mo", 0)),
    ("30m", "30 Minuten", 30, ("30m", "1mo", 0)),
    ("1h", "1 Stunde", 60, ("60m", "6mo", 0)),
    ("4h", "4 Stunden", 240, ("60m", "6mo", 14400)),
    ("1d", "1 Tag", 1440, ("1d", "1y", 0)),
    ("1w", "1 Woche", 10080, ("1wk", "5y", 0)),
]
# Nur fuer den Chart (keine Kachel, keine Agenten-Wertung). 30 Sekunden = 0,5 Minuten, gibt es nur live aus TradingView.
CHART_EXTRA = [
    ("30s", "30 Sekunden", 0.5, ("1m", "1d", 0)),
    ("2m", "2 Minuten", 2, ("1m", "5d", 120)),
]
GROSS = {"1w": 3.0, "1d": 3.0, "4h": 2.0, "1h": 2.0}      # geben die Richtung vor
KLEIN = {"30m": 2.0, "15m": 2.0, "5m": 1.5, "3m": 1.0, "1m": 1.0}     # zeigen das Timing
LABEL = {"long": "KAUFEN", "short": "VERKAUFEN", "neutral": "NEUTRAL"}

_CACHE: dict = {}
CACHE_SEK = 20


def fetch(symbol: str, interval: str, rng: str):
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?interval={interval}&range={rng}"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=15) as r:
        j = json.loads(r.read().decode("utf-8"))
    res = j["chart"]["result"][0]
    q = res["indicators"]["quote"][0]
    n = len(res["timestamp"])
    vol = q.get("volume") or [None] * n
    rows = []
    for i, t in enumerate(res["timestamp"]):
        o, h, l, c = q["open"][i], q["high"][i], q["low"][i], q["close"][i]
        if None in (o, h, l, c):
            continue
        rows.append((t, o, h, l, c, vol[i] or 0))
    return rows


def _beginn(t: int, secs: int) -> int:
    """Beginn des Zeitfensters (bei 4 Std: Berliner Mitternacht-Raster), damit die Kerze mit ihrem echten Anfang beschriftet ist."""
    if secs == 14400:
        try:
            off = int(datetime.fromtimestamp(t, _BERLIN).utcoffset().total_seconds())
        except Exception:  # noqa: BLE001
            off = 0
        return ((t + off) // secs) * secs - off
    return t


def _fenster(t: int, secs: int) -> int:
    """Nummer des Zeitfensters. 4-Std-Kerzen beginnen wie in TradingView (Capital.com) an der BERLINER Mitternacht
    (00, 04, 08, 12, 16, 20 Uhr, Sommer wie Winter), alle anderen Fenster an der UTC-Uhr."""
    if secs == 14400:
        try:
            off = int(datetime.fromtimestamp(t, _BERLIN).utcoffset().total_seconds())
        except Exception:  # noqa: BLE001
            off = 0
        return (t + off) // secs
    return t // secs


def resample(rows, secs: int):
    """Fasst Kerzen nach Uhrzeit-Fenstern zusammen (z. B. 180 = 3 Minuten)."""
    if not secs:
        return rows
    out, cur, key = [], [], None
    for r in rows:
        k = _fenster(int(r[0]), secs)
        if k != key and cur:
            out.append((_beginn(int(cur[0][0]), secs) if secs == 14400 else cur[0][0], cur[0][1], max(x[2] for x in cur), min(x[3] for x in cur), cur[-1][4], sum(x[5] for x in cur)))
            cur = []
        key = k
        cur.append(r)
    if cur:
        out.append((_beginn(int(cur[0][0]), secs) if secs == 14400 else cur[0][0], cur[0][1], max(x[2] for x in cur), min(x[3] for x in cur), cur[-1][4], sum(x[5] for x in cur)))
    return out


def _res_min(res):
    """TradingView-Auflösung ('1', '15', '60', '240', 'D', 'W') in Minuten."""
    r = str(res).strip().upper()
    if r in ("D", "1D"):
        return 1440
    if r in ("W", "1W"):
        return 10080
    if r.endswith("S") and r[:-1].isdigit():   # Sekunden-Chart, z. B. "30S"
        return int(r[:-1]) / 60
    return int(r) if r.isdigit() else None


def _tv_rows(tv, T: int):
    """Beste Kerzen aus den TradingView-Charts fuer eine Zeitebene von T Minuten (live, ohne Verzoegerung)."""
    best = None
    for s in tv or []:
        r = _res_min(s.get("res"))
        if not r or r > T or T % r:
            continue
        rows = [(b[0], b[1], b[2], b[3], b[4], (b[5] if len(b) > 5 else 0) or 0)
                for b in (s.get("bars") or []) if len(b) >= 5 and None not in b[:5]]
        if r < T:
            rows = resample(rows, int(T * 60))
        if len(rows) >= 60 and (best is None or r > best[0]):
            best = (r, rows)
    return best[1] if best else None


def _q(werte, p):
    w = sorted(werte)
    return w[min(len(w) - 1, max(0, int(round(p * (len(w) - 1)))))]


def _dauer(minuten: int) -> str:
    def f(x):
        return f"{x:.1f}".rstrip("0").rstrip(".").replace(".", ",")
    if minuten < 60:
        return f"{minuten} Min"
    if minuten < 1440:
        return f"{f(minuten / 60)} Std"
    if minuten < 20160:
        return f"{f(minuten / 1440)} Tage"
    return f"{f(minuten / 10080)} Wochen"


def prognose(rows, H: int, T: int):
    """Wie ging der Kurs in der Vergangenheit in aehnlicher Lage (gleicher Trend-Zustand) in den naechsten H Kerzen?
    Reine Statistik aus der Kurshistorie dieser Zeitebene, keine Garantie."""
    n = len(rows)
    if n < 120 + H:
        return None
    cl = [r[4] for r in rows]
    hi = [r[2] for r in rows]
    lo = [r[3] for r in rows]
    e20 = e50 = cl[0]
    zust = []
    for c in cl:
        e20 += (c - e20) * 2 / 21
        e50 += (c - e50) * 2 / 51
        zust.append(1 if c > e20 > e50 else -1 if c < e20 < e50 else 0)
    cur = zust[-1]
    idx = [i for i in range(50, n - H) if zust[i] == cur]
    bedingt = True
    if len(idx) < 30:
        idx, bedingt = list(range(50, n - H)), False
    if len(idx) < 30:
        return None
    fwd, steig, fall = [], [], []
    for i in idx:
        c = cl[i]
        fwd.append(cl[i + H] / c - 1)
        steig.append(max(hi[i + 1:i + H + 1]) / c - 1)
        fall.append(1 - min(lo[i + 1:i + H + 1]) / c)
    p = cl[-1]
    hoch = sum(1 for x in fwd if x > 0) / len(fwd)
    runter = sum(1 for x in fwd if x < 0) / len(fwd)
    return {
        "p_hoch": round(hoch * 100), "p_runter": round(runter * 100), "kerzen": H, "dauer": _dauer(H * T),
        "stichprobe": len(idx), "aehnlich": bedingt,
        "typ_hoch": round(p * (1 + _q(steig, .5)), 4), "weit_hoch": round(p * (1 + _q(steig, .8)), 4),
        "typ_runter": round(p * (1 - _q(fall, .5)), 4), "weit_runter": round(p * (1 - _q(fall, .8)), 4),
        "ende_mitte": round(p * (1 + _q(fwd, .5)), 4),
        "ende_von": round(p * (1 + _q(fwd, .1)), 4), "ende_bis": round(p * (1 + _q(fwd, .9)), 4),
    }


def _bewerte(name, symbol, group, rows):
    a = scanner.analyse(name, symbol, group, rows)
    return {
        "signal": LABEL[a["richtung"]], "richtung": a["richtung"], "score": a["score"], "preis": a["preis"],
        "stop": a["demo_stop"], "ziel": a["demo_ziel"], "gruende": a["gruende"][:3], "kerzen": len(rows),
    }


def kurs_farbe(rows):
    """Anzeige-Regel fuer Kacheln und Ampel: Kurs ueber EMA 9 UND EMA 21 = long (gruen), unter beiden = short (rot), dazwischen neutral."""
    cl = [float(r[4]) for r in rows if r and r[4] is not None]
    if len(cl) < 25:
        return None
    def ema(n):
        k, e = 2.0 / (n + 1), cl[0]
        for v in cl[1:]:
            e = v * k + e * (1 - k)
        return e
    a, b, p = ema(9), ema(21), cl[-1]
    return "long" if p > a and p > b else "short" if p < a and p < b else "neutral"


def _mittel(werte: dict, res: dict):
    """Gewichteter Wert von -1 (alles Verkaufen) bis +1 (alles Kaufen)."""
    s = w = 0.0
    for k, g in werte.items():
        r = res.get(k)
        if not r or "richtung" not in r:
            continue
        s += g * (1 if r["richtung"] == "long" else -1 if r["richtung"] == "short" else 0)
        w += g
    return (s / w) if w else None


def _wort(x):
    if x is None:
        return "keine Daten"
    return "aufwärts" if x >= 0.25 else "abwärts" if x <= -0.25 else "unklar / seitwärts"


def gesamtbild(res: dict) -> dict:
    gross, klein = _mittel(GROSS, res), _mittel(KLEIN, res)
    kauf = sum(1 for r in res.values() if r.get("richtung") == "long")
    verk = sum(1 for r in res.values() if r.get("richtung") == "short")
    neut = sum(1 for r in res.values() if r.get("richtung") == "neutral")
    if gross is None:
        fazit, plan = "Zu wenig Daten für ein Gesamtbild.", "neutral"
    elif gross >= 0.25:
        plan = "long"
        if klein is not None and klein >= 0.25:
            fazit = "Große und kleine Zeitebenen zeigen aufwärts. Du suchst nach Käufen (Long), das Timing passt."
        elif klein is not None and klein <= -0.25:
            fazit = ("Große Ebenen zeigen aufwärts, die kleinen gerade abwärts. Das ist eher ein Rücksetzer. "
                     "Warte auf Long-Einstiege, nicht gegen den großen Trend handeln.")
        else:
            fazit = "Große Ebenen zeigen aufwärts, das kleine Timing ist noch unklar. Long bevorzugt, auf ein Signal warten."
    elif gross <= -0.25:
        plan = "short"
        if klein is not None and klein <= -0.25:
            fazit = "Große und kleine Zeitebenen zeigen abwärts. Du suchst nach Verkäufen (Short), das Timing passt."
        elif klein is not None and klein >= 0.25:
            fazit = ("Große Ebenen zeigen abwärts, die kleinen gerade aufwärts. Das ist eher eine Gegenbewegung. "
                     "Warte auf Short-Einstiege, nicht gegen den großen Trend handeln.")
        else:
            fazit = "Große Ebenen zeigen abwärts, das kleine Timing ist noch unklar. Short bevorzugt, auf ein Signal warten."
    else:
        plan = "neutral"
        fazit = "Die großen Zeitebenen sind uneinig. Kein klarer Vorteil, eher abwarten."
    tag = _mittel({"1h": 2.0, "4h": 2.0, "1d": 3.0}, res)

    def pw(gew):
        s = w = 0.0
        for k, g2 in gew.items():
            pr = (res.get(k) or {}).get("prognose")
            if pr:
                s += g2 * pr["p_hoch"]
                w += g2
        return round(s / w) if w else None
    ph_gross, ph_klein = pw(GROSS), pw(KLEIN)
    return {
        "gross": gross, "gross_text": _wort(gross), "klein": klein, "klein_text": _wort(klein),
        "tag_text": _wort(tag), "plan": plan, "fazit": fazit,
        "p_hoch_gross": ph_gross, "p_hoch_klein": ph_klein,
        "zaehlung": {"kaufen": kauf, "verkaufen": verk, "neutral": neut},
    }


def cached(symbol: str, h: int = 10):
    hit = _CACHE.get((symbol.strip(), max(3, min(50, int(h or 10)))))
    return hit[1] if hit and time.time() - hit[0] < CACHE_SEK else None


_ROWS: dict = {}


def hole_reihen(sym: str, tv=None) -> dict:
    """Holt fuer jede Zeitebene die Kerzen: TradingView live, sonst Yahoo. Ergebnis: kid -> {rows, quelle, fehler}."""
    tvrows = {kid: _tv_rows(tv, T) for kid, _l, T, _y in TIMEFRAMES}
    quellen = {}
    for kid, _l, _T, (iv, rng, _n) in TIMEFRAMES:
        if not tvrows[kid]:
            quellen[(iv, rng)] = None

    def holen(k):
        try:
            return k, fetch(sym, k[0], k[1]), ""
        except Exception as exc:  # noqa: BLE001
            return k, None, f"{type(exc).__name__}: {exc}"[:120]

    fehler = {}
    with ThreadPoolExecutor(max_workers=6) as ex:
        for k, rows, err in ex.map(holen, list(quellen)):
            quellen[k] = rows
            if err:
                fehler[k] = err
    out = {}
    for kid, _label, _T, (iv, rng, n) in TIMEFRAMES:
        live = tvrows[kid]
        rows = live if live else resample(quellen.get((iv, rng)) or [], n)
        out[kid] = {"rows": rows or None, "quelle": "TradingView live" if live else "Yahoo (evtl. verzögert)",
                    "fehler": "" if rows else fehler.get((iv, rng), "keine Daten")}
    return out


def letzte_reihen(symbol: str):
    return _ROWS.get(symbol.strip())


def analysiere(symbol: str, name: str = "", group: str = "", tv=None, h: int = 10) -> dict:
    sym = symbol.strip()
    h = max(3, min(50, int(h or 10)))
    hit = _CACHE.get((sym, h))
    if hit and time.time() - hit[0] < CACHE_SEK:
        return hit[1]
    name = name or sym
    reihen = hole_reihen(sym, tv)
    _ROWS[sym] = reihen
    res, zeitebenen = {}, []
    for kid, label, T, _y in TIMEFRAMES:
        rr = reihen[kid]
        rows = rr["rows"]
        if not rows:
            e = {"fehler": rr["fehler"] or "keine Daten"}
        else:
            try:
                e = _bewerte(name, sym, group, rows)
                e["prognose"] = prognose(rows, h, T)
                e["farbe"] = kurs_farbe(rows)   # nur fuer die Anzeige; richtung/signal (Team) bleiben unveraendert
            except Exception as exc:  # noqa: BLE001
                e = {"fehler": f"{type(exc).__name__}: {exc}"[:120]}
        e.update(id=kid, label=label, gross=kid in GROSS, quelle=rr["quelle"])
        res[kid] = e
        zeitebenen.append(e)
    out = {"symbol": sym, "name": name, "zeitebenen": zeitebenen, "gesamt": gesamtbild(res),
           "zeit": time.strftime("%H:%M:%S"),
           "tv": bool(tv), "h": h,
           "hinweis": "Regeln und Statistik, keine KI. Die Wahrscheinlichkeiten stammen aus der Kurshistorie jeder Zeitebene und sind keine Garantie. Keine Anlageberatung."}
    _CACHE[(sym, h)] = (time.time(), out)
    return out
