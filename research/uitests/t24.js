const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(5000);
await p.evaluate(()=>{document.querySelector('#side').classList.add('open');document.querySelector('#tabs button[data-t=mag]').click()});
await iso(p,['magnet']);await p.evaluate(()=>app.renderMag());await sl(500);console.log(JSON.stringify(await p.evaluate(()=>app.magnetLines())));await p.screenshot({path:'/tmp/shots/mag_iso.png'});
// backtest alone
await p.evaluate(()=>{document.querySelector('#tabs button[data-t=bt]').click();app.bt={len:3000,rr:2,kz:false};app.runBT()});
for(let i=0;i<40;i++){await sl(1500);if(!(await p.evaluate(()=>app.btBusy)))break;}
await p.evaluate(()=>{const g=[...document.querySelectorAll('#pane-bt .grp')].find(x=>/Filters compared/.test(x.textContent));g.scrollIntoView()});await sl(300);
await p.screenshot({path:'/tmp/shots/bt_iso.png'});await b.close()})();
