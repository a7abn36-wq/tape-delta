import fs from 'fs';
import { wilderATR } from './ict.js';
import { load, mean, sdv, dsr } from './quant.mjs';
const F=[0.5,0.559,0.618,0.667],TX=[1,1.618,2],MH=96,TTL=48;
function pivots(c){const n=c.length,P=[];for(let i=5;i<n-5;i++){let h=true,l=true;for(let k=1;k<=5;k++){if(!(c[i].h>c[i-k].h&&c[i].h>c[i+k].h))h=false;if(!(c[i].l<c[i-k].l&&c[i].l<c[i+k].l))l=false}if(h)P.push({i,t:'H',p:c[i].h,conf:i+5});else if(l)P.push({i,t:'L',p:c[i].l,conf:i+5})}return P}
// returns sequences' trades for given direction (+1 long, -1 short), threshold T
function seqs(c,atr,P,dir,T){const out=[],n=c.length;const hi=dir>0?'H':'L',lo=dir>0?'L':'H';
 for(let k=2;k<P.length;k++){const o=P[k-2],a=P[k-1],b=P[k];if(!(o.t===lo&&a.t===hi&&b.t===lo))continue;
  const leg=dir*(a.p-o.p);if(!(leg>0))continue;if(!(dir*(b.p-o.p)>0))continue;const r=dir*(a.p-b.p)/leg;if(r<T||r>0.8)continue;
  // find C = first confirmed pivot of type hi after b with price beyond A
  let C=null;for(let q=k+1;q<P.length;q++){if(P[q].t===hi&&dir*(P[q].p-a.p)>0&&P[q].i>b.i){C=P[q];break}}if(!C)continue;
  let dead=false,act=false;for(let j=b.i+1;j<=C.conf&&j<n;j++){if(dir>0?c[j].c<b.p:c[j].c>b.p){dead=true;break}if(dir>0?c[j].h>a.p:c[j].l<a.p)act=true}if(dead||!act)continue;
  const iC=C.conf;if(iC>=n-1)continue;const stop=b.p-dir*0.1*atr[iC];
  for(const f of F){const ent=C.p-dir*f*dir*(C.p-b.p)*dir;// C - dir*f*|C-B|
   const entry=C.p-dir*f*Math.abs(C.p-b.p);let fill=-1;for(let j=iC+1;j<=Math.min(n-1,iC+TTL);j++){if(dir>0?c[j].l<=entry:c[j].h>=entry){fill=j;break}if(dir>0?c[j].l<=stop:c[j].h>=stop)break}if(fill<0)continue;
   const risk=dir*(entry-stop);if(!(risk>0))continue;
   for(const x of TX){const tp=b.p+dir*x*leg;if(!(dir*(tp-entry)>0))continue;let res=null;
    if(dir>0?c[fill].l<=stop:c[fill].h>=stop)res=-1;else{const end=Math.min(n-1,fill+MH);for(let j=fill+1;j<=end;j++){const hs=dir>0?c[j].l<=stop:c[j].h>=stop,ht=dir>0?c[j].h>=tp:c[j].l<=tp;if(hs){res=-1;break}if(ht){res=dir*(tp-entry)/risk;break}}
     if(res===null){if(fill+MH>n-1)continue;res=dir*(c[end].c-entry)/risk}}
    out.push({i:iC,fill,dir,f,x,r:res,cost:0.001*entry/risk,T,ra:risk/atr[iC],mult:dir*(tp-entry)/risk,ent:entry})}}}
 return out}
function gsim(c,i,dir,riskAbs,mult){const e=c[i].c,tp=e+dir*mult*riskAbs,sl=e-dir*riskAbs,end=Math.min(c.length-1,i+MH);for(let j=i+1;j<=end;j++){const hs=dir>0?c[j].l<=sl:c[j].h>=sl,ht=dir>0?c[j].h>=tp:c[j].l<=tp;if(hs)return-1;if(ht)return mult}if(i+MH>c.length-1)return null;return dir*(c[end].c-e)/riskAbs}
function perm(c,atr,tr,lo,n,it=2000){const W=n-lo-MH;let x=987;const rnd=()=>{x^=x<<13;x^=x>>17;x^=x<<5;return(x>>>0)/4294967296};const obs=mean(tr.map(t=>t.r));let ge=0;
 for(let k=0;k<it;k++){const sh=1+Math.floor(rnd()*(W-1));let s=0,m=0;for(const t of tr){const i=lo+((t.fill-lo+sh)%W);const r=gsim(c,i,t.dir,t.ra*atr[i],t.mult);if(r!=null){s+=r;m++}}if(m&&s/m>=obs)ge++}return(ge+1)/(it+1)}
const syms=process.argv[2].split(','),res=[];
for(const s of syms)for(const tf of ['15m','30m','1h','4h']){const c=load(s,tf),n=c.length,cut=Math.floor(n*.6),atr=wilderATR(c),P=pivots(c);
 for(const T of [0.38,0.5]){let all=[...seqs(c,atr,P,1,T),...seqs(c,atr,P,-1,T)].filter(t=>t.i>=cut);
  for(const x of TX){const tr=all.filter(t=>t.x===x);const rs=tr.map(t=>t.r),m=rs.length?mean(rs):NaN,se=rs.length>1?sdv(rs)/Math.sqrt(rs.length):NaN;const lo=m-1.96*se;
   const nseq=new Set(tr.map(t=>t.i+':'+t.dir)).size;const win=rs.filter(r=>r>0).length/Math.max(1,rs.length);
   const pass=tr.length>=30&&m>0&&lo>0;let p=null,D=null;if(pass){p=perm(c,atr,tr,cut,n);D=dsr(rs,618,0.00692).dsr}
   const byf={};for(const f of F){const q=tr.filter(t=>t.f===f).map(t=>t.r);byf[f]=[q.length,q.length?+mean(q).toFixed(3):null]}
   res.push({sym:s,tf,T,x,n:tr.length,seqs:nseq,win,m,lo,hi:m+1.96*se,n10:tr.length?mean(tr.map(t=>t.r-t.cost)):NaN,n20:tr.length?mean(tr.map(t=>t.r-2*t.cost)):NaN,pass,p,dsr:D,byf})}}}
fs.writeFileSync('/tmp/sk_'+syms.join('_')+'.json',JSON.stringify(res));console.log('done',res.length,'pass',res.filter(r=>r.pass).length)
