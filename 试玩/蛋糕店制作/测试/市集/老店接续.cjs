'use strict';
// 两个浏览器环境都用空白临时资料。旧快照由原 v1.0.3 自动营业生成，不读取家庭浏览器。
const {chromium}=require('playwright');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const root=process.argv[2]||path.resolve(__dirname,'../../../猫咪蛋糕店');
const trial=pathToFileURL(path.join(root,'index.html')).href;
const stable=pathToFileURL(process.argv[3]||path.resolve(__dirname,'../../../保留版/15-v1.0.3-金爪小店长正式版/index.html')).href;
const next=fs.readFileSync(path.join(__dirname,'营业操作.js'),'utf8');
const old=fs.readFileSync(path.resolve(__dirname,'../营业操作.js'),'utf8');
const fail=[];
async function check(browser){
  const fresh=async url=>{
    const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,reducedMotion:'reduce'});
    p.on('pageerror',e=>{fail.push(e.message);console.log(e.message)});
    p.on('console',e=>{if(e.type()==='warning'||e.type()==='error')fail.push(e.text().slice(0,128))});
    p.setDefaultTimeout(5000);await p.goto(url);return p
  };
  const source=await fresh(stable);
  const cases=await source.evaluate(action=>{
    const list={},save=n=>{list[n]=JSON.parse(JSON.stringify(progressData()))};
    save('first');
    for(let i=0;i<360;i++){
      if(shop.day===2&&shop.stage==='opening')save('tomorrow');
      if(shop.day===4&&pending&&shop.slot===1&&!done&&!list.held)save('held');
      if(shop.day===6&&phase==='cash'&&!list.cash){$('[data-money="1"]').click();save('cash')}
      if(shop.day===7&&shop.stage==='closing'){
        save('award');shop.exam={best:100,last:90};save('crown')
      }
      if(shop.day===8&&shop.stage==='opening')save('booth');
      if(shop.day===9&&pending&&shop.slot===2&&!done&&!list.pond)save('pond');
      if(shop.day===12&&shop.stage==='closing'){save('closed');break}
      eval(action)
    }
    if(!list.closed)throw Error('原程序没有完成对应营业');
    $('#freeButton').click();$('[data-mode=missing]').click();save('practice');
    openShop();showCalendar();playDay(3);eval(action);save('replay');
    return list
  },old);
  assert.equal(Object.keys(cases).length,11);await source.close();
  const p=await fresh(trial);
  const arm=()=>p.addScriptTag({content:next});
  await arm();
  const click=async sel=>p.evaluate(s=>{const b=$(s);if(!b||b.closest('[hidden]'))throw Error('按钮不可用 '+s);b.click()},sel);
  const safe=async()=>{
    const x=await p.evaluate(()=>{remember();return [storageOK,validSave(progressData(),Bakery,ShopPlan),JSON.stringify(progressData())===localStorage.getItem(STORE),interrupted]});
    assert.deepEqual(x,[true,true,true,false])
  };
  const file=async obj=>{
    await p.evaluate(()=>openFamily());
    await p.locator('#restoreFile').setInputFiles({name:'模拟老店.save.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))});
    await p.waitForFunction(()=>!$('#confirmImport').hidden);
    await click('#acceptImport');await safe()
  };
  for(const [name,s] of Object.entries(cases)){
    await file(s);
    const current=await p.evaluate(()=>JSON.parse(JSON.stringify(progressData())));
    assert.deepEqual(current,s,'导入改变了旧店 '+name);
    await p.reload();await arm();await safe();
    assert.deepEqual(await p.evaluate(()=>JSON.parse(JSON.stringify(progressData()))),s,'重开改变了旧店 '+name);
    if(name==='practice'){assert.equal(await p.evaluate(()=>mode),'missing');continue}
    if(name==='replay'){
      await p.evaluate(()=>{openShop();leaveReplay()});
      assert.deepEqual(await p.evaluate(()=>[mode,shop.visits,shop.exam.best]),['missing',s.shop.visits,100]);continue
    }
    const result=await p.evaluate(()=>{
      if(shop.stage!=='closing')for(let j=0;j<50&&shop.stage!=='closing';j++)playStep11();
      if(shop.stage!=='closing')throw Error('不能结束旧营业日');
      const after={day:shop.day,totals:[shop.sales,shop.delivered,shop.visits],history:shop.history.map(t=>t.day)};
      playStep11();
      return {after,day:shop.day,edition:shop.edition,kind:order.kind,at:shop.fair?.at,past:shop.fair?.past,
        marks:shop.fair?.marks.length,first:counter11?.hand,exam:shop.exam,totals:[shop.sales,shop.delivered,shop.visits]}
    });
    assert.equal(result.day,s.shop.day+1);assert.equal(result.edition,3);
    assert.deepEqual(result.totals,result.after.totals);
    if(s.shop.day>=7){
      assert.deepEqual([result.at,result.past,result.marks,result.first],[0,s.shop.day-7,0,true]);
      assert.deepEqual(result.exam,s.shop.exam)
    }
    await safe()
  }
  console.log('v1.0.3 实际程序生成的 11 个模拟快照通过导入、重开和接续检查。');
  await file(cases.pond);await file(cases.crown);
  await click('#familyButton');await click('#rollback');await click('#acceptImport');
  assert.deepEqual(await p.evaluate(()=>progressData().shop),cases.pond.shop);
  await p.evaluate(()=>{openFamily();prepareImport('{"version":999}')});
  assert.equal(await p.evaluate(()=>$('#confirmImport').hidden),true);await safe();
  const down=p.waitForEvent('download');await click('#exportSave');const d=await down;
  assert.deepEqual(JSON.parse(fs.readFileSync(await d.path(),'utf8')),cases.pond);
  await p.close();
  const q=await fresh('about:blank');
  await q.addInitScript(({primary,second})=>{
    if(!localStorage.getItem('cake-shop-v1')){
      localStorage.setItem('cake-shop-v1',JSON.stringify(primary));localStorage.setItem('cake-other-shop-v1',JSON.stringify(second));
      localStorage.setItem('cake-before-import-v1','old');
      localStorage.setItem('cake-song','off')
    }
  },{primary:cases.crown,second:cases.held});
  await q.goto(trial);await q.addScriptTag({content:next});
  const swaps=await q.evaluate(()=>{
    const baseline=['cake-shop-v1','cake-other-shop-v1','cake-before-import-v1','cake-song'].map(k=>localStorage.getItem(k));
    const result=[shop.day,shop.exam?.best];
    playStep11();playStep11();
    if(talkIndex!==-1)throw Error('新旧交接失败');
    $('[data-act=ones][data-v="3"]').click();
    const bill=JSON.stringify(progressData());
    for(let i=0;i<2;i++){
      openFamily();$('#swapShop').click();$('#confirmShop').click();
      result.push(shop.day,!!pending);
    }
    const intact=baseline.every((v,i)=>v===localStorage.getItem(['cake-shop-v1','cake-other-shop-v1','cake-before-import-v1','cake-song'][i]));
    return [...result,bill===JSON.stringify(progressData()),intact,storageOK]
  });
  assert.deepEqual(swaps,[7,100,4,true,8,false,true,true,true]);
  await q.reload();
  assert.deepEqual(await q.evaluate(()=>[counter11.ones,counter11.hand,shop.exam.best,shop.fair.at]),[3,true,100,0]);
  await q.close();
  assert.deepEqual(fail,[]);
  console.log('导入撤回、文件导出、拒绝错误文件、双店切换、原键值隔离、未完成动手进度和最高称号通过。')
}
(async()=>{const b=await chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL||'chrome'});try{await check(b)}finally{await b.close()}})().catch(e=>{console.error(e.stack.slice(0,1800));process.exitCode=1})
