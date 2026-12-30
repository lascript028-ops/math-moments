'use strict';
const shopPanel=$('#shop');
let shop=ShopPlan.fresh();
const dayLabel=()=>Fair.is(shop)?('第 '+(1+(shop.fair.at>>2))+' 轮'):shop.day<8?'第 '+(shop.day+1)+' 天':'市集 '+(shop.day-7);
function markMode(){
  try{history.replaceState(null,'','#'+mode)}catch{}
}
function decorate(){
  const home=inShop();
  board.classList.toggle('career',home);
  board.classList.toggle('gold',home&&shop.day>=8);
  board.classList.toggle('ribbonBox',home&&shop.day>=2);
  $('#choose').textContent=LAB?'选关':replayHome?'回原店':'订单簿';
  const tag=$('#name');
  tag.innerHTML=home?'<strong>'+(replayHome?'再玩':dayLabel())+'</strong><span>'+ShopPlan.today(shop).name+'</span>':'我的小店';
  tag.setAttribute('aria-label',(home?dayLabel()+'，'+ShopPlan.today(shop).name+'，':'')+'查看我的小店');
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
  if(atFair()){startFair(firstDesk(shop));return}
  const {q,guest:g}=ShopPlan.mission(shop,pending);
  guest=g;
  if(q.kind==='collect')pending=null;
  begin(q);showTalk()
}
const stories=[
  ['谢谢！野餐布上的点心够啦！','我去叫小兔一起野餐啦！'],
  ['花茶泡好啦，就等这盒蛋糕！','我给朋友留了花园里最好的座位。','好喜欢这个新搭配！'],
  ['大盒给哥哥，小盒给我。','这回两盒没有弄反！','谢谢你算得这么仔细！'],
  ['多来的朋友也有点心啦！','这样刚刚好，一点也不浪费。','这份新单和客人名单对上啦！'],
  ['剩下的我晚点来拿。','我去池塘边等小鸭！','谢谢你帮我留好，一个都没少！','大家都到齐啦！'],
  ['花篮满啦，真好看！','三种口味都齐了！','谢谢！春游的点心够了。','谢谢你配好最后一篮！']
];
const dayEnding=['小兔和小熊的野餐开始啦！','','朋友们都收到礼物啦！','生日蜡烛点起来啦！',
  '池塘边的小伙伴都到齐啦！','花篮装好，去春游啦！','收好零钱，明天去庆典！','庆典开场啦，去领金爪招牌吧！'];
