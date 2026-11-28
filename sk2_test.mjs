import fs from 'fs';
import { wilderATR } from './ict.js';
import { load, mean, sdv, dsr } from './quant.mjs';
const F=[0.5,0.559,0.618,0.667],TTL1=384,TTL2=48,MH=192,P30=1800e3;
function resample(c,hp){const out=[];let cur=null;const k=hp/P30;for(const x of c){const b=Math.floor(x.t/hp)*hp;if(!cur||cur.t!==b){if(cur&&cur.n===k)out.push(cur);cur={t:b,o:x.o,h:x.h,l:x.l,c:x.c,n:1}}else{cur.h=Math.max(cur.h,x.h);cur.l=Math.min(cur.l,x.l);cur.c=x.c;cur.n++}}if(cur&&cur.n===k)out.push(cur);return out}
function piv(c,L){const n=c.length,P=[];for(let i=L;i<n-L;i++){let h=true,l=true;for(let k=1;k<=L;k++){if(!(c[i].h>c[i-k].h&&c[i].h>c[i+k].h))h=false;if(!(c[i].l<c[i-k].l&&c[i].l<c[i+k].l))l=false}if(h)P.push({i,t:'H',p:c[i].h});else if(l)P.push({i,t:'L',p:c[i].l})}return P}
const flip=c=>c.map(x=>({t:x.t,o:-x.o,h:-x.l,l:-x.h,c:-x.c}));
const lowerIdx=(c,t)=>{let lo=0,hi=c.length;while(lo<hi){const m=(lo+hi)>>1;if(c[m].t>=t)hi=m;else lo=m+1}return lo};
// resolve one fill; returns r or null
function resolve(c,fill,entry,sd,tp){if(!(tp>entry))return null;const stop=entry-sd;if(c[fill].l<=stop)return{r:-1,sd};const n=c.length,end=Math.min(n-1,fill+MH);for(let j=fill+1;j<=end;j++){if(c[j].l<=stop)return{r:-1,sd};if(c[j].h>=tp)return{r:(tp-entry)/sd,sd}}if(fill+MH>n-1)return null;return{r:(c[end].c-entry)/sd,sd}}
function run(c,atr,H,hp,hatr,mode,tgt,stopMode){ // c is already direction-transformed (long logic)
 const out=[],n=c.length,P=piv(H,3);
 const sdOf=j=>stopMode==='fix'?2.0:atr[j];
 for(let k=1;k<P.length;k++){const o=P[k-1],a=P[k];if(!(o.t==='L'&&a.t==='H'&&a.p>o.p))continue;const leg=a.p-o.p;if(leg<2*hatr[a.i])continue;const confA=H[a.i+3]?H[a.i+3].t+hp:null;if(!confA)continue;
  if(mode==='E1'){const m0=lowerIdx(c,confA);if(m0<=15||m0>=n-2)continue;let dead=false;for(let j=lowerIdx(c,H[a.i].t);j<m0;j++){if(c[j].h>a.p||c[j].l<o.p){dead=true;break}}if(dead)continue;
   const filled=[];const lv=F.map(f=>({f,pr:a.p-f*leg,done:false})).filter(x=>c[m0-1].c>x.pr);
   for(let j=m0;j<Math.min(n,m0+TTL1);j++){if(c[j].h>a.p)break;for(const q of lv)if(!q.done&&c[j].l<=q.pr){q.done=true;const sd=sdOf(j-1),tp=tgt==='R3'?q.pr+3*sd:q.pr+1.618*leg;const r=resolve(c,j,q.pr,sd,tp);if(r)filled.push({...r,fill:j,pl:m0,ra:sd/atr[j-1],mult:(tp-q.pr)/sd,ent:q.pr})}if(c[j].l<o.p)break}
   if(filled.length)out.push({pl:m0,fills:filled})}
  else{const b=P[k+1];if(!b||b.t!=='L'||!(b.p>o.p))continue;if((a.p-b.p)/leg<0.382)continue;const confB=H[b.i+3]?H[b.i+3].t+hp:null;if(!confB)continue;const mB=lowerIdx(c,confB);if(mB>=n-60)continue;
   let act=-1;for(let j=mB;j<n&&j<mB+TTL1;j++){if(c[j].l<o.p||c[j].c<b.p)break;if(c[j].h>a.p){act=j;break}}if(act<0)continue;
   // C: first m30 fractal-3 swing high >= act with price > A, confirmed 3 bars later
   let C=-1;for(let j=act;j<Math.min(n-4,act+TTL1);j++){if(c[j].l<o.p||c[j].c<b.p)break;if(c[j].h<=a.p)continue;let isH=true;for(let q=1;q<=3;q++)if(!(c[j].h>c[j-q].h&&c[j].h>c[j+q].h)){isH=false;break}if(isH){C=j;break}}if(C<0)continue;
   const pl=C+3;if(pl>=n-2)continue;let bad=false;for(let j=C+1;j<=pl;j++)if(c[j].c<b.p||c[j].l<o.p){bad=true;break}if(bad)continue;const te1=b.p+leg,cp=c[C].h;const lv=F.map(f=>({f,pr:cp-f*(cp-b.p),done:false}));const filled=[];
   for(let j=pl+1;j<Math.min(n,pl+1+TTL2);j++){if(c[j].c<b.p||c[j].l<o.p)break;for(const q of lv)if(!q.done&&c[j].l<=q.pr){q.done=true;const sd=sdOf(j-1),tp=tgt==='R3'?q.pr+3*sd:b.p+1.618*leg;const r=resolve(c,j,q.pr,sd,tp);if(r)filled.push({...r,fill:j,pl,ra:sd/atr[j-1],mult:(tp-q.pr)/sd,ent:q.pr})}if(c[j].h>=te1&&lv.some(q=>!q.done)){/*100% reached before fill: cancel rest*/for(const q of lv)q.done=true}}
   if(filled.length)out.push({pl,fills:filled})}}
 return out}
