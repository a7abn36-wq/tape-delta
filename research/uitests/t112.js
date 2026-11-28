const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));const URL=process.env.URL||'http://localhost:8123/index.html';
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});p.on('pageerror',e=>console.log('E',e.message));p.on('console',m=>{if(m.type()==='error')console.log('C',m.text().slice(0,200))});
await p.goto(URL);await sl(1500);
await p.evaluate(()=>{app.state.symbol='PAXGUSDT';app.state.tf='4h';app.state.zoneAlerts=false;app.save()});await p.reload({waitUntil:'load'});await sl(9000);
const iso=async(keep)=>{await require('./iso.js')(p,keep);await sl(900)};
const shot=async(n)=>{const el=await p.evaluateHandle(()=>app.chart.cv.parentElement);await el.asElement().screenshot({path:'/tmp/shots/'+n+'.png'})};
console.log(await p.evaluate(()=>app.candles.length));
const T=Date.now();
await p.evaluate(()=>{app.chart.view.barW=7});
await iso(['ovRegime','ovVol']);await shot('live_regime');

await iso(['gFan','gSq','gSo9','gWheel']);await shot('live_gann');
let t=Date.now();await iso(['astro']);await sl(1500);await shot('live_astro');console.log('astro ms',Date.now()-t);
console.log(await p.evaluate(()=>JSON.stringify(app.chart._ts)));
await b.close()})();
