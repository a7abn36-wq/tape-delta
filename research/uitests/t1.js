const puppeteer=require('puppeteer-core');
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
 const p=await b.newPage();
 await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await p.setUserAgent('Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36');
 const errs=[]; p.on('pageerror',e=>errs.push('PE '+e.message)); p.on('console',m=>{if(m.type()==='error')errs.push('CE '+m.text().slice(0,200))});
 await p.goto(process.argv[2]||'https://a7abn36-wq.github.io/tape-delta/',{waitUntil:'load'});
 await new Promise(r=>setTimeout(r,12000));
 await p.screenshot({path:'/tmp/shots/a1.png'});
 const info=await p.evaluate(()=>({feed:document.querySelector('#feed').textContent,chip:document.querySelector('#chip').textContent,liq:window.app.liq.stats(),ticks:[...window.app.ticks.entries()].map(([k,e])=>[k,e.status,e.arr.length])}));
 console.log(JSON.stringify(info).slice(0,1500)); console.log(errs.join('\n'));
 await b.close();
})();
