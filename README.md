# Golden Strategies for TradingView (Gold)

**What it is about:** making trading easier. Two ready-made TradingView scripts show you the trend, important price areas and signals on the chart.

**Who it is for:** beginners who find trading difficult.

**What you need:** a **TradingView account** (browser or app) and these scripts. Nothing else to install.

They are built for **gold** (XAUUSD or Micro Gold MGC) on small timeframes, but you can test them on **any market**. Stop, targets and filters are set for gold, so adjust them for other markets.

> Note: the settings, chart labels and alert messages inside the scripts are in **German**.

![Gold spot, 1 minute, uptrend](images/chart-1.png)

*Example from the author's own chart app, not TradingView. More pictures [below](#screenshots).*

## Desktop and phone app (optional)

**[Download as ZIP](https://github.com/Trading-System-Professional/trading-strategies/archive/refs/heads/main.zip)** (the whole project; the app is in the folder [`app`](app/))

The author's own chart app for Windows: charts, a **play-money** demo account, statistics and a phone view. You do **not** need it for the two TradingView scripts.

- **12 languages:** German, English, Russian, Spanish, Chinese, Arabic, French, Turkish, Italian, Portuguese, Romanian, Polish.
- The phone view is **not** an App Store app. The program runs on your computer (Python 3.12), and after setting a password you open it in your phone's browser on the same Wi-Fi.
- [Setup steps and pictures](app/README.md) (pictures show the German interface).
- License of the app: [noncommercial use only](app/LICENSE.md).

<img src="app/images/handy-chart.png" width="130" alt="Phone: chart"> <img src="app/images/handy-verlauf.png" width="130" alt="Phone: history"> <img src="app/images/handy-info.png" width="130" alt="Phone: performance"> <img src="app/images/handy-info-kalender.png" width="130" alt="Phone: calendar"> <img src="app/images/handy-info-dauer.png" width="130" alt="Phone: trade duration"> <img src="app/images/handy-info-gv.png" width="130" alt="Phone: profit and loss">

*Phone view: chart, history and statistics (click a picture to enlarge). Made-up sample data on a play-money account, not real trading results.*

<img src="app/images/handy-chart.png" width="32%" alt="Phone view: chart"> <img src="app/images/handy-kurse.png" width="32%" alt="Phone view: prices"> <img src="app/images/handy-handel.png" width="32%" alt="Phone view: trading">

*Phone view with a demo account (play money), shown here in German.*

## Which file should I use?

| | Golden EMA V13.9 | Golden ALMA V1.1 |
|---|---|---|
| File | `golden-ema-v13.9-live.pine` | `golden-alma-v1.1-live.pine` |
| Lines | EMA 9, 15, 21, 50, 100, 200 | ALMA 9, 15, 21, 50, 100, 200 |
| Signals and backtest trades after loading | **off** (turn them on) | **on** |
| Price zones | 30 min, 1 h, 4 h | 30 min, 4 h |
| Recommended charts | 1 min for trades, 15 min for overview | 1 and 15 min, 3 min also recommended |

ALMA reacts **faster** than EMA and its clouds turn sooner. Depending on the market this is better, but it can also give more false signals. The author tested both in the **Asia, London and New York** sessions.

## How to start

1. Open the `.pine` file and copy everything ("Copy raw file" button).
2. In TradingView, open the **Pine Editor**, paste, save and click **"Add to chart"**.
3. Open a gold chart (ideally **1 minute**).
4. Change settings with the gear icon of the strategy.
5. **EMA only:** turn on the signals you want (for example "Voll" or "Zonen-Bestätigung") and the trading options under "Premium".

**Session:** "Premium" trades use **Asia** by default. Change it at "Session für Zonen-Bestätigung und Voll" (London, New York or "Alle drei Sessions" = all three).

## How the author trades

He does **not** use the buy/sell signals (no "Voll", no "Zone-Reversal"). He mainly watches:

- **Daily VWAP**, very often.
- **Support and resistance zones**, very often. In his personal experience they work well (not a measured hit rate).
- **High and low of the previous day, week and month**.

## What you get

**On the chart** (each can be switched on and off separately)
- Info panel: trend from 1 minute to 1 week, with "Long suchen" (look for longs) or "Short suchen" (look for shorts). Each row can be hidden.
- Each of the six lines.
- VWAP: green when price is above it, red when below.
- Higher-timeframe zones ("HTF-Zonen auf diesem Chart anzeigen") and 4-hour zones ("4-Stunden Support/Resistance anzeigen").
- Previous day ("Tageslevel anzeigen"), week ("Wochenlevel anzeigen") and month ("Monatslevel anzeigen") high and low.

**Signals** (can be switched on and off)
- **Scalp:** line 9 crosses line 21.
- **Voll (full):** scalp signal while the 21/100 triangle, VWAP and 100/200 point the same way.
- **Zonen-Bestätigung** (zone confirmation): price touched a large zone, then all conditions for the opposite direction are met.
- **Zone-Reversal:** price touched a large zone.
- **A+++** and **Trend bestätigt** (trend confirmed): extra signals.

**Backtest (Strategy Tester)**
- $25,000 starting capital, commission and slippage included.
- Stop $3.00. Exit in 4 parts (targets $4, $8, $12) or all at the opposite signal.
- Daily profit target $300. Pause after several losses, no trades in sideways markets.

**Alerts**
- To your phone, as JSON for a bot, or for Telegram. Create a TradingView alert with **"Any alert() function call"**.
- For a bot or Telegram you need a TradingView plan with webhooks; Telegram also needs your own Telegram bot. Put its token only in the webhook URL, never in the script.

**Lucid mode (optional, LucidFlex 25K)**
- The author does not use it. It is **off** in EMA and **on** in ALMA; set "Lucid-Modus" to "Aus" to switch it off.
- MGC, max. 5 contracts (adjustable). Shows balance, loss limit, daily result and progress.
- Daily loss stop $300; Phase 1 also caps daily profit at $400.
- Set slippage to 1 or 2 ticks ("Properties" tab). Check the current rules with Lucid.

## Good to know

- Signals appear only on charts up to 15 minutes. The script says the backtest is only verified for 1 minute.
- Higher-timeframe zones can change while their candle is still open.
- Session times are Berlin time.
- Real-time data for MGC may cost extra on TradingView.

I am always working to optimize and improve these strategies.

## Screenshots

These screenshots are from the author's **own chart app**, not from TradingView. The scripts may look different in TradingView. The dollar amounts in the green and red boxes come from a measuring tool; they are **not** real profits.

![Gold spot, 1 minute, signals](images/chart-2.png)

![Micro Gold MGC, 1 minute](images/chart-3.png)

![Micro Gold MGC, 15 minutes and 1 minute, upward move](images/chart-4.png)

![Micro Gold MGC, 15 minutes and 1 minute, downward move](images/chart-5.png)

![Micro Gold MGC, 15 minutes and 1 minute, rejection at resistance](images/chart-6.png)

![Gold spot, 15 minutes and 1 minute, move from support to resistance](images/chart-7.png)

![Gold spot, 15 minutes and 1 minute, move down to support](images/chart-8.png)

## Risk

Not financial advice. Good backtest results do not guarantee profits. Test on a demo account first. Use at your own risk.
