"""Minuten-Chart fuer das 12er-Agenten-Team.

Das Framework liest normalerweise nur Tageskerzen. Hier bekommen die Werkzeuge der Agenten (Kursdaten,
Indikatoren, Pruef-Snapshot) stattdessen die Kerzen aus deinem TradingView-Chart: 1 Minute als Haupt-Chart,
15 Minuten zur Orientierung, dazu 1 Std bis 1 Woche als uebergeordneter Trend. Das Framework selbst bleibt
unveraendert; die Werkzeuge werden nur waehrend des Laufs umgeleitet und danach wiederhergestellt.
Nur Analyse. Es wird nichts gekauft oder verkauft. Keine Anlageberatung.
"""
from __future__ import annotations

import math
import time

ORDER = ["1m", "3m", "5m", "15m", "1h", "4h", "1d", "1w"]
LABEL = {"1m": "1 Minute", "3m": "3 Minuten", "5m": "5 Minuten", "15m": "15 Minuten", "1h": "1 Stunde",
         "4h": "4 Stunden", "1d": "1 Tag", "1w": "1 Woche"}
MINUTEN = {"1m": 1, "3m": 3, "5m": 5, "15m": 15, "1h": 60, "4h": 240, "1d": 1440, "1w": 10080}
ORIENT = {"1m": "15m", "3m": "15m", "5m": "15m", "15m": "1h"}
SHOW = {"1m": 120, "3m": 20, "5m": 24, "15m": 48, "1h": 24, "4h": 20, "1d": 20, "1w": 12}
INDIKATOREN = ["close_50_sma", "close_200_sma", "close_10_ema", "macd", "macds", "macdh", "rsi", "boll", "boll_ub",
               "boll_lb", "atr", "vwma"]


def _zeit(t) -> str:
    return time.strftime("%Y-%m-%d %H:%M", time.gmtime(float(t)))


def _n(x) -> str:
    if x is None or (isinstance(x, float) and math.isnan(x)):
        return "n/a"
    return f"{x:.4f}".rstrip("0").rstrip(".")


# --------------------------------------------------------------------------- Indikatoren (ohne Zusatzpakete)
def _ema(vals, n):
    k, e, out = 2 / (n + 1), None, []
    for v in vals:
        e = v if e is None else v * k + e * (1 - k)
        out.append(e)
    return out


def _sma(vals, n):
    out = []
    for i in range(len(vals)):
        out.append(sum(vals[i - n + 1:i + 1]) / n if i >= n - 1 else None)
    return out


def _rsi(cl, n=14):
    out = [None] * len(cl)
    if len(cl) <= n:
        return out
    g = l = 0.0
    for i in range(1, n + 1):
        d = cl[i] - cl[i - 1]
        g += max(d, 0)
        l += max(-d, 0)
    g, l = g / n, l / n
    out[n] = 100.0 if l == 0 else 100 - 100 / (1 + g / l)
    for i in range(n + 1, len(cl)):
        d = cl[i] - cl[i - 1]
        g = (g * (n - 1) + max(d, 0)) / n
        l = (l * (n - 1) + max(-d, 0)) / n
        out[i] = 100.0 if l == 0 else 100 - 100 / (1 + g / l)
    return out


def _atr(rows, n=14):
    out = [None] * len(rows)
    if len(rows) <= n:
        return out
    tr = [rows[0][2] - rows[0][3]] + [max(rows[i][2] - rows[i][3], abs(rows[i][2] - rows[i - 1][4]),
                                         abs(rows[i][3] - rows[i - 1][4])) for i in range(1, len(rows))]
    a = sum(tr[1:n + 1]) / n
    out[n] = a
    for i in range(n + 1, len(rows)):
        a = (a * (n - 1) + tr[i]) / n
        out[i] = a
    return out


def indikator(name: str, rows):
    cl = [r[4] for r in rows]
    if name == "close_50_sma":
        return _sma(cl, 50)
    if name == "close_200_sma":
        return _sma(cl, 200)
    if name == "close_10_ema":
        return _ema(cl, 10)
    if name in ("macd", "macds", "macdh"):
        m = [a - b for a, b in zip(_ema(cl, 12), _ema(cl, 26))]
        s = _ema(m, 9)
        return m if name == "macd" else s if name == "macds" else [a - b for a, b in zip(m, s)]
    if name == "rsi":
        return _rsi(cl)
    if name in ("boll", "boll_ub", "boll_lb"):
        mid = _sma(cl, 20)
        if name == "boll":
            return mid
        out = []
        for i, m in enumerate(mid):
            if m is None:
                out.append(None)
                continue
            w = cl[i - 19:i + 1]
            sd = math.sqrt(sum((x - m) ** 2 for x in w) / 20)
            out.append(m + 2 * sd if name == "boll_ub" else m - 2 * sd)
        return out
    if name == "atr":
        return _atr(rows)
    if name == "vwma":
        out = []
        for i in range(len(rows)):
            if i < 19:
                out.append(None)
                continue
            w = rows[i - 19:i + 1]
            v = sum(r[5] for r in w)
            out.append(sum(r[4] * r[5] for r in w) / v if v else sum(r[4] for r in w) / 20)
        return out
    raise ValueError(name)


