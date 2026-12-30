'use strict';
// 只保存最近六张已完成小票。分两次取货的订单合并为一张。
const slips=[];
const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
// 把孩子真正算过的两步放在正面，翻过来再看另一种关系或找零。
function writtenSteps(q){
  const route=selectedPath();
  if(q.swapAgain&&previous.length){
    const line=ns=>ns.join(' ＋ ')+' ＝ '+q.total;
    return ['原来 '+line(previous[0]),'现在 '+line(counts)]
  }
  if(bySlip)return [q.total+' − '+q.take+' ＝ '+middle, q.take+' ＋ '+middle+' ＝ '+answer];
  if(route)return [Bakery.format(route.first)+' ＝ '+middle,Bakery.format(Bakery.resolveStep(route,middle))+' ＝ '+answer];
  if(q.compared){
    const [a,b]=q.given;
    return [Bakery.format([a,q.compared>0?'+':'-',Math.abs(q.compared)])+' ＝ '+b,
      Bakery.format([a,'+',b])+' ＝ '+q.total]
  }
  return null
}
function keepSlip(q,ns,bill){
  if(q.kind==='pickup')return;
  const steps=writtenSteps(q);
  let link=Bakery.related(q,ns);
  if(q.pay&&shop.edition===3)link={caption:'这一笔怎样收钱',line:cashLine(q)};
  else if(q.pay)link={caption:'找给客人的零钱（元）',line:q.pay+' − '+q.total+' ＝ '+(q.pay-q.total)};
  else if(q.compared)link={caption:'两种相差几个',line:Math.max(...ns)+' − '+Math.min(...ns)+' ＝ '+Math.abs(q.compared)};
  else if(steps&&q.given.length===3)link={caption:'三盒合起来',line:bill.line};
  const kind=q.kind==='collect'?'pickup':q.compared?'compare':q.kind;
  slips.unshift({
    guest,...(q.tenLid?{lid:[...q.flavors.slice(0,2),q.given[0]]}:{}),...(seal||q.tag?{seal:seal||q.tag}:{}),...(steps?{first:steps[0]}:{}),
    front:steps?steps[1]:bill.line,back:link.line,caption:link.caption,title:Bakery.menu[kind][0]
  });
  if(slips.length>6)slips.pop()
}
function fillSlips(){
  const list=$('#receipts');
  list.innerHTML=slips.map((s,i)=>
    '<button class="receipt" aria-pressed="false" data-slip="'+i+'">'+
    '<div class="ticketHead">'+pic(faces[s.guest])+'<span>'+names[s.guest]+' · '+escapeText(s.title)+'</span>'+(s.seal?stickerPic(s.seal):'')+'</div>'+
    (s.first?'<div class="firstCalc">'+escapeText(s.first)+'</div>':'')+
    '<div class="calculation">'+escapeText(s.front)+'</div></button>'
  ).join('');
  $('#paperNote').textContent=slips.length?'点小票翻面，看看另一道算式。':'一笔生意做完，就会留下一张小票。';
  if(!slips.length)list.innerHTML='<div class="noPaper">'+pic('paw')+'</div>'
}
$('#receipts').onclick=e=>{
  const b=e.target.closest('[data-slip]');
  if(!b)return;
  const slip=slips[+b.dataset.slip],fold=b.getAttribute('aria-pressed')!=='true';
  b.setAttribute('aria-pressed',fold);
  b.querySelector('.ticketHead span').textContent=fold?slip.caption:names[slip.guest]+' · '+slip.title;
  b.querySelector('.calculation').textContent=fold?slip.back:slip.front;
  if(fold&&slip.lid){
    const [a,b,n]=slip.lid;
    const calc=e.target.closest('[data-slip]').querySelector('.calculation');
    calc.innerHTML=lid11({flavors:[a,b],given:[n]})+n+' ＋ '+(10-n)+' ＝ 10'
  }
  b.animate?.([{transform:'scaleX(.89)'},{transform:'scaleX(1)'}],{duration:matchMedia('(prefers-reduced-motion:reduce)').matches?0:185})
};
const examples={add:'8 ＋ 5 ＋ 3 ＝ ?',missing:'8 ＋ ? ＝ 13',open:'□ ＋ □ ＝ 15',
  pickup:'13 − 8 ＝ ?',compare:'比 6 多 3 个',change:'8 ＋ 5 − 3 ＝ ?'};
const symbols={add:'straw',missing:'blue',open:'matcha',pickup:'mango',compare:'taro',change:'cherry'};
$('#modes').innerHTML=Object.entries(namesOfModes).map(([k,[name,desc]])=>{
  const img=k==='mix'?pic('paw'):pic(symbols[k]);
  return '<button data-mode="'+k+'" aria-label="'+name+'，'+desc+'">'+img+
    '<span>'+name+'<small>'+(examples[k]||desc)+'</small></span></button>'
}).join('');
function showBook(archive){
  if(archive)fillSlips();
  $('#modes').hidden=archive;
  $('#album').hidden=!archive;
  $('#ordersTab').setAttribute('aria-pressed',!archive);
  $('#receiptsTab').setAttribute('aria-pressed',archive)
}
$('#ordersTab').onclick=()=>showBook(false);
$('#receiptsTab').onclick=()=>showBook(true);
$('#choose').onclick=()=>{
  if(LAB||replayHome){openShop();return}
  $('#returnShop').textContent=inShop()?'我的店':'继续开店';
  cancelSlide();cancelDrag();
  all('[data-mode]').forEach(b=>{
    const key=b.dataset.mode;
    const stored=desks.get(key);
    b.setAttribute('aria-pressed',key===mode);
    b.classList.toggle('parked',!!stored&&(!stored.done&&(stored.historyStack.length||stored.answer||stored.sign||stored.middle||stored.pair)||stored.pending))
  });
  showBook(false);
  note.showModal()
};
$('#back').onclick=()=>note.close();
$('#modes').onclick=e=>{
  const m=e.target.closest('button')?.dataset.mode;
  if(!m)return;
  note.close();switchMode(m);
  try{history.replaceState(null,'','#'+m)}catch{}
};
