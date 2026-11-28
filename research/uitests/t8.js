const puppeteer=require('puppeteer-core');
const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
 const p=await b.newPage();
 await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await p.setUserAgent('Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36');
 const errs=[]; p.on('pageerror',e=>errs.push('PE '+e.message)); p.on('console',m=>{if(m.type()==='error'&&!/fapi|ERR_FAILED|Ping received/.test(m.text()))errs.push('CE '+m.text().slice(0,200))});
 await p.goto('http://localhost:8123/index.html',{waitUntil:'load'}); await sl(4000);
 await p.select('#sym','PAXGUSDT'); await sl(1500); await p.evaluate(()=>document.querySelector('#tfs button[data-tf="15m"]').click()); await sl(9000);
 await p.screenshot({path:'/tmp/shots/g1_chart.png'});
 await p.evaluate(()=>{document.querySelector('#side').classList.add('open'); document.querySelector('#tabs button[data-t=gold]').click()}); await sl(3000);
 await p.screenshot({path:'/tmp/shots/g2_pane.png'});
 console.log(JSON.stringify(await p.evaluate(()=>({atr:app.gold&&app.gold.atr,corr:app.gold&&app.gold.corr,n:app.gold&&app.gold.corrN,px:app.goldPx}))));
 console.log(errs.join('\n')); await b.close();
})();
