'use strict';
// 只保存最近六张已完成小票。分两次取货的订单合并为一张。
const slips=[];
const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function keepSlip(q,ns,bill){
  if(q.kind==='pickup')return;
  let link=Bakery.related(q,ns);
  slips.unshift({
    guest,front:bill.line,back:q.pay?q.pay+' − '+q.total+' ＝ '+(q.pay-q.total):link.line,caption:q.pay?'找给客人的零钱（元）':link.caption,
    title:Bakery.menu[q.kind==='collect'?'pickup':q.kind][0]
  });
  if(slips.length>6)slips.pop()
}
function fillSlips(){
  const list=$('#receipts');
  list.innerHTML=slips.map((s,i)=>
    '<button class="receipt" aria-pressed="false" data-slip="'+i+'">'+
    '<div class="ticketHead">'+pic(faces[s.guest])+'<span>'+names[s.guest]+' · '+escapeText(s.title)+'</span></div>'+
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
  $('#returnShop').textContent=inShop()?'我的店':'继续开店';
  cancelDrag();
  all('[data-mode]').forEach(b=>{
    const key=b.dataset.mode;
    const stored=desks.get(key);
    b.setAttribute('aria-pressed',key===mode);
    b.classList.toggle('parked',!!stored&&(!stored.done&&(stored.historyStack.length||stored.answer||stored.sign)||stored.pending))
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
