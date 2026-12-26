"""Golden-EMA-Indikatoren fuer den Chart im Demo-Konto (nach deinem Pine-Skript V12.5).

Berechnet: EMA 9/15/21/100/200, den VWAP (taeglich neu, hlc3 mit Volumen) und die Scalp-Signale (9/21-Kreuzung).
Regeln wie im Skript:
- ta.ema startet mit dem ersten Kurs; ta.vwap(hlc3) beginnt jeden Tag neu.
- Scalp KAUF: EMA 9 kreuzt ueber EMA 21 bei Kerzenschluss, und der Kurs steht ueber dem VWAP (oder EMA 100 > EMA 200).
  Scalp VERKAUF: umgekehrt. Wartezeit 12 Minuten, getrennt nach Richtung.
- Farbe: blau nach "Luft holen" (VWAP beruehrt oder 100/200 durchbrochen, bis 120 Minuten gueltig), grau gegen VWAP und 100/200,
  sonst gruen (Kauf) bzw. rot (Verkauf).
Nicht enthalten: das Top-Down-Fazit aus allen Zeitebenen (dadurch faerbt TradingView manche Signale zusaetzlich grau).
"""
from __future__ import annotations
from datetime import datetime, timezone, timedelta

# TradingView beginnt den Tag bei diesem Gold-CFD um 17:00 Uhr New Yorker Zeit (Sommer 21:00 UTC, Winter 22:00 UTC).
# Gepruefte Gegenprobe: Tageshoch und Tagestief des Vortags stimmen so auf den Cent mit TradingView ueberein.
TAGESBEGINN_NY = 17
COOLDOWN_MIN = 12
BLAU_MIN = 120


def _ema(werte, n):
    a = 2.0 / (n + 1)
    out, e = [], None
    for v in werte:
        e = v if e is None else a * v + (1 - a) * e
        out.append(e)
    return out


def _ny_offset(ts: int) -> int:
    """Stunden-Unterschied New York zu UTC (US-Sommerzeit: 2. Sonntag im Maerz 07:00 UTC bis 1. Sonntag im November 06:00 UTC)."""
    d = datetime.fromtimestamp(ts, tz=timezone.utc)
    m = datetime(d.year, 3, 8, 7, tzinfo=timezone.utc)
    while m.weekday() != 6:
        m += timedelta(days=1)
    n = datetime(d.year, 11, 1, 6, tzinfo=timezone.utc)
    while n.weekday() != 6:
        n += timedelta(days=1)
    return -4 if m <= d < n else -5


def _tag(ts: int, krypto: bool = False):
    """(Tages-Schluessel, Beginn des Tages in UTC) fuer den VWAP. Futures/CFDs: Tag beginnt um 17:00 New Yorker Zeit, Krypto (Bitcoin usw.): um 00:00 UTC."""
    if krypto:
        k = ts // 86400
        return k, k * 86400
    off = _ny_offset(ts)
    k = (ts + off * 3600 - TAGESBEGINN_NY * 3600) // 86400
    return k, k * 86400 + TAGESBEGINN_NY * 3600 - off * 3600


def _alma(werte, n, offset=0.85, sigma=6.0):
    """ALMA wie ta.alma in TradingView (Arnaud Legoux Moving Average, mit floor). Am Anfang (zu wenig Kerzen) wird das Fenster kuerzer."""
    from math import exp, floor
    from operator import mul
    gew, aus = {}, []
    for i in range(len(werte)):
        L = min(n, i + 1)
        w = gew.get(L)
        if w is None:
            m, s = floor(offset * (L - 1)), L / sigma
            w = [exp(-((k - m) ** 2) / (2 * s * s)) for k in range(L)]
            nw = sum(w)
            w = gew[L] = [x / nw for x in w]
        aus.append(sum(map(mul, werte[i - L + 1:i + 1], w)))
    return aus


