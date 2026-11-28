# How to test a claim honestly
- Define the event before looking (for example: candle range touches a level; bounce = moves 1 x ATR away within N candles before breaking it).
- Compare with a control that keeps everything except the claimed link (levels shifted randomly, many times).
- Report n, the rate, the control mean and spread, and compare the best of many candidates with the best of the control (max over the same number of tries).
- Out of sample: choose rules on the older part, judge on the newest 40%. Include costs. Count every variant tried.
- If the result is inside the control spread, say "no evidence". If it passes in one window, say "one window, not proof", and keep a forward test.
