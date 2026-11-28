const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await p.goto('http://localhost:8123/index.html');await sl(1500);
await p.evaluate(()=>{app.state.symbol='PAXGUSDT';app.state.tf='30m';app.state.ind.wsk=true;app.save()});await p.reload({waitUntil:'load'});await sl(9000);
console.log(JSON.stringify(await p.evaluate(()=>app.chart.sk.seqs.map(s=>({d:s.d,st:s.status,o:s.o.p,a:s.a.p,b:s.b&&s.b.p,c:s.cc&&s.cc.p,m0:new Date(s.m0t).toISOString().slice(5,16),end:s.endT&&new Date(s.endT).toISOString().slice(5,16),pend:s.pend.map(q=>q.pr.toFixed(1)),fills:s.fills.map(f=>[f.mode,f.f,f.pr.toFixed(1),f.out])})),null,0)));await b.close()})();
