const puppeteer=require('puppeteer-core');const sl=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu'],headless:'new'});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
await p.goto('http://localhost:8123/index.html',{waitUntil:'load'});await sl(4000);
await p.evaluate(()=>{const R=[1.8,-1,-1,2,-1,0.5,-1,1.9];app.state.trades=R.map((r,i)=>({id:'x'+i,sym:i%3?'BTCUSDT':'ETHUSDT',dir:i%2?'long':'short',entry:100,sl:99,tp:102,risk:10,status:'closed',created:Date.now()-1e7+i*3.6e6,closedAt:Date.now()-9e6+i*3.6e6,R:r,result:r>0?'target':'stop',why:'TEST '+(i%2?'LONG':'WAIT')+' '+60+'/100 x',note:'',mae:0,mfe:1,exit:101,fill:100,filledAt:Date.now()-9e6,maeR:0.3,mfeR:1.2,closePx:101}));app.openPlanner();document.querySelector('#sheetB').scrollTop=500});await sl(500);
await p.evaluate(()=>{const s=document.querySelector('#sheetB');const g=[...s.querySelectorAll('.grp')].find(x=>/Analytics/.test(x.textContent));g.scrollIntoView()});await sl(300);
await p.screenshot({path:'/tmp/shots/ja.png'});console.log(errs.join('\n'));await b.close()})();
