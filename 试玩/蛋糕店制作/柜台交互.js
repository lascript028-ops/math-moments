'use strict';
const board=$('main'),note=$('#book'),speech=$('#say'),totalInput=$('#value'),keys=$('#keys');
const pic=type=>'<i class="pic '+type+'" aria-hidden="true"></i>';
const cake=i=>pic(cakes[order.flavors[i]]);
const flavor=i=>flavours[order.flavors[i]];
const namesOfModes={mix:['自由接单','各种订单轮流来。'],...Bakery.menu};
let mode=location.hash.slice(1);
if(!Object.hasOwn(namesOfModes,mode))mode='shop';
const inShop=()=>mode==='shop';
const usesBasket=q=>q.kind==='pickup'||q.kind==='collect';
const desks=new Map();
let order,counts,answer,middle,pair,sign,choosing,previous,historyStack,phase,done;
let marked='',seal='',handWrap=false,bySlip=false;
let tender=null,pending=null,guest=Math.floor(Math.random()*7),queue=[],deck=[];
function speak(s,fix=false){speech.textContent=s;speech.className=fix?'fix':''}
function cat(paw=false){$('#cat').innerHTML=pic(paw?'paw':'rest')}
function clearMark(){hideCoach();all('.guide,.excess,.check').forEach(b=>b.classList.remove('guide','excess','check'))}
function busy(){return drag||note.open||shopPanel.open||talkIndex>=0}
function nextKind(){
  if(mode!=='mix')return mode;
  if(!deck.length)deck=Bakery.round();
  return deck.shift()
}
function nextGuest(){
  const allowed=i=>i!==guest&&i!==pending?.guest;
  const size=shop.edition===3?names.length:7;
  if(!queue.some(allowed))queue=Bakery.sample(names.slice(0,size).map((_,i)=>i),size,Math.random);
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
  nextGuest();
  const kind=nextKind();
  let next=Bakery.make(kind);
  // 单练连续接同类订单时，换口味之外也换数字。
  if(order?.kind===kind){
    const numbers=q=>[...q.given,...(q.stock||[]),q.take,q.total,q.delta].join(',');
    for(let i=0;i<6&&numbers(next)===numbers(order);i++)next=Bakery.make(kind)
  }
  begin(next)
}
function currentDesk(){
  if(atFair())return {market:1,w:counter11,talk:talkIndex,money:till11};
  return {...(till11?{money:till11}:{}),guest,queue,deck,order,counts,answer,...(talkIndex>=0?{talkIndex}:{}),middle,pair,phase,historyStack,previous,pending,done,sign,choosing,tender,...(bySlip?{bySlip}:{}),...(seal?{seal}:{}),...(handWrap?{handWrap}:{}),...(order.model&&['model','calc'].includes(phase)?{row:slide?slide.start:rowValue}:{})}
}
function restoreDesk(saved){
  if(atFair()){startFair(saved);return}
  guest=saved.guest;queue=saved.queue;deck=saved.deck;pending=saved.pending;
  previous=saved.previous;
  begin(saved.order,previous.length>0);
  counts=saved.counts;answer=saved.answer;sign=saved.sign;choosing=saved.choosing;
  middle=saved.middle??null;seal=saved.seal||'';handWrap=!!saved.handWrap;bySlip=!!saved.bySlip;
  // local.1 的空小计表示尚在第一步；更早版本只填总数。已经装的蛋糕随单保留。
  if(saved.phase===undefined){
    pair=Bakery.paths(order).length&&saved.middle!==undefined?'01':'';
    const adapt=ns=>{
      if(order.kind!=='change')return ns;
      // 旧版允许误改任一盒。进入新版时把非目标盒恢复为原单，目标盒保留有效进度。
      const i=order.index,original=order.stock[i],target=original+order.delta;
      const kept=order.stock.slice();
      kept[i]=Math.max(Math.min(original,target),Math.min(Math.max(original,target),ns[i]));
      return kept
    };
    counts=adapt(counts);
    historyStack=saved.historyStack.map(t=>adapt(t.counts));
    if(!saved.done&&!saved.tender&&!choosing&&answer===String(Bakery.result(order))&&
       (!pair||middle!==null)&&!order.amend&&!order.bill&&
       (order.kind!=='compare'||sign===(order.delta>0?'+':'-')))phase='pack'
  }else{
    pair=saved.pair;phase=saved.phase;historyStack=saved.historyStack
  }
  if(order.kind==='compare'&&sign!==(order.delta>0?'+':'-')){
    sign='';choosing=true
  }
  if(order.model&&saved.row!==undefined)rowValue=saved.row;
  if(saved.money)till11=saved.money;
  if(saved.done){
    const prior=order.kind==='open'?previous.slice(0,-1):previous;
    finishSale(Bakery.check(order,counts,answer,prior,sign),true);return
  }
  if(saved.tender)openCash(saved.tender,saved.money);
  else showPhase(phase);
  if(saved.talkIndex!==undefined)showTalk(saved.talkIndex);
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
function comparison(q){
  if(q.sisters)return '妹妹比我多 '+q.delta+' 个';
  if(q.withGuest!==undefined)return q.inverse?names[guest]+'比'+names[q.withGuest]+(q.delta<0?'多 ':'少 ')+Math.abs(q.delta)+' 个':
    names[q.withGuest]+'比'+names[guest]+(q.delta>0?'多 ':'少 ')+Math.abs(q.delta)+' 个';
  const i=q.inverse?0:1;
  const diff=q.inverse?-q.delta:q.delta;
  return flavor(i)+'比'+flavor(1-i)+(diff>0?'多 ':'少 ')+Math.abs(diff)+' 个'
}
// 营业时先决定孩子这一单需要做什么。已经动手装过的旧订单继续原步骤。
function afterMath(q){
  if(q.model&&q.kind==='change')return q.pay?'cash':'sold';
  if(q.model&&q.kind==='compare'&&!inShop())return 'wrap';
  if(!inShop()||q.kind==='change'||q.kind==='pickup'||q.amend||q.bill)return 'pack';
  if(q.kind==='collect')return q.pay?'cash':'sold';
  if(counts.some(Boolean)||historyStack.length||shop.day===0&&shop.slot===0)return 'pack';
  return q.pay?'cash':'wrap'
}
function begin(q=Bakery.make(nextKind()),again=false){
  resetStall();
  cancelSlide();cancelDrag();clearMark();closeTalk();afterTalk=null;
  order=q;done=false;tender=null;historyStack=[];answer='';sign='';choosing=q.kind==='compare';
  seal='';handWrap=false;bySlip=false;marked='';middle=q.confirmed||q.showOld?Bakery.sum(q.stock):null;pair=q.confirmed||q.showOld?'01':'';
  if(!again)previous=[];
  counts=again?previous.at(-1).slice():Bakery.start(q);
  const joined=again||q.confirmed||q.subtotal;
  if(!joined||!$('#friend .'+faces[guest]))$('#friend').innerHTML='<div class="arrive">'+facePair(guest,q.withGuest)+'</div>';
  $('#friend').setAttribute('aria-label','再看'+names[guest]+'的要求');
  decorate();
  rowValue=q.model?Bakery.reference(q):0;
  showPhase(Bakery.firstPhase(q))
}
function showPhase(next){
  $('#stall').hidden=true;board.classList.remove('pay11');
  clearFlights();cancelSlide();clearMark();clearCopy();totalInput.blur();
  phase=next;board.dataset.phase=next;board.dataset.kind=order.kind;
  board.classList.toggle('three',order.given.length===3);
  const panels={calc:'till',model:'modelBoard',pack:'packing',wrap:'wrapPanel',cash:'cashier',sold:'sold'};
  for(const [key,id] of Object.entries(panels))$('#'+id).hidden=key!==next;
  $('#'+next+'Note').append(speech);speak('');
  $('#cat').disabled=next==='sold'||next==='wrap';cat(next==='sold'||next==='wrap');
  renderOrder();
  if(next==='calc')renderEquation();
  if(next==='model')buildRows();
  if(next==='pack')buildPacking();
  if(next==='wrap')buildWrapping();
  $('#friend').classList.remove('delighted');
  $('#friend').disabled=next==='sold';
  if(!['calc','cash','pack'].includes(next))focusTask();
  rememberSoon()
}
function trail(){
  const q=order,doneHere=phase==='sold';
  const steps=[];
  if(q.confirmed)steps.push(['原单','before']);
  if(q.subtotal)steps.push(['比较','before']);
  if(q.swapAgain)steps.push(['搭配','before']);
  if(q.model&&q.kind==='change'){
    const adjusted=phase==='model'||middle!==null&&pair!=='01';
    if(adjusted)steps.push(['改一盒','model']);
    steps.push([adjusted?'合计':'改单','calc'])
  }else if(!Bakery.startsWithBoxes(q)){
    steps.push([q.kind==='change'?'改单':q.kind==='compare'?'比较':q.amend?'原单':q.subtotal?'合计':q.kind==='collect'?'两趟合计':'记单',phase==='model'?'model':'calc'])
  }
  if(q.bill)steps.push(['合计','later']);
  const manual=handWrap||phase==='pack'||phase==='calc'&&afterMath(q)==='pack'&&!q.amend&&!q.bill||
    doneHere&&!seal&&!q.pay&&q.kind!=='collect'&&!q.model;
  if(manual||q.kind==='open'||q.kind==='change'&&!q.model||q.kind==='pickup'||q.fillBox){
    steps.push([q.fillBox?'补一盒':q.kind==='change'?(q.delta>0?'添蛋糕':'拿蛋糕'):usesBasket(q)?'取货':q.swapAgain?'换口味':q.kind==='open'?'搭配':'装盒','pack'])
  }
  if(q.swap)steps.push(['换口味','later']);
  if(handWrap||phase==='wrap'||seal||(phase==='calc'||phase==='model')&&!q.amend&&(q.bill?!q.pay:afterMath(q)==='wrap'))steps.push(['封盒','wrap']);
  if(q.pay)steps.push([shop.edition===3?'收银':'找零','cash']);
  steps.push([q.kind==='pickup'?'留好':'交货','sold']);
  const now=steps.findIndex(s=>s[1]===phase);
  $('#trail').innerHTML=steps.map(([name],i)=>'<span '+(now===i?'aria-current="step"':'')+' class="'+(i<now||doneHere?'past':'')+'">'+
    (i<now||doneHere?'✓ ':'')+name+'</span>').join('<i>›</i>')
}
function renderOrder(){
  const q=order,who=names[guest],packed=phase==='pack';
  let title='',line='';
  const item=(i,n)=>'<span class="want">'+cake(i)+'<small>'+flavor(i)+'</small><b>'+n+'</b></span>';
  const portions=ns=>ns.map((n,i)=>item(i,n??'?')).join('');
  const text=s=>'<span class="ticket">'+s+'</span>';
  if(phase==='sold'){
    title=q.kind==='pickup'?'谢谢，剩下的晚点拿！':seal?stickers[seal].thanks:
      q.kind==='collect'?'正好拿齐！谢谢你帮我留着。':q.kind==='change'?'现在刚刚好，谢谢你！':q.pay?(shop.edition===3?'收好啦，谢谢你！':'零钱收到了，谢谢！'):'谢谢小店长！';
    line=q.kind==='pickup'?text('取走 '+q.take+' 个 · 留店 '+Bakery.sum(counts)+' 个'):
      q.kind==='collect'?text('两趟共取了 '+q.total+' 个'):portions(counts)
  }else if(phase==='wrap'){
    title=['帮我挑张贴纸吧！','给礼盒贴个好看的吧！','这份礼物要送给好朋友。'][(shop.slot+guest)%3];
    line=portions(counts)
  }else if(phase==='cash'){
    title=shop.edition===3?(q.withGuest===5?'小羊来付钱！':q.kind==='collect'?'两趟一起付！':'给你！'):q.kind==='collect'?'两趟一起付，给你 '+q.pay+' 元。':'给你 '+q.pay+' 元。';
    line=text((q.kind==='collect'?'两趟共 ':'已装好 ')+q.total+' 个 · 每个 1 元')
  }else switch(q.kind){
    case 'add':
      title=q.amend?'先帮我记下这两盒。':q.subtotal?'两盒合起来有几个？':
        inShop()&&shop.day===0?(shop.slot?'这些够我们一起野餐啦！':'野餐去啦！我想带这两种。'):
        q.pay?'我想把这些都带走。':['这些要送给好朋友。','请把这些包起来吧！','我想带这些去分享。'][guest%3];
      line=portions(q.given);break;
    case 'missing':
      title='一共 '+q.total+' 个，剩下的要'+flavor(q.given.length-1)+'。';
      line=portions(packed&&!q.fillBox?Bakery.targets(q,answer):q.given);break;
    case 'open':
      if(!q.swapAgain&&previous.length){
        title='还是 '+q.total+' 个，换一种搭配吧。';
        line='<div class="pastPairs"><b>试过</b><div>'+previous.map(ns=>'<span>'+ns.join('＋')+'</span>').join('')+'</div></div>';
        break
      }
      title=q.moreBy?'把 '+q.moreBy+' 个'+flavor(1-q.more)+'换成'+flavor(q.more)+'吧！':
        q.more!==undefined?flavor(q.more)+'多放点，还是 '+q.total+' 个。':
        q.swapAgain?'换个搭配，还是 '+q.total+' 个。':'一共 '+q.total+' 个，两种都要。';
      line=q.swapAgain?text('刚才')+portions(previous.at(-1)):cake(0)+text(flavor(0)+' 和 '+flavor(1))+cake(1);break;
    case 'compare':
      title=comparison(q)+'。';
      line=portions(packed?Bakery.targets(q,answer):q.given);break;
    case 'change':
      title=(q.confirmed&&!packed&&pair==='01'&&phase==='calc'?'等等！':'')+changeText()+'。';
      line=packed?cake(q.index)+text('新单一共 '+answer+' 个'):text(q.showOld?'原来 '+Bakery.sum(q.stock)+' 个':'原单')+portions(q.stock);break;
    case 'pickup':
      title='我先拿 '+q.take+' 个，哪种都行。';
      line=text('一共 '+q.total+' 个，剩下的帮我留着。');break;
    case 'collect':
      title=q.tag?'我回来啦！上次拿了 '+q.take+' 个。':'刚才拿了 '+q.take+' 个，我来拿剩下的。';
      line=(canReadTicket()?'<button id="readTag" aria-label="查看'+stickers[q.tag].name+'留货单">'+claimBadge(q.tag)+'</button>':
        q.tag?claimBadge(q.tag):text('留店'))+portions(q.stock);break
  }
  $('#buyer').innerHTML='<b>'+who+'</b><span>'+title+'</span>';
  $('#req').innerHTML=line;trail()
}

const canReadTicket=()=>phase==='calc'&&order.kind==='collect'&&order.tag&&!pair&&order.stock.every(Boolean);
function readTicket(){
  if(!canReadTicket()||busy())return;
  hideCoach();marked='';pair='12';bySlip=true;
  middle=Bakery.sum(order.stock);
  if(answer===String(middle))answer='';
  carryStep($('#readTag'),renderEquation)
}
$('#req').addEventListener('click',e=>{if(e.target.closest('#readTag'))readTicket()});
const selectedPath=()=>Bakery.paths(order).find(r=>r.id===pair);
const isFirst=()=>!!pair&&middle===null;
const signText=op=>op==='+'?'＋':op==='-'?'−':'?';
function question(){
  const q=order;
  if(isFirst()){
    if(q.kind==='collect')return pair==='12'?'这次带走几个？':'上次和这一盒共几个？';
    if(q.kind==='change')return pair==='01'?'原来两盒一共几个？':flavor(q.index)+'改成几个？';
    if(q.kind==='missing')return pair==='12'?'这两盒一共几个？':'先减一盒，还剩几个？';
    return '这两盒一共几个？'
  }
  switch(q.kind){
    case 'missing':return flavor(q.given.length-1)+'要几个？';
    case 'compare':return (q.sisters?'妹妹':q.withGuest===undefined?flavor(1):names[q.withGuest])+'要几个？';
    case 'change':return '改完后一共几个？';
    case 'pickup':return '店里还要留几个？';
    case 'collect':return '两次一共拿几个？';
    default:return q.amend?'原单一共几个？':q.pay?'一共几个蛋糕？':'一共要几个？'
  }
}
function termsFor(q){
  const item=(n,i,label)=>({n,i,label:label??flavor(i)});
  const [a,b,c]=q.given;
  switch(q.kind){
    case 'missing':return b===null?[item(a,0),item(null,1),item(q.total,null,'总数')]:
      [item(q.total,null,'总数'),item(a,0),item(b,1),item(null,2)];
    case 'compare':return [item(a,0,q.withGuest===undefined?undefined:names[guest]),item(Math.abs(q.delta),null,'相差'),item(null,1,q.sisters?'妹妹':q.withGuest===undefined?undefined:names[q.withGuest])];
    case 'pickup':return [item(q.total,null,'一共'),item(q.take,null,'先取'),item(null,null,'留店')];
    case 'collect':return [item(q.take,null,'上次'),...(Bakery.paths(q).length?
      q.stock.map((n,i)=>item(n,i)):[item(Bakery.sum(q.stock),null,'这次')]),item(null,null,'两次')];
    case 'change':return [item(q.stock[0],0),item(q.stock[1],1),item(Math.abs(q.delta),q.index,q.delta>0?'多要':'少要'),item(null,null,'新单')];
    default:return [...q.given.map((n,i)=>item(n,i)),item(null,null,'一共')]
  }
}
function calcNote(){
  const q=order;
  if(keptMat)return '点小盘可以接着摆。';
  if(marked)return '再点一个数，先算这一组。';
  if(choosing)return q.inverse?'要算'+flavor(1)+'，它比'+flavor(0)+'多还是少？':comparison(q)+'。';
  if(q.kind==='missing'&&pair==='12'){
    return isFirst()?'两盒都要减，先把它们加起来。':'从总数里减去这 '+middle+' 个。'
  }
  if(isFirst())return '先填下面的小算式。';
  if(q.kind==='change'&&middle!==null&&pair!=='01')return flavor(q.index)+'改成 '+middle+' 个，再加另一盒。';
  if(bySlip)return '这次拿 '+middle+' 个，加上上次拿的。';
  if(middle!==null)return q.confirmed?'原单已记好，用 '+middle+' 接着算。':'用 '+middle+' 接着算。';
  if(canReadTicket())return '点贴纸看上次留了几个，也能自己算。';
  if(Bakery.paths(q).length)return '可以直接填，也能点两个数或拖到一起。';
  if(q.kind==='compare')return '想换算式？点一下加号或减号。';
  if(q.kind==='pickup')return '先算留下的，再帮客人取货。';
  if(q.kind==='collect')return '把两次取的合起来。';
  if(q.amend)return '先和客人核对数量。';
  if(q.subtotal)return '两种口味都记好了，算算总数。';
  if(q.kind==='missing')return '想一想，还差几个？';
  return afterMath(q)==='pack'?'先记下总数，再去装盒。':'你来算，粥粥来装盒。'
}
function offerRows(){
  if(order.model)return true;
  // 单练保留先算后装，也可以在还没动过盒子时，直接改用两排蛋糕。
  if(inShop()||order.bill||order.confirmed||!['change','compare'].includes(order.kind)||historyStack.length)return false;
  const base=Bakery.start(order);
  return counts.every((v,i)=>v===base[i])
}
function renderEquation(){
  clearCopy();
  const q=order,ways=Bakery.paths(q),route=selectedPath(),ops=Bakery.expression(q);
  const root=$('#amount'),work=$('#working');
  const labels=termsFor(q);
  if(q.kind==='collect')renderOrder();
  if(route)labels.pop(); // 工作行已有填空，原式只保留三个已知数。
  const opAfter=i=>{
    if(i===labels.length-1)return '';
    if(!route&&i===labels.length-2)return '<em>＝</em>';
    if(q.kind==='compare'&&choosing)return '<em class="chooseMark">?</em>';
    if(q.kind==='compare')return '<button id="sign" aria-label="重选加减号">'+signText(sign)+'</button>';
    return '<em>'+signText(q.kind==='missing'&&q.given.length===2?'+':ops[2*i+1])+'</em>'
  };
  const goal=question();
  $('#question').textContent=goal;
  root.className=(route?'compact ':'')+(ways.length?'long':'');
  root.innerHTML=labels.map(({n,i,label},j)=>{
    const color=i===null?'--band:#b47a41;--tint:#ffebb9':paint(q.flavors[i]);
    const token=n!==null?'<strong>'+n+'</strong>':choosing?'<strong class="unknown"></strong>':'<span class="fill"></span>';
    const pickable=ways.length&&!route&&j<3;
    const tag=pickable?'button':'span';
    const attrs=pickable?' data-term="'+j+'" aria-pressed="'+(marked===String(j))+'"':'';
    return '<'+tag+attrs+' class="term '+(route?.id.includes(j)?'chosen':'')+'" style="'+color+'">'+
      '<small>'+(i===null?'':cake(i))+label+'</small>'+token+'</'+tag+'>'+opAfter(j)
  }).join('');
  const equation=parts=>Bakery.format(parts);
  if(route){
    const small=isFirst()?route.first:Bakery.resolveStep(route,middle);
    const previousStep=q.tenLid&&pair==='12'&&middle===10?lid11(q)+' 10 个':bySlip?'留了 '+middle+' 个':middle===null?'先算':equation(route.first)+' ＝ '+middle+' ✓';
    work.innerHTML='<div class="stepLine"><span>'+previousStep+'</span>'+
      '<b>'+small.map((term,i)=>!isFirst()&&route.second[i]===null?'<span class="carried">'+term+'</span>':equation([term])).join(' ')+' ＝</b><span class="fill"></span></div>'+
      (q.confirmed?'':'<button id="changePair">换算法</button>')
  }else if(ways.length){
    const groups=new Map();
    ways.forEach(r=>{
      const name=equation(r.first);
      if(!groups.has(name))groups.set(name,[]);
      groups.get(name).push(r.id)
    });
    const ticket=canReadTicket()?'<button id="useTicket" aria-label="用留货单上的数量">'+stickerPic(q.tag)+'看小票</button>':'<span>先算</span>';
    work.innerHTML='<div id="pairs">'+ticket+[...groups].map(([name,ids])=>
      '<button data-pair="'+ids[0]+'" data-options="'+ids.join(' ')+'" aria-label="先算 '+name+'">'+name+'</button>').join('')+'</div>'
  }else work.innerHTML=q.compared?'<span class="pastCalc">'+q.given[0]+(q.compared>0?' ＋ ':' − ')+Math.abs(q.compared)+' ＝ '+q.given[1]+' ✓</span>':'';
  if(q.model&&pair&&pair!=='01'&&middle!==null)rowValue=middle;
  if(offerRows()&&(!route||q.confirmed)){
    const target=$('#pairs')||work;
    target.insertAdjacentHTML('beforeend','<button id="useHands">'+(q.kind==='compare'?'摆一摆':pair&&pair!=='01'?'看这盒':'动手改')+'</button>')
  }
  if(!choosing)(route?work:root).querySelector('.fill').append(totalInput);
  totalInput.setAttribute('aria-label',goal);
  totalInput.hidden=choosing;totalInput.disabled=choosing;totalInput.value=answer;
  $('#buttons').hidden=choosing;$('#selectSign').hidden=!choosing;
  if(choosing)all('[data-op]').forEach(b=>b.textContent=equation([q.given[0],b.dataset.op,Math.abs(q.delta)]));
  const next=afterMath(q);
  $('#checkAnswer').textContent=isFirst()?'记下这一步':q.amend?'确认原单':q.bill?'算总数':q.kind==='change'&&!q.model?'去改'+flavor(q.index)+'盒':
    next==='wrap'?'去封盒':next==='cash'?(q.kind==='collect'?'两趟一起收钱':'装好去收银'):next==='sold'?'交给'+names[guest]:usesBasket(q)?'去取货':'去装盒';
  if(q.tenLid&&!route){
    const lid=$('[data-options~="12"]');
    if(lid){
      lid.className='tenLid';lid.innerHTML=lid11(q)+'<span>'+q.given[0]+' ＋ '+q.given[1]+'<small>扣上盒盖</small></span>';
      lid.setAttribute('aria-label','把 '+q.given[0]+' 和 '+q.given[1]+' 合成一盒')
    }
  }
  if(q.model)trail();
  speak(calcNote());focusTask();rememberSoon()
}
function choosePair(id){
  if(phase!=='calc'||busy()||order.confirmed||id&&!Bakery.paths(order).some(r=>r.id===id))return;
  hideCoach();marked='';bySlip=false;pair=id;middle=null;answer='';
  if(order.tenLid&&id==='12'){
    middle=10;counterSound('seal');renderEquation();speak('合成一盒有 10 个。还差几个？');
    animateCue($('.stepLine .tenPack'),[{transform:'scale(1.32)'},{transform:'scale(1)'}],240);return
  }
  renderEquation()
}
$('#working').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='useTicket'){readTicket();return}
  if(b.id==='useHands'){
    if(busy()||phase!=='calc'||!offerRows())return;
    if(!order.model){order={...order,model:true};rowValue=Bakery.reference(order)}
    showPhase('model');return
  }
  choosePair(b.dataset.pair||'')
};
function chooseSign(op){
  if(phase!=='calc'||busy()||order.kind!=='compare')return;
  hideCoach();
  if(op!==(order.delta>0?'+':'-')){
    speak(flavor(0)+'有 '+order.given[0]+' 个，'+flavor(1)+(order.delta>0?'比它多。':'比它少。'),true);cat(true);return
  }
  sign=op;choosing=false;answer='';renderEquation()
}
$('#selectSign').onclick=e=>{if(e.target.dataset.op)chooseSign(e.target.dataset.op)};
function clearTip(){
  all('.pairTip').forEach(el=>el.classList.remove('pairTip'))
}
function markTerm(index){
  clearTip();
  const ways=Bakery.paths(order);
  const match=marked&&index&&index!==marked;
  if(match){
    const id=[marked,index].sort().join('');
    if(ways.some(r=>r.id===id)){choosePair(id);return}
  }
  // 选到不变的口味和增减量时，留下增减量，引导选择真正要改的盒子。
  marked=match?'2':index===marked?'':index;
  const possible=marked?ways.filter(r=>r.id.includes(marked)):[];
  all('[data-term]').forEach(b=>{
    const i=b.dataset.term;
    b.setAttribute('aria-pressed',i===marked);
    b.classList.toggle('partner',i!==marked&&possible.some(r=>r.id.includes(i)))
  });
  // 两盒同数时，共用同一算式按钮。优先标记孩子刚才点过的那一盒。
  all('[data-pair]').forEach(b=>{
    const ids=b.dataset.options.split(' ');
    const option=marked&&ids.find(id=>id.includes(marked));
    b.dataset.pair=option||ids[0];
    b.classList.toggle('possible',!!option)
  });
  speak(match?'这次改'+flavor(order.index)+'，点'+flavor(order.index)+'盒的数。':calcNote(),!!match)
}
$('#amount').onclick=e=>{
  if(e.target.id==='sign'&&!choosing){hideCoach();choosing=true;sign='';answer='';renderEquation()}
};
function setAnswer(value){
  clearTip();
  if(marked)markTerm('');
  answer=value;totalInput.value=answer;
  if(speech.classList.contains('fix'))speak(calcNote());
  rememberSoon()
}
function key(v){
  if(busy())return;
  if(phase==='pack'&&v==='撤销'){undoPacking();return}
  if(phase!=='calc'||choosing)return;
  hideCoach();
  if(v==='退')setAnswer(answer.slice(0,-1));
  else if(v==='清空')setAnswer('');
  else if(/^\d$/.test(v))setAnswer(answer.length>=2||answer==='0'?v:answer+v)
}
keys.innerHTML=[1,2,3,4,5,6,7,8,9,'清空',0,'退'].map(x=>'<button class="key '+(typeof x==='string'?'alt':'')+'" data-k="'+x+'" '+
  (x==='退'?'id="erase" aria-label="退格"':'')+'>'+(x==='退'?'⌫':x)+'</button>').join('');
