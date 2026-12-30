'use strict';
// 照片和柜台都从同一张已结算的原票取物，不另存图片或重复计账。
const port11=$('#harbour');
const labRuns11=Array(16).fill(0);
let pick11=0,labPage='route',labOpen=false;
const emblems11=['⛺','🪷','🍃','🌷','🧺','⛵','🎈','💐','🔥','🏮','🎁','🚩','🌌','🎆','🎂','✨'];
const limit11=['30 以内','50 以内','进位、退位','100 以内'];
const scene11=at=>'<span class="place11 p'+(at%4)+'" aria-hidden="true"></span>';
const stamp11=at=>'<span class="stamp11 round'+(at>>2)+'" aria-label="第 '+((at>>2)+1)+' 轮印章">'+emblems11[at]+'</span>';
const jump11=(key,label,arg='',cls='',extra='')=>'<button class="go11 '+cls+'" data-go="'+key+'" data-i="'+arg+'" '+extra+'>'+label+'</button>';
const guest11=q=>'<span class="icon11">'+facePair(q.g,q.other)+'</span>';
function group11(list,served=0){
  return '<div class="group11">'+list.map((q,i)=>'<span class="'+(i<served?'served11':i===served?'come11':'')+'" aria-label="'+names[q.g]+'">'+guest11(q)+'</span>').join('')+'</div>'
}
const main11=(act,title,arg='')=>jump11(act,title,arg,'green11');
function moment11(at,log){
  const flag=log.find(t=>t.flag!==undefined),mix=log.find(t=>t.portion!==undefined),first=log[0],
    money=log.find(t=>t.pay.some(p=>p.back.length)),gift=log.find(t=>t.gift!==undefined);
  if(at===15&&gift)return [(shop.fair.marks[0]?flagSvg(shop.fair.marks[0].log[2].flag):'')+giftPicture(gift.gift)+stickerPic(first.tag),Fair.gifts[gift.gift].name+'，散装 '+(gift.count-Fair.gifts[gift.gift].size)+' 个。'];
  const pair=log.find(x=>x.pay.length===2);
  if(at===3&&pair)return [pic(faces[pair.guest])+pic(faces[pair.pay[1].g]),'小兔付了 '+pair.pay[0].due+' 元，小熊自己付了 '+pair.pay[1].due+' 元。'];
  if(at===9&&first.opened)return [stickerPic(first.tag)+pic(faces[first.guest]),'打开过 '+first.opened+' 盒，第二船带走 '+Fair.sum(first.left)+' 个。'];
  if(at===4){
    const [one,two]=Fair.goods(at,log[2].kind==='chain'?shop.fair.run:0);
    return [whole()+whole(), '添 '+one.b/10+' 盒得 '+log[0].count+' 个，添 '+two.b+' 个得 '+log[1].count+' 个。']
  }
  if(at===5)return [pic(faces[first.guest])+stickerPic(first.tag),'两船一起，'+first.count+' ＋ '+Fair.sum(first.left)+' ＝ '+log[3].cash+' 个。'];
  if(at===8&&first.carry)return [whole()+pic(faces[first.guest]),'拨了 '+first.carry+' 个凑成十，车上有 '+first.count+' 个。'];
  if(at===12&&log[3].kind!=='chain')return [flagSvg(0)+flagSvg(1),'山上队 46 个，山下队 27 个，两队合起来 '+log[3].count+' 个。'];
  if(at===11&&money)return [pic(faces[money.guest]),'找回的零钱是 '+money.pay[0].back.join(' ＋ ')+' 元。'];
  if(at===7&&gift)return [giftPicture(0),'礼盒和散装，一起收了 '+gift.cash+' 元。'];
  if(first.tag)return [stickerPic(first.tag)+pic(faces[first.guest]),names[first.guest]+'先拿 '+first.count+' 个，回来拿 '+Fair.sum(first.left)+' 个。'];
  if(at===2&&mix){
    const chocolate=log[2].kind==='flavor'&&log[1].kind==='chain'&&(shop.fair.run-1)%2===1;
    return [cake11(chocolate?2:0)+cake11(1),'小狐狸的礼物，'+(chocolate?'巧克力 ':'草莓 ')+mix.portion+' 个，蓝莓 '+(mix.count-mix.portion)+' 个。']}
  if(at===14)return [pic(faces[11]),'短桌 24 个，长桌 '+(log[2].count-24)+' 个。'];
  if(mix)return [pic(faces[mix.guest]),'左边 '+mix.portion+' 个，右边 '+(mix.count-mix.portion)+' 个。'];
  if(flag)return [flagSvg(flag.flag)+flagSvg(1-flag.flag),(flag.flag?'蓝队':'红队')+'先上车，两队共 '+flag.count+' 个。'];
  return [pic(faces[first.guest]),'今天送出 '+Fair.sum(log.map(t=>t.count))+' 个蛋糕！']
}
function print11(at,log,foot=true){
  const [objects,line]=moment11(at,log);
  return '<div class="photo11">'+scene11(at)+stamp11(at)+'<div class="photoGoods">'+objects+'</div>'+(foot?'<b>'+line+'</b>':'')+'</div>'
}
function portShow(html,nav=false){
  navigateStore('harbour');
  $('#shopNav').hidden=!nav;
  $('#replayDay').hidden=true;
  port11.innerHTML=html;
  if(!shopPanel.open)shopPanel.showModal();
  shopPanel.scrollTop=0
}
function round11(round,active){
  return '<div class="rounds11">'+Fair.rounds.map((name,i)=>jump11('round','<strong>'+name+'</strong><small>'+limit11[i]+'</small>',i,
    i===round?'chosen11':'','aria-pressed="'+(i===round)+'"'+(i>active?' disabled':''))).join('')+'</div>'
}
function where11(quick=false){
  const r=pick11>>2;
  return round11(r,3)+'<div class="cards11">'+Fair.places.map((name,i)=>{
    const at=r*4+i;
    return jump11(quick?'startLab':'place',scene11(at)+'<b>'+name+'</b><small>'+Fair.titles[at]+'</small>',at,'card11'+(!quick&&at===pick11?' chosen11':''))
  }).join('')+'</div>'
}
function freeFront11(){
  portShow('<div class="paper11"><span class="overline11">集齐 16 枚章 · 店长订单簿</span><h2>今天去哪儿开店？</h2>'+
    where11()+'<div class="step11">'+main11('free','去'+Fair.places[pick11%4])+
    jump11('photo','看上次的小票')+jump11('front','回收店小记')+'</div></div>',true)
}
function fairFront(){
  const f=shop.fair,at=f.at,single=f.kind==='single',closing=shop.stage==='closing',full=f.marks.length===16,
    paused=shop.stage==='active',last=at%4===3,title=Fair.titles[at],summary=ShopPlan.totals(shop);
  const next=Fair.places[(at+1)%4];
  let hero=closing&&!replayHome&&f.kind==='road'?print11(at,shop.log):'<div class="photo11">'+scene11(at)+
    '<div class="photoGoods">'+guest11(Fair.current(shop))+'</div><b>'+Fair.places[at%4]+'</b></div>';
  let caption=closing?'送出 '+summary.count+' 个 · 收好 '+summary.cash+' 元':paused?'已接待 '+shop.log.length+' / '+(single?1:4)+' 次':Fair.current(shop).lines[0];
  let steps=main11('resume',paused?'继续招待':single?'我来试试':'开门迎客'),secondary='';
  if(replayHome){
    if(closing)steps=main11('again',single?'再试一次':'换一组');
    steps+=jump11('home',single?'合上小票':'回原店');
    const original=replayHome.shop.fair.marks[at].log;
    if(single){
      const row=original[shop.slot];
      const before=shortReceipt11(row);
      secondary='<div class="oldSlip11">原票 · '+before+(closing?'<br>这次 · '+shortReceipt11(shop.log[0]):'')+'</div>';
      hero=print11(at,original)
    }else secondary='<small>练习单独记，原店等你回来。</small>'
  }else{
    if(closing){
      if(full){
        steps=main11('pick','自由经营')+jump11('photo','看看小票');
        secondary=f.kind==='road'?'得到店长订单簿！':'想再来一单吗？'
      }else{
        const stars=ShopPlan.choices(shop);
        steps=main11('next','去'+next)+jump11('star',cake11(shop.star)+'换招牌',stars.includes(shop.star)?stars[1-stars.indexOf(shop.star)]:stars[0],'swapStar11');
        secondary=last?'得到'+Fair.rewards[at>>2]+'！':'已集 '+f.marks.length+' / 16 枚章'
      }
    }
    steps+=jump11('book','纪念册');
    secondary='<div class="award11">'+secondary+'</div>'+jump11('prize',stickerPic('star')+(shop.exam?.best===100?'完美通关':'通关卷')+' ›','','exam11')
  }
  const heading=replayHome?(single?'换个办法':'换题再玩'):f.kind==='free'?'自由经营':'第 '+((at>>2)+1)+' 轮 · '+Fair.rounds[at>>2];
  portShow('<div class="visit11">'+hero+'<div class="paper11"><span class="overline11">'+heading+'</span><h2>'+
    (closing?replayHome?'试好啦！':f.kind==='free'?'收店啦！':last?'这一轮完成啦！':'盖上印章啦！':title)+'</h2>'+
    (closing?'':group11(Fair.layout(shop),shop.log.length))+'<p>'+caption+'</p>'+secondary+'<div class="step11">'+steps+'</div></div></div>',!replayHome);
  if(closing&&f.kind==='road'&&!full){
    port11.dataset.star=shop.star;
    if(last){
      const line=['一队添两盒，一队添两个！','28 人，又来 5 个朋友！','两队上山，来帮我分一分！'][at>>2];
      port11.querySelector('.award11').insertAdjacentHTML('afterend','<small>'+line+'</small>')
    }
  }
}
function enter11(){
  if(!inShop())switchMode('shop');
  if(shop.stage==='opening')shop.stage='active';
  markMode();shopPanel.close();rememberSoon()
}
function openStop11(at,free){
  if(replayHome||shop.stage!=='closing'||!Fair.is(shop))return;
  if(!inShop())switchMode('shop');
  if(free){
    if(shop.fair.marks.length!==16)return;
    shop.day++;Fair.begin(shop,at,'free',1+shop.fair.runs[at]);
  }else{
    if(shop.fair.marks.length!==at||at>=16)return;
    shop.day++;shop.star=+port11.dataset.star;Fair.begin(shop,at)
  }
  startVisit();enter11()
}
function shortReceipt11(x){
  const detail=x.tag?stickers[x.tag].name+' · 留 '+Fair.sum(x.left)+' 个':x.gift!==undefined?Fair.gifts[x.gift].name+' · '+x.count+' 个':
    x.portion!==undefined?x.portion+' 个和 '+(x.count-x.portion)+' 个':x.flag!==undefined?(x.flag?'蓝':'红')+'队先 · '+x.count+' 个':
    x.pay.some(p=>p.back.length)?'找回 '+x.pay.flatMap(p=>p.back).join(' ＋ ')+' 元':x.count+' 个';
  return names[x.guest]+' · '+detail
}
function marketTicket11(x){
  const details=x.tag?'先取 '+x.count+' 个 · 留 '+Fair.sum(x.left)+' 个':x.kind==='return'?'再取 '+x.count+' 个 · 两趟一起收':
    x.gift!==undefined?Fair.gifts[x.gift].name+' · 共 '+x.count+' 个':x.count+' 个';
  return '<div class="slip11">'+pic(faces[x.guest])+'<div>'+names[x.guest]+' · '+details+
    '<small>'+(x.pay.length?x.pay.map(p=>names[p.g]+'付 '+p.bills.join('＋')+(p.extra?'，补 '+p.extra:p.back.length?'，找 '+p.back.join('＋'):'')+' 元').join(' · '):stickers[x.tag].name+'贴纸 · 下趟一起结账')+'</small></div><b>'+(x.cash?x.cash+' 元':'留货')+'</b></div>'
}
function showPhoto11(at,current=false){
  const record=shop.fair?.marks[at];if(!record)return;
  const log=current?shop.log:record.log,practice=current&&shop.fair.kind==='free';
  const n=mainSlip11(at);
  portShow('<div class="visit11">'+print11(at,log)+'<div class="paper11"><span class="overline11">'+(practice?'上次营业':Fair.label(at))+
    '</span><h2>'+Fair.titles[at]+'</h2><div class="slips11">'+log.map(marketTicket11).join('')+'</div>'+
    '<div class="step11">'+(practice?'':main11('repeat','换题再玩',at)+jump11('one',names[log[n].guest]+' · 换个办法',at))+
    jump11(current?'front':'pages',current?'回到店里':'回纪念册',at>>2)+'</div></div></div>')
}
const mainSlip11=at=>[2,0,2,1,2,0,1,2,3,0,0,1,0,0,2,2][at];
function renderMarketBook(r=shop.fair?.at>>2){
  const f=shop.fair,marks=f?.marks||[],past=f?.past??Math.max(0,shop.day-8+Number(shop.stage==='closing'));
  const old=$('#oldMarks');old.hidden=!past;
  if(past)old.innerHTML='<details><summary>以前去过的市集 · '+past+' 枚旧章</summary><p>'+
    Math.floor(past/4)+' 轮，另 '+(past%4)+' 站</p>'+(f?.legacy||shop.history).filter(row=>row.day>=8&&row.day<8+past).map(x=>'<div>第 '+(x.day-7)+' 站 · '+Fair.places[(x.day-8)%4]+' · 送出 '+x.count+' 个</div>').join('')+'</details>';
  $('#marketBook').innerHTML='<div class="overline11">市集纪念册 · '+marks.length+' / 16 枚章</div>'+
    round11(r,Math.min(3,marks.length>>2))+'<div class="cards11">'+Fair.places.map((name,i)=>{
      const at=r*4+i,m=marks[at],now=at===marks.length;
      return jump11(m?'memory':'front',scene11(at)+(m?stamp11(at):'')+'<b>'+name+'</b><small>'+
        (m?'看那天':now?'下一站':'第 '+(i+1)+' 站')+'</small>',at,'card11'+(now?' chosen11':''),m||now?'':'disabled')
    }).join('')+'</div>'
}
function practice11(at,single=false){
  if(!replayHome){
    remember();if(!saving||interrupted||!storageOK){openFamily();return}
    replayHome=JSON.parse(JSON.stringify(progressData()))
  }
  const home=replayHome.shop,mark=home.fair.marks[at];
  const run=single?0:++home.fair.replays[at];
  const s={...ShopPlan.fresh(home.seed),day:8+at,star:mark.star};
  Fair.begin(s,at,single?'single':'replay',run,single?mainSlip11(at):0);
  const desk=firstDesk(s);
  if(!single&&at===2&&Fair.current({...s,slot:2}).blue)s.fair.oldPortion=mark.log[2].portion;
  restore({...replayHome,replay:{version:2,shop:s,desks:{shop:desk},mode:'shop',slips:[],music:state.music}});
  markMode();remember();showFront()
}
function launchLab(){
  mode='shop';saving=false;shop=ShopPlan.fresh();startVisit();labPicker()
}
function labPicker(){
  const main=labPage==='days';
  const buttons=[['route','四轮市集'],['remix','重玩新单'],['days','八天开店']].map(([v,name])=>jump11('tab',name,v,labPage===v?'chosen11':'')).join('');
  portShow('<div class="paper11"><span class="overline11">v1.1 · 选关试玩 · 不保存</span><h2>今天去哪儿？</h2><div class="step11 tabs11">'+buttons+'</div>'+
    (main?'<div class="cards11 days11">'+ShopPlan.tasks.map((t,i)=>jump11('day',pic(faces[ShopPlan.today({...ShopPlan.fresh(1),day:i}).list[0][0]])+
    '<small>第 '+(i+1)+' 天</small><b>'+t.name+'</b>',i,'card11')).join('')+'</div>':where11(true))+
    '<div class="step11">'+(labOpen?main11('continueLab','继续刚才这一单'):'')+jump11('exitLab','回到小店')+'</div></div>')
}
function labSelect(at,main){
  cancel11();shop=ShopPlan.fresh();shop.day=main?at:8+at;shop.star=at%Math.min(9,shop.day+3);
  if(!main){
    pick11=at;
    const practice=labPage==='remix';Fair.begin(shop,at,practice?'replay':'road',practice?++labRuns11[at]:0)
  }
  mode='shop';shop.stage='active';pending=null;slips.length=0;desks.clear();labOpen=true;
  startVisit();shopPanel.close()
}
function labEnd(){
  labOpen=false;const t=ShopPlan.totals(shop);
  portShow('<div class="paper11"><span class="overline11">选关试玩 · 不记录进度</span><h2>'+ShopPlan.today(shop).name+' · 收店啦！</h2>'+
    (atFair()?print11(shop.fair.at,shop.log):group11(ShopPlan.today(shop).list.map(([g])=>({g})),shop.log.length))+
    '<p>今天送出 '+t.count+' 个蛋糕'+(t.cash?'，收好 '+t.cash+' 元':'')+'。</p><div class="step11">'+main11('chooseLab','再选一场')+'</div></div>')
}
function travel11(e){
  const b=e.target.closest('button[data-go]');if(!b||b.disabled)return;
  const act=b.dataset.go,i=+b.dataset.i;
  if(LAB){
    if(act==='tab')labPage=b.dataset.i;
    if(act==='continueLab'){shopPanel.close();return}
    if(act==='round')pick11=i*4+pick11%4;
    if(act==='startLab'||act==='day'){labSelect(i,act==='day');return}
    if(act==='exitLab'){location.href='./index.html';return}
    labPicker();return
  }
  const f=shop.fair;
  if(shopPanel.dataset.page==='diary'){
    if(act==='round')renderMarketBook(i);
    else if(act==='memory')showPhoto11(i);
    else if(act==='front')showFront();
    return
  }
  switch(act){
    case 'resume':enter11();break;
    case 'book':showCalendar();break;
    case 'pages':showCalendar();renderMarketBook(i);break;
    case 'front':showFront();break;
    case 'prize':awardOnFront(false);showPrize();break;
    case 'star':{
      port11.dataset.star=i;
      b.innerHTML=cake11(i)+'换招牌';
      b.dataset.i=(i+1)%9;break
    }
    case 'next':openStop11(f.at+1,false);break;
    case 'pick':pick11=f.at;freeFront11();break;
    case 'round':pick11=i*4+pick11%4;freeFront11();break;
    case 'place':pick11=i;freeFront11();break;
    case 'free':openStop11(pick11,true);break;
    case 'photo':showPhoto11(f.at,true);break;
    case 'repeat':case 'one':practice11(i,act==='one');break;
    case 'again':practice11(f.at,f.kind==='single');break;
    case 'home':{
      const memory=f.kind==='single',at=f.at;leaveReplay();
      if(memory)showPhoto11(at);break
    }
  }
}
port11.addEventListener('click',travel11);
$('#marketBook').addEventListener('click',travel11);
function marketLetter11(){
  const el=$('#nextTip');
  el.innerHTML='<button type="button" class="letter11">'+pic(faces[9])+'选个招牌，去露营餐车！'+flagSvg(0)+' ›</button>';
  el.firstElementChild.onclick=()=>{
    portShow('<div class="visit11"><div class="photo11">'+scene11(0)+'<div class="photoGoods">'+pic(faces[9])+'</div><b>小浣熊的邀请</b></div><div class="paper11"><h2>我们要去露营啦！</h2><p>能把餐车开来吗？</p>'+
      group11(Fair.goods(0))+'<div class="step11">'+main11('front','回去选招牌')+'</div></div></div>')
  }
}
