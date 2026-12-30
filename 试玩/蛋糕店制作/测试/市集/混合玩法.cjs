'use strict';
const {chromium}=require('playwright');
const path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const root=process.argv[2]||path.resolve(__dirname,'../../../猫咪蛋糕店');
async function check(b){
  const p=await b.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',e=>{if(e.type()==='warning'||e.type()==='error')errors.push(e.text().slice(0,120))});
  await p.goto(pathToFileURL(path.join(root,'index.html')).href);
  await p.addScriptTag({path:path.join(__dirname,'营业操作.js')});
  const report=await p.evaluate(()=>{
    const check=m=>{const s=JSON.parse(JSON.stringify(progressData()));if(!validSave(s,Bakery,ShopPlan))throw Error(m+' / '+[shop.day,shop.slot,phase,counter11?.screen,shop.fair?.run])};
    const hit=(k,n)=>{const b=$('[data-act="'+k+'"]'+(n===undefined?'':'[data-v="'+n+'"]'));if(!b||b.disabled)throw Error('不能操作 '+k+' / '+[shop.day,shop.slot,counter11.screen,counter11.hint,shop.fair.run]);b.click();check(k)};
    const advance=()=>{let n=0;while((done||shopPanel.open)&&n++<5)playStep11();while(talkIndex!==-1)talkGo.click()};
    const ask=()=>{for(let i=0;i<3&&counter11.hint!==3;i++)$('#cat').click();check('帮忙')};
    for(let i=0;i<250&&!directFinish();i++){
      if(order.tenLid&&!shopPanel.open&&phase==='calc'&&!pair){while(talkIndex!==-1)talkGo.click();$('.tenLid').click();if(middle!==10)throw Error('封盒没有保留 10')}
      playStep11()
    }
    let hands=0,helped=0,trips=0;
    while(shop.fair?.marks.length!==16&&trips++<180){
      advance();const w=counter11,t=fairOrder();
      if(w.hand){
        ask();
        if(!w.hand||$('[data-act=brain]')||$('[data-act=assist]')||!$('.nudge11'))throw Error('求助跳过了动手');
        hands++;playStep11();
      }else if(['divide','pick','math','mat'].includes(w.screen)){
        if(t.k==='pickup'&&t.parts[1]){hit('pick1',5);hit('brain')}
        if(t.unitBox&&!t.hands){
          hit('showMat');hit('ones',10);hit('useWork');
          if(done||counter11.screen!=='mat')throw Error('混淆了 1 盒和散装')
        }
        ask();hit('assist');helped++;hit('useWork')
      }else playStep11({gift:1});
      check('帮助后');
      if(counter11.screen==='tag'&&t.parts[1]&&counter11.leftovers[1]!==t.parts[1]-5)throw Error('已选口味丢失');
      if(done)playStep11()
    }
    if(hands!==4||shop.visits!==92)throw Error('首玩接待数异常');
    const memories=JSON.stringify(shop.fair.marks);
    let chains=0;
    for(let round=0;round<3;round++){
      for(let at=0;at<16;at++){
        pick11=at;freeFront11();$('#harbour [data-go=free]').click();
        let loop=0;
        while(shop.stage!=='closing'&&loop++<50){
          while(talkIndex>=0)talkGo.click();
          const w=counter11,t=fairOrder();
          if(w.hand)throw Error('重玩再次锁住心算');
          if(t.blue&&w.screen==='divide'&&w.left!==shop.fair.marks[2].log[2].portion)throw Error('没有带回小狐狸的旧票');
          if(w.screen==='math'&&t.k==='chain'&&!w.step){
            if(at===8&&chainText(t,{path:1}).first!=='6 − '+(3+round))throw Error('老师要先扣掉不吃的老师');
            if(at===12&&round===2){
              hit('route',2);
              if(w.path!==2||chainText(t,w).first!=='22 ＋ 17')throw Error('第三种合票未生效');
              for(const k of '39')hit('digit',k);hit('answer')
            }
            else if(round===0){ask();hit('assist');hit('answer')}
            else if(round===1&&!t.half){hit('route');const mid=chainText(t,w).mid;for(const k of String(mid))hit('digit',k);hit('answer')}
            else playStep11();
            chains++
          }else playStep11({gift:round%2});
          check('重玩')
        }
        if(shop.stage!=='closing'||memories!==JSON.stringify(shop.fair.marks))throw Error('第一次的纪念出现变动');
        if(at===4){
          const line=moment11(4,shop.log)[1],original=moment11(4,shop.fair.marks[4].log)[1];
          if(!line.includes('添 '+(round===1?3:2)+' 个得 26 个')||!original.includes('添 2 个得 26 个'))throw Error('添盒和添个的照片与实物不一致')
        }
      }
    }
    remember();
    return {hands,helped,chains,visits:shop.visits,memory:shop.fair.marks.length,bytes:new Blob([JSON.stringify(progressData())]).size,ok:storageOK}
  });
  assert.deepEqual(errors,[]);assert.equal(report.chains,48);assert.equal(report.visits,284);
  assert(report.ok&&report.bytes<300000&&report.memory===16);console.log('开场动手、求助、保留口味、旧票和连续三个循环通过。',report);
  await p.close()
}
(async()=>{const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});try{await check(b)}finally{await b.close()}})().catch(e=>{console.error(e.stack.slice(0,1000));process.exitCode=1})
