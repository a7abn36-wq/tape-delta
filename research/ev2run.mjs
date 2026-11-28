import { analyze2, Q } from '../ev2.js';
import { P } from '../evstats.js';
import fs from 'fs';
const kl=async(s,tf,N)=>{let all=[],end;for(let p=0;p<Math.ceil(N/1000);p++){const u=`https://data-api.binance.vision/api/v3/klines?symbol=${s}&interval=${tf}&limit=1000`+(end?`&endTime=${end}`:'');let r;for(let t=0;t<4;t++){r=await fetch(u);if(r.ok)break;await new Promise(z=>setTimeout(z,1500*(t+1)))}if(!r.ok)throw new Error(r.status);const k=await r.json();if(!k.length)break;all=k.concat(all);end=k[0][0]-1;if(k.length<1000)break}return all.map(x=>({t:x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]}))};
const per={'1h':3600e3,'4h':14400e3},NN={'1h':20000,'4h':12000},out={prereg:'research/PREREG_vpad_liq_hcv.md',params:{...P,...Q},run:new Date().toISOString(),rows:[]};
const f=x=>x.n?`n=${x.n} hit=${(x.hit*100).toFixed(1)}% gross=${(x.gross*1e4).toFixed(1)}bp net=${(x.net*1e4).toFixed(1)}bp p=${x.p?.toFixed(3)} ${x.pass?'PASS':'no'}`:'n=0';
for(const s of ['BTCUSDT','PAXGUSDT'])for(const tf of ['1h','4h']){
  const c=(await kl(s,tf,NN[tf])).filter(x=>x.t+per[tf]<=Date.now());const r=analyze2(c,per[tf],{shuffles:2000});const {lists,...rest}=r;
  out.rows.push({symbol:s,tf,from:new Date(c[0].t).toISOString().slice(0,10),to:new Date(c[c.length-1].t).toISOString().slice(0,10),...rest});
  console.log(s,tf,c.length);console.log('  VPAD events',r.vpad.events,'test',f(r.vpad.test));
  console.log('  LIQ s>=4 events',r.liq.events,'(all',r.liq.all,') test',f(r.liq.test));console.log('    s1',f(r.liq.buckets.s1),'| s2-3',f(r.liq.buckets.s2_3),'| s4+',f(r.liq.buckets.s4p));
  console.log('  HCV events',r.hcv.events,'test',f(r.hcv.test));
}
fs.writeFileSync(new URL('./results/ev2stats.json',import.meta.url),JSON.stringify(out));