function saleMessage(){
  const plan=ShopPlan.today(shop);
  if(!usesBasket(order))speak(stories[shop.day]?.[shop.slot]||'谢谢店长！'+plan.scene+'的点心有啦！');
  if(order.swapAgain)speak(order.more!==undefined?flavor(order.more)+'多了'+(order.moreBy?' '+order.moreBy+' 个':'')+'，总数还是 '+order.total+' 个！':'两种搭配一样多！我就要这一份。');
  if(order.fillBox)speak('正好 '+order.total+' 个！谢谢你帮我配齐。');
  if(order.pay&&shop.edition===3)speak('收好 '+order.total+' 元。谢谢你！');
  else if(order.pay&&!order.swapAgain){
    speak(order.kind==='collect'?'两趟共 '+order.total+' 元，一次付清！':
      order.kind==='change'?'按新单收了 '+order.total+' 元。':order.compared?'两盒一起，收了 '+order.total+' 元。':
      order.kind==='missing'?'三种口味齐啦，钱也找对了！':'收好 '+order.total+' 元，零钱给客人。')
  }
  progress();
  $('#next').textContent=ShopPlan.last(shop)?'收店啦':pending&&plan.list[shop.slot+1][0]===pending.guest?'回来取货':'下一位客人';
  if(ShopPlan.last(shop)&&dayEnding[shop.day])speak(dayEnding[shop.day])
}
function nextVisit(){
  if(!done||shopPanel.open||note.open)return;
  if(ShopPlan.last(shop)){
    if(LAB){labEnd();return}
    const closed=ShopPlan.close(shop);
    openShop();
    if(closed&&directFinish())counterSound('seal')
  }else{
    shop.slot++;startVisit()
  }
  rememberSoon()
}
function navigateStore(id){
  for(const key of ['front','diary','family','harbour'])$('#'+key).hidden=key!==id;
  $('#shopNav').hidden=id!=='front';
  shopPanel.dataset.page=id;
  shopPanel.scrollTop=0
}
function showFront(){
  if(LAB){labPicker();return}
  if(Fair.is(shop)){fairFront();return}
  navigateStore('front');
  const p=ShopPlan.today(shop),closed=shop.stage==='closing',final=closed&&shop.day===7;
  const paused=shop.stage==='active';
  $('#replayDay').hidden=!!replayHome||!closed||shop.day>=8;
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
    shop.day>=8?'新旅程 · 去露营餐车！选个招牌吧。':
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
  if(replayHome){
    $('#shopNav').hidden=true;
    $('#dayHeading').textContent='再玩 · '+dayLabel();
    $('#headline').textContent=p.name;
    $('#shopSign').textContent='再玩一天';
    $('#visits').classList.remove('gifts');
    if(closed)$('#visits').innerHTML='<span class="prize">'+pic('paw')+'这批订单完成啦！</span>';
    $('#nextTip').textContent=paused?'回原店会结束这次练习。':'练习不改变原店的收入和进度。';
    start.innerHTML=(closed?'<button class="action" id="againDay">换一组</button>':
      '<button class="action" id="startDay">'+(paused?'继续玩':'开始练习')+'</button>')+
      '<button id="leaveDay">回原店</button>'
  }
  if(closed&&shop.day>=8&&!replayHome)marketLetter11();
  awardOnFront(final);
  $('#startDay')?.focus({preventScroll:true})
}
function openShop(){
  cancel11();cancelSlide();cancelDrag();clearMark();totalInput.blur();
  if(note.open)note.close();
  if(!shopPanel.open)shopPanel.showModal();
  showFront()
}
function showCalendar(){
  if(LAB){labPicker();return}
  navigateStore('diary');
  const book=$('#marketBook');
  book.hidden=shop.day<8&&!(shop.day===7&&shop.stage==='closing');
  if(!book.hidden)renderMarketBook();
  else $('#oldMarks').hidden=true;
  $('#calendar').innerHTML=ShopPlan.tasks.map((t,i)=>{
    const row=shop.history.find(r=>r.day===i);
    const tag=row?'button':'div';
    return '<'+tag+(row?' data-replay="'+i+'"':'')+' class="pageDay '+(row?'pastDay':i===shop.day?'today':'')+'">'+
      '<strong>'+(i+1)+'</strong><span>'+t.name+'<small>'+(row?'送出 '+row.count+' 个':i===shop.day?'今天 · '+shop.log.length+'/'+t.list.length:t.gift)+'</small></span>'+
      (row?' <b>再玩</b>':'')+'</'+tag+'>'
  }).join('');
  $('#stats').textContent='共接待 '+shop.visits+' 次  ·  送出 '+shop.delivered+' 个蛋糕'+(shop.sales?'  ·  收银 '+shop.sales+' 元':'')
}
$('#calendar').onclick=e=>{
  const b=e.target.closest('[data-replay]');if(b)playDay(+b.dataset.replay)
};
$('#name').onclick=openShop;
$('#returnShop').onclick=openShop;
$('#diaryButton').onclick=showCalendar;
$('#replayDay').onclick=()=>playDay(shop.day);
$('#diaryBack').onclick=showFront;
$('#freeButton').onclick=()=>{
  shopPanel.close();$('#choose').click()
};
$('#startButtons').onclick=e=>{
  if(LAB)return;
  const b=e.target.closest('button');
  if(!b)return;
  if(b.id==='leaveDay'){leaveReplay();return}
  if(b.id==='againDay'){playDay(shop.day);return}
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
  if(LAB){e.preventDefault();if(shop.stage==='active'&&!done)shopPanel.close();else labPicker();return}
  if(shopPanel.dataset.page==='harbour'){e.preventDefault();if(inShop()&&shop.stage==='active')shopPanel.close();else showFront();return}
  if(shopPanel.dataset.page==='score'){e.preventDefault();backToPrize();return}
  if(shopPanel.dataset.page==='prize'){e.preventDefault();leavePrize();return}
  if(shopPanel.dataset.page!=='front'){e.preventDefault();showFront();return}
  if(inShop()&&shop.stage!=='active')e.preventDefault()
});
note.addEventListener('close',()=>{
  if(!shopPanel.open&&!note.open&&inShop()&&shop.stage!=='active')openShop()
});
// 小店里每个蛋糕 1 元。选 1、2、5、10 元的零钱，各种正确组合都收。
function openCash(coins,money){
  if(inShop()&&shop.edition===3){openNewCash(money);return}
  tender=coins;cancelDrag();clearMark();totalInput.blur();
  showPhase('cash');
  $('#due').innerHTML='<span><small>收到</small>'+order.pay+'</span> − <span><small>应收</small>'+order.total+'</span> ＝ <span><small>找回</small>?</span>';
  // 第一次收银就看见十格，其后自己选择。算错时在原来的钱上接着数。
  setCounting(shop.day===6&&shop.slot===0);
  speak('点钱放进盘里，再交给客人。');renderCoins();focusTask()
}
function renderCoins(before){
  const tray=$('#moneyTray');
  tray.innerHTML=tender.length?tender.map((n,i)=>'<button data-at="'+i+'" data-yuan="'+n+'" aria-label="拿回第 '+(i+1)+' 张，'+n+' 元">'+n+'<small> 元</small></button>').join(''):'<span>点一下，或把零钱拖到这里</span>';
  const amount=Bakery.sum(tender),last=tender.at(-1);
  const part=tender.length>=2?((amount-last)+' ＋ '+last+' ＝ '):'已放 ';
  $('#moneyHead').innerHTML='零钱盘 · '+part+'<b>'+amount+' 元</b>';
  $('#undoMoney').disabled=!tender.length;
  if(!$('#countOn').hidden)drawCountOn(before);
  rememberSoon()
}
function setCounting(active){
  $('#countOn').hidden=!active;
  $('#countWith').setAttribute('aria-expanded',active);
  $('#countWith').textContent=active?'收起':'接着数'
}
function drawCountOn(before){
  const n=Bakery.sum(tender),sum=order.total+n,base=order.pay-10;
  const spots=Array.from({length:10},(_,i)=>{
    const amount=base+i+1;
    const label=amount===order.pay||amount>=order.total&&amount<=sum?amount:'';
    return '<i class="'+(amount<=order.total?'price':amount<=sum?'returned':'gap')+'">'+label+'</i>'
  }).join('');
  $('#countOn').innerHTML='<span>'+base+'</span><div>'+spots+'</div>';
  $('#countOn').classList.toggle('over',sum>order.pay);
  if(n>before){
    const added=Array.from($('#countOn').querySelectorAll('.returned')).slice(before);
    added.forEach((spot,i)=>animateCue(spot,[{transform:'scale(.74)',opacity:.25},{transform:'scale(1.12)',opacity:1,offset:.6},{transform:'none'}],185,45*i))
  }
  if(sum===order.pay)speak('正好凑到 '+sum+' 元了！');
  else if(sum>order.pay)speak('超过 '+order.pay+' 元了，拿回一点。',true);
  else speak(n?order.total+' ＋ '+n+' ＝ '+sum+'，还差几元？':'从 '+sum+' 数到 '+order.pay+'，还差几元？')
}
function cashHint(){
  if(phase!=='cash'||busy())return;
  setCounting($('#countOn').hidden);
  if($('#countOn').hidden)speak('点盘里的钱可以拿回来。');
  else drawCountOn()
}
$('#countWith').onclick=cashHint;
function changeCash(d){
  if(!tender||done||busy()||phase!=='cash')return;
  const bank=$('[data-money="'+d.coin+'"]'),adding=d.from==='bank',before=Bakery.sum(tender);
  const from=d.end?.width?d.end:itemRect(adding?bank:$('#moneyTray [data-at="'+d.at+'"]'));
  if(adding){
    if(tender.length>=16){speak('试试把几张小的换成一张大的。');return}
    if(Bakery.sum(tender)+d.coin>order.pay){
      speak('零钱比收到的钱还多，拿回一些吧。',true);return
    }
    tender.push(d.coin);speak('点盘里的钱可以拿回来。')
  }else{
    if(tender[d.at]!==d.coin)return;
    tender.splice(d.at,1);speak('拿回一张了，再数数看。')
  }
  clearFlights();
  renderCoins(before);
  passItem(from,adding?$('#moneyTray button:last-child'):bank,0,'bill');
  counterSound(adding?'coin':'putBack')
}
function cashSource(el){
  return el.dataset.money?{from:'bank',coin:+el.dataset.money}:
    {from:'moneyTray',coin:+el.dataset.yuan,at:+el.dataset.at}
}
movable($('#cashDesk'),'[data-money],[data-at]',{
  read:cashSource,tap:changeCash,drop:changeCash,target:'#bank,#moneyTray',
  accepts:(d,dest)=>dest.id===(d.from==='bank'?'moneyTray':'bank'),
  draw(g,d){
    const style=getComputedStyle(d.el),rect=d.el.getBoundingClientRect();
    g.classList.add('cashGhost');g.textContent=d.coin+' 元';
    Object.assign(g.style,{background:style.backgroundColor,color:style.color,fontSize:Math.max(19,rect.width*.25)+'px',width:Math.max(71,rect.width)+'px'})
  }
});
$('#undoMoney').onclick=()=>{if(tender?.length)changeCash({from:'moneyTray',at:tender.length-1,coin:tender.at(-1)})};
function payOut(){
  if(!tender||done||busy())return;
  const change=Bakery.sum(tender),due=order.pay-order.total;
  if(due!==change){
    setCounting(true);drawCountOn();
    if(!change)speak('从 '+order.total+' 元接着数，放几元呢？',true);
    cat(true);return
  }
  const receipt=Bakery.check(order,counts,answer,previous,sign);
  if(receipt.error)return;
  finishSale(receipt)
}
$('#payOut').onclick=payOut;
