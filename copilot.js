// Black Wolf AI: bring-your-own-key AI assistant that sees the chart and operates the platform through tools.
// The key lives only in this browser (localStorage) and is sent only to the provider the user picks. Never in the repo.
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
export const getKey = p => { try { return localStorage.getItem(KEYP + p) || ''; } catch { return ''; } };
export const setKey = (p, k) => { try { k ? localStorage.setItem(KEYP + p, k) : localStorage.removeItem(KEYP + p); } catch { } };

async function skill(name) { if (!SKILLS[name]) return 'Unknown skill. Available: ' + Object.keys(SKILLS).join(', '); if (!skillCache[name]) { const r = await fetch('./skills/' + name + '.md'); skillCache[name] = r.ok ? await r.text() : 'skill file not found'; } return skillCache[name]; }

// ---------- tools ----------
export const TOOLS = [
  ['get_chart_state', 'Current symbol, timeframe, replay flag, last price, ATR, active layers, regime, Gann anchor, nearby levels. Call before commenting on the chart.', {}],
  ['get_candles', 'Last n visible candles as [time_iso,open,high,low,close,volume] (n up to 200). In Replay only candles up to the cursor.', { n: { type: 'integer' } }],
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
  if (name === 'get_candles') { const n = Math.max(1, Math.min(200, a.n | 0 || 30)); return c.slice(-n).map(x => [new Date(x.t).toISOString().slice(0, 16), r4(x.o), r4(x.h), r4(x.l), r4(x.c), r4(x.v)]); }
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
export class AIError extends Error { constructor(msg, kind) { super(msg); this.kind = kind; } }
async function callModel(prov, key, model, messages, base) {
  if (prov === 'mock') return mockModel(messages);
  const url = (base || PROVIDERS[prov].base).replace(/\/+$/, '') + '/chat/completions', ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 60000);
  let r; try { r = await fetch(url, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify({ model, messages, tools: TOOLS, tool_choice: 'auto', temperature: 0.2 }) }); }
  catch (e) { throw new AIError(e.name === 'AbortError' ? 'Timed out after 60 s.' : 'Could not reach the provider (offline, blocked, or the provider does not allow browser calls).', 'net'); } finally { clearTimeout(to); }
  if (!r.ok) { let m = ''; try { const j = await r.json(); m = (j.error && (j.error.message || j.error)) || j.message || JSON.stringify(j); if (Array.isArray(j) && j[0] && j[0].error) m = j[0].error.message; } catch { } m = String(m).slice(0, 220).split(key).join('***');
    if (r.status === 401 || r.status === 403) throw new AIError('Key rejected (' + r.status + '). Check the key and that it is for this provider. ' + m, 'auth');
    if (r.status === 404) throw new AIError('Model or endpoint not found (404). Check the model name. ' + m, 'model');
    if (r.status === 429) { const ra = r.headers.get('retry-after'); throw new AIError('Rate limit or quota reached (429)' + (ra ? ', retry after ' + ra + ' s' : '') + '. Free tiers are limited. ' + m, 'rate'); }
    throw new AIError('Provider error ' + r.status + '. ' + m, 'http'); }
  const j = await r.json(); const msg = j.choices && j.choices[0] && j.choices[0].message; if (!msg) throw new AIError('Empty answer from the provider.', 'empty'); return msg;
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

const SYS = async () => (await skill('rules')) + '\n\nSkills you can load with read_skill: ' + Object.entries(SKILLS).map(([k, v]) => k + ' (' + v + ')').join('; ') + '.\nYou are embedded in the Black Wolf Terminal (TAPE DELTA) web app and see the chart through tools.';
export function snapshot(app) { const c = app.visibleCandles(), lc = c[c.length - 1], s = app.state; return lc ? `[chart now: ${s.symbol} ${s.tf}${app.replay ? ' REPLAY' : ''}, last close ${r4(lc.c)} at ${new Date(lc.t).toISOString().slice(0, 16)}Z, layers on: ${LAYERS.filter(k => s.ind[k]).join(',') || 'none'}]` : ''; }

