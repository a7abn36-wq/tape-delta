const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/Access|WebSocket|Failed to load|fapi|fstream/.test(m.text()))errs.push('CE '+m.text().slice(0,160))});
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(4500);
await p.evaluate(()=>{document.querySelector('#side').classList.add('open');document.querySelector('#tabs button[data-t=bt]').click()});await sl(500);
await p.evaluate(()=>{app.bt={len:6000,rr:2,kz:false};app.runBT()});
for(let i=0;i<40;i++){await sl(1500);if(!(await p.evaluate(()=>app.btBusy)))break;}
console.log(JSON.stringify(await p.evaluate(()=>{const r=app.btRes;return r&&{n:r.cn,trades:r.trades.length,V:r.V.map(v=>[v.en,v.st.n,v.st.n&&+v.st.avgR.toFixed(2)]),d:app.candles[5].d,st:{win:r.st.win,avgR:r.st.avgR,total:r.st.total,pf:r.st.pf,dd:r.st.dd},first:r.trades.slice(0,2),msg:app.btMsg}})));
await p.evaluate(()=>{const g=[...document.querySelectorAll('#pane-bt .grp')].find(x=>/Filters compared/.test(x.textContent));const sd=document.querySelector('#side');g.scrollIntoView();});await sl(300);await p.screenshot({path:'/tmp/shots/bt.png'});
console.log(errs.join('\n'));await b.close()})();
