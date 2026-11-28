// Layer + stats panel for FVG fill speed and stop-hunt. Rules: research/PREREG_fvg_sh.md. All numbers are measured, none is a forecast.
import { fvgEvents, stopHunts, analyze, P } from './evstats.js';
import { isAr } from './i18n.js';
import { drawEV2, ev2Html, ev2Frozen, explainBlock } from './ev2layer.js';
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
let FR = null, frTried = false;
function cacheFor(ch, c) { const key = c.length + ':' + c[c.length - 1].t + ':' + c[0].t; if (ch._evK === key) return ch._ev; const lastN = Math.min(c.length, 1500), off = c.length - lastN, cc = off ? c.slice(off) : c; const F = fvgEvents(cc), S = stopHunts(cc).events; ch._evK = key; ch._ev = { off, F, S }; return ch._ev; }
export { drawEV2 };
const dtf = t => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
function fvgExplain(ar, e, c, off) { const T = (a, b) => ar ? b : a, bull = e.d > 0, i = e.i + off, gp = (e.top - e.bot) / c[i].c * 100;
  return { t: 'FVG ' + (e.j >= 0 ? e.s + 'c' : ''), h: explainBlock(ar, T('Fair value gap: three candles where the first candle and the third do not overlap, so price skipped a price range. The box is that gap. The number is how many candles price took to come back to the start of the gap.', 'فجوة القيمة العادلة (FVG): تلات شموع الأولى والتالتة مش متداخلين، يعني السعر قفز على مدى سعري. المربع هو الفجوة. الرقم هو عدد الشموع اللي السعر أخدها يرجع لبداية الفجوة.'),
    T(`${bull ? 'Bullish' : 'Bearish'} gap formed ${dtf(c[i].t)}, size ${gp.toFixed(2)}% of price (at least 0.25 ATR). ` + (e.j >= 0 ? `Price came back to the start of the gap after ${e.s} candle(s).` : e.open ? 'Not filled yet, still inside the 60 candle window.' : 'Not filled within 60 candles.'), `فجوة ${bull ? 'صاعدة' : 'هابطة'} اتكونت ${dtf(c[i].t)}، حجمها ${gp.toFixed(2)}% من السعر (على الأقل 0.25 ATR). ` + (e.j >= 0 ? `السعر رجع لبداية الفجوة بعد ${e.s} شمعة.` : e.open ? 'لسه ما اتملتش وفي نافذة الـ60 شمعة.' : 'ما اتملتش خلال 60 شمعة.')),
    T('MEASURED, NOT PROVEN. The tested idea: slow fill continues the gap direction, fast fill reverses. See the stats panel for n, hit rate and net result. Not a forecast.', 'مقاس، مش مثبت. الفكرة المختبرة: الملء البطيء بيكمّل اتجاه الفجوة والسريع بيعكس. شوف البانل للـn والنسبة والصافي. مش توقع.')) }; }
function shExplain(ar, e, c, off) { const T = (a, b) => ar ? b : a, up = e.d > 0, r = e.r + off, k = e.k + off, base = (() => { let s = 0, m = 0; for (let q = Math.max(0, k - 20); q < k; q++) { s += c[q].v; m++; } return m ? s / m : NaN; })();
  return { t: up ? 'SH↑' : 'SH↓', h: explainBlock(ar, T('Stop hunt: price poked through an old swing ' + (up ? 'low' : 'high') + ' for 1 or 2 candles on weak volume, then the next candle closed back inside the level on strong volume.', 'صيد ستوب: السعر خرق ' + (up ? 'قاع' : 'قمة') + ' سوينج قديمة لشمعة أو اتنين بحجم ضعيف، وبعدين الشمعة اللي بعدها قفلت جوه المستوى بحجم قوي.'),
    T(`Level ${e.level.toFixed(2)} broken ${dtf(c[k].t)} (${e.m} candle${e.m > 1 ? 's' : ''}, volume ${(c[k].v / base * 100).toFixed(0)}% of the 20-candle average, needed below 100%). Rejection candle ${dtf(c[r].t)} closed back inside on ${(c[r].v / base * 100).toFixed(0)}% of average (needed above 120%). Marked as a possible ${up ? 'long' : 'short'}.`, `المستوى ${e.level.toFixed(2)} اتكسر ${dtf(c[k].t)} (${e.m} شمعة، حجمها ${(c[k].v / base * 100).toFixed(0)}% من متوسط 20 شمعة، المطلوب أقل من 100%). شمعة الرفض ${dtf(c[r].t)} قفلت جوه بحجم ${(c[r].v / base * 100).toFixed(0)}% من المتوسط (المطلوب أكتر من 120%). متعلّم كصفقة ${up ? 'شراء' : 'بيع'} محتملة.`),
    T('MEASURED, NOT PROVEN. The pattern is rare, so the sample is too small for a verdict. Not a forecast.', 'مقاس، مش مثبت. النمط نادر فالعينة صغيرة على إنها تدّي حكم. مش توقع.')) }; }
