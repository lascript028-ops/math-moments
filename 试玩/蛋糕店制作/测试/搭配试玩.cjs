'use strict';
// 固定开店题组，从正常接待走到换口味。旧进度由上一版实际玩出来。
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const file=process.argv[2]||path.join(__dirname,'../../猫咪蛋糕店/index.html');
const older=path.resolve(__dirname,'../../保留版/11-v1.0.2-local.4-小兔的取货单/index.html');
const shots=process.argv[3],act=fs.readFileSync(path.join(__dirname,'营业操作.js'),'utf8');
const options={isMobile:true,hasTouch:true,offline:true,reducedMotion:'reduce',viewport:{width:390,height:730}};
const url=f=>pathToFileURL(f).href;
const slot=(i,n)=>'[data-index="'+i+'"] [data-portion="'+n+'"]';
async function arrive(p,seed,day=1,slot=2){
  await p.evaluate(seed=>{
    shop=ShopPlan.fresh(seed);mode='shop';pending=null;slips.length=0;desks.clear();startVisit();openShop()
  },seed);
  const visit=p.evaluate('(()=>{let n=0;while(!(shop.stage==="active"&&shop.day==='+day+'&&shop.slot==='+slot+'&&order.swap)&&n++<220){'+act+'}return n})()');
  assert(await visit<220)
}
const data=p=>p.evaluate(()=>JSON.parse(JSON.stringify(progressData())));
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const errors=[];
 try{
  const p=await browser.newPage(options);p.setDefaultTimeout(3200);p.on('pageerror',e=>errors.push(e.message));
  const tap=require('./看完要求.cjs')(p);
  const choose=(i,n)=>tap(slot(i,n));
  const read=()=>data(p);
  const state=()=>p.evaluate(()=>[phase,...counts,historyStack.length]);
  const resume=async()=>{
    const saved=await read();
    assert(await p.evaluate(()=>validSave(progressData(),Bakery,ShopPlan)&&storageOK));
    await p.reload();assert.deepEqual(await read(),saved);
    assert(await p.evaluate(()=>storageOK&&!shopPanel.open))
  };
  const shot=async name=>{if(shots)await p.screenshot({path:path.join(shots,name+'.jpg'),quality:95})};
  const pos=async s=>{
    const r=await p.locator(s).first().boundingBox();assert(r,s);
    return {x:r.x+r.width/2,y:r.y+r.height/2}
  };
  const cd=await p.context().newCDPSession(p);
  const touch=(type,point)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
  async function slide(from,to,preview,cancel=false){
    const a=await pos(from),b=await pos(to);
    await touch('touchStart',a);
    for(let k=1;k<=6;k++)await touch('touchMove',{x:a.x+(b.x-a.x)*k/6,y:a.y+(b.y-a.y)*k/6});
    if(preview)await preview();
    await touch(cancel?'touchCancel':'touchEnd')
  }
  await p.goto(url(file));await arrive(p,1367);
  assert.deepEqual((await read()).desks.shop.order.flavors,[0,3]);
  assert.equal(await p.locator('.mixSlot').count(),20);
  assert.equal(await p.locator('#boxes .tools,[data-exchange]').count(),0);
  await choose(0,2);
  assert(await p.isVisible('#boxes [data-index="0"].turnLight'));
  await tap('#undo');
  await choose(0,6);await resume();
  assert(await p.isVisible('#boxes [data-index="1"].turnLight'));
  assert.deepEqual(await state(),['pack',6,0,1]);
  await choose(1,8);assert(await p.isDisabled('#send'));
  await choose(1,7);assert(await p.isVisible('#send.turnLight'));
  await shot('第一次搭配390');await p.locator('#send').tap();
  assert.match(await p.innerText('#words'),/把 2 个芒果换成草莓/);
  assert.equal(await p.locator('.toSwap .pic').count(),4);
  assert(!await p.isVisible('#packing'));
  await resume();assert(await p.isVisible('#talkGo'));await shot('想换口味390');
  const revision=await read();
  await tap('#talkBack');assert.equal(await p.innerText('#words'),'刚才这两盒，一共 13 个。');
  assert.deepEqual(await p.locator('.orderCake b').allTextContents(),['6 个','7 个']);
  await p.keyboard.press('ArrowRight');assert.deepEqual(await read(),revision);
  await tap('#talkGo');assert(await p.isVisible('#boxes [data-index="0"].turnLight'));
  await resume();const first=await read();
  assert.equal(first.shop.visits,4);assert.equal(first.desks.shop.order.moreBy,2);
  assert.match(await p.innerText('#buyer'),/把 2 个芒果换成草莓/);
  assert.deepEqual(await state(),['pack',6,7,0]);await shot('客人换口味390');
  await choose(0,1);assert.match(await p.innerText('#say'),/10 个/);
  assert.deepEqual(await state(),['pack',6,7,0]);
  await choose(1,2);assert.equal(await p.innerText('#packGoal'),'芒果 7 − 2 ＝ ？');
  assert.match(await p.innerText('#say'),/换完/);assert.deepEqual(await read(),first);
  await choose(0,7);assert.deepEqual(await state(),['pack',7,6,1]);
  assert(await p.isDisabled('#send'));await tap('#cat');assert.equal(await p.innerText('#packGoal'),'草莓 6 ＋ 2 ＝ ？');
  await tap('#undo');assert.deepEqual(await read(),first);
  await choose(1,5);assert.deepEqual(await state(),['pack',8,5,1]);
  assert.equal(await p.locator('.mixSlot.gain').count(),2);
  assert.equal(await p.locator('.mixSlot.loss').count(),2);
  assert(await p.isVisible('#send.turnLight'));
  await tap('#friend');await p.keyboard.press('Enter');
  assert.deepEqual(await state(),['pack',8,5,1]);
  await shot('两盒一起变390');await resume();await tap('#reset');await tap('#undo');
  assert.deepEqual(await state(),['pack',8,5,1]);
  await tap('#undo');assert.deepEqual(await read(),first);
  const preview=async()=>{
    await p.waitForFunction(()=>document.querySelectorAll('.mixSlot.gain').length===2);
    assert.equal(await p.innerText('#packGoal'),'8 ＋ 5 ＝ 13');
    assert.deepEqual(await read(),first);
    assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem(STORE))),first)
  };
  await slide(slot(0,6),slot(0,8),preview,true);
  assert.deepEqual(await read(),first);assert.equal(await p.locator('.mixSlot.gain').count(),0);
  await slide(slot(0,6),slot(1,5));assert.deepEqual(await read(),first);
  await slide(slot(0,6),slot(0,8),preview);
  assert.deepEqual(await state(),['pack',8,5,1]);await tap('#undo');
  await p.setViewportSize({width:1080,height:810});await shot('客人换口味1080');
  await p.locator(slot(0,8)).press('Space');assert.deepEqual(await state(),['pack',8,5,1]);
  await p.keyboard.press('Backspace');assert.deepEqual(await read(),first);
  await choose(0,8);await shot('两盒一起变1080');await tap('#send');await resume();
  const sold=await read();assert.equal(sold.shop.visits,5);assert.equal(sold.shop.delivered-first.shop.delivered,13);
  assert.equal(sold.slips.length,first.slips.length+1);
  assert.equal(sold.slips[0].first,'原来 6 ＋ 7 ＝ 13');assert.equal(sold.slips[0].front,'现在 8 ＋ 5 ＝ 13');
  await shot('原来和现在1080');await tap('#choose');await tap('#receiptsTab');
  assert.equal(await p.innerText('[data-slip="0"] .firstCalc'),sold.slips[0].first);await tap('#back');
  console.log('通过 6 和 7 换成 8 和 5，任一盒一步完成、反转不交货、滑动预览与取消、键盘、撤销和一张小票');
  await arrive(p,6);await choose(0,6);await choose(1,6);await tap('#send');
  assert.equal((await read()).desks.shop.order.moreBy,3);
  await choose(1,3);assert(await p.isDisabled('#send'));assert.equal(await p.innerText('#packGoal'),'芒果 6 ＋ 3 ＝ ？');
  await tap('#undo');await choose(0,3);assert(await p.isEnabled('#send'));
  assert.deepEqual(await state(),['pack',3,9,1]);await tap('#send');await resume();
  console.log('通过 点到换出的个数时提示原数和增减，换 3 个后恰好剩 3 个仍能一步交货');
  await arrive(p,10,8);await choose(0,8);await choose(1,8);await tap('#send');
  const market=await read();assert.equal(market.desks.shop.order.more,1);
  await choose(1,10);await resume();await tap('#send');await resume();
  assert.equal(await p.isVisible('#cashier'),true);
  await tap('[data-money="2"]');await resume();await tap('[data-money="2"]');await tap('#payOut');await resume();
  const paid=await read();assert.deepEqual(paid.desks.shop.counts,[6,10]);assert.equal(paid.shop.sales-market.shop.sales,16);
  assert.equal(paid.shop.visits-market.shop.visits,1);assert.equal(paid.shop.delivered-market.shop.delivered,16);
  assert.equal(paid.slips[0].back,'20 − 16 ＝ 4');await shot('满盒找零1080');
  for(const invalid of [{moreBy:4},{moreBy:1},{moreBy:3},{moreBy:2,more:undefined}]){
    const item=structuredClone(market);Object.assign(item.desks.shop.order,invalid);
    assert(!await p.evaluate(x=>validSave(x,Bakery,ShopPlan),item))
  }
  const wrong=structuredClone(first);
  wrong.desks.shop.counts[1]++;assert(!await p.evaluate(x=>validSave(x,Bakery,ShopPlan),wrong));
  console.log('通过 市集一盒正好装满、找零中断和交货后重开，收入只记一次，拒绝无法实现的变更');
  if(fs.existsSync(older)){
    const old=await browser.newPage(options);old.on('pageerror',e=>errors.push(e.message));await old.goto(url(older));
    await arrive(old,1367);
    await old.evaluate(()=>packEdit(0,6));const partial=await data(old);
    await old.evaluate(()=>{packEdit(1,7);send();packEdit(order.more,1)});
    const half=await data(old);assert.deepEqual(half.desks.shop.counts,[7,7]);
    await old.evaluate(()=>{packEdit(1-order.more,-1);send()});const complete=await data(old);
    assert.deepEqual(complete.desks.shop.counts,[7,6]);await old.close();
    for(const item of [partial,half,complete]){
      await p.evaluate(x=>{restore(x);remember()},item);await resume();assert.deepEqual(await read(),item);
      if(item===partial){await choose(1,7);await tap('#send');assert.equal((await read()).desks.shop.order.moreBy,2)}
      if(item===half){
        assert.match(await p.innerText('#say'),/补齐/);await choose(1,5);await tap('#undo');
        assert.deepEqual(await read(),item);await choose(0,8);await tap('#send');await resume();
        assert.deepEqual((await read()).desks.shop.counts,[8,5])
      }
      if(item===complete)assert(await p.isVisible('#sold'))
    }
    console.log('通过 local.4 选完一盒、单边改到 14 个、已经按旧要求交货的三份存档')
  }
  await tap('#choose');await tap('[data-mode="open"]');
  const all=await p.evaluate(()=>{
    const cases=[];
    for(let total=9;total<=16;total++){
      begin({kind:'open',given:[null,null],flavors:[2,8],total});
      const how=Bakery.choices(order);
      for(const [j,ns] of how.entries()){
        const pick=(i,n)=>tray[i].querySelector('[data-portion="'+n+'"]').click();
        if(j===0){pick(0,ns[0]);pick(1,ns[1])}
        else{
          if(!$('#send').disabled)throw Error('重复搭配可以交货');
          pick(j%2,ns[j%2])
        }
        if(counts.join()!==ns.join()||$('#send').disabled)throw Error('合法搭配不可用');
        $('#send').click();
        if(!done||$('#another').hidden!==(j===how.length-1)||!validSave(progressData(),Bakery,ShopPlan))throw Error('单练交货或保存异常');
        if(!$('#another').hidden)$('#another').click()
      }
      cases.push(previous.length)
    }
    return cases
  });
  assert.deepEqual(all,[8,9,10,9,8,7,6,5]);await resume();
  console.log('通过 自由搭配的 62 种分法，连续换搭配、重复提醒与全部完成后重开');
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
