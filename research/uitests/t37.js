const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(2500);
await p.evaluate(()=>{app.state.tf='1m';app.save()});await p.reload({waitUntil:'load'});await sl(6000);
await iso(p,['bubbles']);await p.evaluate(()=>{app.state.ind.bubbles=true;app.chart.invalidate()});await sl(9000);
console.log(await p.evaluate(()=>JSON.stringify(app.bub&&{n:app.bub.n,thr:app.bub.thr,big:app.bub.big.length,max:app.bub.max,t0:app.bub.t0,sym:app.bub.key})));
await p.screenshot({path:'/tmp/shots/bub_iso.png'});console.log(errs.join('\n'));await b.close()})();
