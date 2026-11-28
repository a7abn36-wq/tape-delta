const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(2500);
let found=null;
for(const [sy,tf] of [['BTCUSDT','15m'],['ETHUSDT','15m'],['SOLUSDT','15m'],['BNBUSDT','15m'],['XRPUSDT','15m'],['BTCUSDT','1h'],['ETHUSDT','1h']]){
await p.evaluate((a)=>{app.state.tf=a[1];app.state.symbol=a[0];app.save()},[sy,tf]);await p.reload({waitUntil:'load'});await sl(6000);
await iso(p,['wyckoff','wySig']);await sl(400);
const S=await p.evaluate(()=>app.getWySigs().map(s=>[s.i,s.dir]));console.log(sy,tf,JSON.stringify(S.slice(-5)),await p.evaluate(()=>app.candles.length));
if(S.length){found=[sy,tf,S[S.length-1]];break}}
if(found){const n=await p.evaluate(()=>app.candles.length);const i=found[2][0];
await p.evaluate((a)=>{const ch=app.chart;ch.view.barW=8;ch.view.right=Math.min(a[1]+4,a[0]+25);ch.invalidate()},[i,n]);await sl(600);
await p.screenshot({path:'/tmp/shots/wysig.png'});
await p.evaluate(()=>{document.querySelector('#side').classList.add('open');document.querySelector('#tabs button[data-t="wy"]').click()});await sl(500);
await p.evaluate(()=>{app.state.ind.wySig=true});
await p.evaluate(()=>document.querySelector('#wyBtRun').click());await sl(15000);
await p.evaluate(()=>{const el=document.querySelector('#pane-wy');el.scrollTop=el.scrollHeight});await sl(400);
await p.screenshot({path:'/tmp/shots/wypane.png'});console.log(await p.evaluate(()=>JSON.stringify(app.wyRes&&app.wyRes.st&&{n:app.wyRes.st.n,win:app.wyRes.st.win,avg:app.wyRes.st.avgR})))}
console.log(errs.join('\n'));await b.close()})();
