const puppeteer=require('puppeteer-core');
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.goto('https://a7abn36-wq.github.io/tape-delta/index.html',{waitUntil:'load'});
const r=await p.evaluate((TF)=>new Promise(res=>{
 const out={bars:[],msgs:[]};const rnd=()=>'qs_'+Math.random().toString(36).slice(2,12), cs='cs_'+Math.random().toString(36).slice(2,12);
 const enc=o=>{const s=JSON.stringify(o);return '~m~'+s.length+'~m~'+s};
 let ws;try{ws=new WebSocket('wss://data.tradingview.com/socket.io/websocket')}catch(e){res({err:e.message});return}
 const send=(m,p)=>ws.send(enc({m,p}));
 ws.onopen=()=>{out.open=1;send('set_auth_token',['unauthorized_user_token']);send('chart_create_session',[cs,'']);send('resolve_symbol',[cs,'sds_sym_1','={"symbol":"EGX:COMI","adjustment":"splits"}']);send('create_series',[cs,'s1','s1','sds_sym_1',TF,300,'']);};
 ws.onerror=()=>{out.error=1};
 ws.onmessage=ev=>{const s=String(ev.data);if(/~m~\d+~m~~h~\d+/.test(s)){ws.send(s.match(/~m~\d+~m~(~h~\d+)/)? '~m~'+s.match(/~h~\d+/)[0].length+'~m~'+s.match(/~h~\d+/)[0]:'');}
  for(const part of s.split(/~m~\d+~m~/).filter(Boolean)){if(part.startsWith('~h~'))continue;try{const j=JSON.parse(part);out.msgs.push(j.m||'x');if(j.m==='timescale_update'){const a=j.p[1].s1.s;for(const k of a)out.bars.push(k.v)}if(j.m==='symbol_resolved'){out.sym=j.p[2].name+' '+j.p[2].exchange+' '+j.p[2].currency_code+' '+(j.p[2].delay_seconds)+' '+j.p[2].session}if(j.m==='critical_error'||j.m==='symbol_error')out.e=JSON.stringify(j).slice(0,200)}catch(e){}}};
 setTimeout(()=>{res({open:out.open,error:out.error,n:out.bars.length,first:out.bars[0],last:out.bars[out.bars.length-1],sym:out.sym,e:out.e,msgs:[...new Set(out.msgs)].slice(0,12)});try{ws.close()}catch(e){}},9000)}),'15');
console.log(JSON.stringify(r,null,0));
const r2=await p.evaluate(async()=>{try{const x=await fetch('https://scanner.tradingview.com/egypt/scan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({symbols:{tickers:['EGX:COMI']},columns:['close','close|15','time|15']})});return x.status+' '+(await x.text()).slice(0,120)}catch(e){return 'FAIL '+e.message}});console.log('scanner from github.io page:',r2);
await b.close()})();
