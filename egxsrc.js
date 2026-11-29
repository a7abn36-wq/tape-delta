// EGX (Egyptian Exchange) tab data. DELAYED about 15 min, informational only, NOT PROVEN for trading.
// Provider layer is swappable: PROVIDERS.scanner (TradingView scanner, read from the browser) and PROVIDERS.proxyDaily (optional Worker for Yahoo daily).
// Swap to a licensed feed (EGID) later by adding a provider here; nothing else in the app changes.
// Intraday candles are BUILT HERE from price snapshots taken every 60s while the app is open during the session (they grow from the first day). They are PARTIAL: sampled, wicks can be missing.
const SCAN = 'https://scanner.tradingview.com/egypt/scan', DB = 'bw_egx', DELAY = 900e3, KEYP = 'bw_egx_proxy';
export const EGX_TOP = ['EGX30', 'COMI', 'ETEL', 'TMGH', 'EAST', 'HRHO', 'SWDY', 'ABUK', 'ORWE', 'EKHO', 'EFIH', 'FWRY', 'PHDC', 'MFPC', 'JUFO', 'ORAS', 'CLHO', 'ESRS', 'AMOC', 'SKPC', 'ADIB', 'CIEB', 'EGAL', 'TALM', 'OCDI', 'EMFD'];
export const egxId = n => 'EGX:' + n;
const IV = { '1m': 60e3, '5m': 300e3, '15m': 900e3, '30m': 1800e3, '1h': 3600e3, '4h': 14400e3, '1d': 864e5 };
const OLD_PROXY = 'https://egx-proxy.me6234946.workers.dev'; // legacy host only (github.io), removed after the move
export const DEFAULT_PROXY = (typeof location !== 'undefined' && /github\.io$/.test(location.hostname)) ? OLD_PROXY : '/api'; // same-origin API on the new host
export const getKey = () => { try { return localStorage.getItem('bw_key') || ''; } catch { return ''; } };
export const setKey = k => { try { k ? localStorage.setItem('bw_key', k.trim()) : localStorage.removeItem('bw_key'); } catch {} };
const hdr = base => (base.startsWith('/') && getKey()) ? { 'X-BW-Key': getKey() } : {};
export async function checkKey() { const base = getProxy(); if (!base.startsWith('/')) return { ok: 1, legacy: 1 }; try { const r = await fetch(base + '/auth', { headers: hdr(base), cache: 'no-store' }); const j = await r.json().catch(() => ({})); return r.ok ? j : { ok: 0, status: r.status }; } catch { return { ok: 0, status: 0 }; } }
export const getProxy = () => { try { const v = localStorage.getItem(KEYP); return v === 'off' ? '' : (v || DEFAULT_PROXY); } catch { return DEFAULT_PROXY; } };
export const setProxy = u => { try { u ? localStorage.setItem(KEYP, u.replace(/\/+$/, '')) : localStorage.setItem(KEYP, 'off'); } catch {} };
// ---- Cairo session (Sun-Thu 10:00 to 14:20; Cairo is UTC+2 in winter, UTC+3 in summer, so use Intl) ----
export function cairoParts(ms = Date.now()) { const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms)); const o = {}; for (const p of f) o[p.type] = p.value; return { wd: o.weekday, h: +o.hour % 24, m: +o.minute, day: `${o.year}-${o.month}-${o.day}` }; }
export function sessionOpen(ms = Date.now()) { const p = cairoParts(ms); if (p.wd === 'Fri' || p.wd === 'Sat') return false; const t = p.h * 60 + p.m; return t >= 10 * 60 && t <= 14 * 60 + 20; }
// ---- provider: TradingView scanner (1 request, all stocks, today's OHLCV, ~15 min delayed) ----
export class EgxErr extends Error { constructor(code, msg) { super(msg); this.code = code; } }
async function apiSnapshot(base) {
  let r; try { r = await fetch(base + '/egx/latest', { headers: hdr(base), cache: 'no-store' }); } catch (e) { throw new EgxErr('net', e.message || 'network'); }
  if (r.status === 401) throw new EgxErr(401, 'key'); if (r.status === 429) throw new EgxErr(429, 'rate limit'); if (!r.ok) throw new EgxErr(r.status, 'HTTP ' + r.status);
  const j = await r.json(); if (!j || !j.d) throw new EgxErr('bad', 'no snapshot collected yet'); const m = {}; for (const n in j.d) { const x = j.d[n]; m[n] = { c: +x[0], v: +x[1] || 0, h: +x[2], l: +x[3], o: +x[4], desc: x[5], mode: 'delayed_streaming_900', type: x[6] }; } Store.apiT = j.t; return m;
}
export const PROVIDERS = {
  scanner: {
    label: 'TradingView scanner (delayed ~15 min, personal use)',
    async snapshot() {
      const base = getProxy(); if (base.startsWith('/')) return apiSnapshot(base);
      let r; try { r = await fetch(SCAN, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ columns: ['name', 'close', 'open', 'high', 'low', 'volume', 'description', 'update_mode', 'type'], range: [0, 400], sort: { sortBy: 'volume', sortOrder: 'desc' } }), cache: 'no-store', credentials: 'omit' }); } catch (e) { throw new EgxErr('net', e.message || 'network'); }
      if (r.status === 429) throw new EgxErr(429, 'rate limit'); if (!r.ok) throw new EgxErr(r.status, 'HTTP ' + r.status);
      const j = await r.json(); if (!j || !Array.isArray(j.data)) throw new EgxErr('bad', 'bad reply');
      const m = {}; for (const x of j.data) { const d = x.d; if (!d || d[1] == null) continue; m[d[0]] = { c: +d[1], o: +d[2], h: +d[3], l: +d[4], v: +d[5] || 0, desc: d[6], mode: d[7], type: d[8] }; } return m;
    }
  },
  proxyDaily: { // optional: Yahoo daily candles through a Worker the user deploys. Disabled unless a proxy URL is set. Yahoo's price meta field is WRONG for EGX, only candles are used.
    label: 'Yahoo daily via your Worker (grey: Yahoo terms)',
    available: () => !!getProxy(),
    async daily(name, range = '10y', iv = '1d') {
      const base = getProxy(); if (!base) throw new EgxErr('noproxy', 'no proxy');
      const r = await fetch(`${base}/yahoo?symbol=${encodeURIComponent(name === 'EGX30' ? '^CASE30' : name + '.CA')}&interval=${iv}&range=${range}`, { cache: 'no-store', headers: hdr(base) }); if (r.status === 401) throw new EgxErr(401, 'key'); if (!r.ok) throw new EgxErr(r.status, 'HTTP ' + r.status);
      const j = await r.json(), d = j.chart && j.chart.result && j.chart.result[0]; if (!d) throw new EgxErr('bad', 'no result');
      const q = d.indicators.quote[0], out = []; (d.timestamp || []).forEach((t, i) => { if (q.close[i] != null && q.open[i] != null) out.push({ t: iv === '1d' ? Math.floor(t / 86400) * 864e5 : t * 1000, o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i], v: q.volume[i] || 0, bv: 0, sv: 0, d: 0, n: 0 }); }); return out;
    }
  }
};
// ---- storage: one IndexedDB record per Cairo day: [[t, {NAME:[c,v,h,l,o]}], ...] ----
function idb() { return new Promise(res => { try { const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore('d'); q.onsuccess = () => res(q.result); q.onerror = () => res(null); } catch { res(null); } }); }
const idbAll = async () => { const d = await idb(); if (!d) return {}; return new Promise(r => { try { const o = {}, q = d.transaction('d').objectStore('d').openCursor(); q.onsuccess = e => { const c = e.target.result; if (c) { o[c.key] = c.value; c.continue(); } else r(o); }; q.onerror = () => r(o); } catch { r({}); } }); };
const idbPut = async (k, v) => { const d = await idb(); if (!d) return; try { d.transaction('d', 'readwrite').objectStore('d').put(v, k); } catch {} };
export async function egxClear() { const d = await idb(); if (d) try { d.transaction('d', 'readwrite').objectStore('d').clear(); } catch {} Store.days = {}; Store.eod = {}; Store.loaded = true; }
export const Store = { days: {}, eod: {}, loaded: false, last: null, err: null, names: [], desc: {}, saved: 0, polls: 0 };
export async function egxLoad() { if (Store.loaded) return; const all = await idbAll(); Store.days = {}; Store.eod = {}; for (const k in all) { if (k.startsWith('eod:')) Store.eod[k.slice(4)] = all[k]; else Store.days[k] = all[k]; } Store.loaded = true; }
export async function egxPoll(force) {
  await egxLoad(); const open = sessionOpen(); if (!force && !open) return false;
  let m; try { m = await PROVIDERS.scanner.snapshot(); Store.err = null; } catch (e) { Store.err = e; throw e; }
  const t = Date.now(), cp = cairoParts(t), day = cp.day, snap = {};
  if (!open) { // outside session: keep only an end-of-day snapshot (daily candle). Skipped on holidays (identical to the previous saved day) and on Fri/Sat.
    for (const n in m) { snap[n] = [m[n].c, m[n].v, m[n].h, m[n].l, m[n].o]; Store.desc[n] = m[n].desc; } Store.names = Object.keys(m); Store.last = t;
    const tm = cp.h * 60 + cp.m; if (cp.wd === 'Fri' || cp.wd === 'Sat' || tm < 10 * 60) return false;
    const keys = Object.keys(Store.eod).sort().filter(k => k < day), pr = keys.length ? Store.eod[keys[keys.length - 1]] : null; if (pr && ['COMI', 'ETEL', 'EAST'].every(k => !snap[k] || (pr[k] && pr[k][0] === snap[k][0] && pr[k][1] === snap[k][1] && pr[k][2] === snap[k][2]))) return false;
    Store.eod[day] = snap; idbPut('eod:' + day, snap); return true; }
   Store.names = Object.keys(m);
  for (const n in m) { snap[n] = [m[n].c, m[n].v, m[n].h, m[n].l, m[n].o]; Store.desc[n] = m[n].desc; }
  const D = Store.days[day] || (Store.days[day] = []); const prev = D[D.length - 1]; D.push([t, snap]); Store.last = t; Store.polls++;
  if (D.length % 5 === 1 || force) { idbPut(day, D); Store.saved = t; } return true;
}
// ---- candles from snapshots ----
export function localCandles(name, tf) {
  const ms = IV[tf]; if (!ms) return []; const out = [], days = Object.keys(Store.days).sort();
  if (tf === '1d') { const seen = new Set(); for (const dk of Object.keys(Store.eod).sort()) { const x = Store.eod[dk][name]; if (x) { out.push({ t: Date.parse(dk + 'T00:00:00Z'), o: x[4], h: x[2], l: x[3], c: x[0], v: x[1], bv: 0, sv: 0, d: 0, n: 0 }); seen.add(dk); } } for (const dk of days) { if (seen.has(dk)) continue; const D = Store.days[dk]; let o, h = -1e18, l = 1e18, c, v = 0, tt; for (const [t, s] of D) { const x = s[name]; if (!x) continue; tt = tt || t; o = x[4]; h = Math.max(h, x[2], x[0]); l = Math.min(l, x[3], x[0]); c = x[0]; v = Math.max(v, x[1]); } if (c != null) out.push({ t: Date.parse(dk + 'T00:00:00Z'), o, h, l, c, v, bv: 0, sv: 0, d: 0, n: 0 }); } return out.sort((a, b) => a.t - b.t); }
  for (const dk of days) { let cur = null, pv = null; for (const [t0, s] of Store.days[dk]) { const x = s[name]; if (!x) continue; const t = t0 - DELAY, b = Math.floor(t / ms) * ms; const dv = pv == null ? 0 : Math.max(0, x[1] - pv); pv = x[1];
      if (!cur || cur.t !== b) { if (cur) out.push(cur); cur = { t: b, o: x[0], h: x[0], l: x[0], c: x[0], v: dv, bv: 0, sv: 0, d: 0, n: 1 }; }
      else { cur.h = Math.max(cur.h, x[0]); cur.l = Math.min(cur.l, x[0]); cur.c = x[0]; cur.v += dv; cur.n++; } }
    if (cur) out.push(cur); }
  return out;
}
const YI = { '15m': ['15m', '60d'], '1h': ['60m', '2y'] };
async function kvMerge(name) { // collector snapshots from the Worker KV (REAL scanner data, ~15m delayed), merged in memory only
  const base = getProxy(); const K = Store.kvAt || (Store.kvAt = {}); if (!base || name === 'EGX30' || K[name] && Date.now() - K[name] < 120e3) return; K[name] = Date.now();
  const ds = []; for (let i = 0; i < 5; i++) ds.push(cairoParts(Date.now() - i * 864e5).day);
  await Promise.all(ds.map(async d => { try { const r = await fetch(base + '/egx/day?d=' + d + '&n=' + encodeURIComponent(name), { cache: 'no-store', headers: hdr(base) }); if (!r.ok) return; const j = await r.json();
    if (j.snaps && j.snaps.length) { const seen = new Set((Store.days[d] || []).map(x => x[0])), add = []; for (const sn of j.snaps) { if (seen.has(sn.t)) continue; const o = {}; for (const k in sn.d) { const x = sn.d[k]; o[k] = [x[0], x[1], x[0], x[0], x[0]]; } add.push([sn.t, o]); } if (add.length) Store.days[d] = (Store.days[d] || []).concat(add).sort((a, b) => a[0] - b[0]); }
    if (j.eod && j.eod.d && !Store.eod[d]) Store.eod[d] = j.eod.d; } catch {} }));
}
export async function egxKlines(sym, tf, limit, endTime) {
  const name = sym.replace(/^EGX:/, ''); await egxLoad(); let c = []; try { await kvMerge(name); } catch {}
  if (name === 'EGX30') { // Yahoo ^CASE30 returns ONE daily candle only, so 4h/1d/1w are DERIVED by aggregating Yahoo 1h (about 2 years)
    if (!PROVIDERS.proxyDaily.available()) return [];
    try { const Y = { '1m': ['1m', '5d'], '5m': ['5m', '60d'], '15m': ['15m', '60d'], '30m': ['30m', '60d'], '1h': ['60m', '2y'] }, A = { '4h': 14400e3, '1d': 864e5, '1w': 7 * 864e5 };
      if (Y[tf]) c = await PROVIDERS.proxyDaily.daily(name, Y[tf][1], Y[tf][0]);
      else if (A[tf]) { const h = await PROVIDERS.proxyDaily.daily(name, '2y', '60m'), M = new Map(); for (const x of h) { const d = Math.floor(x.t / 864e5), b = tf === '1d' ? d * 864e5 : tf === '1w' ? (d - ((d + 4) % 7)) * 864e5 : Math.floor((x.t - 8 * 36e5) / A[tf]) * A[tf] + 8 * 36e5; const y = M.get(b); if (!y) M.set(b, { t: b, o: x.o, h: x.h, l: x.l, c: x.c, v: x.v, bv: 0, sv: 0, d: 0, n: 1 }); else { y.h = Math.max(y.h, x.h); y.l = Math.min(y.l, x.l); y.c = x.c; y.v += x.v; y.n++; } } c = [...M.values()].sort((a, b) => a.t - b.t); } } catch (e) { if (e && e.code === 401) throw e; c = []; }
    if (endTime) c = c.filter(x => x.t <= endTime); return c.slice(-limit); }
  if (tf === '1d' && PROVIDERS.proxyDaily.available()) { try { c = await PROVIDERS.proxyDaily.daily(name); } catch (e) { if (e.code === 401) throw e; c = []; } const loc = localCandles(name, '1d'); const mp = new Map(c.map(x => [x.t, x])); for (const x of loc) mp.set(x.t, x); c = [...mp.values()].sort((a, b) => a.t - b.t); }
  else c = localCandles(name, tf);
  if (endTime) c = c.filter(x => x.t <= endTime); return c.slice(-limit);
}
export const egxMsg = (e, ar) => { const c = e && e.code; if (c === 401) return ar ? 'محتاج مفتاح وصول لبيانات EGX. اضغط EGX وحط المفتاح اللي Mo ادهولك.' : 'EGX data needs an access key. Tap EGX and enter the key you were given.'; if (c === 429) return ar ? 'الماسح رد 429: بطّأنا الطلبات. استنى شوية.' : 'Scanner said 429: slowing down. Wait a bit.'; if (c === 'net') return ar ? 'مفيش اتصال بمصدر EGX: ' + e.message : 'Cannot reach the EGX source: ' + e.message; return (ar ? 'مصدر EGX: ' : 'EGX source: ') + (e && e.message || '?'); };
