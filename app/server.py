"""Agenten-Büro: 3D-Oberfläche für die TradingAgents.

Startet einen kleinen lokalen Server (nur auf diesem Computer erreichbar):
    .venv\\Scripts\\python.exe agentenbuero\\server.py
Dann im Browser http://127.0.0.1:8765 öffnen.

- "Demo starten": simulierter Ablauf, kostet nichts (zum Anschauen/Testen).
- "Echte Analyse starten": echter Lauf des TradingAgents-Frameworks (nutzt den LLM-Zugang
  aus der .env und kostet Geld laut Anbieter).
- Klick auf einen Agenten: Aufgabe, Begründung, Bericht, Protokoll, und Fragen an genau diesen Agenten.
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import threading
import urllib.request
import time
import traceback
from datetime import date, datetime as _Zeitpunkt, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HERE = Path(__file__).resolve().parent
FW_DIR = Path(os.environ.get("TRADINGAGENTS_DIR") or (Path.home() / "Desktop" / "claude-workspace" / "TradingAgents"))  # Ordner mit dem Framework und der .env
try:  # Anbieter, Modell und Schluessel aus der .env laden, BEVOR das Framework importiert wird (es liest sie beim Import)
    from dotenv import load_dotenv as _load_env
    for _p in (ROOT / ".env", FW_DIR / ".env"):
        if _p.exists():
            _load_env(_p)
except ImportError:  # ohne die Framework-Umgebung laeuft nur die Demo
    pass


def _run(*a, **kw):
    """subprocess.run ohne aufblitzendes Konsolenfenster (wichtig im Hintergrundbetrieb, sonst oeffnet jeder node-Aufruf ein Fenster)."""
    if os.name == "nt":
        kw.setdefault("creationflags", 0x08000000)  # CREATE_NO_WINDOW
        kw.setdefault("stdin", subprocess.DEVNULL)
    return subprocess.run(*a, **kw)


sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(HERE))
import scanner  # Markt-Scanner (Vorfilter + Agenten-Analyse)
import mtf  # Zeitebenen-Analyse (1 Min bis 1 Woche)
import intraday  # Minuten-Chart fuer das 12er-Team
import paper as paper_haupt  # Demo-Konto (Spielgeld)
import importlib.util


def _paper_klon(name: str):
    """Zweite, voellig getrennte Kopie des Konto-Moduls (eigene Daten, eigenes Guthaben) fuer das Regel-Konto."""
    spec = importlib.util.spec_from_file_location(name, Path(__file__).resolve().parent / "paper.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


paper_regel = _paper_klon("paper_regel")   # Regel-Konto: dort handelt die Wolken-Regel (Golden DAL), getrennt vom Hauptkonto
paper_gast = _paper_klon("paper_gast")   # Konto der zweiten Person im WLAN (eigenes Spielgeld)
_TL = threading.local()   # welches Konto die gerade bearbeitete Anfrage anzeigt (Cookie "konto")


class _PaperProxy:
    def __getattr__(self, name):
        return getattr(getattr(_TL, "k", paper_haupt), name)


paper = _PaperProxy()   # Hauptkonto, ausser die Anfrage kommt mit Cookie konto=regel
import hmac, hashlib, secrets
import verwaltung  # Positions-Verwaltung durch das Team
import golden  # Golden-EMA-Indikatoren fuer den Chart
import dal  # Golden DAL V8.1 (EMA 20/50 und Signal-Dreiecke) fuer den Chart
import teamsignale  # deine Signale als Information fuer das 12er-Team
import vwap3  # VWAP-Durchbruch 3 Min (eigenes Signal des 12er-Teams KI)
import dal_handel  # Golden DAL: feste Regel, das Team handelt jede Aktivierung
PORT = int(os.environ.get("AGENTENBUERO_PORT", "8765"))

# --------------------------------------------------------------------------- Agenten
AGENTS = [
    # name, Anzeigename, Team, Rolle, Warum
    ("Market Analyst", "Markt-Analyst", "Analysten",
     "Liest Kurse und technische Indikatoren (Trend, Momentum, Volatilität).",
     "Ohne Kursbild gibt es keine Grundlage für einen Einstieg. Er sagt, ob der Markt steigt, fällt oder seitwärts läuft."),
    ("Sentiment Analyst", "Stimmungs-Analyst", "Analysten",
     "Wertet die Stimmung in sozialen Medien und Foren aus.",
     "Extreme Stimmung ist oft ein Gegenindikator: Wenn alle kaufen, ist wenig Luft nach oben."),
    ("News Analyst", "News-Analyst", "Analysten",
     "Liest aktuelle Nachrichten und Makro-Meldungen (Zinsen, Inflation, Politik).",
     "Nachrichten bewegen Gold und Indizes oft schneller als jeder Indikator."),
    ("Fundamentals Analyst", "Fundamental-Analyst", "Analysten",
     "Prüft Bilanzen, Kennzahlen und die wirtschaftliche Lage des Wertes.",
     "Zeigt, ob der Preis fundamental gerechtfertigt ist."),
    ("Bull Researcher", "Bulle (Pro-Kauf)", "Forschung",
     "Sammelt alle Argumente FÜR einen Kauf.",
     "Ein Streitgespräch gegen den Bären macht Schwächen jeder Idee sichtbar, bevor Geld riskiert wird."),
    ("Bear Researcher", "Bär (Pro-Verkauf)", "Forschung",
     "Sammelt alle Argumente GEGEN einen Kauf bzw. für einen Verkauf.",
     "Er prüft kritisch, was schiefgehen kann."),
    ("Research Manager", "Forschungs-Leiter", "Forschung",
     "Hört Bulle und Bär an und fällt ein Urteil mit Investitionsplan.",
     "Fasst die Debatte zu einer klaren Empfehlung zusammen."),
    ("Trader", "Trader", "Handel",
     "Macht aus dem Plan einen konkreten Handelsvorschlag (Richtung, Größe, Zeitpunkt).",
     "Übersetzt Analyse in eine ausführbare Idee."),
    ("Aggressive Analyst", "Risiko: Mutig", "Risiko",
     "Bewertet den Vorschlag aus Sicht hoher Risikobereitschaft.",
     "Zeigt, was man durch zu viel Vorsicht verpassen könnte."),
    ("Neutral Analyst", "Risiko: Neutral", "Risiko",
     "Wägt Chancen und Risiken ausgewogen ab.",
     "Der Mittelweg zwischen Mut und Vorsicht."),
    ("Conservative Analyst", "Risiko: Vorsichtig", "Risiko",
     "Bewertet den Vorschlag aus Sicht von Kapitalschutz.",
     "Zeigt, wie viel man im schlimmsten Fall verlieren kann."),
    ("Portfolio Manager", "Portfolio-Manager", "Entscheidung",
     "Trifft die endgültige Entscheidung: kaufen, halten oder verkaufen.",
     "Er ist der letzte Filter und trägt die Verantwortung für das Ergebnis."),
]
ANALYST_ORDER = ["market", "social", "news", "fundamentals"]
ANALYST_NAMES = {
    "market": "Market Analyst", "social": "Sentiment Analyst",
    "news": "News Analyst", "fundamentals": "Fundamentals Analyst",
}
REPORT_KEYS = {
    "market": "market_report", "social": "sentiment_report",
    "news": "news_report", "fundamentals": "fundamentals_report",
}

# --------------------------------------------------------------------------- Zustand
LOCK = threading.Condition()
STATE: dict = {}
VERSION = 0
GRAPH = None  # TradingAgentsGraph (für Fragen im echten Modus)
RUN_THREAD: threading.Thread | None = None


def _fresh_state(mode: str = "leer", ticker: str = "", day: str = "", analysts=None, playbook: bool = False) -> dict:
    active = {ANALYST_NAMES[k] for k in analysts if k in ANALYST_NAMES} if analysts else set(ANALYST_NAMES.values())
    agents = {}
    for name, label, team, role, why in AGENTS:
        agents[name] = {
            "name": name, "label": label, "team": team, "role": role, "why": why,
            "status": "pending", "task": "Wartet auf seinen Einsatz.", "report": "",
            "log": [], "enabled": (team != "Analysten") or name in active,
        }
    return {
        "mode": mode, "ticker": ticker, "date": day, "running": False,
        "finished": False, "error": "", "decision": "", "summary": "", "cost": None, "playbook": False, "agents": agents, "events": [],
        "started": time.time(),
    }


def bump():
    global VERSION
    with LOCK:
        VERSION += 1
        LOCK.notify_all()


def event(text: str, agent: str = ""):
    with LOCK:
        STATE["events"].append({"t": time.strftime("%H:%M:%S"), "agent": agent, "text": text})
        STATE["events"] = STATE["events"][-80:]


def set_agent(name: str, status: str | None = None, task: str | None = None,
              report: str | None = None, log: str | None = None):
    with LOCK:
        a = STATE["agents"].get(name)
        if not a:
            return
        changed = False
        if status and a["status"] != status:
            a["status"] = status
            changed = True
            if status == "in_progress":
                event(f"{a['label']} fängt an zu arbeiten.", name)
            elif status == "completed":
                event(f"{a['label']} ist fertig.", name)
        if task is not None and a["task"] != task:
            a["task"] = task
            changed = True
        if report is not None and report != a["report"]:
            a["report"] = report
            changed = True
        if log:
            a["log"].append({"t": time.strftime("%H:%M:%S"), "text": log})
            a["log"] = a["log"][-60:]
            changed = True
    if changed:
        bump()


# --------------------------------------------------------------------------- Demo
DEMO_TEXT = {
    "Market Analyst": ("Kurs und Indikatoren lesen", "Trend: Kurs über VWAP und EMA 9/21, Momentum steigend. Widerstand in der HTF-Zone 30 Min. Volatilität mittel. Fazit: kurzfristig leicht bullisch, aber wenig Platz bis zum Widerstand. (Demo-Text)"),
    "Sentiment Analyst": ("Stimmung auswerten", "Stimmung in Foren überwiegend positiv, aber nicht extrem. Kein Gegenindikator-Signal. (Demo-Text)"),
    "News Analyst": ("Nachrichten prüfen", "Heute: US-Preisdaten um 14:30 Uhr (mittel). Keine Zins-Überraschung erwartet. Risiko: kurzzeitig hektische Kerzen. (Demo-Text)"),
    "Fundamentals Analyst": ("Kennzahlen prüfen", "Rohstoff-/Index-Kennzahlen neutral. Keine neuen Daten, die die Lage ändern. (Demo-Text)"),
    "Bull Researcher": ("Argumente für Kauf sammeln", "Höhere Tiefs seit gestern, VWAP hält, drei Trends grün. Ziel: Widerstand bei der HTF-Zone. (Demo-Text)"),
    "Bear Researcher": ("Argumente dagegen sammeln", "Tages- und Wochentrend sind noch rot, Platz bis zum Widerstand ist klein, News um 14:30 Uhr. (Demo-Text)"),
    "Research Manager": ("Urteil fällen", "Entscheidung: abwarten. Kauf erst nach Schluss über dem 100/200-Band oder Rücklauf zum VWAP. (Demo-Text)"),
    "Trader": ("Handelsvorschlag formulieren", "Vorschlag: Long erst bei Bestätigung, Stop 300 Ticks, Ziele 400/800/1200. Aktuell keine Position. (Demo-Text)"),
    "Aggressive Analyst": ("Vorschlag mutig prüfen", "Man könnte schon jetzt klein einsteigen, das Risiko ist begrenzt. (Demo-Text)"),
    "Neutral Analyst": ("Vorschlag abwägen", "Abwarten ist vernünftig, solange der Kurs unter dem Band hängt. (Demo-Text)"),
    "Conservative Analyst": ("Vorschlag vorsichtig prüfen", "Mit News im Anmarsch lieber später. Kapitalschutz zuerst. (Demo-Text)"),
    "Portfolio Manager": ("Endentscheidung treffen", "HALTEN. Kein Einstieg jetzt; auf Bestätigung oder Rücklauf warten. (Demo-Text, keine Anlageberatung)"),
}


def run_demo(ticker: str, day: str, analysts):
    order = [ANALYST_NAMES[a] for a in ANALYST_ORDER if a in analysts]
    steps = order + ["Bull Researcher", "Bear Researcher", "Research Manager", "Trader",
                     "Aggressive Analyst", "Neutral Analyst", "Conservative Analyst", "Portfolio Manager"]
    event(f"Demo gestartet für {ticker} ({day}). Kein echter Lauf, keine Kosten.")
    for name in steps:
        task, text = DEMO_TEXT[name]
        set_agent(name, "in_progress", task=task, log=f"Aufgabe: {task}")
        time.sleep(1.4)
        set_agent(name, log="Sammelt Daten …")
        time.sleep(1.6)
        set_agent(name, "completed", task="Erledigt: " + task, report=text, log="Bericht fertig.")
        time.sleep(0.4)
    with LOCK:
        STATE["decision"] = "HALTEN (Demo)"
        STATE["summary"] = DEMO_TEXT["Portfolio Manager"][1]
        STATE["cost"] = {"tokens_in": 0, "tokens_out": 0, "usd": 0.0, "calls": 0, "estimated": False}
        STATE["running"] = False
        STATE["finished"] = True
    event("Demo fertig: Entscheidung HALTEN (Demo).")
    _save_history()
    bump()


# --------------------------------------------------------------------------- Echter Lauf
TEAM_CTX: dict = {"ctx": None}
def _txt(v) -> str:
    return v.strip() if isinstance(v, str) else ""


def run_real(ticker: str, day: str, analysts, playbook: bool = False):
    global GRAPH
    from dotenv import load_dotenv
    for _p in (ROOT / ".env", FW_DIR / ".env"):
        if _p.exists():
            load_dotenv(_p)
    from tradingagents.default_config import DEFAULT_CONFIG
    from tradingagents.graph.trading_graph import TradingAgentsGraph

    config = DEFAULT_CONFIG.copy()
    config["max_debate_rounds"] = 1
    config["max_risk_discuss_rounds"] = 1
    config["output_language"] = "German"
    ticker = STATE.get("fw") or ticker
    keys = tuple(a for a in ANALYST_ORDER if a in analysts)
    event(f"Echter Lauf für {ticker} ({day}) wird vorbereitet …")
    from cli.stats_handler import StatsCallbackHandler
    stats = StatsCallbackHandler()
    graph = TradingAgentsGraph(selected_analysts=keys, debug=False, config=config, callbacks=[stats])
    GRAPH = graph
    if playbook:
        pb = playbook_text(9000)
        dash = CONTEXT.get("dashboard") or []
        if dash:
            pb += chr(10) + chr(10) + "Aktueller Stand deiner Golden-EMA-Strategie (Dashboard im TradingView-Chart):" + chr(10) + chr(10).join(dash)
        if pb:
            orig = graph.propagator.create_initial_state

            def with_playbook(*a, **kw):
                kw["past_context"] = (kw.get("past_context") or "") + (
                    chr(10) + chr(10) + "Das Trading-Playbook des Nutzers (seine Methode; als zusätzliche Entscheidungsgrundlage bewerten, "
                    "nur Information, keine Anlageberatung):" + chr(10) + pb)
                return orig(*a, **kw)

            graph.propagator.create_initial_state = with_playbook
            event("Playbook des Nutzers wird dem Portfolio-Manager als Wissen mitgegeben.")
    tctx = TEAM_CTX.get("ctx")
    if tctx:
        orig_z = graph.propagator.create_initial_state

        def with_zeit(*a, **kw):
            kw["past_context"] = (kw.get("past_context") or "") + chr(10) + chr(10) + intraday.hint_text(tctx)
            try:  # deine gewaehlten Signale (VWAP, Wolke, Band, Scalp, DAL) als Information
                sig = teamsignale.text(tctx, AUTO.get("signale"))
                if sig:
                    kw["past_context"] += chr(10) + chr(10) + sig
                    event("Deine Signale (" + ", ".join(k for k, v in teamsignale.bereinigt(AUTO.get("signale")).items() if v) + ") werden dem Team mitgegeben.")
            except Exception:  # noqa: BLE001
                traceback.print_exc()
            return orig_z(*a, **kw)

        graph.propagator.create_initial_state = with_zeit
        event(f"Zeitrahmen: {intraday.LABEL[tctx['haupt']]}-Chart als Haupt-Chart.")
    first = ANALYST_NAMES[keys[0]]
    set_agent(first, "in_progress", task="Arbeitet …", log="Gestartet.")

    seen_ids = set()

    def handle_chunk(chunk):
        # Werkzeug-Aufrufe ins Protokoll des gerade arbeitenden Agenten
        working = next((n for n, a in STATE["agents"].items() if a["status"] == "in_progress"), None)
        for m in chunk.get("messages", []):
            mid = getattr(m, "id", None)
            if mid is not None:
                if mid in seen_ids:
                    continue
                seen_ids.add(mid)
            for tc in (getattr(m, "tool_calls", None) or []):
                tname = tc["name"] if isinstance(tc, dict) else tc.name
                if working:
                    set_agent(working, task=f"Nutzt Werkzeug: {tname}", log=f"Werkzeug: {tname}")
        # Analysten nach Berichten
        pending_found = False
        for k in keys:
            nm = ANALYST_NAMES[k]
            rep = _txt(chunk.get(REPORT_KEYS[k]))
            if rep:
                set_agent(nm, "completed", task="Bericht fertig.", report=rep, log="Bericht fertig.")
            elif not pending_found:
                pending_found = True
                if STATE["agents"][nm]["status"] != "in_progress":
                    set_agent(nm, "in_progress", task="Arbeitet …")
        # Forschung
        ids = chunk.get("investment_debate_state") or {}
        bull, bear, judge = _txt(ids.get("bull_history")), _txt(ids.get("bear_history")), _txt(ids.get("judge_decision"))
        if bull or bear:
            for nm in ("Bull Researcher", "Bear Researcher"):
                if STATE["agents"][nm]["status"] == "pending":
                    set_agent(nm, "in_progress", task="Debattiert …")
        if bull:
            set_agent("Bull Researcher", report=bull, task="Argumentiert für Kauf.")
        if bear:
            set_agent("Bear Researcher", report=bear, task="Argumentiert dagegen.")
        if judge:
            set_agent("Bull Researcher", "completed", task="Debatte beendet.")
            set_agent("Bear Researcher", "completed", task="Debatte beendet.")
            set_agent("Research Manager", "completed", task="Urteil gefällt.", report=judge, log="Urteil gefällt.")
        # Trader
        tp = _txt(chunk.get("trader_investment_plan"))
        if tp:
            set_agent("Trader", "completed", task="Handelsvorschlag fertig.", report=tp, log="Vorschlag fertig.")
        elif judge and STATE["agents"]["Trader"]["status"] == "pending":
            set_agent("Trader", "in_progress", task="Formuliert den Handelsvorschlag.")
        # Risiko
        rs = chunk.get("risk_debate_state") or {}
        for key, nm in (("aggressive_history", "Aggressive Analyst"), ("neutral_history", "Neutral Analyst"),
                        ("conservative_history", "Conservative Analyst")):
            h = _txt(rs.get(key))
            if h:
                if STATE["agents"][nm]["status"] == "pending":
                    set_agent(nm, "in_progress", task="Bewertet das Risiko.")
                set_agent(nm, report=h)
        rj = _txt(rs.get("judge_decision"))
        if rj:
            for nm in ("Aggressive Analyst", "Neutral Analyst", "Conservative Analyst"):
                set_agent(nm, "completed", task="Risiko bewertet.")
            set_agent("Portfolio Manager", "completed", task="Entscheidung getroffen.", report=rj, log="Entscheidung getroffen.")
        elif tp and STATE["agents"]["Portfolio Manager"]["status"] == "pending":
            set_agent("Portfolio Manager", "in_progress", task="Wartet auf die Risiko-Bewertung.")

    class StreamProxy:
        """Reicht jeden Zwischenstand des Frameworks an die Oberfläche weiter."""

        def __init__(self, inner):
            self._inner = inner

        def stream(self, *a, **kw):
            for chunk in self._inner.stream(*a, **kw):
                try:
                    handle_chunk(chunk)
                except Exception:  # noqa: BLE001
                    traceback.print_exc()
                yield chunk

        def __getattr__(self, name):
            return getattr(self._inner, name)

    graph.graph = StreamProxy(graph.graph)
    graph.debug = True  # Framework streamt dann Schritt für Schritt (gleiches Ergebnis wie sonst)
    final_state, signal = graph.propagate(ticker, day)
    st = stats.get_stats()
    ti, to = st.get("tokens_in", 0), st.get("tokens_out", 0)
    # grobe Schätzung (Flash-Lite-Preisklasse: 0,10 $/Mio. Eingabe, 0,40 $/Mio. Ausgabe)
    usd = ti / 1e6 * 0.10 + to / 1e6 * 0.40
    with LOCK:
        STATE["decision"] = str(signal)
        STATE["summary"] = STATE["agents"]["Portfolio Manager"]["report"][:700]
        STATE["cost"] = {"tokens_in": ti, "tokens_out": to, "usd": round(usd, 4), "calls": st.get("llm_calls", 0), "estimated": True}
        STATE["running"] = False
        STATE["finished"] = True
    event(f"Lauf fertig. Entscheidung: {signal}")
    _save_history()
    bump()


def start_run(mode: str, ticker: str, day: str, analysts, playbook: bool = False, follow_tv: bool = True):
    global STATE, RUN_THREAD
    with LOCK:
        if STATE.get("running"):
            return False, "Es läuft bereits ein Durchgang."
        inst = resolve_instrument(ticker)
        CUR["inst"] = inst
        STATE = _fresh_state(mode, inst["label"], day, analysts)
        STATE["fw"] = inst["fw"]
        STATE["playbook"] = bool(playbook)
        STATE["running"] = True
        STATE["started"] = time.time()

    def target():
        try:
            if follow_tv:
                switch_tradingview(CUR["inst"])
            if mode == "demo":
                run_demo(ticker, day, analysts)
            else:
                run_real(ticker, day, analysts, playbook)
        except Exception as exc:  # noqa: BLE001
            traceback.print_exc()
            with LOCK:
                STATE["error"] = f"{type(exc).__name__}: {exc}"
                STATE["running"] = False
            event(f"FEHLER: {type(exc).__name__}: {exc}")
            bump()

    RUN_THREAD = threading.Thread(target=target, daemon=True)
    RUN_THREAD.start()
    bump()
    return True, "gestartet"


# --------------------------------------------------------------------------- Demo-Konto: Kurse und Pruefung
_YCACHE: dict = {}


TV_LAST: dict = {}


_LAST_MID: dict = {}  # zuletzt akzeptierter Kurs je Markt


def _plausibel(sym: str, mid: float) -> bool:
    """Schutz vor falschen Kursen (z. B. ein anderer Markt im TradingView-Chart, etwa beim Wechsel auf Silber):
    gegenueber dem zuletzt akzeptierten Kurs sind hoechstens 10 % Sprung erlaubt, ohne letzten Kurs gegenueber offenen Positionen 25 %."""
    c = _LAST_MID.get(sym)
    if c and time.time() - c[0] < 6 * 3600:
        return abs(mid / c[1] - 1) <= 0.10
    refs = [x.get("einstieg") or x.get("preis") for x in list(paper.K.get("positionen", [])) + list(paper.K.get("orders", [])) if x.get("sym") == sym]
    return all(abs(mid / r - 1) <= 0.25 for r in refs if r)


_LIVE_ZEIT: dict = {}  # wann je Markt zuletzt ein TradingView-Kurs kam


def _ersatz(sym: str) -> bool:
    """True, wenn fuer diesen Markt eigentlich TradingView zustaendig ist: Dann ist ein Yahoo-Kurs nur ein ungenauer Ersatz."""
    if time.time() - _LIVE_ZEIT.get(sym, 0) < 6 * 3600:
        return True
    if any(x.get("sym") == sym and x.get("live", True) for x in list(paper.K.get("positionen", [])) + list(paper.K.get("orders", []))):
        return True
    return any(s and tv_symbol_ok(s, sym) for s in (TV_SYM, TV_AKTIV.get("sym")))


def price_feed(sym: str):
    """Aktueller Kurs: TradingView (live), sonst Yahoo (evtl. verzoegert). Unplausible Spruenge werden verworfen."""
    m = TV_LAST  # letzter Stand aus deinem TradingView-Chart (unabhaengig vom Analyse-Lauf)
    try:
        alter = time.time() - m.get("t", 0)
        if m.get("bars") and tv_symbol_ok(m.get("symbol", ""), sym) and alter < (150 if TVX["running"] else 25):
            mid = float(m["bars"][-1][4])
            if _plausibel(sym, mid):
                _LAST_MID[sym] = (time.time(), mid)
                _LIVE_ZEIT[sym] = time.time()
                return {"mid": mid, "bars": m["bars"], "quelle": "TradingView live", "live": True}
            TV_ERR.update(text=f"TradingView zeigt einen unplausiblen Kurs ({mid:g}) für diesen Markt (anderer Markt im Chart?). Er wird ignoriert.", t=time.time())
    except Exception:  # noqa: BLE001
        pass
    c = _YCACHE.get(sym)
    if c and time.time() - c[0] < 8:
        return dict(c[1], ersatz=_ersatz(sym))
    try:
        rows = mtf.fetch(sym, "1m", "1d")
        feed = {"mid": float(rows[-1][4]), "bars": [[r[0], r[1], r[2], r[3], r[4]] for r in rows[-40:]],
                "quelle": "Yahoo (evtl. verzögert)", "live": False}
        if not _plausibel(sym, feed["mid"]):
            return None
        _LAST_MID[sym] = (time.time(), feed["mid"])
        _YCACHE[sym] = (time.time(), feed)
        return dict(feed, ersatz=_ersatz(sym))
    except Exception:  # noqa: BLE001
        return dict(c[1], ersatz=_ersatz(sym)) if c else None


def feeds_for(extra=()):
    syms = {p["sym"] for p in paper.K.get("positionen", [])} | {o["sym"] for o in paper.K.get("orders", [])} | set(extra)
    out = {}
    for s in syms:
        f = price_feed(s)
        if f:
            out[s] = f
    return out


def presets_auf_alle(data: dict):
    """Uebertraegt die Stop-/Ziel-Voreinstellungen (Ticks) eines Marktes auf alle anderen Maerkte:
    gleiche Abstaende in Prozent vom Kurs, damit das CRV (Ziel zu Stop) exakt gleich bleibt."""
    src = str(data.get("symbol") or "")
    rows = paper._preset_ok(data.get("presets"))
    fs = price_feed(src) if src else None
    if not fs or src not in paper.META:
        return False, "Kurs des Quellmarktes nicht verfügbar."
    ts, ps = paper.meta(src)["tick"], fs["mid"]
    neu, fehlt = {}, []
    for sym, m in paper.META.items():
        if sym == src:
            neu[sym] = rows
            continue
        f = price_feed(sym)
        if not f:
            fehlt.append(m["name"])
            continue
        faktor = (f["mid"] / ps) * (ts / m["tick"])
        out = []
        for r in rows:
            sl = r["sl"] * faktor
            st = 10 ** max(0, len(str(int(sl))) - 3)   # 3 gueltige Stellen
            sl = max(1, int(round(sl / st) * st))
            tp = max(1, int(round(sl * r["tp"] / r["sl"] / st) * st))
            out.append({"name": r["name"], "sl": sl, "tp": tp})
        neu[sym] = out
    ok, msg = paper.einstellungen({"presets_sym": neu})
    if ok:
        msg = f"Voreinstellungen auf {len(neu)} Märkte übertragen (gleiches CRV)." + (f" Ohne Kurs, nicht übertragen: {', '.join(fehlt)}." if fehlt else "")
    return ok, msg


def paper_loop(modul=None):
    _TL.k = modul or paper_haupt
    while True:
        try:
            if paper.K.get("positionen") or paper.K.get("orders"):
                paper.pruefen(feeds_for())
            paper.kurve_punkt(feeds_for())
        except Exception:  # noqa: BLE001
            traceback.print_exc()
        time.sleep(1)   # Stop-Loss, Take-Profit und Orders jede Sekunde pruefen


# --------------------------------------------------------------------------- 12er-Team fuer den Minuten-Chart
TEAM: dict = {"running": False, "phase": "bereit", "mode": "", "haupt": "1m", "name": "", "result": None, "error": "", "log": []}


def _team_log(text: str):
    TEAM["log"] = (TEAM["log"] + [{"t": time.strftime("%H:%M:%S"), "text": text}])[-30:]
    event(text)


def team_run(mode: str, haupt: str):
    restore = None
    original_demo = dict(DEMO_TEXT)
    try:
        TEAM.update(running=True, phase="daten", mode=mode, haupt=haupt, result=None, error="", log=[])
        sym = ysym_from_tv(TV_SYM)
        hit = [(n, g) for g, L in scanner.UNIVERSE.items() for (n, s2) in L if s2 == sym]
        name, group = hit[0] if hit else (sym, "")
        TEAM["name"] = name
        _team_log(f"Kerzen für {name} werden geholt (TradingView, sonst Yahoo) …")
        mtf._CACHE.clear()
        an = mtf.analysiere(sym, name, group, tv_series_for(sym), 10)
        reihen = mtf.letzte_reihen(sym) or {}
        if not (reihen.get(haupt) or {}).get("rows"):
            raise RuntimeError(f"Für {intraday.LABEL[haupt]} gibt es keine Kerzen. Ist TradingView offen und zeigt den Markt?")
        ctx = {"name": name, "symbol": sym, "haupt": haupt, "orient": intraday.ORIENT.get(haupt), "reihen": reihen,
               "analyse": an, "h": 10}
        try:
            ctx["offen"] = verwaltung.offen_text(sys.modules[__name__], sym)
        except Exception:  # noqa: BLE001
            ctx["offen"] = ""
        fw = scanner.FW_MAP.get(sym, sym)
        TEAM["phase"] = "team"
        if mode == "demo":
            intraday.demo_texte(sys.modules[__name__], ctx)
        else:
            TEAM_CTX["ctx"] = ctx
            restore = intraday.install(ctx)
        _team_log(f"Das 12er-Team arbeitet am {intraday.LABEL[haupt]}-Chart ({'Demo' if mode == 'demo' else 'echt'}) …")
        ok, msg = start_run(mode, fw, str(date.today()), ["market", "news"], bool(AUTO.get("playbook")), False)
        if not ok:
            raise RuntimeError(msg)
        scanner.SCAN["stop"] = False
        scanner.wait_run(sys.modules[__name__])
        res = scanner.snapshot(sys.modules[__name__], {"symbol": sym, "name": name, "group": group}, mode)
        res.update(haupt=haupt, haupt_label=intraday.LABEL[haupt], kerzen_h=10)
        TEAM["result"] = res
        TEAM["phase"] = "fertig"
        _team_log(f"Fertig: {res.get('entscheidung') or res.get('fehler') or '–'}")
        verw = []
        if mode == "real" and not res.get("fehler"):
            try:  # erst die offenen Positionen verwalten, dann ueber eine neue Order entscheiden
                verw = verwaltung.lauf(sys.modules[__name__], ctx, res)
            except Exception as exc2:  # noqa: BLE001
                traceback.print_exc()
                _team_log(f"Verwaltung: FEHLER {exc2}")
        if AUTO["an"] and AUTO["tag_stopp"] == date.today().isoformat():
            res["konto"] = "Tagesgrenze erreicht, keine Order"
            _team_log("Demo-Konto: Tagesgrenze erreicht, keine Order.")
        elif not res.get("fehler"):
            ok2, msg2 = paper.agent_trade(res, sym, feeds_for([sym]), tf=str(AUTO.get("haupt") or ""))
            res["konto"] = msg2
            _team_log(f"Demo-Konto: {msg2}")
        if verw:
            res["konto"] = (res.get("konto") or "–") + " · Verwaltung: " + "; ".join(verw)
    except Exception as exc:  # noqa: BLE001
        traceback.print_exc()
        TEAM.update(phase="fehler", error=f"{type(exc).__name__}: {exc}")
        _team_log(f"FEHLER: {exc}")
    finally:
        if restore:
            try:
                restore()
            except Exception:  # noqa: BLE001
                pass
        TEAM_CTX["ctx"] = None
        DEMO_TEXT.clear()
        DEMO_TEXT.update(original_demo)
        TEAM["running"] = False


AUTO_FILE = HERE / "autoteam.json"
AUTO: dict = {"an": False, "mode": "demo", "haupt": "3m", "intervall": 3, "max_tag": 20,
              "tag_ziel": 0.0, "tag_verlust": 0.0, "tag_zu": False, "tag_stopp": "", "tag_grund": "", "tag_ergebnis": 0.0,
              "datum": "", "laeufe": 0, "naechster": 0.0, "lief": False, "fehler": 0, "status": "Aus", "verlauf": [], "playbook": False, "aus_von_hand": False,
              "signale": dict(teamsignale.STANDARD), "dal": dict(dal_handel.STANDARD)}


def _auto_laden():
    try:
        d = json.loads(AUTO_FILE.read_text(encoding="utf-8"))
        for k in ("mode", "haupt", "intervall", "max_tag", "datum", "laeufe", "tag_ziel", "tag_verlust", "tag_zu", "tag_stopp", "tag_grund", "playbook", "signale", "dal", "aus_von_hand"):
            if k in d:
                AUTO[k] = d[k]
        AUTO["signale"] = teamsignale.bereinigt(AUTO.get("signale"))
        AUTO["dal"] = dal_handel.bereinigt(AUTO.get("dal"))
        paper.NUR_DAL = bool(AUTO["dal"]["nur"])
        AUTO["verlauf"] = d.get("verlauf", [])[:8]
    except Exception:  # noqa: BLE001
        pass


def _auto_speichern():
    try:
        d = {k: AUTO[k] for k in ("mode", "haupt", "intervall", "max_tag", "datum", "laeufe", "verlauf", "tag_ziel", "tag_verlust", "tag_zu", "tag_stopp", "tag_grund", "playbook", "signale", "dal", "aus_von_hand")}
        tmp = AUTO_FILE.with_suffix(".tmp")
        tmp.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
        os.replace(tmp, AUTO_FILE)
    except Exception:  # noqa: BLE001
        traceback.print_exc()


def auto_status() -> dict:
    a = AUTO
    rest = max(0, int(a["naechster"] - time.time())) if a["an"] and not TEAM["running"] and not a["lief"] and a["naechster"] else None
    return {"an": a["an"], "aus_von_hand": a["aus_von_hand"], "mode": a["mode"], "haupt": a["haupt"], "intervall": a["intervall"], "max_tag": a["max_tag"],
            "laeufe": a["laeufe"], "arbeitet": bool(TEAM["running"]), "phase": TEAM.get("phase", ""), "naechster_in": rest,
            "status": a["status"], "verlauf": a["verlauf"][:5], "tag_ziel": a["tag_ziel"], "tag_verlust": a["tag_verlust"],
            "tag_zu": a["tag_zu"], "tag_gestoppt": a["tag_stopp"] == date.today().isoformat(), "tag_grund": a["tag_grund"],
            "tag_ergebnis": round(a["tag_ergebnis"], 2), "playbook": bool(a.get("playbook")),
            "signale": teamsignale.bereinigt(a.get("signale")), "signale_namen": teamsignale.SIGNALE, "dal": dal_handel.bereinigt(a.get("dal")), "dal_status": a.get("dal_status") or ""}


def auto_setzen(d: dict):
    a = AUTO
    try:
        if d.get("mode") in ("demo", "real"):
            a["mode"] = d["mode"]
        if d.get("haupt") in ("1m", "3m", "5m", "15m"):
            a["haupt"] = d["haupt"]
        if "intervall" in d:
            v = int(float(str(d["intervall"]).replace(",", ".")))
            if not 1 <= v <= 240:
                return False, "Abstand: 1 bis 240 Minuten."
            a["intervall"] = v
        if "max_tag" in d:
            v = int(float(str(d["max_tag"]).replace(",", ".")))
            if not 1 <= v <= 500:
                return False, "Läufe pro Tag: 1 bis 500."
            a["max_tag"] = v
    except (TypeError, ValueError):
        return False, "Bitte Zahlen eingeben."
    try:
        grenzen = False
        for k in ("tag_ziel", "tag_verlust"):
            if k in d:
                v = float(str(d[k]).replace(",", ".") or 0)
                if not 0 <= v <= 1e9:
                    return False, "Tagesziel und Verlustgrenze: 0 (aus) oder eine positive Zahl."
                a[k] = v
                grenzen = True
        if "tag_zu" in d:
            a["tag_zu"] = bool(d["tag_zu"])
        if "playbook" in d:
            a["playbook"] = bool(d["playbook"])
        if "signale" in d:
            a["signale"] = teamsignale.bereinigt(d["signale"])
        if "dal" in d and isinstance(d["dal"], dict):
            alt = a.get("dal") or {}
            neu = dal_handel.bereinigt({**alt, **d["dal"], "letzt": alt.get("letzt", 0)})
            if neu["an"] and not alt.get("an"):
                neu["letzt"] = time.time()   # beim Einschalten werden keine alten Signale gehandelt
            a["dal"] = neu
            paper.NUR_DAL = bool(neu["nur"])
        if grenzen:  # neue Grenzen: Tag darf weiterlaufen, falls sie noch nicht erreicht sind
            a["tag_stopp"] = ""
            a["tag_grund"] = ""
    except (TypeError, ValueError):
        return False, "Bitte Zahlen eingeben."
    extra = {k: d[k] for k in ("agent_einheiten", "max_open", "size_mode", "risk_pct") if k in d}
    if extra:
        ok, msg = paper.einstellungen(extra)
        if not ok:
            return False, msg
    if "an" in d:
        a["aus_von_hand"] = not d["an"]   # deine Wahl am Schalter bleibt auch ueber Neustarts erhalten
        if d["an"] and not a["an"]:
            a.update(an=True, naechster=time.time(), lief=False, fehler=0, status="Eingeschaltet, erster Lauf startet gleich.")
            paper_haupt.einstellungen({"auto_agent": True})
        elif not d["an"] and a["an"]:
            a.update(an=False, status="Aus")
            paper_haupt.einstellungen({"auto_agent": False})
    _auto_speichern()
    return True, "Gespeichert."


def _verw_run():
    a = AUTO
    try:
        ctx = verwaltung.kontext(sys.modules[__name__], a["haupt"])
        msgs = verwaltung.lauf(sys.modules[__name__], ctx, TEAM.get("result"))
        if msgs:
            a["verlauf"].insert(0, {"t": time.strftime("%H:%M"), "haupt": a["haupt"], "text": ("Verwaltung: " + "; ".join(msgs))[:120]})
            del a["verlauf"][8:]
            _auto_speichern()
    except Exception as exc:  # noqa: BLE001
        traceback.print_exc()
        _team_log(f"Verwaltung: FEHLER {exc}")
    finally:
        verwaltung.V["letzte"] = time.time()
        verwaltung.V["running"] = False


def verw_tick():
    """Zwischenpruefung der offenen Agenten-Positionen (etwa jede Minute, nur im Echt-Modus)."""
    if AUTO["mode"] != "real" or not TV_SYM or TEAM["running"] or STATE.get("running") or scanner.SCAN.get("running"):
        return
    if verwaltung.V["running"] or time.time() - verwaltung.V["letzte"] < verwaltung.VERW_SEK:
        return
    if not verwaltung.hat_positionen(ysym_from_tv(TV_SYM)):
        return
    verwaltung.V["running"] = True
    threading.Thread(target=_verw_run, daemon=True).start()


def _auto_tick():
    a = AUTO
    try:  # offene Golden-DAL-Positionen verwalten (Ziel 1, Stop nachziehen), auch wenn das Team gerade pausiert
        dal_handel.verwalten(sys.modules[__name__])
        vwap3.verwalten(sys.modules[__name__])
    except Exception:  # noqa: BLE001
        traceback.print_exc()
    if not a["an"]:
        return
    heute = date.today().isoformat()
    if a["datum"] != heute:
        a.update(datum=heute, laeufe=0)
    try:  # Tagesziel / Verlustgrenze
        erg = paper.agent_tages_ergebnis(feeds_for())  # nur Trades des Teams, deine manuellen zaehlen nicht
        a["tag_ergebnis"] = erg
        if a["tag_stopp"] != heute:
            grund = ""
            if a["tag_ziel"] > 0 and erg >= a["tag_ziel"]:
                grund = f"Tagesziel erreicht (+{erg:,.2f})"
            elif a["tag_verlust"] > 0 and erg <= -a["tag_verlust"]:
                grund = f"Verlustgrenze erreicht ({erg:,.2f})"
            if grund:
                a["tag_stopp"], a["tag_grund"] = heute, grund
                n = paper.agent_schliessen(feeds_for()) if a["tag_zu"] else 0
                paper._log("Agenten: " + grund + ", Team pausiert bis morgen" + (f", {n} Position(en) geschlossen." if n else "."))
                _auto_speichern()
    except Exception:  # noqa: BLE001
        traceback.print_exc()
    verw_tick()  # offene Positionen werden auch nach Tagesgrenze oder Tageslimit weiter verwaltet
    if a["tag_stopp"] != heute:
        try:  # Golden DAL: jede neue Aktivierung handeln (nur wenn in den Team-Einstellungen eingeschaltet)
            a["dal_status"] = dal_handel.einstieg(sys.modules[__name__])
        except Exception:  # noqa: BLE001
            traceback.print_exc()
        try:  # eigenes Signal: VWAP-Durchbruch im 3-Minuten-Chart
            a["vwap3_status"] = vwap3.einstieg(sys.modules[__name__])
        except Exception:  # noqa: BLE001
            traceback.print_exc()
    if a["tag_stopp"] == heute:
        a["status"] = a["tag_grund"] + " – Team pausiert bis morgen."
        if not TEAM["running"]:
            a["lief"] = False
        return
    if (a.get("dal") or {}).get("nur") and not TEAM["running"]:   # nur Golden DAL: die Agenten laufen nicht (spart auch die Kosten)
        a["status"] = "Nur Golden DAL: Die Agenten laufen nicht, gehandelt wird nach deiner Regel."
        return
    if TEAM["running"]:
        a["status"] = "Das Team arbeitet gerade …"
        return
    if a["lief"]:  # ein Lauf ist gerade fertig geworden
        a["lief"] = False
        a["naechster"] = time.time() + a["intervall"] * 60
        res = TEAM.get("result") or {}
        fehl = TEAM.get("phase") == "fehler"
        a["fehler"] = a["fehler"] + 1 if fehl else 0
        a["verlauf"].insert(0, {"t": time.strftime("%H:%M"), "haupt": a["haupt"],
                                "text": ("FEHLER: " + str(TEAM.get("error"))[:80]) if fehl else
                                f"{res.get('entscheidung') or '–'} · {res.get('konto') or ''}"[:120]})
        del a["verlauf"][8:]
        _auto_speichern()
        if a["fehler"] >= 3:
            a.update(an=False, status="3 Fehler hintereinander – das Team wurde ausgeschaltet.")
            paper_haupt.einstellungen({"auto_agent": False})
            return
    if a["laeufe"] >= a["max_tag"]:
        a["status"] = f"Tageslimit von {a['max_tag']} Läufen erreicht. Morgen geht es weiter."
        return
    if time.time() < a["naechster"]:
        a["status"] = "Wartet auf den nächsten Lauf."
        return
    ok, msg = team_start(a["mode"], a["haupt"])
    if ok:
        a["laeufe"] += 1
        a["lief"] = True
        a["status"] = "Das Team arbeitet gerade …"
        _auto_speichern()
    else:
        a["naechster"] = time.time() + 20
        a["status"] = "Wartet, bis der andere Durchgang fertig ist."


def auto_loop():
    while True:
        try:
            _auto_tick()
        except Exception:  # noqa: BLE001
            traceback.print_exc()
        time.sleep(3)


def team_start(mode: str, haupt: str):
    if TEAM["running"] or scanner.SCAN.get("running") or STATE.get("running") or verwaltung.V["running"]:
        return False, "Es läuft schon ein Durchgang."
    if haupt not in ("1m", "3m", "5m", "15m"):
        haupt = "1m"
    threading.Thread(target=team_run, args=("real" if mode == "real" else "demo", haupt), daemon=True).start()
    return True, "gestartet"


# --------------------------------------------------------------------------- Verlauf früherer Durchgänge
HIST_FILE = HERE / "verlauf.json"


def _load_history() -> list:
    try:
        return json.loads(HIST_FILE.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        return []


LAST_FILE = HERE / "letzter_lauf.json"


def _save_last():
    with LOCK:
        try:
            LAST_FILE.write_text(json.dumps(STATE, ensure_ascii=False), encoding="utf-8")
        except Exception:  # noqa: BLE001
            pass


def _save_history():
    with LOCK:
        rec = {
            "zeit": time.strftime("%d.%m.%Y %H:%M"), "modus": STATE.get("mode"), "ticker": STATE.get("ticker"),
            "datum": STATE.get("date"), "entscheidung": STATE.get("decision"),
            "dauer_s": int(time.time() - STATE.get("started", time.time())),
            "kosten": STATE.get("cost"), "zusammenfassung": (STATE.get("summary") or "")[:400],
        }
    _save_last()
    h = _load_history()
    h.append(rec)
    HIST_FILE.write_text(json.dumps(h[-100:], ensure_ascii=False, indent=1), encoding="utf-8")


# --------------------------------------------------------------------------- Strategie-Kontext (nur Anzeige)
CONTEXT: dict = {"dashboard": [], "news": "", "updated": 0}


def _news_today() -> str:
    f = ROOT / "nachrichten" / f"nachrichten-{date.today()}.md"
    if not f.exists():
        return ""
    txt = f.read_text(encoding="utf-8")
    lage = ""
    for key in ("## Lage", "## Fazit"):
        if key in txt:
            lage = txt.split(key, 1)[1].split("\n## ", 1)[0].strip()
            break
    return lage[:600]


def _dashboard_rows() -> list:
    if not (TV_DIR / "src" / "cli" / "index.js").exists():
        return []
    out = _run(["node", "src/cli/index.js", "data", "tables", "--study-filter", "Golden"], cwd=str(TV_DIR),
                         capture_output=True, text=True, timeout=30, encoding="utf-8", errors="replace")
    j = json.loads(out.stdout)
    for st in j.get("studies", []):
        for tb in st.get("tables", []):
            return tb.get("rows", [])
    return []


def context_loop():
    global CONTEXT
    while True:
        try:
            try:
                rows = _dashboard_rows()
            except Exception:  # noqa: BLE001
                rows = CONTEXT.get("dashboard", [])
            note = ""
            if not tv_matches():
                rows = []
                note = f"Golden EMA läuft in deinem TradingView auf {TV_SYM}, nicht auf {STATE.get('ticker')}."
            CONTEXT = {"dashboard": rows, "news": _news_today(), "updated": time.time(), "note": note}
        except Exception:  # noqa: BLE001
            pass
        time.sleep(30)


def _context_text() -> str:
    c = CONTEXT
    parts = []
    if c.get("news"):
        parts.append("Wirtschaftsnachrichten heute (Berliner Zeit):" + chr(92) + "n" + c["news"])
    if c.get("dashboard"):
        parts.append("Stand der Golden-EMA-Strategie (Dashboard im Chart):" + chr(92) + "n" + (chr(92) + "n").join(c["dashboard"]))
    return (chr(92) + "n" + chr(92) + "n").join(parts)


# --------------------------------------------------------------------------- Playbook als Wissen
PLAYBOOK_KEEP = ("0.", "1.", "2.", "7.", "7b", "7e", "7f", "7g", "7i", "8.", "9.")


def playbook_text(limit: int = 13000) -> str:
    """Verdichtete Regeln aus TRADING_PLAYBOOK.md (nur Wissen, keine Anweisung zum Handeln)."""
    f = ROOT / "TRADING_PLAYBOOK.md"
    if not f.exists():
        return ""
    raw = f.read_text(encoding="utf-8")
    out = []
    for sec in raw.split(chr(10) + "## ")[1:]:
        head = sec.split(chr(10), 1)[0]
        if head.startswith(PLAYBOOK_KEEP):
            out.append("## " + sec[:1800])
    txt = (chr(10) + chr(10)).join(out)
    return txt[:limit]


# --------------------------------------------------------------------------- Eigene Signale (Golden EMA, 1-Min-Chart)
SIGNALS: dict = {"trades": [], "updated": 0}
SIG_JS = """(function(){var ws=window.TradingViewApi._chartWidgetCollection.getAll();var out=[];ws.forEach(function(w){try{var m=w.model().model();if(String(m.mainSeries().interval())!=='1')return;m.dataSources().forEach(function(s){try{var n=(s.title&&s.title())||'';if(/Golden EMA Strategie V1[0-9]\\./.test(n)&&s.reportData){var rd=s.reportData();if(rd&&rd.trades&&rd.trades.length>out.length){out=rd.trades.slice(-40).map(function(t){return {side:t.e.c,ep:t.e.p,et:t.e.tm,xp:t.x?t.x.p:null,xt:t.x?t.x.tm:null,why:t.x?t.x.c:''};});}}}catch(e){}})}catch(e){}});return JSON.stringify(out);})()"""


def signals_loop():
    global SIGNALS
    while True:
        try:
            if (TV_DIR / "src" / "cli" / "index.js").exists():
                out = _run(["node", "src/cli/index.js", "ui", "eval", SIG_JS], cwd=str(TV_DIR),
                                     capture_output=True, text=True, timeout=25, encoding="utf-8", errors="replace")
                d = json.loads(out.stdout)
                if d.get("success"):
                    SIGNALS = {"trades": json.loads(d["result"]) if tv_matches() else [], "updated": time.time()}
        except Exception:  # noqa: BLE001
            pass
        time.sleep(10)


# --------------------------------------------------------------------------- Fragen an einen Agenten
NLX = chr(10)


def ask_agent(agent: str, question: str) -> str:
    a = STATE["agents"].get(agent)
    if not a:
        return "Diesen Agenten kenne ich nicht."
    if STATE.get("mode") == "demo" or GRAPH is None:
        if STATE.get("mode") == "demo":
            return (f"[Demo] {a['label']}: {a['role']} {a['why']} Mein bisheriger Bericht: "
                    f"{a['report'] or 'noch keiner'}. (Im echten Modus beantwortet das ein echtes Sprachmodell.)")
        return "Starte zuerst einen echten Durchgang oder die Demo, dann kann ich antworten."
    context = []
    ctx = _context_text()
    if STATE.get("playbook"):
        pb = playbook_text(8000)
        if pb:
            context.append("## Das Trading-Playbook des Nutzers (seine Methode, nur Wissen)" + NLX + pb)
    if ctx:
        context.append("## Heutiger Kontext des Nutzers (nur zur Information)" + chr(92) + "n" + ctx)
    for n, x in STATE["agents"].items():
        if x["report"]:
            context.append(f"## {x['label']} ({n})\n{x['report'][:3500]}")
    sysmsg = (
        f"Du bist der Agent '{a['label']}' ({agent}) im TradingAgents-Team. Deine Rolle: {a['role']} "
        f"Begründung deiner Rolle: {a['why']} Instrument: {STATE['ticker']}, Datum {STATE['date']}. "
        "Antworte auf Deutsch, kurz und sachlich, aus der Sicht deiner Rolle, und stütze dich auf die Berichte unten. "
        "Keine Anlageberatung. Wenn du etwas nicht weißt, sage es.\n\n" + "\n\n".join(context)
    )
    try:
        resp = GRAPH.quick_thinking_llm.invoke([("system", sysmsg), ("human", question)])
        txt = getattr(resp, "content", resp)
        if isinstance(txt, list):
            txt = " ".join(p.get("text", "") if isinstance(p, dict) else str(p) for p in txt)
        return str(txt).strip()
    except Exception as exc:  # noqa: BLE001
        return f"Fehler bei der Antwort: {type(exc).__name__}: {exc}"



# --------------------------------------------------------------------------- Live-Marktdaten (1-Minuten-Chart)
MARKET: dict = {"source": "", "symbol": "", "res": "", "bars": [], "updated": 0, "error": "Noch keine Daten."}
TV_DIR = Path.home() / "tradingview-mcp"
TV_JS = """(function(){var ws=window.TradingViewApi._chartWidgetCollection.getAll();var best=null;var K=__KEYS__;var G=function(s){s=String(s||"").toUpperCase();for(var i=0;i<K.length;i++){if(s.indexOf(K[i])>=0)return 1}return 0};
ws.forEach(function(w){try{var m=w.model().model();var ms=m.mainSeries();var res=String(ms.interval());var sym=ms.symbol();var bars=ms.bars();var last=bars.lastIndex();var n=Math.min(80,last-bars.firstIndex()+1);var arr=[];for(var i=last-n+1;i<=last;i++){var b=bars.valueAt(i);if(b)arr.push([b[0],b[1],b[2],b[3],b[4]]);}
var fein=res==='1'||res==='30S'||res==='2';var o={res:res,sym:sym,bars:arr,sc:(G(sym)?2:0)+(fein?1:0)};if(!best||o.sc>best.sc||(o.sc===best.sc&&res==='1'))best=o;}catch(e){}});return JSON.stringify(best);})()"""


TV_LOCK = threading.Lock()   # TradingView bekommt immer nur eine Anfrage gleichzeitig (sonst stauen sich Anfragen, wenn es beschaeftigt ist)
TV_ERR = {"text": "", "t": 0.0}


def _tvrun(args: list, timeout: int):
    """Ruft das TradingView-Werkzeug auf. Merkt sich, warum es nicht klappt (zu langsam, nicht erreichbar)."""
    try:
        with TV_LOCK:
            out = _run(["node", "src/cli/index.js"] + args, cwd=str(TV_DIR), capture_output=True, text=True,
                                 timeout=timeout, encoding="utf-8", errors="replace")
        if any("setResolution(" in a or "setSymbol(" in a for a in args):
            TV_SNAP["d"] = None
        if '"success": true' in out.stdout or '"success":true' in out.stdout:
            TV_ERR["text"] = ""
        else:
            msg = (out.stdout or out.stderr or "").strip().replace("\n", " ")[:160]
            TV_ERR.update(text="TradingView ist nicht erreichbar: " + (msg or "keine Antwort") + " (Wurde TradingView über die Verknüpfung „TradingView (CDP)“ gestartet?)", t=time.time())
        return out
    except subprocess.TimeoutExpired:
        TV_ERR.update(text="TradingView antwortet zu langsam (ist es gerade beschäftigt, z. B. Strategie-Tester oder schwerer Indikator?).", t=time.time())
        raise


# Gemeinsame Abfrage: Kurs, Kerzen, Dreiecke, ALMA-Linien und aktiver Chart in EINEM Aufruf. Frueher fragte jede Stelle einzeln,
# jede Abfrage kostet rund eine halbe Sekunde und es laeuft immer nur eine, deshalb stauten sie sich bis ueber 10 Sekunden.
TV_SNAP: dict = {"t": 0.0, "d": None, "fehl": 0.0, "alma": 0.0}
SNAP_LOCK = threading.Lock()   # wer waehrend einer laufenden Abfrage kommt, wartet und bekommt deren Ergebnis mit


def tv_snap(max_alter: float = 1.5, alma: bool = False):
    """Letzter gemeinsamer Stand aus TradingView (hoechstens max_alter Sekunden alt), sonst None."""
    if not (TV_DIR / "src" / "cli" / "index.js").exists():
        return None
    if alma:
        TV_SNAP["alma"] = time.time()
    with SNAP_LOCK:
        d = TV_SNAP["d"]
        if d is not None and time.time() - TV_SNAP["t"] <= max_alter and not (alma and "alma" not in d):
            return d
        if time.time() - TV_SNAP["fehl"] < 1:
            return None
        teile = {"markt": TV_JS.replace("__KEYS__", json.dumps(_prefer_keys())), "alle": TV_ALL_JS, "dal": DAL_LBL_JS, "rechts": TV_RECHTS_JS}
        if time.time() - TV_SNAP["alma"] < 30:   # ALMA-Linien nur mitholen, wenn sie gerade angezeigt werden
            teile["alma"] = ALMA_PLOT_JS
        js = "(function(){var o={};" + "".join("try{o.%s=JSON.parse(%s)}catch(e){o.%s=null};" % (k, v.strip().rstrip(";"), k) for k, v in teile.items()) + "return JSON.stringify(o)})()"
        try:
            data = json.loads(_tvrun(["ui", "eval", js], 40).stdout)
            d = json.loads(data["result"]) if data.get("success") else None
        except Exception:  # noqa: BLE001
            d = None
        if isinstance(d, dict):
            TV_SNAP.update(t=time.time(), d=d)
            return d
        TV_SNAP.update(d=None, fehl=time.time())
        return None


def _prefer_keys() -> list:
    """Woran das Buero seinen Chart in TradingView erkennt: der Markt des Laufs, sonst Gold."""
    inst = CUR.get("inst") or INSTRUMENTS[0]
    return [str(k).upper() for k in inst["keys"]]


def _market_from_tradingview():
    inner = (tv_snap(0.8) or {}).get("markt")
    if not inner or not inner.get("bars"):
        return None
    return {"source": "TradingView (dein 1-Min-Chart)" if inner["res"] == "1" else f"TradingView (Chart {inner['res']})",
            "symbol": inner["sym"], "res": inner["res"], "bars": inner["bars"]}


TV_ALL_JS = """(function(){var ws=window.TradingViewApi._chartWidgetCollection.getAll();var out=[];
ws.forEach(function(w){try{var ms=w.model().model().mainSeries();var bars=ms.bars();var last=bars.lastIndex();var first=bars.firstIndex();var n=Math.min(1500,last-first+1);var arr=[];for(var i=last-n+1;i<=last;i++){var b=bars.valueAt(i);if(b)arr.push([b[0],b[1],b[2],b[3],b[4],b[5]||0]);}out.push({res:String(ms.interval()),sym:ms.symbol(),bars:arr});}catch(e){}});return JSON.stringify(out);})()"""



# --------------------------------------------------------------------------- Grosse Zeitebenen aus TradingView
TVX: dict = {"running": False, "sym": "", "t": 0.0, "series": [], "msg": "", "fehl": 0, "cache": {}}
TVX_TTL = 600  # grosse Ebenen alle 10 Minuten neu holen
TV_RES = {1: "1", 2: "2", 3: "3", 5: "5", 15: "15", 30: "30", 60: "60", 240: "240", 1440: "1D", 10080: "1W"}
TV_STATE_JS = "(function(){var c=window.TradingViewApi._activeChartWidgetWV.value();var all=window.TradingViewApi._chartWidgetCollection.getAll(),ix=-1;all.forEach(function(w,i){if(c._chartWidget&&w===c._chartWidget)ix=i});return JSON.stringify({res:String(c.resolution()),sym:c.symbol(),idx:ix});})()"
TV_READ_JS = """(function(){var c=window.TradingViewApi._activeChartWidgetWV.value();var ms=c._chartWidget.model().mainSeries();var bars=ms.bars();var last=bars.lastIndex(),first=bars.firstIndex();var n=Math.min(1500,last-first+1);var arr=[];for(var i=last-n+1;i<=last;i++){var b=bars.valueAt(i);if(b)arr.push([b[0],b[1],b[2],b[3],b[4],b[5]||0]);}return JSON.stringify({res:String(c.resolution()),sym:c.symbol(),n:arr.length,bars:arr});})()"""


# --------------------------------------------------------------------------- Dein aktiver TradingView-Chart (Symbol und Zeitebene), damit das Büro mitgeht
TV_AKTIV: dict = {"sym": "", "res": "", "t": 0.0, "n": 0}
# Das Buero folgt dem RECHTEN Fenster (zweiter Chart), egal welches Fenster du zuletzt angeklickt hast. Gibt es nur einen Chart, dem ersten.
TV_RECHTS_JS = ("(function(){var ws=window.TradingViewApi._chartWidgetCollection.getAll();var w=ws.length>1?ws[1]:ws[0];"
                "var ms=w.model().model().mainSeries();return JSON.stringify({res:String(ms.interval()),sym:ms.symbol(),n:ws.length});})()")
TV_RES_ZU_TF = {"30S": "30s", "1": "1m", "2": "2m", "3": "3m", "5": "5m", "15": "15m", "30": "30m", "60": "1h", "240": "4h", "D": "1d", "1D": "1d", "W": "1w", "1W": "1w"}


def ysym_strikt(tvsym: str):
    """Wie ysym_from_tv, aber ohne Gold als Notloesung: None, wenn das Buero den Markt nicht kennt."""
    s = (tvsym or "").upper()
    if not s:
        return None
    for inst in INSTRUMENTS:
        if any(k in s for k in inst["keys"]):
            return inst["yahoo"]
    base = re.sub(r"[0-9]*!$", "", s.split(":")[-1])
    known = {x for L in scanner.UNIVERSE.values() for _n, x in L}
    for cand in (base, base + "=F", base + "-USD"):
        if cand in known:
            return cand
    return None


def tv_aktiv_info() -> dict:
    """Aktiver TradingView-Chart, nur wenn er seit mindestens zwei Abfragen gleich ist (kurzes Umschalten durch das Buero zaehlt nicht)."""
    a = TV_AKTIV
    if not a["sym"] or a["n"] < 2 or time.time() - a["t"] > 20 or TVX["running"]:
        return {}
    return {"sym": a["sym"], "res": a["res"], "tf": TV_RES_ZU_TF.get(a["res"]), "ysym": ysym_strikt(a["sym"])}


def tv_aktiv_loop():
    global TV_AKTIV
    while True:
        try:
            if not TVX["running"] and (TV_DIR / "src" / "cli" / "index.js").exists():
                st = (tv_snap() or {}).get("rechts")
                if isinstance(st, dict) and st.get("sym"):
                    same = (str(st["sym"]), str(st["res"])) == (TV_AKTIV["sym"], TV_AKTIV["res"])
                    TV_AKTIV = {"sym": str(st["sym"]), "res": str(st["res"]), "t": time.time(), "n": (TV_AKTIV["n"] + 1) if same else 1}
        except Exception:  # noqa: BLE001
            pass
        time.sleep(3)


# --------------------------------------------------------------------------- Support- und Resistance-Zonen aus deinem TradingView (Golden EMA, "HTF-Zonen")
ZONEN_JS = """(function(){var ws=window.TradingViewApi._chartWidgetCollection.getAll();var out={haupt:ws.length>1?1:0,panes:[]};
ws.forEach(function(w,wi){try{var m=w.model().model();var ms=m.mainSeries();var bars=ms.bars();var tAt=function(i){try{var b=bars.valueAt(i);return b?b[0]:null}catch(e){return null}};
var pane={idx:wi,sym:ms.symbol(),res:String(ms.interval()),boxes:[],studie:null};var alle=m.dataSources();
var gs=function(t){return alle.filter(function(s){if(!s.metaInfo)return false;try{if((s.metaInfo().description||'').indexOf(t)<0)return false;try{return !!s.properties().visible.value()}catch(e){return true}}catch(e){return false}})};
var srcs=gs('Golden EMA');if(!srcs.length)srcs=gs('Golden ALMA');
for(var i=0;i<srcs.length;i++){var s=srcs[i];if(!s.metaInfo)continue;try{var mi=s.metaInfo();var name=mi.description||'';var g=s._graphics;if(!g||!g._primitivesCollection)continue;var pc=g._primitivesCollection;
try{var o=pc['dwgboxes'];if(o){var inner=o.get('boxes');if(inner){var c=inner.get(false);if(c&&c._primitivesDataById){c._primitivesDataById.forEach(function(v){pane.boxes.push({x1:v.x1,y1:v.y1,y2:v.y2,bc:v.bc,t:v.t,t1:tAt(v.x1)})})}}}}catch(e){}
pane.studie=name;
if(!pane.hl){pane.hl=[];for(var k=bars.firstIndex();k<=bars.lastIndex();k++){var bk=bars.valueAt(k);if(bk)pane.hl.push([bk[0],bk[2],bk[3]])}}
try{var dwv=s.dataWindowView();var its=dwv&&dwv.items();var wv={};if(its){for(var q=0;q<its.length;q++){var it=its[q];if(it._value&&it._value!=='\u2205'&&it._title)wv[it._title]=it._value}}
if(wv['Tageshoch']!==undefined&&!pane.lvl){var defs=mi.inputs||[],stt=s.properties().inputs.state();var fa=function(tl){for(var j=0;j<defs.length;j++){if((defs[j].name||'').indexOf(tl)>=0){var nx=defs[j+1];return {zeigen:stt[defs[j].id],farbe:nx?stt[nx.id]:null}}}return null};
pane.lvl={w:wv,tag:fa('Tageslevel anzeigen'),woche:fa('Wochenlevel anzeigen'),monat:fa('Monatslevel anzeigen')}}}catch(e){}
}catch(e){}}
out.panes.push(pane)}catch(e){}});
return JSON.stringify(out)})()"""


ZONEN: dict = {"t": 0.0, "tvsym": "", "ysym": "", "zonen": []}


def _zonen_einer_pane(boxen) -> list:
    """Aus den Kaesten EINES Fensters die HTF-Support- und Resistance-Zonen herausziehen (graue Hilfskaesten und gebrochene Zonen fallen weg)."""
    farbe_richtung = {}
    for b in boxen:
        t = str(b.get("t") or "")
        if t.startswith("HTF Support"):
            farbe_richtung[b.get("bc")] = "support"
        elif t.startswith("HTF Resistance"):
            farbe_richtung[b.get("bc")] = "resistance"
    zonen, gesehen = [], set()
    for b in boxen:
        t = str(b.get("t") or "")
        d = "support" if t.startswith("HTF Support") else "resistance" if t.startswith("HTF Resistance") else farbe_richtung.get(b.get("bc"))
        if not d or b.get("y1") is None or b.get("y2") is None:
            continue
        oben, unten = round(max(b["y1"], b["y2"]), 4), round(min(b["y1"], b["y2"]), 4)
        if (d, oben, unten) in gesehen:
            continue
        gesehen.add((d, oben, unten))
        m = re.search(r"\(([^)]+)\)", t)
        zonen.append({"dir": d, "oben": oben, "unten": unten, "von": b.get("t1"), "tf": (re.sub(r"\D", "", m.group(1)) or "30") if m else "30"})
    return zonen


def zonen_aufbereiten(roh):
    """Zonen aus allen TradingView-Fenstern mit demselben Markt zusammenfuehren; jede Zone bekommt den FRUEHESTEN Anfang
    (das Fenster mit der laengeren Historie kennt den echten Beginn, der 1-Minuten-Chart nur die letzten Stunden). Gibt (Zonen, Symbol) zurueck."""
    if not isinstance(roh, dict) or not roh.get("panes"):
        return [], ""
    panes = roh["panes"]
    haupt = next((p for p in panes if p.get("idx") == roh.get("haupt")), panes[-1])
    zonen = _zonen_einer_pane(haupt.get("boxes") or [])
    for p in panes:
        if p is haupt or p.get("sym") != haupt.get("sym"):
            continue
        for z in _zonen_einer_pane(p.get("boxes") or []):
            treffer = next((x for x in zonen if x["dir"] == z["dir"] and x.get("tf") == z.get("tf") and z["unten"] < x["oben"] and z["oben"] > x["unten"]), None)
            if treffer:
                if z.get("von") and (not treffer.get("von") or z["von"] < treffer["von"]):
                    treffer["von"] = z["von"]
            else:
                zonen.append(z)
    zonen.sort(key=lambda z: -z["oben"])
    return zonen, str(haupt.get("sym") or "")


def _zahl(t) -> float | None:
    try:
        return float(str(t).replace("\u202f", "").replace(" ", "").replace(".", "").replace(",", "."))
    except ValueError:
        return None


def _farbe(v) -> str:
    """TradingView-Farbe (ABGR-Zahl oder #hex) in #rrggbb umwandeln."""
    if isinstance(v, str) and v.startswith("#"):
        return v[:7].lower()
    if isinstance(v, (int, float)):
        u = int(v) & 0xFFFFFFFF
        return "#%02x%02x%02x" % (u & 255, (u >> 8) & 255, (u >> 16) & 255)
    return "#94a3b8"


def niveaus_aufbereiten(roh) -> list:
    """Hoch und Tief von Vortag, Vorwoche und Vormonat aus dem Golden-EMA-Skript, mit deinen Farben."""
    if not isinstance(roh, dict):
        return []
    panes = roh.get("panes") or []
    haupt = next((p for p in panes if p.get("idx") == roh.get("haupt")), None)
    kand = ([haupt] if haupt else []) + [p for p in panes if p is not haupt]
    quelle = next((p for p in kand if p.get("lvl") and p.get("sym") == (haupt or p).get("sym")), None)
    if not quelle:
        return []
    l = quelle["lvl"]
    gruppen = (("tag", "Tag", "Vortag", 2), ("woche", "Woche", "Vorwoche", 3), ("monat", "Monat", "Vormonat", 4))
    out = []
    for key, name, vor, breite in gruppen:
        g = l.get(key) or {}
        if g.get("zeigen") is False:
            continue
        farbe = _farbe(g.get("farbe"))
        for art, titel, stil in (("hoch", name + "shoch" if name != "Tag" else "Tageshoch", "gestrichelt"), ("tief", name + "stief" if name != "Tag" else "Tagestief", "voll")):
            titel = {"Tag": ("Tageshoch", "Tagestief"), "Woche": ("Wochenhoch", "Wochentief"), "Monat": ("Monatshoch", "Monatstief")}[name][0 if art == "hoch" else 1]
            v = _zahl((l.get("w") or {}).get(titel))
            if v is not None:
                out.append({"titel": titel, "vor": vor, "art": art, "preis": v, "farbe": farbe, "breite": breite, "stil": stil})
    return out


_LAUF_CACHE: dict = {}   # je Basis (Gold, Bitcoin): {"t": Zeit, "rows": Tageskerzen}


def laufende_niveaus(roh, sym: str, niveaus: list) -> list:
    """Hoch und Tief der LAUFENDEN Woche und des LAUFENDEN Monats (Gold und Bitcoin, nur fuer die Meldung "Nahe an", keine Linien).
    Abgeschlossene Tage: Yahoo (Tageskerzen); die juengsten Tage zusaetzlich aus den Kerzen deiner TradingView-Fenster.
    Sicherung: passen Yahoo und TradingView bei Vortag und Vorwoche nicht auf 2 Punkte zusammen (Kontraktwechsel), kommt nichts."""
    y = ysym_strikt(sym)
    if y not in ("GC=F", "MGC=F", "BTC-USD", "SI=F", "SIL=F"):
        return []
    btc = y == "BTC-USD"
    spot = y in ("GC=F", "SI=F") and not str(sym).endswith("!")   # XAUUSD / XAGUSD: nie mit dem Future mischen
    basis = "BTC-USD" if btc else "SIL=F" if y == "SIL=F" else "GC=F"
    # Gold Spot und Silber Spot: Yahoo hat nur den Future (anderer Kurs). Darum zaehlen nur die TradingView-Kerzen, und nur wenn sie bis vor den Beginn der Woche bzw. des Monats reichen
    # Bitcoin handelt durchgehend: der Tag laeuft wie bei TradingView nach UTC; Gold und Silber nach dem Handelstag
    handelstag = (lambda t: _Zeitpunkt.fromtimestamp(t, timezone.utc).date()) if btc else (lambda t: date.fromordinal(date(1970, 1, 2).toordinal() + golden._tag(int(t))[0]))
    try:
        cache = _LAUF_CACHE.setdefault(basis, {"t": 0.0, "rows": []})
        if not spot and time.time() - cache["t"] > 300:
            cache.update(t=time.time(), rows=mtf.fetch(basis, "1d", "3mo") or cache["rows"])
        heute = handelstag(int(time.time()))
        woche = lambda d: d.isocalendar()[:2]
        monat = lambda d: (d.year, d.month)
        tage = {}
        for r in ([] if spot else cache["rows"]):
            if r[2] is None or r[3] is None:
                continue
            d = _Zeitpunkt.fromtimestamp(r[0], timezone.utc).date()
            tage[d] = (float(r[2]), float(r[3]))
        extrem = lambda l: (max(x[0] for x in l), min(x[1] for x in l)) if l else None
        vortag = max((d for d in tage if d < heute), default=None)
        vorwoche = woche(heute - timedelta(days=7))
        probe = {"Vortag": tage.get(vortag), "Vorwoche": extrem([v for d, v in tage.items() if woche(d) == vorwoche])}
        geprueft = 0
        for n in niveaus:
            y = probe.get(n["vor"])
            if y:
                geprueft += 1
                if abs(n["preis"] - y[0 if n["art"] == "hoch" else 1]) > (n["preis"] * 0.01 if btc else n["preis"] * 0.002 if basis == "SIL=F" else 2):
                    return []
        if not geprueft and not spot:
            return []
        kerzen = []
        for p in roh.get("panes") or []:
            if p.get("sym") != sym:
                continue
            for t, h, l in p.get("hl") or []:
                kerzen.append((handelstag(t), float(h), float(l)))
        out = []
        for kennung, vor, hoch, tief in ((woche, "diese Woche", "Wochenhoch", "Wochentief"), (monat, "dieser Monat", "Monatshoch", "Monatstief")):
            if spot and not any(d < heute and kennung(d) != kennung(heute) for d, h, l in kerzen):
                continue
            werte = [v for d, v in tage.items() if kennung(d) == kennung(heute)] + [(h, l) for d, h, l in kerzen if kennung(d) == kennung(heute)]
            e = extrem(werte)
            if e:
                out.append({"titel": hoch, "vor": vor, "art": "hoch", "preis": round(e[0], 2)})
                out.append({"titel": tief, "vor": vor, "art": "tief", "preis": round(e[1], 2)})
        return out
    except Exception:  # noqa: BLE001
        return []


def laufend_fuer(ysym: str) -> list:
    z = ZONEN
    return z.get("laufend", []) if z["ysym"] == ysym and time.time() - z["t"] < 90 else []


def zonen_fuer(ysym: str) -> list:
    z = ZONEN
    return z["zonen"] if z["ysym"] == ysym and time.time() - z["t"] < 90 else []


NIV_DATEI = HERE / "niveaus-cache.json"   # zuletzt gesehene Hoch/Tief-Niveaus je Markt (Spot und Future getrennt), damit der Spot-Chart die Future-Niveaus zeigen kann und umgekehrt
NIV_ALLE: dict = {}
try:
    NIV_ALLE = json.loads(NIV_DATEI.read_text(encoding="utf-8"))
except Exception:  # noqa: BLE001
    NIV_ALLE = {}
FREMD_MARKT = {"GC=F": ("MGC=F", "Futures"), "MGC=F": ("GC=F", "Spot"), "SI=F": ("SIL=F", "Futures"), "SIL=F": ("SI=F", "Spot")}


def niveaus_merken(ysym: str, niv: list) -> None:
    if not ysym or not niv:
        return
    NIV_ALLE[ysym] = {"t": time.time(), "niveaus": niv}
    try:
        NIV_DATEI.write_text(json.dumps(NIV_ALLE, ensure_ascii=False), encoding="utf-8")
    except Exception:  # noqa: BLE001
        pass


def basis_merken(roh, tvsym: str, ysym: str) -> None:
    """Aufschlag Spot minus Future (nur wenn TradingView gerade den Spot zeigt): Spot-Kurs aus den Kerzen, Future-Kurs von Yahoo."""
    try:
        m = FREMD_MARKT.get(ysym)
        if not m or "!" in str(tvsym):
            return
        alt = NIV_ALLE.get("_basis_" + ysym)
        if alt and "hoch" in alt and time.time() - alt["t"] < 600:
            return   # nur alle 10 Minuten neu messen, damit die Linien ruhig stehen
        pane = next((p for p in (roh.get("panes") or []) if p.get("sym") == tvsym and p.get("hl")), None)
        rows = mtf.fetch(m[0], "1m", "1d") or []
        if not pane or not rows:
            return
        fut = {int(r[0]) // 60: r for r in rows if r[2] is not None and r[3] is not None}   # Future-Minutenkerzen nach Minute
        gl = [(float(h), float(l), fut[int(t) // 60]) for t, h, l in pane["hl"][-120:] if int(t) // 60 in fut][-40:]   # gleiche Minuten, die juengsten die Yahoo schon hat
        if len(gl) < 10:
            return   # Yahoo hinkt hinterher: keine gleichzeitigen Kerzen, nichts aendern
        med = lambda v: sorted(v)[len(v) // 2]
        neu = {"hoch": med([h - float(f[2]) for h, l, f in gl]), "tief": med([l - float(f[3]) for h, l, f in gl])}   # Hoch gegen Hoch, Tief gegen Tief: dort beruehren die Kerzen die Linie
        if max(abs(v) for v in neu.values()) < 300:
            if alt and time.time() - alt["t"] < 6 * 3600 and "hoch" in alt:
                neu = {k: 0.5 * alt[k] + 0.5 * v for k, v in neu.items()}   # sanft nachziehen statt springen
            NIV_ALLE["_basis_" + ysym] = {"t": time.time(), "basis": round((neu["hoch"] + neu["tief"]) / 2, 2), "hoch": round(neu["hoch"], 2), "tief": round(neu["tief"], 2)}
    except Exception:  # noqa: BLE001
        pass


def bars_sammeln(ysym: str) -> None:
    """Hoch/Tief-Kerzen (15 Min, 1 Std, 4 Std) des Marktes aus TradingView merken, damit die Niveaus des Schwestermarktes genau umgerechnet werden koennen."""
    try:
        if TVX["running"]:
            return
        e = {"t": time.time()}
        for kid in ("15m", "1h", "4h"):
            bars = []
            for _versuch in range(5):   # TradingView schaltet beim ersten Aufruf um: erst der zweite liefert die volle Reihe
                r = chart_data(ysym, kid, True)
                bars = r.get("bars") or []
                if str(r.get("quelle", "")).startswith("TradingView") and len(bars) >= 250 and not r.get("tvx"):
                    break
                bars = []
                time.sleep(6)
            if not bars:
                return
            e[kid] = [[b[0], round(b[2], 2), round(b[3], 2)] for b in bars]
        NIV_ALLE["_bars_" + ysym] = e
        NIV_DATEI.write_text(json.dumps(NIV_ALLE, ensure_ascii=False), encoding="utf-8")
    except Exception:  # noqa: BLE001
        pass


def preis_im_eigenen_markt(n: dict, fremd: str, eigen: str):
    """Der Schwestermarkt hat sein Hoch/Tief (n) in einer bestimmten Kerze gemacht: der eigene Markt hat in genau dieser Kerze sein eigenes Hoch/Tief. Feinste Zeitebene zuerst."""
    fb, eb = NIV_ALLE.get("_bars_" + fremd) or {}, NIV_ALLE.get("_bars_" + eigen) or {}
    i = 1 if n["art"] == "hoch" else 2
    for kid in ("15m", "1h", "4h"):
        tol = 0.06 if kid != "4h" else 1.0   # 4-Std-Kerzen weichen wegen anderer Handelszeiten leicht vom Tageswert ab
        nah = [b for b in fb.get(kid) or [] if abs(b[i] - n["preis"]) < tol]
        if not nah:
            continue
        best = min(abs(b[i] - n["preis"]) for b in nah)
        treffer = [b for b in nah if abs(b[i] - n["preis"]) < best + 0.001]
        mine = {b[0]: b for b in eb.get(kid) or []}
        b = mine.get(treffer[-1][0])
        if b:
            return round(b[i], 2), kid
    return None


def niveaus_fremd_fuer(sym: str):
    """Niveaus des Schwestermarktes (Spot <-> Future), mit Herkunft, solange sie nicht aelter als 4 Tage sind."""
    m = FREMD_MARKT.get(sym)
    e = NIV_ALLE.get(m[0]) if m else None
    if not e or time.time() - e.get("t", 0) > 4 * 86400:
        return None
    b = NIV_ALLE.get("_basis_" + (sym if m[1] == "Futures" else m[0]))
    if not b:
        return None   # ohne Aufschlag keine Umrechnung moeglich
    off = b["basis"] if m[1] == "Futures" else -b["basis"]   # Spot zeigt Future-Niveaus: + (Spot minus Future); Future zeigt Spot-Niveaus: umgekehrt
    niv = []
    for n in e["niveaus"]:
        n = dict(n)
        # Die Ebene gilt fuer JETZT: Niveau des Schwestermarktes + heutiger Aufschlag (preis_im_eigenen_markt() lag zu weit weg und fiel mit den eigenen Linien zusammen)
        niv.append(n)
    vz = 1 if m[1] == "Futures" else -1
    oh, ot = vz * b.get("hoch", b["basis"]), vz * b.get("tief", b["basis"])
    # genauer: gleiche 15-Minuten-Kerzen beider Maerkte aus TradingView (Hoch gegen Hoch, Tief gegen Tief), Median der juengsten 24
    ea, fa = {x[0]: x for x in (NIV_ALLE.get("_bars_" + sym) or {}).get("15m", [])}, {x[0]: x for x in (NIV_ALLE.get("_bars_" + m[0]) or {}).get("15m", [])}
    gl = sorted(set(ea) & set(fa))[-24:]
    if len(gl) >= 12:
        med = lambda v: sorted(v)[len(v) // 2]
        oh, ot = med([ea[t][1] - fa[t][1] for t in gl]), med([ea[t][2] - fa[t][2] for t in gl])
    return {"von": m[1], "niveaus": niv, "stand": e["t"], "offset": off, "basis_stand": b["t"], "offset_hoch": round(oh, 2), "offset_tief": round(ot, 2)}


def niveaus_fuer(ysym: str) -> list:
    z = ZONEN
    if z["ysym"] == ysym and time.time() - z["t"] < 90:
        return z.get("niveaus", [])
    e = NIV_ALLE.get(ysym)   # TradingView zeigt gerade einen anderen Markt: zuletzt gesehene eigene Niveaus (max. 4 Tage alt)
    return e["niveaus"] if e and time.time() - e.get("t", 0) < 4 * 86400 else []


def zonen_loop():
    """Liest alle 15 Sekunden die Support- und Resistance-Zonen aus deinem rechten TradingView-Fenster."""
    while True:
        try:
            if not TVX["running"] and (TV_DIR / "src" / "cli" / "index.js").exists():
                roh = tv_eval(ZONEN_JS, 25)
                zon, sym = zonen_aufbereiten(roh)
                if sym:
                    niv = niveaus_aufbereiten(roh)
                    ZONEN.update(t=time.time(), tvsym=sym, ysym=ysym_strikt(sym) or "", zonen=zon, niveaus=niv, laufend=laufende_niveaus(roh, sym, niv))
                    niveaus_merken(ysym_strikt(sym) or "", niv)
                    basis_merken(roh, sym, ysym_strikt(sym) or "")
                    if ysym_strikt(sym) in FREMD_MARKT and time.time() - (NIV_ALLE.get("_bars_" + ysym_strikt(sym)) or {}).get("t", 0) > 4 * 3600:
                        bars_sammeln(ysym_strikt(sym))
        except Exception:  # noqa: BLE001
            pass
        time.sleep(15)


def tv_eval(js: str, timeout: int = 25):
    """Fuehrt JavaScript im TradingView-Fenster aus und gibt das (JSON-)Ergebnis zurueck, sonst None."""
    if not (TV_DIR / "src" / "cli" / "index.js").exists():
        return None
    try:
        out = _tvrun(["ui", "eval", js], timeout)
        data = json.loads(out.stdout)
        if not data.get("success"):
            return None
        return json.loads(data["result"]) if isinstance(data.get("result"), str) else data.get("result")
    except Exception:  # noqa: BLE001
        return None


def _tvx_serien(ysym: str) -> list:
    """Alle bisher aus TradingView geholten grossen Zeitebenen fuer diesen Markt."""
    return [v[1] for (sy, _T), v in list(TVX["cache"].items()) if sy == ysym]


TV_WIEDER = HERE / "tv_wiederherstellen.json"   # merkt sich die Zeitebene deines Charts, solange das Buero ihn zum Auslesen umschaltet


def _tv_ziel(orig: dict) -> str:
    """Zeitebene, auf die der Chart nach dem Auslesen zurueckgestellt wird: rechtes Fenster immer 1 Minute, links bleibt wie es war."""
    res = str(orig.get("res"))
    if res in ("30S", "2"):   # selbst gewaehlte 30 Sek / 2 Min bleiben stehen
        return res
    return "1" if orig.get("idx") == 1 else res


def _tv_wiederherstellen():
    """Beim Start: War das Buero beim Umschalten beendet worden (z. B. Neustart), steht dein Chart sonst auf 3 Minuten. Hier wird er zurueckgestellt."""
    try:
        if not TV_WIEDER.exists():
            return
        d = json.loads(TV_WIEDER.read_text(encoding="utf-8"))
        if d.get("res"):
            tv_eval('(function(){window.TradingViewApi._activeChartWidgetWV.value().setResolution("%s",{});return "ok";})()' % d["res"], 15)
            print(time.strftime("%Y-%m-%d %H:%M:%S"), "TradingView-Chart auf", d["res"], "zurückgestellt (Umschalten war unterbrochen).", flush=True)
        TV_WIEDER.unlink()
    except Exception:  # noqa: BLE001
        traceback.print_exc()


# Nach jedem Oeffnen von TradingView: immer Gold-Spot (nicht das zuletzt gespeicherte Symbol, z. B. Bitcoin); bei 2 Fenstern
# nebeneinander links 15 Min, rechts 1 Min. Nur EINMAL je geoeffnetem Fenster, danach kannst du frei umstellen.
# Die Markierung lebt in der TradingView-Seite und ist nach dem Schliessen weg.
TV_START_SYMBOL = "CAPITALCOM:XAUUSD"
TV_START_JS = ('(function(){var a=window.TradingViewApi,c=a&&a._chartWidgetCollection;'
               'if(!c||performance.now()<20000)return JSON.stringify("warten");if(window.__bueroStartTf)return JSON.stringify("schon");'
               'var n=c.getAll().length;for(var i=0;i<n;i++){var ch=a.chart(i);if(ch.symbol()!=="%s")ch.setSymbol("%s",{})}'
               'if(n===2)["15","1"].forEach(function(r,i){var ch=a.chart(i);if(String(ch.resolution())!==r)ch.setResolution(r,{})});'
               'window.__bueroStartTf=1;return JSON.stringify("gesetzt")})()') % (TV_START_SYMBOL, TV_START_SYMBOL)


def tv_start_loop():
    while True:
        try:
            if not TVX["running"] and not TV_WIEDER.exists() and tv_eval(TV_START_JS, 15) == "gesetzt":
                print(time.strftime("%Y-%m-%d %H:%M:%S"), "TradingView geöffnet: Gold-Spot, links 15 Min, rechts 1 Min eingestellt.", flush=True)
                _CH_CACHE.clear()
                _TVS_CACHE.clear()
        except Exception:  # noqa: BLE001
            traceback.print_exc()
        time.sleep(10)


def _tvx_zyklus(ysym: str, fehlend: list):
    """Schaltet den aktiven Chart nacheinander auf die fehlenden Zeitebenen, liest die Kerzen und stellt den Chart wieder zurueck.
    Jede fertige Ebene ist sofort nutzbar (nicht erst am Ende)."""
    TVX.update(running=True, msg="TradingView liefert weitere Zeitebenen (der Chart schaltet kurz um) …")
    neue, orig = 0, None
    try:
        orig = tv_eval(TV_STATE_JS, 15)
        if not orig or not tv_symbol_ok(orig.get("sym", ""), ysym):
            TVX["msg"] = "Dein TradingView-Chart zeigt einen anderen Markt: große Ebenen kommen von Yahoo."
            return
        try:
            TV_WIEDER.write_text(json.dumps({"res": _tv_ziel(orig), "sym": orig.get("sym"), "t": time.time()}), encoding="utf-8")
        except Exception:  # noqa: BLE001
            pass
        for T in fehlend:
            res = TV_RES[T]
            tv_eval('(function(){window.TradingViewApi._activeChartWidgetWV.value().setResolution("%s",{});return "ok";})()' % res, 15)
            lastn, ok = -1, None
            for _ in range(16):
                time.sleep(0.5)
                r = tv_eval(TV_READ_JS, 25)
                if r and mtf._res_min(r.get("res")) == T and r.get("n", 0) >= 50:
                    if r["n"] == lastn:
                        ok = r
                        break
                    lastn = r["n"]
            if ok:
                TVX["cache"][(ysym, T)] = (time.time(), {"res": ok["res"], "sym": ok["sym"], "bars": ok["bars"]})
                neue += 1
                _CH_CACHE.clear()
        TVX.update(sym=ysym, t=time.time(), series=_tvx_serien(ysym), fehl=0 if neue else TVX["fehl"] + 1,
                   msg="" if neue else "TradingView hat die großen Ebenen nicht geliefert: Yahoo springt ein.")
        mtf._CACHE.clear()
        _CH_CACHE.clear()
    except Exception as exc:  # noqa: BLE001
        TVX["msg"] = f"TradingView-Umschalten fehlgeschlagen ({type(exc).__name__}): Yahoo springt ein."
        TVX["fehl"] += 1
    finally:
        try:
            if orig and orig.get("res"):
                tv_eval('(function(){window.TradingViewApi._activeChartWidgetWV.value().setResolution("%s",{});return "ok";})()' % _tv_ziel(orig), 15)
                try:
                    TV_WIEDER.unlink()
                except OSError:
                    pass
        except Exception:  # noqa: BLE001
            pass
        TVX["running"] = False


def tv_res_setzen(res: str, ysym: str):
    """Stellt das RECHTE TradingView-Fenster auf 30 Sekunden bzw. zurueck auf 1 Minute (nur wenn dort derselbe Markt offen ist)."""
    if res not in ("30S", "1"):
        return False, "Unbekannte Zeitebene."
    if TVX["running"]:
        return False, "TradingView schaltet gerade um, bitte gleich nochmal auf den Zeitrahmen klicken."
    wahl = "var n=window.TradingViewApi._chartWidgetCollection.getAll().length;var c=window.TradingViewApi.chart(n>1?1:0);"
    st = tv_eval("(function(){" + wahl + "return JSON.stringify({sym:c.symbol(),res:String(c.resolution())});})()", 15)
    if not st:
        return False, "TradingView antwortet nicht."
    if not tv_symbol_ok(st.get("sym", ""), ysym):
        return False, "Im rechten TradingView-Fenster ist ein anderer Markt offen."
    if res == "1" and st.get("res") != "30S":
        return True, ""
    if tv_eval("(function(){" + wahl + 'c.setResolution("%s",{});return JSON.stringify("ok");})()' % res, 15) != "ok":
        return False, "Umstellen in TradingView hat nicht geklappt."
    _CH_CACHE.clear()
    _TVS_CACHE.clear()
    mtf._CACHE.clear()
    return True, ""


def tv_extra(ysym: str, tv: list, erlaubt: bool, nur=None, erzwingen: bool = False) -> list:
    """Kerzen fuer Zeitebenen, die dein offener Chart nicht selbst liefern kann.
    Liefert die zuletzt geholten Reihen und startet bei Bedarf im Hintergrund eine Runde (mit `nur` nur fuer diese eine Ebene)."""
    fehlend = [T for _id, _l, T, _y in mtf.TIMEFRAMES if not mtf._tv_rows(tv, T)]
    if nur is not None:
        fehlend = [nur] if erzwingen else [T for T in fehlend if T == nur]   # erzwingen: auch holen, wenn die Ebene nur aus feineren Kerzen berechenbar waere (dann sind es zu wenige Kerzen)
    if not fehlend or not tv or not erlaubt or not (TV_DIR / "src" / "cli" / "index.js").exists():
        return _tvx_serien(ysym)
    jetzt = time.time()
    todo = [T for T in fehlend if jetzt - TVX["cache"].get((ysym, T), (0.0,))[0] > TVX_TTL]
    if todo and not TVX["running"] and (TVX["fehl"] < 3 or jetzt - TVX["t"] > 300):
        TVX["running"] = True
        threading.Thread(target=_tvx_zyklus, args=(ysym, todo), daemon=True).start()
    return _tvx_serien(ysym)


# --------------------------------------------------------------------------- Chart fuers Demo-Konto
_CH_CACHE: dict = {}

# Die sechs ALMA-Linien und der VWAP aus deiner "Golden ALMA Strategie V1.0" im TradingView-Fenster (die Studie rechnet dort mit mehr Vorlauf als das Buero sieht)
ALMA_PLOT_JS = """(function(){var ws=window.TradingViewApi._chartWidgetCollection.getAll();var out=[];
ws.forEach(function(w){try{var m=w.model().model();var ms=m.mainSeries();var srcs=m.dataSources();
for(var i=0;i<srcs.length;i++){var s=srcs[i];if(!s.metaInfo)continue;var mi=s.metaInfo();if((mi.description||'').indexOf('Golden ALMA')<0)continue;
var vis=true;try{vis=s.properties().visible.value()}catch(e){}if(!vis)continue;var d=s.data();var rows=[];
for(var k=d._start;k<d._end;k++){var v=d.valueAt(k);if(!v||v[0]==null)continue;rows.push([v[0],v[1],v[3],v[5],v[7],v[9],v[11],v[13]])}
out.push({sym:ms.symbol(),res:String(ms.interval()),rows:rows});break}}catch(e){}});return JSON.stringify(out)})()"""
def tv_alma_plots() -> list:
    d = (tv_snap(alma=True) or {}).get("alma")
    return d if isinstance(d, list) else []

# Die Dreiecke (Labels) deiner "Golden DAL Strategie" direkt aus TradingView: grosse = Aktivierung, kleine = Kerze ohne Docht
DAL_LBL_JS = """(function(){var ws=window.TradingViewApi._chartWidgetCollection.getAll();var out=[];
ws.forEach(function(w){try{var m=w.model().model();var ms=m.mainSeries();var b=ms.bars();var srcs=m.dataSources();
for(var i=0;i<srcs.length;i++){var s=srcs[i];if(!s.metaInfo||!s._graphics)continue;var mi=s.metaInfo();if((mi.description||'').indexOf('Golden DAL')<0)continue;
var vis=true;try{vis=s.properties().visible.value()}catch(e){}if(!vis)continue;
var g=s._graphics,ix=g._indexes,mp=g._primitivesCollection.dwglabels.get('labels').get(false)._primitivesDataById;var rows=[];
mp.forEach(function(v){if(v.st!=='tup'&&v.st!=='tdn')return;var k=ix[v.x];if(k==null||k<0)return;var bar=b.valueAt(k);if(!bar)return;rows.push([bar[0],v.st==='tup'?1:0,v.sz==='large'?1:0])});
out.push({sym:ms.symbol(),res:String(ms.interval()),rows:rows});break}}catch(e){}});return JSON.stringify(out)})()"""
def tv_dal_labels() -> list:
    d = (tv_snap() or {}).get("dal")
    return d if isinstance(d, list) else []


_TVS_CACHE: dict = {}


def _tv_flags(out: dict) -> dict:
    """Haengt an eine Yahoo-Antwort an, ob TradingView antwortet und ob dort der richtige Markt offen ist."""
    if out.get("ok") and not out.get("live"):
        sym = out.get("sym", "")
        inst = next((i for i in INSTRUMENTS if i["yahoo"] == sym), None)
        out["tv_da"] = bool(TV_SYM)
        out["tv_passt"] = bool(TV_SYM) and tv_symbol_ok(TV_SYM, sym)
        out["tv_name"] = inst["label"] if inst and inst.get("tv") else ""
        out["tv_fehler"] = TV_ERR["text"] if not TV_SYM else ""
    return out


def ampel(sym: str) -> dict:
    """Zaehlt genau die Kacheln oben (Feld farbe: Kurs ueber/unter EMA 9 und EMA 21; gleicher Zwischenspeicher).
    Schaltet TradingView NICHT um."""
    treffer = [(n, g) for g, L in scanner.UNIVERSE.items() for (n, s2) in L if s2 == sym]
    name, group = treffer[0] if treffer else (sym, "")
    if TVX["running"]:
        alt = mtf._CACHE.get((sym, 10))
        res = alt[1] if alt else mtf.analysiere(sym, name, group, [], 10)
    else:
        res = mtf.cached(sym, 10)
        if res is None:
            tv = tv_series_for(sym)
            res = mtf.analysiere(sym, name, group, tv + (tv_extra(sym, tv, False) if tv else []), 10)
    reihe = [{"tf": e.get("id"), "label": e.get("label"), "richtung": None if e.get("fehler") else e.get("farbe")} for e in res["zeitebenen"]]
    return {"ok": True, "sym": sym, "zeitrahmen": reihe, "long": sum(1 for r in reihe if r["richtung"] == "long"),
            "short": sum(1 for r in reihe if r["richtung"] == "short"), "gesamt": len(reihe), "zeit": res.get("zeit") or time.strftime("%H:%M:%S")}


_TREF_CACHE: dict = {}


def tages_ref(sym: str):
    """Schlusskurs des Vortags (Yahoo, Tageskerzen), 5 Minuten gemerkt."""
    hit = _TREF_CACHE.get(sym)
    if hit and time.time() - hit[0] < 300:
        return hit[1]
    ref = None
    try:
        rows = mtf.fetch(sym, "1d", "5d")
        if len(rows) >= 2:
            ref = float(rows[-2][4])
    except Exception:  # noqa: BLE001
        ref = hit[1] if hit else None
    _TREF_CACHE[sym] = (time.time(), ref)
    return ref


_ALT_CACHE: dict = {}


def _aeltere_ergaenzen(sym: str, rows: list, T: int = 1):
    """1-Minuten-Chart: TradingView liefert nur die zuletzt geladenen Kerzen (oft nur ein paar Stunden). Aeltere Kerzen (bis 5 Tage) kommen von Yahoo,
    um den Versatz zu TradingView (z. B. Spot gegen Future) verschoben, damit am Uebergang keine Luecke entsteht. Rueckgabe: (Kerzen, ergaenzt?)"""
    hit = _ALT_CACHE.get(sym)
    if hit and time.time() - hit[0] < 300:
        y = hit[1]
    else:
        y = mtf.fetch(sym, "1m", "5d")
        _ALT_CACHE[sym] = (time.time(), y)
    if T > 1:
        y = mtf.resample(y, T * 60)
    t0 = rows[0][0]
    alt = [r for r in y if r[0] < t0]
    if not alt:
        return rows, False
    ytab = {int(r[0]): r for r in y}
    diffs = sorted(rows[i][4] - ytab[int(rows[i][0])][4] for i in range(min(len(rows), 240)) if int(rows[i][0]) in ytab)
    off = diffs[len(diffs) // 2] if len(diffs) >= 20 else (rows[0][1] - alt[-1][4])
    # Volumen: Yahoo (Future) und TradingView (z. B. CFD-Tickvolumen) haben verschiedene Mengen. Auf die Ueberlappung skalieren, sonst stimmt der VWAP (Volumen-Gewicht) nicht.
    sv = sum((rows[i][5] if len(rows[i]) > 5 else 0) or 0 for i in range(min(len(rows), 240)) if int(rows[i][0]) in ytab)
    sy = sum((ytab[int(rows[i][0])][5] or 0) for i in range(min(len(rows), 240)) if int(rows[i][0]) in ytab)
    vf = (sv / sy) if (sv > 0 and sy > 0) else 1.0
    alt = [(r[0], r[1] + off, r[2] + off, r[3] + off, r[4] + off, (r[5] or 0) * vf) for r in alt]
    return alt + list(rows), True


def _frisch_ueberlagern(rows, tv, T: int):
    """Grosse Ebenen (z. B. 15 Min) kommen oft aus einer Momentaufnahme, die TradingView nur alle 10 Minuten neu liefert (der Chart muss dafuer umschalten).
    Dann steht die laufende Kerze bis zu 10 Minuten still, obwohl der Kurs weiterlaeuft. Darum wird die laufende Kerze (und neue Kerzen) immer aus der
    feinsten LIVE-Reihe nachgerechnet, die dein TradingView-Fenster ohnehin zeigt (z. B. der 1-Min-Chart)."""
    best = None
    for x in tv or []:
        r = mtf._res_min(x.get("res"))
        if not r or r >= T or T % r:
            continue
        fr = [(b[0], b[1], b[2], b[3], b[4], (b[5] if len(b) > 5 else 0) or 0) for b in (x.get("bars") or []) if len(b) >= 5 and None not in b[:5]]
        if len(fr) >= 5 and (best is None or r > best[0]):
            best = (r, fr)
    if not best or not rows:
        return rows
    secs = T * 60
    kl = mtf._fenster(int(rows[-1][0]), secs)
    erst = mtf._fenster(int(best[1][0][0]), secs)   # erstes (evtl. angeschnittenes) Fenster der Live-Reihe
    out = list(rows)
    for b in mtf.resample(best[1], secs):
        kb = mtf._fenster(int(b[0]), secs)
        if kb < kl:
            continue
        if kb == kl:
            if kb > erst:
                out[-1] = (out[-1][0],) + tuple(b[1:])
            else:   # Live-Reihe deckt den Kerzenanfang nicht ab: Eroeffnung behalten, Hoch/Tief/Schluss nachziehen
                o = out[-1]
                out[-1] = (o[0], o[1], max(o[2], b[2]), min(o[3], b[3]), b[4], o[5] if len(o) > 5 else 0)
        else:
            out.append(b)
    return out


def chart_data(sym: str, kid: str, erlaubt: bool = True, ma: str = "ema") -> dict:
    """Kerzen fuer den Chart im Demo-Konto: TradingView, sonst Yahoo."""
    tf = next((x for x in mtf.TIMEFRAMES + mtf.CHART_EXTRA if x[0] == kid), None)
    if not tf:
        return {"ok": False, "message": "Unbekannte Zeitebene."}
    _id, label, T, (iv, rng, nsec) = tf
    key = (sym, kid, ma)
    hit = _CH_CACHE.get(key)
    if hit and time.time() - hit[0] < (2 if hit[1].get("live") else 15):
        return _tv_flags(hit[1])
    rows, quelle, live = None, "", False
    c = _TVS_CACHE.get(sym)
    if TVX["running"]:  # TradingView schaltet gerade um: bekannten TradingView-Stand nutzen, nicht auf Yahoo ausweichen
        tv = c[1] if c else []
    elif c and time.time() - c[0] < 0.5:
        tv = c[1]
    else:
        tv = tv_series_for(sym)
        _TVS_CACHE[sym] = (time.time(), tv)
    if tv:
        rows = mtf._tv_rows(tv, T)
        if not rows:  # Ebene steckt nicht im offenen Chart: ueber die Umschaltung aus TradingView holen (nur diese eine)
            rows = mtf._tv_rows(tv + (tv_extra(sym, tv, erlaubt, T) or []), T)
        elif T > 1 and len(rows) < 250 and not any(mtf._res_min(x.get("res")) == T for x in tv):
            # Die Ebene wird nur aus feineren Kerzen berechnet (z. B. 3 Min aus 300 Ein-Minuten-Kerzen = nur 100 Kerzen):
            # echte Reihe aus TradingView holen (300 Kerzen) und mit den frischen, berechneten Kerzen verbinden
            try:
                ex = tv_extra(sym, tv, erlaubt, T, True) or []
                rows2 = mtf._tv_rows(tv + ex, T)
                if rows2 and len(rows2) > len(rows):
                    t0 = rows[0][0]
                    rows = [r for r in rows2 if r[0] < t0] + list(rows)
            except Exception:  # noqa: BLE001
                traceback.print_exc()
        if rows:
            quelle, live = "TradingView", True
            if T > 1:
                try:
                    rows = _frisch_ueberlagern(list(rows), tv, T)
                except Exception:  # noqa: BLE001
                    traceback.print_exc()
    if not rows and T < 1 and not TVX["running"]:   # Sekunden-Kerzen gibt es nur live, nie von Yahoo und nie als alte Momentaufnahme
        return {"ok": False, "message": "30 Sekunden gibt es nur live aus TradingView. Klicke noch einmal auf „30 Sek“, dann stellt sich das rechte TradingView-Fenster um."}
    if not rows and TVX["running"]:
        if hit:
            return hit[1]
        return {"ok": False, "message": "TradingView holt diese Zeitebene (der Chart schaltet kurz um und kommt gleich zurück) …"}
    if not rows:
        try:
            rows = mtf.resample(mtf.fetch(sym, iv, rng), nsec)
            quelle = "Yahoo (TradingView liefert hier nichts)" if not tv else "Yahoo (diese Ebene kommt nicht aus TradingView)"
        except Exception as exc:  # noqa: BLE001
            return {"ok": False, "message": f"Keine Kerzen: {type(exc).__name__}"}
    nmax = max(500, -(-2400 // T)) if T in (1, 2, 3, 5) else 500   # 1, 2, 3 und 5 Min: rund 1,5 bis 2 Tage zurueckschauen (2400 / 1200 / 800 / 500 Kerzen)
    if live and T in (1, 2, 3, 5, 15) and len(rows) < nmax:   # TradingView liefert nur die zuletzt geladenen Kerzen: aeltere von Yahoo davor setzen
        try:
            rows, erg = _aeltere_ergaenzen(sym, list(rows), T)
            if erg:
                quelle += " + Yahoo (ältere Kerzen)"
        except Exception:  # noqa: BLE001
            traceback.print_exc()
    rows_all, rows = rows, rows[-nmax:]
    out = {"ok": True, "sym": sym, "tf": kid, "label": label, "quelle": quelle, "live": live, "tvx": TVX["msg"],
           "bars": [[int(r[0]), r[1], r[2], r[3], r[4]] for r in rows], "tick": paper.meta(sym)["tick"]}
    try:
        _tr = tages_ref(sym)
        if _tr:
            out["tagpct"] = round((float(rows[-1][4]) - _tr) / _tr * 100, 2)
    except Exception:  # noqa: BLE001
        pass
    off = len(rows_all) - len(rows)
    try:  # Golden-EMA: auf allen Kerzen rechnen (genauere EMAs), nur den sichtbaren Teil mitschicken
        hist = None   # Anfang des Handelstags aus einer groeberen TradingView-Serie holen, wenn die feine Serie nicht so weit zurueckreicht
        for s_ in sorted((x for x in (tv or []) if (mtf._res_min(x.get("res")) or 0) > T and (mtf._res_min(x.get("res")) or 0) < 1440), key=lambda x: mtf._res_min(x.get("res"))):
            hr = [(b[0], b[1], b[2], b[3], b[4], (b[5] if len(b) > 5 else 0) or 0) for b in (s_.get("bars") or []) if len(b) >= 5 and None not in b[:5]]
            if hr:
                hist = (mtf._res_min(s_.get("res")), hr)
                break
        ov = None
        if ma == "alma" and live:   # die Linien direkt aus deiner Studie uebernehmen, wenn sie im selben Chart (Markt und Zeitebene) laeuft
            try:
                ent = next((x for x in (tv or []) if (mtf._res_min(x.get("res")) or 0) == T), None)
                pane = next((p_ for p_ in tv_alma_plots() if ent and p_.get("res") == str(ent.get("res")) and p_.get("sym") == ent.get("sym")), None)
                if pane and pane.get("rows"):
                    zeile = {int(r_[0]): i_ for i_, r_ in enumerate(rows_all)}
                    ov = {k_: [None] * len(rows_all) for k_ in ("e9", "e15", "e21", "e50", "e100", "e200", "vw")}
                    for r_ in pane["rows"]:
                        i_ = zeile.get(int(r_[0]))
                        if i_ is not None:
                            for k_, v_ in zip(("e9", "e15", "e21", "e50", "e100", "e200", "vw"), r_[1:8]):
                                ov[k_][i_] = v_
            except Exception:  # noqa: BLE001
                traceback.print_exc()
                ov = None
        ind = golden.berechne(rows_all, T, hist, ma, override=ov, krypto=sym.endswith("-USD"))
        if ind:
            out["ind"] = {k: (v if k in ("vw_ok", "ma") else [[s[0] - off] + list(s[1:]) for s in v if s[0] >= off] if k in ("sig", "cross") else v[off:]) for k, v in ind.items()}
    except Exception:  # noqa: BLE001
        traceback.print_exc()
    try:  # Golden DAL V8.1: EMA 20/50 und Aktivierungs-Dreiecke (ohne Trade-Linien)
        dd = dal.berechne(rows_all, float(paper.meta(sym)["tick"]), nur_ohne_position=False)   # Chart: jede Aktivierung zeigen, auch bei offenem Trade
        if dd and live:   # die Dreiecke genau so uebernehmen, wie sie deine Golden-DAL-Studie in TradingView zeichnet (gleicher Markt, gleiche Zeitebene)
            try:
                ent = next((x for x in (tv or []) if (mtf._res_min(x.get("res")) or 0) == T), None)
                pane = next((p_ for p_ in tv_dal_labels() if ent and p_.get("res") == str(ent.get("res")) and p_.get("sym") == ent.get("sym")), None)
                if pane and pane.get("rows"):
                    zeile = {int(r_[0]): i_ for i_, r_ in enumerate(rows_all)}
                    gross, klein = [], []
                    for t_, up_, gr_ in sorted(pane["rows"]):
                        i_ = zeile.get(int(t_))
                        if i_ is not None:
                            (gross if gr_ else klein).append([i_, "buy" if up_ else "sell"])
                    dd = dict(dd, sig=gross, roh=klein)
                    out["dal_quelle"] = "TradingView"
            except Exception:  # noqa: BLE001
                traceback.print_exc()
        if dd:
            # sig = grosse Aktivierungs-Dreiecke, roh = kleine Dreiecke auf Kerzen ohne Docht: beide nach Kerzennummer verschieben,
            # die EMAs einfach vorne abschneiden
            out["dal"] = {k: ([[s[0] - off, s[1]] for s in v if s[0] >= off] if k in ("sig", "roh") else v[off:]) for k, v in dd.items()}
    except Exception:  # noqa: BLE001
        traceback.print_exc()
    _CH_CACHE[key] = (time.time(), out)
    _tv_flags(out)
    return out


def tv_symbol_ok(tvsym: str, ysym: str) -> bool:
    s = (tvsym or "").upper()
    for inst in INSTRUMENTS:
        if inst["yahoo"] == ysym:
            return any(k in s for k in inst["keys"])
    base = re.sub(r"[0-9]*!$", "", s.split(":")[-1])
    return base == ysym.upper().replace("=F", "").replace("-USD", "")


def tv_series_for(ysym: str) -> list:
    """Kerzen aller TradingView-Charts, die zum Markt passen (leer, wenn TradingView nicht erreichbar ist)."""
    arr = (tv_snap() or {}).get("alle") or []
    return [x for x in arr if tv_symbol_ok(x.get("sym", ""), ysym)]


def ysym_from_tv(tvsym: str) -> str:
    """Ordnet das Symbol deines TradingView-Charts einem Markt der Liste zu (Standard: Gold)."""
    s = (tvsym or "").upper()
    if not s:
        return "GC=F"
    for inst in INSTRUMENTS:
        if any(k in s for k in inst["keys"]):
            return inst["yahoo"]
    base = re.sub(r"[0-9]*!$", "", s.split(":")[-1])
    known = {x for L in scanner.UNIVERSE.values() for _n, x in L}
    for cand in (base, base + "=F", base + "-USD"):
        if cand in known:
            return cand
    return "GC=F"


TV_SYM = ""
GOLD_KEYS = ("XAU", "GC1", "MGC", "GC=F", "TVC:GOLD", "COMEX:GC", "COMEX_MINI:MGC")


INSTRUMENTS = [
    {"label": "XAUUSD", "names": ("gold", "xau", "xauusd", "gc", "gc=f"), "fw": "MGC=F", "yahoo": "GC=F", "yl": "GC=F (Gold-Future)", "tv": "CAPITALCOM:XAUUSD", "keys": ("XAU", "GC=F", "TVC:GOLD", "COMEX:GC")},   # "GC1" entfernt: steckt auch in MGC1! (Micro-Gold ist ein eigener Markt)
    {"label": "BTC-USD", "names": ("bitcoin", "btc", "btc-usd", "btcusd", "btcusdt"), "fw": "BTC-USD", "yahoo": "BTC-USD", "yl": "BTC-USD", "tv": "CAPITALCOM:BTCUSD", "keys": ("BTC",)},
    {"label": "ETH-USD", "names": ("ethereum", "eth", "eth-usd", "ethusd", "ethusdt"), "fw": "ETH-USD", "yahoo": "ETH-USD", "yl": "ETH-USD", "tv": "CAPITALCOM:ETHUSD", "keys": ("ETH",)},
    {"label": "SILBER", "names": ("silber", "silver", "xag", "xagusd", "si", "si=f"), "fw": "SI=F", "yahoo": "SI=F", "yl": "SI=F (Silber-Future)", "tv": "CAPITALCOM:SILVER", "keys": ("XAG", "SILVER", "SI1")},
    {"label": "NASDAQ", "names": ("nasdaq", "nq", "us100", "ndx", "nq=f"), "fw": "NQ=F", "yahoo": "NQ=F", "yl": "NQ=F (Nasdaq-Future)", "tv": "CAPITALCOM:US100", "keys": ("US100", "NAS", "NQ", "NDX")},
    # Micro-Futures (zusaetzlich zu den CFDs): eigene Maerkte, damit ein MGC1!/SIL1!-Chart nicht als CFD zaehlt
    {"label": "MGC1", "names": ("mgc1", "mgc1!", "mgc", "mgc=f", "goldmikro", "gold micro", "micro gold"), "fw": "MGC=F", "yahoo": "MGC=F", "yl": "MGC=F (Micro-Gold-Future)", "tv": "COMEX_MINI:MGC1!", "keys": ("MGC",)},
    {"label": "SIL1", "names": ("sil1", "sil1!", "sil", "sil=f", "silbermikro", "silber micro", "micro silver"), "fw": "SIL=F", "yahoo": "SIL=F", "yl": "SIL=F (Micro-Silber-Future)", "tv": "COMEX_MINI:SIL1!", "keys": ("SIL1", "SIL=F")},
]
CUR: dict = {"inst": None}


def resolve_instrument(text: str) -> dict:
    t = (text or "").strip().lower()
    for inst in INSTRUMENTS:
        if t in inst["names"]:
            return inst
    up = (text or "").strip().upper() or "XAUUSD"
    return {"label": up, "names": (t,), "fw": up, "yahoo": up, "yl": up, "tv": None, "keys": (up.replace("-USD", "").replace("=F", ""),)}


def tv_matches() -> bool:
    """True, wenn der TradingView-Chart zum Instrument des Laufs passt (oder kein Lauf/kein Symbol bekannt ist)."""
    inst, sym = CUR.get("inst"), TV_SYM.upper()
    if not inst or not sym:
        return True
    return any(k in sym for k in inst["keys"])


def _yahoo_symbol() -> tuple[str, str]:
    inst = CUR.get("inst")
    if not inst:
        return "GC=F", "GC=F (Gold-Future)"
    return inst["yahoo"], inst["yl"]


def switch_tradingview(inst: dict):
    """Stellt den Buero-Chart in TradingView auf das Instrument um: der zweite Chart (Chart 1), dein erster bleibt frei.
    Gibt es nur einen einzigen Chart, wird dieser umgestellt."""
    if not inst.get("tv") or not (TV_DIR / "src" / "cli" / "index.js").exists():
        return
    ok = 0
    for idx in ("1", "0"):
        try:
            out = _run(["node", "src/cli/index.js", "pane", "symbol", idx, inst["tv"]], cwd=str(TV_DIR),
                                 capture_output=True, text=True, timeout=25, encoding="utf-8", errors="replace")
            if '"success": true' in out.stdout:
                ok += 1
                break
        except Exception:  # noqa: BLE001
            pass
    event(f"TradingView-Charts auf {inst['tv']} umgestellt." if ok else "TradingView nicht erreichbar, Kurse kommen von Yahoo.")
    bump()


def _market_from_yahoo():
    ysym, ylabel = _yahoo_symbol()
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{ysym}?interval=1m&range=1d"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=10) as r:
        j = json.loads(r.read().decode("utf-8"))
    res = j["chart"]["result"][0]
    ts = res["timestamp"]
    q = res["indicators"]["quote"][0]
    bars = []
    for i, t in enumerate(ts):
        o, h, l, c = q["open"][i], q["high"][i], q["low"][i], q["close"][i]
        if None in (o, h, l, c):
            continue
        bars.append([t, o, h, l, c])
    return {"source": "Yahoo Finance (Ersatzquelle, evtl. verzögert)", "symbol": ylabel, "res": "1", "bars": bars[-400:]}


def market_loop():
    global MARKET
    while True:
        try:
            m = None
            global TV_SYM
            if TVX["running"]:  # TradingView schaltet gerade kurz fuer die grossen Zeitebenen um: Kurse nicht neu lesen
                time.sleep(1)
                continue
            try:
                m = _market_from_tradingview()
            except Exception:  # noqa: BLE001
                m = None
            TV_SYM = m["symbol"] if m else ""
            if m:
                TV_LAST.clear()
                TV_LAST.update(m, t=time.time())
            if m is not None and not tv_matches():
                m = None  # TradingView zeigt ein anderes Instrument als der Analyse-Lauf
            if m is None:
                m = _market_from_yahoo()
            m["updated"] = time.time()
            m["error"] = ""
            MARKET = m
        except Exception as exc:  # noqa: BLE001
            MARKET = {**MARKET, "error": f"{type(exc).__name__}: {exc}"}
        time.sleep(1.5)   # Kurs aus TradingView: alle ca. 2 Sekunden (frueher 4 + Lesezeit)


# --------------------------------------------------------------------------- HTTP
LAUF_ID = int(time.time() * 1000)   # neu bei jedem Programmstart: die offene Seite laedt sich dann selbst neu


class BueroServer(ThreadingHTTPServer):
    # Standard sind nur 5 wartende Verbindungen. Beim Laden von zwei Charts kommen viel mehr auf einmal an,
    # Windows wies dann einzelne ab und der Chart blieb leer, weil eine Programmdatei fehlte.
    request_queue_size = 128


# --------------------------------------------------------------------------- Zugang fuer eine zweite Person im WLAN
UI_DATEI = HERE / "ui-einstellungen.json"    # Anzeige-Einstellungen vom Hauptrechner
GAST_DATEI = HERE / "gast-zugang.json"      # Salz + Pruefsumme des Passworts (nicht auf GitHub)
_GAST_FEHL: dict = {}                      # IP -> (Fehlversuche, gesperrt bis)


def _gast_config():
    try:
        return json.loads(GAST_DATEI.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        return None


def _gast_token(cfg) -> str:
    return hmac.new(bytes.fromhex(cfg["salz"]), b"gast-sitzung:" + cfg["hash"].encode(), "sha256").hexdigest()


def _gast_pw_ok(cfg, pw: str) -> bool:
    h = hashlib.pbkdf2_hmac("sha256", pw.encode("utf-8"), bytes.fromhex(cfg["salz"]), 200_000).hex()
    return hmac.compare_digest(h, cfg["hash"])


# --- Handy (iPhone im WLAN): eigenes Passwort, darf BEIDE Konten sehen und Sell/Buy, Position schliessen. Sonst nichts.
HANDY_DATEI = HERE / "handy-zugang.json"   # Salz + Pruefsumme (nicht auf GitHub)
HANDY_ZEICH = HERE / "handy-zeichnungen.json"   # Zeichnungen, die auf dem Handy gemacht wurden (Abgleich mit dem Hauptprogramm)
HANDY_LOESCH = HERE / "handy-geloescht.json"   # Zeichnungs-IDs, die auf einer Seite geloescht wurden (die andere Seite loescht mit)
HANDY_FAV = HERE / "handy-einstellungen.json"   # Einstellungen und Favoriten der Handy-Seite: auf dem Rechner gespeichert, damit sie nach Neuladen/Browser-Wechsel erhalten bleiben
HANDY_POST_OK = ("/zeichnungen-favoriten", "/zeichnungen-handy", "/zeichnungen-loeschen", "/konto-order", "/konto-close", "/konto-closeall", "/konto-partial", "/konto-storno", "/konto-modify", "/konto-order-sltp", "/konto-orderpreis", "/konto-breakeven", "/konto-trailing", "/konto-stufen")


def _handy_config():
    try:
        return json.loads(HANDY_DATEI.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        return None


def _handy_token(cfg) -> str:
    return hmac.new(bytes.fromhex(cfg["salz"]), b"handy-sitzung:" + cfg["hash"].encode(), "sha256").hexdigest()


HANDY_LOGIN_HTML = """<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Handy-Anmeldung</title>
<body style="font-family:-apple-system,system-ui,sans-serif;background:#0f1218;color:#e8ecf4;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0">
<form method="post" action="/handy-login" onsubmit="anmelden();return false" style="background:#1a1f2b;padding:26px;border-radius:16px;width:min(340px,92vw)">
<h2 style="margin:0 0 6px">Handy-Ansicht</h2><div style="color:#8e98ad;margin-bottom:14px">Passwort eingeben</div>
<input id="pw" name="pw" type="password" placeholder="Passwort" autofocus autocapitalize="off" autocorrect="off" spellcheck="false" style="width:100%;box-sizing:border-box;padding:14px;border-radius:10px;border:1px solid #39435a;background:#0f1218;color:#fff;font-size:1.1rem">
<label style="display:flex;gap:8px;align-items:center;margin-top:10px;color:#8e98ad"><input type="checkbox" onchange="document.getElementById('pw').type=this.checked?'text':'password'"> Passwort anzeigen</label>
<button type="button" id="abtn" onclick="anmelden()" style="touch-action:manipulation;-webkit-appearance:none;margin-top:14px;width:100%;padding:16px;border:0;border-radius:10px;background:#2f7bd9;color:#fff;font-size:1.15rem;font-weight:700">Anmelden</button>
<p id="fm" style="color:#ff8f8f;font-size:1.05rem;font-weight:600;min-height:1.4em;margin:12px 0 0">%FEHLER%</p></form>
<script>
async function anmelden(){var fm=document.getElementById("fm"),pw=document.getElementById("pw").value;fm.style.color="#ffd479";fm.textContent="Anmeldung läuft …";
try{var r=await fetch("/handy-login",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:"pw="+encodeURIComponent(pw)});
if(r.ok&&r.url.indexOf("/handy-login")<0){location.href="/handy";return}
var t=await r.text(),d=new DOMParser().parseFromString(t,"text/html"),p=d.getElementById("fm");fm.style.color="#ff8f8f";fm.textContent=(p&&p.textContent.trim())||"Anmeldung fehlgeschlagen."}
catch(e){fm.style.color="#ff8f8f";fm.textContent="Keine Verbindung zum Rechner."}}
</script>"""


GAST_LOGIN_HTML = """<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Anmelden</title>
<body style="font-family:system-ui;background:#10131a;color:#e8ecf4;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0">
<form method="post" action="/gast-login" style="background:#1a1f2b;padding:28px;border-radius:14px;width:280px;box-shadow:0 12px 30px rgba(0,0,0,.4)">
<h2 style="margin:0 0 14px">Agenten-Übersicht</h2><input name="pw" type="password" placeholder="Passwort" autofocus style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #39435a;background:#10131a;color:#fff;font-size:1rem">
<button style="margin-top:12px;width:100%;padding:10px;border:0;border-radius:8px;background:#2f7bd9;color:#fff;font-size:1rem;font-weight:700">Anmelden</button>
<p style="color:#ff8f8f;min-height:1.2em">%FEHLER%</p></form>"""


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *a):  # ruhig bleiben
        pass

    def _send(self, code: int, body: bytes, ctype: str = "application/json; charset=utf-8"):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _json(self, obj, code=200):
        self._send(code, json.dumps(obj, ensure_ascii=False).encode("utf-8"))

    def _lokal(self) -> bool:
        return self.client_address[0] in ("127.0.0.1", "::1", "::ffff:127.0.0.1")

    def _zugang(self, post: bool) -> bool:
        """Legt fest, welches Konto die Anfrage bekommt. Dein Rechner (127.0.0.1) darf alles. Alle anderen im WLAN brauchen das Passwort,
        sehen nur Anzeige und handeln nur im eigenen Gast-Konto. Gibt False zurueck, wenn die Antwort schon gesendet wurde."""
        ck = self.headers.get("Cookie") or ""
        self._gast = False
        if self._lokal():
            if (self.headers.get("Host") or "") not in (f"127.0.0.1:{PORT}", f"localhost:{PORT}"):
                self._send(403, b"kein Zugang", "text/plain; charset=utf-8")
                return False
            _TL.k = paper_regel if "konto=regel" in ck else paper_haupt
            return True
        hcfg = _handy_config()
        pfad = self.path.split("?")[0]
        self._handy = False
        if hcfg and (pfad in ("/handy", "/handy-login") or pfad.startswith(("/s/handy", "/chart", "/konto", "/zeichnungen", "/ampel"))):
            ip = self.client_address[0]
            m = re.search(r"(?:^|;\s*)handy=([0-9a-f]+)", ck)
            if pfad == "/handy-login":
                fehl, bis = _GAST_FEHL.get("h" + ip, (0, 0))
                if post:
                    length = int(self.headers.get("Content-Length", "0") or 0)
                    roh = self.rfile.read(min(length, 2000)).decode("utf-8", "ignore")
                    from urllib.parse import parse_qs
                    pw = (parse_qs(roh).get("pw") or [""])[0]
                    h = hashlib.pbkdf2_hmac("sha256", pw.encode("utf-8"), bytes.fromhex(hcfg["salz"]), 200_000).hex()
                    if time.time() < bis:
                        self._send(429, HANDY_LOGIN_HTML.replace("%FEHLER%", "Zu viele Versuche. Bitte später nochmal.").encode("utf-8"), "text/html; charset=utf-8")
                    elif hmac.compare_digest(h, hcfg["hash"]):
                        _GAST_FEHL.pop("h" + ip, None)
                        self.send_response(302)
                        self.send_header("Set-Cookie", f"handy={_handy_token(hcfg)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000")
                        self.send_header("Location", "/handy")
                        self.send_header("Content-Length", "0")
                        self.end_headers()
                    else:
                        fehl += 1
                        _GAST_FEHL["h" + ip] = (fehl, time.time() + 600 if fehl >= 8 else 0)
                        time.sleep(1.0)
                        self._send(401, HANDY_LOGIN_HTML.replace("%FEHLER%", "Passwort falsch.").encode("utf-8"), "text/html; charset=utf-8")
                else:
                    self._send(200, HANDY_LOGIN_HTML.replace("%FEHLER%", "").encode("utf-8"), "text/html; charset=utf-8")
                return False
            if m and hmac.compare_digest(m.group(1), _handy_token(hcfg)):
                self._handy = True
                _TL.k = paper_regel if "konto=regel" in ck else paper_gast if "konto=gast" in ck else paper_haupt   # Handy waehlt das Konto selbst: 12er-Team, Gast oder Hauptkonto
                return True
            if pfad == "/handy":
                self.send_response(302)
                self.send_header("Location", "/handy-login")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return False
        cfg = _gast_config()
        if not cfg:
            self._send(403, b"kein Zugang", "text/plain; charset=utf-8")
            return False
        ip = self.client_address[0]
        if pfad == "/gast-login":
            fehl, bis = _GAST_FEHL.get(ip, (0, 0))
            if post:
                length = int(self.headers.get("Content-Length", "0") or 0)
                roh = self.rfile.read(min(length, 2000)).decode("utf-8", "ignore")
                from urllib.parse import parse_qs
                pw = (parse_qs(roh).get("pw") or [""])[0]
                if time.time() < bis:
                    self._send(429, GAST_LOGIN_HTML.replace("%FEHLER%", "Zu viele Versuche. Bitte später nochmal.").encode("utf-8"), "text/html; charset=utf-8")
                elif _gast_pw_ok(cfg, pw):
                    _GAST_FEHL.pop(ip, None)
                    self.send_response(302)
                    self.send_header("Set-Cookie", f"gast={_gast_token(cfg)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000")
                    self.send_header("Location", "/uebersicht")
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                else:
                    fehl += 1
                    _GAST_FEHL[ip] = (fehl, time.time() + 600 if fehl >= 8 else 0)
                    time.sleep(1.0)
                    self._send(401, GAST_LOGIN_HTML.replace("%FEHLER%", "Passwort falsch.").encode("utf-8"), "text/html; charset=utf-8")
            else:
                self._send(200, GAST_LOGIN_HTML.replace("%FEHLER%", "").encode("utf-8"), "text/html; charset=utf-8")
            return False
        m = re.search(r"(?:^|;\s*)gast=([0-9a-f]+)", ck)
        if not (m and hmac.compare_digest(m.group(1), _gast_token(cfg))):
            if post or pfad.startswith(("/chart", "/konto", "/kurve", "/state", "/events")):
                self._send(401, b'{"ok": false, "message": "nicht angemeldet"}')
            else:
                self.send_response(302)
                self.send_header("Location", "/gast-login")
                self.send_header("Content-Length", "0")
                self.end_headers()
            return False
        self._gast = True
        _TL.k = paper_regel if "konto=regel" in ck else paper_gast
        return True

    def _origin_ok(self) -> bool:
        origin = self.headers.get("Origin", "")
        if not origin or origin in (f"http://127.0.0.1:{PORT}", f"http://localhost:{PORT}"):
            return True
        return bool(getattr(self, "_gast", False) or getattr(self, "_handy", False)) and origin == "http://" + (self.headers.get("Host") or "")

    def do_GET(self):  # noqa: N802
        if not self._zugang(False):
            return
        self._get()

    def do_POST(self):  # noqa: N802
        if not self._zugang(True):
            return
        if not self._origin_ok():   # fremde Webseiten duerfen nichts ausloesen
            self.rfile.read(min(int(self.headers.get("Content-Length", "0") or 0), 2_000_000))
            return self._json({"ok": False, "message": "Fremde Herkunft abgelehnt."}, 403)
        if getattr(self, "_handy", False):
            if not (self.path in HANDY_POST_OK and self._origin_ok()):
                length = int(self.headers.get("Content-Length", "0") or 0)
                self.rfile.read(length)
                return self._json({"ok": False, "message": "Das geht vom Handy aus nicht."}, 403)
        elif getattr(self, "_gast", False):
            erlaubt = self.path.startswith("/konto-") and _TL.k is paper_gast and self._origin_ok()
            if not erlaubt:
                length = int(self.headers.get("Content-Length", "0") or 0)
                self.rfile.read(length)
                msg = "Das 12er-Team KI-Konto ist nur zum Ansehen." if self.path.startswith("/konto-") else "Das darf nur der Hauptrechner."
                return self._json({"ok": False, "message": msg}, 403)
        self._post()

    def _get(self):
        if self.path.split("?")[0] == "/zeichnungen-favoriten":
            try:
                w = json.loads(HANDY_FAV.read_text(encoding="utf-8"))
            except Exception:  # noqa: BLE001
                w = None
            return self._json({"ok": True, "werte": w})
        if self.path.split("?")[0] == "/zeichnungen":   # Zeichnungen fuer den Abgleich Hauptprogramm <-> Handy
            try:
                w = json.loads(UI_DATEI.read_text(encoding="utf-8"))
            except Exception:  # noqa: BLE001
                w = {}

            def _liste(k):
                try:
                    v = json.loads(w.get(k) or "[]")
                    return v if isinstance(v, list) else []
                except Exception:  # noqa: BLE001
                    return []
            try:
                hz = json.loads(HANDY_ZEICH.read_text(encoding="utf-8"))
            except Exception:  # noqa: BLE001
                hz = []
            try:
                gl = json.loads(HANDY_LOESCH.read_text(encoding="utf-8"))
            except Exception:  # noqa: BLE001
                gl = []
            return self._json({"haupt": {"kLin": _liste("kLin"), "kVier": _liste("kVier")}, "handy": hz if isinstance(hz, list) else [],
                               "geloescht": gl if isinstance(gl, list) else []})
        if self.path == "/ui-einstellungen":   # deine Anzeige-Einstellungen (Design, Kerzenfarben, 2 Charts ...) fuer die zweite Person
            try:
                w = json.loads(UI_DATEI.read_text(encoding="utf-8"))
            except Exception:  # noqa: BLE001
                w = {}
            return self._json({"lokal": self._lokal(), "werte": w})
        if self.path in ("/", "/index.html"):
            self._send(200, (HERE / "index.html").read_bytes(), "text/html; charset=utf-8")
        elif self.path.startswith("/s/"):   # Teile der Uebersicht (Design und Skripte), nur einfache Dateinamen aus dem Ordner static
            name = self.path[3:].split("?")[0]
            datei = HERE / "static" / name
            if re.fullmatch(r"[a-z0-9_-]+\.(css|js|woff2|jpg)", name) and datei.is_file():
                ctype = {"css": "text/css; charset=utf-8", "js": "application/javascript; charset=utf-8", "woff2": "font/woff2", "jpg": "image/jpeg"}[name.rsplit(".", 1)[1]]
                self._send(200, datei.read_bytes(), ctype)
            else:
                self._send(404, b"nicht gefunden", "text/plain; charset=utf-8")
        elif self.path.split("?")[0] == "/handy":
            self._send(200, (HERE / "static" / "handy.html").read_bytes(), "text/html; charset=utf-8")
        elif self.path.split("?")[0] in ("/uebersicht", "/uebersicht.html"):   # "?links=1" = zweiter Chart (nur Anzeige)
            seite = (HERE / "uebersicht.html").read_bytes()
            if getattr(self, "_gast", False):   # fuer die zweite Person: Neustart/Beenden ausblenden
                seite = seite.replace(b"</head>", b'<style>button[onclick^="buero("]{display:none!important}</style></head>', 1)
            self._send(200, seite, "text/html; charset=utf-8")
        elif self.path == "/scan":
            self._json(scanner.status())
        elif self.path == "/team":
            self._json(TEAM)
        elif self.path.startswith("/konto"):
            from urllib.parse import parse_qs, urlparse
            sym = (parse_qs(urlparse(self.path).query).get("symbol") or ["auto"])[0]
            auto = sym == "auto"
            if auto:
                sym = ysym_from_tv(TV_SYM)
            known = {x for L in scanner.UNIVERSE.values() for _n, x in L}
            if sym not in known:
                return self._json({"ok": False, "message": "Unbekannter Markt."}, 400)
            out = paper.zusammenfassung(feeds_for([sym]), sym)
            out.update(auto=auto, tv_symbol=TV_SYM, ok=True, team=auto_status(), warnung=_ueberwachung_warnung(), lauf=LAUF_ID)
            self._json(out)
        elif self.path.startswith("/kurve"):
            from urllib.parse import parse_qs, urlparse
            b = (parse_qs(urlparse(self.path).query).get("bereich") or ["heute"])[0]
            self._json(paper.kurve_bereich(b if b in ("heute", "woche", "monat", "alles") else "heute"))
        elif self.path.startswith("/chart"):
            from urllib.parse import parse_qs, urlparse
            qs = parse_qs(urlparse(self.path).query)
            sym = (qs.get("symbol") or ["auto"])[0]
            if sym == "auto":
                sym = ysym_from_tv(TV_SYM)
            known = {x for L in scanner.UNIVERSE.values() for _n, x in L}
            if sym not in known:
                return self._json({"ok": False, "message": "Unbekannter Markt."}, 400)
            try:
                antwort = chart_data(sym, (qs.get("tf") or ["1m"])[0], (qs.get("umschalten") or ["1"])[0] != "0", "alma" if (qs.get("ma") or [""])[0] == "alma" else "ema")
                antwort["tv_aktiv"] = tv_aktiv_info()
                antwort["zonen"] = zonen_fuer(sym)
                antwort["niveaus"] = niveaus_fuer(sym)
                antwort["laufend"] = laufend_fuer(sym)
                antwort["niveaus_fremd"] = niveaus_fremd_fuer(sym)
                self._json(antwort)
            except Exception as exc:  # noqa: BLE001
                self._json({"ok": False, "message": f"{type(exc).__name__}: {exc}"}, 500)
        elif self.path.startswith("/dal-auswertung"):
            from urllib.parse import parse_qs, urlparse
            qs = parse_qs(urlparse(self.path).query)
            try:
                res = dal_handel.auswertung((qs.get("bereich") or ["alles"])[0], feeds_for())
                try:   # Stand des Regel-Kontos (immer das zweite Konto, egal welches gerade angezeigt wird)
                    kw = paper_regel.konto_werte(feeds_for(list({p["sym"] for p in paper_regel.K.get("positionen", [])})))
                    res["konto"] = {"balance": kw["balance"], "equity": kw["equity"], "offen": kw["offen"], "start": kw["start"], "waehrung": kw["waehrung"]}
                except Exception:  # noqa: BLE001
                    pass
                self._json(res)
            except Exception as exc:  # noqa: BLE001
                traceback.print_exc()
                self._json({"ok": False, "message": f"{type(exc).__name__}: {exc}"}, 500)
        elif self.path.startswith("/ampel"):
            from urllib.parse import parse_qs, urlparse
            qs = parse_qs(urlparse(self.path).query)
            sym = (qs.get("symbol") or ["auto"])[0]
            if sym == "auto":
                sym = ysym_from_tv(TV_SYM)
            known = {x for L in scanner.UNIVERSE.values() for _n, x in L}
            if sym not in known:
                return self._json({"ok": False, "message": "Unbekannter Markt."}, 400)
            try:
                self._json(ampel(sym))
            except Exception as exc:  # noqa: BLE001
                self._json({"ok": False, "message": f"{type(exc).__name__}: {exc}"}, 500)
        elif self.path.startswith("/zeitebenen"):
            from urllib.parse import parse_qs, urlparse
            qs = parse_qs(urlparse(self.path).query)
            sym = (qs.get("symbol") or ["auto"])[0]
            try:
                hh = int((qs.get("h") or ["10"])[0])
            except ValueError:
                hh = 10
            auto = sym == "auto"
            if auto:
                sym = ysym_from_tv(TV_SYM)
            hit = [(n, g) for g, L in scanner.UNIVERSE.items() for (n, s2) in L if s2 == sym]
            if not hit:
                return self._json({"ok": False, "message": "Unbekannter Markt."}, 400)
            try:
                erlaubt = (qs.get("umschalten") or ["1"])[0] != "0"
                if TVX["running"]:  # Chart schaltet gerade um: letzte Auswertung zeigen, nichts neu lesen
                    alt = mtf._CACHE.get((sym, hh))
                    res = alt[1] if alt else mtf.analysiere(sym, hit[0][0], hit[0][1], [], hh)
                else:
                    res = mtf.cached(sym, hh)
                    if res is None:
                        tv = tv_series_for(sym)
                        extra = tv_extra(sym, tv, erlaubt) if tv else []
                        res = mtf.analysiere(sym, hit[0][0], hit[0][1], tv + extra, hh)
                res = dict(res, auto=auto, tv_symbol=TV_SYM, tvx=TVX["msg"], tvx_laeuft=TVX["running"])
                self._json(res)
            except Exception as exc:  # noqa: BLE001
                self._json({"ok": False, "message": f"{type(exc).__name__}: {exc}"}, 500)
        elif self.path == "/buero-id":   # Prozessnummer: die Seite erkennt daran, dass wirklich ein NEUES Buero laeuft
            self._json({"pid": os.getpid()})
        elif self.path == "/state":
            with LOCK:
                self._json(STATE)
        elif self.path == "/market":
            self._json(MARKET)
        elif self.path == "/signals":
            self._json(SIGNALS)
        elif self.path == "/context":
            self._json(CONTEXT)
        elif self.path == "/history":
            self._json(_load_history())
        elif self.path == "/events":
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            last = -1
            try:
                while True:
                    with LOCK:
                        if VERSION == last:
                            LOCK.wait(timeout=15)
                        cur = VERSION
                        payload = json.dumps(STATE, ensure_ascii=False)
                    if cur != last:
                        self.wfile.write(f"data: {payload}\n\n".encode("utf-8"))
                        last = cur
                    else:
                        self.wfile.write(b": ping\n\n")
                    self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError, OSError):
                return
        else:
            self._send(404, b"nicht gefunden", "text/plain; charset=utf-8")

    def _post(self):
        length = int(self.headers.get("Content-Length", "0") or 0)
        try:
            data = json.loads(self.rfile.read(length) or b"{}")
        except json.JSONDecodeError:
            return self._json({"error": "ungültig"}, 400)
        if self.path == "/zeichnungen-loeschen":   # eine Seite hat Zeichnungen geloescht: Merkliste fuehren, damit die andere Seite sie auch entfernt
            ids = [str(i)[:80] for i in (data.get("ids") or []) if i][:50] if isinstance(data.get("ids"), list) else []
            try:
                gl = json.loads(HANDY_LOESCH.read_text(encoding="utf-8"))
                gl = gl if isinstance(gl, list) else []
            except Exception:  # noqa: BLE001
                gl = []
            for i in ids:
                if i not in gl:
                    gl.append(i)
            HANDY_LOESCH.write_text(json.dumps(gl[-500:], ensure_ascii=False), encoding="utf-8")
            try:
                hz = json.loads(HANDY_ZEICH.read_text(encoding="utf-8"))
                if isinstance(hz, list):
                    HANDY_ZEICH.write_text(json.dumps([x for x in hz if not (isinstance(x, dict) and str(x.get("id")) in ids)], ensure_ascii=False), encoding="utf-8")
            except Exception:  # noqa: BLE001
                pass
            return self._json({"ok": True})
        if self.path == "/zeichnungen-favoriten":   # alle Einstellungen der Handy-Seite (inkl. Favoriten)
            w = data.get("werte")
            if isinstance(w, dict) and isinstance(w.get("hS"), dict) and len(json.dumps(w)) < 100_000:
                HANDY_FAV.write_text(json.dumps(w, ensure_ascii=False), encoding="utf-8")
                return self._json({"ok": True})
            return self._json({"ok": False}, 400)
        if self.path == "/zeichnungen-handy":   # Handy meldet seine eigenen Zeichnungen
            l = data.get("liste")
            if isinstance(l, list) and len(json.dumps(l)) < 400_000:
                HANDY_ZEICH.write_text(json.dumps(l, ensure_ascii=False), encoding="utf-8")
                return self._json({"ok": True})
            return self._json({"ok": False}, 400)
        if self.path == "/ui-sichern":   # nur dein Rechner: Anzeige-Einstellungen merken
            w = data.get("werte")
            if self._lokal() and isinstance(w, dict) and len(json.dumps(w)) < 1_500_000:
                neu = {str(k): str(v) for k, v in w.items()}
                if data.get("einmischen"):   # nur die Zeichnungen in die bestehende Datei einmischen
                    try:
                        alt = json.loads(UI_DATEI.read_text(encoding="utf-8"))
                    except Exception:  # noqa: BLE001
                        alt = {}
                    alt.update({k: v for k, v in neu.items() if k in ("kLin", "kVier")})
                    neu = alt
                UI_DATEI.write_text(json.dumps(neu, ensure_ascii=False), encoding="utf-8")
                return self._json({"ok": True})
            return self._json({"ok": False}, 403)
        if self.path in ("/buero-neustart", "/buero-beenden"):
            if not self._origin_ok():
                return self._json({"ok": False, "message": "nicht erlaubt"}, 403)
            self._json({"ok": True})
            threading.Thread(target=_buero_exit, args=(self.path == "/buero-neustart",), daemon=True).start()
            return
        if self.path.startswith("/konto-"):
            if not self._origin_ok():
                return self._json({"ok": False, "message": "nicht erlaubt"}, 403)
            try:
                sym = data.get("symbol", "")
                known = {x for L in scanner.UNIVERSE.values() for _n, x in L}
                if self.path == "/konto-order":
                    if sym not in known:
                        return self._json({"ok": False, "message": "Unbekannter Markt."})
                    ok, msg = paper.order(sym, data.get("seite"), data.get("einheiten"), data.get("typ", "market"), data.get("preis"),
                                          data.get("sl"), data.get("tp"), feeds_for([sym]), "Manuell",
                                          tf=(data.get("tf") if data.get("tf") in ("1m", "3m", "5m", "15m", "30m", "1h", "4h", "1d") else ""),
                                          stufen=data.get("stufen"), nach=data.get("nach"))
                elif self.path == "/konto-stufen":
                    ok, msg = paper.stufen_aendern(int(data.get("id", 0)), data.get("stufen"), data.get("nach"), feeds_for())
                elif self.path == "/konto-storno":
                    ok, msg = paper.stornieren(int(data.get("id", 0)))
                elif self.path == "/konto-close":
                    ok, msg = paper.schliessen(int(data.get("id", 0)), feeds_for())
                elif self.path == "/konto-partial":
                    ok, msg = paper.teil_schliessen(int(data.get("id", 0)), feeds_for(), data.get("prozent"), data.get("einheiten"))
                elif self.path == "/konto-closeall":
                    ok, msg = paper.alle_schliessen(feeds_for())
                elif self.path == "/konto-trailing":
                    ok, msg = paper.trailing(sym, data.get("ticks"), feeds_for())
                elif self.path == "/konto-breakeven":
                    ok, msg = paper.breakeven(sym, feeds_for(), int(data.get("id") or 0))
                elif self.path == "/konto-cancelall":
                    ok, msg = paper.alle_orders_loeschen()
                elif self.path == "/konto-cancel":
                    ok, msg = paper.abbrechen(int(data.get("id", 0)))
                elif self.path == "/konto-modify":
                    ok, msg = paper.aendern(int(data.get("id", 0)), data.get("sl"), data.get("tp"), feeds_for())
                elif self.path == "/konto-order-sltp":
                    ok, msg = paper.order_sltp(int(data.get("id", 0)), data.get("sl"), data.get("tp"), feeds_for(list({o["sym"] for o in paper.K["orders"]})))
                elif self.path == "/konto-orderpreis":
                    ok, msg = paper.order_preis(int(data.get("id", 0)), data.get("preis"), feeds_for(list({o["sym"] for o in paper.K["orders"]})))
                elif self.path == "/konto-presets-alle":
                    ok, msg = presets_auf_alle(data)
                elif self.path == "/konto-settings":
                    ok, msg = paper.einstellungen(data)
                elif self.path == "/konto-reset":
                    ok, msg = paper.zuruecksetzen(data.get("kapital"), data.get("waehrung", "USD"))
                else:
                    return self._json({"error": "unbekannt"}, 404)
            except (ValueError, TypeError) as exc:
                ok, msg = False, f"Eingabe nicht verständlich: {exc}"
            return self._json({"ok": ok, "message": msg})
        if self.path == "/tv-res":
            if not self._origin_ok():
                return self._json({"ok": False, "message": "nicht erlaubt"}, 403)
            sym = str(data.get("symbol") or "")
            if sym in ("", "auto"):
                sym = ysym_strikt(TV_AKTIV.get("sym", "")) or ""
            ok, msg = tv_res_setzen(str(data.get("res") or ""), sym)
            return self._json({"ok": ok, "message": msg})
        if self.path == "/tv-symbol":
            if not self._origin_ok():
                return self._json({"ok": False, "message": "nicht erlaubt"}, 403)
            inst = next((i for i in INSTRUMENTS if i["yahoo"] == data.get("symbol") and i.get("tv")), None)
            if not inst:
                return self._json({"ok": False, "message": "Für diesen Markt kenne ich kein TradingView-Symbol."})
            if TVX["running"]:
                return self._json({"ok": False, "message": "TradingView schaltet gerade um, bitte gleich nochmal."})
            switch_tradingview(inst)
            _CH_CACHE.clear()
            _TVS_CACHE.clear()
            TV_LAST.clear()
            return self._json({"ok": True, "message": f"TradingView zeigt jetzt {inst['label']}."})
        if self.path == "/auto-set":
            if not self._origin_ok():
                return self._json({"ok": False, "message": "nicht erlaubt"}, 403)
            ok, msg = auto_setzen(data)
            return self._json({"ok": ok, "message": msg, "team": auto_status()})
        if self.path == "/team-start":
            if not self._origin_ok():
                return self._json({"ok": False, "message": "nicht erlaubt"}, 403)
            ok, msg = team_start(data.get("mode", "demo"), data.get("haupt", "1m"))
            return self._json({"ok": ok, "message": msg})
        if self.path in ("/scan-start", "/scan-stop"):
            if not self._origin_ok():
                return self._json({"ok": False, "message": "nicht erlaubt"}, 403)
            if self.path == "/scan-stop":
                return self._json({"ok": True, "message": scanner.stop()})
            ok, msg = scanner.start(sys.modules[__name__], data.get("mode", "demo"), data.get("top", 3), data.get("groups"))
            return self._json({"ok": ok, "message": msg})
        if self.path == "/start":
            mode = data.get("mode", "demo")
            ticker = (data.get("ticker") or "XAUUSD").strip()
            day = (data.get("date") or str(date.today())).strip()
            analysts = [a for a in (data.get("analysts") or ANALYST_ORDER) if a in ANALYST_NAMES] or ["market", "news"]
            ok, msg = start_run(mode, ticker, day, analysts, bool(data.get("playbook")), bool(data.get("tv", True)))
            return self._json({"ok": ok, "message": msg})
        if self.path == "/ask":
            ans = ask_agent(data.get("agent", ""), (data.get("question") or "").strip())
            name = data.get("agent", "")
            set_agent(name, log=f"Frage: {data.get('question', '')[:120]}")
            return self._json({"answer": ans})
        self._json({"error": "unbekannt"}, 404)


def _ueberwachung_warnung():
    """Gibt eine Warnung zurueck, wenn Stop-Loss/Take-Profit offener Trades gerade NICHT geprueft werden koennen
    (der Kurs stammt nicht aus der Quelle, mit der die Position eroeffnet wurde, z. B. TradingView zeigt einen anderen Markt)."""
    with paper.LOCK:
        items = list(paper.K.get("positionen", [])) + list(paper.K.get("orders", []))
    if not items:
        return None
    syms = sorted({x["sym"] for x in items})
    feeds = feeds_for(syms)
    bad = [x for x in items if not paper._quelle_passt(x, feeds.get(x["sym"]))]
    if not bad:
        return None
    markt = ", ".join(sorted({paper.meta(x["sym"])["name"] for x in bad}))
    grund = TV_ERR.get("text") if time.time() - TV_ERR.get("t", 0) < 120 else ""
    return {"anzahl": len(bad), "markt": markt, "tv": TV_SYM or "", "grund": grund or ""}


def _wach_loop():
    """Haelt unter Windows den Computer wach, solange das Team an ist oder Trades/Orders offen sind (der Bildschirm darf ausgehen)."""
    if os.name != "nt":
        return
    import ctypes
    while True:
        try:
            want = bool(AUTO.get("an")) or bool(paper.K.get("positionen")) or bool(paper.K.get("orders"))
            ctypes.windll.kernel32.SetThreadExecutionState(0x80000000 | (0x00000001 if want else 0))  # ES_CONTINUOUS (+ ES_SYSTEM_REQUIRED)
        except Exception:  # noqa: BLE001
            pass
        time.sleep(30)


def _herzschlag_loop():
    """Schreibt alle 20 Sekunden einen Zeitstempel (server.herzschlag). Endet das Buero ohne Meldung, zeigt die Datei, wann genau."""
    f = HERE / "server.herzschlag"
    print(time.strftime("%Y-%m-%d %H:%M:%S"), "Büro gestartet, PID", os.getpid(), flush=True)
    while True:
        try:
            f.write_text(time.strftime("%Y-%m-%d %H:%M:%S") + f" PID {os.getpid()}", encoding="utf-8")
        except Exception:  # noqa: BLE001
            pass
        time.sleep(20)


def _sicherung_loop():
    """Sichert Konto und Team-Einstellungen: je Tag einmal am Start und einmal nach 23 Uhr (Ordner agentenbuero/sicherung, 14 Tage)."""
    import shutil
    ordner = HERE / "sicherung"
    while True:
        try:
            ordner.mkdir(exist_ok=True)
            tag = time.strftime("%Y-%m-%d")
            arten = ["start"] + (["ende"] if time.localtime().tm_hour >= 23 else [])
            for art in arten:
                ziel = ordner / f"demokonto-{tag}-{art}.json"
                if ziel.exists():
                    continue
                with paper.LOCK:
                    paper._speichern()
                    shutil.copy2(paper.PFAD, ziel)
                if AUTO_FILE.exists():
                    shutil.copy2(AUTO_FILE, ordner / f"autoteam-{tag}-{art}.json")
            # zusaetzlich stuendlich: nur wenn sich das Konto geaendert hat und die Datei lesbar ist; die letzten 48 Stunden bleiben
            ziel_h = ordner / f"demokonto-{tag}-{time.strftime('%H')}h.json"
            if not ziel_h.exists():
                with paper.LOCK:
                    paper._speichern()
                    neu = paper.PFAD.read_bytes()
                json.loads(neu.decode("utf-8"))   # nur eine gueltige Datei wird gesichert
                letzte = sorted(ordner.glob("demokonto-*h.json"))
                if not letzte or letzte[-1].read_bytes() != neu:
                    ziel_h.write_bytes(neu)
            for f in sorted(ordner.glob("demokonto-*h.json"))[:-48]:
                f.unlink()
            for muster in ("demokonto-*-start.json", "demokonto-*-ende.json", "autoteam-*-start.json", "autoteam-*-ende.json"):
                for f in sorted(ordner.glob(muster))[:-14]:
                    f.unlink()
        except Exception:  # noqa: BLE001
            traceback.print_exc()
        time.sleep(900)


CREATE_NO_WINDOW = 0x08000000


def _buero_start_hidden(extra_env=None):
    """Startet das Buero unsichtbar im Hintergrund (ohne schwarzes Fenster). Ausgaben gehen in server.log."""
    exe = Path(sys.executable)
    pw = exe.with_name("pythonw.exe")
    if os.name == "nt" and pw.exists():
        exe = pw
    env = dict(os.environ, PYTHONUTF8="1", PYTHONIOENCODING="utf-8")
    env.pop("BUERO_TEAM_AN", None)  # nicht vom letzten Start erben
    env.update(extra_env or {})
    flags = 0
    if os.name == "nt":
        flags = getattr(subprocess, "DETACHED_PROCESS", 0) | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0) | CREATE_NO_WINDOW
    log = open(HERE / "server.log", "ab")
    return subprocess.Popen([str(exe), str(HERE / "server.py")], cwd=str(ROOT), env=env, stdin=subprocess.DEVNULL,
                            stdout=log, stderr=log, creationflags=flags, close_fds=True)


def _buero_exit(neustart: bool):
    """Beendet das Buero (oder startet es neu). Konto und Team-Einstellungen werden vorher gespeichert."""
    time.sleep(0.8)  # die Antwort an den Browser geht zuerst raus
    notbremse = threading.Timer(25, lambda: os._exit(0))   # haengt etwas beim Speichern, wird trotzdem beendet bzw. neu gestartet
    notbremse.daemon = True
    notbremse.start()
    try:
        for _k, _name in ((paper_haupt, "Demokonto"), (paper_regel, "Regel-Konto"), (paper_gast, "Gast-Konto")):   # BEIDE Konten vor dem Neustart speichern (frueher nur das Hauptkonto)
            if _k.LOCK.acquire(timeout=5):   # frueher: wartete ewig, wenn gerade ein anderer Vorgang das Konto sperrte -> Neustart "haengt"
                try:
                    _k._speichern()
                finally:
                    _k.LOCK.release()
            else:
                print(f"Neustart: {_name} gerade gesperrt, Speichern uebersprungen (das Konto speichert sich laufend selbst)", flush=True)
        _auto_speichern()
    except Exception:  # noqa: BLE001
        traceback.print_exc()
    if neustart:
        try:  # war das Team an, schaltet sich das neue Buero nach dem Start wieder ein
            _buero_start_hidden({"BUERO_TEAM_AN": "1"} if AUTO["an"] else {})
        except Exception:  # noqa: BLE001
            traceback.print_exc()
            notbremse.cancel()
            return  # Neustart nicht moeglich: lieber weiterlaufen als ausgehen
    os._exit(0)


def main():
    global STATE
    server = None
    for _ in range(80):  # nach einem Neustart ist der Port noch kurz vom alten Buero belegt
        try:
            server = BueroServer(("0.0.0.0" if GAST_DATEI.exists() else "127.0.0.1", PORT), Handler)   # im WLAN nur erreichbar, wenn ein Gast-Passwort eingerichtet ist
            break
        except OSError:
            time.sleep(0.5)
    if server is None:
        raise SystemExit(f"Port {PORT} ist belegt.")
    STATE = _fresh_state()
    try:
        old = json.loads(LAST_FILE.read_text(encoding="utf-8"))
        if old.get("finished") and old.get("agents"):
            old["running"] = False
            STATE = old
            CUR["inst"] = resolve_instrument(old.get("ticker", ""))
    except Exception:  # noqa: BLE001
        pass
    paper_haupt.start(HERE / "demokonto.json")
    neu_regel = not (HERE / "regelkonto.json").exists()
    neu_gast = not (HERE / "gastkonto.json").exists()
    paper_gast.start(HERE / "gastkonto.json")
    if neu_gast:   # gleiche Einstellungen wie dein Konto (Standard-SL/TP je Markt, Einheiten ...), aber eigenes Startguthaben und keine Trades
        paper_gast.K["settings"].update({k: v for k, v in paper_haupt.K["settings"].items() if k != "auto_agent"})
        paper_gast.zuruecksetzen(10000, "USD")
    paper_gast.einstellungen({"auto_agent": False})
    paper_regel.start(HERE / "regelkonto.json")
    if neu_regel:   # gleiche Handelskosten und Margin wie das Hauptkonto, aber eigenes Startguthaben
        paper_regel.K["settings"].update({k: v for k, v in paper_haupt.K["settings"].items() if k != "auto_agent"})
        paper_regel.zuruecksetzen(10000, "USD")
    paper_regel.einstellungen({"auto_agent": True})   # die Regel handelt dort direkt
    dal_handel.paper = paper_regel
    vwap3.paper = paper_regel
    paper_regel.HAUPT = paper_haupt   # Gold Spot: Regeln nehmen Standard-SL/TP und Einheiten aus dem Demo-Konto
    _auto_laden()
    paper_haupt.einstellungen({"auto_agent": False})
    # Team ist nach jedem Start AN (damit die Wolken-Regel im 12er-Team-KI-Konto laeuft) - ausser du hast es am Schalter ausgeschaltet
    if not AUTO.get("aus_von_hand") and AUTO.get("mode") != "real" or os.environ.get("BUERO_TEAM_AN") == "1":   # im Echt-Modus (kostet Geld) nie von selbst einschalten
        auto_setzen({"an": True})
        AUTO["naechster"] = time.time() + 20
    threading.Thread(target=auto_loop, daemon=True).start()
    threading.Thread(target=paper_loop, daemon=True).start()
    threading.Thread(target=paper_loop, args=(paper_regel,), daemon=True).start()
    threading.Thread(target=paper_loop, args=(paper_gast,), daemon=True).start()
    threading.Thread(target=market_loop, daemon=True).start()
    threading.Thread(target=context_loop, daemon=True).start()
    threading.Thread(target=signals_loop, daemon=True).start()
    threading.Thread(target=tv_aktiv_loop, daemon=True).start()
    threading.Thread(target=zonen_loop, daemon=True).start()
    try:  # Optionen-Sammler (Gold/GLD): speichert Mo-Fr automatisch die Optionskette in ..\optionen\daten
        sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "optionen"))
        import optionen_sammler
        threading.Thread(target=optionen_sammler.schleife, daemon=True).start()
    except Exception:  # noqa: BLE001
        pass
    threading.Thread(target=_wach_loop, daemon=True).start()
    threading.Thread(target=_sicherung_loop, daemon=True).start()
    threading.Thread(target=_herzschlag_loop, daemon=True).start()
    threading.Thread(target=_tv_wiederherstellen, daemon=True).start()
    threading.Thread(target=tv_start_loop, daemon=True).start()
    print(f"Agenten-Büro läuft: http://127.0.0.1:{PORT}  (beenden mit Strg+C)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
