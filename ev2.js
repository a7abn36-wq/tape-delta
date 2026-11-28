// VPAD, multi-timeframe liquidity score, holder-cost AVWAP. Pure functions. Rules: research/PREREG_vpad_liq_hcv.md. Measured, never a forecast.
import { wilderATR } from './ict.js';
import { avwap } from './flow.js';
import { summarize, mul, P } from './evstats.js';
export const Q = { roc: 5, hiLoN: 20, avThr: -0.2, gap: 10, liqL: 4, liqTol: 0.2, liqW: { 1: 1, 4: 2, 16: 3 }, liqMin: 4, hcL: 20 };
const dedup = (ev, gap = Q.gap) => { const last = {}, out = []; for (const e of ev) { const k = e.d; if (last[k] !== undefined && e.r - last[k] < gap) continue; last[k] = e.r; out.push(e); } return out; };
// 2. VPAD
export function vpad(c) {
  const n = c.length, out = [], R = Q.roc, sm = (i) => { let s = 0; for (let q = i - R + 1; q <= i; q++) s += c[q].v; return s / R; };
  for (let t = 2 * R + Q.hiLoN; t < n; t++) {
    const roc = c[t].c / c[t - R].c - 1, ap = roc - (c[t - R].c / c[t - 2 * R].c - 1), s0 = sm(t), s1 = sm(t - R), av = s1 > 0 ? s0 / s1 - 1 : NaN;
    if (!(av < Q.avThr)) continue; let hi = true, lo = true; for (let q = t - Q.hiLoN; q < t; q++) { if (c[q].c >= c[t].c) hi = false; if (c[q].c <= c[t].c) lo = false; }
    if (hi && ap > 0) out.push({ r: t, d: -1, roc, ap, av }); else if (lo && ap < 0) out.push({ r: t, d: 1, roc, ap, av });
  }
  return dedup(out);
}
// 3. MTF liquidity
function aggPivots(c, k, tfMs) {
  const L = Q.liqL, B = []; let key = null;
  for (let i = 0; i < c.length; i++) { const b = Math.floor(c[i].t / (k * tfMs)); if (b !== key) { B.push({ h: c[i].h, l: c[i].l, f: i, e: i }); key = b; } else { const x = B[B.length - 1]; if (c[i].h > x.h) x.h = c[i].h; if (c[i].l < x.l) x.l = c[i].l; x.e = i; } }
  const out = []; // only complete buckets: all but the last
  for (let g = L; g < B.length - 1 - L; g++) for (const side of ['H', 'L']) { const hi = side === 'H', v = hi ? B[g].h : B[g].l; let ok = true; for (let q = g - L; q <= g + L && ok; q++) if (q !== g && (hi ? B[q].h > v : B[q].l < v)) ok = false; if (ok) out.push({ side, price: v, k, w: Q.liqW[k], from: B[g].f, known: B[g + L].e }); }
  return out;
}
export function liqLevels(c, tfMs) {
  const lv = []; for (const k of [1, 4, 16]) lv.push(...aggPivots(c, k, tfMs)); const n = c.length;
  for (const x of lv) { x.sweep = -1; const hi = x.side === 'H'; for (let m = x.known + 1; m < n; m++) if (hi ? c[m].h > x.price : c[m].l < x.price) { x.sweep = m; break; } }
  return lv;
}
export function liqEvents(c, tfMs, lv = liqLevels(c, tfMs), atr = wilderATR(c)) {
  const out = [], by = {};
  for (const x of lv) if (x.sweep > 0) (by[x.side] ||= []).push(x);
  const all = { H: lv.filter(x => x.side === 'H'), L: lv.filter(x => x.side === 'L') };
  for (const side of ['H', 'L']) { const m = {}; for (const x of (by[side] || [])) { const s = x.sweep, tol = Q.liqTol * atr[s - 1]; if (!(tol > 0)) continue; let sc = 0, cnt = 0; for (const y of all[side]) if (y.known <= s - 1 && (y.sweep < 0 || y.sweep >= s) && Math.abs(y.price - x.price) <= tol) { sc += y.w; cnt++; } if (!m[s] || sc > m[s].score) m[s] = { r: s, d: side === 'H' ? -1 : 1, score: sc, n: cnt, level: x.price, from: x.from, k: x.k }; } out.push(...Object.values(m)); }
  out.sort((a, b) => a.r - b.r); return out;
}
export function liqZones(c, tfMs, lv = liqLevels(c, tfMs), atr = wilderATR(c)) { // active clusters now
  const n = c.length, tol = Q.liqTol * atr[n - 1], act = lv.filter(x => x.known <= n - 1 && x.sweep < 0), out = [];
  for (const side of ['H', 'L']) { const a = act.filter(x => x.side === side).sort((p, q) => p.price - q.price); let cur = null; for (const x of a) { if (cur && x.price - cur.hi <= tol) { cur.hi = x.price; cur.items.push(x); } else { cur = { side, lo: x.price, hi: x.price, items: [x] }; out.push(cur); } } }
  for (const z of out) { z.score = z.items.reduce((s, x) => s + x.w, 0); z.since = Math.min(...z.items.map(x => x.from)); z.tfs = [...new Set(z.items.map(x => x.k))].sort((p, q) => p - q); }
  return out;
}
// 5. holder-cost AVWAP
export function hcvPivots(c) {
  const L = Q.hcL, n = c.length, out = [];
  for (let p = L; p < n - L; p++) for (const side of ['H', 'L']) { const hi = side === 'H', v = hi ? c[p].h : c[p].l; let ok = true; for (let q = p - L; q <= p + L && ok; q++) if (q !== p && (hi ? c[q].h > v : c[q].l < v)) ok = false; if (ok) out.push({ side, p, known: p + L }); }
  out.sort((a, b) => a.known - b.known || a.p - b.p); return out;
}
export function hcv(c, piv = hcvPivots(c)) {
  const n = c.length, ev = [];
  for (let a = 0; a < piv.length; a++) { const A = piv[a], end = a + 1 < piv.length ? piv[a + 1].known : n; if (A.known >= n) break; const hi = A.side === 'H'; let pv = 0, vv = 0;
    for (let t = A.p; t < end; t++) { const tp = (c[t].h + c[t].l + c[t].c) / 3; pv += tp * c[t].v; vv += c[t].v; if (t < A.known || t < 1 || !(vv > 0)) continue; const w = pv / vv, w1 = null;
      // previous candle close vs previous AVWAP: recompute from running sums minus current candle
      const pvp = pv - tp * c[t].v, vvp = vv - c[t].v; if (!(vvp > 0)) continue; const wp = pvp / vvp;
      if (!hi && c[t].l <= w && c[t].c > w && c[t - 1].c > wp) ev.push({ r: t, d: 1, anchor: A.p, v: w });
      if (hi && c[t].h >= w && c[t].c < w && c[t - 1].c < wp) ev.push({ r: t, d: -1, anchor: A.p, v: w }); } }
  return dedup(ev);
}
export function hcvNow(c) { const piv = hcvPivots(c), A = piv.filter(x => x.known <= c.length - 1).pop(); if (!A) return null; const av = avwap(c, A.p), v = av.v[c.length - 1]; return { side: A.side, p: A.p, v, line: av.v, up: av.up, dn: av.dn, price: c[c.length - 1].c }; }
// stats
export function analyze2(c, tfMs, opt = {}) {
  const n = c.length; if (n < 300) return null; if (opt.shuffles) P.shuffles = opt.shuffles; const cut = Math.floor(n * P.trainFrac), N = P.N, rnd = mul(P.seed), atr = wilderATR(c);
  const lv = liqLevels(c, tfMs), le = liqEvents(c, tfMs, lv, atr), V = vpad(c), H = hcv(c);
  const te = a => a.filter(e => e.r >= cut).map(e => ({ at: e.r, d: e.d })), liqHi = dedup(le.filter(e => e.score >= Q.liqMin));
  const bucket = (a, b) => { const x = le.filter(e => e.r >= cut && e.score >= a && e.score <= b).map(e => ({ at: e.r, d: e.d })); return summarize(c, x, N, 1, cut, n, mul(P.seed)); };
  return { n, cut, vpad: { events: V.length, per1000: V.length / n * 1000, test: summarize(c, te(V), N, 1, cut, n, rnd) },
    liq: { events: liqHi.length, all: le.length, per1000: liqHi.length / n * 1000, test: summarize(c, te(liqHi), N, 1, cut, n, rnd), buckets: { s1: bucket(1, 1), s2_3: bucket(2, 3), s4p: bucket(4, 1e9) } },
    hcv: { events: H.length, per1000: H.length / n * 1000, test: summarize(c, te(H), N, 1, cut, n, rnd) }, lists: { V, le, H } };
}
