import fs from 'fs';
import { wilderATR, ema, rsi, nyHour } from './ict.js';
const per={'5m':300e3,'15m':900e3,'1h':3600e3,'4h':14400e3},N={'5m':40000,'15m':40000,'1h':20000,'4h':10000};
async function kl(s,tf){const f=`/tmp/kc/${s}_${tf}.json`;if(fs.existsSync(f))return JSON.parse(fs.readFileSync(f));let all=[],end;for(let p=0;p<Math.ceil(N[tf]/1000);p++){const u=`https://data-api.binance.vision/api/v3/klines?symbol=${s}&interval=${tf}&limit=1000`+(end?`&endTime=${end}`:'');let r;for(let t=0;t<4;t++){r=await fetch(u);if(r.ok)break;await new Promise(z=>setTimeout(z,1500))}const k=await r.json();if(!k.length)break;all=k.concat(all);end=k[0][0]-1;if(k.length<1000)break}
 const c=all.map(x=>({t:x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]})).filter(x=>x.t+per[tf]<=Date.now());fs.writeFileSync(f,JSON.stringify(c));return c}
const wilson=(k,n)=>{if(!n)return[0,1];const z=1.96,p=k/n,d=1+z*z/n,c=p+z*z/(2*n),a=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return[(c-a)/d,(c+a)/d]};
const MAXH=48;
function sim(c,atr,i,dir){const e=c[i].c,risk=atr[i];if(!(risk>0)||i+1>=c.length)return null;const L=dir>0,tp=L?e+risk:e-risk,sl=L?e-risk:e+risk,end=Math.min(c.length-1,i+MAXH);const cr=e/risk;// cost in R per 1.0 (=100%) fraction
 for(let j=i+1;j<=end;j++){const x=c[j],hs=L?x.l<=sl:x.h>=sl,ht=L?x.h>=tp:x.l<=tp;if(hs)return{r:-1,o:'l',cr};if(ht)return{r:1,o:'w',cr}}
 if(i+MAXH>c.length-1)return null;return{r:(L?c[end].c-e:e-c[end].c)/risk,o:'t',cr}}
