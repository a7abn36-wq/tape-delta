# Order flow layers
- Delta per candle = taker buy volume minus taker sell volume (REAL from Binance aggTrades/klines fields). CVD = running sum of delta.
- Absorption (purple A): heavy one-sided delta but price did not follow. Exhaustion (EXH), stop run (RUN): rule-based markers.
- Footprint: volume at price inside a candle. Needs tick data; partial in replay.
- Liquidity map: live order book heatmap (Binance depth snapshots, only from when the app was open).
- All of these are DERIVED markers. Our tests found no proven edge for combining them (Black Wolf Gold score). Use them to describe, not to predict.
