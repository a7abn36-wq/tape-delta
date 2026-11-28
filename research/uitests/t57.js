const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8123/index.html');await sl(3000);await p.evaluate(()=>document.querySelector('#bBm').click());await sl(75000);
await p.screenshot({path:'/tmp/shots/bm6.png'});
const st=()=>p.evaluate(()=>JSON.stringify({tf:app.bm.tf,colW:app.bm.colW,panX:app.bm.panX,offP:Math.round(app.bm.offP*100)/100,cols:app.bm._cols(app.bm.lm.snaps,app.bm.tf,Date.now()).length}));
console.log('default',await st());
const r=await p.evaluate(()=>document.querySelector('#bmCv').getBoundingClientRect().toJSON());
const cx=r.left+150,cy=r.top+120;
const cdp=await p.target().createCDPSession();
const drag=async(x1,y1,x2,y2)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x1,y:y1}]});for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x1+(x2-x1)*i/8,y:y1+(y2-y1)*i/8}]});await sl(30)}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sl(200)};
await drag(cx,cy,cx+100,cy+40);console.log('after drag',await st());
// pinch
await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx-30,y:cy,id:1},{x:cx+30,y:cy,id:2}]});
for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx-30-i*8,y:cy,id:1},{x:cx+30+i*8,y:cy,id:2}]});await sl(30)}
await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sl(200);console.log('after pinch',await st());
await p.click('#bmHome');await sl(200);console.log('home',await st());
await p.click('[data-tf="1000"]');await sl(500);await p.screenshot({path:'/tmp/shots/bm7.png'});console.log('1s',await st());
await p.click('[data-tf="60000"]');await sl(500);console.log('1m',await st());
await p.click('[data-tg="lv"]');await p.click('#bmZp');await sl(500);console.log('lv+zoom',await st());
console.log('errs',errs.join('|'));await b.close()})();
