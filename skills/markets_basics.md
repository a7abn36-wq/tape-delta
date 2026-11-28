# How markets work (short)
- Price moves when aggressive orders (market orders) hit resting limit orders. Buyers lifting the ask push up; sellers hitting the bid push down.
- Candle = open, high, low, close, volume for one period. Wick = rejected prices. Body = where it settled.
- Timeframe changes what is noise. ATR (average true range, Wilder 14) measures typical candle size: use it for distances, stops, and "how far is far".
- Trend vs range: ADX and efficiency ratio describe it. Most signals behave differently in each.
- Costs: fees, spread, slippage. On PAXG (gold token) a 20-pip ($2) stop is smaller than normal noise plus costs, so tiny stops lose to costs.
- Data here is Binance Spot via public endpoints. PAXGUSDT is a gold-token proxy, not spot gold.
- Random markets still show patterns in any finite sample. Any rule found by searching many variants needs correction (Deflated Sharpe, Bonferroni) and an untouched test period.
