"""Golden DAL traden: Das 12er-Team handelt jede AKTIVIERUNG (grosses Dreieck) automatisch.

Feste Regel, kein Sprachmodell, kostet nichts. Eine Aktivierung entsteht, wenn nach einer Kerze OHNE Docht die Folgekerze bis zum
Koerperrand der Musterkerze zuruecklaeuft (siehe dal.py). Nur die Aktivierung wird gehandelt, nicht schon die No-Wick-Kerze.
Filter (Standard an): nur in Richtung der EMA-Wolke 9/21, gruen = nur Long, rot = nur Short.
Zonen-Filter (waehlbar): Beruehrt der Kurs eine 30-Minuten-Zone (Docht oder Koerper), gilt sie als scharf, bis das naechste passende
Dreieck gehandelt wurde (Resistance = nur Short, Support = nur Long). Danach braucht es eine neue Beruehrung.

Werte wie in deiner Strategie V8.1 (Tick-Set 1): Stop 350 Ticks, Ziel 1 bei 600 Ticks (75 % schliessen, Stop auf Einstieg + 300 Ticks),
Ziel 2 bei 900 Ticks. Wie in der Strategie gibt es nur EINE offene Golden-DAL-Position gleichzeitig.
"""
from __future__ import annotations

import time

import dal
import paper

QUELLE = "Agent (Golden DAL)"
TF_SEK = {"1m": 60, "3m": 180, "5m": 300, "15m": 900}
STANDARD = {"an": False, "stop": 350, "t1": 600, "t2": 900, "be": 300, "pct1": 75, "tf": "1m", "seiten": "beide", "wolke": True, "nur_gold": True, "zonen": "aus", "zonen_k": 0, "nur": False, "b_an": False, "b_k": 45, "sessions": True, "mehrere": True, "letzter_t": 0.0, "letzt": 0.0, "regel": "dal"}


def bereinigt(d) -> dict:
    d = d if isinstance(d, dict) else {}

    def zahl(k, lo, hi, typ=float):
        try:
            v = typ(float(d.get(k, STANDARD[k])))
        except (TypeError, ValueError):
            v = typ(STANDARD[k])
        return typ(min(max(v, lo), hi))
    return {"an": bool(d.get("an")), "stop": zahl("stop", 10, 20000, int), "t1": zahl("t1", 10, 50000, int),
            "t2": zahl("t2", 10, 50000, int), "be": zahl("be", 0, 20000, int), "pct1": zahl("pct1", 0, 100, int),
            "tf": d.get("tf") if d.get("tf") in TF_SEK else "1m", "seiten": d.get("seiten") if d.get("seiten") in ("beide", "long", "short") else "beide",
            "wolke": bool(d.get("wolke", True)), "nur_gold": bool(d.get("nur_gold", True)), "zonen": d.get("zonen") if d.get("zonen") in ("aus", "sperren", "nur") else "aus", "zonen_k": zahl("zonen_k", 0, 300, int), "nur": bool(d.get("nur")), "b_an": bool(d.get("b_an")), "b_k": zahl("b_k", 1, 300, int), "sessions": bool(d.get("sessions", True)), "mehrere": bool(d.get("mehrere", True)), "letzter_t": zahl("letzter_t", 0, 1e12), "letzt": zahl("letzt", 0, 1e12), "regel": "wolken" if d.get("regel") == "wolken" else "dal"}


def _log(text: str):
    try:
        paper._log("Golden DAL: " + text)
    except Exception:  # noqa: BLE001
        pass


