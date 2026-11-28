# Operating the platform
Layers (set_layer keys): ict, ema9, ema21, ema50, ema200, vwap, delta, cvd, scvd, rsi, avwapAuto, liq, flowsig, absGate, cvdDiv, absorb, dDiv, bwg (Black Wolf Gold), wsk (Wolf SK), vp, regime, wyckoff, ibor, bubbles, ovRegime (regime ribbon), ovVol (volatility strip), gFan, gSq (Gann box), gSo9 (Square of 9), gWheel, astro.
Timeframes: use set_timeframe with one of the listed values. Symbols: set_symbol with a Binance USDT pair such as PAXGUSDT, BTCUSDT.
Gann/astro/regime layers are drawn from the candles on screen; get_measured_stats returns their measurements (turn the layer on first, then read).
