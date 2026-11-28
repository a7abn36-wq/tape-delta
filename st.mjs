import { compute, htfSeries } from './stats.js';
const kl=async(s,tf,N)=>{let all=[],end;for(let p=0;p<Math.ceil(N/1000);p++){const u=`https://data-api.binance.vision/api/v3/klines?symbol=${s}&interval=${tf}&limit=1000`+(end?`&endTime=${end}`:'');const k=await (await fetch(u)).json();if(!k.length)break;all=k.concat(all);end=k[0][0]-1}return all.map(x=>({t:x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5],d:2*+x[9]-+x[5]}))};
const c=(await kl('BTCUSDT','15m',5000));const tf=900e3;const cc=c.filter(x=>x.t+tf<=Date.now());
const h=(await kl('BTCUSDT','1h',2000));const hs=htfSeries(h);hs.dt=3600e3;
for(const [lab,htf,sess] of [['none',null,'all'],['htf',hs,'all'],['lny',null,'lny']]){const t0=Date.now();const r=compute(cc,htf,{sess});console.log(lab,'ms',Date.now()-t0,'n',r.n,new Date(r.tStart).toISOString().slice(0,10),'cut',new Date(r.tCut).toISOString().slice(0,10));
for(const o of r.out)console.log(' ',o.id,'tot',o.total,'k',o.k,'train',o.train.n,(o.train.win*100).toFixed(0)+'%',o.train.avgR.toFixed(2),'| test n',o.test.n,'w/l/t',o.test.w,o.test.l,o.test.t,(o.test.win*100).toFixed(0)+'%',o.test.avgR.toFixed(2),'base',(o.base*100).toFixed(0)+'%',o.verdict)}
