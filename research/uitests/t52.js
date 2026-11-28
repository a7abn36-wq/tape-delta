const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(12000);
await iso(p,['ict']);await p.evaluate(()=>{localStorage.setItem('td_lang','ar');app.state.ind.ict=true;const z=app.state.ict;for(const k in z)z[k]=['struct','swings'].includes(k);app.save&&app.save();app.chart.invalidate()});await sl(5000);console.log(await p.evaluate(()=>JSON.stringify({ind:app.state.ind.ict,z:app.state.ict,has:!!app.ict})));
const info=await p.evaluate(()=>{const c=app.chart;return {ict:app.state.ict,labels:c.labels.map(l=>({t:l.txt,x:Math.round(l.x),y:Math.round(l.y),w:Math.round(l.w)}))}});
console.log(JSON.stringify(info.labels.slice(0,40)));
await p.screenshot({path:'/tmp/shots/learn_before.png'});
const want=process.argv[2]||'BOS';const L=info.labels.filter(l=>l.t===want&&l.x>10&&l.x<340&&l.y>30&&l.y<700).sort((a,b)=>(process.argv[3]==='top'?a.y-b.y:b.y-a.y))[0];
console.log('tap',JSON.stringify(L));
const box=await p.evaluate(()=>{const r=app.chart.cv.getBoundingClientRect();return {l:r.left,t:r.top}});
if(L){await p.touchscreen.tap(box.l+L.x+L.w/2,box.t+L.y-4);await sl(250);await p.mouse.click(box.l+L.x+L.w/2,box.t+L.y-4);for(const d of [100,300,900]){await sl(d===100?100:d===300?200:600);console.log('t+'+d,'hidden=',await p.evaluate(()=>document.querySelector('#sheet').hidden),'side open=',await p.evaluate(()=>!!document.querySelector('#side.open')))}await p.screenshot({path:'/tmp/shots/learn_sheet.png'});}
await sl(1200);await p.touchscreen.tap(box.l+L.x+L.w/2,box.t+L.y-4);await sl(500);console.log('late backdrop tap hidden=',await p.evaluate(()=>document.querySelector('#sheet').hidden));console.log(errs.join('\n'));await b.close()})();
