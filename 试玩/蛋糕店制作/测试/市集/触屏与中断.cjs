'use strict';
const {chromium}=require('playwright');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const root=process.argv[2]||path.resolve(__dirname,'../../../猫咪蛋糕店');
const injection=fs.readFileSync(path.join(__dirname,'营业操作.js'),'utf8');
const url=pathToFileURL(path.join(root,'index.html')).href;
async function check(b){
 const p=await b.newPage({viewport:{width:1024,height:768},hasTouch:true,reducedMotion:'reduce',isMobile:true});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='warning'||e.type()==='error')errors.push(e.text().slice(0,116))});
 p.setDefaultTimeout(4000);
 await p.goto(url);
 const link=await p.context().newCDPSession(p);
 const arm=()=>p.addScriptTag({content:injection});
 await arm();
 const test=js=>p.evaluate(x=>eval(x),js);
 const button=(s,n)=>'[data-act="'+s+'"]'+(n===undefined?'':'[data-v="'+n+'"]');
 const tap=(s,n)=>p.locator(s.startsWith('#')||s.startsWith('[')?s:button(s,n)).first().tap();
 const center=async sel=>{
   const r=await p.locator(sel).first().boundingBox();assert(r,'没有可操作的位置 '+sel);
   return {x:r.x+r.width/2,y:r.y+r.height/2}
 };
 const slide=async(a,z,cancel=false)=>{
   const start=await center(a),last=await center(z);
   const touch=(type,points)=>link.send('Input.dispatchTouchEvent',{type,touchPoints:points});
   await touch('touchStart',[start]);
   for(let i=1;i<=6;i++)await touch('touchMove',[{x:start.x+i*(last.x-start.x)/6,y:start.y+i*(last.y-start.y)/6}]);
   await touch(cancel?'touchCancel':'touchEnd',[])
 };
 const eq=async(q,want)=>assert.deepEqual(await test(q),want,q);
 const save=async()=>{
   const c=await test('remember();[storageOK,JSON.stringify(progressData())===localStorage.getItem(STORE),localStorage.getItem(STORE)]');
   assert(c[0]&&c[1],'保存未通过');return JSON.parse(c[2])
 };
 const reload=async()=>{
   const original=await save();await p.reload();await arm();
   const now=await save();assert.deepEqual(now,original,'重开后没有回到原来的位置')
 };
 const next=async(at,slot=0)=>p.evaluate(([at,slot])=>{
   for(let k=0;k<500;k++){
     if(shop.fair?.at===at&&shop.slot===slot&&shop.stage==='active'&&!shopPanel.open&&!done){
        while(talkIndex>=0)$('#talkGo').click();return true
     }
     playStep11()
   }
   throw Error('没能到达 '+[at,slot])
 },[at,slot]);
 const hear=async()=>{await test("while(talkIndex>=0)$('#talkGo').click();true")};
 const number=async(n,cmd='answer')=>{for(const v of String(n))await tap('digit',v);await tap(cmd)};
 try{
   await next(0);await eq('counter11.hand',true);
   await slide(button('ones',1),button('ones',4),true);
   await eq('[counter11.ones,!!held11]',[0,false]);
   await slide(button('ones',1),button('ones',4));
   await eq('[counter11.ones,counter11.undo.length]',[4,1]);await tap('undo11');await eq('counter11.ones',0);
   await tap('ones',4);await reload();await eq('counter11.ones',4);await tap('useWork');await eq('shop.delivered',381);
   await next(0,1);await number(13);await tap('keep');await eq('done',false);
   await slide(button('coin',2),'.tray11');await eq('till11.coins',[2]);
   await slide(button('uncoin',2),'.bank11');await eq('till11.coins',[]);
   await tap('coin',1);await tap('payBack');await eq('till11.coins',[1]);
   await tap('#friend');await tap('#talkGo');await reload();await eq('[talkIndex,till11.coins]',[1,[1]]);
   await hear();await tap('coin',1);await tap('payBack');await eq('shop.log.at(-1).pay[0].back',[1,1]);
   await next(0,2);await tap('flag',1);await tap('showMat');
   await slide(button('putTogether',1),button('putTogether',0));await eq('counter11.joined',true);
   await tap('tens',2);await tap('ones',7);await tap('useWork');await eq('shop.log[2].flag',1);
   await next(0,3);await tap('askCash');await number(1,'request');await eq('done',false);await number(2,'request');
   await eq('[done,shop.log[3].cash,shop.log[3].pay[0].extra]',[true,24,2]);await reload();
   await next(1);await tap('pick0',3);await tap('pick1',4);await tap('useWork');
   await slide(button('label'),'.cachedGoods');await eq('shop.log[0].left',[5,4]);await reload();
   await next(1,1);await number(10);
   await slide('.received11',button('keep'));await eq('done',true);
   await next(1,3);
   const sheet=await test('fGuest().tag');
   const other=await test("all('[data-act=claim]').find(b=>b.dataset.v!==fGuest().tag).dataset.v");
   await tap('claim',other);await eq('counter11.screen','claim');await tap('claim',sheet);
   await eq('slips[0].guest===10',false);await tap('coin',2);await tap('coin',2);await tap('payBack');
   await eq('[shop.log[3].cash,shop.log[3].count,slips[0].seal]',[16,9,sheet]);
   await next(2,2);await tap('useWork');await eq('done',false);await tap('side0',9);await tap('useWork');
   await eq('shop.log[2].portion',9);
   await next(3,1);await tap('coin',2);await tap('coin',1);await tap('payBack');await reload();
   await eq('[till11.paid.length,chargedNow().g,shop.log.length]',[1,1,1]);await tap('keep');
   await eq('shop.log[1].pay.map(p=>[p.due,p.back])',[[7,[2,1]],[6,[]]]);
   console.log('横划取消、撤销、合单、找补、回听、贴纸、两次取货和分票中断通过。');
   await next(4);await tap('ones',2);await tap('useWork');await eq('done',false);await tap('undo11');await tap('tens',2);await tap('useWork');await eq('shop.log[0].count',44);
   await next(7,2);await number(10);await eq('done',false);await number(12);
   await eq('[shop.log[2].count,shop.log[2].cash]',[10,12]);
   await next(8);await p.setViewportSize({width:768,height:1024});
   await slide(button('carry0',5),'[data-goal=carry0]');await eq('[done,shop.log[0].carry]',[true,5]);await reload();
   await next(9);await tap('showMat');await tap('ones',2);await tap('unbox');await eq('counter11.opened',1);
   await tap('closeBox');await eq('counter11.opened',0);await tap('unbox');await tap('plusFive');await tap('useWork');
   await eq('counter11.leftovers',[25,0]);await tap('label');
   await next(11,1);for(const v of [2,2,2,1])await tap('coin',v);await tap('payBack');await eq('till11.coins',[2,2,2,1]);
   for(let i=0;i<3;i++)await tap('uncoin',2);
   await tap('coin',5);await tap('coin',1);await tap('payBack');await eq('done',true);
   await next(12);await tap('tens',2);await tap('unbox');await reload();
   await eq('[counter11.hand,counter11.tens,counter11.opened]',[false,2,1]);await tap('brain');await number(46);
   await eq('shop.log[0].count',73);
   await next(14,3);await tap('brain');await number(100);await eq('shop.log[3].cash',100);
   await next(15,0);await tap('showMat');await tap('unbox');await tap('ones',8);await tap('tens',1);await tap('useWork');await tap('label');
   await next(15,2);await tap('chooseGift',0);await tap('otherGift');await tap('chooseGift',1);await reload();await number(24);
   await eq('[shop.log[2].gift,shop.log[2].count,shop.log[2].cash]',[1,32,36]);
   await next(15,3);await tap('claim',await test('fGuest().tag'));await tap('next');await eq('ShopPlan.totals(shop)',{count:130,cash:134});
   console.log('整盒与散件、指定零钱、换盒、借十、100、礼盒两种计价、竖屏刷新均通过。');
   await tap('[data-go=pick]');await tap('[data-go=free]');
   await test('playStep11();playStep11();playStep11();true');await hear();
   await eq('fairOrder().k','chain');await tap('route');await number(63);await reload();await eq('[counter11.path,counter11.step]',[1,2]);await number(17);
   await eq('slips[0].first','36 ＋ 27 ＝ 63');
   await test("while(shop.stage!=='closing')playStep11({gift:1});true");
   await tap('[data-go=pick]');await tap('[data-go=round][data-i="0"]');await tap('[data-go=place][data-i="3"]');await tap('[data-go=free]');
   await test('while(shop.slot===0)playStep11();true');await hear();
   await tap('swapPay');await eq('chargedNow().g',1);await tap('keep');await reload();
   await eq('[chargedNow().g,till11.paid.length]',[0,1]);await tap('coin',2);await tap('coin',1);await tap('payBack');
   await eq('shop.log[1].pay.map(p=>[p.g,p.due,p.back])',[[0,7,[2,1]],[1,6,[]]]);
   await save();assert.deepEqual(errors,[]);
   console.log('连续计算先合后减、自由经营、双人收银台先收第二人并重开通过。')
 }catch(error){
   console.error(await test('JSON.stringify([shop.day,shop.slot,shop.stage,shop.fair?.at,talkIndex,counter11,till11,fairError,shopPanel.open]).slice(0,900)'),errors.slice(0,4));throw error
 }finally{await p.close()}
}
(async()=>{const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});try{await check(b)}finally{await b.close()}})().catch(e=>{console.error(e.stack.slice(0,1400));process.exitCode=1});