# --------------------------------------------------------------------------- Texte fuer die Werkzeuge
def _rows(ctx, kid):
    r = (ctx.get("reihen") or {}).get(kid) or {}
    return r.get("rows") or []


def kopf(ctx) -> str:
    h, o = ctx["haupt"], ctx.get("orient")
    quellen = ", ".join(f"{LABEL[k]}: {(ctx['reihen'].get(k) or {}).get('quelle', '?')}" for k in ORDER if _rows(ctx, k))
    return (f"ZEITRAHMEN-HINWEIS: Der Nutzer handelt den {LABEL[h]}-Chart von {ctx['name']} (Haupt-Chart). "
            f"{LABEL[o]} dient zur Orientierung" if o else f"ZEITRAHMEN-HINWEIS: Haupt-Chart {LABEL[h]}") + (
        f"; 1 Stunde, 4 Stunden, 1 Tag und 1 Woche zeigen den übergeordneten Trend. "
        f"Einstieg, Stop und Ziel müssen zur Schwankung des {LABEL[h]}-Charts passen und gelten für die nächsten "
        f"{ctx.get('h', 10)} Kerzen dieser Zeitebene. Zeiten sind UTC. Kerzen-Quellen: {quellen}.")


def stock_text(ctx) -> str:
    out = [kopf(ctx), ""]
    for k in ORDER:
        rows = _rows(ctx, k)
        if not rows:
            out.append(f"## {LABEL[k]}: keine Daten\n")
            continue
        tag = " (HAUPT-CHART)" if k == ctx["haupt"] else " (Orientierung)" if k == ctx.get("orient") else ""
        out.append(f"## {LABEL[k]}{tag}, letzte {min(len(rows), SHOW[k])} Kerzen (Zeit UTC, Open, High, Low, Close, Volume)")
        for r in rows[-SHOW[k]:]:
            out.append(f"{_zeit(r[0])},{_n(r[1])},{_n(r[2])},{_n(r[3])},{_n(r[4])},{int(r[5] or 0)}")
        out.append("")
    return "\n".join(out)


def indicator_text(ctx, indicator: str, look_back: int = 30) -> str:
    names = [i.strip().lower() for i in str(indicator).split(",") if i.strip()]
    out = []
    for nm in names:
        if nm not in INDIKATOREN:
            out.append(f"Unbekannter Indikator '{nm}'. Erlaubt: {', '.join(INDIKATOREN)}")
            continue
        out.append(f"## {nm}: {ctx['name']}")
        for k in (ctx["haupt"], ctx.get("orient")):
            if not k or not _rows(ctx, k):
                continue
            rows = _rows(ctx, k)
            vals = indikator(nm, rows)
            out.append(f"{LABEL[k]}{' (HAUPT-CHART)' if k == ctx['haupt'] else ' (Orientierung)'}, letzte 12 Werte:")
            for r, v in list(zip(rows, vals))[-12:]:
                out.append(f"{_zeit(r[0])}: {_n(v)}")
        letzte = []
        for k in ORDER:
            rows = _rows(ctx, k)
            if rows:
                try:
                    letzte.append(f"{LABEL[k]}: {_n(indikator(nm, rows)[-1])}")
                except ValueError:
                    pass
        out.append("Letzter Wert je Zeitebene: " + " | ".join(letzte))
        out.append("")
    return kopf(ctx) + "\n\n" + "\n".join(out)


