'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const file=process.argv[2]||path.join(__dirname,'../../猫咪蛋糕店/index.html');
const shots=process.argv[3];
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const errors=[];
 try{
  const p=await browser.newPage({viewport:{width:1080,height:810},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(2500);
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await p.goto((file.startsWith('http')?file:pathToFileURL(file).href)+'#mix');
  const tap=sel=>p.locator(sel).first().tap();
  const shot=async name=>{if(shots){await p.waitForTimeout(320);await p.screenshot({path:path.join(shots,name+'.jpg'),quality:90})}};
  await tap('#choose');await shot('orders');await tap('#receiptsTab');
  assert.equal(await p.locator('.receipt').count(),0);await tap('#back');
  await p.evaluate(()=>{guest=0;begin({kind:'add',given:[8,5],total:13,flavors:[0,1]});counts=[8,5];draw();key('1');key('2');confirmMath()});
  await tap('#choose');await tap('#receiptsTab');assert.equal(await p.locator('.receipt').count(),0);await tap('#back');
  await p.evaluate(()=>{key('1');key('3');confirmMath();send();send()});
  await tap('#choose');await tap('#receiptsTab');assert.equal(await p.locator('.receipt').count(),1);
  assert.equal(await p.innerText('.calculation'),'8 ＋ 5 ＝ 13');await tap('.receipt');
  assert.equal(await p.innerText('.calculation'),'13 − 8 ＝ 5');await tap('#back');
  await p.evaluate(()=>{guest=5;begin({kind:'pickup',stock:[7,6],take:8,total:13,flavors:[3,6],given:[null,null]});counts=[3,2];draw();key('5');confirmMath();send()});
  assert.equal(await p.evaluate(()=>slips.length),1);
  await p.evaluate(()=>{pending=null;mode='mix';begin()});
  const batch=fs.readFileSync(path.join(__dirname,'连续接单.js'),'utf8');
  console.log(await p.evaluate(batch));
  await tap('#choose');await tap('#receiptsTab');assert.equal(await p.locator('.receipt').count(),6);
  await shot('receipts');
  const checkLines=async()=>{
    for(const expr of await p.locator('.receipt .firstCalc:visible,.receipt .calculation:visible').allInnerTexts()){
      const [left,right]=expr.split(' ＝ ');
      assert.equal(left.split(' ＋ ').reduce((sum,part)=>sum+part.split(' − ').map(Number).reduce((a,b)=>a-b),0),Number(right),expr)
    }
  };
  await checkLines();
  for(let j=0;j<6;j++){
    const s='[data-slip="'+j+'"]';
    await tap(s)
  }
  await checkLines();await shot('receipts-back');
  await p.setViewportSize({width:768,height:1024});await shot('receipts-vertical');
  await tap('#ordersTab');await tap('[data-mode=add]');
  assert(await p.isVisible('#till'));assert.equal(await p.evaluate(()=>mode),'add');
  await p.reload();assert.equal(await p.evaluate(()=>slips.length),6);
  assert.deepEqual(errors,[]);console.log('通过 小票翻面、六张限制、两次取货合并、刷新保留')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
