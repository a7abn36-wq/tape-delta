const puppeteer=require('puppeteer-core');const iso=require('./iso.js');const sl=ms=>new Promise(r=>setTimeout(r,ms));
const URL=process.argv[2],tag=process.argv[3];
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
await p.goto(URL);await sl(9000);await iso(p,[]);await sl(400);
const cdp=await p.target().createCDPSession();
const tap=async(x,y)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await sl(40);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sl(300)};
const r=await p.evaluate(()=>{const c=document.querySelector('#cv').getBoundingClientRect();const ch=app.chart,c2=ch.c;const i=Math.round(ch.iOf(ch.plotW*0.25));return {l:c.left,t:c.top,x:ch.xOf(i),y:ch.ymap(c2[i].l)}});
console.log(JSON.stringify(r));await p.evaluate(()=>app.setTool('avwap'));await tap(r.l+r.x,r.t+r.y);await sl(500);console.log('tool',await p.evaluate(()=>app.state.tool+' '+JSON.stringify(app.state.avwaps)));
const n=()=>p.evaluate(()=>JSON.stringify({avwaps:(app.state.avwaps[app.state.symbol]||[]).length,drawings:app.drawingsFor().length}));
console.log('placed',await n());await p.screenshot({path:`/tmp/shots/av_${tag}_1placed.png`});
// click clear-all (trash button in tools strip)
await p.click('#tools [data-tool="clear"]');await sl(600);
console.log('after clear-all',await n());await p.screenshot({path:`/tmp/shots/av_${tag}_2cleared.png`});
if(tag==='after'){ // select by tapping on the line, delete via bar
 await p.evaluate(()=>app.setTool('avwap'));await tap(r.l+r.x,r.t+r.y);await sl(300);
 const pt=await p.evaluate(()=>{const ch=app.chart,a=app.state.avwaps[app.state.symbol][0];const av=ch.cache['av'+a.t];const i=Math.round(ch.iOf(ch.plotW*0.6));return {x:ch.xOf(i),y:ch.ymap(av.v[i])}});
 await tap(r.l+pt.x,r.t+pt.y);console.log('selected',await p.evaluate(()=>app.selDraw),'bar',await p.evaluate(()=>!document.querySelector('#drawBar').hidden));await p.screenshot({path:`/tmp/shots/av_${tag}_3selected.png`});
 await p.click('#drawBar [data-a="del"]');await sl(400);console.log('after bar delete',await n());
 // eraser
 await p.evaluate(()=>app.setTool('avwap'));await tap(r.l+r.x,r.t+r.y);await sl(300);await p.evaluate(()=>app.setTool('eraser'));await tap(r.l+pt.x,r.t+pt.y);await sl(300);console.log('after eraser',await n());
}
console.log('errs',errs.join('|'));await b.close()})();
