const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});p.on('pageerror',e=>console.log('E',e.message));
await p.setRequestInterception(true);p.on('request',q=>{if(q.url().includes('forward_log.json'))q.respond({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:require('fs').readFileSync('/tmp/sample_log.json','utf8')});else q.continue()});await p.goto('http://localhost:8123/index.html');await sl(3000);
await p.evaluate(()=>document.querySelector('#bFw').click());await sl(5000);await p.screenshot({path:'/tmp/shots/fw2.png'});
console.log(await p.evaluate(()=>document.querySelector('#fwBody').innerText.slice(0,300)));await b.close()})();
