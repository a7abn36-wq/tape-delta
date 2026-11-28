const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));const URL=process.env.URL,TAG=process.env.TAG;
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});p.on('pageerror',e=>console.log('E',e.message));
await p.goto(URL);await sl(1500);
await p.evaluate(()=>{app.state.symbol='PAXGUSDT';app.state.tf='4h';app.state.zoneAlerts=false;app.save()});await p.reload({waitUntil:'load'});await sl(9000);
const shot=async(n)=>{const el=await p.evaluateHandle(()=>app.chart.cv.parentElement);await el.asElement().screenshot({path:'/tmp/shots/'+TAG+n+'.png'})};
await require('./iso.js')(p,['gSq','gFan']);await p.evaluate(()=>{app.state.ov.zz=8;app.state.ov.fanScale=0;app.chart.view.barW=4;app.chart.invalidate()});await sl(900);
console.log(await p.evaluate(()=>JSON.stringify([app.chart._ga.a.i-app.chart._ga.o.i,app.chart._ga.o.p,app.chart._ga.a.p])));await shot('big');
await b.close()})();
