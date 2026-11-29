// Deep history for Binance gold (PAXGUSDT spot, XAUUSDT perp). Pages klines backward 1000 per request, caches in IndexedDB, progressive.
// REAL candles from Binance (the proxy, not spot XAU). Only the missing gap since the last visit is fetched next time.
import { fetchKlines, fetchKlinesFrom, TFS } from './data.js';
export const DEEP_TARGET = { '1m': 30000, '5m': 40000, '15m': 50000, '30m': 50000, '1h': 60000, '4h': 30000, '1d': 5000, '1w': 1000 };
const DB = 'bw_hist';
function idb() { return new Promise(res => { try { const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore('c'); q.onsuccess = () => res(q.result); q.onerror = () => res(null); } catch { res(null); } }); }
async function idbGet(k) { const d = await idb(); if (!d) return null; return new Promise(r => { try { const q = d.transaction('c').objectStore('c').get(k); q.onsuccess = () => r(q.result || null); q.onerror = () => r(null); } catch { r(null); } }); }
async function idbPut(k, v) { const d = await idb(); if (!d) return false; return new Promise(r => { try { const t = d.transaction('c', 'readwrite'); t.objectStore('c').put(v, k); t.oncomplete = () => r(true); t.onerror = () => r(false); } catch { r(false); } }); }
export async function deepClear() { const d = await idb(); if (d) try { d.transaction('c', 'readwrite').objectStore('c').clear(); } catch {} }
export const deepOn = () => { try { return localStorage.getItem('bw_deep') !== '0'; } catch { return true; } };
export const deepSet = v => { try { localStorage.setItem('bw_deep', v ? '1' : '0'); } catch {} };
const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function deepRun(app, gen) {
  const sym = app.state.symbol, tf = app.state.tf, src = app.src, ms = TFS[tf], target = DEEP_TARGET[tf] || 5000; if (!src || !ms) return;
  const key = sym + '|' + tf + '|' + src.key, same = () => gen === app.gen && app.state.symbol === sym && app.state.tf === tf && !app.replay;
  const D = app.deep = { key, n: app.candles.length, state: 'run', t0: Date.now(), pages: 0, fromCache: 0, target }; app.deepChip();
  const prepend = k => { if (!k.length || !same()) return; app.candles = k.concat(app.candles); app.chart.view.right += k.length; app.chart.cache = {}; D.n = app.candles.length; app.deepChip(); app.chart.invalidate(); };
  const heavy = () => { if (!same()) return; app.checkData(); app.recomputeICT(true); app.chart.invalidate(); };
  try {
    const cache = await idbGet(key);
    if (cache && cache.length && same()) {
      const oldest = app.candles[0].t, last = cache[cache.length - 1].t; let merged = new Map(cache.map(c => [c.t, c]));
      if (last < oldest - ms) { let from = last, p = 0; while (from < oldest && p++ < 40 && same()) { const k = await fetchKlinesFrom(src, sym, tf, from, 1000); if (!k.length) break; for (const c of k) merged.set(c.t, c); from = k[k.length - 1].t + 1; if (k.length < 1000) break; } }
      const arr = [...merged.values()].sort((a, b) => a.t - b.t).filter(c => c.t < oldest), ok = arr.length && oldest - arr[arr.length - 1].t <= 2 * ms;
      if (ok) { D.fromCache = arr.length; prepend(arr); }
    }
    let pg = 0;
    while (same() && D.state === 'run' && app.candles.length < target) {
      const k = await fetchKlines(src, sym, tf, 1000, app.candles[0].t - 1); if (!k.length) { D.state = 'end'; break; } prepend(k); D.pages++;
      if (++pg % 10 === 0) { heavy(); idbPut(key, app.candles.slice()); } if (k.length < 1000) { D.state = 'end'; break; } await sleep(120);
    }
    if (D.state === 'run') D.state = app.candles.length >= target ? 'done' : 'end';
  } catch (e) { D.state = 'err'; D.err = e.message; }
  if (same()) { heavy(); await idbPut(key, app.candles.slice()); } D.ms = Date.now() - D.t0; app.deepChip();
}
