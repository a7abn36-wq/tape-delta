const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));const URL=process.env.URL||'http://localhost:8123/index.html';
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});p.on('pageerror',e=>console.log('E',e.message));
await p.goto(URL);await sl(1500);
await p.evaluate(()=>{app.state.symbol='PAXGUSDT';app.state.tf='4h';app.state.zoneAlerts=false;app.save()});await p.reload({waitUntil:'load'});await sl(9000);
const iso=async(keep)=>{await require('./iso.js')(p,keep);await sl(900)};
const shot=async(n)=>{const el=await p.evaluateHandle(()=>app.chart.cv.parentElement);await el.asElement().screenshot({path:'/tmp/shots/'+n+'.png'})};
await p.evaluate(()=>{app.chart.view.barW=7});
await iso(['ovRegime','ovVol']);await shot('ov_regime');
await iso(['gFan','gSq','gSo9']);await p.evaluate(()=>{app.state.ov.anc=2;app.chart.invalidate()});await sl(600);await shot('ov_fan2');
await iso(['ovRegime','ovVol','gFan','gSq','gWheel','astro']);await p.evaluate(()=>{app.state.ov.anc=1;app.chart.invalidate()});
// replay
await p.evaluate(()=>document.querySelector('#bRep').click());await sl(500);
await p.evaluate(()=>document.querySelector('#rpBack').click());await sl(12000);
const info=async()=>p.evaluate(()=>JSON.stringify({idx:app.replay.idx,vis:app.visibleCandles().length,lastT:new Date(app.visibleCandles().slice(-1)[0].t).toISOString(),ts:app.chart._ts&&app.chart._ts.bars,ga:app.chart._ga&&app.chart._ga.a.i}));
console.log(await info());
for(let i=0;i<40;i++)await p.evaluate(()=>app.replayStep());
await p.evaluate(()=>{app.chart.view.right=app.replay.idx+6;app.chart.invalidate()});await sl(3000);console.log(await info());await shot('ov_replay');
// lookahead check: compute stats on truncated vs full dataset equals for older bars? compare regime kind at bar i with full
const chk=await p.evaluate(()=>{const full=app.candles;return 'n/a'});
// sheet
await p.evaluate(()=>{document.querySelector('#bRep').click()});await sl(500);
await p.evaluate(()=>app.openIndicators());await sl(500);await p.evaluate(()=>{const e=document.querySelector('[data-k=gFan]');e&&e.scrollIntoView()});await sl(300);await p.screenshot({path:'/tmp/shots/ov_sheet.png'});
await b.close()})();
