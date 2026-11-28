const puppeteer=require('puppeteer-core');
const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
 const p=await b.newPage();
 await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await p.setUserAgent('Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36');
 const errs=[]; p.on('pageerror',e=>errs.push('PE '+e.message)); p.on('console',m=>{if(m.type()==='error'&&!/fapi|ERR_FAILED/.test(m.text()))errs.push('CE '+m.text().slice(0,200))});
 await p.goto('http://localhost:8123/index.html',{waitUntil:'load'}); await sl(3000);
 await p.click('#tfs button[data-tf="1m"]'); await sl(80000);
 await p.screenshot({path:'/tmp/shots/b1_heat.png'});
 await p.select('#ctype','footprint'); 
 await p.evaluate(()=>{app.chart.view.barW=64;app.chart.view.right=app.candles.length+1;app.chart.invalidate()}); await sl(6000);
 await p.screenshot({path:'/tmp/shots/b2_fp.png'});
 console.log(JSON.stringify(await p.evaluate(()=>({ticks:[...app.ticks.entries()].map(([k,e])=>[new Date(k).toISOString().slice(11,16),e.status,e.arr.length]),recon:[...app.recon.values()].map(r=>[r.volDiffPct.toFixed(4),r.deltaDiffPct.toFixed(4),r.ok]),liq:app.liq.stats().snaps}))));
 console.log(errs.join('\n')); await b.close();
})();
