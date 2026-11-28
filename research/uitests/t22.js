const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(5000);
await p.evaluate(()=>{document.querySelector('#side').classList.add('open');document.querySelector('#tabs button[data-t=mag]').click()});await sl(500);
console.log(JSON.stringify(await p.evaluate(()=>{const m=app.getMagnets();return m&&{n:m.pools.length,up:m.nearUp&&[m.nearUp.p,m.nearUp.score],dn:m.nearDown&&[m.nearDown.p,m.nearDown.score],px:m.px,top:m.pools.slice(0,4).map(o=>[o.side,o.p.toFixed(1),o.score,o.types.join('+')])}})));
await p.screenshot({path:'/tmp/shots/mag.png'});console.log(errs.join('\n'));await b.close()})();
