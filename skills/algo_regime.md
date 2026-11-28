# Algo layers: regime ribbon and volatility strip (DERIVED)
- Regime per candle uses ADX(14) and Kaufman efficiency ratio(20): trend up/down (ADX>=25 and ER>=0.3), range (ADX<20 and ER<0.25), else transition. Standard rule-of-thumb thresholds, not fitted.
- Volatility strip: ATR percentile over the last 100 candles (blue low, red high).
- They describe the market now. They do not predict direction. Value at a candle uses only candles up to it.