def _zonen_pruefen(S, sym, bars, idx, t, seite, d):
    """Hat der Kurs innerhalb der letzten 'zonen_k' Kerzen (bis zur Aktivierungskerze) eine HTF-Zone beruehrt?
    Resistance -> nur Short erlaubt, Support -> nur Long. Beruehrt er beide, gilt die juengste. Gibt (erlaubt, Grund) zurueck."""
    try:
        zonen = S.zonen_fuer(sym) or []
    except Exception:  # noqa: BLE001
        zonen = []
    # Eine Beruehrung (Docht oder Koerper reicht) "schaltet die Zone scharf" und gilt, bis das naechste passende Dreieck gehandelt wurde.
    # Danach braucht es eine NEUE Beruehrung. Zaehlen tun nur Kerzen, nachdem die Zone im 30-Minuten-Chart entstanden ist
    # (der Wendepunkt braucht 5 Kerzen zur Bestaetigung; die Kerze, die die Zone bildet, beruehrt sie ja selbst).
    ab = float(d.get("letzter_t") or 0)
    k = int(d["zonen_k"])                 # 0 = bis zum naechsten Dreieck, sonst hoechstens so viele Kerzen zurueck
    start = 0 if k <= 0 else max(0, idx - k)
    letzte = {}
    for z in zonen:
        reif = (z["von"] + 6 * 1800) if z.get("von") else 0
        if reif > t:
            continue
        for j in range(idx, start - 1, -1):
            tj = bars[j][0]
            if tj <= ab or tj < reif:
                break
            if bars[j][3] <= z["oben"] and bars[j][2] >= z["unten"]:
                letzte[z["dir"]] = max(letzte.get(z["dir"], -1), j)
                break
    if not letzte:
        return (d["zonen"] != "nur"), "Der Kurs hat seit dem letzten Trade keine 30-Minuten-Zone berührt (Einstellung: nur an Zonen handeln)."
    j_r, j_s = letzte.get("resistance", -1), letzte.get("support", -1)
    if j_r == j_s:
        return True, ""                      # beide gleich frisch: keine klare Richtung, nicht einschraenken
    erlaubt = "sell" if j_r > j_s else "buy"
    if seite != erlaubt:
        return False, ("Der Kurs ist an/nach einer Resistance-Zone, erlaubt ist nur Short." if erlaubt == "sell"
                       else "Der Kurs ist an/nach einer Support-Zone, erlaubt ist nur Long.")
    return True, ""


def _bestaetigung_pruefen(dat, idx, seite, d):
    """Zweites Signal: Vor dem grossen Dreieck muessen innerhalb von 'b_k' Kerzen ALLE drei da gewesen sein, in der gleichen Richtung:
    der senkrechte Strich (Kreuzung 100/200), die Scalp-Blase (gruen oder blau, nicht grau) und ein kleines Dreieck. Die Reihenfolge ist egal.
    Es zaehlen nur Ereignisse nach dem letzten Golden-DAL-Trade (jedes Ereignis wird nur einmal verbraucht). Gibt (erfuellt, fehlt) zurueck."""
    bars = dat["bars"]
    ind, dl = dat.get("ind") or {}, dat.get("dal") or {}
    ab, von = float(d.get("letzter_t") or 0), max(0, idx - int(d["b_k"]))
    gut = lambda i: von <= i <= idx and bars[i][0] > ab
    strich = any(gut(c[0]) and ((c[1] == "up") == (seite == "buy")) for c in ind.get("cross") or [])
    blase = any(gut(s[0]) and s[1] == seite and (len(s) < 3 or s[2] != "grau") for s in ind.get("sig") or [])
    klein = any(gut(r[0]) and r[1] == seite for r in dl.get("roh") or [])
    fehlt = [n for n, ok in (("Strich (Kreuzung 100/200)", strich), ("Scalp-Blase", blase), ("kleines Dreieck", klein)) if not ok]
    return (not fehlt), ", ".join(fehlt)


WOLKEN_MARKE = "Wolken-Regel"


def _wolke_gruen(dat, idx=None):
    """True = gruene Wolke (EMA 9 ueber EMA 21), False = rote, None = nicht lesbar. idx None = letzte Kerze."""
    ind = (dat or {}).get("ind") or {}
    e9, e21 = ind.get("e9"), ind.get("e21")
    if not e9 or not e21:
        return None
    i = (min(len(e9), len(e21)) - 1) if idx is None else idx
    if i < 0 or i >= len(e9) or i >= len(e21) or e9[i] is None or e21[i] is None:
        return None
    return e9[i] > e21[i]


