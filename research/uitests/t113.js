const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));const URL=process.env.URL,TAG=process.env.TAG;
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});p.on('pageerror',e=>console.log('E',e.message));
await p.goto(URL);await sl(1500);
await p.evaluate(()=>{app.state.symbol='PAXGUSDT';app.state.tf='4h';app.state.zoneAlerts=false;app.save()});await p.reload({waitUntil:'load'});await sl(9000);
await require('./iso.js')(p,['astro']);await p.evaluate(()=>{app.state.ov.stats=false;app.chart.view.barW=7});await sl(1500);
for(const yz of [1,8,25]){await p.evaluate(yz=>{app.chart.view.yz=yz;app.chart.invalidate()},yz);await sl(1200);const el=await p.evaluateHandle(()=>app.chart.cv.parentElement);await el.asElement().screenshot({path:`/tmp/shots/${TAG}_yz${yz}.png`});console.log(yz,await p.evaluate(()=>JSON.stringify(app.chart.rg.slice(0,2).map(Math.round))));}
await b.close()})();
