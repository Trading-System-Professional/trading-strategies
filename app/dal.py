"""Golden DAL Strategie V8.1 fuer den Chart im Demo-Konto (nach deinem Pine-Skript, nur die Anzeige).

Gezeichnet werden: EMA 20 (blau) und EMA 50 (orange) und die Aktivierungs-Dreiecke (Long gruen nach oben, Short rot nach unten).
KEINE Trade-Linien (Einstieg, Stop, Ziel).

Regeln wie im Skript (Standardwerte):
- No-Wick-Kerze: Long = Schluss ueber Eroeffnung und Tief gleich Eroeffnung; Short = Schluss unter Eroeffnung und Hoch gleich Eroeffnung.
  Nur die ERSTE solche Kerze in einer Reihe zaehlt.
- Bestaetigung: Die Folgekerze laeuft bis zum Koerperrand der Musterkerze zurueck (Long: Tief <= Min(Open, Close) der Musterkerze).
- Trend-Filter: Long nur bei EMA 20 ueber EMA 50, Short nur darunter.
- Session-Filter (Berliner Zeit): London 8-14, Asia 2-8, Nacht (22-2) ja; New York (14-22) nein.
- Ein Signal kommt nur, wenn die Strategie gerade KEINE Position hat. Dafuer wird der Trade nachgebaut (Tick-Set 1):
  Einstieg zur Eroeffnung der naechsten Kerze, Stop 300 Ticks, TP1 600 Ticks (75 %), TP2 900 Ticks (25 %), nach TP1 Stop auf Einstieg.
"""
from __future__ import annotations
from datetime import datetime, timezone, timedelta

TS_SL, TS_T1, TS_T2 = 350, 600, 900       # Tick-Set 1 (wie in deinem TradingView: Stop 350)
PCT1, PCT2, PCT3 = 75, 25, 0
BE_OFF = 300                              # nach TP1 Stop auf Einstieg + 300 Ticks (deine Einstellung)
TREND_FILTER = False                      # EMA-20/50-Filter ist bei dir AUS
LONDON, NY, ASIA = (8, 14), (14, 22), (2, 8)
HANDELN = {"london": True, "ny": True, "asia": True, "nacht": True}   # New York ist bei dir AN


def _ema(werte, n):
    a = 2.0 / (n + 1)
    out, e = [], None
    for v in werte:
        e = v if e is None else a * v + (1 - a) * e
        out.append(e)
    return out


def _letzter_sonntag(jahr, monat):
    d = datetime(jahr, monat, 31 if monat in (3, 10) else 30, tzinfo=timezone.utc)
    while d.weekday() != 6:
        d -= timedelta(days=1)
    return d


def berlin_stunde(ts: int) -> int:
    """Stunde in Berlin (MEZ/MESZ nach EU-Regel), ohne Zeitzonen-Datenbank."""
    d = datetime.fromtimestamp(ts, tz=timezone.utc)
    von = _letzter_sonntag(d.year, 3).replace(hour=1)
    bis = _letzter_sonntag(d.year, 10).replace(hour=1)
    return (d + timedelta(hours=2 if von <= d < bis else 1)).hour


def _in(h, a, b):
    return (a <= h < b) if a <= b else (h >= a or h < b)


def _session_ok(h):
    lon, ny, asia = _in(h, *LONDON), _in(h, *NY), _in(h, *ASIA)
    nacht = not lon and not ny and not asia
    return (lon and HANDELN["london"]) or (ny and HANDELN["ny"]) or (asia and HANDELN["asia"]) or (nacht and HANDELN["nacht"])


