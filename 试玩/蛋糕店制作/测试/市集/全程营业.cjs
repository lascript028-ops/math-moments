'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const root=process.argv[2]||path.resolve(__dirname,'../../../猫咪蛋糕店');
const injection=fs.readFileSync(path.join(__dirname,'营业操作.js'),'utf8');
const open=async(p,name='index')=>{
  await p.goto(pathToFileURL(path.join(root,name+'.html')).href);
  await p.addScriptTag({content:injection})
};
async function run(b){
  const ctx=await b.newContext({viewport:{width:1024,height:768},reducedMotion:'reduce',hasTouch:true,isMobile:true,acceptDownloads:true});
  const p=await ctx.newPage(),errors=[];
  p.on('console',e=>{if(e.type()==='warning'||e.type()==='error')errors.push(e.text().slice(0,155))});
  p.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)});
  p.setDefaultTimeout(5000);
  await open(p);
  const expr=js=>p.evaluate(code=>eval(code),js);
  const save=async()=>p.evaluate(()=>{
    remember();if(!validSave(progressData(),Bakery,ShopPlan)||!storageOK||JSON.stringify(progressData())!==localStorage.getItem(STORE))throw Error('存档未能原样写回');
    return progressData()
  });
  const reload=async()=>{
    const was=await save();
    await p.reload();await p.addScriptTag({content:injection});
    const now=await save();
    if(JSON.stringify(now)!==JSON.stringify(was)){
      const x=JSON.stringify(was),y=JSON.stringify(now);let i=0;while(x[i]===y[i])i++;
      throw Error('重开前后不同 '+[was.shop.day,was.shop.slot,i,x.slice(i-65,i+156),y.slice(i-65,i+156)].join(' / '))
    }
  };
  const day=async(opt={},openFirst=true)=>p.evaluate(({opt,openFirst})=>{
    if(openFirst)playStep11(opt);
    let steps=0,chains=0,hand=0;
    while(shop.stage!=='closing'&&steps++<80){
      const was=atFair()&&!done?fairOrder().k:null,h=!!counter11?.hand;
      playStep11(opt);
      if(was==='chain'&&done)chains++;
      if(h&&!counter11?.hand)hand++
    }
    if(shop.stage!=='closing')throw Error('未能收店 '+[shop.day,shop.slot,phase,counter11?.screen]);
    return {visits:shop.visits, ...ShopPlan.totals(shop), marks:shop.fair?.marks.length, chains, hand}
  },{opt,openFirst});
  const tap=async(sel)=>p.locator(sel).first().tap();
  const nav=(act,i)=>tap('[data-go="'+act+'"]'+(i===undefined?'':'[data-i="'+i+'"]'));
  try{
    await reload();
    let story=[],stops=[];
    for(let i=0;i<8;i++){
      const result=await day();story.push(result);
      if([0,4,6,7].includes(i))await reload()
    }
    assert.deepEqual(story.map(d=>d.visits),[2,5,8,11,15,19,23,28]);
    assert.deepEqual(story.map(d=>d.cash),[0,0,0,0,0,0,49,58]);
    assert.deepEqual(await expr('[shop.delivered,shop.exam,shop.visits,shop.sales,canEnter(),directFinish()]'),[364,undefined,28,107,true,true]);
    console.log('八天开店通过，28 次接待、364 个、净收 107 元。未交分也可出摊。');
    for(let i=0;i<16;i++){
      const result=await day({gift:0});stops.push(result);
      assert.equal(result.hand,+(i%4===0));assert.equal(result.marks,i+1);assert.equal(result.chains,0);
      if([0,6,12,15].includes(i))await reload();
      if(i===0){
        const baseline=await expr('JSON.stringify(shop.history)');
        await nav('book');await nav('memory',0);await nav('repeat',0);
        await reload();await nav('resume');await expr('playStep11();true');await reload();await tap('#name');await nav('home');
        assert.equal(await expr('JSON.stringify(shop.history)'),baseline)
      }
    }
    assert.deepEqual([0,4,8,12].map(n=>stops.slice(n,n+4).reduce((v,d)=>v+d.cash,0)),[206,410,373,717]);
    assert.deepEqual(await expr('[shop.visits,shop.sales,shop.delivered,shop.fair.marks.length]'),[92,1813,2062,16]);
    const first=await save(),log=first.shop.fair.marks.flatMap(m=>m.log),bills=log.flatMap(x=>x.pay);
    assert.deepEqual([log.length,log.filter(t=>t.cash).length,bills.length,bills.filter(t=>t.extra).length,bills.filter(t=>t.back.length).length,bills.filter(t=>t.bills.join()==='20').length],[64,56,58,10,19,6]);
    console.log('16 站通过，64 次接待、56 笔订单、58 栏付款，首轮到末轮净收 206 / 410 / 373 / 717 元。');
    assert.equal(await expr('(()=>{const a=progressData();return [x=>x.shop.fair.marks[1].log[0].count++,x=>x.shop.fair.marks[5].log[3].pay[0].due++,x=>x.shop.fair.marks[3].log[1].pay.pop(),x=>x.shop.fair.marks.pop(),x=>x.shop.log[2].gift=1,x=>x.desks.shop.w.screen="no"].every(edit=>{const x=JSON.parse(JSON.stringify(a));edit(x);return !validSave(x,Bakery,ShopPlan)})})()'),true);
    for(let i=0;i<16;i++){
      await p.evaluate(i=>{showCalendar();renderMarketBook(i>>2);$('#marketBook [data-i="'+i+'"][data-go=memory]').click();$('#harbour [data-go=one]').click()},i);
      if(i===15)await reload();
      const alt=await day({gift:1});
      assert.equal(alt.visits,1);assert.equal(alt.marks,0);
      if(i===15){assert.equal(alt.count,32);assert.equal(alt.cash,36)}
      await expr('$("#harbour [data-go=home]").click();true');
      assert.deepEqual((await save()).shop.fair.marks,first.shop.fair.marks);
      await expr('$("#harbour [data-go=repeat]").click();true');
      const remix=await day({path:i%3,gift:1});assert.equal(remix.visits,4);assert.equal(remix.chains,1);assert.equal(remix.hand,0);
      await expr('$("#harbour [data-go=home]").click();true');
      assert.deepEqual(await expr('[shop.visits,shop.sales,shop.delivered]'),[92,1813,2062])
    }
    console.log('16 张旧票、16 场换题重玩通过，原票、收入和印章不变。');
    let net=1813,visits=92;
    for(let i=15;i>=0;i--){
      await p.evaluate(i=>{
        const go=(a,n)=>$('#harbour [data-go="'+a+'"]'+(n===undefined?'':'[data-i="'+n+'"]')).click();
        go('pick');go('round',i>>2);go('place',i);go('free')
      },i);
      assert.equal(await expr('shop.fair.at'),i);
      if(i===15||i===5)await reload();
      const d=await day({path:1,gift:1},false);
      net+=d.cash;visits+=4;
      assert.equal(d.chains,1);assert.equal(d.hand,0);assert.equal(d.marks,16);
      const data=await save();assert.deepEqual(data.shop.fair.marks,first.shop.fair.marks);
      assert.equal(data.shop.sales,net);assert.equal(data.shop.visits,visits)
    }
    console.log('16 种自由经营组合通过，每场 4 次接待，恰好 1 笔连续计算，营业额和送货数正常累加。');
    await reload();
    for(let d=0;d<8;d++){
      await p.evaluate(i=>{showCalendar();$('[data-replay="'+i+'"]').click()},d);
      await day();await expr('$("#leaveDay").click();true');await save()
    }
    await reload();assert.equal(await expr('shop.visits'),visits);
    const oldLocal=await expr('localStorage.getItem(STORE)');
    await open(p,'市集选关试玩');
    const lab=await p.evaluate(()=>{
      let n=0,chains=0;
      for(const tab of ['days','route','remix']){
        for(let i=0;i<(tab==='days'?8:16);i++){
          const go=(k,v)=>$('#harbour [data-go='+k+']'+(v===undefined?'':'[data-i="'+v+'"]')).click();
          go('tab',tab);if(tab!=='days')go('round',i>>2);
          go(tab==='days'?'day':'startLab',i);
          let turns=0;
          while(!shopPanel.open&&turns++<65){
            playStep11({path:2,gift:1});
            if(done&&atFair()&&fairOrder().k==='chain'&&!shopPanel.open)chains++;
          }
          if(!shopPanel.open||!$('#harbour [data-go=chooseLab]'))throw Error('试玩没有完成 '+tab+' '+i);
          n+=shop.visits;go('chooseLab')
        }
      }
      return [n,chains]
    });
    assert.deepEqual(lab,[156,16]);assert.equal(await expr('localStorage.getItem(STORE)'),oldLocal);
    console.log('八天重玩及独立选关 40 场通过，选关不写入游戏进度。');
    assert.deepEqual(errors,[]);console.log('无页面异常和保存警告。')
  }catch(e){
    console.error(await expr('JSON.stringify([shop.day,shop.slot,shop.stage,shop.fair?.kind,shop.fair?.at,shop.fair?.run,order.kind,shopPanel.dataset.page,counter11,till11,phase,storageOK]).slice(0,1100)').catch(()=>''),errors.slice(0,3));throw e
  }finally{await ctx.close()}
}
(async()=>{const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});try{await run(b)}finally{await b.close()}})().catch(e=>{console.error(e.stack.slice(0,1300));process.exitCode=1});
