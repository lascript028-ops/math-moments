'use strict';
// 经过庆典的可见入口，分别走自由接单、单练和回店。使用独立的浏览器存档。
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const source=process.argv[2]||path.resolve(__dirname,'../../../猫咪蛋糕店/index.html');
const online=source.startsWith('https://');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const step=read('营业操作.js')+'\nplayStep11();',mixed=read('../连续接单.js');
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 try{
  const ctx=await b.newContext({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(5500);
  const tap=s=>p.locator(s).first().tap();
  const reach=goal=>p.evaluate('(()=>{let n=0;while(!('+goal+')&&n++<275){'+step+'}if(!('+goal+'))throw Error("未到目标 "+shop.day+"/"+shop.slot+"/"+phase)})()');
  const data=()=>p.evaluate(()=>JSON.parse(JSON.stringify(progressData())));
  const reload=async()=>{
    const before=await data();
    await p.reload();
    assert.deepEqual(await data(),before);
    assert(await p.evaluate(()=>storageOK));
  };
  await p.goto(online?source:pathToFileURL(source).href,{timeout:65000});
  if(online){
    await p.waitForFunction(()=>offlineLabel==='可离线',null,{timeout:75000});
    await ctx.setOffline(true);
    await reload()
  }
  console.log('版本',await p.evaluate(()=>gameVersion));
  await reach('directFinish()');
  const first=await data();
  assert.equal(first.shop.visits,28);assert(!first.shop.exam);
  await tap('#freeButton');await tap('#back');
  await p.locator('#ceremony').waitFor({state:'visible'});
  await tap('#freeButton');
  assert.equal(await p.locator('[data-mode]').count(),7);
  if(process.argv[3])await p.screenshot({path:path.join(process.argv[3],'free-menu.png')});
  await tap('[data-mode="mix"]');
  const report=JSON.parse(await p.evaluate(mixed));
  assert.equal(Object.values(report.summary).reduce((a,b)=>a+b),36);
  assert.deepEqual((await data()).shop,first.shop);
  await tap('#choose');await tap('#returnShop');
  assert.equal(await p.innerText('#awardName'),'金爪小店长');
  await tap('#enterScore');await p.fill('#testScore','100');
  await tap('#submitScore');await tap('#acceptScore');
  const won=await data();
  assert.deepEqual(won.shop.exam,{last:100,best:100});
  await p.setViewportSize({width:768,height:1024});
  await tap('#freeButton');
  for(const key of ['add','missing','compare','open','change','pickup']){
    await tap('[data-mode="'+key+'"]');
    assert.equal(await p.evaluate(()=>mode),key);
    await reach('done');
    if(key==='change'){
      for(const delta of [5,-5]){
        await p.evaluate(d=>{
          const stock=d>0?[3,4]:[8,4];
          begin({kind:'change',flavors:[3,5],given:[null,null],stock,delta:d,index:0,total:stock[0]+stock[1]+d})
        },delta);
        await reach('done');
        assert.deepEqual(await p.evaluate(()=>counts),delta>0?[8,4]:[3,4])
      }
    }
    if(key==='pickup'){
      const pending=(await data()).desks.pickup.pending;
      assert(pending);
      await reload();await tap('#next');
      assert.deepEqual(await p.evaluate(()=>counts),pending.ticket.stock);
      assert.equal(await p.evaluate(()=>guest),pending.guest);
      await reach('done')
    }
    assert.deepEqual((await data()).shop,won.shop);
    await tap('#choose')
  }
  await tap('#returnShop');
  assert.equal(await p.innerText('#awardName'),'完美通关');
  assert.deepEqual((await data()).desks.shop,first.desks.shop);
  console.log('未交卷自由接单 36 次，满分后六种单练、两次取货和返回庆典通过');
  await tap('.letter11');await tap('[data-go=front]');await tap('[data-star]');await tap('[data-go=resume]');
  await reach('shop.day===9&&shop.slot===1&&shop.log[0].tag&&!done');
  const midway=await data();
  assert(midway.shop.log[0].tag);
  await tap('#name');await tap('#freeButton');await tap('[data-mode="add"]');
  await tap('[data-k="1"]');await reload();
  assert.equal((await data()).desks.add.answer,'1');
  await tap('#choose');await tap('#returnShop');await tap('[data-go=resume]');
  assert.deepEqual((await data()).desks.shop,midway.desks.shop);
  await reach('shop.day===20&&shop.stage==="active"');
  await reload();
  const final=await data();
  assert.equal(final.shop.visits,76);
  assert.deepEqual(final.shop.history.slice(0,8),first.shop.history);
  assert.deepEqual(final.shop.exam,won.shop.exam);
  assert.equal(final.desks.add.answer,'1');
  await tap('#name');await tap('#diaryButton');
  assert.match(await p.innerText('#marketBook'),/12 \/ 16/);
  await tap('#diaryBack');await tap('[data-go=prize]');
  assert.equal(await p.innerText('#awardName'),'完美通关');
  assert.deepEqual(errors,[]);
  console.log('主线留货与单练半单隔离，三轮市集后重开、第四轮集章及满分称号通过')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
