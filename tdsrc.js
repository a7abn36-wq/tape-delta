// Twelve Data: optional PRIVATE-KEY candle source (gold spot XAU/USD, EUR/USD). Key is entered by the user in the app.
// Key: session only by default, localStorage only if "remember". Sent ONLY to api.twelvedata.com. Never in the repo.
// Free plan: 8 credits/min, 800/day, personal use only. No volume on forex/spot gold: v/bv/sv/d are 0 and flow layers are hidden.
const KEY_N = 'bw_td_key', CRED_N = 'bw_td_cred', REST = 'https://api.twelvedata.com';
export const TD_SYMS = { XAUUSD_TD: 'XAU/USD', EURUSD_TD: 'EUR/USD' };
export const TD_CAP = 700, TD_DAILY = 800;
const IV = { '1m': '1min', '5m': '5min', '15m': '15min', '30m': '30min', '1h': '1h', '4h': '4h', '1d': '1day', '1w': '1week', '1M': '1month' };
const MS = { '1m': 60e3, '5m': 300e3, '15m': 900e3, '30m': 1800e3, '1h': 3600e3, '4h': 14400e3, '1d': 864e5, '1w': 6048e5, '1M': 2592e6 };
export const tdPollMs = tf => tf === '1m' ? 60e3 : tf === '5m' ? 90e3 : 120e3;
export function tdGetKey() { try { return sessionStorage.getItem(KEY_N) || localStorage.getItem(KEY_N) || ''; } catch { return ''; } }
export function tdSetKey(k, remember) { try { sessionStorage.removeItem(KEY_N); localStorage.removeItem(KEY_N); if (k) (remember ? localStorage : sessionStorage).setItem(KEY_N, k.trim()); } catch {} }
export function tdRemembered() { try { return !!localStorage.getItem(KEY_N); } catch { return false; } }
const day = () => new Date().toISOString().slice(0, 10);
export function tdUsed() { try { const c = JSON.parse(localStorage.getItem(CRED_N) || '{}'); return c.d === day() ? c.n | 0 : 0; } catch { return 0; } }
function bump() { try { localStorage.setItem(CRED_N, JSON.stringify({ d: day(), n: tdUsed() + 1 })); } catch {} }
export function tdBudgetOk() { return tdUsed() < TD_CAP; }
export function tdUsable() { return !!tdGetKey() && tdBudgetOk(); }
const parse = v => ({ t: Date.parse(v.datetime.replace(' ', 'T') + (v.datetime.length <= 10 ? 'T00:00:00Z' : 'Z')), o: +v.open, h: +v.high, l: +v.low, c: +v.close, v: 0, bv: 0, sv: 0, d: 0, n: 0 });
const pad = n => String(n).padStart(2, '0'); const fmtD = ms => { const d = new Date(ms); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`; };
export class TdErr extends Error { constructor(code, msg) { super(msg); this.code = code; } }
let LASTERR = null; export const tdLastErr = () => LASTERR;
async function call(sym, tf, size, endTime) {
  const key = tdGetKey(); if (!key) throw new TdErr('nokey', 'no key'); if (!tdBudgetOk()) throw new TdErr('budget', 'daily budget reached');
  let u = `${REST}/time_series?symbol=${encodeURIComponent(TD_SYMS[sym] || sym)}&interval=${IV[tf]}&outputsize=${Math.min(5000, size)}&order=ASC&timezone=UTC&apikey=${encodeURIComponent(key)}`;
  if (endTime) u += `&end_date=${encodeURIComponent(fmtD(endTime))}`;
  bump(); const ac = new AbortController(), to = setTimeout(() => ac.abort(), 12000);
  try {
    const r = await fetch(u, { signal: ac.signal, cache: 'no-store', credentials: 'omit' }); let j; try { j = await r.json(); } catch { throw new TdErr('bad', 'bad response (HTTP ' + r.status + ')'); }
    if (j.status === 'error' || j.code >= 400) { const e = new TdErr(j.code || r.status, String(j.message || 'error').replace(/apikey=[^\s&]+/gi, 'apikey=***')); LASTERR = e; throw e; }
    if (!Array.isArray(j.values)) throw new TdErr('bad', 'no values'); LASTERR = null;
    return j.values.map(parse).filter(c => isFinite(c.t) && isFinite(c.c)).sort((a, b) => a.t - b.t);
  } catch (e) { if (e instanceof TdErr) throw e; throw new TdErr('net', e.name === 'AbortError' ? 'timeout' : (e.message || 'network')); } finally { clearTimeout(to); }
}
// ---- cache: memory + IndexedDB, only the missing tail is fetched ----
const mem = new Map(), ttl = new Map();
function idb() { return new Promise(res => { try { const q = indexedDB.open('bw_td', 1); q.onupgradeneeded = () => q.result.createObjectStore('c'); q.onsuccess = () => res(q.result); q.onerror = () => res(null); } catch { res(null); } }); }
async function idbGet(k) { const d = await idb(); if (!d) return null; return new Promise(r => { try { const q = d.transaction('c').objectStore('c').get(k); q.onsuccess = () => r(q.result || null); q.onerror = () => r(null); } catch { r(null); } }); }
async function idbPut(k, v) { const d = await idb(); if (!d) return; try { d.transaction('c', 'readwrite').objectStore('c').put(v, k); } catch {} }
export async function tdClearCache() { mem.clear(); ttl.clear(); const d = await idb(); if (d) try { d.transaction('c', 'readwrite').objectStore('c').clear(); } catch {} }
const merge = (a, b) => { const m = new Map(a.map(c => [c.t, c])); for (const c of b) m.set(c.t, c); return [...m.values()].sort((x, y) => x.t - y.t).slice(-6000); };
export async function tdKlines(sym, tf, limit, endTime) {
  if (!IV[tf]) return [];
  if (endTime) return call(sym, tf, limit, endTime); // paging back, not cached
  const k = sym + '|' + tf;
  if (limit < 200) { const h = ttl.get(k); if (h && Date.now() - h.at < 30 * 60e3) return h.v.slice(-limit); const v = await call(sym, tf, limit); ttl.set(k, { at: Date.now(), v }); return v; } // levels: 30 min memo
  let c = mem.get(k) || await idbGet(k);
  if (c && c.length) {
    const miss = Math.ceil((Date.now() - c[c.length - 1].t) / MS[tf]) + 2;
    if (miss <= 4000) { const tail = await call(sym, tf, Math.max(2, miss)); c = merge(c, tail); mem.set(k, c); idbPut(k, c); return c.slice(-limit); }
  }
  const v = await call(sym, tf, Math.max(limit, 800)); mem.set(k, v); idbPut(k, v); return v.slice(-limit);
}
export async function tdTail(sym, tf) { const k = sym + '|' + tf; const tail = await call(sym, tf, 2); const c = merge(mem.get(k) || [], tail); mem.set(k, c); return tail; }
export function tdMsg(e, ar) {
  const c = e && e.code;
  if (c === 'nokey') return ar ? 'مفيش مفتاح Twelve Data. حطه من زرار TD.' : 'No Twelve Data key. Add it from the TD button.';
  if (c === 'budget') return ar ? 'خلص حد اليوم (700 من 800). رجعنا لبديل Binance لحد بكرة.' : 'Daily budget reached (700 of 800). Back on the Binance proxy until tomorrow.';
  if (c == 429) return ar ? 'Twelve Data قال 429: عدّيت الحد (8 في الدقيقة أو 800 في اليوم). استنى شوية، مفيش بيانات اتجابت.' : 'Twelve Data said 429: rate limit hit (8/min or 800/day). Wait a bit; no data was fetched.';
  if (c == 401 || c == 403) return ar ? 'المفتاح مرفوض (401/403). راجع المفتاح.' : 'Key rejected (401/403). Check the key.';
  if (c === 'net' || c === 'bad') return ar ? 'مشكلة شبكة أو رد غلط من Twelve Data: ' + e.message : 'Network or bad reply from Twelve Data: ' + e.message;
  return (ar ? 'Twelve Data: ' : 'Twelve Data: ') + (e && e.message || '?');
}
