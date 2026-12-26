"""Positions-Verwaltung durch das 12er-Team (nur Demo-Konto, Spielgeld).

Das Team eroeffnet Positionen mit Stop und Ziel (paper.agent_trade). Hier verwaltet es sie danach aktiv:
bei jedem Team-Lauf und dazwischen etwa jede Minute (nur im Echt-Modus, solange Agenten-Positionen offen sind).
Pro Position entscheidet das Sprachmodell: HALTEN, ANPASSEN (Stop/Ziel), TEILGEWINN oder SCHLIESSEN.

Feste Schutzregeln im Programm, unabhaengig vom Sprachmodell:
- Es werden nur Positionen mit Quelle "Agent ..." angefasst, nie deine manuellen.
- Der Stop darf nur naeher an den Kurs heran, nie weiter weg.
- Die Verwaltung eroeffnet keine neuen Positionen.
- Stop und Ziel bleiben im Konto aktiv, auch wenn das Sprachmodell einmal nicht antwortet.
Nur Spielgeld. Keine Anlageberatung.
"""
from __future__ import annotations

import json
import re
import time

import intraday
import paper
import teamsignale

VERW_SEK = 60  # Abstand der Zwischenpruefungen, solange Agenten-Positionen offen sind
V = {"running": False, "letzte": 0.0}
_LLM: dict = {"obj": None}
AKTIONEN = ("HALTEN", "ANPASSEN", "TEILGEWINN", "SCHLIESSEN")


def _seite(p: dict) -> str:
    return "Long" if p["seite"] == "buy" else "Short"


def agent_positionen(sym: str) -> list:
    with paper.LOCK:
        return [p for p in paper.K.get("positionen", []) if p["sym"] == sym and str(p.get("quelle", "")).startswith("Agent") and p.get("quelle") != "Agent (Golden DAL)"]


def hat_positionen(sym: str) -> bool:
    return bool(agent_positionen(sym))


def offen_text(S, sym: str) -> str:
    """Kurzer Text ueber die offenen Agenten-Positionen (fuer das Team und fuer die Verwaltung)."""
    ps = agent_positionen(sym)
    f = S.feeds_for([sym]).get(sym)
    if not ps or not f:
        return ""
    pr = paper.preise(sym, f)
    jetzt = time.time()
    zeilen = []
    for p in ps:
        buy = p["seite"] == "buy"
        px = pr["bid"] if buy else pr["ask"]
        sl0 = p.get("sl0") or p.get("sl")
        r = None
        if sl0 and abs(p["einstieg"] - sl0) > 0:
            r = (1 if buy else -1) * (px - p["einstieg"]) / abs(p["einstieg"] - sl0)
        pnl = paper._pnl(p, px)
        z = (f"#{p['id']} {_seite(p)} {p['einheiten']:g} {p['name']}, Einstieg {p['einstieg']}, "
             f"aktueller Stop {p.get('sl') or 'keiner'} (ursprünglicher Stop {sl0 or 'keiner'}), Ziel {p.get('tp') or 'keines'}, "
             f"aktueller Kurs {px:.4f}, offener Gewinn/Verlust {pnl:+,.2f} {paper.K.get('waehrung', 'USD')}")
        if r is not None:
            z += f" = {r:+.2f} R (1 R = ursprüngliches Risiko)"
        z += f", offen seit {int((jetzt - p['zeit']) / 60)} Min"
        if p.get("notiz"):
            z += f". Einstiegsgrund: {str(p['notiz'])[:160]}"
        zeilen.append(z)
    return "\n".join(zeilen)


def kontext(S, haupt: str) -> dict:
    """Kerzen und Zeitebenen-Analyse fuer eine Zwischenpruefung (wie beim Team-Lauf, aber ohne das Team)."""
    sym = S.ysym_from_tv(S.TV_SYM)
    hit = [(n, g) for g, L in S.scanner.UNIVERSE.items() for (n, s2) in L if s2 == sym]
    name, group = hit[0] if hit else (sym, "")
    S.mtf._CACHE.clear()
    an = S.mtf.analysiere(sym, name, group, S.tv_series_for(sym), 10)
    reihen = S.mtf.letzte_reihen(sym) or {}
    if not (reihen.get(haupt) or {}).get("rows"):
        raise RuntimeError(f"Für {intraday.LABEL[haupt]} gibt es keine Kerzen. Ist TradingView offen und zeigt den Markt?")
    return {"name": name, "symbol": sym, "haupt": haupt, "orient": intraday.ORIENT.get(haupt), "reihen": reihen,
            "analyse": an, "h": 10}


def _llm(S):
    g = getattr(S, "GRAPH", None)
    for nm in ("deep_thinking_llm", "quick_thinking_llm"):
        o = getattr(g, nm, None) if g is not None else None
        if o is not None:
            return o
    if _LLM["obj"] is None:
        from dotenv import load_dotenv
        for p in (S.ROOT / ".env", S.FW_DIR / ".env"):
            if p.exists():
                load_dotenv(p)
        from tradingagents.default_config import DEFAULT_CONFIG
        from tradingagents.llm_clients import create_llm_client
        c = DEFAULT_CONFIG
        _LLM["obj"] = create_llm_client(provider=c["llm_provider"], model=c["deep_think_llm"],
                                        base_url=c.get("backend_url")).get_llm()
    return _LLM["obj"]


