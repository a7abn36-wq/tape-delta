const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(3000);
for(const [t,f] of [['5m','wy_spring'],['15m','wy_range']]){
await p.evaluate((t)=>{app.state.symbol='BNBUSDT';app.state.tf=t;app.save()},t);await p.reload({waitUntil:'load'});await sl(5500);
await p.evaluate(()=>{document.querySelector('#side').classList.add('open');document.querySelector('#tabs button[data-t=wy]').click()});
await iso(p,['wyckoff']);await p.evaluate(()=>{app.chart.view.right=app.candles.length+3;app.chart.invalidate();app.renderWy()});await sl(600);
await p.screenshot({path:'/tmp/shots/'+f+'.png'});}
console.log(errs.join('\n'));await b.close()})();
