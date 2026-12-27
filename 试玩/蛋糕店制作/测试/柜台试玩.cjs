'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const file=process.argv[2]||path.join(__dirname,'../../猫咪蛋糕店/index.html');
const shots=process.argv[3];
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const errors=[];
 try{
  const p=await browser.newPage({viewport:{width:1080,height:810},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(3500);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(file).href+'#mix');
  const tap=s=>p.locator(s).first().tap();
  const shot=async name=>{if(shots){await p.waitForTimeout(180);await p.screenshot({path:path.join(shots,name+'.jpg'),quality:93})}};
  const enter=async n=>{for(const x of String(n))await tap('[data-k="'+x+'"]');await tap('#checkAnswer')};
  const test=async(kind,given,total,extra={})=>p.evaluate(({kind,given,total,extra})=>{
    guest=3;begin({kind,given,total,flavors:[0,1,2].slice(0,given.length),...extra})
  },{kind,given,total,extra});
  const triple=()=>test('add',[8,5,3],16);
  const state=()=>p.evaluate(()=>[phase,pair,middle,answer,...counts]);
  const refresh=async()=>{const data=await state();await p.reload();assert.deepEqual(await state(),data)};
  const put=async(i,n)=>{while(n>=5){await tap('[data-five="'+i+'"]');n-=5}while(n-->0)await tap('[data-add="'+i+'"]')};
  const remove=async(i,n)=>{while(n-->0)await tap('[data-pos="'+i+'"]')};
  await tap('#music');await tap('#choose');await shot('book');await tap('#back');
  await triple();assert(!await p.isVisible('#packing'));await shot('triple');
  assert.deepEqual(await p.locator('#amount strong').allTextContents(),['8','5','3']);
  await tap('[data-term="0"]');await tap('[data-k="1"]');
  assert.equal(await p.locator('#amount [aria-pressed=true],.partner,.possible').count(),0);
  assert(!(await p.innerText('#say')).includes('再点一个数'));
  await tap('[data-k="清空"]');
  await tap('[data-term="0"]');await tap('[data-term="2"]');await enter(16);
  assert.deepEqual(await state(),['calc','02',null,'',0,0,0]);await enter(11);await refresh();
  assert.deepEqual(await state(),['calc','02',11,'',0,0,0]);await enter(12);
  assert.deepEqual(await state(),['calc','02',11,'',0,0,0]);
  await tap('#cat');await tap('#demo');await tap('#try');await shot('partial');
  await tap('#changePair');await tap('[data-pair="12"]');await enter(8);
  assert.equal(await p.innerText('.stepLine b'),'8 ＋ 8 ＝');
  await p.keyboard.type('14');await p.keyboard.press('Backspace');await p.keyboard.press('6');await p.keyboard.press('Enter');
  assert.deepEqual(await state(),['pack','12',8,'16',0,0,0]);
  assert(!await p.isVisible('#keys'));await put(0,8);await put(1,5);await put(2,4);
  assert(await p.isDisabled('#send'));await remove(2,1);await tap('#reset');await tap('#undo');await refresh();
  assert.deepEqual(await state(),['pack','12',8,'16',8,5,3]);await shot('packed');await tap('#send');
  assert.equal(await p.innerText('#split'),'8 ＋ 8 ＝ 16');await refresh();
  assert.deepEqual(await p.evaluate(()=>[slips[0].first,slips[0].front,slips[0].back]),['5 ＋ 3 ＝ 8','8 ＋ 8 ＝ 16','8 ＋ 5 ＋ 3 ＝ 16']);
  await triple();await enter(16);assert.deepEqual(await state(),['pack','',null,'16',0,0,0]);
  await test('add',[7,7,4],18);
  await tap('[data-term="1"]');await tap('[data-pair="12"]');
  assert.equal((await state())[1],'12');
  await enter(11);await enter(18);assert.equal((await state())[0],'pack');
  console.log('通过 三数同屏、非相邻先算、换组、直接心算、第二步改错、键盘、撤销与中断恢复');
  for(const [id,n,formula] of [['01',9,'9 − 4 ＝'],['02',11,'11 − 6 ＝'],['12',10,'15 − 10 ＝']]){
    await test('missing',[6,4,null],15);await tap('[data-pair="'+id+'"]');
    if(id==='12')assert((await p.innerText('#say')).includes('加起来'));
    await enter(n);
    assert.equal(await p.innerText('.stepLine b'),formula);await refresh();
    if(id==='12')await shot('subtraction');
    await enter(5);await put(2,5);await put(0,6);await put(1,4);await tap('#send');
    assert.equal(await p.innerText('#split'),formula+' 5')
  }
  await test('missing',[8,null],13);await enter(4);assert.equal(await p.inputValue('#value'),'');
  await enter(5);await put(0,8);await put(1,5);await tap('#send');
  assert.equal(await p.innerText('#sum'),'8 ＋ 5 ＝ 13');
  const portion=(i,n)=>tap('[data-index="'+i+'"] [data-portion="'+n+'"]');
  await test('open',[null,null],15);await portion(0,7);await portion(1,7);
  assert(await p.isDisabled('#send'));await portion(1,8);await tap('#send');await tap('#another');
  assert(await p.isDisabled('#send'));await portion(1,9);await tap('#undo');await portion(1,9);
  await tap('#send');assert.equal(await p.innerText('#sum'),'6 ＋ 9 ＝ 15');
  for(const d of [3,-3]){
    await test('compare',[6,null],12+d,{delta:d});
    await tap('[data-op="'+(d>0?'-':'+')+'"]');assert(await p.isVisible('#selectSign'));
    await p.keyboard.press(d>0?'+':'-');await tap('#sign');
    await tap('[data-op="'+(d>0?'+':'-')+'"]');await enter(6+d);
    await put(0,6);await put(1,6+d);await tap('#send');assert(await p.isVisible('#sold'))
  }
  console.log('通过 连减的三种算法、补数、等量换搭配、加减号选错和重选');
  await test('change',[null,null],10,{stock:[8,5],index:0,delta:-3});
  await tap('[data-term="1"]');await tap('[data-term="2"]');assert.equal((await state())[1],'');
  assert.equal(await p.locator('.term.partner').getAttribute('data-term'),'0');
  await tap('[data-term="0"]');assert.equal((await state())[1],'02');await enter(5);await enter(10);
  assert.equal(await p.locator('.box').count(),1);
  assert.equal(await p.locator('[data-pos="1"]').count(),0);
  await tap('[data-remove="0"]');await shot('change');await tap('#reset');await remove(0,2);await refresh();
  assert.deepEqual(await state(),['pack','02',5,'10',6,5]);
  await remove(0,1);await tap('#send');assert.equal(await p.innerText('#split'),'5 ＋ 5 ＝ 10');
  await test('change',[null,null],17,{stock:[8,5],index:1,delta:4});
  await tap('[data-pair="01"]');await enter(13);await enter(17);await put(1,4);await tap('#send');
  assert.equal(await p.innerText('#split'),'13 ＋ 4 ＝ 17');
  assert.deepEqual(errors,[]);
  console.log('通过 改单加减、只开放目标盒、原单和改单两条路径、未变口味封盒')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
