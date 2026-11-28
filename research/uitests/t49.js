const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,isMobile:true});
p.on('requestfailed',r=>{if(r.url().includes('kraken'))console.log('FAIL',r.url(),r.failure().errorText)});
p.on('console',m=>{if(m.text().includes('kraken'))console.log('C',m.text().slice(0,200))});
await p.goto('http://localhost:8123/index.html');await sl(4000);await p.select('#sym','EURUSD');await sl(5000);
for(const tf of ['1h','1d']){await p.evaluate(tf=>{[...document.querySelectorAll('#tfs button')].find(x=>x.textContent===tf).click()},tf);await sl(9000);console.log(tf,await p.evaluate(()=>app.candles.length+' '+app.loadMsg))}
await b.close()})();
