# Gann layers (all NOT PROVEN)
- Anchor: last confirmed swing (pivot with 5 candles after it, minimum swing = 2/4/8 x ATR). Never uses the future.
- Fan: lines from the anchor at slopes 4x1, 3x1, 2x1, 1x1, 1x2, 1x3, 1x4 (price per bar). 1x1 scale is a free choice (x median range, or the swing diagonal).
- Box: the swing itself, price and time split 1/8 to 8/8; time lines continue one swing length forward.
- Square of 9: levels at (sqrt(anchor) + k/4)^2, one step = 45 degrees; 360 degrees = sqrt + 2. The maths is exact. Whether price respects it is not shown.
- Wheel: compass of those levels; cyan spokes = top 3 angles by measured bounce rate on loaded history. get_measured_stats returns per-angle touches, bounces, rate, shifted-level baseline and the best-of-8 ceiling. On PAXG 4h the best angle was at the ceiling, inside the noise. Do not call any angle strong unless "strong" is true, and even then it is one window, anchors picked with hindsight.
