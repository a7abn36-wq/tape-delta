const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(2500);
await p.evaluate(()=>{app.state.tf='15m';app.save()});await p.reload({waitUntil:'load'});await sl(6000);
await iso(p,[]);await p.evaluate(()=>{app.state.ind.delta=false;app.state.ind.cvd=false;app.state.ind.scvd=false;app.chart.invalidate()});await sl(600);
await p.screenshot({path:'/tmp/shots/candles_glow.png'});
// perf: time N full redraws, with 120 bars visible and 400 bars visible
const perf=async(glow,bars)=>p.evaluate((glow,bars)=>{app.state.candleGlow=glow;const ch=app.chart;ch.view.barW=ch.plotW/bars;ch.view.right=app.candles.length+3;ch.draw();const N=40;const t0=performance.now();for(let i=0;i<N;i++){ch.draw();ch.cv.getContext('2d').getImageData(0,0,1,1)}return (performance.now()-t0)/N},glow,bars);
for(const bars of [100,400,700]){const a1=await perf(true,bars),a0=await perf(false,bars);console.log('bars',bars,'ms/draw glow',a1.toFixed(2),'off',a0.toFixed(2))}
await p.evaluate(()=>{app.state.candleGlow=false;app.chart.view.barW=8;app.chart.invalidate()});await sl(400);await p.screenshot({path:'/tmp/shots/candles_noglow.png'});
await p.evaluate(()=>{app.state.candleGlow=true;app.state.bgImg=true;const s=app.state;for(const k of ['ema9','ema21','vwap','vwapBands','liq','flowsig','magnet','wyckoff','ibor'])s.ind[k]=true;s.ind.ict=true;app.applyBg();app.recomputeICT&&app.recomputeICT(true);app.chart.cache={};app.chart.invalidate()});await sl(1500);
await p.evaluate(()=>{document.querySelector('#side').classList.add('open');document.querySelector('#tabs button[data-t="ai"]').click()});await sl(800);
await p.screenshot({path:'/tmp/shots/bg_alllayers.png'});console.log(errs.join('\n'));await b.close()})();
