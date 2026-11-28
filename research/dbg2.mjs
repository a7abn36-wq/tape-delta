import { run,resample,flip } from './sk2_lib.mjs';
import { wilderATR } from './ict.js';import { load } from './quant.mjs';
const c0=load('PAXGUSDT','30m'),n=c0.length,cut=Math.floor(n*.6),atr=wilderATR(c0);const hp=7200e3,H0=resample(c0,hp),hat=wilderATR(H0);
const o=run(c0,atr,H0,hp,hat,'E1','R3','atr').filter(q=>q.pl>=cut);const f=o.flatMap(q=>q.fills);
const cnt={};for(const x of f){const k=x.r<=-0.99?'L':x.r>=2.99&&x.r<=3.01?'W':'T';cnt[k]=(cnt[k]||0)+1}
console.log(cnt,f.length, f.filter(x=>Math.abs(x.r)<2.99&&x.r>-0.99).slice(0,5));
const ts=f.filter(x=>Math.abs(x.r)<2.99&&x.r>-0.99);console.log('timeout mean',ts.reduce((a,b)=>a+b.r,0)/ts.length);
console.log('mult sample',f.slice(0,5).map(x=>[x.ent,x.mult,x.r,x.ra]));
const cf=flip(c0),Hf=flip(H0);const o2=run(cf,atr,Hf,hp,hat,'E1','R3','atr').filter(q=>q.pl>=cut);const f2=o2.flatMap(q=>q.fills);
const cnt2={};for(const x of f2){const k=x.r<=-0.99?'L':x.r>=2.99&&x.r<=3.01?'W':'T';cnt2[k]=(cnt2[k]||0)+1}
console.log('short',cnt2,f2.length);
const seqm=o.map(q=>q.fills.reduce((a,b)=>a+b.r,0)/q.fills.length);console.log('long seq mean',seqm.reduce((a,b)=>a+b,0)/seqm.length,'seqs',o.length);
const seqm2=o2.map(q=>q.fills.reduce((a,b)=>a+b.r,0)/q.fills.length);console.log('short seq mean',seqm2.reduce((a,b)=>a+b,0)/seqm2.length,'seqs',o2.length);
