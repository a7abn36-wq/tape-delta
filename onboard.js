// First-run onboarding, install guide, data notices, and terms. Arabic + English. Informational only, NOT financial advice.
// Stored locally only: localStorage 'bw_onb' = {v, t, lang}. No accounts, no analytics.
import { isAr, setLang } from './i18n.js';
const KEY = 'bw_onb', TERMS_V = 1;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const onbDone = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); return !!o && o.v >= TERMS_V; } catch { return false; } };
const mark = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: TERMS_V, t: Date.now() })); } catch {} };
let deferred = null; window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const T = (a, e) => isAr() ? a : e;

export const NOTICES = () => [
  ['Crypto (Binance, Kraken)', 'كريبتو (Binance وKraken)', 'REAL', 'Public exchange data read from your browser. Live, but your connection can drop; the app shows when the feed is down.', 'بيانات عامة من البورصة بتتقرا من متصفحك. لايف، بس النت ممكن يقطع والتطبيق بيوضح لما الفيد يقع.'],
  ['EGX (Egyptian stocks)', 'البورصة المصرية EGX', 'DELAYED', 'Delayed about 15 minutes. Informational only. Intraday candles are built from 1-minute price snapshots (PARTIAL: wicks can be missing). Daily history comes from Yahoo. EGX30 4h/1d/1w are DERIVED from Yahoo 1h.', 'متأخرة حوالي 15 دقيقة. للعلم بس. شموع الإنترداي بتتبني من لقطات سعر كل دقيقة (PARTIAL: ممكن الفتايل تنقص). اليومي من Yahoo. شموع EGX30 4h و1d و1w (DERIVED) من ساعة Yahoo.'],
  ['Grey source warning', 'تحذير مصدر رمادي', 'GREY', 'EGX data comes from Yahoo Finance and the TradingView scanner. Their terms limit use to personal, non-commercial use and forbid redistribution. This is not a licensed feed. A licensed feed (for example EGID) can be plugged in later.', 'بيانات EGX جاية من Yahoo Finance وماسح TradingView. شروطهم بتحصر الاستخدام في الشخصي غير التجاري وبتمنع إعادة التوزيع. ده مش فيد مرخّص. ممكن نوصّل فيد مرخّص (زي EGID) بعدين.'],
  ['Twelve Data / Gemini', 'Twelve Data وGemini', 'PRIVATE', 'Optional. You paste your own key. It stays in this browser (session only unless you tick Remember) and is sent only to its own provider. Free plans are for personal use.', 'اختياري. بتلصق مفتاحك انت. بيفضل في المتصفح ده (للجلسة بس إلا لو اخترت تفتكره) وبيتبعت لمزوده بس. الخطط المجانية للاستخدام الشخصي.'],
  ['Indicators and tests', 'المؤشرات والاختبارات', 'NOT PROVEN', 'No indicator here is proven to predict price. Backtests and statistics describe the past only. Where a test shows no edge, the app says so.', 'ولا مؤشر هنا ثبت إنه بيتنبأ بالسعر. الباك تست والإحصائيات بتوصف الماضي بس. لو الاختبار مفيهوش ميزة التطبيق بيقول كده.']
];
export const termsHTML = () => {
  const L = (e, a) => `<li>${esc(T(a, e))}</li>`;
  return `<ul>${[
    L('Black Wolf Terminal is an information and education tool. It is NOT financial, investment, legal or tax advice, and not an offer or a recommendation to buy or sell anything.', 'Black Wolf Terminal أداة معلومات وتعليم. مش نصيحة مالية ولا استثمارية ولا قانونية ولا ضريبية، ومش عرض ولا توصية بشراء أو بيع أي حاجة.'),
    L('Trading and investing can lose all your money. You are solely responsible for your decisions. Nothing here promises profit, a win rate or a probability.', 'التداول والاستثمار ممكن يخسّرك كل فلوسك. انت المسؤول الوحيد عن قراراتك. مفيش هنا وعد بربح أو نسبة نجاح أو احتمال.'),
    L('Data comes from third parties and can be delayed, wrong, missing or stop at any time. EGX data is delayed about 15 minutes. The service is provided as is, with no warranty.', 'البيانات من أطراف تانية وممكن تتأخر أو تغلط أو تنقص أو تقف في أي وقت. بيانات EGX متأخرة حوالي 15 دقيقة. الخدمة زي ما هي من غير أي ضمان.'),
    L('Some sources (Yahoo Finance, TradingView) allow personal, non-commercial use only. Use the data for yourself. Do not resell or redistribute it.', 'بعض المصادر (Yahoo Finance وTradingView) بتسمح بالاستخدام الشخصي غير التجاري بس. استخدم البيانات لنفسك. متبيعهاش ومتعيدش توزيعها.'),
    L('API keys you paste (Gemini, Twelve Data) are yours. They stay in your browser and are sent only to their own provider. We never see or store them. Do not share your key.', 'مفاتيح الـAPI اللي بتلصقها (Gemini وTwelve Data) بتاعتك. بتفضل في متصفحك وبتتبعت لمزودها بس. إحنا مبنشوفهاش ولا بنخزنها. متشاركش مفتاحك.'),
    L('There are no accounts and no analytics. Your settings are saved in your browser only. The data proxy (Cloudflare) sees your IP address to limit abuse.', 'مفيش حسابات ولا تحليلات. إعداداتك بتتحفظ في متصفحك بس. بروكسي البيانات (Cloudflare) بيشوف عنوان الـIP بتاعك عشان يحدّ من الإساءة.'),
    L('Names like Binance, Kraken, TradingView, Yahoo, Google, Twelve Data and EGX belong to their owners. This app is not affiliated with or endorsed by them.', 'أسماء زي Binance وKraken وTradingView وYahoo وGoogle وTwelve Data وEGX ملك أصحابها. التطبيق مش تابع لهم ولا معتمد منهم.')
  ].join('')}</ul>`;
};
export const noticesHTML = () => NOTICES().map(n => `<div style="margin:8px 0"><b>${esc(T(n[1], n[0]))}</b> <span class="tag PARTIAL" style="margin:0 6px">${esc(n[2])}</span><div class="note">${esc(T(n[4], n[3]))}</div></div>`).join('');
export function installHTML() {
  const ua = navigator.userAgent, ios = /iphone|ipad|ipod/i.test(ua), and = /android/i.test(ua);
  const S = (h, a, e) => `<div style="margin:8px 0"><b>${esc(h)}</b><div class="note">${esc(T(a, e))}</div></div>`;
  return (standalone() ? `<div class="note">${esc(T('التطبيق متثبت وشغال كتطبيق.', 'The app is installed and running as an app.'))}</div>` : '') +
    (and ? S('Android (Chrome)', 'اضغط ⋮ فوق على اليمين، بعدين "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية".', 'Tap the ⋮ menu (top right), then "Install app" or "Add to Home screen".') : '') +
    (ios ? S('iPhone / iPad (Safari)', 'افتح الرابط في Safari، اضغط زرار المشاركة (المربع والسهم)، بعدين "إضافة إلى الشاشة الرئيسية".', 'Open the link in Safari, tap Share (square with arrow), then "Add to Home Screen".') : '') +
    (!and && !ios ? S('Windows / Mac (Chrome, Edge)', 'دوّر على أيقونة التثبيت في شريط العنوان، أو القايمة ⋮ بعدين "تثبيت Black Wolf".', 'Look for the install icon in the address bar, or the ⋮ menu, then "Install Black Wolf".') : '') +
    S(T('ملاحظة', 'Note'), 'بعد التثبيت التطبيق بيشتغل بملء الشاشة. لو ظهر شريط "نسخة جديدة" اضغطه.', 'After installing, the app runs full screen. If a "new version" bar appears, tap it.') +
    (deferred ? `<button class="btn" id="obInst">${esc(T('ثبّت دلوقتي', 'Install now'))}</button>` : '');
}
function shell(title, body, foot) {
  const old = $('#obModal'); if (old) old.remove();
  const m = document.createElement('div'); m.id = 'obModal'; m.setAttribute('data-noi18n', '1'); m.dir = isAr() ? 'rtl' : 'ltr';
  m.style.cssText = 'position:fixed;inset:0;z-index:120;background:#000d;display:flex;align-items:center;justify-content:center;padding:10px';
  m.innerHTML = `<div style="background:var(--panel);border:1px solid var(--line);border-radius:12px;max-width:520px;width:100%;max-height:92vh;overflow:auto;padding:14px"><div style="font-weight:800;font-size:16px;margin-bottom:6px;color:var(--cy)">${title}</div><div id="obB">${body}</div><div id="obF" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;justify-content:flex-end">${foot}</div></div>`;
  document.body.appendChild(m); const b = $('#obInst', m); if (b) b.onclick = async () => { try { deferred.prompt(); await deferred.userChoice; } catch {} };
  return m;
}
const langBtns = () => `<button class="btn" data-l="ar">العربية</button><button class="btn" data-l="en">English</button>`;
// Full first-run flow: language -> welcome/terms -> data notices -> install -> accept
export function showOnboarding(onDone) {
  const step = n => {
    const ar = isAr(), nx = ar ? 'التالي' : 'Next', bk = ar ? 'رجوع' : 'Back';
    let m;
    if (n === 0) { m = shell('Black Wolf Terminal Δ', `<div class="note" style="font-size:14px">اختار اللغة / Choose language</div>`, langBtns()); m.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { setLang(b.dataset.l); step(1); }); return; }
    if (n === 1) { m = shell(T('أهلا بيك في Black Wolf Terminal', 'Welcome to Black Wolf Terminal'), `<div class="note" style="font-size:13px">${esc(T('منصة شارتات للتحليل: أوردر فلو، ICT/SMC، بيانات كريبتو وأسهم مصر. كل حاجة متعلّمة بـ REAL أو DERIVED أو PARTIAL أو PROXY أو NOT PROVEN. اللي مفيهوش ميزة بنقول "no edge" بوضوح.', 'A charting platform: order flow, ICT/SMC, crypto and Egyptian stocks. Everything is labelled REAL, DERIVED, PARTIAL, PROXY or NOT PROVEN. Where a test shows no edge, we say "no edge".'))}</div><div style="margin-top:8px;padding:8px;border:1px solid var(--gold);border-radius:8px;color:var(--gold)">${esc(T('مش نصيحة مالية. للمعلومات والتعليم بس.', 'Not financial advice. Information and education only.'))}</div>`, `<button class="btn" id="obN">${nx}</button>`); $('#obN').onclick = () => step(2); return; }
    if (n === 2) { m = shell(T('ملاحظات البيانات', 'Data notices'), noticesHTML(), `<button class="btn" id="obP">${bk}</button><button class="btn" id="obN">${nx}</button>`); $('#obP').onclick = () => step(1); $('#obN').onclick = () => step(3); return; }
    if (n === 3) { m = shell(T('تثبيت التطبيق (اختياري)', 'Install the app (optional)'), installHTML(), `<button class="btn" id="obP">${bk}</button><button class="btn" id="obN">${nx}</button>`); $('#obP').onclick = () => step(2); $('#obN').onclick = () => step(4); return; }
    m = shell(T('الشروط وإخلاء المسؤولية', 'Terms and disclaimer'), termsHTML() + `<label style="display:flex;gap:8px;align-items:flex-start;margin-top:10px"><input type="checkbox" id="obC"><span>${esc(T('قرأت وفاهم إن ده مش نصيحة مالية وإني مسؤول عن قراراتي.', 'I have read this. It is not financial advice and I am responsible for my own decisions.'))}</span></label>`, `<button class="btn" id="obP">${bk}</button><button class="btn" id="obGo" disabled style="opacity:.5">${esc(T('ابدأ', 'Start'))}</button>`);
    $('#obP').onclick = () => step(3); const c = $('#obC'), g = $('#obGo'); c.onchange = () => { g.disabled = !c.checked; g.style.opacity = c.checked ? 1 : .5; };
    g.onclick = () => { mark(); m.remove(); if (onDone) onDone(); };
  };
  step(0);
}
// Reopen any page later from Settings
export function showPage(kind) {
  const pages = { terms: [T('الشروط وإخلاء المسؤولية', 'Terms and disclaimer'), termsHTML()], data: [T('ملاحظات البيانات', 'Data notices'), noticesHTML()], install: [T('تثبيت التطبيق', 'Install the app'), installHTML()] };
  const p = pages[kind]; const m = shell(p[0], p[1], `<button class="btn" id="obX">${esc(T('إغلاق', 'Close'))}</button>`); $('#obX').onclick = () => m.remove(); m.onclick = e => { if (e.target === m) m.remove(); };
}
export const settingsLinks = () => `<div style="margin:10px 0;display:flex;gap:6px;flex-wrap:wrap" data-noi18n="1"><button class="btn" data-ob="data">${esc(T('ملاحظات البيانات', 'Data notices'))}</button><button class="btn" data-ob="install">${esc(T('تثبيت التطبيق', 'Install'))}</button><button class="btn" data-ob="terms">${esc(T('الشروط', 'Terms'))}</button><button class="btn" data-ob="again">${esc(T('أعد شاشة البداية', 'Show welcome again'))}</button></div>`;
export function bindSettingsLinks(root) { root.querySelectorAll('[data-ob]').forEach(b => b.onclick = () => { const k = b.dataset.ob; if (k === 'again') { const sh = document.querySelector('#sheet'); if (sh) sh.hidden = true; showOnboarding(); } else showPage(k); }); }
// ---- move from the old address: settings only (never keys). IndexedDB history is reloaded on the new site. ----
const NEW_URL = 'https://blackwolf-terminal.pages.dev/', SKIP = /key|bw_onb|bw_egx_proxy|bw_ai_conn/i;
export function applyMigration() {
  try { if (!location.hash.startsWith('#mig=')) return; const o = JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(5))))); let n = 0; for (const k in o) if (!SKIP.test(k) && typeof o[k] === 'string') { localStorage.setItem(k, o[k]); n++; } if (n) { location.replace(location.pathname + location.search); return; } history.replaceState(null, '', location.pathname + location.search); } catch (e) { console.warn('migration failed', e); }
}
export function migrationBanner() {
  if (!/github\.io$/.test(location.hostname) || document.getElementById('migBar')) return;
  const d = document.createElement('div'); d.id = 'migBar'; d.setAttribute('data-noi18n', '1'); d.dir = isAr() ? 'rtl' : 'ltr';
  d.style.cssText = 'position:fixed;left:8px;right:8px;bottom:70px;z-index:110;background:#0b1220;border:1px solid var(--gold);border-radius:10px;padding:10px;font-size:13px;display:flex;gap:8px;align-items:center;flex-wrap:wrap';
  d.innerHTML = `<span style="flex:1;min-width:200px">${esc(T('المنصة اتنقلت لعنوان جديد. العنوان ده هيتقفل قريب.', 'The platform moved to a new address. This one will be closed soon.'))}</span><button class="btn" id="migGo">${esc(T('انقل إعداداتي وافتح الجديد', 'Move my settings and open the new site'))}</button><button class="btn" id="migX">×</button>`;
  document.body.appendChild(d); d.querySelector('#migX').onclick = () => d.remove();
  d.querySelector('#migGo').onclick = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!SKIP.test(k)) o[k] = localStorage.getItem(k); } const b = btoa(unescape(encodeURIComponent(JSON.stringify(o)))); if (b.length > 1.5e6) { alert(T('الإعدادات كبيرة أوي، هنفتح الموقع الجديد من غيرها.', 'Settings are too large, opening the new site without them.')); location.href = NEW_URL; return; } location.href = NEW_URL + '#mig=' + b; };
}
