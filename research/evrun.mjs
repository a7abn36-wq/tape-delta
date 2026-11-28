import { analyze, P } from '../evstats.js';
import fs from 'fs';
const kl=async(s,tf,N)=>{let all=[],end;for(let p=0;p<Math.ceil(N/1000);p++){const u=`https://data-api.binance.vision/api/v3/klines?symbol=${s}&interval=${tf}&limit=1000`+(end?`&endTime=${end}`:'');let r;for(let t=0;t<4;t++){r=await fetch(u);if(r.ok)break;await new Promise(z=>setTimeout(z,1500*(t+1)))}if(!r.ok)throw new Error(r.status);const k=await r.json();if(!k.length)break;all=k.concat(all);end=k[0][0]-1;if(k.length<1000)break}return all.map(x=>({t:x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]}))};
const per={'1h':3600e3,'4h':14400e3},NN={'1h':20000,'4h':12000},out={prereg:'research/PREREG_fvg_sh.md',params:P,run:new Date().toISOString(),rows:[]};
for(const s of ['BTCUSDT','PAXGUSDT'])for(const tf of ['1h','4h']){
  const c=(await kl(s,tf,NN[tf])).filter(x=>x.t+per[tf]<=Date.now());const r=analyze(c,{shuffles:2000});const {lists,...rest}=r;
  out.rows.push({symbol:s,tf,from:new Date(c[0].t).toISOString().slice(0,10),to:new Date(c[c.length-1].t).toISOString().slice(0,10),testFrom:new Date(c[r.cut].t).toISOString().slice(0,10),...rest});
  const f=x=>x.n?`n=${x.n} hit=${(x.hit*100).toFixed(1)}% gross=${(x.gross*1e4).toFixed(1)}bp net=${(x.net*1e4).toFixed(1)}bp p=${x.p?.toFixed(3)} ${x.pass?'PASS':'no'}`:'n=0';
  console.log(s,tf,c.length,'candles',out.rows.at(-1).from,'->',out.rows.at(-1).to,'test from',out.rows.at(-1).testFrom);
  console.log('  FVG total',r.fvg.total,'filled',r.fvg.filled,'fillRate',(r.fvg.fillRate*100).toFixed(0)+'%','median fill',r.med);
  console.log('  slow->continuation',f(r.fvg.slow));console.log('  fast->reversion  ',f(r.fvg.fast));console.log('  all fills(cont)  ',f(r.fvg.all));
  console.log('  SH events',r.sh.events,'per1000',r.sh.per1000.toFixed(2),'share of breaches',(r.sh.share*100).toFixed(1)+'%','L/S',r.sh.byDir.long,r.sh.byDir.short,'TEST reversal',f(r.sh.test));
}
fs.writeFileSync(new URL('./results/evstats.json',import.meta.url),JSON.stringify(out));
