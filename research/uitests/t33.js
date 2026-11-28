const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(5000);
await iso(p,['cvdDiv','delta','scvd']);await p.evaluate(()=>{app.state.ind.scvd=false;app.chart.invalidate()});await sl(500);
console.log(JSON.stringify(await p.evaluate(()=>app.chart.dv&&app.chart.dv.slice(-4).map(d=>[d.type,d.i2,app.candles.length]))));
await p.screenshot({path:'/tmp/shots/div_iso.png'});console.log(errs.join('\n'));await b.close()})();
