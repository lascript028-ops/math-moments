'use strict';
// 先记好这一手的数量，再用物品原来的位置演示去向。旋屏、切单、撤销都能直接中断演示。
const flights=new Set();
function clearFlights(){
  for(const f of flights)f.cancel()
}
window.addEventListener('resize',clearFlights);
window.addEventListener('blur',clearFlights);
function itemRect(el){
  if(quiet.matches||!el)return null;
  return el.getBoundingClientRect()
}
function passItem(from,el,delay=0,kind='cake'){
  if(quiet.matches||!from?.width||!el?.animate)return;
  const to=el.getBoundingClientRect();
  if(!to.width||!to.height)return;
  const x=from.x+from.width/2-to.x-to.width/2,y=from.y+from.height/2-to.y-to.height/2;
  const dist=Math.hypot(x,y);
  if(dist<3)return;
  const travel=document.createElement('div');
  travel.className='onTheWay';
  travel.setAttribute('aria-hidden','true');
  if(kind==='bill'){
    const tone=getComputedStyle(el);
    travel.classList.add('littleBill');
    travel.style.color=tone.color;travel.style.backgroundColor=tone.backgroundColor;
    travel.style.fontSize=tone.fontSize;
    travel.innerHTML=el.innerHTML
  }else travel.append(el.cloneNode(true));
  Object.assign(travel.style,{width:to.width+'px',height:to.height+'px',left:to.left+'px',top:to.top+'px'});
  document.body.append(travel);
  const scale=Math.max(.62,Math.min(2.4,from.width/to.width));
  const lift=Math.min(72,dist*.22),duration=(kind==='seal'?380:220)+Math.min(120,dist*.24);
  const at=(x,y,k,r)=>'translate('+x+'px,'+y+'px) scale('+k+') rotate('+r+'deg)';
  const move=travel.animate([
    {transform:at(x,y,scale,-5)},
    {transform:at(.46*x,.46*y-lift,Math.max(kind==='seal'?1.5:1.13,scale*.81),6),offset:.49},
    {transform:at(0,0,.93,-2),offset:.9},
    {transform:'none'}
  ],{duration,delay,fill:'backwards',easing:'cubic-bezier(.24,.55,.35,1)'});
  // 透明的目标仍可点按，快速操作时不用等动画。
  if(kind!=='bill'||el.hasAttribute('data-at'))el.classList.add('awaitingItem');
  const tidy=()=>{
    el.classList.remove('awaitingItem');travel.remove();flights.delete(f)
  };
  const f={cancel(){move.onfinish=move.oncancel=null;move.cancel();tidy()}};
  flights.add(f);move.onfinish=tidy;move.oncancel=tidy
}

