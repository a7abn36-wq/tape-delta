const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/Access|WebSocket|Failed to load|fapi|fstream/.test(m.text()))errs.push('CE '+m.text().slice(0,160))});
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(4500);
await p.select('#ctype','footprint');await p.evaluate(()=>{app.chart.view.right=805;app.chart.invalidate()});await sl(3000);
console.log('right after clamp',await p.evaluate(()=>app.chart.view.right+' n='+app.candles.length));
await p.screenshot({path:'/tmp/shots/fix_empty.png'});
await p.select('#ctype','candles');await p.evaluate(()=>{app.chart.resetView()});await sl(500);
// event alerts: enable, then simulate new events by tampering baseline
const r=await p.evaluate(async()=>{app.state.evAl={choch:true,sweep:true,delta:true,touch:true};app.checkEvents();const V=app._ev;const before=Object.assign({},V);V.choch='x';V.sweep='y';V.delta='z';app.prevPrice=app.levels.pdh*1.001;app.price=app.levels.pdh*0.999;V.t={};app.checkEvents();return {before,toasts:[...document.querySelectorAll('#toasts .toast')].map(t=>t.textContent)}});
console.log(JSON.stringify(r));
await p.evaluate(()=>{document.querySelector('#side').classList.add('open');document.querySelector('#tabs button[data-t=alerts]').click()});await sl(1000);await p.screenshot({path:'/tmp/shots/al.png'});
console.log(errs.join('\n'));await b.close()})();
