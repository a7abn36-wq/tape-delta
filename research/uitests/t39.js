const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(6000);
await p.evaluate(()=>document.querySelector('#side').classList.add('open'));for(const t of ['ai','stats','mtf']){await p.evaluate(t=>{const b=document.querySelector('#tabs button[data-t="'+t+'"]');b&&b.click()},t);await sl(800);
await p.screenshot({path:'/tmp/shots/theme_'+t+'.png'})}
console.log(await p.title(),errs.join('\n'));await b.close()})();
