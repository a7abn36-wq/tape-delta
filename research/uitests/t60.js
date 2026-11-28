const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8123/index.html');await sl(9000);await iso(p,[]);await sl(500);
const cdp=await p.target().createCDPSession();
const tap=async(x,y)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await sl(40);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sl(250)};
const r=await p.evaluate(()=>{const c=document.querySelector('#cv').getBoundingClientRect();const ch=app.chart;return {l:c.left,t:c.top,w:ch.plotW,h:ch.lay.mainH,n:ch.c.length,right:ch.view.right}});
console.log(JSON.stringify(r));
// find swing: lowest low and highest high in view
const sw=await p.evaluate(()=>{const ch=app.chart,c=ch.c;const i0=Math.max(0,Math.floor(ch.iOf(0))),i1=Math.min(c.length-1,Math.ceil(ch.iOf(ch.plotW)));let lo=i0,hi=i0;for(let i=i0;i<=i1;i++){if(c[i].l<c[lo].l)lo=i;if(c[i].h>c[hi].h)hi=i}return {lo:{x:ch.xOf(lo),y:ch.ymap(c[lo].l)},hi:{x:ch.xOf(hi),y:ch.ymap(c[hi].h)}}});
console.log(JSON.stringify(sw));
await p.evaluate(()=>app.setTool('fib'));
await tap(r.l+sw.lo.x,r.t+sw.lo.y);await tap(r.l+sw.hi.x,r.t+sw.hi.y);await sl(400);
console.log('draws',await p.evaluate(()=>JSON.stringify(app.drawingsFor().map(d=>[d.type,d.pts.length]))),'sel',await p.evaluate(()=>app.selDraw),'bar',await p.evaluate(()=>!document.querySelector('#drawBar').hidden));
await p.screenshot({path:'/tmp/shots/dr1.png'});
// drag handle 2 up a bit
await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.l+sw.hi.x,y:r.t+sw.hi.y}]});for(let i=1;i<=6;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:r.l+sw.hi.x-i*5,y:r.t+sw.hi.y+i*4}]});await sl(30)}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sl(300);
console.log('after handle drag',await p.evaluate(()=>JSON.stringify(app.drawingsFor()[0].pts.map(q=>Math.round(q.p)))));
// fibext
await p.evaluate(()=>{app.drawingsFor().length=0;app.selDraw=null;app.chart.invalidate();app.setTool('fibext')});
const m=(f)=>({x:r.l+r.w*f[0],y:r.t+r.h*f[1]});
for(const f of [[.3,.75],[.5,.3],[.62,.55]]){const q=m(f);await tap(q.x,q.y)}await sl(400);
console.log('draws',await p.evaluate(()=>JSON.stringify(app.drawingsFor().map(d=>d.type))));
await p.screenshot({path:'/tmp/shots/dr2.png'});
// delete via bar
await p.click('#drawBar [data-a="del"]');await sl(300);console.log('after del',await p.evaluate(()=>app.drawingsFor().length));
console.log('persist',await p.evaluate(()=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>/tape|td/i.test(k)))).drawings));
console.log('errs',errs.join('|'));await b.close()})();
