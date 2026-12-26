# Agenten-Übersicht

> **English:** Local Windows app with charts, a play-money demo account, statistics and a phone view (12 languages).
> Start it with `start.bat`. Instructions below are in German. Not financial advice, no warranty.
> License: [PolyForm Noncommercial 1.0.0](LICENSE.md), for noncommercial use only.

Lokales Programm für Windows: Charts, **Demo-Konto mit Spielgeld**, Auswertungen und Kalender, Handy-Ansicht, 12 Sprachen.
Es läuft nur auf deinem eigenen Computer. Jede Installation hat ihr eigenes Konto und ihre eigene Handy-Ansicht.

**Keine Anlageberatung. Keine Gewähr. Nutzung auf eigenes Risiko.**

## So sieht es aus

Die Bilder zeigen ein Demo-Konto mit Beispiel-Trades (Spielgeld) und verzögerten Kursen. Die Zahlen sind erfundene Beispieldaten, keine echten Handelsergebnisse.

### Am Computer

![Übersicht mit Chart und Orderfeld](images/uebersicht.png)

![Zeitebenen](images/zeitebenen.png)

![Agenten-Büro](images/agentenbuero.png)

### Am Handy

<img src="images/handy-chart.png" width="260" alt="Chart"> <img src="images/handy-kurse.png" width="260" alt="Kurse"> <img src="images/handy-handel.png" width="260" alt="Handel">

<img src="images/handy-verlauf.png" width="260" alt="Verlauf"> <img src="images/handy-info.png" width="260" alt="Leistung"> <img src="images/handy-einst.png" width="260" alt="Einstellungen">

#### Informationen: Kalender, Daueranalyse, Gewinn/Verlust

<img src="images/handy-info-kalender.png" width="260" alt="Kalender"> <img src="images/handy-info-dauer.png" width="260" alt="Daueranalyse"> <img src="images/handy-info-gv.png" width="260" alt="Gewinn/Verlust">

## Starten

1. [Python 3.12](https://www.python.org/downloads/) installieren.
2. Im Ordner einmal `pip install -r requirements.txt` ausführen.
3. `start.bat` doppelklicken und im Browser http://127.0.0.1:8765/uebersicht öffnen.
   (Das 3D-Büro mit den Agenten liegt unter http://127.0.0.1:8765.)

Ohne weitere Programme kommen die Kurse von Yahoo (eventuell verzögert).

## Optional

- **Kurse aus TradingView:** benötigt TradingView Desktop und das separate Werkzeug `tradingview-mcp` im Benutzerordner.
- **Echte KI-Analyse:** benötigt das separate Framework [TradingAgents](https://github.com/TauricResearch/TradingAgents)
  und einen eigenen API-Schlüssel (Ordner in `TRADINGAGENTS_DIR` angeben). Das kostet Geld beim Anbieter.
- **Handy-Ansicht:** `python passwort_setzen.py`, dann neu starten und am Handy (gleiches WLAN) `http://<IP-des-Computers>:8765/handy` öffnen.
  Die Verbindung ist unverschlüsselt (http): nur im eigenen WLAN oder über ein VPN wie Tailscale benutzen,
  **niemals** eine Portfreigabe ins Internet einrichten. Die Datei `server.py` nicht hinter einen Proxy stellen.

## Lizenz

[PolyForm Noncommercial 1.0.0](LICENSE.md): Benutzen, Ändern und Weitergeben für **nicht-kommerzielle** Zwecke. Gewerbliche Nutzung ist nicht erlaubt.
Die Lizenz gilt für den Inhalt dieses Ordners (`app/`). Die Schrift Geist hat ihre eigene Lizenz (`static/geist-lizenz.txt`).
