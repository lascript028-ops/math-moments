'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const file=process.argv[2]||path.join(__dirname,'../../猫咪蛋糕店/index.html');
const shots=process.argv[3];
const action=fs.readFileSync(path.join(__dirname,'营业操作.js'),'utf8');
const shape=()=>[shop.day,shop.slot,shop.stage,shop.visits,shop.delivered,order.kind,done,Boolean(tender),shop.sales,shop.star,shopPanel.open];
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
  const errors=[];
  try{
    const p=await browser.newPage({viewport:{width:1080,height:810},hasTouch:true,reducedMotion:'reduce',isMobile:true});
    p.setDefaultTimeout(4400);
    p.on('pageerror',e=>{errors.push(e.message);console.log('脚本异常',e.stack)});
    await p.goto(file.startsWith('http')?file:pathToFileURL(file).href);
    const shot=async n=>{if(shots){await p.waitForTimeout(90);await p.screenshot({path:path.join(shots,n+'.jpg'),quality:89})}};
    const tap=require('./看完要求.cjs')(p);
    const act=()=>p.evaluate(action);
    const reload=async()=>{
      const prev=await p.evaluate(()=>JSON.stringify(progressData()));
      await p.reload();
      const current=await p.evaluate(()=>JSON.stringify(progressData()));
      assert.equal(current===prev,true,'刷新改变进度 '+JSON.stringify(await p.evaluate(shape)))
    };
    assert.deepEqual(await p.evaluate(shape),[0,0,'opening',0,0,'add',false,false,0,0,true]);
    await shot('welcome');await tap('#diaryButton');await shot('calendar');await tap('#diaryBack');
    await p.setViewportSize({width:768,height:1024});await shot('welcome-p');
    await tap('#startDay');await shot('first-p');
    const first=await p.evaluate(()=>order.given);
    await p.evaluate(()=>{key('9');key('9');confirmMath()});
    assert.deepEqual(await p.evaluate(()=>[phase,answer,shop.visits]),['calc','',0]);
    await act();
    await p.setViewportSize({width:1080,height:810});await tap('[data-five="0"]');
    await shot('first');await reload();
    assert.deepEqual(await p.evaluate(()=>counts),[5,0]);
    await tap('#choose');await tap('[data-mode="missing"]');await act();
    await tap('[data-five="1"]');await reload();
    await tap('#name');await tap('#startDay');
    assert.deepEqual(await p.evaluate(()=>[mode,...counts]),['shop',5,0]);
    await p.evaluate(()=>send());
    assert.deepEqual(await p.evaluate(()=>[done,shop.visits,slips.length]),[false,0,0]);
    let stage=await p.evaluate(shape),k=0;
    const seen=new Set(),ending=[];
    while(k++<235&&stage[0]<12){
      const [day,slot,status,visits,delivered,kind,done,cash,sales,star,panel]=stage;
      const stamp=[day,slot,status,done,cash].join('-');
      assert(await p.evaluate(()=>storageOK),'存储异常 '+stamp);
      if(done){
        await p.evaluate(()=>{send();$('#send').click()});
        assert.equal(await p.evaluate(()=>shop.visits),visits)
      }
      if(status==='opening'){
        assert(panel);if(day===6||day===8)await shot('start'+day);
        if(day)assert.equal(await p.evaluate(()=>order.flavors[0]),star);
      }
      if(status==='closing'){
        ending.push([day,visits,delivered,sales]);
        console.log('收店',day+1,'累计接待',visits,'交付',delivered,'累计收银',sales);
        assert(panel);
        if(day===0||day===7)await shot('end'+day);
        if(day===3){await tap('#diaryButton');await shot('calendar4');await tap('#diaryBack')}
        if(day>=7){
          await tap('#diaryButton');
          assert.equal(await p.locator('#marketBook .stamped').count(),day-7);
          assert.equal(await p.locator('#marketBook .stop').count(),4);
          if(day===7)assert.match(await p.locator('#nextTip').textContent(),/露营餐车/);
          if(day===9)await shot('market2');
          await tap('#diaryBack')
        }
        await reload()
      }else if(status==='active'&&!done&&!cash){
        if(day===0&&slot===1&&await p.evaluate(()=>phase==='calc'&&!pair)){
          await tap('[data-term="1"]');await tap('[data-term="0"]');await reload();
          await tap('[data-k="1"]');await tap('[data-k="0"]');await tap('#checkAnswer');
          assert.deepEqual(await p.evaluate(()=>[middle,answer,shop.visits]),[10,'',1]);
          await reload()
        }
        if(day===5&&slot===0&&await p.evaluate(()=>phase==='calc'&&!pair)){
          await tap('[data-pair="12"]');
          await p.evaluate(()=>{key('5');confirmMath()});
          assert.deepEqual(await p.evaluate(()=>[middle,answer]),[null,'']);
          await tap('[data-k="1"]');await tap('[data-k="0"]');await tap('#checkAnswer');await reload();
          assert.equal(await p.evaluate(()=>middle),10);
          await p.evaluate(()=>{key('9');key('9');confirmMath()});
          assert.deepEqual(await p.evaluate(()=>[middle,answer,done]),[10,'',false]);
          await shot('missing3');await tap('#cat');await shot('missing3-hint');await tap('#try')}
        if((kind==='pickup'||kind==='collect'||kind==='open')&&!seen.has(stamp+'-load')){
          await reload();seen.add(stamp+'-load')
        }
        if(await p.evaluate(()=>order.subtotal||order.swapAgain))await reload()
      }else if(cash&&day===6&&slot===1){
        await tap('[data-money="10"]');await tap('#payOut');
        assert(await p.evaluate(()=>tender!==null&&!done));
        await tap('#undoMoney');await tap('[data-money="1"]');await reload();
        await shot('cash');await p.setViewportSize({width:810,height:1080});await shot('cash-p');
        await p.setViewportSize({width:1080,height:810});
        await tap('[data-money="1"]');await tap('[data-money="1"]')
      }else if(done&&day===4&&slot===0)await reload();
      const before=await p.evaluate(()=>({q:order,ns:counts,p:pending,guest,star:shop.star}));
      seen.add(stamp);stage=await act();
      if(before.q.kind==='pickup'&&stage[6]&&stage[1]===slot){
        assert.deepEqual(await p.evaluate(()=>pending.ticket.stock),await p.evaluate(()=>counts))
      }
      if(stage[5]==='collect'&&kind!=='collect'){
        assert.deepEqual(await p.evaluate(()=>counts),before.p.ticket.stock);
        assert.equal(await p.evaluate(()=>guest),before.p.guest)
      }
      if(before.q.amend&&!done&&!panel)assert.deepEqual(await p.evaluate(()=>counts),before.q.given);
      if(before.q.bill&&!done&&!panel)assert.deepEqual(await p.evaluate(()=>order.given),[before.q.given[0],before.q.given[0]+before.q.delta]);
      if(stage[1]>0||stage[0]!==day)assert(stage[3]>=visits);
    }
    assert.equal(ending.length,12);assert.equal(ending[7][1],28);
    const records=await p.evaluate(()=>shop.history.slice(0,8));
    assert.equal(ending[7][2],records.reduce((n,r)=>n+r.count,0));assert.equal(ending[7][3],records[6].cash+records[7].cash);
    await tap('#diaryButton');
    assert.match(await p.locator('#marketBook').innerText(),/第 2 轮 · 已集 0/);
    await tap('#diaryBack');
    const gold=await p.evaluate(()=>JSON.stringify(progressData()));
    const family=async()=>tap('#familyButton');
    await family();await shot('family');await tap('#restartShop');await shot('confirm');
    await tap('#cancelShop');
    assert.equal(await p.evaluate(()=>localStorage.getItem(OTHER)),null);
    assert.equal(await p.evaluate(()=>JSON.stringify(progressData())),gold);
    await tap('#restartShop');await tap('#confirmShop');await reload();
    assert.deepEqual(await p.evaluate(()=>[shop.day,shop.visits,shop.history.length,slips.length,counts]),[0,0,0,0,[0,0]]);
    assert.notDeepEqual(await p.evaluate(()=>order.given),first);
    await tap('#startDay');await act();await tap('[data-five="0"]');
    const half=await p.evaluate(()=>JSON.stringify(progressData()));
    await tap('#name');await family();await tap('#swapShop');await tap('#confirmShop');
    await reload();assert.equal(await p.evaluate(()=>JSON.stringify(progressData())),gold);
    await p.setViewportSize({width:375,height:650});
    await family();await shot('family-phone');await tap('#restartShop');
    assert.match(await p.locator('#choiceText').innerText(),/替换另一家店/);
    await shot('replace-phone');await tap('#cancelShop');
    await tap('#swapShop');await tap('#confirmShop');await reload();
    assert.equal(await p.evaluate(()=>JSON.stringify(progressData())),half);
    await tap('#name');await family();await tap('#swapShop');
    await p.evaluate(()=>{
      const put=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k===STORE)throw new Error('存储空间不足');
        put.call(this,k,v)
      }
    });
    await tap('#confirmShop');
    assert.equal(await p.evaluate(()=>localStorage.getItem(OTHER)),gold);
    assert.equal(await p.evaluate(()=>localStorage.getItem(STORE)),half);
    console.log('通过 两轮市集集章、取消、重开、切回金爪店、半单恢复及写入失败保护');
    for(let i=6;i<ending.length;i++)assert.equal(ending[i][2]-ending[i-1][2],ending[i][3]-ending[i-1][3]);
    assert.deepEqual(errors,[]);console.log('通过 八天开店、庆典和四种市集，共',k-1,'次操作阶段');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
