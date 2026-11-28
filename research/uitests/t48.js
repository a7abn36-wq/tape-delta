const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CE '+m.text().slice(0,150))});
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(5000);
await p.select('#sym','EURUSD');await sl(7000);
console.log(await p.evaluate(()=>JSON.stringify({sym:app.state.symbol,n:app.candles.length,last:app.candles.at(-1),src:app.src&&app.src.label,chip:document.querySelector('#feed').textContent,flags:['delta','cvd','scvd','flowsig','vp','liq'].map(k=>app.state.ind[k])})));
await iso(p,[]);await p.evaluate(()=>{app.chart.invalidate()});await sl(800);await p.screenshot({path:'/tmp/shots/fx_eurusd.png'});
await p.evaluate(()=>{document.querySelector('#side').classList.add('open');document.querySelector('#tabs button[data-t="stats"]').click()});await sl(600);await p.screenshot({path:'/tmp/shots/fx_stats.png'});
for(const tf of ['15m','1h']){await p.evaluate(tf=>{document.querySelector('#side').classList.remove('open');[...document.querySelectorAll('#tfs button')].find(x=>x.textContent===tf).click()},tf);await sl(9000);console.log(tf,await p.evaluate(()=>app.candles.length+' '+(app.candles.at(-1)||{}).c+' msg='+app.loadMsg+' st='+app.feedStatus))}
await p.select('#sym','BTCUSDT');await sl(7000);console.log('back to BTC',await p.evaluate(()=>JSON.stringify({n:app.candles.length,src:app.src.label,delta:app.state.ind.delta,bak:app.state.indBak})));
await p.select('#sym','USDJPY');await sl(5000);console.log('JPY',await p.evaluate(()=>app.candles.at(-1).c+' '+document.querySelector('#legend').textContent.slice(0,90)));
console.log(errs.slice(0,6).join('\n'));await b.close()})();
