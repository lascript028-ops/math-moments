'use strict';
// 按真实的开店顺序到达每一单，再用触屏、旋屏和重新打开验证手上的半单。
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const file=process.argv[2]||path.join(__dirname,'../../猫咪蛋糕店/index.html');
const oldFile=path.resolve(__dirname,'../../保留版/10-v1.0.2-local.3-摆盘与贴纸/index.html');
const act=fs.readFileSync(path.join(__dirname,'营业操作.js'),'utf8');
const options={isMobile:true,hasTouch:true,offline:true,viewport:{width:390,height:730}};
const url=f=>pathToFileURL(f).href;
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const errors=[];
 try{
  const p=await browser.newPage(options);
  p.setDefaultTimeout(3200);p.on('pageerror',e=>errors.push(e.message));
  const goto=(page,goal)=>page.evaluate('(()=>{let tries=0;while(!('+goal+')&&tries++<250){'+act+'}if(tries>=250)throw Error("没有走到目标订单")})()');
  const visit=(day,slot,state)=>goto(p,'shop.stage==="active"&&shop.day==='+day+'&&shop.slot==='+slot+'&&phase==="'+state+'"');
  const q=()=>p.evaluate(()=>order);
  const data=()=>p.evaluate(()=>JSON.parse(JSON.stringify(progressData())));
  const tap=require('./看完要求.cjs')(p);
  const slot=n=>'[data-slot="'+n+'"]';
  const row=()=>p.evaluate(()=>rowValue);
  const put=async n=>{for(const x of String(n))await tap('[data-k="'+x+'"]');await tap('#checkAnswer')};
  const money=n=>'[data-money="'+n+'"]';
  const main=async name=>assert.equal(await p.evaluate(()=>phase),name);
  const resume=async()=>{
    const saved=await data();
    assert(await p.evaluate(()=>validSave(progressData(),Bakery,ShopPlan)&&storageOK));
    await p.reload();assert.deepEqual(await data(),saved);
    assert(await p.evaluate(()=>storageOK&&!shopPanel.open))
  };
  const pos=async sel=>{
    const r=await p.locator(sel).first().boundingBox();assert(r,sel);
    return {x:r.x+r.width/2,y:r.y+r.height/2}
  };
  const cd=await p.context().newCDPSession(p);
  const touch=(type,point)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
  async function drag(from,to,cancel=false){
    const a=await pos(from),b=await pos(to);
    await touch('touchStart',a);
    for(let k=1;k<=5;k++)await touch('touchMove',{x:a.x+(b.x-a.x)*k/5,y:a.y+(b.y-a.y)*k/5});
    await touch(cancel?'touchCancel':'touchEnd')
  }
  const term=i=>'[data-term="'+i+'"]';
  await p.goto(url(file));await visit(0,1,'calc');
  await put(99);assert.equal(await p.locator('#amount .pairTip').count(),2);
  const pair10=(await p.locator('#pairs .pairTip').innerText()).split('＋').map(Number);
  assert.equal(pair10[0]+pair10[1],10);
  await drag(term(1),term(2),true);assert.equal((await data()).desks.shop.pair,'');
  await drag(term(2),term(0));assert.equal((await data()).desks.shop.pair,'02');
  await tap('#changePair');await drag(term(0),term(1));await put(10);await resume();
  await put((await q()).total);await main('wrap');
  console.log('通过 先凑十提示、跨一格选数、取消拖动、换算法与中间数接续');
  await visit(2,0,'model');
  let o=await q();const known=o.given[0],need=known+o.delta;
  await tap('#useRow');await main('model');assert.match(await p.innerText('#modelNote'),/要多/);
  await drag(slot(known),slot(need),true);assert.equal(await row(),known);
  await tap('#takeOne');await tap('#useRow');await main('model');
  await tap('#toNumbers');await main('calc');await resume();await tap('#useHands');assert.equal(await row(),known-1);
  await drag(slot(2),slot(need));await resume();assert.equal(await row(),need);
  await p.setViewportSize({width:1080,height:810});await tap('#useRow');await main('wrap');
  assert.deepEqual((await data()).desks.shop.counts,[known,need]);
  await visit(2,1,'model');o=await q();assert(o.delta<0);
  await tap('#toNumbers');await tap('[data-op="+"]');assert(await p.isVisible('#selectSign'));
  await tap('[data-op="-"]');await put(o.given[0]+o.delta);await main('wrap');
  console.log('通过 两排比较、方向弄反、取消滑动、摆一半切算式后恢复、旋屏、少几个用减法');
  for(const i of [0,1]){
    await visit(3,i,'model');o=await q();
    const start=o.stock[o.index],target=start+o.delta;
    if(!i){
      await tap('#toNumbers');await drag(term(1-o.index),term(2));
      assert.equal((await data()).desks.shop.pair,'');
      await drag(term(2),term(o.index));assert.equal((await data()).desks.shop.pair,o.index?'12':'02');
      await tap('#changePair');await tap('#useHands')
    }
    assert.equal(await row(),start);
    await tap(slot(1));await tap('#takeOne');assert.equal(await row(),0);await tap('#useRow');await main('model');
    await p.keyboard.press('ArrowRight');assert.equal(await row(),1);await resume();
    await drag(slot(1),slot(target));
    assert.equal(await row(),target);
    assert.equal(await p.locator(o.delta>0?'#newRack .extra':'#newRack .gone').count(),Math.abs(o.delta));
    await tap('#useRow');await main('calc');await resume();await put(99);await main('calc');
    assert.equal((await data()).desks.shop.middle,target);
    await put(o.total);await main('sold');
    const newStock=o.stock.slice();newStock[o.index]=target;
    const saved=await data();assert.deepEqual(saved.desks.shop.counts,newStock);
    assert.equal(saved.shop.log.at(-1).count,o.total);assert(saved.slips[0].first.endsWith('＝ '+target))
  }
  console.log('通过 添一盒、拿出一部分、滑动和键盘、第二步重试、改单只交付一次');
  await visit(4,0,'pack');o=await q();
  const a=Math.ceil(o.take/2);
  for(let i=0;i<o.take;i++)await tap(i<a?'[data-pos="0"]':'[data-pos="1"]');
  assert(await p.isVisible('#labels'));await tap('#undo');assert(!await p.isVisible('#labels'));
  await tap('[data-pos="1"]');await resume();
  const ns=(await data()).desks.shop.counts;assert(ns.every(Boolean));
  const tag=await p.locator('[data-tag]').last().getAttribute('data-tag');
  await tap('[data-tag="'+tag+'"]');await main('sold');await resume();
  const saved=await data(),ticket=saved.desks.shop.pending.ticket;
  assert.equal(ticket.tag,tag);assert.deepEqual(ticket.stock,ns);
  assert(await p.evaluate(()=>['tag','stock','flavors','guest'].every(k=>{
    const s=JSON.parse(JSON.stringify(progressData())),d=s.desks.shop.pending;
    if(k==='tag')d.ticket.tag='unknown';if(k==='stock')d.ticket.stock.reverse();
    if(k==='flavors')d.ticket.flavors.reverse();if(k==='guest')d.guest=(d.guest+1)%7;
    if(k==='stock'&&d.ticket.stock[0]===d.ticket.stock[1])d.ticket.stock[0]++;
    return !validSave(s,Bakery,ShopPlan)
  })));
  await visit(4,1,'pack');await resume();assert.deepEqual((await data()).desks.shop.pending.ticket,ticket);
  await visit(4,2,'calc');assert.deepEqual(await q(),ticket);
  await tap('#useTicket');await resume();
  assert.deepEqual(await p.evaluate(()=>[pair,middle,bySlip]),['12',ns[0]+ns[1],true]);
  await tap('#changePair');assert.equal(await p.evaluate(()=>bySlip),false);
  await tap('[data-term="1"]');await tap('[data-term="2"]');await put(ns[0]+ns[1]);await resume();
  await put(o.total);await main('sold');await resume();
  assert.equal((await data()).slips[0].seal,tag);
  console.log('通过 取货撤销、贴纸、留货校验、隔单回来接着算、刷新与小票');
  await visit(5,0,'calc');o=await q();
  await put(99);assert.equal(await p.locator('#pairs .pairTip').getAttribute('data-pair'),'12');
  await tap('#cat');assert.equal(await p.evaluate(()=>table.suggest),'12');await tap('#cat');
  await touch('touchStart',await pos(term(1)));await touch('touchMove',await pos(term(2)));
  assert.match(await p.innerText('#pairs .previewPair'),/＋/);
  await touch('touchEnd');assert.equal((await data()).desks.shop.pair,'12');await put(10);await resume();
  await put(o.total-10);await main('wrap');
  console.log('通过 连减拖后两数，落下前预览加法，提示小盘与分步一致');
  await visit(6,0,'cash');
  assert(await p.isVisible('#countOn'));
  const coins=()=>p.evaluate(()=>tender);
  await drag(money(2),'#moneyTray',true);assert.deepEqual(await coins(),[]);
  await drag(money(2),'#counterSlip');assert.deepEqual(await coins(),[]);
  await drag(money(2),'#moneyTray');assert.deepEqual(await coins(),[2]);
  await drag('#moneyTray button',money(1),true);assert.deepEqual(await coins(),[2]);
  await drag('#moneyTray button',money(1));assert.deepEqual(await coins(),[]);
  await tap(money(10));await tap(money(1));assert.deepEqual(await coins(),[10]);
  await tap('#payOut');await main('cash');await tap('#undoMoney');await tap(money(1));await resume();
  await p.setViewportSize({width:390,height:730});await visit(6,1,'cash');
  await p.evaluate(()=>Promise.all($('#cashier').getAnimations().map(a=>a.finished)));
  const where=await pos(money(1));assert(!await p.isVisible('#countOn'));
  await tap('#countWith');assert(await p.isVisible('#countOn'));assert.deepEqual(await pos(money(1)),where);
  o=await q();
  await drag(money(2),'#moneyTray');assert.equal(await p.locator('#countOn .returned').last().innerText(),String(o.total+2));
  await tap('#countWith');await tap('#payOut');await main('cash');assert(await p.isVisible('#countOn'));
  assert.deepEqual(await coins(),[2]);await resume();
  console.log('通过 拖钱、拖出、撤销、错误落点不增减、收银凑整、开合十格不移动钱盒、刷新');
  await visit(7,1,'calc');await p.evaluate(act);o=await q();assert(o.confirmed);
  await tap('#useHands');await main('model');
  const next=o.stock[o.index]+o.delta;
  await tap(slot(next));await resume();await tap('#useRow');await tap('#useHands');
  assert.equal(await row(),next);await tap('#toNumbers');await put(o.total);
  await main('cash');await resume();assert.equal((await data()).desks.shop.counts[o.index],next);
  await visit(7,4,'cash');await resume();await p.evaluate(act);await main('sold');
  assert.equal((await data()).shop.visits,28);
  console.log('通过 第八天改口，原单接到动手改，确认新单后直接收银，最后一单回店');
  if(fs.existsSync(oldFile)){
    const old=await browser.newPage(options);await old.goto(url(oldFile));
    await goto(old,'shop.day===3&&shop.slot===1&&phase==="pack"&&shop.stage==="active"');
    await old.locator('[data-remove]').first().tap();
    const older=await old.evaluate(()=>JSON.parse(JSON.stringify(progressData())));
    await goto(old,'shop.day===4&&shop.slot===0&&done&&shop.stage==="active"');
    const stored=await old.evaluate(()=>JSON.parse(JSON.stringify(progressData())));
    await old.close();
    for(const item of [older,stored]){
      await p.evaluate(data=>{restore(data);markMode();remember()},item);await resume();
      assert.deepEqual((await data()).desks.shop,item.desks.shop);
      if(item===older){await main('pack');await p.evaluate(act);await main('sold')}
      else{
        await visit(4,2,'calc');assert.deepEqual(await q(),stored.desks.shop.pending.ticket);
        assert.equal(await p.locator('#req .claimBadge').count(),0);await p.evaluate(act);await main('sold')
      }
      await resume()
    }
    console.log('通过 local.3 已经拿出一只的旧改单和没有贴纸的旧留货接续')
  }
  await p.goto(url(file)+'#change');await p.waitForSelector('#useHands');
  await tap('#useHands');o=await q();await main('model');
  await tap(slot(o.stock[o.index]+o.delta));await resume();await tap('#useRow');await put(o.total);await main('sold');
  await p.goto(url(file)+'#compare');await p.waitForSelector('#useHands');await tap('#useHands');
  o=await q();await tap(slot(o.given[0]+o.delta));await tap('#useRow');await main('wrap');
  await tap('#byHand');await p.evaluate(act);await main('wrap');await tap('[data-seal]');await main('sold');await resume();
  console.log('通过 单练改单和比较，自选两排、自己装盒、贴纸与接续');
  await p.evaluate(()=>{
    mode='shop';saving=false;begin({kind:'missing',given:[6,4,null],flavors:[0,1,2],total:16})
  });
  await put(99);assert.equal(await p.locator('#pairs .pairTip').getAttribute('data-pair'),'12');
  await put(10);assert.deepEqual(await p.evaluate(()=>[pair,middle]),['12',10]);
  assert.match(await p.innerText('#working'),/6 ＋ 4 ＝ 10/);
  assert.match(await p.innerText('.stepLine b'),/16 − 10/);await put(6);await main('wrap');
  console.log('通过 16−6−4 的两个小计同为十，按刚提示的 6＋4 接着算');
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
