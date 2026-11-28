const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8123/index.html');await sl(9000);await iso(p,[]);
for(const [k,name] of [['absorb','abs'],['dDiv','ddiv']]){
 const info=await p.evaluate(async(k)=>{const s=app.state;s.ind.absorb=false;s.ind.dDiv=false;s.ind[k]=true;const ch=app.chart;ch.f2K=null;ch.invalidate();await new Promise(r=>setTimeout(r,500));const L=k==='absorb'?ch.f2a:ch.f2d;const n=ch.c.length;const sig=L.filter(x=>x.i<n-8).slice(-3);const t=sig[sig.length-1];ch.view.barW=14;ch.view.right=Math.min(n+10,t.i+Math.round(ch.plotW/14/2)+4);ch.invalidate();await new Promise(r=>setTimeout(r,500));return {n,total:L.length,idx:sig.map(x=>x.i+':'+(x.dir||x.type))}},k);
 console.log(name,JSON.stringify(info));await sl(600);await p.screenshot({path:`/tmp/shots/f2_${name}.png`});}
console.log('errs',errs.join('|'));await b.close()})();