def _atr(rows, n=14):
    out, a, pc = [], None, None
    for r in rows:
        h, l, c = float(r[2]), float(r[3]), float(r[4])
        tr = h - l if pc is None else max(h - l, abs(h - pc), abs(l - pc))
        a = tr if a is None else (a * (n - 1) + tr) / n
        out.append(a)
        pc = c
    return out


def berechne(rows, T: int = 1, hist=None, ma: str = "ema", alma_offset: float = 0.85, alma_sigma: float = 6.0, override=None, krypto: bool = False) -> dict:
    """hist: optional (Kerzenlaenge in Minuten, Kerzen) einer GROEBEREN Serie mit Volumen. Sie liefert den Beginn des Handelstags,
    wenn die feine Serie nicht so weit zurueckreicht (z. B. nur 5 Stunden im 1-Minuten-Chart geladen)."""
    """rows: Kerzen (zeit, open, high, low, close[, volumen]); T: Kerzenlaenge in Minuten."""
    n = len(rows)
    if n < 2:
        return {}
    cl = [float(r[4]) for r in rows]
    if ma == "alma":   # dein Indikator "Golden ALMA Strategie V1.0": Offset 0,85, Sigma 6
        f = lambda n_: _alma(cl, n_, alma_offset, alma_sigma)
    else:
        f = lambda n_: _ema(cl, n_)
    e9, e15, e21, e50 = f(9), f(15), f(21), f(50)
    e100, e200 = f(100), f(200)
    ov = override if (ma == "alma" and isinstance(override, dict)) else None
    if ov:   # die echten Linien-Werte aus deiner TradingView-Studie (dort rechnet die Studie schon ab der ersten Kerze, mit mehr Vorlauf als das Buero sieht)
        def mix(own, key):   # Werte der Studie; wo sie fehlen (laufende letzte Kerze), eigene Rechnung um den letzten Abstand zur Studie verschoben (sonst Knick in der letzten Kerze)
            out_, delta = [], 0.0
            for i in range(len(own)):
                v_ = ov[key][i] if (key in ov and i < len(ov[key])) else None
                if v_ is not None:
                    delta = v_ - own[i]
                    out_.append(v_)
                else:
                    out_.append(own[i] + delta)
            return out_
        e9, e15, e21, e50, e100, e200 = mix(e9, "e9"), mix(e15, "e15"), mix(e21, "e21"), mix(e50, "e50"), mix(e100, "e100"), mix(e200, "e200")
    mit_vol = sum(1 for r in rows if len(r) > 5 and (r[5] or 0) > 0) > n * 0.5
    vw, tag, cpv, cv, von = [], None, 0.0, 0.0, int(rows[0][0])
    if hist and T < 1440 and mit_vol:
        hmin, hrows = hist
        k0 = _tag(int(rows[0][0]), krypto)[0]
        for hr in hrows:
            ht = int(hr[0])
            if _tag(ht, krypto)[0] == k0 and ht + hmin * 60 <= int(rows[0][0]) and len(hr) > 5 and (hr[5] or 0) > 0:
                typ = (float(hr[2]) + float(hr[3]) + float(hr[4])) / 3.0
                cpv += typ * float(hr[5]); cv += float(hr[5])
                von = min(von, ht)
        tag = k0
    for r in rows:
        typ = (float(r[2]) + float(r[3]) + float(r[4])) / 3.0
        if T >= 1440:               # Tages- und Wochenkerzen: jede Kerze beginnt neu
            vw.append(typ)
            continue
        k = _tag(int(r[0]), krypto)[0]
        if k != tag:
            tag, cpv, cv, von = k, 0.0, 0.0, int(r[0])
        w = float(r[5]) if mit_vol and len(r) > 5 and (r[5] or 0) > 0 else (0.0 if mit_vol else 1.0)
        cpv += typ * w
        cv += w
        vw.append(cpv / cv if cv > 0 else typ)
    if ov and "vw" in ov:     # VWAP ebenfalls aus der TradingView-Studie (stimmt dann auf die Kerze genau)
        vw = mix(vw, "vw")
    vw_ok = T >= 1440 or von <= _tag(int(rows[-1][0]), krypto)[1] + 2 * 3600       # reicht der Tag bis zum Tagesbeginn zurueck?
    sig = []
    last_l = last_s = None
    arm_l = arm_s = False
    t_l = t_s = 0
    for i in range(1, n - 1):       # die letzte (noch laufende) Kerze gibt kein Signal
        t = int(rows[i][0])
        c, hi, lo, v = cl[i], float(rows[i][2]), float(rows[i][3]), vw[i]
        gruen = c > v
        kreuz_auf = e9[i - 1] <= e21[i - 1] and e9[i] > e21[i]
        kreuz_ab = e9[i - 1] >= e21[i - 1] and e9[i] < e21[i]
        ok_l = gruen or e100[i] > e200[i]
        ok_s = (not gruen) or e100[i] < e200[i]
        sl = kreuz_auf and ok_l and (last_l is None or t - last_l >= COOLDOWN_MIN * 60)
        ss = kreuz_ab and ok_s and (last_s is None or t - last_s >= COOLDOWN_MIN * 60)
        bp_l = arm_l and gruen and t - t_l <= BLAU_MIN * 60
        bp_s = arm_s and (not gruen) and t - t_s <= BLAU_MIN * 60
        if sl:
            last_l = t
            farbe = "blau" if bp_l else ("grau" if (not gruen and e200[i] < e100[i]) else "gruen")
            sig.append([i, "buy", farbe])
        if ss:
            last_s = t
            farbe = "blau" if bp_s else ("grau" if (gruen and e200[i] > e100[i]) else "rot")
            sig.append([i, "sell", farbe])
        # Zustand "Luft holen" nach der Kerze aktualisieren
        if bp_l and sl:
            arm_l = False
        if bp_s and ss:
            arm_s = False
        if arm_l and t - t_l > BLAU_MIN * 60:
            arm_l = False
        if arm_s and t - t_s > BLAU_MIN * 60:
            arm_s = False
        if not (bp_l and sl) and (lo <= v or c < min(e100[i], e200[i])):
            arm_l, t_l = True, t
        if not (bp_s and ss) and (hi >= v or c > max(e100[i], e200[i])):
            arm_s, t_s = True, t
    r4 = lambda a: [round(x, 4) for x in a]
    # senkrechte Linie, wenn 100 und 200 sich kreuzen (nur auf Charts bis 15 Min, nur in den Sessions Asia/London/New York = 2 bis 22 Uhr Berliner Zeit,
    # nur auf abgeschlossenen Kerzen). Rot = 100 kreuzt unter 200, gruen = darueber. Laenge: Mitte von 100/200 plus/minus 2 mal ATR.
    cross = []
    warm = 199 if (ma == "alma" and not ov) else 0     # ta.alma liefert erst ab der 200. Kerze einen Wert (na davor), also auch keine Kreuzung davor
    if T <= 15:
        import dal as _dal
        at = _atr(rows, 14)
        for i in range(1, n - 1):
            d0, d1 = e100[i - 1] - e200[i - 1], e100[i] - e200[i]
            art = "dn" if (d0 >= 0 and d1 < 0) else "up" if (d0 <= 0 and d1 > 0) else None
            if art and i >= warm and 2 <= _dal.berlin_stunde(int(rows[i][0])) < 22:
                cross.append([i, art, round((e100[i] + e200[i]) / 2, 4), round(at[i], 4)])
        cross = cross[-50:]
    def aus(a, laenge):   # Ausgabe: ALMA hat vor der N-ten Kerze keinen Wert (TradingView zeichnet dort nichts)
        w = r4(a)
        return ([None] * min(n, laenge - 1) + w[laenge - 1:]) if (ma == "alma" and not ov) else w
    return {"e9": aus(e9, 9), "e15": aus(e15, 15), "e21": aus(e21, 21), "e50": aus(e50, 50), "e100": aus(e100, 100), "e200": aus(e200, 200), "vw": r4(vw),
            "sig": sig, "vw_ok": vw_ok, "cross": cross, "ma": ma}
