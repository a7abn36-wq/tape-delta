const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(5000);
await p.evaluate(()=>{document.querySelector('#side').classList.add('open');document.querySelector('#tabs button[data-t=reg]').click()});
await iso(p,['regime']);await p.evaluate(()=>app.renderReg());await sl(500);
console.log(JSON.stringify(await p.evaluate(async()=>{const m=await import('./regime.js');return m.regime(app.candles)})));
await p.screenshot({path:'/tmp/shots/reg_iso.png'});
await p.evaluate(()=>{document.querySelector('#tabs button[data-t=bt]').click();app.bt={len:3000,rr:2,kz:false};app.runBT()});
for(let i=0;i<40;i++){await sl(1500);if(!(await p.evaluate(()=>app.btBusy)))break;}
console.log(JSON.stringify(await p.evaluate(()=>app.btRes.V.map(v=>[v.en,v.st.n,v.st.n&&+v.st.avgR.toFixed(2)]))));
console.log(errs.join('\n'));await b.close()})();
