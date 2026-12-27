'use strict';
// 用独立的小店验证孩子可能停下、换主意、求助、输错的几条路。
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const file=process.argv[2]||path.join(__dirname,'../../猫咪蛋糕店/index.html');
const oldFile=path.resolve(__dirname,'../../保留版/09-v1.0.2-local.2-分步接单与换题/index.html');
const action=fs.readFileSync(path.join(__dirname,'营业操作.js'),'utf8');
const options={viewport:{width:390,height:730},isMobile:true,hasTouch:true,reducedMotion:'reduce',offline:true};
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const errors=[];
 try{
  const p=await browser.newPage(options);
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3000);
  const tap=require('./看完要求.cjs')(p);
  const act=()=>p.evaluate(action);
  const read=()=>p.evaluate(()=>JSON.parse(JSON.stringify(progressData())));
  const state=()=>p.evaluate(()=>[phase,pair,middle,answer,...counts]);
  const fill=async n=>{for(const x of String(n))await tap('[data-k="'+x+'"]');await tap('#checkAnswer')};
  const resume=async()=>{
    const saved=await read();assert(await p.evaluate(()=>storageOK&&validSave(progressData(),Bakery,ShopPlan)));
    await p.reload();assert.deepEqual(await read(),saved);assert(await p.evaluate(()=>storageOK))
  };
  await p.goto(pathToFileURL(file).href);await tap('#startDay');
  await tap('#cat');
  const initial=await p.evaluate(()=>order.given);
  const rows=()=>p.evaluate(()=>all('#workMat .matRow').map(e=>e.querySelectorAll('.pic,.biscuit').length));
  assert.deepEqual(await rows(),initial);
  await tap('[data-row="1"]');assert.deepEqual(await rows(),[initial[0]+1,initial[1]-1]);
  await tap('[data-row="0"]');assert.deepEqual(await rows(),initial);
  await tap('[data-row="0"]');await tap('#demo');assert.deepEqual(await rows(),[initial[0]+initial[1]-10,10]);
  await tap('#demo');assert.deepEqual(await rows(),initial);
  await tap('#demo');assert.deepEqual(await rows(),[10,initial[0]+initial[1]-10]);
  await tap('#try');assert.equal(await p.locator('#matCopy .pic').count(),initial[0]+initial[1]);
  await fill(99);assert(await p.isVisible('#matCopy'));
  await tap('#matCopy');assert.deepEqual(await rows(),[10,initial[0]+initial[1]-10]);
  await tap('#try');assert.deepEqual(await state(),['calc','',null,'',0,0]);
  await act();assert(!await p.isVisible('#matCopy'));
  await tap('[data-fill="5"]');await tap('#undo');
  assert.deepEqual((await read()).desks.shop.counts,[0,0]);
  await act();await tap('#next');
  const q=(await read()).desks.shop.order;
  await fill(10);assert.deepEqual(await state(),['calc','01',10,'',0,0,0]);
  await fill(99);await resume();assert.deepEqual(await state(),['calc','01',10,'',0,0,0]);
  await fill(q.total);await resume();
  assert.deepEqual(await state(),['wrap','01',10,String(q.total),...q.given]);
  assert.equal(await p.locator('#prepared .cell .pic').count(),q.total);
  await tap('#byHand');await tap('[data-fill="6"]');await resume();
  assert((await read()).desks.shop.handWrap);
  await tap('#reset');assert(await p.isVisible('#wrapPanel'));
  await tap('#byHand');await act();await resume();
  assert(await p.isVisible('#wrapPanel'));assert(!await p.isVisible('#byHand'));
  assert.equal((await read()).shop.visits,1);
  const selected='#seals button:nth-child(2)',seal=await p.locator(selected).getAttribute('data-seal');
  await tap(selected);await resume();
  const sold=await read();
  assert.equal(sold.shop.visits,2);assert.equal(sold.desks.shop.seal,seal);assert.equal(sold.slips[0].seal,seal);
  assert.equal(await p.locator('#gifts .sealArt').count(),3);
  assert.equal(sold.slips[0].first,q.given[0]+' ＋ '+q.given[1]+' ＝ 10');
  assert.equal(sold.slips[0].front,'10 ＋ '+q.given[2]+' ＝ '+q.total);
  await tap('#choose');await tap('#receiptsTab');
  assert.equal(await p.innerText('[data-slip="0"] .firstCalc'),sold.slips[0].first);
  await tap('[data-slip="0"]');
  assert(!await p.isVisible('[data-slip="0"] .firstCalc'));
  assert(await p.isVisible('[data-slip="0"] .sealArt'));await tap('#back');
  await tap('#next');await tap('[data-star]');await tap('#startDay');
  console.log('通过 手摆凑十、边看边算、直接写小计、答错重来、自己装或交给粥粥、贴纸与小票');
  const gap=(await read()).desks.shop.order;
  assert(gap.fillBox);const n=gap.total-gap.given[0],wrong=n>1?n-1:2;
  await tap('.fixed .cell');assert.deepEqual(await state(),['pack','',null,'',gap.given[0],0]);
  await tap('[data-fill="'+wrong+'"]');await tap('#send');await resume();
  assert.deepEqual(await state(),['pack','',null,'',gap.given[0],wrong]);
  assert.equal((await read()).shop.visits,2);
  await tap('#undo');await tap('[data-fill="'+n+'"]');await tap('#send');
  assert.equal((await read()).shop.visits,3);assert((await p.innerText('#split')).endsWith('＝ '+n));
  await tap('#next');assert(await p.isVisible('#till'));
  await act();await act();await tap('#next');await act();
  const swap=(await read()).desks.shop;
  assert(swap.order.swapAgain);
  const more=swap.order.more,box='[data-index="'+more+'"]';
  const adjust=d=>tap(box+' [data-portion="'+(swap.counts[more]+d)+'"]');
  await adjust(1);assert(await p.isDisabled('#send'));
  await tap('#cat');assert(await p.isVisible(box+'.check'));
  await tap('#undo');await adjust(swap.order.moreBy);await resume();await tap('#send');
  assert.equal((await read()).shop.visits,5);
  console.log('通过 补盒不提前报答案、留住已装数量、补数转算式、按客人要求等量换口味');
  await tap('#choose');await tap('[data-mode="mix"]');
  const beginTest=q=>p.evaluate(q=>begin({flavors:[0,1,2].slice(0,q.given.length),...q}),q);
  await beginTest({kind:'missing',given:[6,4,null],total:15});
  await fill(10);assert.deepEqual(await state(),['calc','12',10,'',0,0,0]);await resume();
  await tap('#cat');await tap('[data-row="0"] .slot:first-child');await tap('[data-row="1"] .slot:first-child');
  assert.equal(await p.locator('.takenAway').count(),2);
  await tap('.takenAway');assert.equal(await p.locator('.takenAway').count(),1);
  await tap('#demo');await tap('#demo');await tap('#try');
  assert.equal(await p.locator('#matCopy .takenAway').count(),10);
  await fill(4);assert(await p.isVisible('#matCopy'));await fill(5);
  assert.deepEqual(await state(),['pack','12',10,'5',0,0,0]);
  // 两个减数的和恰等于最终得数时，孩子直接口算也应通过。
  await beginTest({kind:'missing',given:[5,4,null],total:18});
  await fill(9);assert.deepEqual(await state(),['pack','',null,'9',0,0,0]);
  for(const delta of [-2,2]){
    await beginTest({kind:'compare',given:[6,null],total:12+delta,inverse:true,delta});
    assert.equal(await p.innerText('#buyer span'),await p.evaluate(()=>flavor(0)+'比'+flavor(1)+(order.delta>0?'少':'多')+' 2 个。'));
    await tap('[data-op="'+(delta>0?'-':'+')+'"]');assert(await p.isVisible('#selectSign'));
    await tap('#cat');await tap('#demo');assert.deepEqual(await rows(),[6,6+delta]);
    await tap('#try');assert.equal(await p.locator('#matCopy .focusItem').count(),2);
    await tap('[data-op="'+(delta>0?'+':'-')+'"]');await fill(6+delta);await resume()
  }
  console.log('通过 连减两盒合计、去掉和放回、口算优先、反过来说的比较');
  await tap('#choose');await tap('#returnShop');await tap('#startDay');
  const until=condition=>p.evaluate('(()=>{let k=0;while(!('+condition+')&&k++<180){'+action+'}if(k>=180)throw Error("没有走到目标订单")})()');
  await until('shop.day===6&&shop.slot===1&&phase==="cash"');
  await tap('#cat');assert(await p.isVisible('#countOn'));
  const bill=(await read()).desks.shop.order;
  assert.equal(await p.locator('#countOn .price').count(),bill.total-10);
  await tap('[data-money="1"]');assert.equal(await p.locator('#countOn .returned').count(),1);
  await tap('#moneyTray button');assert.equal(await p.locator('#countOn .returned').count(),0);
  await tap('[data-money="10"]');await tap('#payOut');
  assert.equal((await state())[0],'cash');await tap('#undoMoney');await tap('[data-money="1"]');await resume();
  assert.deepEqual((await read()).desks.shop.tender,[1]);await act();
  await until('shop.day===7&&shop.slot===1&&order.confirmed&&phase==="calc"');
  const changed=(await read()).desks.shop;
  assert.equal(changed.middle,changed.order.stock[0]+changed.order.stock[1]);
  await fill(changed.middle);await resume();assert.equal((await state())[0],'calc');
  const updated=changed.order.stock[changed.order.index]+changed.order.delta;
  await fill(updated);await resume();
  assert.deepEqual((await state()).slice(0,4),['calc',changed.order.index?'12':'02',updated,'']);
  await act();assert(await p.isVisible('#cashier'));await resume();assert((await read()).desks.shop.pending);
  await until('shop.day===8');assert.equal((await read()).shop.visits,28);
  console.log('通过 找零凑整、拿回与超额、回店留货、改单中断和第八天收店');
  if(fs.existsSync(oldFile)){
    const old=await browser.newPage(options);
    await old.goto(pathToFileURL(oldFile).href);
    const saved=await old.evaluate('(()=>{let k=0;while(!(shop.day===5&&shop.slot===0&&phase==="calc"&&shop.stage==="active")&&k++<165){'+action+'}if(k>=165)throw Error("未进入第六天");choosePair("12");key("1");key("0");confirmMath();const snap=()=>JSON.parse(JSON.stringify(progressData()));const a=snap();'+action+';packEdit(0,1);return [a,snap()]})()');
    await old.close();
    for(const data of saved){
      await p.evaluate(data=>{if(!validSave(data,Bakery,ShopPlan))throw Error("旧版存档无效");restore(data);markMode();shopPanel.close();remember()},data);
      await resume();
      assert.deepEqual((await read()).desks.shop,data.desks.shop);
      await until('done');await resume();assert.equal((await read()).shop.visits,data.shop.visits+1)
    }
    console.log('通过 local.2 的三盒连减小计、部分装盒迁移与续玩')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
