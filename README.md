# Golden Strategies for TradingView (Gold)

**What it is about:** making trading easier. Two ready-made TradingView scripts show you the trend, important price areas and signals on the chart.

**Who it is for:** beginners who find trading difficult.

**What you need:** these scripts and a TradingView account.

They are built for **gold** (XAUUSD or Micro Gold MGC) on small timeframes, but you can test them on **any market**. Stop, targets and filters are set for gold, so adjust them for other markets.

> Note: the settings, chart labels and alert messages inside the scripts are in **German**.

![Gold spot, 1 minute, uptrend](images/chart-1.png)

*Example from the author's own chart app, not TradingView. More pictures [below](#screenshots).*

## Desktop and phone app (optional)

**[Download as ZIP](https://github.com/Trading-System-Professional/trading-strategies/archive/refs/heads/main.zip)** (the whole project; the app is in the folder [`app`](app/))

The author's own chart app for Windows: charts, a **play-money** demo account, statistics and a phone view in 12 languages. You do **not** need it for the two TradingView scripts.

- The phone view is **not** an App Store app. The program runs on your computer (Python 3.12), and after setting a password you open it in your phone's browser on the same Wi-Fi.
- [Setup steps and pictures](app/README.md) (in German).
- License of the app: [noncommercial use only](app/LICENSE.md).

## What you need

- A **TradingView account** (browser or app). Nothing else to install.
- A gold chart, ideally **1 minute**.
- Optional, for webhooks to a bot or to Telegram: a TradingView plan that includes webhooks. Telegram also needs your own Telegram bot.
- Optional: real-time data for MGC (may cost extra on TradingView).

## How to get started

1. Open one of the two `.pine` files above and copy its whole content ("Copy raw file" button).
2. In TradingView, open the **Pine Editor**.
3. Paste everything and save.
4. Click **"Add to chart"**.
5. Change the settings with the gear icon of the strategy.

## Which file should I use?

| | Golden EMA V13.9 | Golden ALMA V1.1 |
|---|---|---|
| File | `golden-ema-v13.9-live.pine` | `golden-alma-v1.1-live.pine` |
| Lines | EMA 9, 15, 21, 50, 100, 200 | ALMA 9, 15, 21, 50, 100, 200 |
| Signals after loading | **off** (turn them on yourself) | **on** |
| Backtest trades after loading | **none** (turn on under "Premium") | yes (default session: Asia) |
| Tested by the author in | Asia, London, New York | Asia, London, New York |
| Price zones | 30 min, 1 h, 4 h | 30 min, 4 h |

**Important for the EMA version:** after loading you see lines, zones and the info panel, but no signals and no trades. In the settings, switch on the signals you want (for example "Voll" or "Zonen-Bestätigung") and the trading options under "Premium".

**ALMA is faster than EMA:** the ALMA version reacts more quickly to price moves and its clouds turn sooner. Depending on the market, this is sometimes better than EMA. Faster also means it can give more false signals.

## Quick guide

According to the author, the strategies were tested in the **Asia, London and New York** sessions.

**Charts the author uses**

| Strategy | Charts |
|---|---|
| Golden ALMA | 1 min and 15 min; 3 min also recommended |
| Golden EMA | 1 min for trades (15 min for the overview) |

**Golden ALMA**
1. Open a gold chart on 1, 3 or 15 minutes and add the strategy.
2. Signals are already on.

**Golden EMA**
1. Open a gold chart on 1 minute and add the strategy.
2. In the settings, turn on the signals you want (for example "Voll" and "Zonen-Bestätigung").
3. To see backtest trades, turn on the trading options under "Premium".

**Choosing the session**
The "Premium" trades use the **Asia** session by default. To change this, set "Session für Zonen-Bestätigung und Voll" to London, New York or "Alle drei Sessions" (all three).

## How the author trades with it

The author does **not** use the buy/sell signals (no "Voll", no "Zone-Reversal"). He mainly watches **price levels**:

- **Daily VWAP**, very often.
- **Support and resistance zones**, very often. In his personal experience they work well (not a measured hit rate).
- **Previous day, week and month high and low** (drawn by both scripts).

## Clean chart: switch things on and off

You can switch these on and off **separately** in the strategy settings:

- Previous day high/low ("Tageslevel anzeigen"), previous week ("Wochenlevel anzeigen") and previous month ("Monatslevel anzeigen").
- Higher-timeframe zones ("HTF-Zonen auf diesem Chart anzeigen") and 4-hour zones ("4-Stunden Support/Resistance anzeigen").
- Each moving average line (9, 15, 21, 50, 100, 200).
- Each row of the info panel.
- The buy/sell signals.

## What you can do with it

**Overview at a glance**
- Info panel with the trend from 1 minute to 1 week and a summary ("Long suchen" = look for longs, "Short suchen" = look for shorts).
- VWAP: green when price is above it, red when price is below it.
- Support and resistance zones from higher timeframes.
- High and low of the previous day, week and month.

**Signals**
- **Scalp:** the 9 line crosses the 21 line.
- **Voll (full):** a scalp signal while the 21/100 triangle, VWAP and 100/200 all point the same way.
- **Zonen-Bestätigung (zone confirmation):** price touched a large zone, then all conditions for the opposite direction are met.
- **Zone-Reversal:** signal after price touches a large zone.
- **A+++** and **Trend bestätigt** (trend confirmed): extra signals you can switch on.

**Backtest (Strategy Tester)**
- Starting capital $25,000, commission and slippage included.
- Stop loss: $3.00 price distance.
- Exit in 4 parts (targets at $4, $8 and $12) or the full position until the opposite signal.
- Daily profit target $300.
- Protection on bad days: pause after consecutive losses, block in sideways markets.

**Lucid mode (LucidFlex 25K)**
- **Optional.** The author does not use it for his own trading. It is on by default in the ALMA version; to switch it off, set "Lucid-Modus" to "Aus".
- Calculates in MGC, maximum 5 contracts (adjustable).
- Shows balance, loss limit, daily result and progress.
- Daily loss stop $300; in Phase 1 a daily profit cap of $400.
- For MGC, set slippage to 1 or 2 ticks in the "Properties" tab.

**Alerts**
- Notification on your phone, JSON for a bot, or Telegram format.
- Create a TradingView alert on the strategy with **"Any alert() function call"**.
- Put your Telegram bot token only in the webhook URL, never in the script.

## Good to know

- Signals appear only on charts up to 15 minutes. According to the script, the backtest is only verified for 1 minute.
- Higher-timeframe zones can change while their candle is still open.
- Session times are Berlin time.
- Check the Lucid rules with Lucid yourself, they can change.

## Updates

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
