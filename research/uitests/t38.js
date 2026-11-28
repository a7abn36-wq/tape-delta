const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(2500);
for(const [sy,tf] of [['ETHUSDT','15m'],['PAXGUSDT','15m'],['SOLUSDT','15m'],['BTCUSDT','1m'],['ETHUSDT','1h'],['BNBUSDT','15m']]){
await p.evaluate((tf)=>{app.state.tf=tf[1];app.state.symbol=tf[0];app.save()},[sy,tf]);await p.reload({waitUntil:'load'});await sl(6000);
await iso(p,['wyckoff']);await sl(500);
const info=await p.evaluate(()=>{const W=app.getWy();return W&&W.range?{s0:W.range.s0,hi:W.range.hi,lo:W.range.lo,n:app.candles.length,ev:(W.events||[]).length,ph:W.phase}:null});console.log(sy,tf,JSON.stringify(info));
if(info){await p.evaluate((i)=>{const ch=app.chart;ch.view.right=i.n+6;ch.view.barW=Math.max(3,ch.plotW/(i.n+6-i.s0+4));ch.invalidate()},info);await sl(600);
await p.screenshot({path:'/tmp/shots/wy_iso.png'});break}}
console.log(errs.join('\n'));await b.close()})();
