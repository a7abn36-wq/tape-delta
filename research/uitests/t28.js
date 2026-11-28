const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(5000);
console.log(JSON.stringify(await p.evaluate(async()=>{const {wyckoff}=await import('./wyckoff.js');const {fetchKlines}=await import('./data.js');let c=[],end;for(let q=0;q<5;q++){const k=await fetchKlines(app.src,'BTCUSDT','15m',1000,end);c=k.concat(c);end=k[0].t-1}
const cnt={};const ex=[];for(let i=200;i<=c.length;i+=12){const w=wyckoff(c.slice(0,i));const key=w?w.state+(w.range?':'+w.range.kind:''):'null';cnt[key]=(cnt[key]||0)+1;if(w&&w.ev&&ex.length<6)ex.push([i,w.ev.type,w.range.kind,+w.ev.depth.toFixed(2),+w.ev.vol.toFixed(2)])}return {n:c.length,cnt,ex}})));await b.close()})();
