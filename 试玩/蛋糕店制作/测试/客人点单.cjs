'use strict';
// 用真实的点按、按键和刷新核对交接。在营业途中回看，柜台和账目应原封不动。
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const file=process.argv[2]||path.join(__dirname,'../../猫咪蛋糕店/index.html');
const solve=fs.readFileSync(path.join(__dirname,'营业操作.js'),'utf8');
const url=pathToFileURL(file).href;
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const errors=[];
 try{
  const p=await browser.newPage({viewport:{width:390,height:730},isMobile:true,hasTouch:true,offline:true,reducedMotion:'no-preference'});
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});p.setDefaultTimeout(4100);
  await p.addInitScript(()=>{localStorage.setItem('cake-song','off')});
  await p.goto(url);
  const hit=s=>p.locator(s).first().tap();
  const act=()=>p.evaluate(solve);
  const read=()=>p.evaluate(()=>JSON.parse(JSON.stringify(progressData())));
  const snapshot=async()=>{
    assert(await p.evaluate(()=>storageOK&&validSave(progressData(),Bakery,ShopPlan)));
    const before=await read();await p.reload();
    assert.deepEqual(await read(),before);assert(await p.evaluate(()=>storageOK))
  };
  const arrivals=async(dest)=>{
    const ok=await p.evaluate('(()=>{let n=0;while(!('+dest+')&&n++<230){'+solve+'}return n})()');
    assert(ok<230,dest)
  };
  async function talking(line){
    assert.deepEqual(await p.evaluate(()=>[talkIndex,$('#talkScene').hidden,$('#talkBack').hidden,!!$('#counter').offsetWidth,!!$('#docket').offsetWidth]),[line,false,!line,false,false]);
    assert(await p.isVisible('#talkGo'));assert(await p.innerText('#words'));
    await p.waitForFunction(()=>document.activeElement.id==='talkGo')
  }
  async function working(selector){
    assert.equal(await p.isVisible('#talkGo'),false);
    assert(await p.isVisible(selector),selector+' 应当突出显示');
    assert.equal(await p.locator('.turnLight:visible').count(),1)
  }
  const reread=async selector=>{
    const then=await read();await hit('#friend');
    await talking(Number(!!(then.desks[then.mode].order.confirmed||then.desks[then.mode].order.moreBy)));
    const two=await p.innerText('#talkGo')==='接着听';
    if(two){await p.keyboard.press('ArrowRight');await talking(1)}
    await p.keyboard.press('Enter');await working(selector);assert.deepEqual(await read(),then)
  };
  const enter=async n=>{
    for(const k of String(n))await hit('[data-k="'+k+'"]');
    await hit('#checkAnswer')
  };
  const playing=async s=>p.locator(s).first().evaluate(el=>el.getAnimations().some(a=>a.id==='bakeryCue'||a.animationName==='comeIn'));
  await hit('#startDay');await talking(0);
  assert(await playing('#guestClose .pic'));
  await p.keyboard.press('8');await hit('#props .orderCake');await talking(0);
  assert.equal(await p.evaluate(()=>answer),'');
  await p.waitForTimeout(560);
  const go=await p.locator('#talkGo').boundingBox();
  const tapHere=()=>p.touchscreen.tap(go.x+go.width/2,go.y+go.height/2);
  await tapHere();await tapHere();
  assert(await playing('#friend .pic'));await working('#value.turnLight');
  assert.equal(await p.evaluate(()=>answer),'');
  await p.waitForTimeout(260);await tapHere();
  assert.equal(await p.evaluate(()=>answer),'0','同处稍后仍能正常输入');
  await hit('[data-k="1"]');await hit('[data-k="1"]');assert.equal(await p.evaluate(()=>answer),'11');
  await reread('#value.turnLight');await hit('[data-k="清空"]');
  await enter(await p.evaluate(()=>order.total));await working('#packGoal.turnLight');
  await hit('[data-five="0"]');await reread('#packGoal.turnLight');await snapshot();
  await act();await working('#stamp.turnLight');
  await hit('#next');await talking(0);await p.keyboard.press('Enter');await working('#value.turnLight');
  await hit('[data-pair="01"]');await enter(10);assert(await playing('.carried'));
  assert.equal(await p.innerText('.carried'),'10');await reread('#value.turnLight');
  await act();await working('#seals.turnLight');await reread('#seals.turnLight');
  console.log('通过 客人进店、原地连点保护、主动回看、原来的数字和蛋糕、三盒小计移动与封盒');
  await arrivals("shop.day===7&&shop.stage==='opening'");
  await hit('#startDay');await talking(0);
  assert.equal(await p.innerText('#talkGo'),'接着听');
  await p.waitForTimeout(550);await tapHere();await tapHere();await talking(1);
  const sentence=await p.innerText('#words');
  await hit('#talkBack');await talking(0);await p.keyboard.press('ArrowRight');
  assert.equal(await p.innerText('#words'),sentence);
  await hit('#choose');await hit('#back');await talking(1);
  await hit('#name');await hit('#startDay');await talking(1);
  await snapshot();await talking(1);assert.equal(await p.innerText('#words'),sentence);
  await p.keyboard.press('ArrowLeft');await talking(0);
  await p.keyboard.press('Space');await talking(1);
  await p.keyboard.press('Enter');await working('#value.turnLight');
  await act();await hit('[data-pos="0"]');await reread('#packGoal.turnLight');
  while(await p.evaluate(()=>inBag()<order.take)){
    const i=await p.evaluate(()=>Number(counts[1]>counts[0]));
    await hit('[data-pos="'+i+'"]')
  }
  await working('#labels.turnLight');await act();
  const ticket=await p.evaluate(()=>pending.ticket);
  await hit('#next');await talking(0);await p.keyboard.press('Enter');
  const sum=await p.evaluate(()=>order.total);
  await enter(sum);await talking(1);assert.match(await p.innerText('#words'),/^等等/);
  assert.equal(await p.innerText('#talkGo'),'我来改');
  assert.equal(await p.evaluate(()=>middle),sum);await snapshot();await talking(1);
  assert.equal(await p.innerText('#talkBack'),'看原单');
  const changed=await read();await hit('#talkBack');await talking(0);
  assert((await p.innerText('#words')).includes(sum+' 个'));
  assert.equal(await p.locator('.orderCake').count(),2);
  await snapshot();await talking(0);await p.keyboard.press('Enter');await talking(1);
  assert.deepEqual(await read(),changed);
  assert.equal(await p.evaluate(()=>validSave({...progressData(),desks:{...progressData().desks,shop:{...currentDesk(),talkIndex:2}}},Bakery,ShopPlan)),false);
  await p.keyboard.press('Enter');await working('#value.turnLight');
  assert.equal(await p.innerText('.carried'),String(sum));
  await hit('#useHands');await working('.play.turnLight');
  await hit('[data-slot="4"]');await reread('.play.turnLight');
  await act();await working('#value.turnLight');await act();await working('#bank.turnLight');
  await hit('[data-money="1"]');await reread('#bank.turnLight');await snapshot();await act();
  await arrivals("shop.day===7&&shop.slot===3&&done");await hit('#next');await talking(0);
  assert.deepEqual(await p.evaluate(()=>[order.stock,order.flavors,order.tag]),[ticket.stock,ticket.flavors,ticket.tag]);
  assert.equal(await p.innerText('.guestTicket'),await p.evaluate(()=>stickers[order.tag].name+'取货单'));
  await p.keyboard.press('Enter');await talking(1);await snapshot();await talking(1);
  await p.keyboard.press('Enter');await working('#value.turnLight');
  await hit('#readTag');await reread('#value.turnLight');await act();await act();
  assert.deepEqual(await p.evaluate(()=>[shop.visits,shop.log.length,shop.stage,done]),[28,5,'active',true]);
  console.log('通过 对话回退、换页、刷新、改口、动手改、半盘零钱、原取货单回店、保留两次取货的账目');
  await p.emulateMedia({reducedMotion:'reduce'});
  await hit('#next');await hit('[data-star]');await hit('#startDay');await talking(0);
  const motion=()=>p.evaluate(()=>document.getAnimations().map(a=>[a.id,a.animationName,a.effect.target.id]));
  assert.deepEqual(await motion(),[]);
  await p.keyboard.press('Enter');if(await p.isVisible('#talkGo'))await p.keyboard.press('Enter');
  assert.deepEqual(await motion(),[]);
  assert.equal(await p.locator('.turnLight:visible').count(),1);
  await hit('#choose');await hit('[data-mode="add"]');await working('#value.turnLight');
  await reread('#value.turnLight');await snapshot();
  assert.deepEqual(errors,[]);
  console.log('通过 减少动态效果与单练直接开始，仍可点客人重看')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