function agg(rs,bps){let w=0,l=0,t=0,s=0,n=0;for(const x of rs){if(!x)continue;n++;if(x.o==='w')w++;else if(x.o==='l')l++;else t++;s+=x.r-x.cr*bps/1e4}return{n,w,l,t,win:w+l?w/(w+l):NaN,avgR:n?s/n:NaN}}
const sma=(a,n)=>{const o=new Array(a.length).fill(NaN);let s=0;for(let i=0;i<a.length;i++){s+=a[i];if(i>=n)s-=a[i-n];if(i>=n-1)o[i]=s/n}return o};
const sd=(a,n)=>{const o=new Array(a.length).fill(NaN);for(let i=n-1;i<a.length;i++){let m=0;for(let j=i-n+1;j<=i;j++)m+=a[j];m/=n;let v=0;for(let j=i-n+1;j<=i;j++)v+=(a[j]-m)**2;o[i]=Math.sqrt(v/n)}return o};
function ER(c,n){const o=new Array(c.length).fill(NaN);for(let i=n;i<c.length;i++){let s=0;for(let j=i-n+1;j<=i;j++)s+=Math.abs(c[j].c-c[j-1].c);o[i]=s?Math.abs(c[i].c-c[i-n].c)/s:0}return o}
const hh=(c,i,n)=>{let m=-Infinity;for(let j=i-n;j<i;j++)if(c[j].h>m)m=c[j].h;return m},ll=(c,i,n)=>{let m=Infinity;for(let j=i-n;j<i;j++)if(c[j].l<m)m=c[j].l;return m};
function strategies(c,tf,cut){const n=c.length,cl=c.map(x=>x.c),e20=ema(c,20),e50=ema(c,50),e200=ema(c,200),r2=rsi(c.map(x=>x),2),er=ER(c,20),m20=sma(cl,20),s20=sd(cl,20);
 const S={};const add=(k,i,d)=>{(S[k]||(S[k]=[])).push({i,dir:d})};
 const bw=m20.map((m,i)=>m?4*s20[i]/m:NaN);
 for(let i=210;i<n;i++){
  if(e20[i-1]<=e50[i-1]&&e20[i]>e50[i])add('S1',i,1);else if(e20[i-1]>=e50[i-1]&&e20[i]<e50[i])add('S1',i,-1);
  const H=hh(c,i,20),Lw=ll(c,i,20);if(cl[i]>H)add('S2',i,1);else if(cl[i]<Lw)add('S2',i,-1);
  if(er[i]<0.3){if(cl[i]>m20[i]+2*s20[i])add('S3',i,-1);else if(cl[i]<m20[i]-2*s20[i])add('S3',i,1)}
  if(er[i]>0.5){const rr=cl[i]-cl[i-12];if(rr>0)add('S4',i,1);else if(rr<0)add('S4',i,-1)}
  let q=0,cn=0;for(let j=i-100;j<i;j++){cn++;if(bw[j]<bw[i])q++}if(q/cn<=0.2){if(cl[i]>H)add('S8',i,1);else if(cl[i]<Lw)add('S8',i,-1)}
  if(r2[i]<10&&cl[i]>e200[i])add('S9',i,1);else if(r2[i]>90&&cl[i]<e200[i])add('S9',i,-1);
 }
 if(per[tf]<=3600e3){ // ORB
  const days={};for(let i=0;i<n;i++){const h=nyHour(c[i].t);const d=new Date(c[i].t-5*3600e3).toISOString().slice(0,10);const D=days[d]||(days[d]={hi:-Infinity,lo:Infinity,done:false});
   if(h===8){D.hi=Math.max(D.hi,c[i].h);D.lo=Math.min(D.lo,c[i].l)}else if(h>=9&&h<12&&!D.done&&D.hi>-Infinity){if(cl[i]>D.hi){add('S5',i,1);D.done=true}else if(cl[i]<D.lo){add('S5',i,-1);D.done=true}}}
 }
 // S6 fitted hour-of-day on train
 {const sum=new Array(24).fill(0),cnt=new Array(24).fill(0);for(let i=0;i<cut-1;i++){const h=nyHour(c[i].t);sum[h]+=(cl[i+1]-cl[i])/cl[i];cnt[h]++}
  const m=sum.map((s,h)=>({h,m:cnt[h]?s/cnt[h]:0})).sort((a,b)=>b.m-a.m);const best=m.slice(0,3).map(x=>x.h),worst=m.slice(-3).map(x=>x.h);
  for(let i=210;i<n;i++){const h=nyHour(c[i].t);const pv=nyHour(c[i-1].t);if(h===pv)continue;if(best.includes(h))add('S6',i,1);else if(worst.includes(h))add('S6',i,-1)}}
 // S7 weekday (1h,4h)
 if(per[tf]>=3600e3){const sum=new Array(7).fill(0),cnt=new Array(7).fill(0);const dow=t=>new Date(t).getUTCDay();for(let i=0;i<cut-1;i++){const d=dow(c[i].t);sum[d]+=(cl[i+1]-cl[i])/cl[i];cnt[d]++}
  const m=sum.map((s,d)=>({d,m:cnt[d]?s/cnt[d]:0})).sort((a,b)=>b.m-a.m);const bd=m[0].d,wd=m[6].d;
  for(let i=210;i<n;i++){const t=new Date(c[i].t);if(t.getUTCHours()!==0)continue;const d=t.getUTCDay();if(d===bd)add('S7',i,1);else if(d===wd)add('S7',i,-1)}}
 return S}
const thin=(L)=>{const out=[],last={1:-99,'-1':-99};for(const s of L.sort((a,b)=>a.i-b.i)){if(s.i-last[s.dir]>=6){out.push(s);last[s.dir]=s.i}}return out};
export async function run(sym,tf){const c=await kl(sym,tf);const n=c.length,cut=Math.floor(n*0.6),atr=wilderATR(c);const S=strategies(c,tf,cut);
 const bb=[],bs=[];for(let i=210;i<n-1;i++)if(i>=cut){const x=sim(c,atr,i,1),y=sim(c,atr,i,-1);if(x)bb.push(x);if(y)bs.push(y)}
 const out=[];for(const k of Object.keys(S).sort()){const L=thin(S[k]),te=L.filter(s=>s.i>=cut);const T=agg(te.map(s=>sim(c,atr,s.i,s.dir)),0),T10=agg(te.map(s=>sim(c,atr,s.i,s.dir)),10),T20=agg(te.map(s=>sim(c,atr,s.i,s.dir)),20);
  const nb=te.filter(s=>s.dir>0).length,ns=te.length-nb,Bb=agg(bb,0),Bs=agg(bs,0),base=te.length?(nb*Bb.win+ns*Bs.win)/te.length:NaN;const[lo,hi]=wilson(T.w,T.w+T.l);const ok=T.w+T.l>=30;
  out.push({sym,tf,s:k,n:n,te:T.w+T.l+T.t,win:T.win,lo,hi,base,g:T.avgR,n10:T10.avgR,n20:T20.avgR,passG:ok&&lo>base&&T.avgR>0,pass10:ok&&lo>base&&T10.avgR>0,few:!ok})}
 return out}
if(process.argv[2]){const res=[];for(const sym of process.argv[2].split(','))for(const tf of ['5m','15m','1h','4h'])res.push(...await run(sym,tf));fs.writeFileSync(`/tmp/res_${process.argv[2].replace(/,/g,'_')}.json`,JSON.stringify(res));console.log('done',process.argv[2],res.length)}
