const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
await p.evaluateOnNewDocument(()=>{localStorage.setItem('tapedelta.v2',JSON.stringify({symbol:'PEPEUSDT',tf:'15m'}))});
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(7000);
await iso(p,[]);await p.evaluate(()=>{const s=app.state;s.ind.delta=false;s.ind.cvd=false;s.ind.scvd=false;app.chart.invalidate()});await sl(800);
await p.screenshot({path:'/tmp/shots/sym_pepe.png'});console.log(errs.join('\n'));await b.close()})();
