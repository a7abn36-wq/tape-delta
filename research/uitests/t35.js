const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(5000);
const res=await p.evaluate(async()=>{const {fetchKlines}=await import('./data.js');const {detectFlow,gateAbs}=await import('./flow.js');const {computeICT}=await import('./ict.js');const o=[];for(const s of ['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT']){for(const t of ['1m','5m','15m']){const c=await fetchKlines(app.src,s,t,700);const ict=computeICT(c,{'1m':6e4,'5m':3e5,'15m':9e5}[t],null);const raw=detectFlow(c,ict,60).filter(x=>x.kind==='ABS');const g=gateAbs(raw,c,ict,{});if(g.length)o.push([s,t,raw.length,g.length])}}return o});
console.log(JSON.stringify(res));await b.close()})();
