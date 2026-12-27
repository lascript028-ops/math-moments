'use strict';
// 正式开店到庆典。文件、进度和下载均在单独的离线上下文中检查。
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const file=process.argv[2]||path.resolve(__dirname,'../../猫咪蛋糕店/index.html');
const story=fs.readFileSync(path.join(__dirname,'营业操作.js'),'utf8');
const paper=fs.readFileSync(path.join(__dirname,'../../../output/pdf/猫咪蛋糕店-通关试卷.pdf'));
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const errors=[];
 try{
  const ctx=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:730},offline:true});
  const p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.stack));p.setDefaultTimeout(2600);
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const goto=goal=>p.evaluate('(()=>{let t=0;while(!('+goal+')&&t++<230){'+story+'}if(t>=230)throw Error("未到目标进度")})()');
  const tap=s=>p.locator(s).first().tap();
  const see=s=>p.isVisible(s);
  const read=s=>p.innerText(s);
  const score=()=>p.evaluate(()=>shop.exam||null);
  const digit=n=>tap('[data-score="'+n+'"]');
  const backup=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(STORE)));
  const trial=async value=>{await p.fill('#testScore',value);await tap('#submitScore')};
  const download=async s=>{
    const [d]=await Promise.all([p.waitForEvent('download'),tap(s)]);
    assert(!(await d.failure()));return [d.suggestedFilename(),fs.readFileSync(await d.path())]
  };
  await p.goto(pathToFileURL(file).href);
  assert(!await see('#enterScore'));assert(!await see('#seePrize'));
  assert(!await p.evaluate(()=>validSave({...progressData(),shop:{...shop,exam:{last:100,best:100}}},Bakery,ShopPlan)));
  await goto('shop.day===7&&shop.slot===4&&done');
  assert(!await p.evaluate(()=>canEnter()));
  await tap('#next');assert(await see('#ceremony'));
  const original=await backup();assert.equal(original.shop.visits,28);
  assert.match(await read('#brief'),new RegExp('28.*'+original.shop.delivered));
  assert.equal(await read('#awardName'),'金爪小店长');
  assert.equal(await score(),null);
  await tap('#honor');assert(await p.locator('#burst i').count()>0);
  const [name,bytes]=await download('#getPaper');
  assert.equal(name,'猫咪蛋糕店-通关试卷.pdf');assert(bytes.equals(paper));
  assert.equal(ctx.pages().length,1);
  await tap('#enterScore');
  for(const bad of ['', '   ', '0.5','99.0','100.1','101','1000','-1','-0','010','1e2','一百','100分']){
    await trial(bad);
    assert(await see('#writeScore'),bad);assert.equal(await score(),null);
    assert.equal(await p.getAttribute('#testScore','aria-invalid'),'true')
  }
  await tap('#cancelScore');assert.deepEqual(await backup(),original);
  await tap('#enterScore');await digit(1);await digit(0);await digit(0);
  await tap('#submitScore');assert(await see('#checkScore'));assert.equal(await score(),null);
  await tap('#editScore');await digit(9);await digit(8);await digit('退格');await digit(9);
  await tap('#submitScore');assert.deepEqual(await score(),{last:99,best:99});
  assert.equal(await read('#awardName'),'金爪小店长');assert(!await see('#goldScore'));
  await p.reload();assert.deepEqual(await score(),{last:99,best:99});assert.match(await read('#examTitle'),/99/);
  await tap('#enterScore');await digit(0);await tap('#submitScore');assert.deepEqual(await score(),{last:0,best:99});
  assert.equal(await read('#awardName'),'金爪小店长');
  await tap('#enterScore');await trial('１００');assert(await see('#checkScore'));
  await p.reload();assert.deepEqual(await score(),{last:0,best:99});
  await tap('#enterScore');await trial('100');await tap('#acceptScore');
  assert.equal(await read('#awardName'),'完美通关');assert(await see('#goldScore'));assert.deepEqual(await score(),{last:100,best:100});
  const won=await backup();
  assert.deepEqual(won.shop.exam,{last:100,best:100});
  delete won.shop.exam;assert.deepEqual(won,original);
  console.log('通过 八天实玩、断网下载同一份试卷、非法分数、满分取消、0 和 99 分、100 分解锁、结算未重记');
  await p.reload();assert.equal(await read('#awardName'),'完美通关');
  await p.emulateMedia({reducedMotion:'reduce'});await tap('#honor');assert.equal(await p.locator('#burst i').count(),0);
  await tap('#enterScore');await trial('80');
  assert.deepEqual(await score(),{last:80,best:100});assert.equal(await read('#awardName'),'完美通关');
  await tap('#replayDay');await tap('#startDay');await goto('shop.stage==="closing"');
  assert(!await see('#ceremony'));assert(!await see('#seePrize'));assert(!await see('#enterScore'));
  await p.reload();await tap('#leaveDay');
  assert.deepEqual(await score(),{last:80,best:100});assert.equal(await read('#awardName'),'完美通关');
  await tap('[data-star]');await tap('#startDay');await p.reload();
  await tap('#name');await tap('#seePrize');await tap('#enterScore');
  await p.keyboard.press('Escape');assert(await see('#ceremony'));await p.keyboard.press('Escape');assert(await see('#seePrize'));
  await tap('#startDay');await goto('shop.day===9&&shop.stage==="opening"');await tap('#seePrize');
  assert.equal(await read('#awardName'),'完美通关');assert.match(await read('#brief'),new RegExp('28.*'+original.shop.delivered));
  await tap('#prizeBack');await tap('#familyButton');
  const exportFile=(await download('#exportSave'))[1];
  assert.deepEqual(JSON.parse(exportFile).shop.exam,{last:80,best:100});
  await tap('#restartShop');await tap('#confirmShop');
  assert.equal(await score(),null);assert(!await see('#seePrize'));
  await tap('#familyButton');await tap('#swapShop');await tap('#confirmShop');
  assert.deepEqual(await score(),{last:80,best:100});assert.match(await read('#seePrize'),/完美通关/);
  await tap('#familyButton');await tap('#swapShop');await tap('#confirmShop');
  assert.equal(await score(),null);await tap('#familyButton');
  const load=async buffer=>p.setInputFiles('#restoreFile',{name:'本地进度.json',mimeType:'application/json',buffer});
  const corrupt=JSON.parse(exportFile);
  for(const exam of [null,[],{best:99,last:100},{last:-1,best:100},{last:1.5,best:2},{last:'100',best:100},{last:100,best:101}]){
    corrupt.shop.exam=exam;
    assert(!await p.evaluate(s=>validSave(s,Bakery,ShopPlan),corrupt));
  }
  await load(Buffer.from(JSON.stringify(corrupt)));await p.waitForFunction(()=>$('#storageText').textContent.includes('无法识别'));
  assert(!await see('#acceptImport'));assert.equal(await score(),null);
  await load(exportFile);await tap('#acceptImport');await p.reload();
  assert.deepEqual(await score(),{last:80,best:100});await tap('#seePrize');assert.equal(await read('#awardName'),'完美通关');
  await tap('#prizeBack');await tap('#familyButton');await tap('#rollback');await tap('#acceptImport');
  assert.equal(await score(),null);assert(!await see('#seePrize'));
  console.log('通过 复练不降级、日历再玩、跨市集回看、切换两家店、异常导入拦截、恢复与撤回');
  const old=JSON.parse(exportFile);delete old.shop.exam;
  await tap('#familyButton');await load(Buffer.from(JSON.stringify(old)));await tap('#acceptImport');
  assert.match(await read('#seePrize'),/通关试卷/);await tap('#seePrize');assert(await see('#getPaper'));
  await tap('#enterScore');await trial('100');await tap('#acceptScore');await tap('#prizeBack');
  assert.match(await read('#seePrize'),/完美通关/);
  await p.reload();assert.deepEqual((await backup()).shop.exam,{last:100,best:100});
  assert.deepEqual(errors,[]);console.log('通过 已进入市集的无分数进度回店交卷，刷新保留，减少动态效果')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
