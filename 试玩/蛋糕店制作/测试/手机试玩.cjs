'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const file=process.argv[2]||path.join(__dirname,'../../猫咪蛋糕店/index.html');
const shots=process.argv[3];
const run=fs.readFileSync(path.join(__dirname,'营业操作.js'),'utf8');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const errors=[];
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5500);
  const version=()=>p.evaluate(()=>gameVersion);
  const online=file.startsWith('http');
  await p.goto(online?file:pathToFileURL(file).href,{timeout:65000,waitUntil:'load'});
  if(online)await p.waitForFunction(()=>offlineLabel==='可离线',null,{timeout:75000});
  const shot=async name=>{if(shots){await p.waitForTimeout(90);await p.screenshot({path:path.join(shots,'phone-'+name+'.jpg'),quality:92})}};
  const tap=require('./看完要求.cjs')(p);
  const act=()=>p.evaluate(run);
  await shot('home');await tap('#startDay');await shot('desk');
  const [a,b,k]=await p.evaluate(()=>[...order.given,order.flavors[0]]);
  for(const digit of String(a+b))await tap('[data-k="'+digit+'"]');
  await tap('#checkAnswer');await tap('[data-five="0"]');
  for(let i=5;i<a;i++)await tap('[data-add="'+k+'"]');
  await shot('packed');await act();
  assert.equal(await p.innerText('#sum'),a+' ＋ '+b+' ＝ '+(a+b));
  if(online){await ctx.setOffline(true);await p.reload();assert(await p.evaluate(()=>done&&shop.visits===1))}
  await tap('#next');
  const layout=async()=>{
    const warnings=await p.evaluate(()=>{
      const r=sel=>document.querySelector(sel).getBoundingClientRect();
      const problems=[];
      const intersect=(a,b)=>Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>1;
      const list=['#docket','#till','#cat','#name','#music','#choose'];
      list.forEach((s,i)=>{
        const el=r(s);
        if(el.left<-.3||el.top<-.3||el.right>innerWidth+.3||el.bottom>innerHeight+.3)problems.push('overflow '+s);
        list.slice(i+1).forEach(t=>{if(intersect(el,r(t)))problems.push('overlap '+s+' '+t)})
      });
      for(const s of ['#keys','#checkAnswer','#amount','#working']){
        const el=r(s),board=r('#till');
        if(el.bottom>board.bottom+1||el.top<board.top-1)problems.push('till '+s)
      }
      return problems
    });
    console.log('手机',JSON.stringify(p.viewportSize()),warnings.join(' ')||'OK');return warnings
  };
  const warnings=[];
  for(const [width,height] of [[320,548],[360,640],[375,610],[390,664],[390,844],[414,740],[430,932],[844,390]]){
    await p.setViewportSize({width,height});warnings.push(...await layout());
    if([320,375,390,844].includes(width))await shot(width+'-'+height)
  }
  await p.setViewportSize({width:390,height:728});
  for(let i=0;i<190;i++){
    const [d,slot,stage,cash,kind,panel,done]=await p.evaluate(()=>[shop.day,shop.slot,shop.stage,!!tender,order.kind,shopPanel.open,done]);
    if(panel&&stage==='closing'&&d===0)await shot('close');
    if(d===5&&slot===0&&!panel&&!done&&await p.evaluate(()=>phase==='calc')){await tap('#cat');await shot('hint');await tap('#try')}
    if(kind==='collect'&&!done&&d===4)await shot('pickup');
    if(cash&&slot===0&&d===6)await shot('cash');
    if(d===8)break;
    await act()
  }
  assert.deepEqual(await p.evaluate(()=>[shop.day,shop.visits]),[8,28]);
  assert.deepEqual(warnings,[]);assert.deepEqual(errors,[]);
  console.log('通过',await version(),'手机触摸、八种视口和八天接待',online?'公网缓存后断网完成':'单文件')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
