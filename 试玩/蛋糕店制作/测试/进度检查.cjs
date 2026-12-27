'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const file=process.argv[2]||path.join(__dirname,'../../猫咪蛋糕店/index.html');
const url=file.startsWith('http')?file:pathToFileURL(file).href;
const scripts=fs.readFileSync(path.join(__dirname,'营业操作.js'),'utf8');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const errors=[];
 try{
  const ctx=await browser.newContext({viewport:{width:810,height:1080},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5500);
  await p.goto(url);
  const hit=require('./看完要求.cjs')(p);
  const step=()=>p.evaluate(scripts);
  const snapshot=()=>p.evaluate(()=>JSON.stringify(progressData()));
  const verify=async prev=>assert.equal(await snapshot()===prev,true,'恢复后进度不符');
  await hit('#startDay');await step();await hit('[data-five="0"]');await hit('#music');
  const saved=await snapshot();
  await hit('#name');await hit('#familyButton');
  const dlPromise=p.waitForEvent('download');
  await hit('#exportSave');
  const dl=await dlPromise;
  assert(dl.suggestedFilename().endsWith('.save.json'));
  const backup=fs.readFileSync(await dl.path(),'utf8');
  assert.equal(backup,saved);
  await hit('#familyBack');await hit('#startDay');await step();await step();
  const later=await snapshot();
  assert.notEqual(later,saved);
  await hit('#name');await hit('#familyButton');
  const load=async text=>{
    await p.setInputFiles('#restoreFile',{name:'cake.save.json',mimeType:'application/json',buffer:Buffer.from(text)});
  };
  const data=JSON.parse(saved);
  data.slips=[{guest:0,title:'<img>',front:'123',back:'321',caption:'456'}];
  for(const bad of ['{','{}',JSON.stringify(data),JSON.stringify({...JSON.parse(backup),version:999})]){
    await load(bad);await p.waitForFunction(()=>document.querySelector('#storageText').textContent.includes('无法识别'));
    assert(!(await p.isVisible('#acceptImport')));await verify(later)
  }
  await load(backup);await hit('#rejectImport');await verify(later);
  await load(backup);await hit('#acceptImport');await verify(saved);
  await hit('#familyButton');await hit('#rollback');await hit('#acceptImport');await verify(later);
  await p.reload();await verify(later);
  await hit('#name');await hit('#freeButton');await hit('[data-mode=pickup]');
  await step();await p.reload();await step();await step();assert(await p.evaluate(()=>order.kind==='collect'));
  await hit('#choose');await hit('#returnShop');await hit('#startDay');
  assert.deepEqual(await p.evaluate(()=>[shop.slot,shop.visits,shop.day]),[1,1,0]);
  assert.equal(await p.evaluate(()=>storageOK),true);
  assert.deepEqual(errors,[]);
  console.log('通过 导出、异常文件、取消、恢复、撤回、刷新、单练独立留货和主线接续')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
