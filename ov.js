// Overlays: algo regime ribbon + volatility strip, Gann tools (fan, time/price square, Square of 9, wheel), astro planetary lines.
// Everything is DERIVED from candles that are already on screen (c = visible candles, which in Replay stop at the cursor), so nothing here looks ahead.
// Nothing here is a signal. Gann and astro claims are NOT PROVEN. See the honest notes in the Indicators sheet.
import { isAr } from './i18n.js';
import { adxSeries } from './regime.js';
import { wilderATR } from './ict.js';

export const OVD = { fanScale: 0.5, zz: 4, turn: 0.02, helio: false, N: 3, stats: true, bodies: { Moon: true, Sun: true, Mercury: true, Venus: true, Mars: true, Jupiter: false, Saturn: false }, asp: { 0: true, 180: true, 90: false, 120: false }, units: {} };
const BODIES = ['Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
const SYM = { Moon: '☽', Sun: '☉', Mercury: '☿', Venus: '♀', Mars: '♂', Jupiter: '♃', Saturn: '♄' };
const COL = { Moon: '#e8eef8', Sun: '#ffe433', Mercury: '#29d3ff', Venus: '#ff3df0', Mars: '#ff5470', Jupiter: '#39ff9c', Saturn: '#c24dff' };
const ASYM = { 0: '☌', 180: '☍', 90: '□', 120: '△' };
export const OV_BODIES = BODIES; export const OV_SYM = SYM; export const OV_COL = COL;
const rev = x => { x %= 360; return x < 0 ? x + 360 : x };
const n180 = x => { x = rev(x); return x > 180 ? x - 360 : x };
const mod = (a, m) => { const r = a % m; return r < 0 ? r + m : r };

// ---------- astronomy engine (vendored, MIT, loaded only when the astro layer is on) ----------
let loadSt = 0; // 0 none, 1 loading, 2 ready, -1 failed
export function astroState() { return globalThis.Astronomy ? 2 : loadSt; }
export function ensureAstro(done) {
  if (globalThis.Astronomy) return true; if (loadSt === 1 || loadSt === -1) return false; loadSt = 1;
  const s = document.createElement('script'); s.src = './astronomy.browser.min.js'; s.onload = () => { loadSt = 2; done && done(); }; s.onerror = () => { loadSt = -1; done && done(); }; document.head.appendChild(s); return false;
}
const LC = new Map();
function lonAt(body, t, helio) {
  const A = globalThis.Astronomy, tm = Math.round(t / 60e3) * 60e3, key = body + (helio ? 'h' : 'g') + tm; let v = LC.get(key); if (v !== undefined) return v;
  const d = new Date(tm);
  if (body === 'Moon') v = A.EclipticGeoMoon(d).lon; else if (body === 'Sun') v = A.SunPosition(d).elon;
  else if (helio) v = A.Ecliptic(A.HelioVector(A.Body[body], d)).elon; else v = A.Ecliptic(A.GeoVector(A.Body[body], d, true)).elon;
  v = rev(v); if (LC.size > 80000) LC.clear(); LC.set(key, v); return v;
}

// ---------- algo: regime + volatility per candle (no look-ahead: value at i uses bars <= i) ----------
function regimeSeries(c) {
  const n = c.length, adx = adxSeries(c), atr = wilderATR(c), kind = new Int8Array(n), pct = new Float32Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    if (i >= 20 && isFinite(adx[i])) { const net = Math.abs(c[i].c - c[i - 20].c); let p = 0; for (let k = i - 19; k <= i; k++) p += Math.abs(c[k].c - c[k - 1].c); const er = p ? net / p : 0;
      kind[i] = adx[i] >= 25 && er >= 0.3 ? (c[i].c > c[i - 20].c ? 1 : 2) : (adx[i] < 20 && er < 0.25 ? 3 : 4); } // 1 trend up, 2 trend down, 3 range, 4 transition, 0 unknown
    if (i >= 100 && isFinite(atr[i])) { let le = 0, cnt = 0; for (let k = i - 99; k <= i; k++) if (isFinite(atr[k])) { cnt++; if (atr[k] <= atr[i]) le++; } if (cnt) pct[i] = le / cnt; }
  }
  return { kind, pct };
}

