'use strict';
// 说话时只展示客人给出的信息，原来的算式、手里的蛋糕和零钱都留在操作台上。
let talkIndex=-1;
const talkScene=$('#talkScene'),talkGo=$('#talkGo'),backLine=$('#talkBack');
const quiet=matchMedia('(prefers-reduced-motion:reduce)');
let afterTalk=null;
function stopCues(){
  clearFlights();
  for(const a of document.getAnimations())if(a.id==='bakeryCue')a.cancel()
}
quiet.addEventListener('change',stopCues);
function guestLine(q,page){
  if(atFair())return fairLine(page);
  const line=(words,props,reply)=>({words,props,reply});
  const stress=s=>'<em>'+s+'</em>';
  const unit=n=>stress(n+' 个');
  const portion=(i,n,caption='')=>'<span class="orderCake" style="'+paint(q.flavors[i])+'">'+cake(i)+
    '<span>'+flavor(i)+(n===undefined?'':'<b>'+caption+(n??'？')+'<small> 个</small></b>')+'</span></span>';
  const list=ns=>ns.map((n,i)=>portion(i,n)).join('');
  const quantity=(label,n)=>'<span class="orderNumber">'+label+'<b>'+n+'<small> 个</small></b></span>';
  const sample=(i,n)=>'<span class="toSwap"><span>'+cake(i).repeat(n)+'</span>'+flavor(i)+'</span>';
  const arrow='<span class="exchangeArrow" aria-hidden="true"><svg viewBox="0 0 40 26"><path d="M3 13H36M25 3L36 13L25 23" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="4" fill="none"/></svg></span>';
  switch(q.kind){
    case 'add':{
      const title=q.amend?'先帮我记下这两盒。':q.subtotal?'两盒合起来有几个？':
        inShop()&&shop.day===0?(shop.slot?'野餐还想带上这三种！':'去野餐啦！我想带这两种。'):
        ['我想把这些带去分享。','这些请帮我包起来吧！','我来给朋友挑蛋糕啦！'][guest%3];
      return line(title,list(q.given),q.amend?'我来记单':'我来算')
    }
    case 'missing':
      return line('一共要 '+unit(q.total)+'，剩下的要'+flavor(q.given.length-1)+'。',list(q.given),q.fillBox?'我来补齐':'我来算');
    case 'open':{
      if(q.moreBy){
        if(!page)return line('刚才这两盒，一共 '+unit(q.total)+'。',list(previous.at(-1)));
        const i=q.more,n=q.moreBy;
        return line('把 '+unit(n)+flavor(1-i)+'换成'+flavor(i)+'吧！',sample(1-i,n)+arrow+sample(i,n),'我来换')
      }
      if(previous.length){
        const old=previous[done?previous.length-2:previous.length-1];
        return line((q.more===undefined?'换个搭配':flavor(q.more)+'多放点')+'，还是 '+unit(q.total)+'。',list(old),'我来换')
      }
      return line('一共要 '+unit(q.total)+'，两种都想尝！',portion(0)+portion(1),'我来搭配')
    }
    case 'compare':
      if(q.sisters||q.withGuest!==undefined){
        const second=q.sisters?'妹妹':names[q.withGuest];
        if(!page)return line('我带 '+unit(q.given[0])+'。',portion(0,q.given[0]));
        return line(comparison(q)+'。'+(q.withGuest===5?'小羊来付！':''),quantity(names[guest],q.given[0])+quantity(second,'？'),'我来比一比')
      }
      if(!page)return line(flavor(0)+'蛋糕，我要 '+unit(q.given[0])+'。',portion(0,q.given[0]));
      return line(comparison(q).replace(/(多|少) [0-9]+ 个/,s=>stress(s))+'。',list(q.given),q.model?'我来比一比':'我来算');
    case 'change':{
      if(!page&&q.showOld)return line('原来一共 '+unit(Bakery.sum(q.stock))+'。',list(q.stock));
      if(!page)return line(q.confirmed?'刚才我订了 '+unit(Bakery.sum(q.stock))+'。':'我订了这两盒蛋糕。',list(q.stock));
      const i=q.index,verb=q.delta>0?'多要':'少要',n=Math.abs(q.delta);
      const delta='<span class="changeAmount">'+verb+'<b>'+n+'<small> 个</small></b></span>';
      return line((q.confirmed?'等等！':'')+flavor(i)+stress(verb+' '+n+' 个')+'。',portion(i,q.stock[i],'原有 ')+delta,'我来改')
    }
    case 'pickup':
      if(!page)return line('这 '+unit(q.total)+'蛋糕是我订的。',list(q.stock));
      return line('我先拿 '+unit(q.take)+'，剩下的帮我留着。',quantity('一共',q.total)+quantity('先拿',q.take)+quantity('留店','？'),'我来算')
    case 'collect':{
      const held=q.stock.map((n,i)=>n?portion(i,n):'').join('');
      if(!page)return line('我回来拿蛋糕啦！',q.tag?'<span class="guestTicket">'+stickerPic(q.tag)+stickers[q.tag].name+'取货单</span>':held);
      return line('上次拿了 '+unit(q.take)+'，这次拿剩下的。',held,'我来核对')
    }
  }
}
// 临时改口直接说新要求。记不清原单时，孩子可主动翻回去对照。
const hasOriginal=q=>!!(q.confirmed||q.moreBy);
function showTalk(index=Number(hasOriginal(order))){
  if(done)return;
  stopCues();
  const entering=talkIndex<0;
  talkIndex=index;
  const q=order,content=guestLine(q,index),pages=atFair()?fairBase().lines.length:Bakery.talkPages(q);
  const next=index+1<pages;
  if(entering)$('#guestClose').innerHTML=facePair(guest,atFair()?fairBase().other:q.withGuest);
  $('#speaker').textContent=names[guest]+((atFair()?fairBase().other:q.withGuest)===undefined?'':'和'+names[atFair()?fairBase().other:q.withGuest]);
  const paired=atFair()&&fairBase().duet;
  $('#guestClose').classList.toggle('duetFirst',!!paired&&!index);
  $('#guestClose').classList.toggle('duetNext',!!paired&&!!index);
  if(paired)$('#speaker').textContent=names[index?fairBase().other:guest];
  $('#words').innerHTML=content.words.replace(/([，！])/g,'$1|').split('|').filter(Boolean).map(s=>'<span>'+s+'</span>').join('');
  if(!entering){
    animateCue($('#words'),[{opacity:.32,transform:'translateY(.28em)'},{opacity:1,transform:'none'}],230);
    animateCue($('#guestClose>.pic'),[{transform:'none'},{transform:'translateY(-3%) rotate(-2deg)',offset:.4},{transform:'none'}],330)
  }
  $('#props').innerHTML=content.props;
  backLine.hidden=!index;
  backLine.textContent=hasOriginal(q)?'看原单':'上一句';
  const work={wrap:'继续封盒',cash:'继续找零',pack:usesBasket(q)?'继续取货':q.kind==='open'||q.fillBox?'':'继续装盒'};
  if(answer||pair&&(!q.confirmed||pair!=='01'))work.calc='接着算';
  if(phase==='pack'){
    if(!$('#labels').hidden)work.pack='挑贴纸';
    else if(!$('#send').disabled)work.pack='回到柜台'
  }
  talkGo.textContent=next?'接着听':atFair()?content.reply:isModernCash()?'回到收银台':work[phase]||content.reply;
  talkScene.dataset.page=index;
  talkScene.classList.toggle('breakIn',!!(index&&(q.kind==='change'||q.moreBy)));
  talkScene.hidden=false;board.classList.add('speaking');
  if(!board.querySelector('dialog[open]'))talkGo.focus({preventScroll:true});
  rememberSoon()
}
function closeTalk(){
  stopCues();talkIndex=-1;board.classList.remove('speaking');talkScene.hidden=true
}
function advanceTalk(){
  if(talkIndex<0||board.querySelector('dialog[open]'))return;
  if(talkIndex+1<(atFair()?fairBase().lines.length:Bakery.talkPages(order))){showTalk(talkIndex+1);return}
  const from=$('#guestClose').getBoundingClientRect();
  closeTalk();afterTalk?.();afterTalk=null;takeCounter(from);rememberSoon()
}
talkGo.onclick=advanceTalk;
$('#voice').onclick=()=>talkGo.focus({preventScroll:true});
backLine.onclick=()=>{if(talkIndex>0)showTalk(talkIndex-1)};
// 切场后挡住原处的第二次误触。数字键盘上连续按两次、连续装蛋糕不受影响。
let lastTurn=null;
function guardTurn(e){
  if(e.type==='click'&&!e.detail){lastTurn=null;return}
  if(!lastTurn||lastTurn.line!==talkIndex||e.timeStamp-lastTurn.time>=220)return;
  if(e.target.closest('#counter,#talkGo')&&Math.hypot(e.clientX-lastTurn.x,e.clientY-lastTurn.y)<20){
    e.stopPropagation();e.preventDefault()
  }
}
board.addEventListener('pointerdown',guardTurn,true);
board.addEventListener('click',guardTurn,true);
board.addEventListener('click',e=>{
  const turned=e.target.closest('#talkGo')||talkIndex>=0&&e.target.closest('#next,#checkAnswer,#send');
  lastTurn=e.detail&&turned?{x:e.clientX,y:e.clientY,time:e.timeStamp,line:talkIndex}:null
});
board.addEventListener('close',()=>{
  if(talkIndex>=0&&!board.querySelector('dialog[open]'))talkGo.focus({preventScroll:true})
},true);
$('#friend').onclick=()=>{if(!busy()&&!done&&!slide)showTalk()};
window.addEventListener('keydown',e=>{
  if(talkIndex<0||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||board.querySelector('dialog[open]'))return;
  if(e.target.matches?.('button')&&!talkScene.contains(e.target))return;
  if(e.key==='ArrowLeft'&&talkIndex>0){e.preventDefault();if(!e.repeat)showTalk(talkIndex-1)}
  if(e.key==='ArrowRight'||e.key==='Enter'||e.key===' '){
    e.preventDefault();if(!e.repeat)(e.target===backLine?backLine.click():advanceTalk())
  }
});