def _einstieg_wolken(S, d, jetzt):
    """Wolken-Regel: Rote Wolke im 15-Minuten-Chart UND im 1-Minuten-Chart UND ein rotes (kleines oder grosses) Golden-DAL-Dreieck im 1-Minuten-Chart
    = Short (gruen: Long). Fester Stop und festes Ziel (Ticks, Ziel 1 aus den Einstellungen). Der Trade endet in verwalten(), sobald die 1-Minuten-Wolke
    die Farbe wechselt. Alle anderen Filter (Zonen, Sessions, Zweitsignal) gelten hier nicht. Hoechstens ein Trade gleichzeitig."""
    a = S.AUTO
    sym = S.ysym_from_tv(S.TV_SYM)
    if not sym:
        return "kein Markt"
    if d["nur_gold"] and sym not in ("GC=F", "MGC=F"):
        return "nur Gold"
    dat = S.chart_data(sym, "1m", False, "alma")
    # ohne grosses Dreieck geht es trotzdem weiter: die Regel reagiert schon auf die kleinen (dat["dal"]["roh"])
    if not dat.get("ok") or not dat.get("dal") or len(dat.get("bars") or []) < 3:
        return "keine Daten"
    bars = dat["bars"]
    # es zaehlen die KLEINEN Dreiecke (jede Kerze ohne Docht); ein grosses Dreieck (Aktivierung) zaehlt ebenfalls, wenn es spaeter kommt
    kand = [(r[0], r[1]) for r in (dat["dal"].get("roh") or [])] + [(r[0], r[1]) for r in (dat["dal"].get("sig") or [])]
    if not kand:
        return "keine Daten"
    idx, seite = max(kand, key=lambda x: x[0])
    t, per = int(bars[idx][0]), 60
    if t <= d["letzt"]:
        return "kein neues Signal"
    jetzt = jetzt if jetzt is not None else time.time()
    if jetzt < t + per:
        return "Kerze laeuft noch"                             # erst nach Kerzenschluss, damit das kleine Dreieck nicht noch verschwindet
    a["dal"] = {**d, "letzt": float(t)}                       # dieses Signal ist ab jetzt "gesehen"
    S._auto_speichern()
    if jetzt - (t + per) > 120:
        return "Signal zu alt"
    if (seite == "buy" and d["seiten"] == "short") or (seite == "sell" and d["seiten"] == "long"):
        return "Richtung aus"
    g1 = _wolke_gruen(dat, idx)
    d15 = S.chart_data(sym, "15m", False, "alma")
    g15 = _wolke_gruen(d15)
    lang = seite == "buy"
    if g1 is None or g15 is None:
        _log("Wolken-Regel: Dreieck ignoriert, eine Wolke ist nicht lesbar.")
        return "keine Wolke"
    if g1 != lang or g15 != lang:
        _log(f"Wolken-Regel: {'Long' if lang else 'Short'}-Dreieck ignoriert (1-Min-Wolke {'grün' if g1 else 'rot'}, 15-Min-Wolke {'grün' if g15 else 'rot'}).")
        return "Wolken passen nicht"
    if any(p.get("quelle") == QUELLE for p in paper.K.get("positionen", [])):
        _log("Wolken-Regel: Dreieck ignoriert, es ist schon ein Golden-DAL-Trade offen.")
        return "Position offen"
    feeds = S.feeds_for([sym])
    f = feeds.get(sym)
    if not f:
        return "kein Kurs"
    pr = paper.preise(sym, f)
    px = pr["ask"] if lang else pr["bid"]
    tick = paper.meta(sym)["tick"]
    dr = 1 if lang else -1
    w = paper.regel_werte(sym)   # Gold Spot: eigene Werte aus dem Orderfeld
    st_t, zi_t = (w["sl"], w["tp"] or d["t1"]) if w else (d["stop"], d["t1"])
    res = {"einheiten": (w or {}).get("einheiten"), "entscheidung": "KAUFEN" if lang else "VERKAUFEN", "stop": round(px - dr * st_t * tick, 4), "ziel": round(px + dr * zi_t * tick, 4),   # festes Ziel: deine Standard-Ticks (Ziel 1, z. B. 150 = 1:3)
           "zusammenfassung": f"{WOLKEN_MARKE} {'Long' if lang else 'Short'}: 15-Min- und 1-Min-Wolke {'grün' if lang else 'rot'} + {'grünes' if lang else 'rotes'} Dreieck, Stop {st_t} Ticks, Ziel {zi_t} Ticks, Ausstieg auch, wenn die 1-Min-Wolke die Farbe wechselt"}
    ok, msg = paper.agent_trade(res, sym, feeds, quelle=QUELLE, tf="1m")
    _log(("Wolken-Regel: Trade eröffnet: " if ok else "Wolken-Regel: keine Order: ") + str(msg)[:160])
    return "eröffnet" if ok else "keine Order"


