'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const file=process.argv[2]||path.join(__dirname,'../../猫咪蛋糕店/index.html');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const errors=[];
 try{
   const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:810,height:1080}});
   p.setDefaultTimeout(2400);
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(file).href+'#mix');
   const tap=s=>p.locator(s).first().tap();
   const count=()=>p.evaluate(()=>counts.slice());
   const point=async sel=>{
     const r=await p.locator(sel).first().boundingBox();
     return {x:r.x+r.width/2,y:r.y+r.height/2}
   };
   const cdp=await p.context().newCDPSession(p);
   async function drag(from,to,cancel=false){
     const a=await point(from),b=await point(to);
     const touch=(type,v)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:v?[v]:[]});
     await touch('touchStart',a);
     for(let i=1;i<=4;i++)await touch('touchMove',{x:a.x+(b.x-a.x)*i/4,y:a.y+(b.y-a.y)*i/4});
     await touch(cancel?'touchCancel':'touchEnd')
   }
   async function fast(s,n){const pt=await point(s);while(n-->0)await p.touchscreen.tap(pt.x,pt.y)}
   for(const [width,height] of [[810,1080],[1080,770]]){
     await p.setViewportSize({width,height});await p.waitForTimeout(200);
     await p.evaluate(()=>begin({kind:'add',flavors:[2,3,4],given:[8,5,3],total:16}));
     await tap('[data-term="0"]');await tap('[data-term="1"]');
     await tap('[data-k="1"]');await tap('[data-k="3"]');await tap('#checkAnswer');
     await tap('[data-k="1"]');await tap('[data-k="6"]');await tap('#checkAnswer');
     const five='[data-five="0"]', flavor='[data-add="2"]';
     await tap(five);assert.deepEqual(await count(),[5,0,0]);
     await tap('#undo');assert.deepEqual(await count(),[0,0,0]);
     await fast(five,3);assert.deepEqual(await count(),[10,0,0]);
     await tap('#undo');assert.deepEqual(await count(),[5,0,0]);
     await fast(flavor,3);assert.deepEqual(await count(),[8,0,0]);
     await drag('[data-pos="0"]','.tools');assert.deepEqual(await count(),[7,0,0]);
     await drag(flavor,'.box',true);assert.deepEqual(await count(),[7,0,0]);
     await drag(flavor,'.box');assert.deepEqual(await count(),[8,0,0]);
     await tap('[data-five="1"]');await fast('[data-add="4"]',3);
     assert.deepEqual(await count(),[8,5,3]);
     await p.setViewportSize({width:height,height:width});await p.waitForTimeout(240);
     assert.deepEqual(await count(),[8,5,3]);await tap('#send');
     assert(await p.isVisible('#sold'));
     await p.evaluate(()=>begin({kind:'pickup',flavors:[0,2],stock:[7,6],given:[null,null],take:9,total:13}));
     await tap('[data-k="4"]');await tap('#checkAnswer');assert.equal(await p.locator('.five').count(),2);
     await drag('[data-pos="1"]','#basket');assert.deepEqual(await count(),[7,5]);
     await drag('[data-return="1"]','.box[data-flavor="0"]');assert.deepEqual(await count(),[7,5]);
     await drag('[data-return="1"]','.box[data-flavor="2"]');assert.deepEqual(await count(),[7,6]);
     await fast('[data-pos="0"]',5);await fast('[data-pos="1"]',4);
     assert.deepEqual(await count(),[2,2]);await tap('#send');assert(await p.isVisible('#sold'));
     console.log(width,'触控通过')
   }
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
