const puppeteer=require('puppeteer-core');
const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
 const p=await b.newPage();
 await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await p.setUserAgent('Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36');
 const errs=[]; p.on('pageerror',e=>errs.push('PE '+e.message)); p.on('console',m=>{if(m.type()==='error'&&!/fapi|ERR_FAILED/.test(m.text()))errs.push('CE '+m.text().slice(0,200))});
 await p.goto('http://localhost:8123/index.html',{waitUntil:'load'}); await sl(2000);
 await p.click('#tfs button[data-tf="5m"]'); await sl(35000);
 const cdp=await p.createCDPSession();
 const touch=async(pts,type)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((q,i)=>({x:q[0],y:q[1],id:i}))});
 // pinch out
 const bw0=await p.evaluate(()=>app.chart.view.barW);
 await touch([[150,300],[250,300]],'touchStart');
 for(let k=1;k<=10;k++){await touch([[150-k*8,300],[250+k*8,300]],'touchMove');await sl(30);}
 await touch([],'touchEnd'); await sl(300);
 const bw1=await p.evaluate(()=>app.chart.view.barW);
 console.log('pinch barW',bw0,'->',bw1);
 // brush via touch
 await p.click('#tools button[data-tool="brush"]');
 await touch([[100,250]],'touchStart'); for(let k=1;k<=12;k++){await touch([[100+k*12,250+Math.sin(k)*25]],'touchMove');await sl(20);} await touch([],'touchEnd'); await sl(200);
 console.log('brush drawings',await p.evaluate(()=>app.drawingsFor().map(d=>d.type+':'+d.pts.length)));
 // text tool
 await p.click('#tools button[data-tool="text"]'); await touch([[200,400]],'touchStart'); await touch([],'touchEnd'); await sl(300);
 await p.type('#textIn','test note'); await p.keyboard.press('Enter'); await sl(300);
 // avwap tool
 await p.click('#tools button[data-tool="avwap"]'); await touch([[220,450]],'touchStart'); await touch([],'touchEnd'); await sl(400);
 console.log('drawings',await p.evaluate(()=>app.drawingsFor().map(d=>d.type+':'+(d.text||''))),'avwaps',await p.evaluate(()=>JSON.stringify(app.state.avwaps)));
 await p.screenshot({path:'/tmp/shots/c1_touch.png'});
 // light theme
 await p.click('#bTheme'); await sl(600); await p.screenshot({path:'/tmp/shots/c2_light.png'}); await p.click('#bTheme');
 // indicators sheet
 await p.click('#bInd'); await sl(500); await p.screenshot({path:'/tmp/shots/c3_ind.png'}); await p.click('#sheetX');
 // panel
 await p.click('#bSide'); await sl(500);
 for(const t of ['why','liq','data','stats']){ await p.click('#tabs button[data-t="'+t+'"]'); await sl(800); await p.screenshot({path:'/tmp/shots/c4_'+t+'.png'}); }
 console.log(errs.join('\n')); await b.close();
})();
