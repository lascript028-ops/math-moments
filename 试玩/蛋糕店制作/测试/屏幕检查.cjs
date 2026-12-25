'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const file=process.argv[2]||path.join(__dirname,'../../猫咪蛋糕店/index.html');
const shots=process.argv[3];
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const errors=[];
 try{
  const p=await browser.newPage({viewport:{width:768,height:1024},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(3500);
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(file).href+'#mix');
  const shot=async name=>{if(shots)await p.screenshot({path:path.join(shots,'screen-'+name+'.jpg'),quality:89})};
  for(const [w,h] of [[768,1024],[820,1130],[800,968],[834,834],[1024,680],[1180,750],[1366,1024],[1440,812]]){
    await p.setViewportSize({width:w,height:h});
    await p.evaluate(()=>{guest=3;begin({kind:'add',flavors:[2,5,1],given:[10,7,3],total:20});counts=[10,7,3];draw()});
    await p.waitForTimeout(180); if(w===768||w===1024)await shot(w+'-3');
    const report=await p.evaluate(()=>{
      const rect=s=>document.querySelector(s).getBoundingClientRect();
      const game=rect('main'),low=rect('#stock'),till=rect('#till'),boxes=rect('#boxes');
      const warnings=[];
      const overlaps=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
      if(overlaps(low,till)||overlaps(boxes,low)||overlaps(boxes,till))warnings.push('overlap');
      for(const s of ['#req','#keys','#value','#erase','#bottom','#stock','#boxes','#send','.flavour','#music','#cat']){
        const el=rect(s);
        if(el.left<game.left-1||el.top<game.top-1||el.right>game.right+1||el.bottom>game.bottom+1)warnings.push(s+' overflow')
      }
      const seen=kind=>{for(const e of document.querySelectorAll(kind)){
        const r=e.getBoundingClientRect();if(!r.width)continue;
        if(!e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))warnings.push(e.id||e.className+' covered')
      }};
      seen('button,input');
      const heights=['#erase','.flavour','[data-pos]','#send','#choose','#music'].map(s=>Math.round(rect(s).height));
      return {heights,warnings}
    });
    const more=await p.evaluate(()=>{
       const issues=[];
       const width=el=>el.getBoundingClientRect().width;
       const inside=(part,parent)=>{
         let a=part.getBoundingClientRect(),b=parent.getBoundingClientRect();
         return a.left>=b.left-2&&a.top>=b.top-2&&a.right<=b.right+2&&a.bottom<=b.bottom+2
       };
       for(let q of [
        {kind:'add',given:[10,10],total:20,flavors:[2,1]},
        {kind:'add',given:[10,9,1],total:20,flavors:[2,3,4]},
        {kind:'change',given:[null,null],total:19,index:0,delta:2,stock:[8,9],flavors:[2,5]},
        {kind:'pickup',given:[null,null],total:18,take:9,stock:[10,8],flavors:[2,5]},
        {kind:'compare',given:[9,null],total:19,delta:1,flavors:[1,2]},
        {kind:'open',given:[null,null],total:11,flavors:[2,6]},
        {kind:'missing',given:[8,null],total:16,flavors:[2,5]}
       ]){
         guest=6;begin(q);
         if(q.kind==='open'){previous=Bakery.choices(q).slice(0,-1);begin(q,true)}
         const inspect=tag=>{
           for(let [sel,holder] of [['#req,#say,#buyer','#docket'],['#custom,#keys,#coach,#sign,#selectSign,#send,#amount','#till'],['.cell','#boxes'],['.term b,#value','#amount'],['#basket','#pickup']]){
             for(const el of all(sel)){
              if(holder==='#boxes'&&!el.closest('#boxes'))continue;
              if(width(el)&&!inside(el,$(holder)))issues.push(tag+':'+sel)
             }
           }
         };
         inspect(q.kind);
         showCoach();$('#demo').click();inspect(q.kind+'-help');hideCoach();
       }
       return [...new Set(issues)]
    });
    if(w===768){
      await shot('missing');
      await p.evaluate(()=>begin({kind:'pickup',given:[null,null],stock:[8,5],total:13,take:8,flavors:[0,1]}));await shot('pickup');
      await p.locator('[data-pos="0"]').first().tap();assert.equal(await p.locator('[data-return]').count(),1);
      await p.locator('#choose').tap();await shot('book');await p.locator('#back').tap()
    }
    console.log(w+'x'+h,report.heights.join('/'),[...report.warnings,...more].join(',')||'OK');
    errors.push(...report.warnings,...more)
  }
  assert.equal(errors.length,0,errors.slice(0,8).join(','))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
