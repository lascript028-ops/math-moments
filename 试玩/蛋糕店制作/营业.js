'use strict';
const shopPanel=$('#shop');
let shop=ShopPlan.fresh();
const dayLabel=()=>shop.day<8?'第 '+(shop.day+1)+' 天':'市集 '+(shop.day-7);
const counter=$('#counter');
function markMode(){
  try{history.replaceState(null,'','#'+mode)}catch{}
}
function decorate(){
  const home=inShop(),cap=home?ShopPlan.limit(shop):9;
  board.classList.toggle('career',home);
  board.classList.toggle('gold',home&&shop.day>=8);
  board.classList.toggle('ribbonBox',home&&shop.day>=2);
  const tag=$('#name');
  tag.innerHTML=home?'<strong>'+dayLabel()+'</strong><span>'+ShopPlan.today(shop).name+'</span>':'我的小店';
  tag.setAttribute('aria-label',(home?dayLabel()+'，'+ShopPlan.today(shop).name+'，':'')+'查看我的小店');
  all('.flavour').forEach((b,i)=>{
    b.disabled=i>=cap;
    b.classList.toggle('locked',i>=cap);
    b.classList.toggle('special',home&&i===shop.star);
    b.dataset.opens='第 '+(i-1)+' 天';
    b.setAttribute('aria-label',i>=cap?flavours[i]+'，'+b.dataset.opens+'上架':'装一个'+flavours[i]+'蛋糕')
  });
  progress()
}
function progress(){
  const tag=$('#name');
  tag.querySelector('.pips')?.remove();
  if(!inShop())return;
  const day=ShopPlan.today(shop);
  const box=document.createElement('span');
  box.className='pips';
  box.innerHTML=day.list.map((_,i)=>'<i class="'+(i<shop.log.length?'served':i===shop.slot?'here':'')+'"></i>').join('');
  box.setAttribute('aria-label','已接待 '+shop.log.length+' / '+day.list.length+' 次');
  tag.append(box)
}
function startVisit(){
  const {q,guest:g}=ShopPlan.mission(shop,pending);
  guest=g;
  if(q.kind==='collect')pending=null;
  begin(q);
  if(q.amend)speak('先按原单装好，客人还要确认哦。');
  if(q.swap)speak('先搭一份，两种口味都要有。');
  if(q.pay&&q.kind==='add')speak('每个 1 元，装好再算一共多少钱。')
}
function secondStep(q){
  const current=counts.slice();
  if(q.swapAgain){
    previous.push(current);begin(q,true);
    speak('总数不变，换一种搭配再送出。');return
  }
  begin(q);
  if(q.subtotal){
    counts=current;draw();speak('比对啦！留着这两盒，算算一共几个。')
  }else speak('等一下！'+changeText()+'，其他不变。');
  cat(true)
}
const stories=[
  ['谢谢！野餐布上的点心够啦！','我去叫小兔一起野餐啦！'],
  ['花茶泡好啦，就等这盒蛋糕！','我给朋友留了花园里最好的座位。','好喜欢这个新搭配！'],
  ['大盒给哥哥，小盒给我。','这回两盒没有弄反！','谢谢你算得这么仔细！'],
  ['多来的朋友也有点心啦！','这样刚刚好，一点也不浪费。','这份新单和客人名单对上啦！'],
  ['剩下的我晚点来拿。','我去池塘边等小鸭！','谢谢你帮我留好，一个都没少！','大家都到齐啦！'],
  ['花篮满啦，真好看！','三种口味都齐了！','多带两个去春游！','谢谢你配好最后一篮！']
];
function saleMessage(){
  const plan=ShopPlan.today(shop);
  if(!usesBasket(order))speak(stories[shop.day]?.[shop.slot]||'谢谢店长！'+plan.scene+'的点心有啦！');
  if(order.swapAgain)speak('两种搭配一样多！我就要这一份。');
  if(order.pay){
    $('#split').textContent='找零 '+order.pay+' − '+order.total+' ＝ '+(order.pay-order.total)+' 元';
    speak(['零钱正好，谢谢小店长！','这几张钱合起来刚刚好。','钱和蛋糕都收好啦！'][shop.slot%3])
  }
  progress();
  $('#next').textContent=ShopPlan.last(shop)?'收店啦':pending&&plan.list[shop.slot+1][0]===pending.guest?'回来取货':'下一位客人';
  if(ShopPlan.last(shop))speak(shop.day===7?'庆典开场啦，去领金爪招牌吧！':shop.day===1?'搭配换了，总数没变！收店吧。':shop.day===4?'口味和数量都对啦，收店吧！':'今天都送好啦，去看看收获吧！')
}
function nextVisit(){
  if(!done||shopPanel.open||note.open)return;
  if(ShopPlan.last(shop)){
    ShopPlan.close(shop);openShop()
  }else{
    shop.slot++;startVisit()
  }
  rememberSoon()
}
function navigateStore(id){
  for(const key of ['front','diary','family'])$('#'+key).hidden=key!==id;
  $('#shopNav').hidden=id!=='front';
  shopPanel.dataset.page=id;
  shopPanel.scrollTop=0
}
function showFront(){
  navigateStore('front');
  const p=ShopPlan.today(shop),closed=shop.stage==='closing',final=closed&&shop.day===7;
  const paused=shop.stage==='active';
  const next=ShopPlan.today({...shop,day:shop.day+1});
  const result=ShopPlan.totals(shop);
  $('#dayHeading').textContent=dayLabel()+'  ·  '+(closed?'收店小记':paused?'营业中':'准备开店');
  $('#headline').textContent=final?'金爪小店长':closed?'今天辛苦啦！':p.name;
  $('#brief').textContent=closed?'接待 '+shop.log.length+' 次，送出 '+result.count+' 个蛋糕'+(result.cash?'，收了 '+result.cash+' 元。':'。'):p.goal;
  const v=$('#visits');
  v.classList.toggle('gifts',closed);
  v.innerHTML=closed?'<span class="prize">'+pic(shop.day<6?cakes[shop.day+3]:'paw')+'<span>'+
    (shop.day<6?flavours[shop.day+3]+'上架 · ':'')+'获得'+p.gift+'</span></span>':
    p.list.map(([g],i)=>'<span class="'+(i<shop.log.length?'ready':i===shop.slot?'arriving':'')+'" aria-label="'+names[g]+(i<shop.log.length?'已招待':'')+'">'+pic(faces[g])+'</span>').join('');
  const end=final?'选个招牌，去第一站「'+next.name+'」！':
    shop.day>=8?((shop.day-7)%4===0?'四枚集齐！下一轮去':'下一站 · ')+next.name+'，选个招牌吧。':
    '明天 · '+next.name+'，选个招牌吧。';
  $('#nextTip').textContent=closed?end:paused?'已接待 '+shop.log.length+' / '+p.list.length+' 次'+(pending?' · '+names[pending.guest]+'还有蛋糕在店里':' · '+flavours[shop.star]+'是招牌'):p.note;
  const start=$('#startButtons');
  start.innerHTML=closed?ShopPlan.choices(shop).map(k=>'<button data-star="'+k+'" class="pickStar" style="'+paint(k)+'">'+pic(cakes[k])+'<span>'+flavours[k]+'<small>做招牌</small></span></button>').join(''):
    '<button class="action" id="startDay">'+(paused?'继续营业':'开门迎客')+'</button>';
  if(closed){
    start.insertAdjacentHTML('beforeend','<button id="restDay">休息一下</button>')
  }
  shopPanel.classList.toggle('finished',closed);
  $('#shopSign').textContent=shop.day>=8||final?'金爪蛋糕店':'猫咪蛋糕店';
  $('#startDay')?.focus({preventScroll:true})
}
function openShop(){
  cancelDrag();clearMark();totalInput.blur();
  if(note.open)note.close();
  if(!shopPanel.open)shopPanel.showModal();
  showFront()
}
function showCalendar(){
  navigateStore('diary');
  const book=$('#marketBook');
  book.hidden=shop.day<8&&!(shop.day===7&&shop.stage==='closing');
  if(!book.hidden){
    const start=8+4*Math.floor(Math.max(0,shop.day-8)/4);
    const stamps=Math.max(0,shop.day-start+Number(shop.stage==='closing'));
    book.innerHTML='市集第 '+(1+(start-8)/4)+' 轮 · 已集 '+stamps+' / 4 枚印章'+
      '<div class="stops">'+Array.from({length:4},(_,i)=>{
        const name=ShopPlan.today({...shop,day:start+i}).name;
        const current=i===stamps;
        const label=i<stamps?'✓ 已集章':current?(shop.stage==='active'?'营业中':'下一站'):'第 '+(i+1)+' 站';
        return '<div class="stop '+(i<stamps?'stamped':current?'current':'')+'">'+name+'<small>'+label+'</small></div>'
      }).join('')+'</div>'
  }
  $('#calendar').innerHTML=ShopPlan.tasks.map((t,i)=>{
    const row=shop.history.find(r=>r.day===i);
    return '<div class="pageDay '+(row?'pastDay':i===shop.day?'today':'')+'">'+
      '<strong>'+(i+1)+'</strong><span>'+t.name+'<small>'+(row?'送出 '+row.count+' 个':i===shop.day?'今天 · '+shop.log.length+'/'+t.list.length:t.gift)+'</small></span>'+
      (row?' <b>✓</b>':'')+'</div>'
  }).join('');
  $('#stats').textContent='共接待 '+shop.visits+' 次  ·  送出 '+shop.delivered+' 个蛋糕'+(shop.sales?'  ·  收银 '+shop.sales+' 元':'')
}
$('#name').onclick=openShop;
$('#returnShop').onclick=openShop;
$('#diaryButton').onclick=showCalendar;
$('#diaryBack').onclick=showFront;
$('#freeButton').onclick=()=>{
  shopPanel.close();$('#choose').click()
};
$('#startButtons').onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.id==='restDay'){showCalendar();$('#stats').textContent+=storageOK?'。已自动保存，下次再选招牌。':'。请在家庭设置导出进度。';return}
  if(b.dataset.star!==undefined){
    // 先回到原柜台，再推进日期。单练中的半单仍在。
    if(!inShop())switchMode('shop');
    if(!ShopPlan.next(shop,Number(b.dataset.star)))return;
    pending=null;startVisit();markMode();showFront();rememberSoon();return
  }else{
    if(!inShop())switchMode('shop');
    if(shop.stage==='opening')shop.stage='active'
  }
  markMode();shopPanel.close();rememberSoon()
};
shopPanel.addEventListener('cancel',e=>{
  if(shopPanel.dataset.page!=='front'){e.preventDefault();showFront();return}
  if(inShop()&&shop.stage!=='active')e.preventDefault()
});
note.addEventListener('close',()=>{
  if(!shopPanel.open&&!note.open&&inShop()&&shop.stage!=='active')openShop()
});
// 小店里每个蛋糕 1 元。选 1、2、5、10 元的零钱，各种正确组合都收。
function openCash(coins){
  tender=coins;cancelDrag();clearMark();totalInput.blur();
  counter.classList.add('takingCash');$('#cashier').hidden=false;
  $('#buyer').textContent=names[guest]+'递来 '+order.pay+' 元';
  $('#req').innerHTML='<div class="ticket">'+order.flavors.map(k=>pic(cakes[k])).join('')+'一共 <b>'+order.total+'</b> 个蛋糕</div>';
  $('#cashLine').textContent='应收 '+order.total+' 元';
  $('#cashBill').textContent='收到 '+order.pay+' 元';
  $('#due').textContent=order.pay+' − '+order.total+' ＝ ?';
  renderCoins();speak('点下面的钱，放好要找给客人的零钱。')
}
function renderCoins(){
  const tray=$('#moneyTray');
  tray.innerHTML=tender.length?tender.map((n,i)=>'<button data-at="'+i+'" data-yuan="'+n+'" aria-label="拿回第 '+(i+1)+' 张，'+n+' 元">'+n+'<small> 元</small></button>').join(''):'<span>把要找的零钱放在这里</span>';
  $('#undoMoney').disabled=!tender.length;
  rememberSoon()
}
function cashHint(){
  speak('从 '+order.total+' 数到 '+order.pay+'，中间还差多少元？')
}
$('#bank').onclick=e=>{
  const b=e.target.closest('[data-money]');
  if(!b||!tender||done)return;
  if(tender.length>=16){speak('试试把几张小的换成一张大的。');return}
  tender.push(+b.dataset.money);renderCoins();speak('点盘里的钱可以拿回来。')
};
$('#moneyTray').onclick=e=>{
  const b=e.target.closest('[data-at]');
  if(!b||!tender)return;
  tender.splice(+b.dataset.at,1);renderCoins();speak('少放了一张，再数数看。')
};
$('#undoMoney').onclick=()=>{if(tender?.length){tender.pop();renderCoins()}};
function payOut(){
  if(!tender||done||note.open||shopPanel.open)return;
  const change=Bakery.sum(tender),due=order.pay-order.total;
  if(due!==change){
    speak(!change?'先把零钱放进盘里。':change>due?'找多了，拿回一点吧。':'还差一点，数一数再添上。',true);cat(true);return
  }
  const receipt=Bakery.check(order,counts,answer,previous,sign);
  if(receipt.error)return;
  renderOrder();
  finishSale(receipt)
}
$('#payOut').onclick=payOut;