BE_AB, TRAIL_AB, TRAIL_ABSTAND = 50, 100, 50   # Ticks: ab 50 im Plus Stop auf Einstieg, ab 100 im Plus Trailing Stop mit 50 Ticks Abstand


def _stop_nachziehen(S, p, lang):
    """Break-Even und Trailing Stop fuer Wolken-Regel-Trades. Der Stop wird nur in Gewinnrichtung bewegt, nie zurueck."""
    try:
        feeds = S.feeds_for([p["sym"]])
        f = feeds.get(p["sym"])
        if not f:
            return
        pr = paper.preise(p["sym"], f)
        px = pr["bid"] if lang else pr["ask"]
        tick = paper.meta(p["sym"])["tick"]
        dr = 1 if lang else -1
        fav = ((px - p["einstieg"]) * dr) / tick
        w = paper.regel_werte(p["sym"])
        fk = w["sl"] / max(1, bereinigt(S.AUTO.get("dal"))["stop"]) if w else 1.0   # Gold Spot: Schwellen im gleichen Verhaeltnis wie der groessere Stop
        be_ab, tr_ab, tr_abst = BE_AB * fk, TRAIL_AB * fk, TRAIL_ABSTAND * fk
        ziel_sl = None
        if fav >= tr_ab:
            ziel_sl = round(px - dr * tr_abst * tick, 4)
        elif fav >= be_ab:
            ziel_sl = round(p["einstieg"], 4)
        if ziel_sl is None:
            return
        alt = p.get("sl")
        if alt is not None and ((ziel_sl <= alt) if lang else (ziel_sl >= alt)):
            return
        ok, _ = paper.aendern(p["id"], ziel_sl, p.get("tp"), feeds)
        if ok and (alt is None or abs(ziel_sl - alt) > tick * 0.5) and not p.get("wk_log_" + ("t" if fav >= tr_ab else "b")):
            p["wk_log_" + ("t" if fav >= tr_ab else "b")] = True
            _log("Wolken-Regel: " + (f"Trailing Stop aktiv ({tr_abst:g} Ticks Abstand)" if fav >= tr_ab else "Stop auf Break-Even") + f", Stop jetzt {ziel_sl}.")
    except Exception:  # noqa: BLE001
        import traceback
        traceback.print_exc()


def _verwalten_wolken(S, d):
    """"Wolke raus" gilt fuer JEDEN offenen 12er-Team-Trade, auch wenn der Stop von Hand verschoben wurde: Er wird geschlossen, sobald die
    1-Minuten-Wolke gegen seine Richtung dreht (die 15-Minuten-Wolke zaehlt nur beim Einstieg). Trades, die nicht in der Wolken-Regel eroeffnet
    wurden (z. B. VWAP 3 Min), koennen gegen die Wolke beginnen: bei ihnen zaehlt der Wechsel erst, wenn die Wolke vorher in Richtung war."""
    pos = [p for p in paper.K.get("positionen", []) if str(p.get("quelle", "")).startswith("Agent")]
    n = 0
    for p in pos:
        sym = p["sym"]
        lang = p["seite"] == "buy"
        wolken_regel = p.get("quelle") == QUELLE and str(p.get("notiz", "")).startswith(WOLKEN_MARKE)
        g1 = _wolke_gruen(S.chart_data(sym, "1m", False, "alma"))
        if g1 is None or g1 == lang:
            if g1 is not None:
                p["wolke_ok"] = True
            if wolken_regel:
                _stop_nachziehen(S, p, lang)   # Wolke noch passend: Break-Even ab 50 Ticks, danach Trailing Stop (50 Ticks Abstand) ab 100 Ticks
            continue
        if not wolken_regel and not p.get("wolke_ok"):
            continue
        feeds = S.feeds_for([sym])
        ok, _ = paper.schliessen(p["id"], feeds, f"Wolke raus: 1-Minuten-Wolke ist {'rot' if lang else 'grün'} geworden")
        if ok:
            _log(f"Wolke raus: {p.get('quelle')} beendet, die 1-Minuten-Wolke ist {'rot' if lang else 'grün'} geworden.")
            n += 1
    return n