def snapshot_text(ctx) -> str:
    out = [kopf(ctx), "", f"## Verifizierter Daten-Snapshot für {ctx['name']} (Quelle der Wahrheit für genaue Preise und Indikatorwerte)"]
    an = {e["id"]: e for e in (ctx.get("analyse") or {}).get("zeitebenen", []) if e.get("id")}
    for k in ORDER:
        rows = _rows(ctx, k)
        if not rows:
            continue
        l = rows[-1]
        zeile = [f"### {LABEL[k]}: letzte Kerze {_zeit(l[0])} O {_n(l[1])} H {_n(l[2])} L {_n(l[3])} C {_n(l[4])}"]
        ind = []
        for nm in ("rsi", "macdh", "close_10_ema", "close_50_sma", "boll_ub", "boll_lb", "atr"):
            try:
                ind.append(f"{nm} {_n(indikator(nm, rows)[-1])}")
            except Exception:  # noqa: BLE001
                pass
        zeile.append("Indikatoren: " + ", ".join(ind))
        e = an.get(k)
        if e and not e.get("fehler"):
            zeile.append(f"Regel-Signal: {e['signal']} (Stärke {e['score']}/100). Gründe: {'; '.join(e.get('gruende', []))}")
            p = e.get("prognose")
            if p:
                zeile.append(f"Statistik aus der Kurshistorie dieser Zeitebene ({p['stichprobe']} Vergleichsfälle): in den nächsten "
                             f"{p['kerzen']} Kerzen (≈ {p['dauer']}) ging der Kurs {p['p_hoch']} % der Fälle hoch und {p['p_runter']} % runter; "
                             f"typisch bis {_n(p['typ_hoch'])} hoch bzw. {_n(p['typ_runter'])} runter (selten weiter als {_n(p['weit_hoch'])} / {_n(p['weit_runter'])}).")
        out.append("\n".join(zeile))
    g = (ctx.get("analyse") or {}).get("gesamt")
    if g:
        out.append(f"### Gesamtbild: große Ebenen {g['gross_text']}, kleine Ebenen {g['klein_text']}. {g['fazit']}")
    out.append("Hinweis: Regel-Signale und Statistik sind Hilfswerte, keine Garantie.")
    return "\n".join(out)


def _offen_hint(ctx) -> str:
    if "offen" in ctx and not ctx["offen"]:
        return ("\n\nAktuell hat das Team KEINE offene Position. Ein Urteil „Hold/Halten“ bedeutet hier: jetzt nicht einsteigen "
                "(nicht: eine bestehende Position beibehalten).")
    if not ctx.get("offen"):
        return ""
    return ("\n\nBereits offene Positionen des Teams im Demo-Konto:\n" + ctx["offen"] +
            "\nBerücksichtige sie. Passt das Bild weiter zu diesen Positionen, urteile entsprechend (z. B. Halten). "
            "Dreht das Bild klar gegen sie, urteile deutlich in die Gegenrichtung. Über Stop, Teilgewinn und Schließen entscheidet danach "
            "eine eigene Verwaltung.")


def hint_text(ctx) -> str:
    return (f"ZEITRAHMEN DES NUTZERS: Er handelt den {LABEL[ctx['haupt']]}-Chart von {ctx['name']}"
            + (f" mit dem {LABEL[ctx['orient']]}-Chart zur Orientierung" if ctx.get("orient") else "")
            + f". Die Entscheidung gilt für die nächsten {ctx.get('h', 10)} Kerzen dieser Zeitebene; Einstieg, Stop und Ziel "
              "müssen zur Schwankung des Haupt-Charts passen und die großen Zeitebenen (1 Std bis 1 Woche) als Richtung beachten. "
              "Nenne den Zeithorizont in Minuten oder Stunden. Nur Information, keine Anlageberatung.") + _offen_hint(ctx)


# --------------------------------------------------------------------------- Umleitung der Werkzeuge
def install(ctx):
    """Leitet die Kurs-Werkzeuge der Agenten auf die TradingView-Kerzen um. Gibt eine Funktion zum Zurücksetzen zurück."""
    from tradingagents.dataflows import interface
    from tradingagents.agents.utils import market_data_validation_tools as mv

    alt = {m: dict(interface.VENDOR_METHODS[m]) for m in ("get_stock_data", "get_indicators")}
    alt_snap = mv.build_verified_market_snapshot

    def f_stock(symbol=None, start_date=None, end_date=None, *a, **k):
        return stock_text(ctx)

    def f_ind(symbol=None, indicator="rsi", curr_date=None, look_back_days=30, *a, **k):
        return indicator_text(ctx, indicator, look_back_days)

    def f_snap(symbol=None, curr_date=None, look_back_days=30, *a, **k):
        return snapshot_text(ctx)

    interface.VENDOR_METHODS["get_stock_data"] = {v: f_stock for v in alt["get_stock_data"]}
    interface.VENDOR_METHODS["get_indicators"] = {v: f_ind for v in alt["get_indicators"]}
    mv.build_verified_market_snapshot = f_snap

    def restore():
        interface.VENDOR_METHODS["get_stock_data"] = alt["get_stock_data"]
        interface.VENDOR_METHODS["get_indicators"] = alt["get_indicators"]
        mv.build_verified_market_snapshot = alt_snap

    return restore


