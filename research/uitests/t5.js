const puppeteer=require('puppeteer-core');
const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
 const p=await b.newPage();
 await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await p.setUserAgent('Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36');
 const errs=[]; p.on('pageerror',e=>errs.push('PE '+e.message)); p.on('console',m=>{if(m.type()==='error'&&!/fapi|ERR_FAILED|Ping received/.test(m.text()))errs.push('CE '+m.text().slice(0,200))});
 await p.goto('http://localhost:8123/index.html',{waitUntil:'load'}); await sl(2500);
 await p.click('#tfs button[data-tf="1m"]'); await sl(45000);
 await p.select('#ctype','footprint');
 await p.evaluate(()=>{app.chart.view.barW=90;app.chart.invalidate(); document.querySelector('#bRep').click();});
 await sl(500);
 await p.evaluate(()=>{app.replayBookJump(); $=null; document.querySelector('#side').classList.add('open'); document.querySelector('#tabs button[data-t=dom]').click()});
 await sl(4000);
 await p.evaluate(()=>{app.chart.view.barW=90;app.chart.invalidate()});
 for(let k=0;k<25;k++){ await p.evaluate(()=>app.replayStep()); await sl(150);} await sl(800);
 console.log(JSON.stringify(await p.evaluate(()=>({r:{idx:app.replay.idx,cur:app.replay.cur,n:app.candles.length},vis:app.visibleCandles().slice(-1)[0],book:!!app.replayBook(),info:document.querySelector('#rpInfo').textContent}))));
 await p.screenshot({path:'/tmp/shots/e1_replay_dom.png'});
 await p.evaluate(()=>document.querySelector('#tabs button[data-t=tape]').click()); await sl(500); await p.screenshot({path:'/tmp/shots/e2_replay_tape.png'});
 // pre-book moment: no book message
 await p.evaluate(()=>{app.replayPause(); app.replay.idx-=6; app.replay.cur=app.candles[app.replay.idx].t; app.ensureTicks(app.replay.cur); document.querySelector('#tabs button[data-t=dom]').click()}); await sl(4000);
 await p.evaluate(()=>{app.replayStep();app.replayStep();}); await sl(500);
 console.log(await p.evaluate(()=>document.querySelector('#pane-dom').textContent.slice(0,140)));
 console.log(errs.join('\n')); await b.close();
})();
