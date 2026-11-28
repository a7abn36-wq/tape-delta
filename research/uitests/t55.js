const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8123/index.html');await sl(3000);await p.evaluate(()=>document.querySelector('#bBm').click());
await p.evaluate(()=>{app.bm._hs=0.1});await sl(95000);
console.log(await p.evaluate(()=>localStorage.getItem('bm_stats_v1').slice(0,1500)));
await p.evaluate(()=>{document.querySelector('#bmStat').scrollIntoView()});await sl(500);await p.screenshot({path:'/tmp/shots/bm4.png'});
console.log('errs',errs.join('|'));await b.close()})();
