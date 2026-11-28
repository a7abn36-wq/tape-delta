const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/Access|WebSocket|Failed to load|fapi|fstream/.test(m.text()))errs.push('CE '+m.text().slice(0,160))});
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(4500);
await p.evaluate(()=>{app.state.ind.vp=true;});
for(const m of ['session','day','week']){await p.evaluate(m=>{app.state.vpMode=m;return app.loadVP(true)},m);await sl(4500);
 console.log(m,JSON.stringify(await p.evaluate(()=>{const v=app.vp;return v&&{n:v.n,from:new Date(v.from).toISOString(),lo:v.lo,hi:v.hi,poc:v.poc,vah:v.vah,val:v.val,tot:v.total}})));
 if(m==='day')await p.screenshot({path:'/tmp/shots/vp_day.png'});}
// independent check of day total volume vs 1d candle volume
console.log('chk',JSON.stringify(await p.evaluate(async()=>{const m=await import('./data.js');const d=await m.fetchKlines(app.src,'BTCUSDT','1d',1);app.state.vpMode='day';await app.loadVP(true);return {dayVol:d[0].v,vpTotal:app.vp.total}})));
console.log(errs.join('\n'));await b.close()})();