def einstieg(S, jetzt: float | None = None) -> str:
    """Prueft, ob eine neue Aktivierung da ist, und eroeffnet dann den Trade. Gibt einen kurzen Statustext zurueck."""
    a = S.AUTO
    d = bereinigt(a.get("dal"))
    if not d["an"]:
        return "aus"
    if d["regel"] == "wolken":
        return _einstieg_wolken(S, d, jetzt)
    sym = S.ysym_from_tv(S.TV_SYM)
    if not sym:
        return "kein Markt"
    if d["nur_gold"] and sym not in ("GC=F", "MGC=F"):   # die Tick-Werte (Stop 350 usw.) sind auf Gold zugeschnitten
        return "nur Gold"
    dat = S.chart_data(sym, d["tf"], False, "alma")   # mit den ALMA-Linien deines Indikators (Strich, Blasen, Wolke)
    if not dat.get("ok") or not (dat.get("dal") or {}).get("sig") or len(dat.get("bars") or []) < 3:
        return "keine Daten"
    bars, (idx, seite) = dat["bars"], dat["dal"]["sig"][-1]
    t, per = int(bars[idx][0]), TF_SEK[d["tf"]]
    if t <= d["letzt"]:
        return "kein neues Signal"
    jetzt = jetzt if jetzt is not None else time.time()
    a["dal"] = {**d, "letzt": float(t)}                       # dieses Signal ist ab jetzt "gesehen", egal was daraus wird
    S._auto_speichern()
    if jetzt - (t + per) > max(120, per * 2):
        return "Signal zu alt"
    if d["sessions"] and not (2 <= dal.berlin_stunde(t) < 22):   # nur in den Sessions: Asia 2-8, London 8-14, New York 14-22 (Berliner Zeit)
        _log("Aktivierung ignoriert: Sie liegt ausserhalb der Sessions (22 bis 2 Uhr Berliner Zeit).")
        return "ausserhalb Session"
    if (seite == "buy" and d["seiten"] == "short") or (seite == "sell" and d["seiten"] == "long"):
        _log(f"Aktivierung {'Long' if seite == 'buy' else 'Short'} ignoriert (Richtung ausgeschaltet).")
        return "Richtung aus"
    if d["wolke"]:   # nur in Richtung der EMA-Wolke 9/21: gruene Wolke (EMA 9 ueber 21) = nur Long, rote Wolke = nur Short
        ind = dat.get("ind") or {}
        e9, e21 = ind.get("e9"), ind.get("e21")
        if not e9 or not e21 or idx >= len(e9) or idx >= len(e21):
            _log("Aktivierung ignoriert: die EMA-Wolke ist nicht lesbar.")
            return "keine Wolke"
        gruen = e9[idx] > e21[idx]
        if (seite == "buy") != gruen:
            _log(f"Aktivierung {'Long' if seite == 'buy' else 'Short'} ignoriert: Die EMA-Wolke ist {'grün' if gruen else 'rot'} "
                 f"(erlaubt ist nur {'Long' if gruen else 'Short'}).")
            return "gegen die Wolke"
    art = ""
    if d["zonen"] != "aus":   # Signal 1: 30-Minuten-Zonen: an/nach einer Resistance nur Short, an/nach einem Support nur Long
        ok_z, grund = _zonen_pruefen(S, sym, bars, idx, t, seite, d)
        ok_b, fehlt = _bestaetigung_pruefen(dat, idx, seite, d) if d["b_an"] else (False, "")
        if not ok_z and not ok_b:   # Signal 2 (eigener Einstieg): Strich + Blase + kleines Dreieck vor dem grossen Dreieck
            _log(f"Aktivierung {'Long' if seite == 'buy' else 'Short'} ignoriert: {grund}" + (f" Auch das Bestätigungs-Signal fehlt: {fehlt}." if d["b_an"] else ""))
            return "gegen die Zone"
        art = "Zone" if ok_z else f"Bestätigung (Strich, Blase, kleines Dreieck in {d['b_k']} Kerzen)"
    if not d["mehrere"] and any(p.get("quelle") == QUELLE for p in paper.K.get("positionen", [])):
        _log("Aktivierung ignoriert: Es ist schon eine Golden-DAL-Position offen (wie in der Strategie).")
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
    res = {"entscheidung": "KAUFEN" if lang else "VERKAUFEN", "stop": round(px - dr * d["stop"] * tick, 4), "ziel": round(px + dr * d["t2"] * tick, 4),
           "zusammenfassung": f"Golden DAL Aktivierung {'Long' if lang else 'Short'} ({d['tf']}): Stop {d['stop']}, Ziele {d['t1']} und {d['t2']} Ticks" + (f" · Signal: {art}" if art else "")}
    ok, msg = paper.agent_trade(res, sym, feeds, quelle=QUELLE, tf=str(d.get("tf") or "1m"))
    _log(("Trade eröffnet" + (f" ({art})" if art else "") + ": " if ok else "keine Order: ") + str(msg)[:160])
    if ok:
        a["dal"] = {**bereinigt(a.get("dal")), "letzter_t": float(t)}   # die Beruehrung ist verbraucht: fuer den naechsten Trade braucht es eine neue
        S._auto_speichern()
    return "eröffnet" if ok else "keine Order"


