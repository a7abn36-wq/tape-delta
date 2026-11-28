const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/fapi|fstream|ERR_FAILED|bybit|Failed to load resource/.test(m.text()))errs.push('CE '+m.text().slice(0,160))});
const mode=process.argv[2]||'normal';
if(mode==='nows'){await p.evaluateOnNewDocument(()=>{window.WebSocket=function(){throw new Error('blocked')}});}
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(5000);
const st=()=>p.evaluate(()=>[document.querySelector('#feed span').textContent,app.price,app.lastUpdate&&Date.now()-app.lastUpdate]);
console.log(mode,'chip1',JSON.stringify(await st()));await sl(8000);console.log(mode,'chip2',JSON.stringify(await st()));
await p.evaluate(()=>{document.querySelector('#feed').click()});await sl(9000);
await p.screenshot({path:'/tmp/shots/h_diag_'+mode+'.png'});
console.log(mode,'chip3',JSON.stringify(await st()));console.log(errs.join('\n'));await b.close()})();
