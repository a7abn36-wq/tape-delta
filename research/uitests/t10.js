const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/Access|WebSocket|Failed to load|fapi|fstream/.test(m.text()))errs.push('CE '+m.text().slice(0,160))});
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(4000);
for(const tf of ['1m','15m','1h','4h','1d','1w']){await p.evaluate(t=>document.querySelector('#tfs button[data-tf="'+t+'"]').click(),tf);await sl(3500);
 const info=await p.evaluate(()=>{const c=app.candles,l=c[c.length-1];return [c.length,new Date(l.t).toISOString(),new Date(l.t+app.tfMs()).toISOString()]});console.log(tf,JSON.stringify(info));
 if(['1m','4h','1w'].includes(tf))await p.screenshot({path:'/tmp/shots/cd_'+tf+'.png',clip:{x:0,y:60,width:390,height:330}});}
console.log(errs.join('\n'));await b.close()})();