def verwalten(S) -> int:
    """Ziel 1 erreicht: 75 % schliessen und den Stop auf Einstieg plus Versatz ziehen. Gilt nur fuer Golden-DAL-Positionen."""
    d = bereinigt(S.AUTO.get("dal"))
    n0 = _verwalten_wolken(S, d)   # Wolken-Regel: Ausstieg bei Wolkenwechsel (laeuft immer, auch wenn die Regel gerade umgestellt wurde)
    pos = [p for p in paper.K.get("positionen", []) if p.get("quelle") == QUELLE and not p.get("dal_t1") and not str(p.get("notiz", "")).startswith(WOLKEN_MARKE)]
    if not pos:
        return n0
    feeds = S.feeds_for([p["sym"] for p in pos])
    n = 0
    for p in pos:
        f = feeds.get(p["sym"])
        if not f:
            continue
        pr = paper.preise(p["sym"], f)
        lang = p["seite"] == "buy"
        dr = 1 if lang else -1
        tick = paper.meta(p["sym"])["tick"]
        fav = (((pr["bid"] if lang else pr["ask"]) - p["einstieg"]) * dr) / tick
        if fav < d["t1"]:
            continue
        pid = p["id"]
        if d["pct1"] > 0:
            paper.teil_schliessen(pid, feeds, prozent=d["pct1"], grund="Teilverkauf")
        rest = next((x for x in paper.K.get("positionen", []) if x["id"] == pid), None)
        if rest:
            neu_sl = round(p["einstieg"] + dr * d["be"] * tick, 4)
            alt_sl = rest.get("sl")
            if alt_sl is None or (neu_sl > alt_sl if lang else neu_sl < alt_sl):
                paper.aendern(pid, neu_sl, rest.get("tp"), feeds)
            rest["dal_t1"] = True
        _log(f"Ziel 1 erreicht ({d['t1']} Ticks): {d['pct1']} % geschlossen, Stop auf Einstieg + {d['be']} Ticks.")
        n += 1
    return n