// one user turn: loop model <-> tools (max 6 rounds). onEvent({type:'tool'|'text'|'error', ...})
export async function turn(app, hist, text, cfg, onEvent) {
  const sys = await SYS(); hist.push({ role: 'user', content: text + '\n' + snapshot(app) });
  for (let i = 0; i < 6; i++) {
    const m = await callModel(cfg.prov, cfg.key, cfg.model, [{ role: 'system', content: sys }, ...hist.slice(-24)], cfg.base);
    hist.push({ role: 'assistant', content: m.content || '', ...(m.tool_calls ? { tool_calls: m.tool_calls } : {}) });
    if (m.tool_calls && m.tool_calls.length) { for (const tc of m.tool_calls) { let a = {}; try { a = JSON.parse(tc.function.arguments || '{}'); } catch { } let res; try { res = await runTool(app, tc.function.name, a); } catch (e) { res = { error: String(e.message || e) }; } onEvent({ type: 'tool', name: tc.function.name, args: a, res }); hist.push({ role: 'tool', tool_call_id: tc.id, content: JSON.stringify(res).slice(0, 6000) }); } continue; }
    onEvent({ type: 'text', text: m.content || '' }); return;
  }
  onEvent({ type: 'text', text: isAr() ? '(وقفت بعد 6 جولات أدوات)' : '(stopped after 6 tool rounds)' });
}