// 同排横划时只改变预览，划回来可以缩小范围。拖进取货篮仍按原来的单个拖放。
function pickRange(d,e){
  if(!d.row)return null;
  const {cells,start}=d.row,origin=cells[start].box;
  const dy=Math.abs(e.clientY-origin.top-origin.height/2);
  if(dy>origin.height*.57||e.clientX<cells[0].box.left-4||e.clientX>cells.at(-1).box.right+4)return null;
  const end=cells.findIndex((c,i)=>i===cells.length-1||e.clientX<(c.box.right+cells[i+1].box.left)/2);
  if(end===start&&!d.preview)return null;
  const part=cells.slice(Math.min(start,end),Math.max(start,end)+1);
  return start>end?part.reverse():part
}
function pickSource(el){
  const d=source(el);
  if(d.from==='box'&&usesBasket(order)){
    const all=[...tray[d.i].querySelectorAll('[data-pos]')],k=all.indexOf(el),base=5*Math.floor(k/5);
    d.row={start:k-base,cells:all.slice(base,base+5).map((button,i)=>({
      button,index:base+i,box:button.getBoundingClientRect()
    }))}
  }
  return d
}
function clearPick(d){
  if(!d?.preview)return;
  d.preview.cells.forEach(el=>el.classList.remove('picking','toBasket','noRoom'));
  $('#packGoal').textContent=d.preview.title;
  speak(d.preview.tip,d.preview.fix);
  d.preview=null
}
function previewPick(d,range){
  const k=range?.at(-1).index;
  if(k===d.preview?.end)return;
  clearPick(d);
  if(!range)return;
  const n=range.length,old=inBag(),total=old+n,full=total>Bakery.BOX;
  const goal=$('#packGoal'),cells=range.map(c=>c.button);
  d.preview={cells,end:k,title:goal.textContent,tip:speech.textContent,fix:speech.classList.contains('fix')};
  for(const el of cells)el.classList.add(full?'noRoom':'picking');
  if(!full){
    const spots=[...$('#basket').children].slice(old,total);
    spots.forEach(el=>el.classList.add('toBasket'));
    cells.push(...spots)
  }
  goal.textContent='取 '+n+' 个'+flavor(d.i);
  speak(full?'篮子最多放 10 个，少划几个。':old?'松手取走，'+old+' ＋ '+n+' ＝ '+total+' 个。':'松手一起放进篮子。',full)
}
function takePick(d,range){
  if(inBag()+range.length>Bakery.BOX){speak('篮子最多放 10 个，少划几个。',true);return}
  packEdit(d.i,-range.length,{indices:range.map(c=>c.index)})
}
// 根据撤销记录还原取货顺序。先拿曲奇再拿草莓，曲奇就一直在篮子的前几格。
function basketOrder(){
  const items=[],taken=order.stock.map(()=>0);
  for(const left of [...historyStack,counts]){
    order.stock.forEach((n,i)=>{
      const now=Math.min(n,Math.max(0,n-left[i]));
      for(let k=taken[i];k<now;k++)items.push(i);
      for(let k=now;k<taken[i];k++)items.splice(items.lastIndexOf(i),1);
      taken[i]=now
    })
  }
  return items
}
function transferStart(i,delta,via){
  if(quiet.matches||!usesBasket(order))return;
  const incoming=delta<0;
  const src=incoming?tray[i].querySelectorAll('[data-pos]'):$('#basket').querySelectorAll('[data-return="'+i+'"]');
  const start=incoming?order.stock[i]-counts[i]:counts[i];
  const indices=via?.indices||Array.from({length:Math.abs(delta)},(_,k)=>src.length-1-k);
  const rest=incoming?[...src].filter((_,j)=>!indices.includes(j)).map(el=>itemRect(el.querySelector('.pic'))):[];
  const from=indices.map((j,k)=>k===0&&via?.end?.width?via.end:itemRect(src[j]?.querySelector('.pic')));
  return ()=>{
    const dst=incoming?$('#basket').querySelectorAll('[data-return="'+i+'"] .pic'):tray[i].querySelectorAll('[data-pos] .pic');
    from.forEach((a,k)=>passItem(a,dst[start+k],k*42));
    if(rest.length)tray[i].querySelectorAll('[data-pos] .pic').forEach((el,k)=>{
      const a=rest[k],b=itemRect(el);
      if(!a||!b||Math.abs(a.x-b.x)+Math.abs(a.y-b.y)<2)return;
      animateCue(el,[{transform:'translate('+(a.x-b.x)+'px,'+(a.y-b.y)+'px)'},{transform:'none'}],190,70)
    })
  }
}

// 与配乐共享开关。只在一次操作落定时发声，不跟着手指逐格响。
function counterSound(action){
  if(!state.music||!player||player.ctx.state!=='running'||document.hidden)return;
  try{playCounterNote(action)}catch{}  // 音频被系统中断也可以继续接单
}
function playCounterNote(action){
  const {ctx,vol}=player;
  const notes={take:[72],putBack:[67],seal:[76,79,84],coin:[81,88],ten:[72,79],step:[76,81],award:[72,76,79,84,88,91]};
  const now=ctx.currentTime;
  if(now<(player.nextTick||0)&&action!=='seal')return;
  player.nextTick=now+(action==='award' ? .85 : .11);
  const soft=action==='take'||action==='putBack',dur=soft ? .115 : action==='coin' ? .18 : .29;
  notes[action].forEach((note,i)=>{
    const t=now+i*(action==='coin' ? .047 : .088),o=ctx.createOscillator(),level=ctx.createGain();
    const hz=440*2**((note-69)/12);
    o.frequency.setValueAtTime(soft?hz*.76:hz,t);o.frequency.exponentialRampToValueAtTime(hz,t+.046);
    level.gain.setValueAtTime(.0001,t);level.gain.exponentialRampToValueAtTime(soft ? .044 : .056,t+.009);level.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(level);level.connect(vol);o.start(t);o.stop(t+dur+.02)
  })
}
function thankYou(){
  counterSound('seal');
  if(quiet.matches)return;
  $('#friend').classList.add('delighted');
  animateCue($('#friend .pic'),[{transform:'none'},{transform:'translateY(-5%) rotate(-3deg)',offset:.34},{transform:'translateY(1%) rotate(2deg)',offset:.65},{transform:'none'}],450,230)
}
