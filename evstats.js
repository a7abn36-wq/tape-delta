// FVG fill speed and stop-hunt statistics. Pure functions, shared by the app layer/panel and the research script.
// Rules are pre-registered in research/PREREG_fvg_sh.md. Uses only candles it is given (no look-ahead: each event is stamped at the candle where it becomes known).
import { wilderATR } from './ict.js';
export const P = { fvgMinAtr: 0.25, horizon: 60, N: 10, cost: 0.0008, pivL: 5, volN: 20, lowVol: 1.0, highVol: 1.2, maxBreak: 2, trainFrac: 0.6, shuffles: 2000, seed: 20261128, alpha: 0.05 / 12, minN: 30 };
export const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN;
export function fvgEvents(c, atr = wilderATR(c)) {
  const out = [], n = c.length;
  for (let i = 2; i < n; i++) {
    const bull = c[i].l > c[i - 2].h, bear = c[i].h < c[i - 2].l; if (!bull && !bear) continue;
    const gap = bull ? c[i].l - c[i - 2].h : c[i - 2].l - c[i].h; if (!(gap >= P.fvgMinAtr * atr[i])) continue;
    const d = bull ? 1 : -1, near = bull ? c[i].l : c[i].h, top = bull ? c[i].l : c[i - 2].l, bot = bull ? c[i - 2].h : c[i].h; let j = -1;
    for (let m = i + 1; m < n && m <= i + P.horizon; m++) if (bull ? c[m].l <= near : c[m].h >= near) { j = m; break; }
    out.push({ i, d, near, top, bot, j, s: j < 0 ? null : j - i, open: j < 0 && n - 1 < i + P.horizon });
  }
  return out;
}
export function stopHunts(c) {
  const n = c.length, L = P.pivL, out = []; let breaches = 0;
  const vm = k => { let s = 0, m = 0; for (let q = Math.max(0, k - P.volN); q < k; q++) { s += c[q].v; m++; } return m ? s / m : NaN; };
  for (const side of ['H', 'L']) {
    const hi = side === 'H', piv = []; // confirmed pivots in order
    for (let p = L; p < n - L; p++) { let ok = true; for (let q = p - L; q <= p + L && ok; q++) if (q !== p && (hi ? c[q].h > c[p].h : c[q].l < c[p].l)) ok = false; if (ok) piv.push(p); }
    const used = new Set();
    for (let k = L + 1; k < n; k++) {
      // latest pivot confirmed before k, not breached, within 100 candles
      let lv = null; for (let t = piv.length - 1; t >= 0; t--) { const p = piv[t]; if (p + L >= k) continue; if (k - p > 100) break; if (used.has(p)) continue; const lvl = hi ? c[p].h : c[p].l; let br = false; for (let q = p + 1; q < k; q++) if (hi ? c[q].h > lvl : c[q].l < lvl) { br = true; break; } if (!br) { lv = { p, lvl }; break; } }
      if (!lv) continue; const x = hi ? c[k].h > lv.lvl : c[k].l < lv.lvl; if (!x) continue;
      used.add(lv.p); breaches++; const base = vm(k); let m = 1;
      if (!(c[k].v < P.lowVol * base)) continue;
      if (m < P.maxBreak && k + 1 < n && (hi ? c[k + 1].h > lv.lvl : c[k + 1].l < lv.lvl)) { if (!(c[k + 1].v < P.lowVol * base)) continue; m = 2; }
      const r = k + m; if (r >= n) continue;
      if ((hi ? c[r].c < lv.lvl : c[r].c > lv.lvl) && c[r].v > P.highVol * base) out.push({ r, k, m, d: hi ? -1 : 1, level: lv.lvl, pivot: lv.p, ext: hi ? Math.max(c[k].h, m === 2 ? c[k + 1].h : 0) : Math.min(c[k].l, m === 2 ? c[k + 1].l : Infinity) });
    }
  }
  out.sort((a, b) => a.r - b.r); return { events: out, breaches };
}
const gross = (c, e, N) => e.d * (c[e.at + N].c - c[e.at].c) / c[e.at].c;
export function summarize(c, ev, N, trade, lo, hi, rnd) { // ev: [{at,d}], trade: +1 continuation as labelled, -1 reversed
  const E = ev.filter(e => e.at + N < c.length), g = E.map(e => trade * gross(c, e, N)), net = g.map(x => x - P.cost), n = E.length;
  if (!n) return { n: 0 };
  const real = mean(g), dirs = E.map(e => e.d); let ge = 0; const R = P.shuffles, span = hi - lo - N;
  if (span > n) for (let s = 0; s < R; s++) { let t = 0; for (let q = 0; q < n; q++) { const at = lo + Math.floor(rnd() * span); t += trade * dirs[q] * (c[at + N].c - c[at].c) / c[at].c; } if (t / n >= real) ge++; }
  const p = span > n ? (ge + 1) / (R + 1) : NaN, mn = mean(net), sd = Math.sqrt(mean(net.map(x => (x - mn) ** 2)));
  return { n, hit: net.filter(x => x > 0).length / n, gross: real, net: mn, se: sd / Math.sqrt(n), p, pass: n >= P.minN && mn > 0 && p < P.alpha };
}
export function analyze(c, opt = {}) {
  const n = c.length; if (n < 300) return null; if (opt.shuffles) P.shuffles = opt.shuffles; const atr = wilderATR(c), cut = Math.floor(n * P.trainFrac), rnd = mul(P.seed), N = P.N;
  const F = fvgEvents(c, atr), filled = F.filter(e => e.j >= 0), tr = filled.filter(e => e.i < cut).map(e => e.s).sort((a, b) => a - b), med = tr.length ? tr[tr.length >> 1] : NaN;
  const ts = filled.filter(e => e.i >= cut).map(e => ({ at: e.j, d: e.d, s: e.s })), slow = ts.filter(e => e.s > med), fast = ts.filter(e => e.s <= med);
  const SH = stopHunts(c), te = SH.events.filter(e => e.r >= cut).map(e => ({ at: e.r, d: e.d }));
  return { n, cut, med, fvg: { total: F.length, filled: filled.length, fillRate: F.length ? filled.length / F.length : NaN, medFill: med, slow: summarize(c, slow, N, 1, cut, n, rnd), fast: summarize(c, fast, N, -1, cut, n, rnd), all: summarize(c, ts, N, 1, cut, n, rnd) },
    sh: { events: SH.events.length, breaches: SH.breaches, per1000: SH.events.length / n * 1000, share: SH.breaches ? SH.events.length / SH.breaches : NaN, byDir: { long: SH.events.filter(e => e.d > 0).length, short: SH.events.filter(e => e.d < 0).length }, test: summarize(c, te, N, 1, cut, n, rnd) },
    lists: { F, SH: SH.events } };
}