class _Pos:
    """Eine nachgebaute Position (zur Prozent-Rechnung in 'transformierten' Preisen: Long unveraendert, Short mit -1)."""
    def __init__(self, d, e, tick, idx, hi, lo):
        self.d, self.tick, self.idx = d, tick, idx
        self.E = d * e
        self.sl = self.E - TS_SL * tick
        self.t1 = self.E + TS_T1 * tick
        self.top = self.E + (TS_T1 if PCT2 == 0 and PCT3 == 0 else TS_T2 if PCT3 == 0 else TS_T2 + 1) * tick
        self.best = d * (hi if d > 0 else lo)       # beste Kurslage seit dem Einstieg (in transformierten Preisen)
        self.t1_done = False

    def bar(self, o, h, l, c):
        """Eine Kerze verarbeiten. True, wenn die Position dabei komplett geschlossen wurde."""
        d = self.d
        o_, c_ = d * o, d * c
        h_, l_ = (h, l) if d > 0 else (-l, -h)
        pfad = [o_, h_, l_, c_] if abs(h_ - o_) < abs(o_ - l_) else [o_, l_, h_, c_]
        a = pfad[0]
        for b in pfad[1:]:
            if b < a and b <= self.sl:
                return True                      # Stop getroffen
            if b > a:
                if not self.t1_done and PCT1 > 0 and b >= self.t1:
                    self.t1_done = True
                if b >= self.top:
                    return True                  # letztes Ziel getroffen
            a = b
        # Kerzenschluss: Stop nachziehen (wirkt ab der naechsten Kerze)
        self.best = max(self.best, h_)
        fav = (self.best - self.E) / self.tick
        if PCT1 > 0 and fav >= TS_T1:
            self.sl = max(self.sl, self.E + BE_OFF * self.tick)
        if PCT2 > 0 and fav >= TS_T2:
            self.sl = max(self.sl, self.E + TS_T1 * self.tick)
        return False


def berechne(rows, tick: float = 0.01, nur_ohne_position: bool = True) -> dict:
    n = len(rows)
    if n < 3:
        return {}
    o = [float(r[1]) for r in rows]
    h = [float(r[2]) for r in rows]
    l = [float(r[3]) for r in rows]
    c = [float(r[4]) for r in rows]
    e20, e50 = _ema(c, 20), _ema(c, 50)
    nl = [c[i] > o[i] and l[i] == min(o[i], c[i]) for i in range(n)]
    ns = [c[i] < o[i] and h[i] == max(o[i], c[i]) for i in range(n)]
    qual_l = [nl[i] and not (i > 0 and nl[i - 1]) for i in range(n)]
    qual_s = [ns[i] and not (i > 0 and ns[i - 1]) for i in range(n)]
    sig = []
    pos, wartend = None, None
    for i in range(n):
        if wartend is not None and wartend[1] == i - 1:
            pos = _Pos(wartend[0], o[i], tick, i, h[i], l[i])       # Einstieg zur Eroeffnung dieser Kerze, noch ohne Stop/Ziel
            wartend = None
        elif pos is not None and i > pos.idx:
            if pos.bar(o[i], h[i], l[i], c[i]):
                pos = None
        elif pos is not None and i == pos.idx:
            pos.best = max(pos.best, pos.d * (h[i] if pos.d > 0 else l[i]))
        if (nur_ohne_position and (pos is not None or wartend is not None)) or i < 1:
            continue
        lang = qual_l[i - 1] and l[i] <= min(o[i - 1], c[i - 1]) and (not TREND_FILTER or e20[i] > e50[i])
        kurz = qual_s[i - 1] and h[i] >= max(o[i - 1], c[i - 1]) and (not TREND_FILTER or e20[i] < e50[i])
        if (lang or kurz) and _session_ok(berlin_stunde(int(rows[i][0]))):
            d = 1 if lang else -1
            sig.append([i, "buy" if d > 0 else "sell"])
            wartend = (d, i)
    r4 = lambda a: [round(x, 4) for x in a]
    roh = [[i, "buy"] for i in range(n) if nl[i]] + [[i, "sell"] for i in range(n) if ns[i]]   # kleine Dreiecke auf jeder Kerze ohne Docht
    roh.sort()
    return {"e20": r4(e20), "e50": r4(e50), "sig": sig, "roh": roh}
