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
await draw('pos',[[.35,.55],[.45,.7],[.7,.3]]);
console.log(await p.evaluate(()=>JSON.stringify(app.drawingsFor().map(d=>d.type))));
await p.screenshot({path:'/tmp/shots/dr6.png'});
// wrong side test
await clear();await draw('pos',[[.35,.55],[.45,.3],[.7,.2]]);await p.screenshot({path:'/tmp/shots/dr7.png'});
// short + move whole drawing
await clear();await draw('pos',[[.35,.45],[.45,.3],[.7,.75]]);
const before=await p.evaluate(()=>JSON.stringify(app.drawingsFor()[0].pts.map(q=>Math.round(q.p))));
await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.l+r.w*.55,y:r.t+r.h*.6}]});for(let i=1;i<=6;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:r.l+r.w*.55,y:r.t+r.h*.6-i*10}]});await sl(30)}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sl(300);
console.log('move',before,await p.evaluate(()=>JSON.stringify(app.drawingsFor()[0].pts.map(q=>Math.round(q.p)))));
await p.screenshot({path:'/tmp/shots/dr8.png'});
console.log('errs',errs.join('|'));await b.close()})();