def _text(resp) -> str:
    c = getattr(resp, "content", resp)
    if isinstance(c, list):
        c = "".join(x if isinstance(x, str) else str(x.get("text", "")) if isinstance(x, dict) else "" for x in c)
    return str(c or "")


def _json(text: str):
    m = re.search(r"\{.*\}", text or "", re.S)
    if not m:
        return None
    try:
        d = json.loads(m.group(0))
    except ValueError:
        return None
    return d if isinstance(d, dict) else None


def _prompt(S, ctx: dict, pos_text: str, team_res) -> str:
    lab = intraday.LABEL[ctx["haupt"]]
    rows = intraday._rows(ctx, ctx["haupt"])[-30:]
    kerzen = "\n".join(f"{intraday._zeit(r[0])},{intraday._n(r[1])},{intraday._n(r[2])},{intraday._n(r[3])},{intraday._n(r[4])}"
                       for r in rows)
    team = "Es liegt noch kein Urteil des 12er-Teams vor."
    if team_res:
        team = (f"Letztes Urteil des 12er-Teams (Uhrzeit {team_res.get('zeit', '?')}): {team_res.get('entscheidung') or '–'}; "
                f"Einstieg {team_res.get('einstieg')}, Stop {team_res.get('stop')}, Ziel {team_res.get('ziel')}. "
                f"Begründung: {team_res.get('zusammenfassung') or ''}")[:900]
    pb = ""
    if (getattr(S, "AUTO", None) or {}).get("playbook"):  # nur wenn der Schalter "Playbook an" gesetzt ist
        try:
            pb = S.playbook_text(6000)
        except Exception:  # noqa: BLE001
            pb = ""
    teile = [
        f"Du bist der Positions-Manager des 12er-Trading-Teams. Du verwaltest ausschließlich die bereits OFFENEN Positionen "
        f"des Teams in einem Demo-Konto (Spielgeld) für {ctx['name']}. Haupt-Chart: {lab}. Nur Information, keine Anlageberatung.",
        "",
        "REGELN:",
        "1. Standard ist HALTEN. Handle nur bei einem klaren Grund aus Kerzen, Indikatoren oder dem Urteil des Teams. Kein Aktionismus.",
        "2. Der Stop darf nur NÄHER an den Kurs heran, nie weiter weg. Er muss auf der richtigen Seite des Kurses liegen "
        "(Long: darunter, Short: darüber) und genug Abstand zur normalen Schwankung (ATR) haben, damit Rauschen ihn nicht auslöst.",
        "3. Ab etwa +1 R ist der Stop auf den Einstieg (Breakeven) sinnvoll; danach den Stop hinter die letzte Struktur nachziehen.",
        "4. TEILGEWINN: Schließe 10 bis 90 % der Position, wenn ein Ziel, ein Widerstand oder eine Unterstützung erreicht ist "
        "oder der Schwung nachlässt. Dazu kannst du gleichzeitig einen neuen Stop setzen.",
        "5. SCHLIESSEN: Wenn die Annahme der Position widerlegt ist (Trend gedreht, Struktur gebrochen, das Team urteilt klar in "
        "Gegenrichtung) oder der Gewinn sonst verloren geht.",
        "6. Das Ziel (Take-Profit) darfst du anpassen, wenn sich das Bild ändert.",
        "7. Du eröffnest keine neuen Positionen.",
        "",
        "OFFENE POSITIONEN:",
        pos_text,
        "",
        team,
        "",
        intraday.snapshot_text(ctx),
        "",
        f"Letzte {len(rows)} Kerzen des {lab}-Charts (Zeit UTC, Open, High, Low, Close):",
        kerzen,
    ]
    if pb:
        teile += ["", "Das Trading-Playbook des Nutzers (seine Methode; nur Wissen, nutze die Regeln zu Stop, Ziel und Ausstieg):", pb]
    try:  # deine gewaehlten Signale als Information fuer die Verwaltung
        sigt = teamsignale.text(ctx, (getattr(S, "AUTO", None) or {}).get("signale"))
    except Exception:  # noqa: BLE001
        sigt = ""
    if sigt:
        teile += ["", sigt]
    teile += [
        "",
        "ANTWORT: Gib ausschließlich ein JSON-Objekt aus, ohne weiteren Text, mit genau einem Eintrag je offener Position:",
        '{"positionen":[{"id":<Nummer>,"aktion":"HALTEN|ANPASSEN|TEILGEWINN|SCHLIESSEN","neuer_stop":<Zahl oder null>,'
        '"neues_ziel":<Zahl oder null>,"prozent":<10 bis 90 oder null>,"grund":"ein kurzer Satz auf Deutsch"}],'
        '"gesamt":"ein kurzer Satz auf Deutsch zur Lage"}',
    ]
    return "\n".join(teile)


