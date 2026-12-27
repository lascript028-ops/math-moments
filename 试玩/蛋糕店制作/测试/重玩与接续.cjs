'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const file=process.argv[2]||path.join(__dirname,'../../猫咪蛋糕店/index.html');
const shots=process.argv[3];
const action=fs.readFileSync(path.join(__dirname,'营业操作.js'),'utf8');
const oldRoot=path.resolve(__dirname,'../../保留版');
const previous=['07-v1.0.2-金爪店与双存档','08-v1.0.2-local.1-分步计算'].map(f=>path.join(oldRoot,f,'index.html'));
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const errors=[];
 try{
  const ctx=await browser.newContext({viewport:{width:1080,height:810},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const p=await ctx.newPage();
  p.setDefaultTimeout(4200);
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await p.goto(pathToFileURL(file).href);
  const tap=require('./看完要求.cjs')(p);
  const state=()=>p.evaluate(()=>JSON.parse(JSON.stringify(progressData())));
  const hit=async()=>p.evaluate(action);
  const shot=async n=>{if(shots){await p.waitForTimeout(210);await p.screenshot({path:path.join(shots,n+'.jpg'),quality:93})}};
  const reload=async()=>{const before=await state();await p.reload();assert.deepEqual(await state(),before);assert(await p.evaluate(()=>storageOK))};
  // 从第一天正常营业到第八天。客人分两趟取货后，先做一半的改单，再进日历。
  const a=await p.evaluate('(()=>{let k=0;while((shop.day!==7||shop.slot!==1||phase!=="calc"||!order.confirmed)&&k++<180){'+action+'}return k})()');
  assert(a<180);await tap('[data-k="1"]');await reload();
  const home=await state();
  assert(home.desks.shop.pending);assert(home.desks.shop.middle>=10);assert.equal(home.desks.shop.answer,'1');
  const stripped=d=>{const copy=structuredClone(d);delete copy.shop.rounds;return copy};
  const repeat=async day=>{await tap('#diaryButton');await shot('日历重玩');await tap('[data-replay="'+day+'"]')};
  await tap('#name');await repeat(5);
  await reload();await tap('#startDay');
  let first=await p.evaluate(()=>ShopPlan.today(shop).list);
  await tap('[data-pair="12"]');await hit();await reload();
  assert.equal((await state()).replay.desks.shop.middle,10);
  await tap('#choose');await tap('#startDay');
  const clear=async()=>{
    let steps=0;while(!await p.evaluate(()=>shop.stage==='closing')&&steps++<26)await hit();
    assert(steps<26);assert(await p.evaluate(()=>shop.log.length===4&&!!replayHome&&storageOK));
    await reload()
  };
  await clear();await shot('再来一组');
  await tap('#againDay');await tap('#startDay');
  const second=await p.evaluate(()=>ShopPlan.today(shop).list);
  for(let i=0;i<first.length;i++)assert.notDeepEqual(first[i].slice(2),second[i].slice(2));
  await hit();assert(await p.isVisible('#wrapPanel'));await reload();
  await tap('#byHand');await tap('[data-five="0"]');await reload();
  await tap('#name');await tap('#leaveDay');
  assert.deepEqual(stripped(await state()),home);await reload();
  await tap('#name');await repeat(4);await tap('#startDay');
  await hit();await hit();await reload();assert((await state()).replay.desks.shop.pending);
  await clear();await tap('#leaveDay');assert.deepEqual(stripped(await state()),home);
  await tap('#startDay');
  await p.evaluate('(()=>{let k=0;while(shop.day<8&&k++<35){'+action+'}if(shop.visits!==28||shop.day!==8||pending)throw Error("回原店未接上");})()');
  console.log('通过 真实营业中保留半单和待取货，重玩第六天、更换题组、第五天存取留货、刷新、提前退出和返回庆典');
  // 使用独立浏览器实例从保留版实时生成旧进度，不读取真实用户文件。
  for(const [index,v] of previous.entries()){
    if(!fs.existsSync(v)){console.log('未提供保留版，跳过本地旧版实测',index);continue}
    const old=await browser.newPage({viewport:{width:1080,height:810},reducedMotion:'reduce'});
    await old.goto(pathToFileURL(v).href);
    const samples=await old.evaluate(i=>{
      const samples=[];
      const keep=()=>samples.push(JSON.parse(JSON.stringify(progressData())));
      $('#startDay').click();
      edit(order.flavors[0],undefined,null,5);keep();
      edit(order.flavors[0]);edit(order.flavors[0]);edit(order.flavors[0]);edit(order.flavors[1],undefined,null,5);
      key('1');key('3');send();keep();advance();
      order.given.forEach((n,j)=>{while(n-->0)edit(order.flavors[j])});
      if(i){key('1');key('0');send();key('1')}else{key('1');key('6')}
      keep();
      switchMode('mix');begin({kind:'change',given:[null,null],stock:[8,5],total:10,flavors:[0,1],index:0,delta:-3});
      edit(null,1);edit(null,0);keep();
      begin({kind:'compare',given:[6,null],delta:3,total:15,flavors:[0,1]});chooseSign('-');keep();
      return samples
    },index);
    await old.close();
    for(const [number,saved] of samples.entries()){
      assert(await p.evaluate(data=>validSave(data,Bakery,ShopPlan),saved));
      await p.evaluate(data=>{restore(data);markMode();shopPanel.close();remember()},saved);
      await reload();assert.deepEqual(await p.evaluate(()=>order),saved.desks[saved.mode].order);
      if(number===0)assert.deepEqual(await p.evaluate(()=>counts),[5,0]);
      if(number===1)assert.deepEqual(await p.evaluate(()=>[done,shop.visits,slips.length]),[true,1,1]);
      if(number===2)assert.deepEqual(await p.evaluate(()=>[phase,answer,middle]),index?['calc','1',10]:['pack','16',null]);
      if(number===3)assert.deepEqual(await p.evaluate(()=>counts),[7,5]);
      if(number===4)assert(await p.evaluate(()=>choosing));
      let turns=0;
      while(!await p.evaluate(()=>done)&&turns++<5)await hit();
      assert(await p.evaluate(()=>done&&storageOK));
      if(number===2){
        await hit();await hit();await reload();
        assert(await p.evaluate(()=>shop.day===1&&shop.edition===2))
      }
    }
    console.log('通过 旧版五份进度迁移和续玩',index)
  }
  // 手机收店页可直接重玩。练习中刷新，退出后还可以选招牌开第二天。
  await p.setViewportSize({width:375,height:610});
  await p.evaluate(()=>{restore(firstDay());markMode();openShop();remember()});
  await p.evaluate('(()=>{let k=0;while(shop.stage!=="closing"&&k++<16){'+action+'}return k})()');
  const original=await state();
  assert.equal(original.shop.visits,2);
  const initial=await p.evaluate(()=>ShopPlan.today(shop).list);
  await shot('收店重玩');
  await tap('#replayDay');await reload();await tap('#startDay');
  const changed=await p.evaluate(()=>ShopPlan.today(shop).list);
  initial.forEach((row,i)=>assert.notDeepEqual(changed[i].slice(2),row.slice(2)));
  await hit();await reload();await tap('#name');await tap('#leaveDay');
  assert.deepEqual(stripped(await state()),original);
  await tap('[data-star]');await tap('#startDay');await reload();
  assert(await p.evaluate(()=>!replayHome&&shop.day===1&&shop.visits===2&&storageOK));
  console.log('通过 手机收店后直接换题、退出、选招牌进入第二天');
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
