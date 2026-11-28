const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8123/index.html');await sl(9000);await iso(p,[]);await sl(500);
const cdp=await p.target().createCDPSession();
const tap=async(x,y)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await sl(40);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sl(250)};
const r=await p.evaluate(()=>{const c=document.querySelector('#cv').getBoundingClientRect();const ch=app.chart;return {l:c.left,t:c.top,w:ch.plotW,h:ch.lay.mainH}});
const m=f=>({x:r.l+r.w*f[0],y:r.t+r.h*f[1]});
const clear=()=>p.evaluate(()=>{app.drawingsFor().length=0;app.selDraw=null;app.chart.invalidate();});
const draw=async(tool,pts)=>{await p.evaluate(t=>app.setTool(t),tool);for(const f of pts){const q=m(f);await tap(q.x,q.y)}await sl(300)};
await draw('ray',[[.15,.7],[.35,.6]]);await draw('hray',[[.5,.35]]);await draw('vline',[[.7,.5]]);await draw('arrow',[[.2,.3],[.4,.2]]);
console.log(await p.evaluate(()=>JSON.stringify(app.drawingsFor().map(d=>d.type))));
await p.evaluate(()=>{app.selDraw=null;app.chart.invalidate()});await sl(300);await p.screenshot({path:'/tmp/shots/dr3.png'});
await clear();await draw('channel',[[.1,.7],[.5,.55],[.4,.3]]);await p.screenshot({path:'/tmp/shots/dr4.png'});
await clear();await draw('fork',[[.1,.7],[.35,.3],[.5,.65]]);await p.screenshot({path:'/tmp/shots/dr5.png'});
// select by tapping on fork median & move
const hit=await p.evaluate(()=>{const ch=app.chart,d=app.drawingsFor()[0];const s=require?0:0;return d.pts.length});
console.log('fork pts',hit,'errs',errs.join('|'));await b.close()})();