// 动效只表达交接，动画完成与否不决定能否答题。
function animateCue(el,frames,duration,delay=0){
  if(!el||quiet.matches||!el.animate)return;
  el.getAnimations().filter(a=>a.id==='bakeryCue').forEach(a=>a.cancel());
  const a=el.animate(frames,{duration,delay,fill:'backwards',easing:'cubic-bezier(.22,.74,.28,1)'});
  a.id='bakeryCue'
}
function aimAt(){
  switch(phase){
    case 'market':return null;
    case 'calc':return !coach.hidden?$('#workMat'):choosing?$('#selectSign'):totalInput;
    case 'model':return $('.lane.play');
    case 'pack':{
      if(!$('#labels').hidden)return $('#labels');
      if(!$('#send').disabled)return $('#send');
      if(order.fillBox)return tray[1];
      if(order.kind==='open'){
        if(previous.length&&order.more!==undefined)return tray[order.more];
        if(counts.includes(0)&&counts.some(Boolean)){
          const empty=counts.indexOf(0);
          return tray[order.total-counts[1-empty]>Bakery.BOX?1-empty:empty]
        }
      }
      return $('#packGoal')
    }
    case 'wrap':return $('#seals');
    case 'cash':return isModernCash()?null:$('#bank');
    case 'sold':return $('#stamp')
  }
}
function focusTask(onlyChange=false){
  const old=$('.turnLight'),el=aimAt();
  if(onlyChange&&old===el)return;
  if(old&&old!==el){
    old.classList.remove('turnLight');
    old.getAnimations().filter(a=>a.id==='bakeryCue').forEach(a=>a.cancel())
  }
  if(!el)return;
  el.classList.add('turnLight');
  if(quiet.matches||talkIndex>=0||board.querySelector('dialog[open]'))return;
  if(phase==='sold'){
    animateCue(el,[{opacity:0,transform:'scale(1.45) rotate(-16deg)'},{opacity:1,transform:'scale(.89) rotate(-4deg)',offset:.65},{opacity:1,transform:'rotate(-4deg)'}],320,190);
    return
  }
  if(phase==='cash'){
    animateCue($('#due span'),[{opacity:.4,transform:'translateY(-1em) rotate(-10deg)'},{opacity:1,transform:'none'}],300)
  }
  const target=el.id==='value'?el.parentElement:el;
  animateCue(target,[{boxShadow:'0 0 0 0 #ffda6500'},{boxShadow:'0 0 0 .25em #ffcd54bd, 0 0 .74em .1em #ffbf359c',offset:.33},{boxShadow:'0 0 0 0 #ffda6500'}],760,phase==='cash'?250:90)
}
function takeCounter(from){
  const friend=$('#friend .pic'),to=friend.getBoundingClientRect();
  if(!quiet.matches&&to.width&&from.width){
    const move='translate('+(from.x+from.width/2-to.x-to.width/2)+'px,'+(from.y+from.height/2-to.y-to.height/2)+'px) scale('+(from.width/to.width)+')';
    animateCue(friend,[{transform:move},{transform:'none'}],375);
    animateCue($('#docket'),[{transform:'translateY(18%) scale(.93)',opacity:.04},{transform:'none',opacity:1}],260,100)
  }
  focusTask()
}
// 只移动所选算法中留给小计的那一项。两个数恰好相等时也不会飞错位置。
function carryStep(source,render,destination='.carried'){
  const from=quiet.matches?null:source.getBoundingClientRect();
  render();
  const n=$(destination);
  if(!n||!from?.width)return;
  const to=n.getBoundingClientRect();
  if(!to.width)return;
  const x=from.x+from.width/2-to.x-to.width/2,y=from.y+from.height/2-to.y-to.height/2;
  animateCue(n,[{transform:'translate('+x+'px,'+y+'px) scale(1.04)'},{transform:'translate('+x*.5+'px,'+(y*.5-to.height*.6)+'px) scale(1.13)',offset:.48},{transform:'none'}],440)
}
