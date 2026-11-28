const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));const URL=process.env.URL,TAG=process.env.TAG;
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});p.on('pageerror',e=>console.log('E',e.message));
await p.goto(URL);await sl(1500);
await p.evaluate(()=>{app.state.symbol='PAXGUSDT';app.state.tf='4h';app.state.zoneAlerts=false;app.save()});await p.reload({waitUntil:'load'});await sl(9000);
const shot=async(n)=>{const el=await p.evaluateHandle(()=>app.chart.cv.parentElement);await el.asElement().screenshot({path:'/tmp/shots/'+TAG+n+'.png'})};
await require('./iso.js')(p,['gWheel']);
for(const zz of [2,4,8]){const t=Date.now();await p.evaluate(zz=>{app.state.ov.zz=zz;app.chart.invalidate()},zz);await sl(1500);console.log('zz',zz,Date.now()-t-1500,'ms',await p.evaluate(()=>{const L=app.chart._ls;return L&&JSON.stringify({anch:L.anchors,tot:L.tot,p95:+L.p95.toFixed(3),strong:L.strong,base:+L.base.toFixed(3),all:+L.allRate.toFixed(3),rows:L.rows.map(r=>[r.ang,r.n,r.b,+r.rate.toFixed(2),+r.mean.toFixed(2),+r.sd.toFixed(2)])})}));if(zz===4)await shot('w4');}
// force alert: put a fake? no - find a level and test detector by shifting last candle
await p.evaluate(()=>{app.state.ov.zz=4;app.chart.invalidate()});await sl(800);
const ap=await p.evaluate(()=>{const c=app.visibleCandles(),L=app.chart._ls,A=app.chart._ga,sa=Math.sqrt(A.a.p);const top=L.top.map(t=>t.ang);let best=null;for(let k=-8;k<=8;k++){const ang=((k%8)+8)%8*45;if(!top.includes(ang))continue;const lv=(sa+k/4)**2;if(!best||Math.abs(lv-c[c.length-1].c)<Math.abs(best-c[c.length-1].c))best=lv}return best});
console.log('nearest top level',ap);
await p.evaluate(lv=>{const lc=app.candles[app.candles.length-1];lc.h=Math.max(lc.h,lv+1);lc.l=Math.min(lc.l,lv-1);app.chart._lsK=null;app.chart.invalidate()},ap);await sl(1200);await shot('walert');
await b.close()})();
