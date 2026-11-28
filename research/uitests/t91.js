const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});p.on('pageerror',e=>console.log('E',e.message));
await p.goto('http://localhost:8123/index.html');await sl(1500);
await p.evaluate(()=>{app.state.symbol='PAXGUSDT';app.state.tf='30m';app.state.ind.wsk=true;app.save()});await p.reload({waitUntil:'load'});await sl(9000);
console.log(JSON.stringify(await p.evaluate(()=>[app.state.tf,app.tfMs(),app.candles.length,Object.keys(app.chart).filter(k=>k.startsWith('sk')),app.chart.sk&&Object.keys(app.chart.sk)])));
await b.close()})();
