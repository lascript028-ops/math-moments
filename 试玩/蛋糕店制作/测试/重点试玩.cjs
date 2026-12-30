'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const file=process.argv[2]||path.join(__dirname,'../../重点订单试玩/index.html');
const shots=process.argv[3];
const action='(()=>{'+fs.readFileSync(path.join(__dirname,'市集/营业操作.js'),'utf8').split('  const snapshot=')[0]+'}playStep11()})()';
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const errors=[];
 try{
  const p=await browser.newPage({viewport:{width:1080,height:810},isMobile:true,hasTouch:true,reducedMotion:'reduce',offline:true});
  p.setDefaultTimeout(3200);p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  if(process.env.CAKE_SEED)await p.addInitScript(seed=>{
    Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  },Number(process.env.CAKE_SEED));
  await p.addInitScript(()=>{localStorage.setItem('cake-shop-v1','原店');localStorage.setItem('cake-song','off')});
  await p.goto(pathToFileURL(file).href);
  const tap=require('./看完要求.cjs')(p);
  const hit=s=>p.locator(s).first().tap();
  const shot=async name=>{if(shots){await p.waitForTimeout(190);await p.screenshot({path:path.join(shots,name+'.jpg'),quality:94})}};
  const act=()=>p.evaluate(action);
  const stage=async phaseName=>assert.equal(await p.evaluate(()=>phase),phaseName);
  const within=()=>p.evaluate(()=>[...document.querySelectorAll('#sampler,#sampler header,#tryFinish,#shift,#samples,#samples button')].filter(e=>e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2).map(e=>e.id||e.textContent));
  for(const [width,height] of [[320,480],[390,665],[600,600],[601,820],[844,390],[1024,690]]){
    await p.setViewportSize({width,height});await shot('选单'+width);assert.deepEqual(await within(),[],width+'×'+height+' 选单')
  }
  for(const [width,height] of [[1080,810],[390,730],[768,1024]]){
    await p.setViewportSize({width,height});await p.reload();await shot('选单'+width);
    assert.equal(await p.locator('[data-sample]').count(),12);assert.deepEqual(await within(),[]);
    await hit('#shift');await shot('小兔进店'+width);
    await hit('#talkGo');await shot('这趟先拿'+width);
    await p.waitForTimeout(245);await hit('#talkGo');await shot('轮到我算'+width);
    const key=()=>p.evaluate(()=>JSON.stringify(order));
    const first=await key(),q=JSON.parse(first);
    assert.equal(q.kind,'pickup');assert.equal(await p.locator('#name .pips i').count(),3);await act();
    await stage('pack');
    const n=Math.min(q.stock[0]-1,Math.max(Math.ceil(q.take/2),q.take-q.stock[1]+1));
    for(let i=0;i<q.take;i++)await tap(i<n?'[data-pos="0"]':'[data-pos="1"]');
    await shot('挑留货贴纸'+width);
    const kept=await p.evaluate(()=>counts.slice());assert(kept.every(Boolean));
    await tap('#choose');assert.match(await p.innerText('#shift'),/继续营业/);await tap('#shift');
    assert.deepEqual(await p.evaluate(()=>counts),kept);
    const tag=await p.locator('#labels button').nth(1).getAttribute('data-tag');
    await tap('#labels button:nth-child(2)');await stage('sold');
    await shot('贴好留货单'+width);
    assert.equal(await p.evaluate(()=>pending.ticket.tag),tag);
    await tap('#next');await stage('model');
    const change=JSON.parse(await key()),want=change.stock[change.index]+change.delta;
    assert.notEqual(await p.evaluate(()=>guest),0);
    await tap('[data-slot="'+want+'"]');await shot('只改这盒'+width);
    await tap('#useRow');await stage('calc');
    assert.equal(await p.evaluate(()=>middle),want);
    await shot('用新数量算'+width);await act();await stage('cash');
    await tap('[data-act="count"]');assert(await p.isVisible('.count11'));await shot('接着数'+width);
    await act();await stage('sold');
    await hit('#next');await p.waitForTimeout(245);await shot('带着贴纸回来'+width);
    await hit('#talkGo');await shot('小兔说上次拿了'+width);await p.waitForTimeout(245);await hit('#talkGo');await stage('calc');
    const collected=JSON.parse(await key());
    assert.deepEqual([collected.kind,collected.stock,collected.flavors,collected.tag,await p.evaluate(()=>guest)],['collect',kept,q.flavors,tag,0]);
    await shot('小兔的取货单'+width);
    await tap('[data-term="1"]');await tap('[data-term="2"]');await act();
    assert.equal(await p.evaluate(()=>middle),kept[0]+kept[1]);await shot('两趟合起来'+width);
    await tap('#changePair');await tap('#readTag');
    assert.equal(await p.evaluate(()=>middle),kept[0]+kept[1]);await shot('拿出小票'+width);
    await act();await stage('cash');await act();await stage('sold');
    assert.deepEqual(await p.evaluate(()=>[shop.sales,shop.delivered,shop.visits,slips.length]),[q.total+change.total,q.total+change.total,3,2]);
    assert.equal(await p.evaluate(()=>slips[0].first),q.total+' − '+q.take+' ＝ '+(q.total-q.take));
    await shot('小兔拿齐'+width);await tap('#next');assert.match(await p.innerText('#shift'),/再开一轮/);
    assert.deepEqual(await within(),[]);await tap('#shift');assert.notEqual(first,await key());
    await act();await act();await tap('#next');await stage('model');
    assert((await p.evaluate(()=>order.delta))*change.delta<0);
    await tap('#choose');
    console.log(width,height,'短营业留货、继续、动手改单、取货贴纸、两笔收款和换题通过');
    for(let i=0;i<12;i++){
      const sel='[data-sample="'+i+'"]';
      await tap(sel);const old=await p.evaluate(()=>JSON.stringify(order));
      await tap('#choose');await tap('#reroll');await tap(sel);
      assert.notEqual(await p.evaluate(()=>JSON.stringify(order)),old,'换题 '+i);
      if(i===0){
        assert(await p.isVisible('#workMat'));
        await tap('#demo');await shot('凑十'+width);await tap('#try');await shot('看着小盘算'+width)
      }
      if(i===1||i===8){
        await shot((i===1?'三盒连加':'三味连减')+width);
        const id=await p.evaluate(()=>order.kind==='missing'?'12':(Bakery.paths(order).find(r=>r.value===10)||Bakery.paths(order)[0]).id);
        if(i===8){
          await tap('[data-k="9"]');await tap('[data-k="9"]');await tap('#checkAnswer');await shot('先合两盒'+width);
          const chip=j=>p.locator('[data-term="'+j+'"] strong');
          const a=await chip(1).boundingBox(),b=await chip(2).boundingBox();
          await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();
          await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:6});
          assert.match(await p.innerText('.previewPair'),/＋/);await shot('拖两张卡'+width);await p.mouse.up()
        }else for(const n of id)await tap('[data-term="'+n+'"]');
        if(i===8&&await p.evaluate(()=>!!order.tenLid)){
          assert.equal(await p.evaluate(()=>middle),10);
          assert(await p.isVisible('.stepLine .tenPack'))
        }else await act();
        await stage('calc');await shot((i===1?'凑好再加':'合好再减')+width)
      }
      if(i===2){
        await stage('pack');assert(await p.isVisible('.box.fixed'));await shot('补一盒'+width);
        await tap('[data-fill="5"]');await tap('#undo')
      }
      if(i===4){
        await stage('model');
        await tap('[data-slot="'+await p.evaluate(()=>order.given[0]+order.delta)+'"]');await shot('摆两排'+width);
        await tap('#toNumbers');await shot('用算式比'+width);await tap('#useHands')
      }
      if(i===9){
        await tap('#cat');await tap('#demo');await shot('比两盒'+width);await tap('#try')
      }
      if(i===10){await act();await stage('calc');await shot('客人改口'+width)}
      if(i===11)await shot('回来取货'+width);
      await act();
      if(i===3){
        await stage('pack');await shot('换搭配'+width);
        const [iBox,n]=await p.evaluate(()=>[order.more,counts[order.more]+order.moreBy]);
        await tap('[data-index="'+iBox+'"] [data-portion="'+n+'"]');
        assert(await p.isEnabled('#send'));await shot('换好了'+width)
      }
      if(i===10){
        await stage('cash')
      }else if(i===7){
        await stage('pack');await tap('[data-take]');await shot('留一份'+width)
      }
      if(i===1||i===8){
        await stage('wrap');assert.equal(await p.locator('[data-seal]').count(),3);
        if(i===1)await shot('选贴纸'+width)
      }
      for(let k=0;k<5&&!await p.isVisible('#sold');k++){
        if(i===10&&await p.isVisible('.register11')){
          await tap('#cat');await tap('[data-act="count"]');await shot('数零钱'+width)
        }
        await act()
      }
      await stage('sold');
      if(i===1){assert.equal(await p.locator('#gifts .sealArt').count(),3);await shot('送礼盒'+width)}
      await tap('#next');
      if(i===7){
        assert(await p.evaluate(()=>order.kind==='collect'));await act();await stage('sold');await tap('#next')
      }
      assert(await p.isVisible('#sampler'))
    }
    console.log(width,height,'十二个入口、换题、摆盘、贴纸、改单、交货、接续取货和找零通过')
  }
  for(const [hash,kind] of [['story','pickup'],['amend','add'],['pair','open']]){
    await p.goto(pathToFileURL(file).href+'#'+hash);await p.reload();
    assert(await p.isVisible('#talkGo'));assert.equal(await p.evaluate(()=>order.kind),kind);
    if(hash==='amend')assert(await p.evaluate(()=>!!order.amend))
  }
  await stage('pack');assert.equal(await p.locator('.mixSlot').count(),20);await act();await act();
  await stage('sold');await tap('#next');assert(await p.isVisible('#sampler'));
  await tap('#tryFinish');assert(await p.isVisible('#ceremony'));
  await tap('#enterScore');await p.fill('#testScore','100');await tap('#submitScore');await tap('#acceptScore');
  assert.equal(await p.innerText('#awardName'),'完美通关');
  await tap('#prizeBack');assert(await p.isVisible('#sampler'));
  await p.goto(pathToFileURL(file).href+'#finish');await p.reload();
  assert(await p.isVisible('#ceremony'));assert.equal(await p.innerText('#awardName'),'金爪小店长');
  await tap('#prizeBack');await hit('#shift');assert(await p.isVisible('#talkGo'));
  await hit('#talkGo');const now=await p.innerText('#words');
  await tap('#name');await tap('#tryFinish');await tap('#prizeBack');await hit('#shift');
  assert(await p.isVisible('#talkGo'));assert.equal(await p.innerText('#words'),now);
  assert.deepEqual(await p.evaluate(()=>[localStorage.getItem('cake-shop-v1'),localStorage.getItem('cake-song')]),['原店','off']);
  assert.deepEqual(await p.evaluate(()=>[localStorage.getItem('cake-shop-v2'),localStorage.getItem('cake-song-v2')]),[null,null]);
  console.log('通过 通关预览、满分、刷新不留试玩分数、返回未完成的短营业，原店无变化');
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
