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
  p.setDefaultTimeout(2300);
  p.on('pageerror',e=>{errors.push(e);console.error(e.message)});
  await p.goto(pathToFileURL(file).href+'#mix');
  const shot=async(name,t=340)=>{if(shots){await p.waitForTimeout(t);await p.screenshot({path:path.join(shots,'hint-'+name+'.jpg'),quality:92})}};
  const tap=q=>p.locator(q).first().tap();
  const hints=[
    ['add',[8,5,3],16,[8,5,3]],
    ['pickup',[null,null],13,[3,2],{stock:[8,5],take:8}],
    ['missing',[8,null],13,[6,0]],
    ['compare',[6,null],15,[4,0],{delta:3}],
    ['open',[null,null],15,[7,4]],
    ['add',[2,1],3,[2,1]],
    ['add',[1,10,9],20,[1,10,9]],
    ['add',[10,10],20,[10,10]]
  ];
  for(const [i,[kind,given,total,ns,extra]] of hints.entries()){
    await p.evaluate(([kind,given,total,ns,extra])=>{
      begin({kind,given,total,flavors:[0,1,4].slice(0,ns.length),...extra});
      counts=ns.slice();draw()
    },[kind,given,total,ns,extra]);
    await tap('#cat');if(kind==='open'){assert(await p.isVisible('#packing'));continue}assert(await p.isVisible('#coach'));
    if(i<4)await shot(i+'a');
    await tap('#demo');
    if(i<5)await shot(i+'b',650);
    const state=await p.evaluate(()=>({
      counts,answer,sign,scroll:document.querySelector('#till').scrollHeight-document.querySelector('#till').clientHeight
    }));
    assert.deepEqual(state.counts,ns);assert.equal(state.answer,'');assert.equal(state.sign,'');
    assert(state.scroll<=1);
    await tap('#demo');await tap('#try');
    assert.equal(await p.isVisible('#coach'),false);
    assert(await p.isVisible(kind==='compare'?'#selectSign':kind==='open'?'#custom':'#keys'))
  }
  await p.evaluate(()=>{begin({kind:'add',given:[8,5],total:13,flavors:[0,1]});key('1');key('3');confirmMath();counts=[6,0];draw()});
  await tap('#cat');assert.equal(await p.locator('.guide').count(),2);
  assert.deepEqual(errors,[]);console.log('通过 五种提示、收起、还原和边界测试')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
