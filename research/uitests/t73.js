const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});p.on('pageerror',e=>console.log('E',e.message));
await p.goto('http://localhost:8123/index.html');await sl(3000);
await p.evaluate(()=>document.querySelector('#bFw').click());await sl(5000);await p.screenshot({path:'/tmp/shots/fw1.png'});
console.log(await p.evaluate(()=>document.querySelector('#fwBody').innerText.slice(0,300)));await b.close()})();
