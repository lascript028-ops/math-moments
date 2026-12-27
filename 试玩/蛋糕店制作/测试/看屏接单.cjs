'use strict';
// 只读当前画面，实际点按控件。计算和配货均不读取游戏内的订单、答案、阶段或存档。
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const file=process.argv[2]||path.join(__dirname,'../../猫咪蛋糕店/index.html');
const number=text=>{
  assert.match(text,/\d+/);
  return Number(text.match(/\d+/)[0])
};
async function serve(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,offline:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3400);
  const query=s=>p.locator(s).first();
  const visible=s=>query(s).isVisible();
  const read=s=>query(s).innerText();
  let taps=0,dialogue=0,customers=0,change=0,pickups=0,reserved=null,sales=0,packed=0,fill=0,hands=0,tag;
  const tap=async s=>{await query(s).tap();taps++};
  const swipe=process.env.CAKE_SLIDE==='1'?await p.context().newCDPSession(p):null;
  let strokes=0;
  async function takeRow(box,n){
    const cells=p.locator(box+'.grid button');
    const center=async i=>{
      const cell=cells.nth(i);await cell.waitFor();
      const r=await cell.boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}
    };
    const from=await center(0),to=await center(n-1),before=await cells.count();
    const touch=(type,point)=>swipe.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
    await touch('touchStart',from);
    for(let i=1;i<=6;i++)await touch('touchMove',{x:from.x+(to.x-from.x)*i/6,y:from.y+(to.y-from.y)*i/6});
    await touch('touchEnd');
    assert.equal(await cells.count(),before-n);
    strokes++
  }
  const stock=()=>p.locator('#boxes .box').evaluateAll(items=>items.map(el=>[el.querySelector('strong').innerText,el.querySelectorAll('.grid button').length]));
  const op=(a,sign,b)=>sign==='＋'?a+b:sign==='−'?a-b:assert.fail(sign);
  async function write(){
    if(await visible('#selectSign')){
      const desc=await read('#buyer span');assert.match(desc,/多|少/);
      const target=(await read('#question')).split('要')[0];
      await tap(desc.startsWith(target)===desc.includes('多')?'[data-op="+"]':'[data-op="-"]')
    }
    if(await visible('#useHands')&&(await read('#question')).includes('改完'))change++;
    if(reserved&&(await read('#question')).includes('两次')){
      assert.equal(await query('#req .claimBadge').getAttribute('aria-label'),tag+'留货单');
      assert(reserved);
      const remains=await p.locator('#req .want').evaluateAll(nodes=>nodes.map(el=>[el.querySelector('small').innerText,Number(el.querySelector('b').innerText)]));
      assert.deepEqual([await read('#buyer b'),remains],reserved);
      reserved=null
    }
    if(await visible('#pairs')){
      const q=await read('#question');
      if(q.includes('两次')&&await visible('#useTicket'))await tap('#useTicket');
      else if(q.includes('两次')){await tap('[data-term="1"]');await tap('[data-term="2"]')}
      else if(q.includes('改完'))await tap('#pairs button:last-child');
      else if(q.includes('一共')){await tap('[data-term="2"]');await tap('[data-term="0"]')}
      else await tap('[data-pair="12"]')
    }
    let n;
    if(await visible('.stepLine')){
      const eq=await read('.stepLine b'),r=eq.match(/(\d+)\s*([＋−])\s*(\d+)/);
      assert(r,eq);n=op(Number(r[1]),r[2],Number(r[3]))
    }else{
      const [a,b,c]=await p.locator('#amount .term').evaluateAll(items=>items.map(el=>el.querySelector('strong')?Number(el.querySelector('strong').innerText):null));
      const sign=await read('#amount em,#amount #sign');
      n=b===null?c-a:op(a,sign,b)
    }
    assert(n>=0&&n<=20);
    for(const k of String(n))await tap('[data-k="'+k+'"]');
    await tap('#checkAnswer')
  }
  async function load(i,n){
    const box='#boxes .box:nth-child('+(i+1)+') ';
    const spot=box+'[data-fill="'+n+'"]';
    if(await visible(spot)){await tap(spot);return}
    if(swipe&&await visible('#basket')){
      while(n>=2){const batch=Math.min(5,n);await takeRow(box,batch);n-=batch}
    }
    while(n>=5){await tap(box+'.five');n-=5}
    while(n-->0)await tap(box+'.scoop')
  }
  async function arrange(){
    const task=await read('#modelTask'),action=await read('#modelTask b'),base=number(await read('#refCaption strong'));
    const need=base+(/添|多/.test(action)?1:-1)*number(action);
    await tap('[data-slot="'+need+'"]');
    assert.equal(number(await read('#newCaption strong')),need);
    await tap('#useRow');hands++;
    if(task.includes('盒'))change++
  }
  async function pack(){
    const goal=await read('#packGoal');
    if(goal.startsWith('共要')){
      const n=number(goal)-number(await read('.fixed .meter'));
      await load(1,n);fill++
    }else if(goal==='照单装盒'){
      for(const [i,v] of (await p.locator('.box .meter').allInnerTexts()).entries())await load(i,number(v))
    }else if(goal.startsWith('只改')){
      assert.match(await read('#kept'),/这盒不动/);
      const n=number(await read('#packNote'));
      await load(0,n);
      change++
    }else if(goal.startsWith('先取')){
      assert(!reserved);
      const a=number(goal),items=await stock(),take=Math.min(a,items[0][1]);
      await load(0,take);await load(1,a-take);
      reserved=[await read('#buyer b'),await stock()];pickups++
    }else if(goal.includes('剩下')){
      assert.deepEqual([await read('#buyer b'),await stock()],reserved);
      for(const [i,[,n]] of reserved[1].entries())await load(i,n);
      reserved=null
    }else if(await visible('[data-portion]')){
      const pick=(i,k)=>tap('.box:nth-child('+(i+1)+') [data-portion="'+k+'"]');
      const line=await read('#buyer span');
      if(line.includes('换成')){
        const name=line.split('换成')[1].split('吧')[0];
        const i=(await p.locator('.boxlabel strong').allInnerTexts()).indexOf(name);
        assert(i>=0&&i<=1);
        const old=number(await p.locator('.boxlabel .meter').nth(i).innerText());
        await pick(i,old+number(line))
      }else{
        const n=number(line),k=Math.floor(n/2);await pick(0,k);await pick(1,n-k)
      }
    }
    else assert.fail(goal);
    if(await visible('#labels button')){
      tag=(await query('#labels button').getAttribute('aria-label')).match(/^贴上(.+)，/)[1];await tap('#labels button');return
    }
    assert(await query('#send').isEnabled(),await read('#packNote'));
    await tap('#send')
  }
  async function cash(){
    const [a,b]=await p.locator('#due span').allInnerTexts();
    let left=number(a)-number(b);
    assert(left>0&&left<=10);
    for(const n of [5,2,1])while(left>=n){await tap('[data-money="'+n+'"]');left-=n}
    assert.equal(number(await read('#moneyHead b')),number(a)-number(b));
    await tap('#payOut');sales++;
    assert(await visible('#sold'))
  }
  try{
    if(process.env.CAKE_SEED)await p.addInitScript(seed=>{
      Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    },Number(process.env.CAKE_SEED));
    await p.goto(pathToFileURL(file).href);
    const daily=[2,3,3,3,4,4,4,5];
    for(const [day,total] of daily.entries()){
      assert.equal(number(await read('#dayHeading')),day+1);await tap('#startDay');
      for(let k=0;k<total;k++){
        let actions=0;
        while(!await visible('#sold')&&actions++<12){
          if(await visible('#talkGo')){await p.waitForTimeout(240);await tap('#talkGo');dialogue++}
          else if(await visible('#till'))await write();
          else if(await visible('#modelBoard'))await arrange();
          else if(await visible('#packing'))await pack();
          else if(await visible('#wrapPanel')){
            await tap('#seals button:nth-child('+(packed%3+1)+')');packed++
          }else if(await visible('#cashier'))await cash();
          else assert.fail(await read('#counter'))
        }
        assert(await visible('#sold'));customers++;
        assert.equal((await read('#next')).includes('收店'),k===total-1);await tap('#next')
      }
      assert(!reserved);assert.match(await read('#dayHeading'),/收店/);
      if(process.env.CAKE_SEED)console.log(width,'day',day+1,taps,await read('#brief'));
      if(day<7)await tap('[data-star]')
    }
    assert.equal(dialogue,45);
    assert.deepEqual([customers,change,pickups,sales,fill,packed,hands],[28,6,2,8,2,9,5]);
    await tap('#diaryButton');assert.equal(await p.locator('button[data-replay]').count(),8);
    assert.deepEqual(errors,[]);
    if(swipe)assert(strokes>0);
    console.log(width+'×'+height,'点按',taps,'次，横划',strokes,'次，合计',taps+strokes,'次，其中对话',dialogue,'次。八天 28 次接待、6 次改单、两份留货、8 次收银和日历通过')
  }catch(e){
    console.error(width,await read('main'));throw e
  }finally{await p.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 try{
   const results=await Promise.allSettled([[1080,810],[390,730]].map(size=>serve(browser,...size)));
   for(const r of results)if(r.status==='rejected')throw r.reason
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