keys.onclick=e=>{if(e.target.dataset.k)key(e.target.dataset.k)};
totalInput.addEventListener('focus',()=>hideCoach());
totalInput.addEventListener('input',()=>{
  if(phase!=='calc'||choosing)return;
  hideCoach();setAnswer(totalInput.value.normalize('NFKC').replace(/[^0-9]/g,'').replace(/^0+(?=\d)/,'').slice(0,2))
});
function confirmMath(){
  if(phase!=='calc'||busy()||choosing)return;
  hideCoach();totalInput.blur();
  const q=order,route=selectedPath(),first=isFirst();
  if(!answer){speak('在问号里填一个数吧。',true);return}
  // 孩子直接写下了中间数，沿用这一步。先判断最终答案，避免把正确的口算误当小计。
  if((!route||q.confirmed&&pair==='01')&&answer!==String(Bakery.result(q))){
    // 确认原单后，也可能先报出改过的那一盒。原单总数本身不算新的进展。
    const matches=Bakery.paths(q).filter(r=>r.id!==pair&&String(r.value)===answer);
    // 例如 16−6−4，16−6 和 6＋4 都是 10。优先沿用提示刚才指向的那两项。
    const suggested=matches.length>1?suggestStep()?.id:'';
    const part=matches.find(r=>r.id===suggested)||matches[0];
    if(part){
      counterSound('step');carryStep(totalInput,()=>{pair=part.id;middle=part.value;answer='';renderEquation()});
      speak(q.kind==='change'?calcNote():q.kind==='missing'&&pair==='12'?'两盒合起来了，接着减。':'这一步算好了，再算下一步。');
      return
    }
  }
  if(answer!==String(first?route.value:Bakery.result(q))){
    setAnswer('');
    if(!route&&Bakery.paths(q).length){
      const step=suggestStep();
      for(const k of step.id)$('[data-term="'+k+'"]').classList.add('pairTip');
      $('[data-options~="'+step.id+'"]').classList.add('pairTip');
      const how=q.kind==='collect'?'先算这次的两盒':q.kind==='change'?'先改'+flavor(q.index)+'盒':
        q.kind==='missing'?(step.id==='12'?'先把两盒合起来':'先减掉一盒'):step.value===10?'先凑十':'先算这两个数';
      speak(how+'，点「'+Bakery.format(step.first)+'」。');cat(true);return
    }
    speak(first?'只看选中的两个数，再算一次。':q.confirmed&&pair==='01'?'原来 '+middle+' 个，'+(q.delta>0?'再添 ':'拿走 ')+Math.abs(q.delta)+' 个。':
      middle!==null?'第一步对了，再算下面这一步。':
      q.kind==='collect'?'两趟都要算进去哦。':
      q.kind==='compare'?flavor(1)+(q.delta>0?'应该更多。':'应该更少。'):'点粥粥，一起摆一摆。',true);
    cat(true);return
  }
  if(first){counterSound('step');carryStep(totalInput,()=>{middle=Number(answer);answer='';renderEquation()});return}
  acceptMath()
}
function acceptMath(){
  const q=order;
  if(inShop()&&(q.amend||q.bill)){
    // 客人确认原单后临时改口，沿用刚确认的数；比较单先算合计再装一次。
    const next=ShopPlan.follow(q,Bakery.targets(q,answer)),kept=counts;
    if(next.subtotal){
      carryStep(totalInput,()=>begin(next),'#amount .term:nth-of-type(2) strong');
      counts=kept
    }else{begin(next);if(next.confirmed)showTalk()}
    return
  }
  const next=afterMath(q);
  if(next==='pack'){showPhase('pack');return}
  counts=q.kind==='collect'?[0,0]:Bakery.targets(q,answer);
  historyStack=[];
  if(next==='wrap'){showPhase('wrap');return}
  if(next==='cash'){openCash([]);return}
  finishSale(Bakery.check(q,counts,answer,previous,sign))
}
$('#checkAnswer').onclick=confirmMath;
function send(tag){
  if(phase!=='pack'||busy())return;
  if(order.fillBox){
    if(counts[1]!==Bakery.result(order)){checkFill();return}
    answer=String(counts[1])
  }
  const receipt=Bakery.check(order,counts,answer,previous,sign);
  if(receipt.error){packHint(receipt);return}
  if(order.tagged&&!Object.hasOwn(stickers,tag)){
    speak('挑张贴纸，给客人留好。');$('#labels button')?.focus();return
  }
  if(inShop()){
    if(order.swap){previous.push(counts.slice());begin(ShopPlan.follow(order,counts),true);showTalk();return}
    if(order.pay){openCash([]);return}
  }
  if(handWrap){showPhase('wrap');return}
  finishSale(receipt,false,order.tagged?tag:undefined)
}
function finishSale(receipt,resuming=false,tag){
  const q=order;
  if(!resuming){
    keepSlip(q,counts,receipt);
    if(q.kind==='open')previous.push(counts.slice());
    if(q.kind==='pickup')pending={guest,ticket:Bakery.reserve(q,counts,tag),wait:2};
    if(inShop())ShopPlan.record(shop,q,guest,counts)
  }
  tender=null;done=true;showPhase('sold');
  $('#another').hidden=inShop()||q.kind!=='open'||previous.length===Bakery.choices(q).length;
  $('#next').textContent=q.kind==='pickup'&&mode==='pickup'?'再来取货':'下一位客人';
  $('#stamp').textContent=q.kind==='pickup'?'已留好':q.pay?'钱收好啦':'已送出';
  const steps=writtenSteps(q);
  $('#sum').textContent=steps?steps[0]:receipt.line;
  $('#split').textContent=steps?steps[1]:q.kind==='missing'?Bakery.format(Bakery.expression(q))+' ＝ '+answer:receipt.label;
  $('#changeLine').textContent=q.pay&&shop.edition===3?cashLine(q):q.pay?'找零 '+q.pay+' − '+q.total+' ＝ '+(q.pay-q.total)+' 元':'';
  const gifts=usesBasket(q)?q.stock.map((v,i)=>v-counts[i]):counts;
  const stamp=q.kind==='pickup'?pending?.ticket.tag:q.tag;
  $('#gifts').classList.toggle('tagged',!!stamp);
  $('#gifts').innerHTML=stamp?claimSummary(q,stamp):gifts.map((n,i)=>n?'<div class="gift" style="'+paint(q.flavors[i])+'"><div class="lid">'+(seal?stickerPic(seal):cake(i))+'</div><span>'+flavor(i)+' '+n+' 个</span></div>':'').join('');
  if(q.tenLid)$('#gifts').innerHTML='<div class="gift mixedTen">'+lid11(q)+'<span>'+counts[0]+' ＋ '+counts[1]+' ＝ 10 个</span></div><div class="gift"><div class="lid">'+cake(2)+'</div><span>'+flavor(2)+' '+counts[2]+' 个</span></div>';
  speak(q.kind==='pickup'?'还留着 '+Bakery.sum(counts)+' 个，等'+names[guest]+'回来拿。':
    q.kind==='collect'?'两次都拿齐了！':q.kind==='open'?'谢谢！我喜欢这个搭配！':thanks[guest]);
  if(inShop())saleMessage();
  if(!resuming)thankYou();
  if(q.tagged&&stamp)speak(names[guest]+'回来时，认准这张'+stickers[stamp].name+'贴纸。');
  rememberSoon()
}
$('#send').onclick=()=>send();
$('#next').onclick=()=>{if(done&&!busy())advance()};
$('#another').onclick=()=>{if(done&&order.kind==='open'&&!inShop())begin(order,true)};
$('#cat').onclick=()=>atFair()||isModernCash()?askHelper():hint();
window.addEventListener('hashchange',()=>{
  if(LAB||replayHome){markMode();return}
  const requested=location.hash.slice(1)||'shop';
  cancelSlide();cancelDrag();if(note.open)note.close();if(shopPanel.open)shopPanel.close();switchMode(requested);
  if(inShop()&&shop.stage!=='active')openShop()
});
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing||busy()||done||e.repeat)return;
  if(atFair()||isModernCash()){stallKeydown(e);return}
  if(e.key==='Escape'&&!coach.hidden){hideCoach();return}
  if(e.key==='Enter'){
    if(e.target.id==='friend')return;
    if(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&!e.target.dataset.k&&!(phase==='calc'&&answer))return;
    e.preventDefault();
    if(!coach.hidden){hideCoach();return}
    if(phase==='cash')payOut();else if(phase==='calc')confirmMath();else if(phase==='model')checkRow();else send();
    return
  }
  if(phase==='model'){
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setRow(rowValue+(e.key==='ArrowRight'?1:-1))}
    return
  }
  if(phase==='wrap')return;
  if(phase==='pack'&&(e.key==='Backspace'||e.key==='Delete')){e.preventDefault();undoPacking();return}
  if(phase!=='calc')return;
  if(choosing&&['+','-'].includes(e.key)){e.preventDefault();chooseSign(e.key);return}
  if(e.target===totalInput)return;
  if(/^\d$/.test(e.key)||e.key==='Backspace'||e.key==='Delete'){
    e.preventDefault();key(e.key.length===1?e.key:'退')
  }
});
