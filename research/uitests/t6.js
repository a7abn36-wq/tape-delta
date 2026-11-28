const puppeteer=require('puppeteer-core');
const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
 const p=await b.newPage();
 await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await p.setUserAgent('Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36');
 const errs=[]; p.on('pageerror',e=>errs.push('PE '+e.message)); p.on('console',m=>{if(m.type()==='error'&&!/fapi|ERR_FAILED|Ping received/.test(m.text()))errs.push('CE '+m.text().slice(0,200))});
 await p.goto('http://localhost:8123/index.html',{waitUntil:'load'}); await sl(2500);
 await p.click('#tfs button[data-tf="1m"]'); await sl(6000);
 // open planner via button, fill from setup
 await p.evaluate(()=>document.querySelector('#bPlan').click()); await sl(500);
 await p.screenshot({path:'/tmp/shots/f1_form.png'});
 // trade A: long, tight so closes soon; B pending below price
 const r=await p.evaluate(()=>{const px=app.price; const a=app.addTrade('long',px,px-6,px+6,100); const b=app.addTrade('long',px-12,px-30,px+40,100); return [px,a.err||a.t.status,b.err||b.t.status]});
 console.log('placed',JSON.stringify(r));
 // catch-up trade: created 10 min ago using real klines
 const cu=await p.evaluate(async()=>{const k=app.candles; const n=k.length; const base=k[n-9]; const seg=k.slice(n-8,n-1); const hi=Math.max(...seg.map(x=>x.h)); const entry=base.c; const sl=Math.min(...seg.map(x=>x.l))-5000; const tp=Math.min(hi,entry+1e9);
   const t={id:'cu1',sym:'BTCUSDT',dir:'long',entry:entry,sl:sl,tp:tp>entry?tp-0.01:entry+1,risk:100,status:'pending',created:base.t+30000,lastCheck:Math.ceil((base.t+30000)/60e3)*60e3,why:'catch-up test',note:''};
   app.state.trades.push(t); await app.catchUp('BTCUSDT',app.src); return [t.status,t.result,t.R,entry,tp]});
 console.log('catchup',JSON.stringify(cu));
 await sl(40000);
 await p.evaluate(()=>app.openPlanner()); await sl(500);
 console.log(JSON.stringify(await p.evaluate(()=>app.state.trades.map(t=>[t.id.slice(0,4),t.status,t.result,t.R&&+t.R.toFixed(2),t.mae&&+t.mae.toFixed(2),t.mfe&&+t.mfe.toFixed(2)]))));
 await p.evaluate(()=>{document.querySelector('#sheetB').scrollTop=0; document.querySelector('.card').scrollTop=520}); await sl(300);
 await p.screenshot({path:'/tmp/shots/f2_journal.png'});
 await p.evaluate(()=>document.querySelector('#sheetX').click()); await sl(300);
 await p.evaluate(()=>{const px=app.price; app.addTrade('short',px,px+40,px-60,100)}); await sl(500);
 await p.screenshot({path:'/tmp/shots/f3_chart.png'});
 console.log(errs.join('\n')); await b.close();
})();
