'use strict';
// 上排是参照。动下排时只暂存孩子摆的数量，确认以后才记入这笔订单。
const rack=$('#newRack');
let rowValue=0,slide=null;
const changing=()=>order.kind==='change';
function buildRows(){
  const q=order,i=changing()?q.index:0,j=changing()?q.index:1;
  const ref=Bakery.reference(q),amount=Math.abs(q.delta);
  const name=changing()?(q.delta>0?'再添':'拿出'):(q.delta>0?'多':'少');
  $('#modelTask').innerHTML=q.sisters?'妹妹比我<b>多 '+amount+' 个</b>':changing()?flavor(j)+'盒<b>'+name+' '+amount+' 个</b>':flavor(j)+'比'+flavor(i)+'<b>'+name+' '+amount+' 个</b>';
  $('#refCaption').innerHTML='<span>'+(changing()?'原来':q.sisters?'小鹿':flavor(i))+'</span><strong>'+ref+' 个</strong>';
  $('#newCaption').innerHTML='<span>'+(changing()?'现在':q.sisters?'妹妹':flavor(j))+'</span><strong></strong>';
  $('.lane.watch').style.cssText=paint(q.flavors[i]);
  $('.lane.play').style.cssText=paint(q.flavors[j]);
  $('#refRack').innerHTML=Array.from({length:10},(_,k)=>'<span class="place'+(k<ref?' full':'')+'">'+(k<ref?cake(i):'')+'</span>').join('');
  rack.innerHTML=Array.from({length:10},(_,k)=>'<button class="place" data-slot="'+(k+1)+'" aria-label="'+flavor(j)+'放 '+(k+1)+' 个">'+
    cake(j)+'<span>'+(k+1)+'</span></button>').join('');
  $('#useRow').textContent=changing()?'算总数':'就这样装';
  $('#toNumbers').textContent=middle!==null&&pair!=='01'?'回到合计':'用算式';
  drawRows()
}
function rowDifference(){
  const d=rowValue-Bakery.reference(order);
  if(!d)return changing()?'还没改动':'现在一样多';
  const name=changing()?(d>0?'添了':'拿出了'):flavor(1)+(d>0?'多了':'少了');
  return name+' '+Math.abs(d)+' 个'
}
function drawRows(){
  const ref=Bakery.reference(order);
  $('#newCaption strong').textContent=rowValue+' 个';
  $('#takeOne').disabled=rowValue===0;
  $('#addOne').disabled=rowValue===Bakery.BOX;
  for(let k=0;k<Bakery.BOX;k++){
    const b=rack.children[k];
    const gone=k>=rowValue&&k<ref;
    b.setAttribute('aria-pressed',k+1===rowValue);
    b.classList.toggle('full',k<rowValue);
    b.classList.toggle('extra',k<rowValue&&k>=ref);
    b.classList.toggle('gone',gone&&changing());
    $('#refRack').children[k].classList.toggle('extra',gone&&!changing())
  }
  speak(rowValue===ref?'点下排第几格，就放几个。':rowDifference()+'。')
}
function setRow(n){
  if(phase!=='model'||busy()||!Number.isInteger(n)||n<0||n>Bakery.BOX||n===rowValue)return;
  rowValue=n;drawRows();
  if(!slide)rememberSoon()
}
function rowHint(checking=false){
  const q=order,ref=Bakery.reference(q),v=rowValue-ref;
  if(v===q.delta){speak('摆好啦，点「'+$('#useRow').textContent+'」。');return}
  const want=changing()?(q.delta>0?'要添':'要拿出'):(q.delta>0?'要多':'要少');
  if(!checking&&!v)speak((q.delta>0?'从 '+ref+' 往后数':'从 '+ref+' 往回数')+' '+Math.abs(q.delta)+' 格。');
  else speak(rowDifference()+'，'+want+' '+Math.abs(q.delta)+' 个。',checking)
}
function checkRow(){
  if(phase!=='model'||busy()||slide)return;
  const q=order;
  if(rowValue!==Bakery.reference(q)+q.delta){rowHint(true);cat(true);return}
  if(changing()){
    // 这一盒已经改过，只需加上封好的那一盒。
    pair=q.index?'12':'02';middle=rowValue;answer='';marked='';
    carryStep($('#newCaption strong'),()=>showPhase('calc'))
  }else{
    sign=q.delta>0?'+':'-';choosing=false;answer=String(rowValue);
    acceptMath()
  }
}
$('#toNumbers').onclick=()=>{
  if(phase!=='model'||busy()||slide)return;
  marked='';showPhase('calc')
};
$('#useRow').onclick=checkRow;
$('#takeOne').onclick=()=>{if(!slide)setRow(rowValue-1)};
$('#addOne').onclick=()=>{if(!slide)setRow(rowValue+1)};
rack.onclick=e=>{
  const b=e.target.closest('[data-slot]');
  if(b&&e.detail===0)setRow(+b.dataset.slot)
};
rack.onpointerdown=e=>{
  const b=e.target.closest('[data-slot]');
  if(!b||slide||busy()||!e.isPrimary||e.button!==0||phase!=='model')return;
  rack.setPointerCapture(e.pointerId);
  const centers=[...rack.children].map(el=>{const r=el.getBoundingClientRect();return r.left+r.width/2});
  slide={id:e.pointerId,start:rowValue,centers};setRow(+b.dataset.slot)
};
rack.onpointermove=e=>{
  if(!slide||slide.id!==e.pointerId)return;
  const xs=slide.centers;
  const nearest=xs.reduce((best,x,i)=>Math.abs(e.clientX-x)<Math.abs(e.clientX-xs[best])?i:best,0);
  setRow(nearest+1)
};
rack.onpointerup=e=>{
  if(slide?.id!==e.pointerId)return;
  slide=null;rememberSoon()
};
function cancelSlide(){
  if(!slide)return;
  rowValue=slide.start;slide=null;
  if(phase==='model')drawRows()
}
for(const ev of ['pointercancel','lostpointercapture'])rack.addEventListener(ev,e=>{if(slide?.id===e.pointerId)cancelSlide()});
window.addEventListener('resize',cancelSlide);
window.addEventListener('blur',cancelSlide);

// 两张数卡可以依次点，也可以把一张拖到另一张上。连减选后两项时预览的是两盒合计。
const pairOf=(d,dest)=>[d.term,dest.dataset.term].sort().join('');
movable($('#amount'),'[data-term]',{
  read:el=>({term:el.dataset.term}),target:'[data-term]',
  tap(d){hideCoach();markTerm(d.term)},
  accepts(d,dest){return Bakery.paths(order).some(r=>r.id===pairOf(d,dest))},
  draw(g,d){
    const chip=d.el.querySelector('strong'),s=getComputedStyle(chip),r=chip.getBoundingClientRect();
    g.classList.add('termGhost');g.textContent=chip.textContent;
    Object.assign(g.style,{background:s.backgroundColor,borderColor:s.borderColor,fontSize:s.fontSize,width:r.width+'px',height:r.height+'px'})
  },
  preview(d,dest){
    d.el.classList.add('lifted');
    $('[data-options~="'+pairOf(d,dest)+'"]').classList.add('previewPair')
  },
  drop(d,dest){choosePair(pairOf(d,dest))},
  reject(d,dest){
    if(d.term!==dest.dataset.term&&changing())speak('只改'+flavor(order.index)+'，把它和变化的数放一起。',true)
  }
});
