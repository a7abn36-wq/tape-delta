# Pre-registration: VPAD, MTF liquidity score, holder-cost AVWAP (written before any result was looked at)
Date: 2026-11-28. Data: Binance Spot klines (data-api.binance.vision), BTCUSDT and PAXGUSDT (gold proxy), 1h (last 20000) and 4h (last 12000), closed candles only.
Same common rules as research/PREREG_fvg_sh.md: N=10 candles forward from the event candle close, cost 8 bps round trip, train = first 60%, test = last 40% (verdict on test only), random-time control (2000 draws, seed 20261128), n >= 30 in test.
Family: 3 indicators x 2 symbols x 2 timeframes = 12 tests, alpha = 0.05/12 = 0.0042. Nothing is tuned afterwards. Events closer than 10 candles to the previous event of the same indicator and direction are dropped.
PAXG volume caveat: Binance PAXG volume is thin and is only one venue, so volume based signals on PAXG are PARTIAL.

## 2. VPAD (volume-price acceleration divergence)
- ROC5[t] = close[t]/close[t-5]-1. Price acceleration ap[t] = ROC5[t] - ROC5[t-5]. Volume acceleration av[t] = SMA5(vol)[t] / SMA5(vol)[t-5] - 1.
- Bearish VPAD at t: close[t] is the highest close of the last 20 candles, ap[t] > 0, av[t] < -0.2. Trade = short (reversal).
- Bullish VPAD at t: close[t] is the lowest close of the last 20 candles, ap[t] < 0, av[t] < -0.2. Trade = long (reversal).
- Event = candle t close. One test per symbol/timeframe (both directions pooled).

## 3. Multi-timeframe liquidity score
- Swing pivots with 4 candles each side on three scales: the chart timeframe (x1), x4 and x16 aggregated candles (time aligned buckets). A pivot is known only after its 4 right-side candles of its own scale are complete (the known time is the last base candle of that bucket).
- A level is "active" from the time it is known until the first base candle whose high (for highs) or low (for lows) passes it (sweep).
- Score of a level = sum of weights of active same-side levels within 0.2 x ATR14 of its price (itself included). Weights: x1 = 1, x4 = 2, x16 = 3.
- Event = the sweep candle of a level whose score (measured on the candle before the sweep) is >= 4. Trade = fade: sweep of highs = short, sweep of lows = long, entry at the sweep candle close. Several levels swept by one candle on the same side count once.
- Also reported, descriptive only and not part of the family: the same measure for scores 1-3.

## 5. Holder-cost AVWAP
- Major swing = pivot with 20 candles each side, known after 20 candles. AVWAP is anchored (typical price x volume) at the most recent known major swing and runs to now. Uses the existing AVWAP formula from flow.js.
- If the last major swing is a low (holders who bought after the low): event at t when low[t] <= AVWAP[t], close[t] > AVWAP[t], and close[t-1] > AVWAP[t-1]. Trade = long.
- If the last major swing is a high: event when high[t] >= AVWAP[t], close[t] < AVWAP[t], close[t-1] < AVWAP[t-1]. Trade = short.
- Event = candle t close. One test per symbol/timeframe (both directions pooled). The anchor must be at least 5 candles old.
