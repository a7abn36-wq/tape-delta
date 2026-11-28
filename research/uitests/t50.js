const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(7000);
await p.evaluate(()=>{app.state.ind.ict=true;const z=app.state.ict;for(const k in z)z[k]=['struct','fvg','ob','liq','swings'].includes(k);app.state.ind.flowsig=false;app.state.ind.delta=false;app.save&&app.save();app.chart.invalidate()});await sl(1500);console.log(await p.evaluate(()=>JSON.stringify({ind:app.state.ind.ict,z:app.state.ict,has:!!app.ict})));
const info=await p.evaluate(()=>{const c=app.chart;return {ict:app.state.ict,labels:c.labels.map(l=>({t:l.txt,x:Math.round(l.x),y:Math.round(l.y),w:Math.round(l.w)}))}});
console.log(JSON.stringify(info.labels.slice(0,40)));
await p.screenshot({path:'/tmp/shots/learn_before.png'});
const want=process.argv[2]||'BOS';const L=info.labels.find(l=>l.t===want&&l.x>10&&l.x<340&&l.y>30&&l.y<500)||info.labels.find(l=>l.t===want);
console.log('tap',JSON.stringify(L));
const box=await p.evaluate(()=>{const r=app.chart.cv.getBoundingClientRect();return {l:r.left,t:r.top}});
if(L){await p.touchscreen.tap(box.l+L.x+L.w/2,box.t+L.y-4);await sl(700);console.log('sheet hidden?',await p.evaluate(()=>document.querySelector('#sheet').hidden), await p.evaluate(()=>document.querySelector('#sheetT').textContent));await p.screenshot({path:'/tmp/shots/learn_sheet.png'});await p.evaluate(()=>document.querySelector('#sheet').hidden=true);await sl(400);await p.screenshot({path:'/tmp/shots/learn_hl.png'});}
console.log(errs.join('\n'));await b.close()})();