// ---------- gann: confirmed pivots, zigzag anchor (needs 5 bars after the pivot, so never uses the future) ----------
function zigzag(c, atr, mult) {
  const n = c.length, L = 5, pv = []; if (n < 40) return [];
  for (let i = Math.max(L, n - 1100); i < n - L; i++) { let hi = true, lo = true; for (let k = 1; k <= L; k++) { if (c[i].h <= c[i - k].h || c[i].h < c[i + k].h) hi = false; if (c[i].l >= c[i - k].l || c[i].l > c[i + k].l) lo = false; if (!hi && !lo) break; } if (hi) pv.push({ i, p: c[i].h, type: 'H' }); else if (lo) pv.push({ i, p: c[i].l, type: 'L' }); }
  const z = []; for (const q of pv) { const l = z[z.length - 1]; if (l && l.type === q.type) { if ((q.type === 'H' && q.p > l.p) || (q.type === 'L' && q.p < l.p)) z[z.length - 1] = q; } else if (!l || Math.abs(q.p - l.p) >= mult * (atr[q.i] || 0)) z.push(q); }
  return z;
}
const med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0 };
function gannAnchor(c, ch, back, mult) {
  const lc = c[c.length - 1], key = c.length + ':' + lc.t + ':' + back + ':' + mult; if (ch._gk === key) return ch._ga;
  const atr = wilderATR(c), z = zigzag(c, atr, mult); let r = null;
  if (z.length >= 2 + back) { const a = z[z.length - 1 - back], o = z[z.length - 2 - back], rg = []; for (let k = Math.max(0, a.i - 100); k <= a.i; k++) rg.push(c[k].h - c[k].l); r = { a, o, rng: med(rg), d: a.type === 'L' ? 1 : -1 }; }
  ch._gk = key; ch._ga = r; return r;
}