function gsim(c,i,riskAbs,mult){const e=c[i].c,tp=e+mult*riskAbs,sl=e-riskAbs,n=c.length,end=Math.min(n-1,i+MH);for(let j=i+1;j<=end;j++){if(c[j].l<=sl)return-1;if(c[j].h>=tp)return mult}if(i+MH>n-1)return null;return(c[end].c-e)/riskAbs}
function perm(cs,atr,trs,lo,n,it=2000){const W=n-lo-MH;let x=555;const rnd=()=>{x^=x<<13;x^=x>>17;x^=x<<5;return(x>>>0)/4294967296};const obs=mean(trs.map(t=>t.r));let ge=0;
 for(let k=0;k<it;k++){const sh=1+Math.floor(rnd()*(W-1));let s=0,m=0;for(const t of trs){const i=lo+((t.fill-lo+sh)%W),c=cs[t.d];const r=gsim(c,i,t.ra*atr[i],Math.min(t.mult,60));if(r!=null){s+=r;m++}}if(m&&s/m>=obs)ge++}return(ge+1)/(it+1)}
const syms=process.argv[2].split(','),res=[];
for(const s of syms){const c0=load(s,'30m');const n=c0.length,cut=Math.floor(n*.6),tcut=c0[cut].t;const atr=wilderATR(c0),cs={1:c0,'-1':flip(c0)};const atrs=atr;// atr same for flipped
 for(const hpn of ['H4','H2']){const hp=hpn==='H4'?4*3600e3:2*3600e3,H0=resample(c0,hp),Hs={1:H0,'-1':flip(H0)},hat=wilderATR(H0);
  for(const mode of ['E1','E2'])for(const tgt of ['R3','TE'])for(const st of (s==='PAXGUSDT'?['fix','atr']:['atr'])){
   const seqs=[];for(const d of [1,-1]){const o=run(cs[d],atrs,Hs[d],hp,hat,mode,tgt,st);for(const q of o)if(q.pl>=cut)for(const f of q.fills)f.d=d;for(const q of o)if(q.pl>=cut)seqs.push(q)}
   const fills=seqs.flatMap(q=>q.fills),N=fills.length;const sumR=fills.reduce((a,f)=>a+f.r,0),m=N?sumR/N:NaN;let ss=0;for(const q of seqs){const S=q.fills.reduce((a,f)=>a+f.r,0);ss+=(S-m*q.fills.length)**2}const se=N?Math.sqrt(ss)/N:NaN,lo=m-1.96*se;
   const cost=(f,kind)=>kind==='cfd'?0.30/f.sd:kind==='bps'?0.001*Math.abs(f.ent)/f.sd:0;const sr10=N?mean(fills.map(f=>f.r-cost(f,'bps'))):NaN,srC=N?mean(fills.map(f=>f.r-(s==='PAXGUSDT'?cost(f,'cfd'):0))):NaN;
   const pass=seqs.length>=30&&m>0&&lo>0;let p=null,D=null;if(pass){p=perm(cs,atrs,fills,cut,n);D=dsr(fills.map(f=>f.r),674,0.00692).dsr}
   const win=fills.length?fills.filter(f=>f.r>0).length/fills.length:NaN;
   res.push({sym:s,htf:hpn,mode,tgt,stop:st,seqs:seqs.length,fills:fills.length,win,m,lo,hi:m+1.96*se,cfd:srC,n10:sr10,pass,p,dsr:D})}}}
fs.writeFileSync('/tmp/sk2_'+syms.join('_')+'.json',JSON.stringify(res));console.log('done',res.length,'pass',res.filter(r=>r.pass).length)
