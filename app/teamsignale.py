"""Deine Signale (Golden EMA und Golden DAL) als Information fuer das 12er-Team.

Du waehlst in den Team-Einstellungen, welche Signale das Team sehen darf. Es sind reine Informationen, keine Befehle.
Gerechnet wird mit denselben Regeln wie im Chart (golden.py und dal.py).
"""
from __future__ import annotations

import dal
import golden
import intraday
import paper

SIGNALE = {
    "vwap": "VWAP (Kurs über oder unter dem Tages-VWAP)",
    "wolke": "EMA-Wolke 9/15/21 (Richtung, grün oder rot)",
    "band": "Band EMA 100/200 (Farbe, Lage des Kurses)",
    "scalp": "Scalp-Signale (KAUF und VERKAUF)",
    "dal": "Golden DAL (Dreiecke bei der Aktivierung)",
}
STANDARD = {k: False for k in SIGNALE}
TFMIN = {"1m": 1, "3m": 3, "5m": 5, "15m": 15, "1h": 60, "4h": 240, "1d": 1440, "1w": 10080}


def bereinigt(d) -> dict:
    d = d if isinstance(d, dict) else {}
    return {k: bool(d.get(k)) for k in SIGNALE}


def _wann(t_jetzt, t) -> str:
    m = int(round((t_jetzt - t) / 60))
    if m < 1:
        return "gerade eben"
    return f"vor {m} Min" if m < 120 else f"vor {m // 60} Std {m % 60} Min"


def _n(x, nd=2) -> str:
    return intraday._n(x) if nd == 2 else f"{x:.{nd}f}"


def text(ctx: dict, wahl) -> str:
    """Textblock mit den gewaehlten Signalen fuer den Haupt-Chart. Leer, wenn nichts gewaehlt ist oder Daten fehlen."""
    wahl = bereinigt(wahl)
    if not any(wahl.values()):
        return ""
    kid = ctx.get("haupt")
    rows = intraday._rows(ctx, kid)
    if len(rows) < 60:
        return ""
    T = TFMIN.get(kid, 1)
    hist = None
    for k in intraday.ORDER:   # naechst groebere Serie liefert bei Bedarf den Beginn des Handelstags fuer den VWAP
        if TFMIN[k] > T and TFMIN[k] < 1440 and intraday._rows(ctx, k):
            hist = (TFMIN[k], intraday._rows(ctx, k))
            break
    g = golden.berechne(rows, T, hist)
    if not g:
        return ""
    i = len(rows) - 1
    c, t_now = float(rows[i][4]), int(rows[i][0])
    lab = intraday.LABEL.get(kid, kid)
    zeilen = [f"DEINE SIGNALE (Golden EMA und Golden DAL, {lab}-Chart, Stand letzte Kerze {intraday._zeit(t_now)} UTC). "
              "Das ist die eigene Methode des Nutzers. Bewerte sie als zusätzliche Entscheidungsgrundlage, nicht als Befehl. "
              "Widersprechen sich Signale oder der Chart, sage das offen. Nur Information, keine Anlageberatung."]
    vw, e9, e15, e21, e100, e200 = g["vw"][i], g["e9"][i], g["e15"][i], g["e21"][i], g["e100"][i], g["e200"][i]
    ueber_vw = c > vw
    if wahl["vwap"]:
        ab = c - vw
        zeilen.append(f"- VWAP: {_n(vw)}. Der Kurs {_n(c)} liegt {_n(abs(ab))} Punkte {'ÜBER' if ab > 0 else 'UNTER'} dem VWAP "
                      f"(VWAP-Linie {'grün' if ab > 0 else 'rot'}: {'Käufer' if ab > 0 else 'Verkäufer'} haben den Tag im Griff)."
                      + ("" if g.get("vw_ok", True) else " Achtung: Der Tagesbeginn ist in den Kerzen nicht vollständig, der Wert ist ungenau."))
    if wahl["wolke"]:
        auf = e9 > e21
        n = 0   # wie viele Kerzen steht die Wolke schon in dieser Farbe
        for j in range(i, 0, -1):
            if (g["e9"][j] > g["e21"][j]) != auf:
                break
            n += 1
        zeilen.append(f"- EMA-Wolke 9/21: EMA 9 = {_n(e9)}, EMA 15 = {_n(e15)}, EMA 21 = {_n(e21)}. Die Wolke ist "
                      f"{'GRÜN (EMA 9 über EMA 21, kaufseitig)' if auf else 'ROT (EMA 9 unter EMA 21, verkaufseitig)'}, seit {n} Kerzen. "
                      f"Der Kurs liegt {'über' if c > e21 else 'unter'} der EMA 21.")
    if wahl["band"]:
        lo, hi = min(e100, e200), max(e100, e200)
        lage = "ÜBER dem Band" if c > hi else "UNTER dem Band" if c < lo else "IM Band"
        abst = (c - hi) if c > hi else (lo - c) if c < lo else 0.0
        zeilen.append(f"- Band EMA 100/200: EMA 100 = {_n(e100)}, EMA 200 = {_n(e200)} (EMA 100 {'über' if e100 > e200 else 'unter'} EMA 200). "
                      f"Das Band ist {'GRÜN (Kurs über dem VWAP)' if ueber_vw else 'ROT (Kurs unter dem VWAP)'}. "
                      f"Der Kurs liegt {lage}" + (f" ({_n(abst)} Punkte Abstand)." if abst else "."))
    if wahl["scalp"]:
        sg = [s for s in g["sig"] if s[0] <= i][-3:]
        if sg:
            farb = {"gruen": "grün (normal)", "rot": "rot (normal)", "blau": "BLAU (stark: nach VWAP-Berührung oder Bandbruch)",
                    "grau": "GRAU (schwach: gegen VWAP und Band)"}
            teile = [f"{'KAUF' if s[1] == 'buy' else 'VERKAUF'} {_wann(t_now, int(rows[s[0]][0]))} "
                     f"({intraday._zeit(int(rows[s[0]][0]))} UTC, {farb.get(s[2], s[2])})" for s in reversed(sg)]
            zeilen.append("- Scalp-Signale (Kreuzung EMA 9/21 bei Kerzenschluss, mit VWAP-Filter), neueste zuerst: " + "; ".join(teile) + ".")
        else:
            zeilen.append("- Scalp-Signale: In den geladenen Kerzen gab es kein Signal.")
    if wahl["dal"]:
        d = dal.berechne(rows, float(paper.meta(ctx.get("symbol") or "").get("tick") or 0.01))
        sg = [s for s in (d.get("sig") or []) if s[0] <= i][-3:]
        regel = ("Golden DAL: Kerze ohne Docht, die Folgekerze läuft bis zum Körperrand zurück, dann Aktivierung. "
                 "Stop 350 Ticks, Ziele 600 und 900 Ticks.")
        if sg:
            teile = [f"{'LONG' if s[1] == 'buy' else 'SHORT'} {_wann(t_now, int(rows[s[0]][0]))} ({intraday._zeit(int(rows[s[0]][0]))} UTC)"
                     for s in reversed(sg)]
            zeilen.append("- Golden DAL (große Dreiecke), neueste zuerst: " + "; ".join(teile) + ". " + regel)
        else:
            zeilen.append("- Golden DAL: In den geladenen Kerzen gab es keine Aktivierung. " + regel)
    return "\n".join(zeilen)
