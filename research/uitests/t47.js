const puppeteer=require('puppeteer-core');
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.goto('https://a7abn36-wq.github.io/tape-delta/index.html',{waitUntil:'load'});
const r=await p.evaluate(async()=>{const o=[];const body=JSON.stringify({symbols:{tickers:['EGX:COMI','EGX:EGX30','EGX:EAST']},columns:['name','close','open|15','high|15','low|15','close|15','volume|15','time|15','close[1]|15','time[1]|15','update_mode']});
 for(const h of [undefined,{'Content-Type':'text/plain;charset=UTF-8'}]){try{const x=await fetch('https://scanner.tradingview.com/egypt/scan',{method:'POST',headers:h,body});o.push((h?'text/plain':'nohdr')+' '+x.status+' '+(await x.text()).slice(0,300))}catch(e){o.push('FAIL '+e.message)}}
 try{const x=await fetch('https://scanner.tradingview.com/egypt/scan?x=1',{method:'POST',headers:{'Content-Type':'application/json'},body});o.push('json '+x.status)}catch(e){o.push('json FAIL')}
 return o});console.log(r.join('\n'));await b.close()})();
