'use strict';
// 蛋糕、数字卡和零钱共用指针捕获。手指松开前，只移动影子，不动订单或进度。
let drag=null;
function movable(parent,selector,actions){
  const find=e=>{
    const el=e.target.closest(selector);
    return el&&!el.disabled&&!busy()?el:null
  };
  parent.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    const el=find(e);if(!el)return;
    el.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,actions,el,...actions.read(el)}
  });
  parent.addEventListener('click',e=>{
    // 触屏和鼠标在 pointerup 时已处理过。键盘和辅助操作仍可直接点击。
    if(e.detail)return;
    const el=find(e);
    if(el)actions.tap(actions.read(el))
  })
}
function destination(e,d){
  return document.elementFromPoint(e.clientX,e.clientY)?.closest(d.actions.target)
}
function clearDrop(){all('.drop,.previewPair,.lifted').forEach(t=>t.classList.remove('drop','previewPair','lifted'))}
board.addEventListener('pointermove',e=>{
  const d=drag;
  if(!d||d.id!==e.pointerId)return;
  if(!d.ghost){
    if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<12)return;
    const g=document.createElement('div');
    g.className='flying';g.setAttribute('aria-hidden','true');
    d.actions.draw(g,d);document.body.append(g);d.ghost=g
  }
  const w=d.ghost.offsetWidth;
  d.ghost.style.left=e.clientX-w/2+'px';d.ghost.style.top=e.clientY-w*.75+'px';
  const dest=destination(e,d);clearDrop();d.actions.clear?.(d);
  if(d.actions.sweep){
    const selection=d.actions.sweep(d,e);
    d.actions.previewRow(d,selection);
    d.ghost.hidden=!!selection;
    if(selection)return
  }
  if(dest&&d.actions.accepts(d,dest)){
    dest.classList.add('drop');
    d.actions.preview?.(d,dest)
  }
});
board.addEventListener('pointerup',e=>{
  const d=drag;
  if(!d||d.id!==e.pointerId)return;
  const dest=destination(e,d),tap=!d.ghost&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<14;
  const selection=d.ghost&&d.actions.sweep?.(d,e);
  if(d.ghost)d.end=d.ghost.getBoundingClientRect();
  cancelDrag();
  if(selection)d.actions.takeRow(d,selection);
  else if(tap)d.actions.tap(d);
  else if(dest&&d.actions.accepts(d,dest))d.actions.drop(d,dest);
  else if(dest)d.actions.reject?.(d,dest)
});
for(const type of ['pointercancel','lostpointercapture'])board.addEventListener(type,e=>{if(drag?.id===e.pointerId)cancelDrag()});
function cancelDrag(){
  const d=drag;
  d?.ghost?.remove();drag=null;clearDrop();d?.actions.clear?.(d);d?.actions.cancel?.(d)
}
window.addEventListener('blur',cancelDrag);
window.addEventListener('resize',cancelDrag);
