const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const port=process.argv[2],name=process.argv[3];const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto('http://localhost:'+port+'/index.html',{waitUntil:'load'});await sl(4500);
await p.select('#ctype','footprint');await p.evaluate(()=>{app.chart.view.right=app.candles.length-0.5;app.chart.invalidate()});await sl(11000);
console.log(name,JSON.stringify(await p.evaluate(()=>({bw:app.chart.view.barW,right:app.chart.view.right,ticks:app.ticks.size}))));
await p.screenshot({path:'/tmp/shots/'+name+'.png'});console.log(errs.join('\n'));await b.close()})();
