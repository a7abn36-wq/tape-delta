const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
for(const L of ['en','ar']){const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/Access|WebSocket|Failed to load|fapi|fstream/.test(m.text()))errs.push('CE '+m.text().slice(0,160))});
await p.evaluateOnNewDocument(l=>localStorage.setItem('td_lang',l),L);
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(4500);
await p.evaluate(()=>{document.querySelector('#side').classList.add('open');document.querySelector('#tabs button[data-t=ai]').click()});await sl(1500);
await p.evaluate(()=>{document.querySelector('#side').scrollTop=0});
await p.screenshot({path:'/tmp/shots/ai_'+L+'.png'});console.log(L,errs.join('\n'));await p.close();}
await b.close()})();
