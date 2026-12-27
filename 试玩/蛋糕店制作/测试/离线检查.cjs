'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const file=process.argv[2]||path.join(__dirname,'../../猫咪蛋糕店/index.html');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 try{
   const page=await browser.newPage({hasTouch:true,offline:true,viewport:{width:1024,height:768}});
   const external=[],errors=[];
   page.on('request',r=>{if(r.url().startsWith('http'))external.push(r.url())});
   page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(3600);
   await page.goto(pathToFileURL(file).href+'#missing');
   await page.locator('#music').tap();
   await page.reload();
   assert.equal(await page.locator('#music').getAttribute('aria-pressed'),'false');
   await page.locator('#music').tap();
   await page.waitForFunction(()=>player?.ctx.state==='running');
   await page.locator('#music').tap();
   await page.waitForFunction(()=>player.ctx.state==='suspended');
   await page.evaluate(()=>{
     const ns=order.given.map(v=>v??order.total-Bakery.sum(order.given));
     String(ns.at(-1)).split('').forEach(key);confirmMath();
     ns.forEach((quantity,i)=>{for(let j=0;j<quantity;j++)packEdit(i,1)});
     send()
   });
   assert(await page.isVisible('#sold'));
   const data=await page.evaluate(()=>({settings:Object.keys(localStorage).sort(),session:Object.keys(sessionStorage),slips:slips.length}));
   assert.deepEqual(data,{settings:['cake-shop-v1','cake-song'],session:[],slips:1});
   await page.reload();
   assert.equal(await page.evaluate(()=>slips.length),1);assert(await page.evaluate(()=>done&&storageOK));
   assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
   console.log('通过 断网启动与交单、音乐状态切换、半单与小票本地保存和刷新恢复')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
