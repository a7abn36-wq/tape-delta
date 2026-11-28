import fs from 'fs';
const P=1800e3;
async function kl(s){const f=`/tmp/kc/${s}_30m.json`;if(fs.existsSync(f))return JSON.parse(fs.readFileSync(f));let all=[],end;for(let p=0;p<300;p++){const u=`https://data-api.binance.vision/api/v3/klines?symbol=${s}&interval=30m&limit=1000`+(end?`&endTime=${end}`:'');let r;for(let t=0;t<4;t++){r=await fetch(u);if(r.ok)break;await new Promise(z=>setTimeout(z,1500))}const k=await r.json();if(!k.length)break;all=k.concat(all);end=k[0][0]-1;if(k.length<1000)break}
 const c=all.map(x=>({t:x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4]})).filter(x=>x.t+P<=Date.now());fs.writeFileSync(f,JSON.stringify(c));return c}
const fm={};const loc=(tz,t)=>{const f=fm[tz]||(fm[tz]=new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit',hour12:false,year:'numeric',month:'2-digit',day:'2-digit'}));const p=Object.fromEntries(f.formatToParts(new Date(t)).map(x=>[x.type,x.value]));return{hm:(p.hour==='24'?'00':p.hour)+':'+p.minute,d:p.year+p.month+p.day}};
const V=[...['09:00','09:30','10:00','16:00','16:30'].map(h=>({id:'Cairo '+h,tz:'Africa/Cairo',hm:h,by:'MO'})),{id:'London 08:00',tz:'Europe/London',hm:'08:00',by:'ME'},{id:'NY 09:30',tz:'America/New_York',hm:'09:30',by:'ME'}];
const wilson=(k,n)=>{if(!n)return[0,1];const z=1.96,p=k/n,d=1+z*z/n,c=p+z*z/(2*n),a=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return[(c-a)/d,(c+a)/d]};
function trades(c,v,RR){const L=c.map(x=>loc(v.tz,x.t));const out=[];let day=null,done=false,H,Lo,oi=-1;
 for(let i=0;i<c.length;i++){if(L[i].hm===v.hm){oi=i;H=c[i].h;Lo=c[i].l;done=false;continue}
  if(oi<0||done||i-oi>8||c[i].t-c[oi].t>8*P)continue;if(c[i].t-c[i-1].t!==P)continue;
  let d=0;if(c[i].c>H)d=1;else if(c[i].c<Lo)d=-1;if(!d)continue;done=true;
  const e=c[i].c,stop=d>0?Lo:H,risk=Math.abs(e-stop);if(!(risk>0))continue;const tp=e+d*RR*risk;let r=null,o='t';
  const end=Math.min(c.length-1,i+16);for(let j=i+1;j<=end;j++){const x=c[j],hs=d>0?x.l<=stop:x.h>=stop,ht=d>0?x.h>=tp:x.l<=tp;if(hs){r=-1;o='l';break}if(ht){r=RR;o='w';break}}
  if(r===null){if(i+16>c.length-1)continue;r=d*(c[end].c-e)/risk}
  out.push({i,t:c[i].t,r,o,cost:0.001*e/risk,d})}
 return out}
const stat=(T,bps)=>{const n=T.length;if(!n)return{n:0};const rs=T.map(x=>x.r-x.cost*bps/10),m=rs.reduce((a,b)=>a+b,0)/n,sdv=Math.sqrt(rs.reduce((a,b)=>a+(b-m)**2,0)/Math.max(1,n-1)),se=sdv/Math.sqrt(n),w=T.filter(x=>x.o==='w').length;const[lo,hi]=wilson(w,T.length);return{n,w,win:w/n,wlo:lo,whi:hi,m,lo:m-1.96*se,hi:m+1.96*se}};
const syms=process.argv[2].split(',');const res=[];
for(const s of syms){const c=await kl(s);const cut=c[Math.floor(c.length*0.6)].t;const vs=s==='PAXGUSDT'?V:V.filter(v=>v.by==='MO');
 for(const v of vs)for(const RR of [1,2,3]){const T=trades(c,v,RR),tr=T.filter(x=>x.t<cut),te=T.filter(x=>x.t>=cut);
  res.push({sym:s,v:v.id,by:v.by,RR,from:new Date(c[0].t).toISOString().slice(0,10),cut:new Date(cut).toISOString().slice(0,10),candles:c.length,all:stat(T,0),train:stat(tr,0),test:stat(te,0),test10:stat(te,10),all10:stat(T,10),be:1/(1+RR)})}}
fs.writeFileSync('/tmp/orb_'+syms.join('_')+'.json',JSON.stringify(res));console.log('done',res.length);