# --------------------------------------------------------------------------- Auswertung: lohnt sich die Strategie?
def auswertung(bereich: str = "alles", feeds: dict | None = None, jetzt: float | None = None) -> dict:
    """Kennzahlen NUR fuer die Golden-DAL-Trades (Herkunft 'Agent (Golden DAL)'). Ein Trade = eine Position, auch wenn sie in
    einem Teilverkauf und einem Rest geschlossen wurde. Alle Ergebnisse sind netto (nach Spread, Slippage und Gebuehren)."""
    jetzt = jetzt if jetzt is not None else time.time()
    heute = time.strftime("%Y-%m-%d", time.localtime(jetzt))
    grenze = {"heute": None, "woche": jetzt - 7 * 86400, "monat": jetzt - 30 * 86400, "alles": 0}.get(bereich, 0)
    gruppen: dict = {}
    for v in paper.K.get("verlauf", []):
        if v.get("quelle") != QUELLE:
            continue
        t = gruppen.setdefault(v["id"], {"id": v["id"], "seite": v["seite"], "einstieg": v["einstieg"], "zeit_auf": v.get("zeit_auf"), "pnl": 0.0,
                                         "zeit": 0.0, "teil": False, "hand": False, "ende": False, "grund": "", "ausstieg": None, "einheiten": 0.0})
        t["pnl"] += float(v["pnl"])
        t["zeit"] = max(t["zeit"], float(v["zeit"]))
        t["einheiten"] += float(v["einheiten"])
        if v.get("grund") in ("Teilverkauf", "Manueller Teilverkauf"):
            t["teil"] = True
            t["hand"] = t["hand"] or v.get("grund") == "Manueller Teilverkauf"
        else:
            t["ende"], t["grund"], t["ausstieg"] = True, v.get("grund", ""), v.get("ausstieg")
    alle = sorted((t for t in gruppen.values() if t["ende"]), key=lambda t: t["zeit"])
    if bereich == "heute":
        ts = [t for t in alle if time.strftime("%Y-%m-%d", time.localtime(t["zeit"])) == heute]
    else:
        ts = [t for t in alle if t["zeit"] >= (grenze or 0)]
    out: dict = {"ok": True, "bereich": bereich, "waehrung": paper.K.get("waehrung", "USD"), "n": len(ts), "gesamt_alle": len(alle)}
    # offene Golden-DAL-Positionen (schwebender Gewinn/Verlust)
    try:
        pos = [p for p in paper.zusammenfassung(feeds or {})["positionen"] if p.get("quelle") == QUELLE]
    except Exception:  # noqa: BLE001
        pos = [p for p in paper.K.get("positionen", []) if p.get("quelle") == QUELLE]
    out["offen"] = {"n": len(pos), "pnl": round(sum(float(p.get("pnl") or 0) for p in pos), 2)}
    if not ts:
        out["urteil"] = {"stufe": "leer", "text": "Noch keine abgeschlossenen Golden-DAL-Trades" + (" in diesem Zeitraum." if bereich != "alles" and alle else ".")}
        out["trades"], out["kurve"], out["tage"] = [], [], []
        return out
    n = len(ts)
    gew = [t for t in ts if t["pnl"] > 0]
    verl = [t for t in ts if t["pnl"] < 0]
    summe = sum(t["pnl"] for t in ts)
    sg, sv = sum(t["pnl"] for t in gew), sum(t["pnl"] for t in verl)
    ag = sg / len(gew) if gew else 0.0
    av = sv / len(verl) if verl else 0.0
    pf = (sg / abs(sv)) if verl and sv else None
    dauern = [t["zeit"] - t["zeit_auf"] for t in ts if t.get("zeit_auf")]
    kum, kurve, peak, mdd, serie, maxserie = 0.0, [], 0.0, 0.0, 0, 0
    for t in ts:
        kum += t["pnl"]
        kurve.append([int(t["zeit"]), round(kum, 2)])
        peak = max(peak, kum)
        mdd = max(mdd, peak - kum)
        serie = serie + 1 if t["pnl"] < 0 else 0
        maxserie = max(maxserie, serie)
    seiten = {}
    for k, name in (("buy", "long"), ("sell", "short")):
        s_ = [t for t in ts if t["seite"] == k]
        seiten[name] = {"n": len(s_), "pnl": round(sum(t["pnl"] for t in s_), 2),
                        "quote": round(100 * sum(1 for t in s_ if t["pnl"] > 0) / g_v) if (g_v := sum(1 for t in s_ if t["pnl"] != 0)) else None}
    gruende: dict = {}
    for t in ts:
        gruende[t["grund"] or "?"] = gruende.get(t["grund"] or "?", 0) + 1
    tage: dict = {}
    for t in ts:
        d = time.strftime("%Y-%m-%d", time.localtime(t["zeit"]))
        x = tage.setdefault(d, [0, 0.0])
        x[0] += 1
        x[1] += t["pnl"]
    g_v = sum(1 for t in ts if t["pnl"] != 0)
    quote = 100 * len(gew) / g_v if g_v else 0.0   # Break-Even zaehlt nicht mit
    noetig = (abs(av) / (ag + abs(av)) * 100) if gew and verl else None   # Trefferquote, die bei diesem Gewinn/Verlust-Verhaeltnis noetig ist
    out.update({
        "trefferquote": round(quote, 1), "noetige_quote": round(noetig, 1) if noetig is not None else None, "gesamtergebnis": round(summe, 2),
        "pro_trade": round(summe / n, 2), "profitfaktor": round(pf, 2) if pf is not None else None, "durchschnitt_gewinn": round(ag, 2),
        "durchschnitt_verlust": round(av, 2), "gewinner": len(gew), "verlierer": len(verl),
        "dauer_s": round(sum(dauern) / len(dauern)) if dauern else None,
        "bester": round(max(t["pnl"] for t in ts), 2), "schlechtester": round(min(t["pnl"] for t in ts), 2),
        "max_rueckgang": round(mdd, 2), "verlustserie": maxserie, "seiten": seiten, "gruende": gruende,
        "teilziel": round(100 * sum(1 for t in ts if t["teil"]) / n),
        "kurve": kurve, "tage": [{"datum": d, "n": x[0], "pnl": round(x[1], 2)} for d, x in sorted(tage.items())][-10:],
        "trades": [{"zeit": int(t["zeit"]), "zeit_auf": int(t["zeit_auf"]) if t.get("zeit_auf") else None, "seite": t["seite"], "einstieg": t["einstieg"],
                    "ausstieg": t["ausstieg"], "grund": t["grund"], "teil": t["teil"], "hand": t["hand"], "pnl": round(t["pnl"], 2)} for t in ts[-15:]][::-1],
    })
    w = out["waehrung"]
    if n < 30:
        stufe, text = "wenig", (f"Noch zu wenig Trades für ein Urteil: {n} von mindestens 30. Zwischenstand: {summe:+,.2f} {w}, Trefferquote {quote:.0f} %. "
                                "Erst ab etwa 30 Trades sagen die Zahlen etwas aus, ab etwa 100 sind sie belastbar.")
    elif pf is not None and pf >= 1.3 and summe / n > 0:
        stufe, text = "gut", (f"Bisher profitabel: im Schnitt {summe / n:+,.2f} {w} pro Trade, Profit-Faktor {pf:.2f} (über 1,3 ist gut). "
                              "Prüfe, ob das über mehrere Wochen und beide Richtungen so bleibt.")
    elif (pf is None and summe > 0) or (pf is not None and pf >= 1.0):
        stufe, text = "knapp", (f"Knapp im Plus (Profit-Faktor {pf:.2f}). Kleine Schwankungen können das schnell ins Minus drehen." if pf is not None
                                else "Bisher alle Trades im Plus, noch kein Verlust.")
    else:
        stufe, text = "schlecht", (f"Bisher nicht profitabel: {summe:+,.2f} {w}, Profit-Faktor {pf:.2f}. " if pf is not None else f"Bisher nicht profitabel: {summe:+,.2f} {w}. ")
        text += "Prüfe die Filter (Zonen, Wolke) und die Werte für Stop und Ziele, bevor du mit echtem Geld arbeitest."
    out["urteil"] = {"stufe": stufe, "text": text}
    return out
