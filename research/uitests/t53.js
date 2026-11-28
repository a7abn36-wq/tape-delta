const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(3000);
if(process.argv[2]==='rest'){await p.evaluateOnNewDocument(()=>{});}
await p.evaluate(()=>document.querySelector('#bBm').click());
const wait=+process.argv[3]||70;await sl(wait*1000);
console.log(await p.evaluate(()=>JSON.stringify({chips:document.querySelector('#bmChips').textContent,snaps:app.bm.lm.snaps.length,trades:app.bm.trades.length,mode:app.bm.lm.mode,tm:app.bm.tmode,ev:app.bm._events().map(e=>e.cls+e.kind).join(','),read:document.querySelector('#bmRead').innerText.slice(-500)})));
const t0=Date.now();await p.evaluate(()=>app.bm.draw());console.log('draw ms (headless)',Date.now()-t0);
await p.screenshot({path:'/tmp/shots/bm1.png'});const eh=await p.evaluate(()=>{const h=app.bm.hits.find(h=>h.ev);return h&&{x:h.x,y:h.y}});if(eh){const rr=await p.evaluate(()=>document.querySelector('#bmCv').getBoundingClientRect().toJSON());await p.touchscreen.tap(rr.left+eh.x,rr.top+eh.y);await sl(500);console.log('EV sheet:',await p.evaluate(()=>document.querySelector('#sheetT').textContent));await p.evaluate(()=>{document.querySelector('#sheetX').click()});await sl(300);}
// tap a cell and a bubble
const info=await p.evaluate(()=>({hit:app.bm.hits[0]&&{x:app.bm.hits[0].x,y:app.bm.hits[0].y},r:document.querySelector('#bmCv').getBoundingClientRect().toJSON(),W:app.bm.v&&app.bm.v.plotW}));
console.log(JSON.stringify(info));
if(info.hit){await p.touchscreen.tap(info.r.left+info.hit.x,info.r.top+info.hit.y);await sl(600);console.log('bubble sheet:',await p.evaluate(()=>document.querySelector('#sheetT').textContent+' hidden='+document.querySelector('#sheet').hidden));await p.screenshot({path:'/tmp/shots/bm_bubble.png'});await sl(1000);await p.evaluate(()=>document.querySelector('#sheetX').click());await sl(300);}
await p.touchscreen.tap(info.r.left+info.W*0.7,info.r.top+120);await sl(600);console.log('cell sheet:',await p.evaluate(()=>document.querySelector('#sheetT').textContent+' hidden='+document.querySelector('#sheet').hidden));await p.screenshot({path:'/tmp/shots/bm_cell.png'});
console.log(errs.join('\n'));await b.close()})();
