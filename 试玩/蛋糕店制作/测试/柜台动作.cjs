'use strict';
// 触屏划选、放回、贴纸、凑十和找零。按下和取消时都检查实物数量。
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const file=process.argv[2]||path.resolve(__dirname,'../../猫咪蛋糕店/index.html');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const errors=[];
 try{
  const p=await browser.newPage({viewport:{width:390,height:730},hasTouch:true,isMobile:true,offline:true});
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(2500);
  await p.goto(pathToFileURL(file).href+'#mix');
  const touch=await p.context().newCDPSession(p);
  const loc=s=>p.locator(s).first(),tap=s=>loc(s).tap();
  const count=s=>p.locator(s).count();
  const send=async(type,sel)=>{
    const r=sel?await loc(sel).boundingBox():null;
    if(sel)assert(r,'不可见 '+sel);
    await touch.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:r?[{x:r.x+r.width/2,y:r.y+r.height/2}]:[]})
    if(type==='Move')await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  };
  async function drag(a,b,cancel=false){
    await send('Start',a);await send('Move',b);await send(cancel?'Cancel':'End')
  }
  const cell=(i,n)=>'[data-pos="'+i+'"]:nth-child('+n+')',pos=(i,n)=>'#workMat [data-row="'+i+'"] .slot:nth-child('+n+')';
  const total=()=>p.evaluate(()=>counts.slice()),rows=()=>p.evaluate(()=>matCells().map(r=>r.length));
  const put=async n=>{for(const v of String(n))await tap('[data-k="'+v+'"]');await tap('#checkAnswer')};
  const trace=()=>p.evaluate(()=>[document.querySelectorAll('.onTheWay').length,document.querySelectorAll('.awaitingItem').length]);
  await p.evaluate(()=>{
    saving=false;state.music=false;
    const obs=new MutationObserver(entries=>{
      for(const {addedNodes} of entries)for(const el of addedNodes){
        if(el.classList?.contains('onTheWay'))window.moves.push(el.classList.contains('littleBill')?'coin':el.querySelector('svg')?'seal':'cake')
      }
    });
    obs.observe(document.body,{childList:true})
  });
  for(const [width,height,quiet] of [[390,730,false],[1080,810,false],[768,1024,true],[320,568,true]]){
    await p.setViewportSize({width,height});await p.emulateMedia({reducedMotion:quiet?'reduce':'no-preference'});
    await p.evaluate(()=>{window.moves=[];mode='mix';begin({kind:'pickup',flavors:[0,1],stock:[8,6],given:[null,null],take:8,total:14,tagged:true})});
    await put(6);await p.waitForTimeout(280);
    assert.equal(await count('#basket .needed'),8);
    await send('Start',cell(0,1));await send('Move',cell(0,5));
    assert.equal(await count('.picking'),5);assert.equal(await count('#basket .toBasket'),5);assert.deepEqual(await total(),[8,6]);
    await send('Move',cell(0,3));assert.equal(await count('.picking'),3);
    await send('Cancel');assert.deepEqual(await total(),[8,6]);assert.equal(await count('.picking,.toBasket'),0);
    await drag(cell(0,5),cell(0,1));assert.deepEqual(await total(),[3,6]);
    await tap('#undo');assert.deepEqual(await total(),[8,6]);
    await drag(cell(1,1),cell(1,3));await drag(cell(0,1),cell(0,5));
    assert.deepEqual(await p.evaluate(()=>all('[data-return]').map(el=>Number(el.dataset.return))),[1,1,1,0,0,0,0,0]);
    await tap('#undo');await tap('#undo');
    await drag(cell(0,1),cell(0,5));await drag(cell(0,1),cell(0,3));
    assert.deepEqual(await total(),[0,6]);
    await drag(cell(1,1),cell(1,4));assert.deepEqual(await total(),[0,6]);
    assert.match(await p.innerText('#say'),/最多/);
    await drag('[data-tag]','#pickup');assert.match(await p.innerText('#say'),/留下/);
    await drag('[data-tag]','[data-index="0"]');assert.match(await p.innerText('#say'),/空了/);
    await drag('[data-tag]','[data-index="1"]',true);assert.deepEqual(await total(),[0,6]);
    assert.equal(await count('.peeling,.canLabel'),0);
    const tag=await loc('[data-tag]').getAttribute('data-tag');
    await drag('[data-tag]','[data-index="1"]');
    assert.deepEqual(await p.evaluate(()=>[done,pending?.ticket.tag,pending?.ticket.stock]),[true,tag,[0,6]]);
    await p.evaluate(()=>{mode='shop';shop.day=1;shop.slot=0;begin({kind:'add',flavors:[2,3],given:[8,5],total:13})});
    await tap('#cat');await p.waitForTimeout(240);await drag(pos(1,3),pos(0,10),true);
    assert.deepEqual(await rows(),[8,5]);
    await send('Start',pos(1,3));await send('Move',pos(0,10));
    assert.equal(await count('.toFill'),2);assert.equal(await count('.toMove'),2);
    assert.deepEqual(await rows(),[8,5]);await send('End');assert.deepEqual(await rows(),[10,3]);
    await tap('[data-row="0"]');assert.deepEqual(await rows(),[9,4]);
    await drag(pos(0,4),pos(1,10));assert.deepEqual(await rows(),[3,10]);
    await tap('#demo');assert.deepEqual(await rows(),[8,5]);
    await tap('#try');assert.equal(await count('#matCopy .pic'),13);await put(13);
    const sticker=await loc('[data-seal]').getAttribute('data-seal');
    await drag('[data-seal]','#prepared',true);assert(await p.isVisible('#seals'));
    await drag('[data-seal]','#prepared');assert.deepEqual(await p.evaluate(()=>[done,seal]),[true,sticker]);
    assert.equal(await count('#gifts .sealArt'),2);
    await p.evaluate(()=>{begin({kind:'add',flavors:[3,5],given:[8,5],pay:20,total:13})});
    await put(13);await tap('#countWith');await tap('[data-money="5"]');await tap('[data-money="2"]');
    assert.match(await p.innerText('#moneyHead'),/5 ＋ 2 ＝ 7 元/);
    assert.equal(await count('#countOn .returned'),7);
    await tap('#undoMoney');assert.equal(await count('#countOn .returned'),5);
    await tap('[data-money="5"]');assert.match(await p.innerText('#say'),/超过/);
    await tap('#payOut');assert(await p.isVisible('#cashier'));await tap('[data-at="0"]');await tap('[data-money="2"]');
    await tap('#payOut');assert(await p.isVisible('#sold'));assert.deepEqual(await trace(),[0,0]);
    const moves=await p.evaluate(()=>[...new Set(window.moves)].sort());
    assert.deepEqual(moves,quiet?[]:['cake','coin','seal']);
    assert.equal(await count('.picking,.toMove,.toFill,.peeling,.canLabel,.flying'),0);
    console.log(width,height,quiet?'减少动态效果':'开启动效','划选、反划、取消、撤销、留货贴纸、凑十、封盒、找零通过')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
