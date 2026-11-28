const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();p.on('pageerror',e=>console.log('E',e.message));p.on('console',m=>{if(m.type()=='error')console.log('C',m.text())});
await p.goto('http://localhost:8123/index.html');await sl(3000);console.log(await p.evaluate(()=>typeof app));await b.close()})();
