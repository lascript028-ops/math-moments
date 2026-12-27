'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const file=process.argv[2]||path.join(__dirname,'../../猫咪蛋糕店/index.html');
const shots=process.argv[3];
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
  const errors=[];
  try{
    const p=await browser.newPage({viewport:{width:1024,height:768},isMobile:true,hasTouch:true});
    p.setDefaultTimeout(3600);
    p.on('pageerror',e=>{errors.push(e);console.log(e.message)});
    await p.goto(pathToFileURL(file).href+'#pickup');
    const tap=sel=>p.locator(sel).first().tap();
    const press=k=>p.keyboard.press(k);
    const shot=async name=>{if(shots){await p.waitForTimeout(610);await p.screenshot({path:path.join(shots,'return-'+name+'.jpg'),quality:91})}};
    const mode=async m=>{await tap('#choose');await tap('[data-mode="'+m+'"]')};
    const take=async(i,n)=>{while(n-->0)await tap('[data-pos="'+i+'"]')};
    const submit=async n=>{await p.keyboard.type(String(n));await press('Enter')};
    const sample=()=>p.evaluate(()=>{guest=4;begin({kind:'pickup',stock:[7,6],take:8,total:13,flavors:[3,6],given:[null,null]})});
    const state=()=>p.evaluate(()=>[guest,order.kind,counts,order.flavors,answer]);
    await sample();await submit(5);await take(0,4);await take(1,4);
    await mode('open');await tap('[data-index="1"] [data-portion="5"]');await mode('pickup');
    assert.deepEqual(await state(),[4,'pickup',[3,2],[3,6],'5']);
    await tap('#send');await shot('first');
    assert.equal(await p.innerText('#next'),'再来取货');
    await tap('#next');await shot('second');
    assert.deepEqual(await state(),[4,'collect',[3,2],[3,6],'']);
    assert.equal(await p.isVisible('#value'),true);
    await tap('#cat');await tap('#demo');await shot('help');await tap('#try');
    await submit(5);assert.equal(await p.isVisible('#packing'),false);await submit(13);
    await take(0,3);await take(1,2);assert.equal(await p.isDisabled('#send'),false);
    await tap('[data-return="1"]');assert.equal(await p.isDisabled('#send'),true);
    await tap('#undo');await tap('#send');
    assert.equal(await p.innerText('#sum'),'8 ＋ 5 ＝ 13');await shot('done');
    await tap('#next');assert.equal((await state())[1],'pickup');
    await mode('open');assert.equal((await state())[2][1],5);
    await mode('mix');await sample();await p.evaluate(()=>deck=['add','add','missing']);
    await submit(5);await take(0,7);await take(1,1);await tap('#send');
    for(let i=0;i<2;i++){
      await tap('#next');assert.notEqual((await state())[0],4);
      await p.evaluate(()=>{
        String(order.total).split('').forEach(key);confirmMath();
        order.given.forEach((n,j)=>{for(let t=0;t<n;t++)packEdit(j,1)});
        send()
      });
      assert(await p.isVisible('#sold'))
    }
    await tap('#next');assert.deepEqual(await state(),[4,'collect',[0,5],[3,6],'']);
    await submit(13);await take(1,5);await tap('#send');assert(await p.isVisible('#sold'));
    assert.deepEqual(errors,[]);console.log('通过 专练与混合取货、寄存口味、反向放回、暂存、复算和撤销')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
