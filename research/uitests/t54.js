const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8123/index.html');await sl(2500);
await p.evaluate(()=>{const W=window.WebSocket;window.WebSocket=function(){throw new Error('blocked')};});
await p.evaluate(()=>document.querySelector('#bBm').click());await sl(30000);
console.log(await p.evaluate(()=>JSON.stringify({c:document.querySelector('#bmChips').textContent,snaps:app.bm.lm.snaps.length,tr:app.bm.trades.length})),errs.join('|'));await b.close()})();