// ---------- UI ----------
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const fmtMsg = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
export function renderCopilot(app) {
  const el = document.querySelector('#pane-cp'); if (!el) return; const ar = isAr(), T = (e, x) => ar ? x : e, st = app.state.ai ||= { prov: 'gemini', model: '', base: '' }; app.cpHist ||= []; app.cpLog ||= [];
  const P = PROVIDERS[st.prov] || PROVIDERS.gemini, model = st.model || P.model, hasKey = st.prov === 'mock' || !!getKey(st.prov);
  const quick = [[T('Read the chart', 'اقرا الشارت'), 'Read the chart state and describe what is on it. Facts only.'], [T('Explain my layers', 'اشرحلي الطبقات'), 'Explain each layer that is on right now and what it does and does not tell me.'], [T('Gann wheel stats', 'قياس عجلة Gann'), 'Turn on the Gann wheel, then report its measured per-angle stats against the baseline.'], [T('Astro touch test', 'اختبار الفلك'), 'Turn on the astro layer and report the touch test result.'], [T('Run backtest', 'شغل باكتست'), 'Run the backtest on the visible candles and explain the numbers honestly.'], [T('Switch to 1h', 'حوّل 1س'), 'Switch the chart to the 1h timeframe.']];
  el.innerHTML = `<div class="cp"><div class="cphd"><span class="cpn">BLACK WOLF <b>AI</b></span><span class="cpsub">${T('sees your chart · NOT PROVEN · no predictions', 'بيشوف الشارت · مش مثبت · مفيش توقعات')}</span></div>
    <div class="cprow"><select id="cpProv">${Object.entries(PROVIDERS).map(([k, v]) => `<option value="${k}" ${k === st.prov ? 'selected' : ''}>${v.name}${v.free ? ' · free tier' : ''}</option>`).join('')}</select><input id="cpModel" placeholder="model" value="${esc(model)}" autocapitalize="off" spellcheck="false"></div>
    ${st.prov === 'custom' ? `<div class="cprow"><input id="cpBase" placeholder="https://.../v1" value="${esc(st.base || '')}" autocapitalize="off" spellcheck="false"></div>` : ''}
    ${st.prov === 'mock' ? '' : `<div class="cprow"><input id="cpKey" type="password" placeholder="${hasKey ? T('key saved in this browser', 'المفتاح متخزن في المتصفح ده') : T('paste your own API key', 'الصق مفتاح API بتاعك')}" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn" id="cpSave">${T('Save', 'حفظ')}</button>${hasKey ? `<button class="btn" id="cpForget">${T('Forget', 'امسح')}</button>` : ''}</div>`}
    <div class="note" style="margin:2px 0">${T('Your key stays only in this browser and is sent only to the provider you pick. Nothing goes to our code or repo. Free tiers have limits, check the provider.', 'المفتاح بيفضل في المتصفح ده بس وبيتبعت للمزوّد اللي تختاره بس. مفيش حاجة بتروح للكود أو الريبو. الباقات المجانية ليها حدود، راجع المزوّد.')}</div>
    <div id="cpLog" class="cplog">${app.cpLog.length ? app.cpLog.join('') : `<div class="cpm sys">${T('I see this chart and can operate the platform: read candles and levels, switch symbol/timeframe, toggle layers, draw lines, run the backtest. I do not predict price. Gann, astro and SK are NOT PROVEN and I cite measured numbers.', 'بشوف الشارت ده وأقدر أشغّل المنصة: أقرا الشموع والمستويات، أغيّر العملة والفريم، أفتح وأقفل الطبقات، أرسم خطوط، وأشغّل الباكتست. مبتنبأش بالسعر. Gann والفلك وSK مش مثبتين وببني كلامي على أرقام اتقاست.')}</div>`}</div>
    <div class="cpq">${quick.map(([l, p]) => `<button class="btn" data-q="${esc(p)}">${l}</button>`).join('')}</div>
    <div class="cprow"><textarea id="cpIn" rows="2" placeholder="${T('Ask or tell it what to do...', 'اسأل أو قوله يعمل إيه...')}"></textarea><button class="btn on" id="cpSend">${T('Send', 'ابعت')}</button></div>
    <div class="cprow"><button class="btn" id="cpClear">${T('Clear chat', 'امسح الشات')}</button><span id="cpStat" class="muted"></span></div></div>`;
  const log = el.querySelector('#cpLog'), stat = el.querySelector('#cpStat'); log.scrollTop = log.scrollHeight;
  const add = (cls, html) => { app.cpLog.push(`<div class="cpm ${cls}">${html}</div>`); if (app.cpLog.length > 60) app.cpLog.shift(); log.insertAdjacentHTML('beforeend', app.cpLog[app.cpLog.length - 1]); log.scrollTop = log.scrollHeight; };
  el.querySelector('#cpProv').onchange = e => { st.prov = e.target.value; st.model = ''; app.save(); renderCopilot(app); };
  el.querySelector('#cpModel').onchange = e => { st.model = e.target.value.trim(); app.save(); };
  const b = el.querySelector('#cpBase'); if (b) b.onchange = e => { st.base = e.target.value.trim(); app.save(); };
  const sv = el.querySelector('#cpSave'); if (sv) sv.onclick = () => { const v = el.querySelector('#cpKey').value.trim(); if (v) { setKey(st.prov, v); renderCopilot(app); } };
  const fg = el.querySelector('#cpForget'); if (fg) fg.onclick = () => { setKey(st.prov, ''); renderCopilot(app); };
  el.querySelector('#cpClear').onclick = () => { app.cpLog = []; app.cpHist = []; renderCopilot(app); };
  const send = async txt => { txt = (txt || '').trim(); if (!txt || app.cpBusy) return; const key = st.prov === 'mock' ? 'x' : getKey(st.prov); if (!key) { stat.textContent = T('Paste and save a key first.', 'الصق المفتاح واحفظه الأول.'); return; } if (st.prov === 'custom' && !st.base) { stat.textContent = T('Enter the base URL.', 'اكتب الـURL.'); return; }
    app.cpBusy = true; stat.textContent = T('thinking...', 'بيفكر...'); add('me', fmtMsg(txt)); el.querySelector('#cpIn').value = '';
    try { await turn(app, app.cpHist, txt, { prov: st.prov, key, model: st.model || PROVIDERS[st.prov].model, base: st.base }, ev => { if (ev.type === 'tool') add('tool', '🔧 ' + esc(ev.name) + (Object.keys(ev.args).length ? ' ' + esc(JSON.stringify(ev.args)).slice(0, 120) : '') + (ev.res && ev.res.error ? ' → <span class="cperr">' + esc(ev.res.error) + '</span>' : '')); else if (ev.type === 'text') add('ai', '<span class="cpwho">BLACK WOLF AI</span><br>' + fmtMsg(ev.text)); }); stat.textContent = ''; }
    catch (e) { add('err', esc(e.message || String(e))); stat.textContent = e.kind === 'rate' ? T('rate limited', 'اتعدّى الحد') : ''; if (app.cpHist.length && app.cpHist[app.cpHist.length - 1].role === 'user') app.cpHist.pop(); }
    finally { app.cpBusy = false; } };
  el.querySelector('#cpSend').onclick = () => send(el.querySelector('#cpIn').value);
  el.querySelector('#cpIn').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(e.target.value); } };
  el.querySelectorAll('[data-q]').forEach(x => x.onclick = () => send(x.dataset.q));
}
