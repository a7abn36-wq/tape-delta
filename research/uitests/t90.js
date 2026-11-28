const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});p.on('pageerror',e=>console.log('E',e.message));p.on('console',m=>{if(m.type()==='error')console.log('C',m.text().slice(0,150))});
await p.goto('http://localhost:8123/index.html');await sl(1500);
await p.evaluate(()=>{app.state.symbol='PAXGUSDT';app.state.tf='30m';app.state.ind.wsk=true;app.save()});await p.reload({waitUntil:'load'});await sl(9000);
await iso(p,['wsk']);await p.evaluate(()=>{app.chart.view.barW=+window.__bw||3;app.chart.cache={};app.chart.skK=null;app.chart.invalidate()});await sl(800);
console.log(JSON.stringify(await p.evaluate(()=>{const R=app.chart.sk;return R&&R.seqs?{n:R.seqs.length,st:R.seqs.slice(-8).map(q=>[q.d,q.status,q.fills.length,q.pend.length,!!q.b,!!q.cc])}:R})));
await p.screenshot({path:'/tmp/shots/sk2.png'});await b.close()})();
