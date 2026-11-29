// Black Wolf AI: bring-your-own-key AI assistant that sees the chart and operates the platform through tools.
// The key is kept for the session only unless the user ticks Remember (then localStorage). It is sent only to its own provider. Never in the repo.
// Providers listed here answered a browser CORS preflight from github.io when checked (see PROVIDERS note).
import { backtest, stats as btStats } from './backtest.js';
import { TFS } from './data.js';
import { isAr } from './i18n.js';
import { ensureAstro } from './ov.js';

export const PROVIDERS = {
  gemini: { name: 'Google Gemini', base: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.0-flash', free: true },
  groq: { name: 'Groq', base: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile', free: true },
  openrouter: { name: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: 'meta-llama/llama-3.3-70b-instruct:free', free: true },
  mistral: { name: 'Mistral', base: 'https://api.mistral.ai/v1', model: 'mistral-small-latest', free: true },
  cerebras: { name: 'Cerebras', base: 'https://api.cerebras.ai/v1', model: 'llama-3.3-70b', free: true },
  openai: { name: 'OpenAI', base: 'https://api.openai.com/v1', model: 'gpt-4o-mini', free: false },
  deepseek: { name: 'DeepSeek', base: 'https://api.deepseek.com', model: 'deepseek-chat', free: false },
  custom: { name: 'Custom (OpenAI-compatible URL)', base: '', model: '', free: false },
  mock: { name: 'Mock (offline test, no key)', base: '', model: 'mock', free: true },
};
export const SKILLS = { rules: 'always loaded', markets_basics: 'how markets and candles work', orderflow: 'delta, CVD, absorption, footprint', ict_smc: 'ICT / SMC layers', wolf_sk: 'Wolf SK sequence', gann: 'Gann fan, box, Square of 9, wheel', astro: 'planetary lines', algo_regime: 'regime ribbon, volatility strip', testing_honesty: 'how to test a claim', platform: 'layer keys and how to operate' };
const LAYERS = ['ict', 'ema9', 'ema21', 'ema50', 'ema200', 'vwap', 'delta', 'cvd', 'scvd', 'rsi', 'avwapAuto', 'liq', 'flowsig', 'absGate', 'cvdDiv', 'absorb', 'dDiv', 'bwg', 'wsk', 'vp', 'regime', 'wyckoff', 'ibor', 'bubbles', 'ovRegime', 'ovVol', 'gFan', 'gSq', 'gSo9', 'gWheel', 'astro'];
const KEYP = 'bw_ai_key_', skillCache = {};
// Keys are session-only by default (sessionStorage: gone when the tab or app closes). localStorage only if the user ticks "Remember".
const sget = (s, k) => { try { return s.getItem(k) || ''; } catch { return ''; } };
export const getKey = p => sget(sessionStorage, KEYP + p) || sget(localStorage, KEYP + p);
export const keyWhere = p => sget(localStorage, KEYP + p) ? 'device' : sget(sessionStorage, KEYP + p) ? 'session' : '';
export const setKey = (p, k, remember) => { try { sessionStorage.removeItem(KEYP + p); localStorage.removeItem(KEYP + p); if (k) (remember ? localStorage : sessionStorage).setItem(KEYP + p, k); } catch { } };

async function skill(name) { if (!SKILLS[name]) return 'Unknown skill. Available: ' + Object.keys(SKILLS).join(', '); if (!skillCache[name]) { const r = await fetch('./skills/' + name + '.md'); skillCache[name] = r.ok ? await r.text() : 'skill file not found'; } return skillCache[name]; }

// ---------- tools ----------
export const TOOLS = [
  ['get_chart_state', 'Current symbol, timeframe, replay flag, last price, ATR, active layers, regime, Gann anchor, nearby levels. Call before commenting on the chart.', {}],
  ['get_candles', 'Last n visible candles as [time_iso,open,high,low,close,volume] (n up to 60, default 20). In Replay only candles up to the cursor.', { n: { type: 'integer' } }],
  ['get_levels', 'Key price levels now: previous day/week high-low, day/week/month open, ICT zones (OB, FVG, liquidity) and Square of 9 levels around the Gann anchor.', {}],
  ['get_measured_stats', 'Measurements of the Gann wheel (per-angle bounce rates vs shifted-level baseline) and astro touch test. Turn the layer on first. Returns null fields if the layer is off.', {}],
  ['run_backtest', 'Run the ICT sweep+CHoCH backtest on the loaded visible candles with fees. Returns trades, win rate, avg R, profit factor, drawdown. In-sample, NOT PROVEN.', { rr: { type: 'number' }, fee: { type: 'number' } }],
  ['set_symbol', 'Change the chart symbol to a Binance USDT pair, e.g. PAXGUSDT.', { symbol: { type: 'string' } }, ['symbol']],
  ['set_timeframe', 'Change timeframe: ' + Object.keys(TFS).join(', '), { tf: { type: 'string' } }, ['tf']],
  ['set_layer', 'Turn a chart layer on or off. Keys: ' + LAYERS.join(', '), { layer: { type: 'string' }, on: { type: 'boolean' } }, ['layer', 'on']],
  ['draw_hline', 'Draw a horizontal line at a price (cyan, tagged AI).', { price: { type: 'number' } }, ['price']],
  ['draw_text', 'Draw a short text label at a price on the last candle.', { price: { type: 'number' }, text: { type: 'string' } }, ['price', 'text']],
  ['clear_ai_drawings', 'Remove the lines and labels Black Wolf AI drew on this symbol.', {}],
  ['read_skill', 'Load a skill (instructions) by name: ' + Object.keys(SKILLS).join(', '), { name: { type: 'string' } }, ['name']],
].map(([name, description, properties, required]) => ({ type: 'function', function: { name, description, parameters: { type: 'object', properties, required: required || [] } } }));

const r4 = v => v == null || !isFinite(v) ? null : +(+v).toPrecision(7);
export async function runTool(app, name, a) {
  a = a || {}; const ch = app.chart, c = app.visibleCandles(), s = app.state;
  if (name === 'read_skill') return await skill(a.name);
  if (name === 'get_chart_state') { const lc = c[c.length - 1]; const R = ch._ga; return { symbol: s.symbol, timeframe: s.tf, replay: !!app.replay, candles_loaded: app.candles.length, candles_visible: c.length, last: lc ? { time: new Date(lc.t).toISOString(), o: r4(lc.o), h: r4(lc.h), l: r4(lc.l), c: r4(lc.c) } : null, layers_on: LAYERS.filter(k => s.ind[k]), gann_anchor: R ? { type: R.a.type === 'L' ? 'swing low' : 'swing high', price: r4(R.a.p), previous_swing: r4(R.o.p), bars_between: R.a.i - R.o.i } : null, regime: app.regimeTag && app.regimeTag() ? app.regimeTag().text : null, note: 'Values from candles on screen. Labels: REAL/DERIVED. Nothing here is a forecast.' }; }
  if (name === 'get_candles') { const n = Math.max(1, Math.min(60, a.n | 0 || 20)); return c.slice(-n).map(x => [new Date(x.t).toISOString().slice(0, 16), r4(x.o), r4(x.h), r4(x.l), r4(x.c), r4(x.v)]); }
  if (name === 'get_levels') { const L = app.levels || {}, I = app.ict, out = { previous_day_high: r4(L.pdh), previous_day_low: r4(L.pdl), day_open: r4(L.dOpen), week_open: r4(L.wOpen), prev_week_high: r4(L.pwh), prev_week_low: r4(L.pwl), month_open: r4(L.mOpen), note: 'In Replay the previous-day/week values use real current values (known lookahead).' };
    if (I) { out.order_blocks = (I.ob || []).slice(-4).map(o => ({ dir: o.dir, lo: r4(o.lo), hi: r4(o.hi) })); out.fvg = (I.fvg || []).slice(-4).map(o => ({ dir: o.dir, lo: r4(o.lo), hi: r4(o.hi) })); out.liquidity = (I.liq || []).slice(-6).map(o => ({ kind: o.kind, price: r4(o.p) })); }
    const R = ch._ga; if (R && R.a.p > 0) { const sa = Math.sqrt(R.a.p); out.square_of_9_from_anchor = [-4, -2, -1, 1, 2, 4].map(k => ({ degrees: k * 45, price: r4((sa + k / 4) ** 2) })); } return out; }
  if (name === 'get_measured_stats') { const T = ch._ts, W = ch._ls; return { astro_touch_test: T ? { bars: T.bars, touches: T.touches, real_bounce_rate: r4(T.real), shifted_mean: r4(T.mean), shifted_sd: r4(T.sd), shifts: T.shifts, N_bars: T.N, verdict: Math.abs(T.real - T.mean) <= 2 * T.sd ? 'inside the noise: no evidence' : 'outside noise but one window, not proof' } : null, gann_wheel_angles: W ? { bars: W.bars, anchors: W.anchors, touches: W.tot, best_of_8_shifted_ceiling: r4(W.p95), any_angle_strong: W.strong, rows: W.rows.map(r => ({ angle: r.ang, n: r.n, bounces: r.b, rate: r4(r.rate), shifted_mean: r4(r.mean), shifted_sd: r4(r.sd) })) } : null, how: 'bounce = 1xATR away from the level within 6 candles before breaking it. Shifted = same levels moved randomly. NOT PROVEN.' }; }
  if (name === 'run_backtest') { if (c.length < 200) return { error: 'need at least 200 candles' }; const o = {}; if (a.rr > 0) o.rr = +a.rr; if (a.fee >= 0 && a.fee != null) o.fee = +a.fee; const B = backtest(c, o), S = btStats(B.trades); return { candles: c.length, options: B.o, trades: S.n, win_rate: r4(S.win), avg_R: r4(S.avgR), total_R: r4(S.total), profit_factor: r4(S.pf), max_drawdown_R: r4(S.dd), note: 'In-sample on the loaded candles, one variant, no multiple-test correction. NOT PROVEN. Our full 180-variant ICT test passed 0.' }; }
  if (name === 'set_symbol') { const sym = String(a.symbol || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), el = document.querySelector('#sym'), ok = el && [...el.options].some(o => o.value === sym); if (!ok) return { error: 'symbol not in the list: ' + sym + '. Ask the user to add it with the search entry.' }; el.value = sym; el.dispatchEvent(new Event('change')); return { ok: true, symbol: sym }; }
  if (name === 'set_timeframe') { const b = document.querySelector('#tfs [data-tf="' + a.tf + '"]'); if (!b) return { error: 'unknown timeframe, use: ' + Object.keys(TFS).join(', ') }; b.click(); return { ok: true, timeframe: a.tf }; }
  if (name === 'set_layer') { if (!LAYERS.includes(a.layer)) return { error: 'unknown layer, use: ' + LAYERS.join(', ') }; s.ind[a.layer] = !!a.on; app.save(); app.recomputeICT && app.recomputeICT(true); ch.cache = {}; if (a.layer === 'astro' && a.on) ensureAstro(() => ch.invalidate()); ch.invalidate(); return { ok: true, layer: a.layer, on: !!a.on, note: 'Measurements appear after the next draw; call get_measured_stats after a moment.' }; }
  if (name === 'draw_hline' || name === 'draw_text') { const p = +a.price; if (!isFinite(p) || p <= 0) return { error: 'bad price' }; const list = app.drawingsFor(); if (list.filter(d => d.ai).length >= 20) return { error: 'too many AI drawings, clear first' }; const lt = c[c.length - 1].t, d = name === 'draw_hline' ? { type: 'hline', pts: [{ t: lt, p }], color: '#00f0ff', ai: true } : { type: 'text', pts: [{ t: lt, p }], text: String(a.text || '').slice(0, 40), color: '#00f0ff', ai: true }; app.addDrawing(d); return { ok: true, price: p }; }
  if (name === 'clear_ai_drawings') { const l = app.drawingsFor(), n = l.filter(d => d.ai).length; s.drawings[s.symbol] = l.filter(d => !d.ai); app.save(); ch.invalidate(); return { ok: true, removed: n }; }
  return { error: 'unknown tool ' + name };
}

// ---------- model call (OpenAI-compatible chat completions, with tools) ----------
const L = (en, ar) => isAr() ? ar : en;
export class AIError extends Error { constructor(msg, kind, raw) { super(msg); this.kind = kind; if (raw) this.raw = raw; } }
export class RateErr extends AIError { }
export class GenErr extends AIError { }
const MODELGONE = /no longer available|not found|does not exist|decommission|deprecated|unsupported model|model_not_found|invalid model|not supported for/i;
const FALLBACK = { groq: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'] };
// recover a tool call from the provider's failed_generation text, e.g. <function=name{"a":1}></function>
export function salvage(fg) {
  const m = /<function=([A-Za-z_]\w*)[\s>=,(]*(\{[\s\S]*\})/.exec(fg || '') || /"name"\s*:\s*"([A-Za-z_]\w*)"[\s\S]*?"(?:arguments|parameters)"\s*:\s*(\{[\s\S]*?\})\s*[}\]]?/.exec(fg || ''); if (!m || !TOOLS.some(t => t.function.name === m[1])) return null;
  let a = m[2]; for (let k = 0; k < 4; k++) { try { const o = JSON.parse(a); return { role: 'assistant', content: null, tool_calls: [{ id: 's' + Date.now(), type: 'function', function: { name: m[1], arguments: JSON.stringify(o) } }] }; } catch { a = a.replace(/[^}]*\}?[^}]*$/, s => s.slice(0, s.lastIndexOf('}') + 1)); if (!a) break; } }
  return null;
}
function rateErr(ra, m) {
  const t = String(m), lim = /limit\s+(\d+)[^\d]+used\s+(\d+)[^\d]+requested\s+(\d+)/i.exec(t); let ms = ra ? Math.ceil(parseFloat(ra) * 1000) : 0; const w = /try again in\s+(?:(\d+)m)?\s*([\d.]+)\s*(ms|s)/i.exec(t); if (w) { const v = (w[1] ? +w[1] * 60 : 0) + parseFloat(w[2]) * (w[3] === 'ms' ? 0.001 : 1); ms = Math.max(ms, Math.ceil(v * 1000)); }
  const day = /per day|\bTPD\b|\bRPD\b|daily|quota/i.test(t) && !/per minute|\bTPM\b|\bRPM\b/i.test(t), toobig = lim && +lim[3] > +lim[1];
  const e = new RateErr(toobig ? L('This request is bigger than the per-minute token limit of this model (' + lim[3] + ' > ' + lim[1] + '). Waiting will not help: use Advanced to pick a model with a higher limit, or change the key.', 'الطلب أكبر من حد الدقيقة للموديل ده (' + lim[3] + ' من ' + lim[1] + '). الانتظار مش هيفيد. اختار موديل أعلى من "متقدم" أو غيّر المفتاح.') : day ? L('Daily quota used up. Change the key or wait until it resets.', 'الكوتا اليومية خلصت. غيّر المفتاح أو استنى لحد ما تتجدد.') : L('Per-minute limit, not used-up quota. Wait a few seconds and try again.', 'ده حد الدقيقة مش إن الكوتا خلصت. استنى كام ثانية وجرّب تاني.'), toobig || day ? 'quota' : 'rate'); e.retryMs = ms; e.minute = !day && !toobig; return e;
}
export async function callModel(prov, key, model, messages, base, onWait, fb) {
  let gen = 0, msgs = messages, mdl = model; const tried = new Set([model]); let cands = (fb && fb.cands) || null;
  for (let k = 0; ; k++) { try { const res = await callModelOnce(prov, key, mdl, msgs, base); if (mdl !== model && fb && fb.onModel) fb.onModel(mdl, cands); return res; } catch (e) {
    if (e instanceof GenErr && gen < 2) { const s = salvage(e.fg); if (s) return s; gen++; if (gen === 1) msgs = [...messages, { role: 'system', content: 'Your last tool call was malformed. Call the tool again with strictly valid JSON arguments, or answer in plain text.' }]; else { const alt = (FALLBACK[prov] || []).find(x => x !== model); if (alt) mdl = alt; } if (onWait) onWait(0, gen, 'gen'); continue; }
    if (e.kind === 'model' && fb && prov !== 'custom' && prov !== 'mock' && tried.size < 7) {
      if (!cands) { try { const r = await probe(prov, key); cands = (r && r.cands) || []; } catch { cands = []; } }
      const nx = cands.find(x => !tried.has(x)); if (nx) { tried.add(nx); mdl = nx; if (onWait) onWait(0, tried.size, 'model'); continue; }
    }
    if (!(e instanceof RateErr) || !e.minute || k >= 6) throw e; const ms = Math.min(25000, Math.max(1500, e.retryMs + 500)); if (onWait) onWait(Math.ceil(ms / 1000), k + 1); await new Promise(r => setTimeout(r, ms)); } }
}
async function callModelOnce(prov, key, model, messages, base) {
  if (prov === 'mock') return mockModel(messages);
  const url = (prov === 'custom' ? base : PROVIDERS[prov].base).replace(/\/+$/, '') + '/chat/completions', ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 60000);
  let r; try { r = await fetch(url, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify({ model, messages, tools: TOOLS, tool_choice: 'auto', temperature: 0.2, max_tokens: 900 }) }); }
  catch (e) { throw new AIError(e.name === 'AbortError' ? L('Timed out after 60 s.', 'الرد اتأخر أكتر من 60 ثانية.') : L('Could not reach the provider (offline, blocked, or the provider does not allow browser calls).', 'مقدرتش أوصل للمزوّد. اتأكد من النت، أو المزوّد ده مش بيسمح بالطلبات من المتصفح.'), 'net'); } finally { clearTimeout(to); }
  if (!r.ok) { let m = '', fg = ''; try { const j = await r.json(); m = (j.error && (j.error.message || j.error)) || j.message || JSON.stringify(j); fg = (j.error && j.error.failed_generation) || ''; if (Array.isArray(j) && j[0] && j[0].error) m = j[0].error.message; } catch { } m = String(m).slice(0, 220).split(key).join('***');
    if (r.status === 400 && (fg || /pars|failed to (call|generate)|tool call|failed_generation/i.test(m))) { const e = new GenErr(L('The model produced a malformed tool call (formatting glitch, not your key). Try again.', 'الموديل غلط في صيغة الأداة (مشكلة في الموديل مش في المفتاح). جرّب تاني.'), 'gen'); e.fg = String(fg); throw e; }
    if (r.status === 401 || r.status === 403) throw new AIError(L('Key rejected (' + r.status + '). Check the key and that it is for this provider.', 'المفتاح مرفوض (' + r.status + '). اتأكد إنه صح وإنه للمزوّد ده.'), 'auth');
    if (r.status === 404 || (r.status === 400 && MODELGONE.test(m)) || (r.status === 403 && /no longer available|not available to new users/i.test(m))) throw new AIError(L('This model is not available (' + r.status + '). Pick another model under Advanced.', 'الموديل ده مش متاح (' + r.status + '). اختار موديل تاني من "متقدم".'), 'model', String(m).slice(0, 220));
    if (r.status === 402) throw new AIError(L('Out of credit or quota (402). Change the key or add credit.', 'الرصيد أو الكوتا خلصت (402). غيّر المفتاح أو اشحن رصيد.'), 'quota');
    if (r.status === 429) { const e = rateErr(r.headers.get('retry-after'), m); throw e; }
    throw new AIError(L('Provider error ' + r.status + '.', 'خطأ من المزوّد ' + r.status + '.'), 'http', String(m).slice(0, 220)); }
  const j = await r.json(); const msg = j.choices && j.choices[0] && j.choices[0].message; if (!msg) throw new AIError(L('Empty answer from the provider.', 'المزوّد رجّع رد فاضي.'), 'empty'); return msg;
}
// offline stand-in with the same response shape, only to test the loop and the UI
function mockModel(messages) {
  const last = messages[messages.length - 1];
  if (last.role === 'tool') { let d = {}; try { d = JSON.parse(last.content); } catch { } return { role: 'assistant', content: '[MOCK reply, not a real model] Tool result received: ' + (d.symbol ? d.symbol + ' ' + d.timeframe + ', layers on: ' + (d.layers_on || []).join(', ') + '.' : d.ok ? 'done.' : JSON.stringify(d).slice(0, 160)) + ' No prediction here. Gann, astro and SK stay NOT PROVEN.' }; }
  const t = String(last.content).split('\n')[0].toLowerCase(), call = (n, a) => ({ role: 'assistant', content: null, tool_calls: [{ id: 'm' + Date.now(), type: 'function', function: { name: n, arguments: JSON.stringify(a) } }] });
  if (/gann|wheel|جان/.test(t)) return call('set_layer', { layer: 'gWheel', on: true });
  if (/backtest|test|اختبار/.test(t)) return call('run_backtest', {});
  if (/1h|hour/.test(t)) return call('set_timeframe', { tf: '1h' });
  return call('get_chart_state', {});
}