// ---------- astro: lines, crossings, touch test ----------
function niceUnit(x) { const e = Math.pow(10, Math.floor(Math.log10(x))), m = x / e; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e; }
function unitFor(app, c, ov) { const k = app.state.symbol + ':' + ov.turn; if (!ov.units[k]) ov.units[k] = niceUnit(c[c.length - 1].c * ov.turn / 360); return ov.units[k]; }
function lineSeries(c, i0, i1, tf, ov, bodies) {
  const span = i1 - i0 + 1, st = Math.max(1, Math.ceil(span / 500)), out = {}; const idx = []; for (let i = i0; i <= i1; i += st) idx.push(i); if (idx[idx.length - 1] !== i1) idx.push(i1);
  for (const b of bodies) { const U = []; let prev = null, acc = 0, alias = false; for (const i of idx) { const l = lonAt(b, c[i].t + tf / 2, ov.helio && b !== 'Moon'); if (prev === null) acc = l; else { const d = n180(l - prev); if (Math.abs(d) > 100) alias = true; acc += d; } prev = l; U.push(acc); } out[b] = { idx, U, alias }; }
  return out;
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function touchStats(app, c, ov, unit, tf, ch) {
  const n = c.length, N = ov.N, bodies = BODIES.filter(b => ov.bodies[b]), key = [n, c[n - 1].t, unit, N, ov.helio, bodies.join()].join('|'); if (ch._tsK === key) return ch._ts;
  const j0 = Math.max(2, n - 1100), turn = 360 * unit, P = {}; let skip = [];
  for (const b of bodies) { const arr = new Float64Array(n); let prev = null, acc = 0, bad = false; for (let j = j0 - 1; j < n; j++) { const l = lonAt(b, c[j].t + tf / 2, ov.helio && b !== 'Moon'); if (prev === null) acc = l; else { const d = n180(l - prev); if (Math.abs(d) > 100) bad = true; acc += d; } prev = l; arr[j] = acc * unit; } if (bad) skip.push(b); else P[b] = arr; }
  const use = Object.keys(P), run = ph => { let t = 0, bo = 0; for (const b of use) { const p = P[b]; for (let j = j0; j < n - N; j++) { const pc = c[j - 1].c, L = mod(p[j] + ph - pc, turn) < turn / 2 ? pc + mod(p[j] + ph - pc, turn) : pc + mod(p[j] + ph - pc, turn) - turn, s = pc - L; if (s === 0) continue; if ((s > 0 && c[j].l <= L) || (s < 0 && c[j].h >= L)) { t++; if ((c[j + N].c - L) * s > 0) bo++; } } } return [t, bo]; };
  const [t0, b0] = run(0); const rnd = mulberry(12345), rates = [], tcs = []; if (t0) for (let r = 0; r < 100; r++) { const [t, b] = run(rnd() * turn); if (t) { rates.push(b / t); tcs.push(t); } }
  const mean = rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : NaN, sd = rates.length ? Math.sqrt(rates.reduce((a, b) => a + (b - mean) ** 2, 0) / rates.length) : NaN, real = t0 ? b0 / t0 : NaN;
  const pr = rates.length ? rates.filter(x => x >= real).length / rates.length : NaN;
  const R = { touches: t0, bounce: b0, real, mean, sd, pr, shifts: rates.length, bars: n - j0, skip, N }; ch._tsK = key; ch._ts = R; return R;
}


// ---------- gann wheel: measured bounce rate per angle class vs randomly shifted levels ----------
const WN = 6, WX = 1, WMIN = 15, WR = 100;
function levelStats(c, ch, mult) {
  const n = c.length, key = n + ':' + c[n - 1].t + ':' + mult; if (ch._lsK === key) return ch._ls;
  const atr = wilderATR(c), z = zigzag(c, atr, mult), cls = Array.from({ length: 8 }, () => ({ n: 0, b: 0 })); let res = null;
  if (z.length >= 3) {
    const L = 5, periods = []; for (let m = 0; m < z.length; m++) { const j0 = z[m].i + L + 1, j1 = Math.min(n - 1 - WN, m + 1 < z.length ? z[m + 1].i + L : n - 1 - WN); if (j1 > j0) periods.push({ a: z[m].p, j0, j1 }); }
    const rnd = mulberry(777), run = shift => { const C = Array.from({ length: 8 }, () => ({ n: 0, b: 0 }));
      for (const P of periods) { const sa = Math.sqrt(P.a); for (let k = -8; k <= 8; k++) { const q = sa + k / 4; if (q <= 0) continue; let Lv = q * q; const gap = Math.abs((q + .25) * (q + .25) - Lv); if (shift) Lv += (rnd() * .7 + .15) * gap; const cl = C[mod(k, 8)]; let last = -99;
          for (let j = P.j0; j <= P.j1; j++) { if (j <= last + WN) continue; const pc = c[j - 1].c, s = pc > Lv ? 1 : -1; if (!((s > 0 && c[j].l <= Lv) || (s < 0 && c[j].h >= Lv))) continue; last = j; cl.n++; const th = WX * atr[j]; for (let t = j + 1; t <= j + WN; t++) { const up = s > 0 ? c[t].h >= Lv + th : c[t].l <= Lv - th, dn = s > 0 ? c[t].l <= Lv - th : c[t].h >= Lv + th; if (up && dn) break; if (up) { cl.b++; break; } if (dn) break; } } } }
      return C; };
    const real = run(false), maxes = [], sums = Array.from({ length: 8 }, () => []);
    for (let r = 0; r < WR; r++) { const C = run(true); let mx = -1; C.forEach((x, i) => { if (x.n) sums[i].push(x.b / x.n); if (x.n >= WMIN) mx = Math.max(mx, x.b / x.n); }); if (mx >= 0) maxes.push(mx); }
    maxes.sort((a, b) => a - b); const p95 = maxes.length ? maxes[Math.floor(maxes.length * .95)] : NaN;
    const rows = real.map((x, i) => { const sm = sums[i], mean = sm.length ? sm.reduce((a, b) => a + b, 0) / sm.length : NaN, sd = sm.length ? Math.sqrt(sm.reduce((a, b) => a + (b - mean) ** 2, 0) / sm.length) : NaN; return { ang: i * 45, n: x.n, b: x.b, rate: x.n ? x.b / x.n : NaN, mean, sd }; });
    const ok = rows.filter(r => r.n >= WMIN).sort((a, b) => b.rate - a.rate), top = ok.slice(0, 3), tot = real.reduce((a, x) => a + x.n, 0), all = real.reduce((a, x) => a + x.b, 0);
    res = { rows, top, p95, strong: top.length && top[0].rate > p95, tot, base: rows.filter(r => r.n).reduce((a, r) => a + r.mean * r.n, 0) / Math.max(1, tot), anchors: periods.length, bars: n, allRate: all / Math.max(1, tot) };
  }
  ch._lsK = key; ch._ls = res; return res;
}

// ---------- drawing ----------
export function drawOV(ch, g, c, th, i0, i1) {
  const app = ch.app, ind = app.state.ind, ov = app.state.ov ||= JSON.parse(JSON.stringify(OVD)); for (const k in OVD) if (ov[k] === undefined) ov[k] = JSON.parse(JSON.stringify(OVD[k]));
  const any = ind.ovRegime || ind.ovVol || ind.gFan || ind.gSq || ind.gSo9 || ind.gWheel || ind.astro; if (!any || c.length < 30) return;
  const ar = isAr(), tf = app.tfMs(), mh = ch.lay.mainH, bw = ch.view.barW, tags = [], X = i => ch.xOf(i), Y = p => ch.ymap(p), fmt = p => String(+p.toFixed(p < 1 ? 4 : 2));
  g.save(); g.beginPath(); g.rect(0, 0, ch.plotW, mh); g.clip();
  const lo = Math.max(0, i0 - 1), hi = Math.min(c.length - 1, i1 + 1);
  // regime ribbon + volatility strip
  if (ind.ovRegime || ind.ovVol) {
    const key = c.length + ':' + c[c.length - 1].t + ':' + c[0].t; if (ch._rgK !== key) { ch._rgK = key; ch._rg = regimeSeries(c); } const R = ch._rg;
    const rc = [null, '#00ffa3', '#ff2d55', '#ffc400', '#6f7a8c'], y0 = mh - 17;
    if (ind.ovRegime) { for (let i = lo; i <= hi; i++) { const k = R.kind[i]; if (!k) continue; g.fillStyle = rc[k]; g.globalAlpha = .9; g.fillRect(X(i) - bw / 2, y0, bw + .6, 6); } g.globalAlpha = 1; const k = R.kind[c.length - 1]; tags.push([ar ? 'ريبون النظام: ' + ['', 'ترند صاعد', 'ترند هابط', 'رينج', 'انتقال'][k] + ' · مشتق · وصف مش إشارة' : 'REGIME ribbon: ' + ['', 'trend up', 'trend down', 'range', 'transition'][k] + ' · DERIVED · describes, not a signal', '#ffc400']); }
    if (ind.ovVol) { const y1 = ind.ovRegime ? mh - 10 : mh - 10; for (let i = lo; i <= hi; i++) { const p = R.pct[i]; if (p < 0) continue; g.fillStyle = `hsl(${Math.round(210 - p * 200)},75%,${40 + p * 12}%)`; g.fillRect(X(i) - bw / 2, y1, bw + .6, 6); } const p = R.pct[c.length - 1]; tags.push([ar ? 'شريط التذبذب: ' + (p < 0 ? 'داتا قليلة' : Math.round(p * 100) + '% من آخر 100 شمعة (ATR)') + ' · مشتق' : 'VOLATILITY strip: ' + (p < 0 ? 'not enough data' : 'ATR at ' + Math.round(p * 100) + 'th pct of last 100 bars') + ' · DERIVED', '#29d3ff']); }
  }
  // gann
  const needG = ind.gFan || ind.gSq || ind.gSo9 || ind.gWheel; const A = needG ? gannAnchor(c, ch, ov.anc || 0, ov.zz || 4) : null;
  if (needG && !A) tags.push([ar ? 'Gann: مفيش سوينج مؤكد لسه' : 'Gann: no confirmed swing yet', '#c8d0dc']);
  if (A) {
    const a = A.a, o = A.o, d = A.d, unit = ov.fanScale === 0 ? Math.abs(a.p - o.p) / Math.max(1, a.i - o.i) : ov.fanScale * A.rng, xa = X(a.i), R = Math.abs(a.p - o.p), last = c.length - 1;
    const ln = (x1, p1, x2, p2, col, w, dash) => { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); g.moveTo(x1, Y(p1)); g.lineTo(x2, Y(p2)); g.stroke(); g.setLineDash([]); };
    const dot = (x, p, col) => { g.fillStyle = col; g.strokeStyle = '#000'; g.lineWidth = 1; g.beginPath(); g.arc(x, Y(p), 4, 0, 7); g.fill(); g.stroke(); };
    if (ind.gFan && unit > 0) { const xr = ch.plotW + 20, nb = (xr - xa) / bw; const rt = [[4, '4x1'], [3, '3x1'], [2, '2x1'], [1, '1x1'], [1 / 2, '1x2'], [1 / 3, '1x3'], [1 / 4, '1x4']];
      for (const [r, nm] of rt) { const col = r === 1 ? '#ffe433' : r > 1 ? '#29d3ff' : '#ff9a1f'; ln(xa, a.p, xr, a.p + d * r * unit * nb, col, r === 1 ? 1.8 : 1, r === 1 ? [] : [5, 3]); const py = a.p + d * r * unit * Math.max(0, (Math.min(ch.plotW - 4, xr) - xa) / bw); g.fillStyle = col; g.font = '9px system-ui'; g.textAlign = 'right'; const yy = Y(py); if (yy > 12 && yy < mh - 4) g.fillText(nm, ch.plotW - 3, yy - 2); }
      dot(xa, a.p, '#ffe433'); tags.push([ar ? `مروحة Gann من ${d > 0 ? 'قاع' : 'قمة'} ${fmt(a.p)} · 1x1 = ${fmt(unit)} لكل شمعة (اختيار حر) · مش مثبت` : `Gann FAN from swing ${d > 0 ? 'low' : 'high'} ${fmt(a.p)} · 1x1 = ${fmt(unit)}/bar (free choice) · NOT PROVEN`, '#ffe433']); }
    if (ind.gSq) { const L = Math.max(1, a.i - o.i), xo = X(o.i), xe = X(a.i), yt = Y(a.p), yb = Y(o.p), top = Math.min(yt, yb);
      g.fillStyle = 'rgba(255,211,74,.06)'; g.fillRect(xo, top, xe - xo, Math.abs(yt - yb));
      for (let f = 0; f <= 8; f++) { const p = o.p + (a.p - o.p) * f / 8, key = f % 4 === 0, y = Y(p); ln(xo, p, ch.plotW, p, key ? '#ffe433' : 'rgba(255,211,74,.55)', key ? 1.4 : 1, key ? [] : [3, 3]); g.fillStyle = '#ffe433'; g.font = (key ? 'bold ' : '') + '9px system-ui'; g.textAlign = 'right'; if (y > 12 && y < mh - 4) g.fillText(f + '/8 ' + fmt(p), ch.plotW - 3, y - 2); }
      for (let f = 1; f <= 16; f++) { const x = X(o.i + L * f / 8); if (x < 0 || x > ch.plotW) continue; const inb = f <= 8; ln(x, o.p, x, a.p, inb ? 'rgba(255,211,74,.55)' : 'rgba(255,211,74,.3)', 1, inb ? [1, 4] : [1, 6]); g.fillStyle = '#ffe433'; g.font = '8px system-ui'; g.textAlign = 'center'; if (L * bw / 8 >= 20 || f % 4 === 0) g.fillText(inb ? f + '/8' : '+' + (f - 8) + '/8', x, (yb > yt ? yb : yt) + 10); }
      tags.push([ar ? `صندوق Gann: من ${fmt(o.p)} لـ ${fmt(a.p)} على ${L} شمعة، مستويات 1/8 لـ 8/8 للسعر والزمن (والزمن بيتمد قدام بنفس الطول) · مش مثبت` : `GANN BOX: swing ${fmt(o.p)} → ${fmt(a.p)} over ${L} bars, price and time split 1/8 to 8/8 (time lines continue one more swing length forward) · NOT PROVEN`, '#ffe433']); }
    if (ind.gSo9 && a.p > 0) { const s = Math.sqrt(a.p); let cnt = 0; for (let k = -8; k <= 8; k++) { if (!k) continue; const q = s + k * 0.25; if (q <= 0) continue; const p = q * q, y = Y(p); const card = Math.abs(k) % 2 === 0; if (y < -2 || y > mh + 2) continue; cnt++; ln(Math.max(0, xa), p, ch.plotW, p, card ? 'rgba(176,97,255,.85)' : 'rgba(176,97,255,.4)', card ? 1.2 : 1, card ? [] : [2, 4]); g.fillStyle = '#c24dff'; g.font = '9px system-ui'; g.textAlign = 'left'; g.fillText('SQ9 ' + (k > 0 ? '+' : '-') + Math.abs(k) * 45 + '° ' + fmt(p), 4, y - 2); }
      dot(xa, a.p, '#c24dff'); tags.push([ar ? `Square of 9 حوالين ${fmt(a.p)}: مستويات كل 45° (الحساب نفسه حقيقي، تأثيره على السعر مش مثبت)` : `SQUARE OF 9 around ${fmt(a.p)}: levels every 45° (the maths is exact, price respecting it is NOT PROVEN)`, '#c24dff']); }
    if (ind.gWheel && a.p > 0) { const cx = ch.plotW - 86, cy = mh - 90, r = 32, sa = Math.sqrt(a.p), pt = (an, rr) => [cx + rr * Math.sin(an * Math.PI / 180), cy - rr * Math.cos(an * Math.PI / 180)], lvl = k => { const q = sa + k * 0.25; return q > 0 ? q * q : NaN; }, now = c[last].c, dl = (Math.sqrt(now) - sa) * 180, LS = levelStats(c, ch, ov.zz || 4), atrN = wilderATR(c)[last] || 0;
      const rank = {}; if (LS) LS.top.forEach((t, i) => rank[t.ang] = i + 1);
      // alert: last candle reaches a level of a top-ranked angle (band = 0.25 ATR)
      let alert = null; if (LS) for (let k = -8; k <= 8; k++) { const ang = mod(k, 8) * 45; if (!rank[ang]) continue; const Lv = lvl(k); if (isNaN(Lv)) continue; const bnd = 0.25 * atrN; if (c[last].l <= Lv + bnd && c[last].h >= Lv - bnd && (!alert || Math.abs(Lv - now) < Math.abs(alert.p - now))) alert = { p: Lv, k, ang, row: LS.top[rank[ang] - 1], rk: rank[ang] }; }
      g.fillStyle = 'rgba(6,8,12,.9)'; g.beginPath(); g.arc(cx, cy, r + 34, 0, 7); g.fill(); g.strokeStyle = alert ? '#00f5ff' : '#ff2d55'; g.lineWidth = alert ? 3 : 1.5; g.beginPath(); g.arc(cx, cy, r + 33, 0, 7); g.stroke(); g.strokeStyle = 'rgba(229,72,77,.7)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
      // wolf emblem
      g.save(); g.translate(cx, cy + 1); g.scale(14, 14); g.fillStyle = 'rgba(229,72,77,.4)'; g.beginPath(); [[-.95, -1], [-.45, -.45], [0, -.55], [.45, -.45], [.95, -1], [.85, 0], [.45, .45], [.2, .55], [.12, 1], [-.12, 1], [-.2, .55], [-.45, .45], [-.85, 0]].forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); g.fillStyle = '#00f5ff'; g.fillRect(-.52, -.2, .3, .09); g.fillRect(.22, -.2, .3, .09); g.restore();
      for (let k = 0; k < 8; k++) { const an = k * 45, rk = rank[an], [x1, y1] = pt(an, 15), [x2, y2] = pt(an, r); g.strokeStyle = rk ? '#00f5ff' : (k % 2 === 0 ? 'rgba(229,72,77,.9)' : 'rgba(229,72,77,.45)'); g.lineWidth = rk ? 2.5 : 1; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); const [lx, ly] = pt(an, r + 15), P = lvl(k === 0 ? 8 : k); g.fillStyle = rk ? '#00f5ff' : (k % 2 === 0 ? '#e6edf7' : '#9aa7bd'); g.font = (rk ? 'bold ' : '') + '8px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((k === 0 ? 360 : an) + '°', lx, ly - 4); g.fillText(isNaN(P) ? '' : String(Math.round(P)), lx, ly + 5);
        if (rk) { const [bx, by] = pt(an, r - 7); g.fillStyle = '#00f5ff'; g.beginPath(); g.arc(bx, by, 5, 0, 7); g.fill(); g.fillStyle = '#000'; g.font = 'bold 8px system-ui'; g.fillText((LS.strong && rk === 1 ? '★' : rk), bx, by + .5); } }
      const na = mod(dl, 360), [nx, ny] = pt(na, r * .8); g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(cx, cy); g.lineTo(nx, ny); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(nx, ny, 3, 0, 7); g.fill(); g.fillStyle = '#ffe433'; g.beginPath(); g.arc(cx, cy, 2.5, 0, 7); g.fill(); g.textBaseline = 'alphabetic';
      if (alert) { g.fillStyle = '#00f5ff'; g.font = 'bold 9px system-ui'; g.textAlign = 'center'; g.fillText(ar ? 'لمس مستوى' : 'AT LEVEL', cx, cy - r - 41); const y = Y(alert.p); g.strokeStyle = '#00f5ff'; g.lineWidth = 1.5; g.setLineDash([6, 3]); g.beginPath(); g.moveTo(0, y); g.lineTo(ch.plotW, y); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(X(last), y, 7, 0, 7); g.stroke(); ch.label((ar ? 'مستوى ' : 'level ') + alert.ang + '° ' + fmt(alert.p), Math.max(4, X(last) - 90), y - 10, '#00f5ff');
        const key = a.i + ':' + alert.k + ':' + c[last].t; if (ch._alK !== key) { ch._alK = key; app.toast && app.toast((ar ? 'Gann: السعر عند مستوى ' : 'Gann: price at the ') + alert.ang + '° ' + fmt(alert.p) + (ar ? ' (ترتيب ' : ' level (rank ') + alert.rk + (ar ? ' من القياس، مش توقع)' : ' by measurement, not a forecast)')); } }
      tags.push([ar ? `عجلة Black Wolf (بوصلة Square of 9) مرساها السوينج ${fmt(a.p)}: كل ذراع = سعر المستوى فوق المرساة عند 45°...360°. النقطة البيضاء = السعر الحالي عند ${dl >= 0 ? '+' : ''}${Math.round(dl)}°. الأذرع السماوي = أعلى 3 زوايا بالقياس. مفيش إشارة · مش مثبت` : `BLACK WOLF WHEEL (Square of 9 compass) anchored at swing ${fmt(a.p)}: each spoke = level price 45°...360° above the anchor. White dot = current price at ${dl >= 0 ? '+' : ''}${Math.round(dl)}°. Cyan spokes = top 3 angles by measurement. No signal · NOT PROVEN`, '#ff2d55']);
      if (!LS) tags.push([ar ? 'قياس الزوايا: داتا مش كفاية (محتاج 3 سوينجات)' : 'Angle measurement: not enough data (needs 3 swings)', '#c8d0dc']);
      else { const pc = v => Math.round(v * 100) + '%', tl = LS.top.map(t => `${t.ang}° ${pc(t.rate)} (n=${t.n}, ${ar ? 'مزاح' : 'shifted'} ${pc(t.mean)}±${pc(t.sd)})`).join(' | ');
        tags.push([ar ? `قياس (${LS.bars} شمعة، ${LS.anchors} مرساة، ${LS.tot} لمسة، ارتداد = حركة ${WX}×ATR بعيد عن المستوى خلال ${WN} شموع قبل ما يكسره): ${tl}. أحسن زاوية ${LS.strong ? 'فوق' : 'مش فوق'} سقف أحسن-واحدة-من-8 للمستويات المزاحة عشوائيا (${pc(LS.p95)}). ${LS.strong ? 'تفوق على الخط الأساسي في النافذة دي بس: مش دليل (نافذة واحدة، مراسي مختارة بأثر رجعي).' : 'جوه الضوضاء: مفيش زاوية قوية مثبتة، الترتيب ده بالصدفة غالبا.'}` : `MEASURED (${LS.bars} bars, ${LS.anchors} anchors, ${LS.tot} touches; bounce = ${WX}×ATR away from the level within ${WN} bars before breaking it): ${tl}. Best angle is ${LS.strong ? 'ABOVE' : 'NOT above'} the best-of-8 ceiling of randomly shifted levels (${pc(LS.p95)}). ${LS.strong ? 'It beats the baseline in this window only: not proof (one window, anchors picked with hindsight).' : 'Inside the noise: no angle is shown to be strong, this ranking is probably chance.'}`, LS.strong ? '#00f5ff' : '#c8d0dc']); }
      if (alert) tags.push([ar ? `تنبيه: السعر لمس مستوى زاوية ${alert.ang}° (${fmt(alert.p)}) اللي ترتيبها ${alert.rk} بالقياس: ارتداد ${Math.round(alert.row.rate * 100)}% (n=${alert.row.n}) مقابل مزاح ${Math.round(alert.row.mean * 100)}%±${Math.round(alert.row.sd * 100)}%. ${LS.strong ? '' : 'جوه الضوضاء، مفيش احتمال مضمون.'}` : `ALERT: price is at the ${alert.ang}° level (${fmt(alert.p)}), rank ${alert.rk} by measurement: bounce ${Math.round(alert.row.rate * 100)}% (n=${alert.row.n}) vs shifted ${Math.round(alert.row.mean * 100)}%±${Math.round(alert.row.sd * 100)}%. ${LS.strong ? '' : 'Inside the noise, no probability implied.'}`, '#00f5ff']); }
  }
  // astro lines + crossings + touch test
  if (ind.astro) {
    const st = astroState(); if (st !== 2) { ensureAstro(() => ch.invalidate()); tags.push([st === -1 ? (ar ? 'Astro: فشل تحميل مكتبة الفلك' : 'Astro: ephemeris library failed to load') : (ar ? 'Astro: بيحمّل مكتبة الفلك...' : 'Astro: loading ephemeris library...'), '#c8d0dc']); }
    else {
      const unit = unitFor(app, c, ov), turn = 360 * unit, bodies = BODIES.filter(b => ov.bodies[b]), S = lineSeries(c, lo, hi, tf, ov, bodies), [plo, phi] = ch.rg; let nl = 0; const alias = [], sp = turn * (mh / (phi - plo)), dense = sp < 9, sparse = sp < 22;
      for (const b of (dense ? [] : bodies)) { const s = S[b]; if (s.alias) { alias.push(b); continue; } const P = s.U.map(u => u * unit), mn = Math.min(...P), mx = Math.max(...P); const k0 = Math.floor((plo - mx) / turn), k1 = Math.ceil((phi - mn) / turn); g.strokeStyle = COL[b]; g.lineWidth = b === 'Moon' ? 1.6 : 1.3; g.globalAlpha = .85; g.setLineDash(b === 'Moon' ? [4, 3] : []);
        for (let k = k0; k <= k1 && k - k0 < 200; k++) { g.beginPath(); s.idx.forEach((i, q) => { const x = X(i), y = Y(P[q] + k * turn); q ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); nl++; const ly = P[P.length - 1] + k * turn; if (!sparse && ly > plo && ly < phi) { g.fillStyle = COL[b]; g.setLineDash([]); g.font = 'bold 10px system-ui'; g.textAlign = 'right'; g.fillText(SYM[b], ch.plotW - 3, Y(ly) - 2); g.setLineDash(b === 'Moon' ? [4, 3] : []); } }
        g.setLineDash([]); g.globalAlpha = 1; }
      // crossings: planet A's line meets planet B's line shifted by the aspect angle
      let nx = 0; const marks = [], act = (sparse ? [] : bodies).filter(b => !S[b].alias), asps = [0, 90, 120, 180].filter(x => ov.asp[x]);
      for (let ai = 0; ai < act.length; ai++) for (let bi = ai + 1; bi < act.length; bi++) { const A1 = S[act[ai]], B1 = S[act[bi]]; for (const asp of asps) { let pd = null; for (let q = 0; q < A1.idx.length; q++) { const dd = n180(A1.U[q] - B1.U[q] - asp); if (pd !== null && pd * dd < 0 && Math.abs(pd) < 90 && Math.abs(dd) < 90) { const f = pd / (pd - dd), ii = A1.idx[q - 1] + f * (A1.idx[q] - A1.idx[q - 1]), u = A1.U[q - 1] + f * (A1.U[q] - A1.U[q - 1]), p0 = u * unit; for (let k = Math.floor((plo - p0) / turn); k <= Math.ceil((phi - p0) / turn); k++) { const p = p0 + k * turn; if (p >= plo && p <= phi) marks.push({ x: X(ii), p, t: SYM[act[ai]] + ASYM[asp] + SYM[act[bi]] }); } } pd = dd; } } }
      for (const m of marks) { g.fillStyle = 'rgba(0,0,0,.5)'; g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.beginPath(); g.arc(m.x, Y(m.p), 5, 0, 7); g.fill(); g.stroke(); ch.label(m.t, m.x - 14, Y(m.p) - 9, '#fff'); nx++; }
      tags.push([ar ? `Astro: خطوط كواكب (حساب فلكي دقيق ~1 دقيقة قوسية) · 1° = ${fmt(unit)} · بتتكرر كل ${fmt(turn)} (اختيار حر) ${sparse ? '' : ' · ' + nx + ' تقاطع'} · مش مثبت` : `ASTRO lines (real ephemeris, ~1 arcmin) · 1° = ${fmt(unit)} · repeats every ${fmt(turn)} (free choice) ${sparse ? '' : ' · ' + nx + ' crossings'} · NOT PROVEN`, '#ff3df0']);
      if (dense) tags.push([ar ? `Astro: الخطوط كتير أوي على السكيل ده (كل ${fmt(turn)} = ${sp.toFixed(1)} بكسل). كبّر السعر عشان تظهر. مش بتتحرك، بس مخبية.` : `Astro: lines hidden, too dense at this zoom (one repeat = ${fmt(turn)} = ${sp.toFixed(1)} px). Zoom the price axis in to see them. They are fixed, only hidden.`, '#c8d0dc']); else if (sparse) tags.push([ar ? 'علامات التقاطع مخبية: كبّر السعر عشان تظهر' : 'Crossing markers hidden: zoom price in to show them', '#c8d0dc']);
      if (alias.length) tags.push([(ar ? 'اتخبّت (سريعة على الفريم ده): ' : 'hidden (too fast for this timeframe): ') + alias.map(b => SYM[b]).join(' '), '#c8d0dc']);
      if (ov.stats) { const T = touchStats(app, c, ov, unit, tf, ch); tags.push([T.touches && T.shifts ? (ar ? `اختبار اللمس (آخر ${T.bars} شمعة، ${T.touches} لمسة): الخطوط الحقيقية ارتدّت ${(T.real * 100).toFixed(0)}% خلال ${T.N} شموع، الخطوط المزاحة عشوائيا ${(T.mean * 100).toFixed(0)}%±${(T.sd * 100).toFixed(0)}% (${T.shifts} إزاحة) → ${Math.abs(T.real - T.mean) <= 2 * T.sd ? 'جوّه الضوضاء، مفيش دليل' : 'خارج الضوضاء، لكن نافذة واحدة وخيارات كتير: مش دليل'}` : `TOUCH TEST (last ${T.bars} bars, ${T.touches} touches): real lines bounced ${(T.real * 100).toFixed(0)}% within ${T.N} bars, randomly shifted lines ${(T.mean * 100).toFixed(0)}%±${(T.sd * 100).toFixed(0)}% (${T.shifts} shifts) → ${Math.abs(T.real - T.mean) <= 2 * T.sd ? 'inside the noise: no evidence' : 'outside the noise, but one window and many choices: not proof'}`) : (ar ? 'اختبار اللمس: مفيش لمسات كفاية' : 'TOUCH TEST: not enough touches'), '#c8d0dc']); }
    }
  }
  // legend box (top-left, below existing tags)
  g.font = '600 10px system-ui'; let y = 80; const mw = ch.plotW - 14;
  for (const [t, col] of tags) { const words = t.split(' '), lines = []; let cur = ''; for (const w of words) { const nx = cur ? cur + ' ' + w : w; if (g.measureText(nx).width > mw && cur) { lines.push(cur); cur = w; } else cur = nx; } if (cur) lines.push(cur);
    const w = Math.min(ch.plotW - 8, Math.max(...lines.map(l => g.measureText(l).width)) + 10), h = lines.length * 12 + 3; g.fillStyle = 'rgba(8,12,20,.82)'; g.fillRect(4, y, w, h); g.strokeStyle = col; g.lineWidth = 1; g.strokeRect(4.5, y + .5, w - 1, h - 1); g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'middle'; lines.forEach((l, k) => g.fillText(l, 9, y + 8 + k * 12)); y += h + 3; }
  g.textBaseline = 'alphabetic'; g.restore();
}