# --------------------------------------------------------------------------- Demo-Texte (ohne KI, ohne Kosten)
def demo_texte(S, ctx):
    """Fuellt die Demo-Texte des Teams aus den Regeln und der Statistik der Zeitebenen."""
    an = ctx.get("analyse") or {}
    ze = {e["id"]: e for e in an.get("zeitebenen", []) if e.get("id")}
    g = an.get("gesamt") or {}
    hk, ok = ctx["haupt"], ctx.get("orient")
    h = ze.get(hk) or {}
    o = ze.get(ok) or {}
    plan = g.get("plan", "neutral")
    hr = h.get("richtung", "neutral") if not h.get("fehler") else "neutral"
    side = plan if plan == hr and plan in ("long", "short") else "hold"
    buy, sell = side == "long", side == "short"
    p = h.get("prognose") or {}
    pr, st, zi = h.get("preis"), h.get("stop"), h.get("ziel")
    word = "Buy" if buy else "Sell" if sell else "Hold"
    lab = LABEL[hk]
    sig = lambda e: f"{e.get('signal', '–')} ({e.get('score', '–')})" if e and not e.get("fehler") else "keine Daten"
    ueber = "; ".join(f"{LABEL[k]}: {sig(ze.get(k))}" for k in ("1w", "1d", "4h", "1h"))
    T = S.DEMO_TEXT
    T["Market Analyst"] = ("Kerzen und Indikatoren aller Zeitebenen lesen",
                           f"Haupt-Chart {lab}: {sig(h)}. Orientierung {LABEL.get(ok, '–')}: {sig(o)}. Große Ebenen: {ueber}. "
                           f"Gesamtbild: {g.get('fazit', '')} (Demo-Text aus Regeln und Statistik)")
    T["News Analyst"] = ("Nachrichten prüfen", "Demo: keine echte Nachrichtenabfrage. Im echten Lauf liest dieser Agent aktuelle Meldungen. (Demo-Text)")
    T["Bull Researcher"] = ("Argumente für Kauf sammeln",
                            f"Für Käufer spricht: {'der Trend der großen Ebenen zeigt aufwärts. ' if plan == 'long' else 'ein kurzer Rücksetzer kann ein Einstieg sein. '}"
                            f"Statistik {lab}: {p.get('p_hoch', '–')} % hoch in den nächsten {p.get('kerzen', '–')} Kerzen. (Demo-Text)")
    T["Bear Researcher"] = ("Argumente dagegen sammeln",
                            f"Für Verkäufer spricht: {'der Trend der großen Ebenen zeigt abwärts. ' if plan == 'short' else 'der Anstieg kann kippen. '}"
                            f"Statistik {lab}: {p.get('p_runter', '–')} % runter. (Demo-Text)")
    T["Research Manager"] = ("Urteil fällen", f"**Recommendation**: {word}\n\n**Rationale**: Große Ebenen {g.get('gross_text', '–')}, kleine Ebenen {g.get('klein_text', '–')}. (Demo-Text)")
    T["Trader"] = ("Handelsvorschlag formulieren",
                   f"**Action**: {word}\n\n**Reasoning**: Einstieg nahe aktuellem Kurs, Stop 1,5 und Ziel 3 mal die übliche Schwankung des {lab}-Charts. (Demo-Regel)\n\n"
                   f"**Entry Price**: {pr}\n\n**Stop Loss**: {st}\n\n**Position Sizing**: klein, höchstens 1 % Risiko (Demo)")
    T["Aggressive Analyst"] = ("Vorschlag mutig prüfen", "Der enge Stop passt zum Minutenchart, man kann zügig einsteigen. (Demo-Text)")
    T["Neutral Analyst"] = ("Vorschlag abwägen", "Einstieg nur, wenn große und kleine Ebenen zusammenpassen. (Demo-Text)")
    T["Conservative Analyst"] = ("Vorschlag vorsichtig prüfen", "Mit festem Stop und kleiner Größe. Bei widersprüchlichen Ebenen lieber abwarten. (Demo-Text)")
    horizont = f"nächste {p.get('kerzen', 10)} Kerzen (≈ {p.get('dauer', '–')})"
    if side == "hold":
        summ = "Halten. Große und kleine Zeitebenen passen nicht zusammen oder zeigen keine klare Richtung. Abwarten."
    else:
        summ = f"{'Kaufen' if buy else 'Verkaufen'} nahe {pr}, Stop {st}, Ziel {zi}."
    T["Portfolio Manager"] = ("Endentscheidung treffen",
                              f"**Rating**: {word}\n\n**Executive Summary**: {summ} (Demo, keine Anlageberatung)\n\n"
                              f"**Investment Thesis**: {g.get('fazit', '')}\n\n**Price Target**: {zi}\n\n**Time Horizon**: {horizont}")