export function drawEV(ch, g, c, th, i0, i1) {
  ch.evHits = []; const ind = ch.app.state.ind; if ((!ind.evFvg && !ind.evSh) || c.length < 60) return;
  const ar = isAr(), mh = ch.lay.mainH, X = i => ch.xOf(i), Y = p => ch.ymap(p), E = cacheFor(ch, c), off = E.off, bw = ch.view.barW, last = c.length - 1;
  g.save(); g.beginPath(); g.rect(0, 0, ch.plotW, mh); g.clip(); g.font = '10px ui-monospace,Menlo,monospace'; g.textBaseline = 'middle';
  if (ind.evFvg) {
    const vis = E.F.filter(e => (e.i + off) <= i1 + 1 && ((e.j >= 0 ? e.j + off : last) >= i0 - 1)).slice(-22);
    for (const e of vis) { const a = e.i - 2 + off, b = e.j >= 0 ? e.j + off : last, col = e.d > 0 ? '#00f0ff' : '#ff3df0', x0 = X(a) - bw / 2, x1 = X(b) + bw / 2, y0 = Y(e.top), y1 = Y(e.bot);
      g.globalAlpha = e.j >= 0 ? .13 : .22; g.fillStyle = col; g.fillRect(x0, Math.min(y0, y1), Math.max(2, x1 - x0), Math.max(2, Math.abs(y1 - y0)));
      g.globalAlpha = .9; g.strokeStyle = col; g.lineWidth = 1; g.setLineDash(e.j >= 0 ? [] : [4, 3]); g.strokeRect(x0, Math.min(y0, y1), Math.max(2, x1 - x0), Math.max(2, Math.abs(y1 - y0))); g.setLineDash([]);
      ch.evHits.push({ x: x0, y: Math.min(y0, y1) - 10, w: Math.max(2, x1 - x0), h: Math.abs(y1 - y0) + 12, k: 'f', f: () => fvgExplain(ar, e, c, off) });
      if (e.j >= 0) { g.fillStyle = col; g.textAlign = 'center'; g.fillText(e.s + 'c', X(b), Math.min(y0, y1) - 6); g.beginPath(); g.arc(X(b), Y(e.near), 2.5, 0, 7); g.fill(); } }
  }
  if (ind.evSh) {
    for (const e of E.S) { const r = e.r + off; if (r < i0 - 1 || r > i1 + 1) continue; const up = e.d > 0, x = X(r), yl = Y(e.level), yp = Y(up ? c[r].l : c[r].h), s = 6, col = '#ffc400';
      g.globalAlpha = .75; g.strokeStyle = col; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(e.pivot + off), yl); g.lineTo(x + bw, yl); g.stroke(); g.setLineDash([]);
      g.globalAlpha = 1; g.fillStyle = col; g.beginPath(); if (up) { g.moveTo(x, yp + 4); g.lineTo(x - s, yp + 4 + s * 1.6); g.lineTo(x + s, yp + 4 + s * 1.6); } else { g.moveTo(x, yp - 4); g.lineTo(x - s, yp - 4 - s * 1.6); g.lineTo(x + s, yp - 4 - s * 1.6); } g.closePath(); g.fill();
      ch.evHits.push({ x: x - 14, y: (up ? yp : yp - 30), w: 28, h: 30, k: 'm', f: () => shExplain(ar, e, c, off) });
      g.textAlign = 'center'; g.fillText(up ? 'SH↑' : 'SH↓', x, up ? yp + 4 + s * 1.6 + 9 : yp - 4 - s * 1.6 - 9); }
  }
  g.globalAlpha = 1; g.textAlign = 'left'; g.fillStyle = '#ffc400'; g.font = '10px system-ui'; const t = [ind.evFvg ? (ar ? 'FVG: عدد الشموع لحد الملء · مش مثبت' : 'FVG: candles to fill · NOT PROVEN') : '', ind.evSh ? (ar ? 'SH: كسر بحجم قليل ورفض بحجم كبير · مش مثبت' : 'SH: low-vol break, high-vol rejection · NOT PROVEN') : ''].filter(Boolean);
  t.forEach((s, k) => g.fillText(s, 6, mh - 44 - k * 12)); g.restore();
}
const bp = x => (x * 1e4).toFixed(1) + 'bp', pc = x => (x * 100).toFixed(0) + '%';
function verdict(x, T) { if (!x || !x.n) return T('no events', 'مفيش أحداث'); if (x.n < P.minN) return T('sample too small (n<30)', 'العينة صغيرة (n<30)'); return x.pass ? T('passes the pre-registered test, one window only, NOT PROVEN', 'عدّى الاختبار المسجّل، نافذة واحدة بس، مش مثبت') : T('no evidence', 'مفيش دليل'); }
function line(x, T) { if (!x || !x.n) return `<span class="muted">${T('no events', 'مفيش أحداث')}</span>`; return `n=${x.n} · ${T('hit', 'نجاح')} ${pc(x.hit)} · ${T('gross', 'إجمالي')} ${bp(x.gross)} · <b>${T('net', 'صافي')} ${bp(x.net)}</b> · p=${isNaN(x.p) ? '-' : x.p.toFixed(3)}<br><span class="muted">${verdict(x, T)}</span>`; }
export function renderEV(app) {
  const el = document.querySelector('#pane-ev'); if (!el) return; const ar = isAr(), T = (e, x) => ar ? x : e, I = app.state.ind;
  const c = app.visibleCandles(), R = c.length >= 300 ? analyze(c, { shuffles: 500 }) : null;
  const tg = (k, l) => `<label class="chk"><input type="checkbox" data-ev="${k}" ${I[k] ? 'checked' : ''}> ${l}</label>`;
  let h = `<div class="grp">${T('FVG fill speed and stop hunt', 'سرعة ملء FVG وصيد الستوب')} · ${T('MEASURED', 'مقاس')}</div>
  ${tg('evFvg', T('Layer: FVG zones with candles-to-fill', 'طبقة: مناطق FVG وعدد الشموع لحد الملء'))}${tg('evSh', T('Layer: stop-hunt markers (SH)', 'طبقة: علامات صيد الستوب (SH)'))}
  <div class="note">${T('Rules were written before testing (research/PREREG_fvg_sh.md). Cost 8 bps round trip, 10-candle window, last 40% of candles is the test set, random-time control, 12 tests so p must be below 0.0042. Nothing here is a forecast.', 'القواعد اتكتبت قبل الاختبار (research/PREREG_fvg_sh.md). التكلفة 8 bps ذهاب وإياب، نافذة 10 شموع، آخر 40% من الشموع هي عينة الاختبار، مقارنة بتوقيتات عشوائية، و12 اختبار فيعني p لازم تبقى أقل من 0.0042. ده مش توقع.')}</div>`;
  if (!R) h += `<div class="note">${T('Needs at least 300 loaded candles. Zoom out or wait for history to load.', 'محتاج 300 شمعة محمّلة على الأقل. صغّر الشارت أو استنى التاريخ يتحمّل.')}</div>`;
  else { const f = R.fvg, s = R.sh;
    h += `<div class="grp">${esc(app.state.symbol)} ${esc(app.state.tf)} · ${R.n} ${T('candles loaded', 'شمعة محمّلة')} · ${T('test set from candle', 'عينة الاختبار من شمعة')} ${R.cut}</div>
    <div class="note"><b>FVG</b> ${f.total} ${T('gaps', 'فجوة')} · ${T('filled within 60 candles', 'اتملت خلال 60 شمعة')} ${f.filled} (${pc(f.fillRate)}) · ${T('median candles to fill (train)', 'وسيط الشموع للملء (تدريب)')} ${isNaN(R.med) ? '-' : R.med}</div>
    <div class="note">${T('Slow fill, continuation trade (with the gap direction)', 'ملء بطيء، صفقة استمرار (مع اتجاه الفجوة)')}:<br>${line(f.slow, T)}</div>
    <div class="note">${T('Fast fill, reversion trade (against the gap direction)', 'ملء سريع، صفقة ارتداد (عكس اتجاه الفجوة)')}:<br>${line(f.fast, T)}</div>
    <div class="note"><b>${T('Stop hunt', 'صيد الستوب')}</b> ${s.events} ${T('events', 'حدث')} · ${s.per1000.toFixed(2)} ${T('per 1000 candles', 'لكل 1000 شمعة')} · ${T('share of swing-level breaches', 'نسبة من كل كسور السوينج')} ${isNaN(s.share) ? '-' : pc(s.share)} (${s.breaches}) · ${T('long', 'شراء')} ${s.byDir.long} / ${T('short', 'بيع')} ${s.byDir.short}</div>
    <div class="note">${T('Reversal trade after the rejection candle (test set)', 'صفقة الانعكاس بعد شمعة الرفض (عينة الاختبار)')}:<br>${line(s.test, T)}</div>`; }
  h += `<div class="grp">${T('Frozen research run (10k+ candles, pre-registered)', 'نتايج بحث متجمّدة (أكتر من 10 آلاف شمعة، مسجّلة قبل الاختبار)')}</div><div id="evFr" class="note">${FR ? '' : T('loading…', 'بيحمّل…')}</div>`;
  h += ev2Html(app, T); el.innerHTML = h; ev2Frozen(el, T); el.querySelectorAll('[data-ev]').forEach(x => x.onchange = () => { I[x.dataset.ev] = x.checked; app.save(); app.chart.cache = {}; app.chart.invalidate(); });
  const showFr = () => { const d = el.querySelector('#evFr'); if (!d) return; if (!FR) { d.textContent = T('research file not available', 'ملف البحث مش متاح'); return; }
    d.innerHTML = FR.rows.map(r => `<b>${esc(r.symbol)} ${esc(r.tf)}</b> <span class="muted">${r.from} → ${r.to}</span><br>FVG ${r.fvg.total} / ${T('slow', 'بطيء')}: n=${r.fvg.slow.n} ${T('net', 'صافي')} ${bp(r.fvg.slow.net)} p=${r.fvg.slow.p.toFixed(3)} · ${T('fast', 'سريع')}: n=${r.fvg.fast.n} ${T('net', 'صافي')} ${bp(r.fvg.fast.net)} p=${r.fvg.fast.p.toFixed(3)}<br>SH ${r.sh.events} ${T('events', 'حدث')} (${r.sh.per1000.toFixed(2)}/1000) · ${T('test', 'اختبار')} n=${r.sh.test.n} ${r.sh.test.n ? T('net', 'صافي') + ' ' + bp(r.sh.test.net) : ''}`).join('<hr>') + `<div class="muted">${T('Pass needs n>=30, net>0 and p<0.0042. Result: ' + FR.rows.reduce((a, r) => a + [r.fvg.slow, r.fvg.fast, r.sh.test].filter(x => x.pass).length, 0) + ' of 12 pass.', 'النجاح محتاج n>=30 وصافي>0 وp<0.0042. النتيجة: ' + FR.rows.reduce((a, r) => a + [r.fvg.slow, r.fvg.fast, r.sh.test].filter(x => x.pass).length, 0) + ' من 12 عدّوا.')}</div>`; };
  if (FR) showFr(); else if (!frTried) { frTried = true; fetch('./research/results/evstats.json').then(r => r.json()).then(j => { FR = j; showFr(); }).catch(() => showFr()); }
}
