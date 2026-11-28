const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(4000);
console.log(JSON.stringify(await p.evaluate(async()=>{const {wyckoff}=await import('./wyckoff.js');const {fetchKlines}=await import('./data.js');const o=[];for(const s of ['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','PAXGUSDT'])for(const t of ['5m','15m','1h','4h']){try{const k=await fetchKlines(app.src,s,t,800);const w=wyckoff(k);if(w&&w.state!=='none')o.push([s,t,w.state,w.range.kind,w.ev&&w.ev.type])}catch(e){}}return o})));await b.close()})();