const SYS = async () => (await skill('rules')) + '\n\nLANGUAGE: ' + (isAr() ? 'The platform is set to Arabic. Reply ONLY in simple Egyptian Arabic (keep numbers, tickers and tool/layer names as they are). Never answer in English.' : 'The platform is set to English. Reply ONLY in English.') + '\n\nSkills you can load with read_skill: ' + Object.entries(SKILLS).map(([k, v]) => k + ' (' + v + ')').join('; ') + '.\nYou are embedded in the Black Wolf Terminal (TAPE DELTA) web app and see the chart through tools.';
export function snapshot(app) { const c = app.visibleCandles(), lc = c[c.length - 1], s = app.state; return lc ? `[chart now: ${s.symbol} ${s.tf}${app.replay ? ' REPLAY' : ''}, last close ${r4(lc.c)} at ${new Date(lc.t).toISOString().slice(0, 16)}Z, layers on: ${LAYERS.filter(k => s.ind[k]).join(',') || 'none'}]` : ''; }

// one user turn: loop model <-> tools (max 6 rounds). onEvent({type:'tool'|'text'|'error', ...})
function trimHist(h) {
  let s = h.slice(-10); while (s.length && s[0].role !== 'user') s.shift(); const lastUser = s.map(m => m.role).lastIndexOf('user');
  return s.map((m, i) => m.role === 'tool' && i < lastUser ? { ...m, content: m.content.slice(0, 300) } : m.role === 'user' && i < lastUser ? { ...m, content: m.content.split('\n')[0].slice(0, 300) } : m);
}
export async function turn(app, hist, text, cfg, onEvent) {
  const sys = await SYS(); hist.push({ role: 'user', content: text + '\n' + snapshot(app) });
  for (let i = 0; i < 6; i++) {
    const m = await callModel(cfg.prov, cfg.key, cfg.model, [{ role: 'system', content: sys }, ...trimHist(hist)], cfg.base, (n, i, kind) => onEvent({ type: 'wait', s: n, kind }), { cands: cfg.cands, onModel: cfg.onModel });
    hist.push({ role: 'assistant', content: m.content || '', ...(m.tool_calls ? { tool_calls: m.tool_calls } : {}) });
    if (m.tool_calls && m.tool_calls.length) { for (const tc of m.tool_calls) { let a = {}; try { a = JSON.parse(tc.function.arguments || '{}'); } catch { } let res; try { res = await runTool(app, tc.function.name, a); } catch (e) { res = { error: String(e.message || e) }; } onEvent({ type: 'tool', name: tc.function.name, args: a, res }); hist.push({ role: 'tool', tool_call_id: tc.id, content: JSON.stringify(res).slice(0, 2500) }); } continue; }
    onEvent({ type: 'text', text: m.content || '' }); return;
  }
  onEvent({ type: 'text', text: isAr() ? '(وقفت بعد 6 جولات أدوات)' : '(stopped after 6 tool rounds)' });
}

