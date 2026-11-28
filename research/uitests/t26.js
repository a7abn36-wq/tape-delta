const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(4500);
for(const [sym,tf] of [['BTCUSDT','15m'],['BTCUSDT','1h'],['ETHUSDT','15m'],['ETHUSDT','1h'],['BTCUSDT','4h'],['PAXGUSDT','1h'],['SOLUSDT','1h']]){
 await p.evaluate((s,t)=>{app.state.symbol=s;app.state.tf=t;app.save()},sym,tf);await p.reload({waitUntil:'load'});await sl(5000);
 console.log(sym,tf,JSON.stringify(await p.evaluate(()=>{const w=app.getWy();return w&&{st:w.state,k:w.range&&w.range.kind,h:w.range&&+(w.range.H/w.A).toFixed(1),bars:w.bars,ev:w.ev&&w.ev.type}})));}
console.log(errs.join('\n'));await b.close()})();
