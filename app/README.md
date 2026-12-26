# Agenten-Übersicht (Agent Overview)

A local Windows app with charts, a **play-money** demo account, statistics, a calendar and a phone view in 12 languages.
It runs only on your own computer. Every installation has its own account and its own phone view.

**Not financial advice. No warranty. Use at your own risk.**

## What it looks like

The pictures show a demo account with example trades (play money) and delayed prices. The interface in the pictures is in German; you can change the language in the app. The figures are made-up sample data, not real trading results.

### On the computer

![Overview with chart and order panel](images/uebersicht.png)

![Timeframes](images/zeitebenen.png)

![Agent office](images/agentenbuero.png)

### On the phone

<img src="images/handy-chart.png" width="260" alt="Chart"> <img src="images/handy-kurse.png" width="260" alt="Prices"> <img src="images/handy-handel.png" width="260" alt="Trading">

<img src="images/handy-verlauf.png" width="260" alt="History"> <img src="images/handy-info.png" width="260" alt="Performance"> <img src="images/handy-einst.png" width="260" alt="Settings">

#### Statistics: calendar, trade duration, profit and loss

<img src="images/handy-info-kalender.png" width="260" alt="Calendar"> <img src="images/handy-info-dauer.png" width="260" alt="Trade duration"> <img src="images/handy-info-gv.png" width="260" alt="Profit and loss">

## Setup

1. Install [Python 3.12](https://www.python.org/downloads/).
2. In the app folder, run `pip install -r requirements.txt` once.
3. Double-click `start.bat` and open http://127.0.0.1:8765/uebersicht in your browser.
   (The 3D office with the agents is at http://127.0.0.1:8765.)

Without any other programs, prices come from Yahoo (may be delayed).

## Optional

- **Prices from TradingView:** needs TradingView Desktop and the separate tool `tradingview-mcp` in your user folder.
- **Real AI analysis:** needs the separate framework [TradingAgents](https://github.com/TauricResearch/TradingAgents)
  and your own API key (set its folder in `TRADINGAGENTS_DIR`). The provider charges for this.
- **Phone view:** run `python passwort_setzen.py`, restart, then open `http://<IP-of-your-computer>:8765/handy` on your phone (same Wi-Fi).
  The connection is not encrypted (http): use it only in your own Wi-Fi or through a VPN such as Tailscale,
  and **never** set up port forwarding to the internet. Do not put `server.py` behind a proxy.

## License

[PolyForm Noncommercial 1.0.0](LICENSE.md): you may use, change and share it for **noncommercial** purposes. Commercial use is not allowed.
The license covers the contents of this folder (`app/`). The Geist font has its own license (`static/geist-lizenz.txt`).
