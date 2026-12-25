'use strict';
const totalInput=$('#value'),speech=$('#say'),boxes=$('#boxes'),terms=$('#terms');
const note=$('#book'),result=$('#result'),keys=$('#keys');
const pic=type=>'<i class="pic '+type+'" aria-hidden="true"></i>';
const cake=i=>pic(cakes[order.flavors[i]]);
const flavor=i=>flavours[order.flavors[i]];
const namesOfModes={mix:['自由接单','各种订单轮流来。'],...Bakery.menu};
let mode=location.hash.slice(1);
if(!Object.hasOwn(namesOfModes,mode))mode='shop';
const inShop=()=>mode==='shop';
const hole=()=>order.given.lastIndexOf(null);
let tender=null;
let sign='',choosing=false,pending=null;
const usesBasket=q=>q.kind==='pickup'||q.kind==='collect';
const desks=new Map();
let tray=[],order,counts,previous,historyStack,answer,done,drag=null,guest=Math.floor(Math.random()*names.length),queue=[],deck=[];
function speak(s,fix=false){speech.textContent=s;speech.className=fix?'fix':''}
function cat(paw=false){$('#cat').innerHTML=pic(paw?'paw':'rest')}
function clearMark(){
  hideCoach();
  all('.check,.guide,.excess').forEach(b=>b.classList.remove('check','guide','excess'))
}
function nextKind(){
  if(mode!=='mix')return mode;
  if(!deck.length)deck=Bakery.round();
  return deck.shift()
}
function nextGuest(){
  const allowed=i=>i!==guest&&i!==pending?.guest;
  if(!queue.some(allowed))queue=Bakery.sample(names.map((_,i)=>i),names.length,Math.random);
  guest=queue.splice(queue.findIndex(allowed),1)[0]
}
function advance(){
  if(inShop()){nextVisit();return}
  if(pending){
    // 在混合玩法中穿插两笔生意，专练取货则连续完成两次。
    if(!pending.wait||mode==='pickup'){
      guest=pending.guest;
      const q=pending.ticket;
      pending=null;begin(q);return
    }
    if(!deck.length)deck=Bakery.round();
    if(deck[0]==='pickup')deck.push(deck.shift());
    pending.wait--
  }
  nextGuest();begin()
}
function currentDesk(){
  return {guest,queue,deck,order,counts,answer,historyStack,previous,pending,done,sign,choosing,tender}
}
function restoreDesk(saved){
  guest=saved.guest;queue=saved.queue;deck=saved.deck;pending=saved.pending;
  previous=saved.previous;
  begin(saved.order,previous.length>0);
  counts=saved.counts;answer=saved.answer;historyStack=saved.historyStack;
  sign=saved.sign;choosing=saved.choosing;draw();
  if(saved.done){finishSale(Bakery.check(order,counts,answer,order.kind==='open'?previous.slice(0,-1):previous,sign),true);return}
  if(saved.tender){openCash(saved.tender);return}
  if(historyStack.length||answer)speak('给你留好啦，接着刚才这单吧。')
}
function switchMode(m){
  if(m===mode||!(m==='shop'||Object.hasOwn(namesOfModes,m)))return;
  desks.set(mode,currentDesk());
  mode=m;
  const saved=desks.get(m);
  desks.delete(m);
  if(!saved){
    deck=[];queue=[];pending=null;
    if(inShop())startVisit();else begin()
  }else if(saved.done&&!inShop()){
    guest=saved.guest;queue=saved.queue;deck=saved.deck;pending=saved.pending;advance()
  }else restoreDesk(saved);
  rememberSoon()
}
function changeText(){
  return flavor(order.index)+(order.delta>0?'多要 ':'少要 ')+Math.abs(order.delta)+' 个'
}
function renderOrder(){
  const g=guest,kind=order.kind;
  const titles={
    add:order.subtotal?'想知道，两盒一共几个？':'想要这些蛋糕',
    missing:'一共要 '+order.total+' 个',
    open:order.swapAgain?'想换个搭配，总数不变':'要 '+order.total+' 个，两种都要',
    pickup:'订了 '+order.total+' 个，分两次取',
    collect:'回来取剩下的蛋糕啦',
    compare:kind==='compare'?'说，'+comparisonText():'',
    change:kind==='change'?'改了主意，'+changeText():''
  };
  $('#buyer').textContent=names[g]+titles[kind];
  $('#req').innerHTML=order.given.map((n,i)=>{
    const label=kind==='change'?order.stock[i]:n===null?(kind==='open'?'':'?'):n;
    return '<span class="want" data-want="'+i+'">'+cake(i)+'<small>'+flavor(i)+'</small><span>'+label+(kind==='open'?'':'<small>个</small>')+'</span></span>'
  }).join('');
  if(kind==='pickup'){
    $('#req').innerHTML='<div class="ticket">'+cake(0)+cake(1)+'先拿 <b>'+order.take+'</b> 个，口味不限</div>'
  }
  if(kind==='change'){
    $('#req').insertAdjacentHTML('afterbegin','<small class="original">原单</small>')
  }
  if(kind==='collect'){
    $('#req').innerHTML='<div class="ticket">'+order.stock.map((n,i)=>n?cake(i):'').join('')+'上次取了 <b>'+order.take+'</b> 个</div>'
  }
  $('#docket').classList.remove('thanks');
}
function comparisonText(){
  return flavor(1)+'比'+flavor(0)+(order.delta>0?'多 ':'少 ')+Math.abs(order.delta)+' 个'
}
function renderEquation(){
  const p=usesBasket(order),last=order.kind==='collect',c=order.kind==='compare';
  terms.innerHTML=order.flavors.map((k,i)=>
    '<div class="term" style="'+paint(k)+'">'+cake(i)+'<b></b></div><em>'+(i===order.flavors.length-1?'＝':'＋')+'</em>'
  ).join('');
  terms.classList.toggle('tight',c);
  if(c||p){
    const icons=all('.term .pic');
    // 数量差和取货数都不专属于某一种口味。
    all('.term').forEach((term,i)=>{
      if(p||i===1)term.style.cssText='--tint:#fff0cc;--band:#b58545'
    });
    if(p)icons[0].outerHTML='<small>'+(last?'上次':'原有')+'</small>';
    icons[1].outerHTML='<small>'+(p?(last?'这次':'取走'):'相差')+'</small>';
    const op=terms.querySelector('em');
    if(p)op.textContent=last?'＋':'−';
    else op.outerHTML='<button id="sign" aria-label="选择加号或减号">?</button>'
  }
  if(order.kind==='change'){
    const sign=order.delta>0?'＋':'−';
    terms.lastElementChild.insertAdjacentHTML('beforebegin','<em>'+sign+'</em><div class="term" style="'+paint(order.flavors[order.index])+'">'+cake(order.index)+'<b></b></div>')
  }
  const add=order.kind==='add'||order.kind==='change';
  result.innerHTML='<span>合计</span>';
  totalInput.setAttribute('aria-label',add?'蛋糕总数':flavor(order.kind==='missing'?hole():1)+'蛋糕的个数');
  if(p||c){
    result.innerHTML=p?'<span>'+(last?'原单':'还剩')+'</span>':cake(1);
    totalInput.setAttribute('aria-label',p?(last?'两次合计':'剩余蛋糕数'):flavor(1)+'蛋糕的个数')
  }
  if(add||p||c)result.append(totalInput);
  else {
    result.insertAdjacentHTML('beforeend','<b>'+order.total+'</b>');
    if(order.kind==='missing')all('.term b')[hole()].replaceWith(totalInput)
  }
  const free=order.kind==='open';
  result.hidden=free;
  terms.classList.toggle('customTerms',free);
  if(free)terms.lastElementChild.remove();
  keys.hidden=free;
  $('#custom').hidden=!keys.hidden;
  $('#selectSign').hidden=!c;
  $('#reset').textContent=p||order.kind==='change'?'还原':'重装';
  $('#send').textContent=order.amend?'确认原单':order.bill?'算总数':order.swap?'试试搭配':order.pay?'去收银':p?'交给客人':'打包送出';
  if(c)all('[data-op]').forEach(btn=>{
    btn.textContent=order.given[0]+(btn.dataset.op==='+'?' ＋ ':' − ')+Math.abs(order.delta)
  });
  if(free){
    $('.ribbon').textContent='一共要 '+order.total+' 个';
    $('#pairs').innerHTML=previous.length?'<div class="past">'+previous.map(ns=>'<span>'+ns.join('＋')+'</span>').join('')+'</div>':
      '<div class="tip">每种至少装 1 个<br>每盒最多放 10 个</div>';
    $('#suggest').innerHTML=previous.length?'<div id="switches">'+[0,1].map(i=>
      '<button data-exchange="'+i+'" aria-label="把一个'+flavor(1-i)+'换成'+flavor(i)+'">'+cake(1-i)+'→'+cake(i)+'</button>'
      ).join('')+'</div>':(order.swap?'先配一份给客人看看':'搭好后，点「打包送出」');
  }
}
function begin(q=Bakery.make(nextKind()),again=false){
  tender=null;$('#cashier').hidden=true;$('#counter').classList.remove('takingCash');
  cancelDrag();clearMark();
  done=false;answer='';historyStack=[];order=q;
  sign='';choosing=q.kind==='compare';
  $('main').classList.toggle('comparison',choosing);
  $('main').classList.toggle('changing',q.kind==='change');
  $('#pickup').hidden=!usesBasket(q);
  $('#stock').hidden=!$('#pickup').hidden;
  if(!again)previous=[];
  counts=again?previous[previous.length-1].slice():Bakery.start(order);
  $('main').classList.toggle('three',order.flavors.length===3);
  boxes.innerHTML=order.flavors.map(()=>'<div class="box"></div>').join('');
  tray=all('.box');
  $('#friend').innerHTML='<div class="arrive">'+pic(faces[guest])+'</div>';
  $('#cat').disabled=false;cat(true);
  $('#sold').hidden=true;$('#till').hidden=false;
  decorate();
  renderOrder();renderEquation();draw();
  speak(again?'把一个换成另一种口味，试试看！':{
    add:q.subtotal?'装好啦，这两盒一共几个？':'点左边的蛋糕，装进盒子吧！',
    missing:'算出'+flavor(hole())+'有几个，填好再装盒。',
    open:'每种至少装一个，点蛋糕来搭配吧。',
    pickup:'点盒里的蛋糕放进篮里，还剩几个？',
    collect:'把剩下的装进篮里，两次共取几个？',
    compare:'先在右边选算式，再填数、装盒。',
    change:order.delta>0?'点左边加蛋糕，再算新的总数。':'点盒里的蛋糕取出来，再算总数。'
  }[order.kind]);
}
function renderBox(el,i,added){
  const k=order.flavors[i];
  el.style.cssText=paint(k);
  el.dataset.flavor=k;
  el.setAttribute('role','group');
  el.setAttribute('aria-label',flavours[k]+'蛋糕盒');
  const group=usesBasket(order)?'':'<button class="five" data-five="'+i+'" aria-label="加五个'+flavor(i)+'蛋糕" '+(counts[i]>5?'disabled':'')+'>＋5</button>';
  let html='<div class="boxlabel">'+cake(i)+'<span>'+flavours[k]+'盒</span>'+group+'</div>';
  for(let j=0;j<Bakery.BOX;j++){
    html+=j>=counts[i]?'<div class="cell"></div>':
      '<button class="cell '+(added&&j>=counts[i]-added?'added':'')+'" data-pos="'+i+'" aria-label="取出第'+(j+1)+'个'+flavours[k]+'蛋糕">'+cake(i)+'</button>';
  }
  el.innerHTML=html
}
function renderBasket(){
  const basket=$('#basket'),items=[];
  order.stock.forEach((n,i)=>{
    for(let j=counts[i];j<n;j++)items.push('<button class="cell" data-return="'+i+'" aria-label="放回一个'+flavor(i)+'">'+cake(i)+'</button>')
  });
  $('#bagTitle').textContent=order.kind==='collect'?'取完剩下的':'先取 '+order.take+' 个';
  $('#bagHelp').textContent='点篮里的蛋糕，可以放回去';
  basket.innerHTML=items.join('')+'<div class="cell"></div>'.repeat(Bakery.BOX-items.length)
}
function draw(added=-1,amount=1){
  rememberSoon();
  if(usesBasket(order))renderBasket();
  if(order.kind==='compare'){
    $('#sign').textContent=sign===''?'?':sign==='+'?'＋':'−';
    $('#selectSign').hidden=!choosing;
    keys.hidden=choosing
  }
  tray.forEach((el,i)=>renderBox(el,i,i===added?amount:0));
  all('.term').forEach((term,i)=>{
    const b=term.querySelector('b');
    if(!b)return;
    let n=order.given[i],name=flavor(i);
    switch(order.kind){
      case 'add':if(n!==counts[i])n=null;break;
      case 'open':n=counts[i]||null;break;
      case 'collect':n=i?(Bakery.sum(counts)?null:Bakery.sum(order.stock)):order.take;name=i?'这次':'上次';break;
      case 'pickup':n=i?order.take:order.total;name=i?'先取':'原有';break;
      case 'change':
        n=i<2?order.stock[i]:Math.abs(order.delta);
        name=i<2?'原有'+flavor(i):(order.delta>0?'多要':'少要')+flavor(order.index);
        break;
      case 'compare':if(i){n=Math.abs(order.delta);name='相差'}break
    }
    term.classList.toggle('ready',n!==null);
    term.setAttribute('aria-label',name+(n===null?'未装好':n+'个'));
    const value=n===null?'':String(n);
    if(b.textContent!==value)b.textContent=value
  });
  totalInput.disabled=choosing||!Bakery.inputEnabled(order,counts);
  if(totalInput.disabled)answer='';
  totalInput.value=answer;
  all('#keys button:not(#undo)').forEach(b=>b.disabled=totalInput.disabled);
  $('#send').disabled=choosing||(['add','collect'].includes(order.kind)&&totalInput.disabled);
  updateReset();
  $('#undo').disabled=!historyStack.length;
  $('#undoFree').hidden=order.kind!=='open';
  $('#undoFree').disabled=!historyStack.length;
  all('[data-exchange]').forEach((btn,i)=>btn.disabled=counts[1-i]<=1||counts[i]>=Bakery.BOX)
}
function updateReset(){
  rememberSoon();
  const initial=Bakery.start(order);
  $('#reset').disabled=!answer&&!sign&&!counts.some((n,i)=>n!==initial[i])
}
function saveStep(){
  historyStack.push({counts:counts.slice(),answer,sign,choosing});
  if(historyStack.length>60)historyStack.shift()
}
function moveCake(i,back=false){
  if(!usesBasket(order)||done||note.open||drag)return;
  const taken=Bakery.sum(order.stock)-Bakery.sum(counts);
  if(back&&counts[i]>=order.stock[i]||!back&&!counts[i])return;
  if(!back&&taken>=Bakery.BOX){speak('篮子满啦，点一下可以放回去。');return}
  saveStep();
  counts[i]+=back?1:-1;
  clearMark();draw(back?i:-1);cat();
  if(order.kind==='collect')speak(Bakery.sum(counts)?'两盒都要取完哦。':'都取完啦，两次一共拿了几个？');
  else speak('篮里是先拿走的，算算盒里还剩几个。')
}
function edit(k,i,dest,amount=1){
  if(done||note.open||tender||shopPanel.open)return;
  if(inShop()&&k!==null&&k>=ShopPlan.limit(shop))return;
  clearMark();
  const add=i===undefined;
  if(usesBasket(order)){if(!add)moveCake(i);return}
  if(add){
    i=order.flavors.indexOf(k);
    if(i<0){speak('这单没要'+flavours[k]+'，再看看订单。',true);cat(true);return}
    if(dest&&dest!==tray[i]){tray[i].classList.add('check');speak('请把'+flavours[k]+'放进'+flavours[k]+'盒。',true);cat(true);return}
    if(counts[i]+amount>Bakery.BOX){speak('每盒最多装 10 个，点一下可以取出。',true);return}
  }else if(!counts[i])return;
  saveStep();
  counts[i]+=add?amount:-1;
  draw(add?i:-1,amount);cat();
  const n=counts[i],target=order.given[i];
  if(order.kind==='add'&&!totalInput.disabled){speak('都装好啦！在等号后面填上总数吧。');cat(true)}
  else if(target!==null&&n>target)speak(flavor(i)+'装多啦，点盒里的蛋糕取出。',true);
  else if(amount===5)speak('这次装了 5 个，看看还要几个。');
  else if(order.kind==='open')speak('一共要 '+order.total+' 个，搭好就送出吧。');
  else if(order.kind==='compare')speak(choosing?'先选用加法还是减法。':'看看两盒的数量，和客人说的一样吗？');
  else if(order.kind==='change')speak('改好后，填上现在的总数。');
  else if(order.kind==='missing')speak(answer?'按你填的数装好，再打包。':'记得填上'+flavor(hole())+'的个数哦。');
  else if(n===target)speak(flavor(i)+'装好啦！看，算式里多了一个数。');
  else if(Bakery.sum(counts)===1)speak('装多了？点盒里的蛋糕就能取出。');
  else speak('需要帮忙数一数，就点我。')
}
function hint(){
  if(done||drag)return;
  if(tender){cashHint();return}
  if(!coach.hidden){hideCoach();speak('接下来交给你啦！');return}
  cat(true);clearMark();
  if(order.kind==='collect'){
    if(Bakery.sum(counts)){
      tray.forEach((el,i)=>el.classList.toggle('check',counts[i]>0));
      speak('点盒里剩下的蛋糕，把它们都放进篮子。')
    }else showCoach();
    return
  }
  if(order.kind==='pickup'){
    const t=order.total-Bakery.sum(counts);
    if(t!==order.take){$('#basket').classList.add('check');speak('篮里有 '+t+' 个，客人先取 '+order.take+' 个。')}
    else showCoach();
    return
  }
  if(order.kind==='add'){
    const i=order.given.findIndex((v,j)=>counts[j]!==v);
    if(i>=0){
      const diff=order.given[i]-counts[i];
      tray[i].querySelectorAll('.cell').forEach((cell,j)=>{
        if(j>=Math.min(counts[i],order.given[i])&&j<Math.max(counts[i],order.given[i]))cell.classList.add(diff>0?'guide':'excess')
      });
      speak(flavor(i)+'装了 '+counts[i]+' 个，'+(diff>0?'还差 ':'多了 ')+Math.abs(diff)+' 个。');
      return
    }
  }
  showCoach()
}
function sayError(r){
  const i=r.index;
  if(i!==undefined)tray[i].classList.add('check');
  if(r.error==='remain')speak('再找找，盒里还有蛋糕没取。');
  else if(r.error==='keep')speak(flavor(i)+'盒不用改，放回原来的数量。',true);
  else if(r.error==='change')speak('原来有 '+order.stock[i]+' 个，'+changeText()+'。',true);
  else if(r.error==='basket'){
    $('#basket').classList.add('check');
    speak(r.more?'取多了，点篮里的蛋糕放回去。':'篮里的还不够，再从盒里取吧。',true)
  }else if(r.error==='sign'){
    sign='';choosing=true;draw();
    speak('再想一想，'+flavor(1)+'要更多还是更少？',true)
  }
  else if(r.error==='box')speak(flavor(i)+(counts[i]>order.given[i]?'装多了，数一数吧。':'还不够，再数数吧。'),true);
  else if(r.error==='math'){
    const prompts={collect:'取对了！上次和这次合起来呢？',change:'两盒都改好啦，再算一次总数。',add:'蛋糕都装对了！再算一算吧。',pickup:'先拿的对啦，算算还剩几个。',compare:'算式选对了，再算一算吧。',missing:'加起来要有 '+order.total+' 个，再算算吧。'};
    speak(prompts[order.kind],true);
    answer='';totalInput.value=''
  }else if(r.error==='blank')speak(order.kind==='pickup'?'请填上还剩几个。':(['add','change','collect'].includes(order.kind))?'在等号后填上总数吧。':'请在问号处填上'+flavor(order.kind==='missing'?hole():1)+'的个数。');
  else if(r.error==='match')speak('算对啦！再把'+flavor(i)+'盒装成你填的数。');
  else if(r.error==='empty')speak('别忘了，'+flavor(i)+'也要装哦。',true);
  else if(r.error==='sum')speak((r.more?'装多啦！':'还不够！')+'两盒加起来要 '+order.total+' 个。',true);
  else if(r.error==='again')speak('这两盒和上次一样，换个分法吧。');
  else speak('再看看订单吧。',true);
  cat(true)
}
function send(){
  if(done||note.open||drag||shopPanel.open||tender)return;
  rememberSoon();totalInput.blur();clearMark();
  const receipt=Bakery.check(order,counts,answer,previous,sign);
  if(receipt.error){sayError(receipt);return}
  if(inShop()){
    const next=ShopPlan.follow(order,counts);
    if(next){secondStep(next);return}
    if(order.pay){openCash([]);return}
  }
  finishSale(receipt)
}
function finishSale(receipt,resuming=false){
  if(!resuming){
    keepSlip(order,counts,receipt);
    if(order.kind==='open')previous.push(counts.slice());
    if(inShop())ShopPlan.record(shop,order,guest,counts)
  }
  tender=null;$('#cashier').hidden=true;$('#counter').classList.remove('takingCash');
  done=true;cat(true);$('#cat').disabled=true;
  all('.five').forEach(b=>b.hidden=true);
  all('.flavour,[data-pos],[data-return]').forEach(b=>b.disabled=true);
  $('#till').hidden=true;$('#sold').hidden=false;
  $('#another').hidden=inShop()||order.kind!=='open'||previous.length===Bakery.choices(order).length;
  $('#next').textContent='下一位客人';
  $('#buyer').textContent=names[guest]+'接过蛋糕';
  $('#docket').classList.add('thanks');
  if(order.kind==='change')$('.original').textContent='新单';
  all('.want span').forEach((el,i)=>el.innerHTML=counts[i]+'<small>个</small>');
  speak(order.kind==='open'?($('#another').hidden?'每种搭配你都找到了！':'谢谢！这个搭配我很喜欢！'):thanks[guest]);
  $('#sum').textContent=receipt.line;
  $('#split').textContent=order.kind==='missing'?order.total+' − '+Bakery.sum(counts.slice(0,-1))+' ＝ '+counts.at(-1):receipt.label;
  if(order.kind==='pickup'){
    if(!resuming)pending={guest,ticket:Bakery.reserve(order,counts),wait:2};
    if(mode==='pickup')$('#next').textContent='再来取货';
    $('#buyer').textContent=names[guest]+'取走了 '+order.take+' 个';
    const remaining=counts.map((n,i)=>n?cake(i):'').join('');
    $('#req').innerHTML='<div class="ticket">'+remaining+'店里还留着 <b>'+Bakery.sum(counts)+'</b> 个</div>';
    $('#split').textContent='还留着 '+Bakery.sum(counts)+' 个';
    $('#bagTitle').textContent='已取 '+order.take+' 个';
    $('#bagHelp').textContent='已交给'+names[guest];
    speak('谢谢！剩下的我晚点来拿。')
  }else if(order.kind==='collect'){
    $('#buyer').textContent=names[guest]+'取完蛋糕啦';
    $('#req').innerHTML='<div class="ticket">两次一共取了 <b>'+order.total+'</b> 个</div>';
    $('#bagTitle').textContent='这次取 '+Bakery.sum(order.stock)+' 个';
    $('#bagHelp').textContent='已交给'+names[guest];
    speak('谢谢你帮我留好，一个都没少！')
  }
  if(inShop())saleMessage();
  rememberSoon();
  tray.forEach((el,i)=>{
    const label=counts[i]?'<span>'+counts[i]+'</span>':'已取完';
    el.classList.toggle('empty',!counts[i]);
    el.insertAdjacentHTML('beforeend','<div class="lid" style="animation-delay:'+(.18*i)+'s">'+label+'</div>')
  })
}
function key(v){
  if(done||note.open||drag||shopPanel.open||tender)return;
  hideCoach();
  if(v==='撤销'){
    if(historyStack.length){
      const last=historyStack.pop();counts=last.counts;answer=last.answer;sign=last.sign;choosing=last.choosing;
      clearMark();draw();speak('已撤销，接着装吧。')
    }
    return
  }
  if(totalInput.disabled)return;
  if(v==='退')answer=answer.slice(0,-1);
  else if(answer.length>=2||answer==='0')answer=v;
  else answer+=v;
  totalInput.value=answer;
  updateReset()
}
$('#stock').innerHTML=flavours.map((f,k)=>'<button class="flavour" style="'+paint(k)+'" data-add="'+k+'" aria-label="装一个'+f+'蛋糕">'+pic(cakes[k])+'<span>'+f+'<b>＋</b></span></button>').join('');
keys.innerHTML=[1,2,3,4,5,6,7,8,9,'撤销',0,'退'].map(x=>'<button class="key '+(x==='撤销'?'alt':'')+'" data-k="'+x+'" '+(x==='撤销'?'id="undo"':x==='退'?'id="erase" aria-label="退格"':'')+'>'+(x==='退'?'⌫':x)+'</button>').join('');
keys.onclick=e=>{if(e.target.dataset.k)key(e.target.dataset.k)};
$('#reset').onclick=()=>{
  if(done||drag)return;
  saveStep();counts=Bakery.start(order);answer='';sign='';choosing=order.kind==='compare';clearMark();draw();speak('已经还原，点撤销能恢复。')
};
function chooseSign(op){
  if(order.kind!=='compare'||done||drag||tender)return;
  sign=op;choosing=false;answer='';draw();clearMark();
  speak('填好问号，再按算出的数量装盒。')
}
$('#selectSign').onclick=e=>{if(e.target.dataset.op)chooseSign(e.target.dataset.op)};
terms.onclick=e=>{
  if(!done&&e.target.id==='sign'){hideCoach();choosing=true;draw();speak('要换个算式吗？')}
};
$('#basket').onclick=e=>{
  const cell=e.target.closest('[data-return]');
  if(cell&&e.detail===0)moveCake(+cell.dataset.return,true)
};
$('#suggest').onclick=e=>{
  const btn=e.target.closest('[data-exchange]');
  if(!btn||done||drag||order.kind!=='open')return;
  const i=Number(btn.dataset.exchange);
  if(counts[1-i]<=1||counts[i]>=Bakery.BOX)return;
  saveStep();counts[1-i]--;counts[i]++;
  clearMark();draw(i);
  speak('换了一个口味，总数变了吗？')
};
$('#undoFree').onclick=()=>key('撤销');
$('#send').onclick=send;
$('#next').onclick=()=>{if(done)advance()};
$('#another').onclick=()=>{if(done&&order.kind==='open')begin(order,true)};
$('#cat').onclick=hint;
boxes.onclick=e=>{
  if(drag)return;
  const group=e.target.closest('[data-five]');
  if(group){edit(order.flavors[+group.dataset.five],undefined,null,5);return}
  const cell=e.target.closest('[data-pos]');
  if(cell&&e.detail===0)edit(null,+cell.dataset.pos)
};
// 点击与拖放共用一次提交。捕捉指针后以手指抬起的位置确定目的地。
$('#stock').onclick=e=>{
  const el=e.target.closest('[data-add]');
  if(el&&e.detail===0&&!drag)edit(+el.dataset.add)
};
const board=$('main');
board.addEventListener('pointerdown',e=>{
  const el=e.target.closest('[data-add],[data-pos],[data-return]');
  if(!el||el.disabled||done||drag||!e.isPrimary||e.button!==0||note.open)return;
  const from=el.hasAttribute('data-add')?'stock':el.hasAttribute('data-pos')?'box':'bag';
  const i=from==='stock'?order.flavors.indexOf(+el.dataset.add):+(el.dataset.pos??el.dataset.return);
  const k=from==='stock'?+el.dataset.add:order.flavors[i];
  el.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,k,i,from}
});
function dropAt(e){
  return document.elementFromPoint(e.clientX,e.clientY)?.closest('.box,#pickup,#stock')
}
board.addEventListener('pointermove',e=>{
  const d=drag;
  if(!d||d.id!==e.pointerId)return;
  if(!d.ghost&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<12)return;
  if(!d.ghost){
    const g=document.createElement('div');
    g.className='flying';g.innerHTML=pic(cakes[d.k]);
    g.style.width=tray[0].getBoundingClientRect().width*.2+'px';board.append(g);d.ghost=g
  }
  const w=d.ghost.offsetWidth;
  d.ghost.style.left=e.clientX-w/2+'px';d.ghost.style.top=e.clientY-w*.75+'px';
  const dest=dropAt(e);
  tray.forEach(t=>t.classList.toggle('drop',d.from!=='box'&&dest===t&&t===tray[d.i]));
  $('#basket').classList.toggle('drop',d.from==='box'&&dest===$('#pickup'));
  $('#stock').classList.toggle('backdrop',d.from==='box'&&dest===$('#stock'))
});
board.addEventListener('pointerup',e=>{
  const d=drag;
  if(!d||d.id!==e.pointerId)return;
  const dest=dropAt(e),tap=!d.ghost&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<14;
  cancelDrag();
  if(d.from==='stock'){
    if(tap||tray.includes(dest))edit(d.k,undefined,tap?null:dest)
  }else if(d.from==='bag'){
    if(tap||dest===tray[d.i])moveCake(d.i,true);
    else if(tray.includes(dest))speak('请放回'+flavor(d.i)+'盒。')
  }else if(tap||dest===$(usesBasket(order)?'#pickup':'#stock'))edit(null,d.i)
});
for(const type of ['pointercancel','lostpointercapture']){
  board.addEventListener(type,e=>{if(drag?.id===e.pointerId)cancelDrag()})
}
function cancelDrag(){
  drag?.ghost?.remove();drag=null;
  all('.drop,.backdrop').forEach(t=>t.classList.remove('drop','backdrop'))
}
window.addEventListener('hashchange',()=>{
  const requested=location.hash.slice(1)||'shop';
  cancelDrag();if(note.open)note.close();if(shopPanel.open)shopPanel.close();switchMode(requested);
  if(inShop()&&shop.stage!=='active')openShop()
});
window.addEventListener('blur',cancelDrag);
window.addEventListener('resize',cancelDrag);
totalInput.addEventListener('focus',()=>hideCoach());
totalInput.addEventListener('input',()=>{
  if(done||totalInput.disabled)return;
  hideCoach();
  answer=totalInput.value.normalize('NFKC').replace(/[^0-9]/g,'').replace(/^0+(?=\d)/,'').slice(0,2);
  if(totalInput.value!==answer)totalInput.value=answer;
  if(speech.classList.contains('fix')&&answer)speak('再检查一下，填好就能交单。');
  updateReset()
});
let viaTab=false;
window.addEventListener('pointerdown',()=>viaTab=false);
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing||note.open||shopPanel.open)return;
  if(tender){if(e.key==='Enter'&&!e.repeat&&e.target.tagName!=='BUTTON'){e.preventDefault();payOut()}return}
  if(e.key==='Escape'&&!coach.hidden){hideCoach();return}
  if(e.key==='Tab'){viaTab=true;return}
  if(done)return;
  if(order.kind==='compare'&&['+','-'].includes(e.key)){
    e.preventDefault();chooseSign(e.key);return
  }
  if(e.key==='Enter'){
    if(viaTab&&e.target.tagName==='BUTTON')return;
    e.preventDefault();
    if(!e.repeat)send();
    return
  }
  if(e.target===totalInput)return;
  if(/^[0-9]$/.test(e.key)||e.key==='Backspace'||e.key==='Delete'){
    e.preventDefault();viaTab=false;
    if(!e.repeat)key(e.key.length===1?e.key:'退')
  }
});
