const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});p.on('pageerror',e=>console.log('E',e.message));
await p.goto('https://a7abn36-wq.github.io/tape-delta/');await sl(1500);
await p.evaluate(()=>{app.state.symbol='PAXGUSDT';app.state.tf='30m';app.state.ind.wsk=true;app.state.zoneAlerts=false;app.save()});await p.reload({waitUntil:'load'});await sl(9000);
await iso(p,['wsk']);
console.log(await p.evaluate(()=>{const ch=app.chart,R=ch.sk;ch.view.barW=7;const q=R.seqs.filter(s=>s.fills.length&&s.fills[0].mode==='E1').slice(-2)[0];const i=Math.round(ch.idxOfT(q.fills[0].t))+14;ch.view.right=i;ch.cache={};ch.invalidate();return q.status+JSON.stringify(q.fills.map(f=>[f.f,f.pr.toFixed(1),f.out]))}));await sl(800);
await p.screenshot({path:'/tmp/shots/live4.png'});await b.close()})();