def _anwenden(S, sym: str, antwort: dict, feeds: dict) -> list:
    meldungen = []
    erlaubt = {p["id"]: p for p in agent_positionen(sym)}
    for a in (antwort.get("positionen") or []):
        if not isinstance(a, dict):
            continue
        try:
            pid = int(a.get("id"))
        except (TypeError, ValueError):
            continue
        p = erlaubt.get(pid)
        if not p:
            continue  # nur offene Agenten-Positionen
        akt = str(a.get("aktion") or "HALTEN").upper().strip()
        if akt not in AKTIONEN:
            akt = "HALTEN"
        grund = str(a.get("grund") or "").strip()[:160]
        name = f"#{pid} {_seite(p)}"
        if akt == "HALTEN":
            S._team_log(f"Verwaltung {name}: halten. {grund}")
            continue
        if akt == "SCHLIESSEN":
            ok, m = paper.schliessen(pid, feeds, "Agent: Verwaltung")
            if ok:
                paper._log(f"Agenten-Verwaltung {name}: geschlossen. {grund}")
                meldungen.append(f"{name} geschlossen")
                S._team_log(f"Verwaltung {name}: geschlossen. {grund}")
            else:
                S._team_log(f"Verwaltung {name}: Schließen nicht möglich ({m}).")
            continue
        if akt == "TEILGEWINN":
            pz = paper._zahl(a.get("prozent"))
            pz = min(90.0, max(10.0, pz if pz else 50.0))
            ok, m = paper.teil_schliessen(pid, feeds, prozent=pz)
            if not ok:
                S._team_log(f"Verwaltung {name}: Teilgewinn nicht möglich ({m}).")
                continue
            paper._log(f"Agenten-Verwaltung {name}: Teilgewinn {pz:g} %. {grund}")
            meldungen.append(f"{name} {pz:g} % Teilgewinn")
            S._team_log(f"Verwaltung {name}: {pz:g} % Teilgewinn. {grund}")
            p = next((x for x in agent_positionen(sym) if x["id"] == pid), None)
            if p is None:
                continue
        neu_sl, neu_tp = paper._zahl(a.get("neuer_stop")), paper._zahl(a.get("neues_ziel"))
        sl, tp = p.get("sl"), p.get("tp")
        if neu_sl is not None and sl is not None and neu_sl != sl:
            enger = neu_sl >= sl if p["seite"] == "buy" else neu_sl <= sl
            if not enger:
                S._team_log(f"Verwaltung {name}: Stop {neu_sl:g} abgelehnt, der Stop darf nur näher an den Kurs.")
                neu_sl = None
        sl_neu = neu_sl if neu_sl is not None else sl
        tp_neu = neu_tp if neu_tp is not None else tp
        if (sl_neu, tp_neu) == (sl, tp):
            if akt == "ANPASSEN":
                S._team_log(f"Verwaltung {name}: keine Änderung nötig. {grund}")
            continue
        ok, m = paper.aendern(pid, sl_neu, tp_neu, feeds)
        if not ok:
            S._team_log(f"Verwaltung {name}: Änderung abgelehnt ({m})")
            continue
        teile = []
        if sl_neu != sl:
            teile.append(f"Stop {sl if sl is not None else '–'} → {sl_neu:g}")
        if tp_neu != tp:
            teile.append(f"Ziel {tp if tp is not None else '–'} → {tp_neu:g}")
        txt = ", ".join(teile)
        paper._log(f"Agenten-Verwaltung {name}: {txt}. {grund}")
        meldungen.append(f"{name} {txt}")
        S._team_log(f"Verwaltung {name}: {txt}. {grund}")
    return meldungen


def lauf(S, ctx: dict, team_res=None) -> list:
    """Ein Verwaltungs-Durchgang ueber die offenen Agenten-Positionen. Gibt die ausgefuehrten Aenderungen zurueck."""
    if not paper.K.get("settings", {}).get("auto_agent"):
        return []
    sym = ctx["symbol"]
    if not S.feeds_for([sym]).get(sym):
        return []
    pos_text = offen_text(S, sym)
    if not pos_text:
        return []
    S._team_log("Verwaltung: Das Team prüft die offenen Positionen …")
    try:
        antwort = _json(_text(_llm(S).invoke(_prompt(S, ctx, pos_text, team_res))))
    except Exception as exc:  # noqa: BLE001
        S._team_log(f"Verwaltung: Das Sprachmodell hat nicht geantwortet ({type(exc).__name__}). Stop und Ziel bleiben aktiv.")
        return []
    if not antwort:
        S._team_log("Verwaltung: Die Antwort war nicht lesbar. Stop und Ziel bleiben aktiv.")
        return []
    meld = _anwenden(S, sym, antwort, S.feeds_for([sym]))
    if antwort.get("gesamt"):
        S._team_log(f"Verwaltung: {str(antwort['gesamt'])[:200]}")
    with paper.LOCK:
        paper._speichern()
    return meld