// ---------- key auto-detect ----------
const CONN = 'bw_ai_conn';
export const getConn = () => { try { return JSON.parse(localStorage.getItem(CONN) || 'null'); } catch { return null; } };
const setConn = v => { try { v ? localStorage.setItem(CONN, JSON.stringify(v)) : localStorage.removeItem(CONN); } catch { } };
// Only distinctive key prefixes map to a provider. Anything else returns [] and the user must choose the provider: a key is never tried across services.
export function candidates(key) {
  if (/^AIza/.test(key)) return ['gemini'];
  if (/^gsk_/.test(key)) return ['groq'];
  if (/^sk-or-/.test(key)) return ['openrouter'];
  if (/^csk-/.test(key)) return ['cerebras'];
  if (/^sk-ant-/.test(key)) return ['anthropic'];
  if (/^xai-/.test(key)) return ['xai'];
  if (/^nvapi-/.test(key)) return ['nvidia'];
  if (/^sk-(proj|svcacct|admin)-/.test(key)) return ['openai'];
  return [];
}
const BLOCKED = { anthropic: () => L('Anthropic keys (sk-ant-) are not supported yet.', 'مفاتيح Anthropic (sk-ant-) لسه مش مدعومة.'), xai: () => L('xAI keys (xai-) are not supported yet.', 'مفاتيح xAI (xai-) لسه مش مدعومة.'), nvidia: () => L('NVIDIA blocks browser requests (no CORS), so this key cannot work here. Try Gemini, Groq, Cerebras or OpenRouter.', 'NVIDIA بتمنع الطلبات من المتصفح، فالمفتاح ده مش هيشتغل هنا. جرّب Gemini أو Groq أو Cerebras أو OpenRouter.') };
const NOTCHAT = /embed|whisper|tts|speech|audio|image|dall|moderation|guard|rerank|ocr|transcri|realtime|vision-preview|imagen|veo|aqa|learnlm|gemma-?\d?-?\d*b?-?it$/i;
const PREF = { gemini: [/^gemini-2\.0-flash$/, /^gemini-2\.5-flash$/, /^gemini-flash-latest$/, /^gemini-2\.0-flash-001$/, /flash(?!.*(lite|thinking|image|preview|exp))/], groq: [/^llama-3\.3-70b-versatile$/, /^llama-3\.1-8b-instant$/, /^openai\/gpt-oss-20b$/, /^openai\/gpt-oss-120b$/, /llama.*70b/, /llama/], openrouter: [/llama-3\.3-70b.*:free/, /qwen.*:free/, /gemini.*:free/, /deepseek.*:free/, /:free$/], mistral: [/^mistral-small-latest$/, /^mistral-medium-latest$/, /^open-mistral-nemo$/, /mistral-small/, /mistral/], cerebras: [/^llama-3\.3-70b$/, /^gpt-oss-120b$/, /^llama3\.1-8b$/, /llama/], openai: [/^gpt-4o-mini$/, /^gpt-4\.1-mini$/, /^gpt-4o$/, /^gpt-/], deepseek: [/^deepseek-chat$/] };
const GBAD = /thinking|image|exp|preview|tts|live|embed|robotics|computer|audio|native|aqa|vision|banana|deep-research/i;
function geminiScore(id) { if (id === 'gemini-flash-latest') return 100; if (id === 'gemini-flash-lite-latest') return 90; const m = /^gemini-(\d+(?:\.\d+)?)-(flash(?:-lite)?|pro)(-\d+)?$/.exec(id); if (!m) return /flash/.test(id) ? 20 : /gemini/.test(id) ? 5 : 0; const v = parseFloat(m[1]), pro = m[2] === 'pro', lite = /lite/.test(m[2]); return (pro ? 10 : 50) + v * 5 - (lite ? 1 : 0) - (m[3] ? 0.5 : 0); }
export function rankModels(prov, list) {
  if (prov === 'gemini') { let g = list.map(m => ({ id: String(m.id || m.name || '').replace(/^models\//, ''), m })).filter(x => /^gemini/.test(x.id) && !NOTCHAT.test(x.id) && !GBAD.test(x.id) && (!x.m.supportedGenerationMethods || x.m.supportedGenerationMethods.includes('generateContent'))); g = g.map(x => ({ id: x.id, sc: geminiScore(x.id) })).filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc); const seen = new Set(); return g.map(x => x.id).filter(i => !seen.has(i) && seen.add(i)); }
  return rankGeneric(prov, list);
}
export function pickModel(prov, list) { return rankModels(prov, list)[0] || ''; }
function rankGeneric(prov, list) {
  const RISKY = /qwen|r1|reasoner|preview|compound|distil|kimi|deepseek/i; let ids = list.map(m => ({ id: String(m.id || m.name || '').replace(/^models\//, ''), m })).filter(x => x.id && !NOTCHAT.test(x.id));
  if (prov === 'openrouter') { const t = ids.filter(x => !x.m.supported_parameters || x.m.supported_parameters.includes('tools')); if (t.length) ids = t; const f = ids.filter(x => /:free$/.test(x.id) || (x.m.pricing && +x.m.pricing.prompt === 0 && +x.m.pricing.completion === 0)); if (f.length) ids = f; }
  if (prov === 'groq') { const safe = ids.filter(x => !RISKY.test(x.id)); if (safe.length) ids = safe; }
  const out = []; for (const re of PREF[prov] || []) for (const h of ids.filter(x => re.test(x.id))) if (!out.includes(h.id)) out.push(h.id); for (const x of ids) if (!out.includes(x.id)) out.push(x.id); return out;
}
async function probe(prov, key) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 15000);
  try { const r = await fetch(PROVIDERS[prov].base.replace(/\/+$/, '') + '/models', { headers: { Authorization: 'Bearer ' + key }, signal: ctl.signal });
    if (r.status === 200) { let j = {}; try { j = await r.json(); } catch { } const list = Array.isArray(j) ? j : j.data || j.models || []; const cands = rankModels(prov, list).slice(0, 8); return { prov, ok: true, model: cands[0] || '', cands, n: list.length }; }
    return { prov, ok: false, status: r.status }; }
  catch { return { prov, ok: false, net: true }; } finally { clearTimeout(to); }
}
// returns {ok, prov, model, note} or {ok:false, msg}
export async function detect(key, forced) {
  key = (key || '').trim(); if (!key) return { ok: false, msg: L('Paste a key first.', 'الصق المفتاح الأول.') };
  const cand = forced ? [forced] : candidates(key); if (!cand.length) return { ok: false, needProvider: true, msg: L('Cannot tell the provider from this key. Choose it below. The key is sent only to the provider you choose.', 'مقدرتش أعرف المزوّد من شكل المفتاح. اختاره من تحت. المفتاح هيتبعت للمزوّد اللي تختاره بس.') }; if (cand.length === 1 && BLOCKED[cand[0]]) return { ok: false, msg: BLOCKED[cand[0]]() };
  const res = []; for (const p of cand) { const r = await probe(p, key); res.push(r);
    if (r.ok) { if (!r.model) return { ok: false, msg: PROVIDERS[p].name + L(' accepted the key but returned no usable chat model.', ' قبل المفتاح بس مرجّعش موديل شات مناسب.') }; return { ok: true, prov: p, model: r.model, cands: r.cands }; }
    if (r.status === 429) return { ok: true, prov: p, model: PROVIDERS[p].model, note: L('Rate limited right now (429). Using the default model, it may work in a minute.', 'المزوّد عامل حد استخدام دلوقتي (429). هستخدم الموديل الافتراضي، جرّب بعد دقيقة.') }; }
  const bad = res.filter(r => r.status === 401 || r.status === 403), net = res.filter(r => r.net), other = res.filter(r => !r.ok && !r.net && ![401, 403].includes(r.status));
  if (cand.length === 1) { const r = res[0], n = PROVIDERS[cand[0]].name; if (r.net) return { ok: false, msg: L('Could not reach ' + n + ' from the browser (offline, or it blocks browser calls).', 'مقدرتش أوصل لـ' + n + ' من المتصفح (النت واقع أو بيمنع الطلبات).') }; if (bad.length) return { ok: false, msg: L(n + ' rejected the key (' + r.status + '). Check that it is copied fully.', n + ' رفض المفتاح (' + r.status + '). اتأكد إنك نسخته كامل.') }; return { ok: false, msg: L(n + ' answered with error ' + r.status + '.', n + ' رجّع خطأ ' + r.status + '.') }; }
  let m = L('No supported provider accepted this key. Tried: ', 'مفيش مزوّد مدعوم قبل المفتاح ده. اتجرّب: ') + res.map(r => PROVIDERS[r.prov].name + (r.net ? L(' (unreachable)', ' (مش واصل)') : ' (' + (r.status || 'err') + ')')).join(', ') + '.';
  if (net.length === res.length) m = L('Could not reach any provider from the browser. Check the connection.', 'مقدرتش أوصل لأي مزوّد من المتصفح. اتأكد من النت.');
  return { ok: false, msg: m };
}
export function forgetAll() { for (const p of Object.keys(PROVIDERS)) setKey(p, ''); setConn(null); }

const TL = { get_chart_state: ['reading chart state', 'بقرا حالة الشارت'], get_candles: ['reading candles', 'بقرا الشموع'], get_levels: ['reading levels', 'بقرا المستويات'], get_measured_stats: ['reading measured stats', 'بقرا القياسات'], run_backtest: ['running backtest', 'بشغّل الباكتست'], set_symbol: ['changing symbol', 'بغيّر العملة'], set_timeframe: ['changing timeframe', 'بغيّر الفريم'], set_layer: ['toggling layer', 'بفتح/بقفل طبقة'], draw_hline: ['drawing line', 'برسم خط'], draw_text: ['drawing label', 'برسم ليبل'], clear_ai_drawings: ['clearing my drawings', 'بمسح رسوماتي'], read_skill: ['loading skill', 'بحمّل مهارة'] };
// ---------- UI ----------
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtMsg = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
export function renderCopilot(app) {
  const el = document.querySelector('#pane-cp'); if (!el) return; const ar = isAr(), T = (e, x) => ar ? x : e, st = app.state.ai ||= {}; app.cpHist ||= []; app.cpLog ||= [];
  let conn = getConn(); if (conn && conn.prov !== 'mock' && !getKey(conn.prov)) conn = null; if (app.cpMock) conn = { prov: 'mock', model: 'mock' };
  if (conn && conn.prov !== 'mock' && !conn.v && !app.cpRe) { app.cpRe = 1; detect(getKey(conn.prov), conn.prov).then(r => { if (r.ok) setConn({ prov: r.prov, model: r.model, cands: r.cands, v: 2 }); else setConn({ ...conn, v: 2 }); renderCopilot(app); }); }
  const quick = [[T('Read the chart', 'اقرا الشارت'), 'Read the chart state and describe what is on it. Facts only.'], [T('Explain my layers', 'اشرحلي الطبقات'), 'Explain each layer that is on right now and what it does and does not tell me.'], [T('Gann wheel stats', 'قياس عجلة Gann'), 'Turn on the Gann wheel, then report its measured per-angle stats against the baseline.'], [T('Astro touch test', 'اختبار الفلك'), 'Turn on the astro layer and report the touch test result.'], [T('Run backtest', 'شغل باكتست'), 'Run the backtest on the visible candles and explain the numbers honestly.'], [T('Switch to 1h', 'حوّل 1س'), 'Switch the chart to the 1h timeframe.']];
  const adv = `<details class="cpadv" ${st.advOpen ? 'open' : ''}><summary>${T('Advanced', 'متقدم')}</summary>
    <div class="cprow"><select id="cpProv">${Object.entries(PROVIDERS).map(([k, v]) => `<option value="${k}" ${conn && k === conn.prov ? 'selected' : ''}>${v.name}</option>`).join('')}</select><input id="cpModel" placeholder="model" value="${esc(conn ? conn.model : '')}" autocapitalize="off" spellcheck="false"></div>
    <div class="cprow"><input id="cpBase" placeholder="custom base URL https://.../v1 (Custom only)" value="${esc(st.base || '')}" autocapitalize="off" spellcheck="false"></div>
    <div class="cprow"><button class="btn" id="cpManual">${T('Use this provider and model', 'استخدم المزوّد والموديل ده')}</button></div></details>`;
  const head = `<div class="cphd"><span class="cpn">BLACK WOLF <b>A&#8203;I</b></span><span class="cpsub">${T('sees your chart · NOT PROVEN · no predictions', 'بيشوف الشارت · مش مثبت · مفيش توقعات')}</span></div>`;
  const note = `<div class="note" style="margin:2px 0">${T('Your key stays only in this browser and is sent only to its own provider. Nothing goes to our code or repo.', 'المفتاح بيفضل في المتصفح ده بس وبيتبعت للمزوّد بتاعه بس. مفيش حاجة بتروح للكود أو الريبو.')}</div>`;
  if (!conn) {
    el.innerHTML = `<div class="cp">${head}<div class="cpsetup"><div class="cpt">${T('Paste your API key', 'الصق مفتاح الـAPI')}</div><div class="cprow"><input id="cpKey" type="password" placeholder="AIza… gsk_… sk-…" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn on" id="cpGo">${T('Connect', 'اتصل')}</button></div><div id="cpPick" class="cprow" hidden><select id="cpPv">${Object.entries(PROVIDERS).filter(([k]) => k !== 'mock' && k !== 'custom').map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('')}</select></div><label class="cprem"><input type="checkbox" id="cpRem"> ${T('Remember on this device', 'افتكر المفتاح على الجهاز ده')}</label><div class="note">${T('Off by default: the key is kept only until you close the app. If you tick it, it is stored in localStorage, which any script on this same site (a7abn36-wq.github.io) can read. Only remember a key you can replace.', 'مقفول افتراضيًا: المفتاح بيفضل لحد ما تقفل التطبيق بس. لو علّمت عليه بيتخزّن في localStorage، وأي سكريبت على نفس الموقع (a7abn36-wq.github.io) يقدر يقراه. افتكر مفتاح تقدر تبدّله بس.')}</div><div id="cpMsg" class="cpmsg"></div>${note}<div class="note">${T('Works with Gemini, Groq, OpenRouter, Cerebras, Mistral, OpenAI, DeepSeek keys. Provider and model are picked for you.', 'شغال مع مفاتيح Gemini وGroq وOpenRouter وCerebras وMistral وOpenAI وDeepSeek. المزوّد والموديل بيتختاروا تلقائي.')}</div></div>${adv}</div>`;
    const msg = el.querySelector('#cpMsg'), go = async () => { const inp = el.querySelector('#cpKey'), k = inp.value.trim(); if (!k) return; const btn = el.querySelector('#cpGo'); btn.disabled = true; msg.className = 'cpmsg'; msg.textContent = T('Checking the key…', 'بيتشيك على المفتاح…'); const pk = el.querySelector('#cpPick'), forced = pk.hidden ? undefined : el.querySelector('#cpPv').value; let r; try { r = await detect(k, forced); } catch { r = { ok: false, msg: T('Unexpected error while checking the key.', 'حصل خطأ غير متوقع وأنا بتشيك على المفتاح.') }; }
      btn.disabled = false; if (!r.ok) { msg.className = 'cpmsg bad'; msg.textContent = r.msg; if (r.needProvider) pk.hidden = false; return; } inp.value = ''; setKey(r.prov, k, el.querySelector('#cpRem').checked); setConn({ prov: r.prov, model: r.model, cands: r.cands, v: 2 }); app.cpNote = r.note || ''; renderCopilot(app); };
    el.querySelector('#cpGo').onclick = go; el.querySelector('#cpKey').onkeydown = e => { if (e.key === 'Enter') go(); };
    el.querySelector('.cpadv').ontoggle = e => { st.advOpen = e.target.open; };
    el.querySelector('#cpManual').onclick = async () => { const p = el.querySelector('#cpProv').value, m = el.querySelector('#cpModel').value.trim(); st.base = el.querySelector('#cpBase').value.trim(); app.save(); if (p === 'mock') { app.cpMock = true; renderCopilot(app); return; } const k = el.querySelector('#cpKey').value.trim(), msg = el.querySelector('#cpMsg'); if (!k) { msg.className = 'cpmsg bad'; msg.textContent = T('Paste the key above first.', 'الصق المفتاح فوق الأول.'); return; }
      if (p === 'custom') { if (!st.base || !m) { msg.className = 'cpmsg bad'; msg.textContent = T('Custom needs a base URL and a model.', 'Custom محتاج URL وموديل.'); return; } setKey('custom', k, el.querySelector('#cpRem').checked); setConn({ prov: 'custom', model: m, v: 2 }); renderCopilot(app); return; }
      msg.className = 'cpmsg'; msg.textContent = T('Checking the key…', 'بيتشيك على المفتاح…'); const r = await detect(k, p); if (!r.ok) { msg.className = 'cpmsg bad'; msg.textContent = r.msg; return; } setKey(p, k, el.querySelector('#cpRem').checked); setConn({ prov: p, model: m || r.model, v: 2 }); app.cpNote = r.note || ''; renderCopilot(app); };
    el.querySelector('#cpProv').onchange = e => { el.querySelector('#cpModel').value = PROVIDERS[e.target.value].model; };
    return;
  }
  const P = PROVIDERS[conn.prov] || PROVIDERS.custom;
  el.innerHTML = `<div class="cp">${head}<div class="cpconn"><span>${T('Connected', 'متصل')}: <b>${esc(P.name.replace(/ \(.*/, ''))} / ${esc(conn.model)}</b></span><span class="cpbtns"><button class="btn" id="cpNew">${T('Change key', 'غيّر المفتاح')}</button><button class="btn" id="cpForget">${T('Disconnect', 'افصل')}</button></span></div><div class="cprow cpwhere"><span>${keyWhere(conn.prov) === 'device' ? T('Key saved on this device', 'المفتاح متخزن على الجهاز') : conn.prov === 'mock' ? '' : T('Key kept for this session only', 'المفتاح لحد ما تقفل التطبيق بس')}</span>${conn.prov === 'mock' ? '' : `<a href="#" id="cpRm" class="cpadvl">${keyWhere(conn.prov) === 'device' ? T('stop remembering', 'بطّل تفتكر') : T('remember on this device', 'افتكر على الجهاز')}</a>`}</div><div class="cprow"><a href="#" id="cpChg" class="cpadvl">${T('advanced', 'متقدم')}</a></div>${app.cpNote ? `<div class="cpmsg">${esc(app.cpNote)}</div>` : ''}
    <div id="cpLog" class="cplog">${app.cpLog.length ? app.cpLog.join('') : `<div class="cpm sys">${T('I see this chart and can operate the platform: read candles and levels, switch symbol/timeframe, toggle layers, draw lines, run the backtest. I do not predict price. Gann, astro and SK are NOT PROVEN and I cite measured numbers.', 'بشوف الشارت ده وأقدر أشغّل المنصة: أقرا الشموع والمستويات، أغيّر العملة والفريم، أفتح وأقفل الطبقات، أرسم خطوط، وأشغّل الباكتست. مبتنبأش بالسعر. Gann والفلك وSK مش مثبتين وببني كلامي على أرقام اتقاست.')}</div>`}</div>
    <div class="cpq">${quick.map(([l, p]) => `<button class="btn" data-q="${esc(p)}">${l}</button>`).join('')}</div>
    <div class="cprow"><textarea id="cpIn" rows="2" placeholder="${T('Ask or tell it what to do...', 'اسأل أو قوله يعمل إيه...')}"></textarea><button class="btn on" id="cpSend">${T('Send', 'ابعت')}</button></div>
    <div class="cprow"><button class="btn" id="cpClear">${T('Clear chat', 'امسح الشات')}</button><span id="cpStat" class="muted"></span></div>
    <div id="cpChgBox" hidden><div class="note">${T('Change connection', 'تغيير الاتصال')}</div>${adv}</div></div>`;
  const log = el.querySelector('#cpLog'), stat = el.querySelector('#cpStat'); log.scrollTop = log.scrollHeight;
  const add = (cls, html) => { app.cpLog.push(`<div class="cpm ${cls}">${html}</div>`); if (app.cpLog.length > 60) app.cpLog.shift(); log.insertAdjacentHTML('beforeend', app.cpLog[app.cpLog.length - 1]); log.scrollTop = log.scrollHeight; };
  const rm = el.querySelector('#cpRm'); if (rm) rm.onclick = e => { e.preventDefault(); const was = keyWhere(conn.prov), k = getKey(conn.prov); if (!k) return; if (was !== 'device' && !confirm(T('Store this key in localStorage on this device? Any script on this same site can read it.', 'تخزّن المفتاح في localStorage على الجهاز؟ أي سكريبت على نفس الموقع يقدر يقراه.'))) return; setKey(conn.prov, k, was !== 'device'); renderCopilot(app); };
  el.querySelector('#cpChg').onclick = e => { e.preventDefault(); const b = el.querySelector('#cpChgBox'); b.hidden = !b.hidden; };
  el.querySelector('#cpManual').onclick = () => { const p = el.querySelector('#cpProv').value, m = el.querySelector('#cpModel').value.trim() || PROVIDERS[p].model; st.base = el.querySelector('#cpBase').value.trim(); app.save(); if (p === 'mock') { app.cpMock = true; } else { app.cpMock = false; if (!getKey(p)) { stat.textContent = T('No saved key for that provider. Use "Paste a different key".', 'مفيش مفتاح متخزن للمزوّد ده.'); return; } setConn({ prov: p, model: m }); } app.cpNote = ''; renderCopilot(app); };
  el.querySelector('#cpProv').onchange = e => { el.querySelector('#cpModel').value = PROVIDERS[e.target.value].model; };
  el.querySelector('#cpNew').onclick = () => { app.cpMock = false; if (conn.prov !== 'mock') setKey(conn.prov, ''); setConn(null); app.cpNote = ''; renderCopilot(app); };
  el.querySelector('#cpForget').onclick = () => { forgetAll(); app.cpMock = false; app.cpNote = ''; app.cpHist = []; app.cpLog = []; renderCopilot(app); };
  el.querySelector('#cpClear').onclick = () => { app.cpLog = []; app.cpHist = []; renderCopilot(app); };
  const send = async (txt, shown) => { txt = (txt || '').trim(); if (!txt || app.cpBusy) return; const key = conn.prov === 'mock' ? 'x' : getKey(conn.prov); if (!key) { renderCopilot(app); return; } if (conn.prov === 'custom' && !st.base) { stat.textContent = T('Enter the base URL under Advanced.', 'اكتب الـURL في متقدم.'); return; }
    app.cpBusy = true; stat.textContent = T('thinking...', 'بيفكر...'); add('me', fmtMsg(shown || txt)); el.querySelector('#cpIn').value = '';
    try { await turn(app, app.cpHist, txt, { prov: conn.prov, key, model: conn.model, base: st.base, cands: conn.cands, onModel: (m, c) => { conn = { ...conn, model: m, cands: c || conn.cands }; setConn(conn); } }, ev => { if (ev.type === 'tool') add('tool', '🔧 ' + esc((TL[ev.name] || [ev.name, ev.name])[isAr() ? 1 : 0]) + ' · ' + esc(ev.name) + (Object.keys(ev.args).length ? ' ' + esc(JSON.stringify(ev.args)).slice(0, 120) : '') + (ev.res && ev.res.error ? ' → <span class="cperr">' + esc(ev.res.error) + '</span>' : '')); else if (ev.type === 'wait') stat.textContent = ev.kind === 'model' ? T('model not available, trying another…', 'الموديل مش متاح، بجرّب موديل تاني…') : ev.kind === 'gen' ? T('model formatting glitch, retrying…', 'الموديل غلط في الصيغة، بعيد المحاولة…') : T('per-minute limit, retrying in ' + ev.s + ' s…', 'حد الدقيقة، هعيد المحاولة بعد ' + ev.s + ' ث…'); else if (ev.type === 'text') add('ai', '<span class="cpwho">BLACK WOLF AI</span><br>' + fmtMsg(ev.text)); }); stat.textContent = ''; }
    catch (e) { const bad = ['auth', 'rate', 'quota'].includes(e.kind); add('err', esc(e.message || String(e)) + (e.raw ? '<div dir="ltr" data-noi18n class="rawerr">' + esc(e.raw) + '</div>' : '') + (bad ? '<br><button class="btn cperrbtn">' + T('Change key', 'غيّر المفتاح') + '</button>' : '')); if (bad) { const bt = log.querySelector('.cpm.err:last-child .cperrbtn'); if (bt) bt.onclick = () => el.querySelector('#cpNew').click(); } stat.textContent = e.kind === 'rate' ? T('rate limited', 'اتعدّى الحد') : ''; if (app.cpHist.length && app.cpHist[app.cpHist.length - 1].role === 'user') app.cpHist.pop(); }
    finally { app.cpBusy = false; } };
  el.querySelector('#cpSend').onclick = () => send(el.querySelector('#cpIn').value);
  el.querySelector('#cpIn').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(e.target.value); } };
  el.querySelectorAll('[data-q]').forEach(x => x.onclick = () => send(x.dataset.q, x.textContent));
}
