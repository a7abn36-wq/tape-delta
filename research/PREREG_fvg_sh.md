# Pre-registration: FVG fill speed and stop-hunt reversal (written before any result was looked at)
Date: 2026-11-28. Data: Binance Spot klines (data-api.binance.vision), BTCUSDT and PAXGUSDT (gold proxy), timeframes 1h (last 20000 candles) and 4h (last 12000 candles), closed candles only.
All parameters below are fixed now. Nothing is tuned afterwards.

## Common
- Forward window N = 10 candles after the event candle close. Entry at that close.
- Cost: 8 bps round trip (0.04% per side) subtracted from every trade. Net result = directional return - 0.0008.
- Split: chronological. Train = first 60% of candles, Test = last 40%. Verdict uses TEST only.
- Control: same number of events placed at random candles of the test range with the same direction labels (2000 draws, seed 20261128). p = share of random draws with mean gross directional return >= the real one.
- Family: 2 symbols x 2 timeframes x 3 tests = 12 tests. Alpha = 0.05 / 12 = 0.0042 for every test (Bonferroni). Also require n >= 30 in the test set. Anything else is reported "no evidence".

## 1. FVG fill speed
- Bullish FVG at candle i: low[i] > high[i-2], gap >= 0.25 x ATR14[i]. Bearish: high[i] < low[i-2], same size rule.
- "Start" of the FVG = near edge (bull: low[i], bear: high[i]). Fill = first candle j > i with low[j] <= low[i] (bull) or high[j] >= high[i] (bear). Unfilled after 60 candles = expired, not an event.
- Event = the fill candle j (so fill speed s = j - i is known at that moment). Direction label d = +1 for a bullish gap, -1 for bearish (the original impulse direction).
- Speed split: median of s over TRAIN fills of that symbol/timeframe. Slow = s > median, fast = s <= median.
- Directional return g = d x (close[j+N] - close[j]) / close[j].
- Test 1 (slow => continuation): continuation trade net = g - cost, slow bucket, test set.
- Test 2 (fast => reversion): reversion trade net = -g - cost, fast bucket, test set.
- Pass for a test only if mean net > 0, p < alpha, n >= 30.

## 2. Stop hunt
- Swing high: pivot with 5 candles on each side (confirmed 5 candles later). Swing low mirrored.
- Level = latest confirmed swing high not yet breached (no high above it since the pivot), pivot within last 100 candles.
- Breach = candle k with high > level. Low volume: volume[k] < 1.0 x mean volume of the 20 candles before k. A second consecutive breach candle k+1 is allowed (also low volume vs same mean). Reversal candle r (next candle after the breach candle(s)): close < level and volume[r] > 1.2 x mean volume of the 20 candles before k. Mirrored for swing lows (breach low < level, reversal close > level).
- A level breached without matching this pattern is consumed (no second chance).
- Event = reversal candle r, direction label d = -1 for a high sweep (short), +1 for a low sweep (long).
- Test 3: net = d x (close[r+N] - close[r]) / close[r] - cost, test set. Pass: mean net > 0, p < alpha, n >= 30.
- Also reported (descriptive, not a test): events per 1000 candles; share of all first breaches of a swing level that fit the pattern; hit rate (net > 0); stop-based view is not used.
