import { compute, htfSeries } from './stats.js';
let reqs=0,errs=0;
const kl=async(s,tf,N)=>{let all=[],end;for(let p=0;p<Math.ceil(N/1000);p++){const u=`https://data-api.binance.vision/api/v3/klines?symbol=${s}&interval=${tf}&limit=1000`+(end?`&endTime=${end}`:'');let r;for(let t=0;t<4;t++){reqs++;r=await fetch(u);if(r.ok)break;errs++;await new Promise(z=>setTimeout(z,1500*(t+1)))}if(!r.ok)throw new Error(r.status);const k=await r.json();if(!k.length)break;all=k.concat(all);end=k[0][0]-1;if(k.length<1000)break}return all.map(x=>({t:x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5],d:2*+x[9]-+x[5]}))};
const syms=['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','PAXGUSDT'];
const cfg={'15m':{N:40000,per:900e3,htf:'1h',hp:3600e3},'1h':{N:20000,per:3600e3,htf:'4h',hp:14400e3}};
const pool={};const rows=[];
for(const s of syms)for(const tf of ['15m','1h']){const C=cfg[tf];const t0=Date.now();
 let c=(await kl(s,tf,C.N)).filter(x=>x.t+C.per<=Date.now());
 const h=(await kl(s,C.htf,Math.ceil(C.N*C.per/C.hp)+100)).filter(x=>x.t+C.hp<=Date.now());const hs=htfSeries(h);hs.dt=C.hp;
 const f=Date.now()-t0;
 for(const [lab,htf,sess] of [['none',null,'all'],['htf',hs,'all'],['lny',null,'lny']]){const t1=Date.now();const r=compute(c,htf,{sess});
  console.log(s,tf,lab,'n',r.n,new Date(r.tStart).toISOString().slice(0,10),'cut',new Date(r.tCut).toISOString().slice(0,10),'fetch',f,'comp',Date.now()-t1);
  for(const o of r.out)console.log('  ',o.id.padEnd(5),'tot',o.total,'k',o.k,'| test n',o.test.n,(o.test.win*100).toFixed(1)+'%','CI',(o.ci[0]*100).toFixed(0)+'-'+(o.ci[1]*100).toFixed(0),'R',o.test.avgR.toFixed(3),'base',(o.base*100).toFixed(1),o.verdict)}}
console.log('reqs',reqs,'errs',errs);
