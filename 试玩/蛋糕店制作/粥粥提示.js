'use strict';
const coach=$('#coach'),mat=$('#workMat');
const matCopy=$('#matCopy');
let table=null,keptMat=null;
function clearCopy(){
  keptMat=null;matCopy.hidden=true;matCopy.replaceChildren()
}
function hideCoach(){
  if(coach.hidden)return;
  table=null;coach.hidden=true;mat.replaceChildren();
  $('#buttons').hidden=choosing;$('#selectSign').hidden=!choosing;
  $('#cat').setAttribute('aria-expanded','false');
  if(phase==='calc'){speak(calcNote());focusTask()}
}
function hint(){
  if(busy()||done||phase==='wrap')return;
  if(!coach.hidden){hideCoach();return}
  clearMark();cat(true);
  if(phase==='model'){rowHint();return}
  if(phase==='pack'){packHint();return}
  if(phase==='cash'){cashHint();return}
  showCoach()
}
// 答错后的提示和点粥粥看到的小盘，沿用同一组数。
function suggestStep(){
  const q=order,steps=Bakery.paths(q).filter(r=>!marked||r.id.includes(marked));
  if(q.kind==='collect')return steps.find(s=>s.id==='12')||steps[0];
  if(q.kind==='change')return steps.find(s=>s.id!=='01')||steps[0];
  if(q.kind==='missing'){
    const both=steps.find(s=>s.id==='12'&&s.value===10);
    if(both)return both
  }
  return steps.find(s=>s.value===10)||steps[0]
}
// 摆盘只用正在算的数。这里的小蛋糕和正式订单互相独立。
function newMat(){
  const q=order;
  if(choosing)return {kind:'compare',a:q.given[0],b:q.given[0]+q.delta,show:false,move:[0,0]};
  const steps=Bakery.paths(q);
  const suggest=pair?'':suggestStep()?.id||'';
  const route=selectedPath()||steps.find(s=>s.id===suggest);
  const parts=!route?Bakery.expression(q):middle===null?route.first:Bakery.resolveStep(route,middle);
  const [a,op,b]=parts;
  const labels=termsFor(q),token=i=>labels[i]?.i??null;
  let left=token(0),right=token(1);
  if(route){
    const [i,j]=[...route.id].map(Number);
    if(middle===null){left=token(i);right=token(j)}
    else {
      const rest=token(3-i-j);
      left=route.second[0]===null?null:rest;
      right=route.second[2]===null?null:rest
    }
  }
  if(q.kind==='compare')left=right=1;
  // 经过合并的数量用小饼干代表，避免把混合口味说成同一种。
  if(q.kind==='pickup'||q.kind==='collect'&&!q.tag||q.kind==='missing'&&op==='-')left=right=null;
  const kind=op==='-'?'take':a>=10||b>=10?'count':'make';
  const t={kind,a,b,left,right,suggest,move:[0,0],term:Bakery.format(parts)};
  if(kind==='count'&&a<b){
    [t.a,t.b]=[b,a];[t.left,t.right]=[right,left]
  }
  return t
}
function matItem(type){
  return type===null?'<i class="biscuit"></i>':cake(type)
}
function matRow(i,cells,label){
  return '<button type="button" data-row="'+i+'" aria-label="'+label+'" class="matRow">'+
    Array.from({length:10},(_,j)=>'<span class="slot '+(cells[j]?.style||'')+'">'+
    (cells[j]?matItem(cells[j].type):'')+'</span>').join('')+'</button>'
}
// 来源排少下来的几个，依次落在目标排的空位。用格子中心定位，快速连点也不依赖上次动效。
function shiftCakes(before){
  const after=matCells();
  const target=after[0].length>before[0].length?0:1;
  const from=before[1-target],to=after[target];
  const n=to.length-before[target].length;
  for(let i=0;i<n;i++){
    const cell=to[to.length-n+i],origin=from[from.length-1-i];
    const a=origin,b=cell.getBoundingClientRect();
    const x=a.x-b.x,y=a.y-b.y;
    const place=(x,y,s)=>'translate('+x+'px,'+y+'px) scale('+s+')';
    cell.classList.add('inFlight');
    const motion=cell.firstElementChild.animate([
      {transform:place(x,y,1)},{transform:place(x*.47,y*.49-b.height*.42,1.12)},{transform:'none'}
    ],{duration:340,delay:i*70,easing:'ease-in-out',fill:'backwards'});
    motion.onfinish=()=>cell.classList.remove('inFlight')
  }
}
function matCells(){
  return [...mat.children].map(r=>[...r.children].filter(c=>c.firstElementChild))
}
function drawMat(){
  const t=table;
  const {kind,a,b,left,right,move}=t;
  const m=move[0]+move[1],towards=move[1]?1:0;
  const before=kind==='make'&&mat.childElementCount===2&&mat.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches?
    matCells().map(row=>row.map(c=>c.getBoundingClientRect())):null;
  let title='',tip='',demo='',rows='',complete=false;
  const row=(n,type)=>Array.from({length:n},()=>({type}));
  if(kind==='compare'){
    title='上排'+flavor(0)+'，下排'+flavor(1);
    const up=row(a,0),down=row(t.show?b:a,1);
    if(t.show)(a>b?up:down).slice(Math.min(a,b)).forEach(c=>c.style='focusItem');
    rows=matRow(0,up,'上排，'+flavor(0))+matRow(1,down,'下排，'+flavor(1));
    tip=t.show?'哪一排多？再选算式。':'先放得一样多。';
    demo='比一比';complete=t.show
  }else if(kind==='make'){
    const up=row(a-move[1],left).concat(row(move[0],right));
    const down=row(b-move[0],right).concat(row(move[1],left));
    up.slice(a).concat(down.slice(b)).forEach(c=>c.style='movedHere');
    rows=matRow(0,up,'从上排往下移一个')+matRow(1,down,'从下排往上移一个');
    const ten=a+b>=10;
    complete=Math.max(up.length,down.length)===Math.min(10,a+b);
    title=ten?'先凑成十':'合到一排';
    tip=complete?(a+b>10?(towards?'下排满十，上排还有几个？':'上排满十，下排还有几个？'):'合起来有几个？'):
      m?(towards?'再点上排，接着移。':'再点下排，接着移。'):'点一下移一个，拖到空格能多移。';
    demo=ten?'凑成十':'合起来'
  }else if(kind==='take'){
    const up=row(Math.min(10,a),left),down=row(Math.max(0,a-10),left);
    for(const [i,r] of [up,down].entries())r.slice(r.length-move[i]).forEach(c=>c.style='takenAway');
    rows=matRow(0,up,'从上排拿走一个')+(down.length?matRow(1,down,'从下排拿走一个'):'');
    complete=m===b;
    title='从 '+a+' 个里拿走 '+b+' 个';
    tip=complete?'看看还剩几个。':m?'拿走了 '+m+' 个，还要拿几个？':'点一排，拿走一个。';
    demo=a>10&&b<=10?'从十里拿':'拿走 '+b+' 个'
  }else{
    const list=row(a,left).concat(row(m,right));
    list.slice(a).forEach(c=>c.style='movedHere');
    rows=matRow(0,list.slice(0,10),'再添一个')+matRow(1,list.slice(10),'再添一个');
    complete=m===b;
    title='从 '+a+' 接着数';
    tip=complete?'一排十个，另一排几个？':m?'添了 '+m+' 个，还要添几个？':'点一排，添一个。';
    demo='添 '+b+' 个'
  }
  $('#coachTitle').textContent=title;
  $('#tipText').textContent=tip;
  $('#demo').textContent=complete||kind==='take'&&m?'重新摆':demo;
  $('#try').textContent=t.suggest&&!answer?'先算这步':'我来算';
  mat.innerHTML=rows;
  mat.dataset.kind=kind;
  if(kind==='make'&&complete&&a+b>=10)mat.children[towards].classList.add('filledTen');
  if(before)shiftCakes(before)
  speak(t.suggest?'先试试 '+t.term+'。':kind==='compare'?comparison(order)+'。':
    order.kind==='missing'&&order.given.length===2?'先拿出已有的 '+b+' 个。':'在这里试摆，盒里的蛋糕不动。')
}
mat.onclick=e=>{
  const btn=e.target.closest('[data-row]');
  if(!table||!btn||busy())return;
  const i=+btn.dataset.row,t=table,m=t.move[0]+t.move[1];
  if(t.kind==='make')return;
  if(t.kind==='take'){
    const n=i?Math.max(0,t.a-10):Math.min(10,t.a);
    if(e.target.closest('.takenAway')&&t.move[i])t.move[i]--;
    else if(m<t.b&&t.move[i]<n)t.move[i]++;
    else if(m<t.b){$('#tipText').textContent='这一排拿完了，换一排吧。';return}
  }else if(t.kind==='count')t.move[0]=Math.min(t.b,m+1);
  else t.show=!t.show;
  drawMat()
};
// 凑十时，点一排移一个，拖到另一排的空格就补到这一格。只在松手后落子。
function matStep(d,dest){
  const t=table;
  if(!t||t.kind!=='make')return;
  const offset=t.move[0]-t.move[1];
  const lengths=[t.a+offset,t.b-offset],to=1-d.i;
  const row=mat.children[to],current=lengths[to],available=Math.min(10-current,lengths[d.i]);
  if(!available||dest&&dest.closest('.matRow')!==row)return;
  const target=[...row.children].indexOf(dest)+1;
  const n=Math.min(available,Math.max(1,target-current));
  return {n,current,row,offset:offset+(d.i?n:-n)}
}
function moveOnMat(d,dest){
  const step=matStep(d,dest);
  if(busy()||!step)return;
  table.move=[Math.max(0,step.offset),Math.max(0,-step.offset)];
  drawMat();
  counterSound(step.current+step.n===10?'ten':'take')
}
movable(mat,'#workMat[data-kind="make"] .matRow',{
  read:el=>({i:+el.dataset.row,tip:$('#tipText').textContent}),target:'#workMat .slot,#workMat .matRow',
  tap:moveOnMat,drop:moveOnMat,
  draw(g,d){
    const last=matCells()[d.i].at(-1)?.firstElementChild;
    if(last)g.append(last.cloneNode(true));
    g.style.width=Math.max(32,mat.offsetWidth*.106)+'px'
  },
  accepts(d,dest){return !!matStep(d,dest)},
  preview(d,dest){
    const {n,current,row}=matStep(d,dest);
    [...row.children].slice(current,current+n).forEach(el=>el.classList.add('toFill'));
    matCells()[d.i].slice(-n).forEach(el=>el.classList.add('toMove'));
    $('#tipText').textContent='移 '+n+' 个，'+current+' ＋ '+n+' ＝ '+(current+n)
  },
  clear(d){
    if(!mat.querySelector('.toFill'))return;
    mat.querySelectorAll('.toFill,.toMove').forEach(el=>el.classList.remove('toFill','toMove'));
    $('#tipText').textContent=d.tip
  }
});
$('#demo').onclick=()=>{
  if(!table||busy())return;
  const t=table,m=t.move[0]+t.move[1];
  if(t.kind==='make'){
    const i=t.move[1]?1:0;
    const goal=i?Math.min(t.a,10-t.b):Math.min(t.b,10-t.a);
    t.move[i]=m===goal?0:goal
  }else if(t.kind==='take')t.move=m?[0,0]:[Math.min(10,t.b),Math.max(0,t.b-10)];
  else if(t.kind==='count')t.move[0]=m===t.b?0:t.b;
  else t.show=!t.show;
  drawMat()
};
function showCoach(){
  table=keptMat||newMat();clearCopy();
  $('#buttons').hidden=true;$('#selectSign').hidden=true;
  coach.hidden=false;mat.hidden=false;
  $('#cat').setAttribute('aria-expanded','true');
  drawMat();focusTask()
}
// 把这一步的小盘留在订单旁边，孩子可以看着它输入，或点回去接着摆。
matCopy.onclick=()=>{if(keptMat&&phase==='calc'&&!busy())showCoach()};
$('#try').onclick=()=>{
  if(!table||busy())return;
  const t=table;
  const rows=[...mat.children].map(row=>{
    const copy=document.createElement('span');
    copy.className='matRow';copy.innerHTML=row.innerHTML;
    return copy
  });
  hideCoach();
  if(t.suggest&&answer)return;
  if(t.suggest)choosePair(t.suggest);
  if(t.kind==='compare'&&!t.show)return;
  t.suggest='';keptMat=t;
  matCopy.replaceChildren(...rows);matCopy.hidden=false;
  speak(calcNote())
};
