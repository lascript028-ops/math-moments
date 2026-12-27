'use strict';
const boxes=$('#boxes');
let tray=[];
const takeGoal=()=>order.kind==='collect'?Bakery.sum(order.stock):order.take;
const inBag=()=>Bakery.sum(order.stock)-Bakery.sum(counts);
function packStart(){
  return order.kind==='open'&&previous.length?previous.at(-1).slice():Bakery.start(order)
}
function buildPacking(){
  if(order.kind==='open')return buildMix();
  const q=order,bag=usesBasket(q),change=q.kind==='change';
  const caps=Bakery.targets(q,answer);
  const other=1-q.index;
  const group=change?[q.index]:q.flavors.map((_,i)=>i);
  const fill=q.fillBox;
  boxes.dataset.cols=group.length+Number(bag);
  $('#packing').className=(fill?'completing':bag?'bagging':change?'repack':'');
  $('#reset').textContent=handWrap?'粥粥来装':q.stock?'还原':'重装';
  $('#send').textContent=handWrap?'选贴纸':fill?'给'+names[guest]+'看看':q.pay?'去收银':q.kind==='pickup'?'交货并留好':q.kind==='collect'?'交给客人':'打包送出';
  $('#packGoal').textContent=fill?'共要 '+q.total+' 个，'+flavor(1)+'放几个？':change?'只改'+flavor(q.index)+'盒':bag?(q.kind==='collect'?'取完剩下的':'先取 '+q.take+' 个'):
    '照单装盒';
  $('#labels').innerHTML=q.tagged?stickerChoices(true):'';
  boxes.innerHTML=group.map(i=>{
    if(fill&&i===0){
      return '<div class="box fixed" data-index="0" style="'+paint(q.flavors[0])+'"><div class="boxlabel">'+
        cake(0)+'<strong>'+flavor(0)+'</strong><span class="meter">已有 '+counts[0]+' 个</span></div>'+
        '<div class="grid">'+boxPicture(0,counts[0])+'</div><div class="fixedText">粥粥装好啦</div></div>'
    }
    const minus=change&&q.delta<0;
    const move=bag?'取':minus?'拿出':change?'添':'装';
    const action=bag?'data-take="'+i+'"':minus?'data-remove="'+i+'"':'data-add="'+q.flavors[i]+'"';
    return '<div class="box" data-index="'+i+'" data-flavor="'+q.flavors[i]+'" style="'+paint(q.flavors[i])+'">'+
      '<div class="boxlabel">'+cake(i)+'<strong>'+flavor(i)+'</strong><span class="meter"></span></div>'+
      '<div class="grid"></div><div class="tools">'+
      '<button class="scoop" '+action+' aria-label="'+move+'一个'+flavor(i)+'">'+cake(i)+'<b>'+move+' 1 个</b></button>'+
      (change?'':'<button class="five" data-five="'+i+'" aria-label="'+move+'五个'+flavor(i)+'">'+(bag?'取 5':'＋5')+'</button>')+
      '</div></div>'
  }).join('');
  tray=q.flavors.map((_,i)=>boxes.querySelector('[data-index="'+i+'"]'));
  if(change){
    // 另一盒封好放在旁边，不给它装、取或重算的入口。
    boxes.insertAdjacentHTML('beforeend','<div id="kept" style="'+paint(q.flavors[other])+'">'+
      '<div class="lid">'+cake(other)+'</div><strong>'+flavor(other)+' '+caps[other]+' 个</strong><span>✓ 这盒不动</span></div>')
  }
  if(bag)boxes.insertAdjacentHTML('beforeend','<div id="pickup"><div id="bagTitle"></div><div class="grid" id="basket"></div><div id="bagHelp">点篮里可以放回</div></div>');
  draw()
}
function draw(added=-1,amount=1){
  if(phase!=='pack')return;
  if(order.kind==='open')return drawMix();
  const q=order,bag=usesBasket(q),change=q.kind==='change';
  const caps=Bakery.targets(q,answer);
  const sum=Bakery.sum(counts);
  const ok=!Bakery.check(q,counts,answer,previous,sign).error;
  tray.forEach((el,i)=>{
    if(!el||q.fillBox&&i===0)return;
    const n=counts[i],f=flavor(i);
    const good=q.fillBox?false:bag?n===0:n===caps[i];
    el.classList.toggle('ready',good);
    el.classList.toggle('over',!bag&&!q.fillBox&&n>caps[i]&&!(change&&q.delta<0));
    const meter=el.querySelector('.meter');
    if(q.fillBox)meter.textContent='已装 '+n+' 个';
    else if(!bag&&!change&&!good){
      meter.innerHTML='<span>要 '+caps[i]+'</span><span>已装 '+n+'</span>'
    }else meter.textContent=(good?'✓ ':'')+(bag?'剩 '+n+' 个':change?'原有 '+q.stock[i]+' → 现有 '+n:n+' 个');
    el.setAttribute('aria-label',f+'盒里有'+n+'个'+(bag||change||q.fillBox?'':'，要装'+caps[i]+'个'));
    let html='';
    for(let j=0;j<Bakery.BOX;j++){
      if(j<n)html+='<button class="cell '+(i===added&&j>=n-amount?'added':'')+'" data-pos="'+i+'" aria-label="'+(bag?'取走':'拿出')+'一个'+f+'">'+cake(i)+'</button>';
      else if(!bag&&!change)html+='<button class="cell emptyPlace" data-fill="'+(j+1)+'" aria-label="把'+f+'装到第 '+(j+1)+' 格">'+(j+1)+'</button>';
      else html+='<span class="cell"></span>'
    }
    el.querySelector('.grid').innerHTML=html;
    const one=el.querySelector('.scoop'),five=el.querySelector('.five');
    if(change){
      one.disabled=good;
      one.querySelector('b').textContent=good?'改好了 ✓':q.delta>0?'添 1 个':'拿出 1 个';
      one.querySelector('.pic').hidden=good
    }else{
      const available=bag?Math.min(n,Bakery.BOX-inBag()):Bakery.BOX-n;
      one.disabled=available<1;five.disabled=available<5;
    }
  });
  if(bag){
    const items=basketOrder().map(i=>'<button class="cell" data-return="'+i+'" aria-label="放回一个'+flavor(i)+'">'+cake(i)+'</button>');
    $('#bagTitle').textContent='取货篮  '+items.length+' 个';
    const missing=Array.from({length:Bakery.BOX-items.length},(_,k)=>{
      const at=k+1+items.length;
      return at<=takeGoal()?'<span class="cell needed">'+at+'</span>':'<span class="cell spare"></span>'
    });
    $('#basket').innerHTML=items.join('')+missing.join('');
    [...$('#basket').children].slice(takeGoal(),items.length).forEach(el=>el.classList.add('pastGoal'));
    $('#pickup').classList.toggle('ready',ok);
    $('#bagHelp').textContent=ok?'✓ 取齐啦':items.length?'点一下可放回':'要取 '+takeGoal()+' 个'
  }
  $('#undo').disabled=!historyStack.length;
  $('#reset').disabled=!handWrap&&counts.every((n,i)=>n===packStart()[i]);
  const labelling=!!q.tagged&&ok;
  $('#send').disabled=q.fillBox?!counts[1]:!ok;
  $('#send').hidden=labelling;
  $('#labels').hidden=!labelling;
  focusTask(true);
  if(q.fillBox){
    speak(counts[1]?flavor(0)+' '+counts[0]+' 个，'+flavor(1)+' '+counts[1]+' 个。':'想装几个，就点第几格。')
  }else if(change){
    const moved=Math.abs(counts[q.index]-q.stock[q.index]);
    const act=q.delta>0?'添':'拿出';
    speak(ok?'改好啦！新单共 '+answer+' 个。':moved?'已'+act+' '+moved+' 个，还要'+act+' '+(Math.abs(q.delta)-moved)+' 个。':act+' '+Math.abs(q.delta)+' 个，另一盒不动。')
  }else if(bag){
    if(q.tagged)$('#packGoal').textContent=labelling?'取齐 '+q.take+' 个':'先取 '+q.take+' 个';
    speak(labelling?'留 '+answer+' 个，点贴纸或拖到盒上。':
      ok?(q.kind==='collect'?'都取齐了！两次共 '+answer+' 个。':'还留 '+answer+' 个，等'+names[guest]+'回来。'):
      inBag()>takeGoal()?'篮里多了，点蛋糕放回去。':inBag()?'取了 '+inBag()+' 个，还要拿几个？':'点一个拿一个，横着划能多拿。',inBag()>takeGoal())
  }else{
    const extra=counts.findIndex((v,i)=>v>caps[i]);
    speak(ok?'装齐啦！共 '+sum+' 个。':extra>=0?flavor(extra)+'多了，点蛋糕取出。':
      sum?'点空格添，点蛋糕取出。':'想装几个，就点第几格。',extra>=0)
  }
  rememberSoon()
}
function checkFill(){
  const n=Bakery.sum(counts);
  speak('现在共 '+n+' 个，'+(n>order.total?'多了一点，点蛋糕拿回。':'还不够，再添一点。'),true);
  cat(true)
}
function packHint(){
  if(order.kind==='open')return mixHint();
  if(order.fillBox){
    const n=Bakery.sum(counts);
    if(n===order.total){speak('两盒正好，交给'+names[guest]+'吧！');return}
    speak(!counts[1]?'从 '+counts[0]+' 数到 '+order.total+'，还差几个？':
      '现在共 '+n+' 个，客人要 '+order.total+' 个。');
    return
  }
  if(!$('#labels').hidden){speak('点下面的贴纸，客人回来就能认出这份。');return}
  if(!$('#send').disabled){speak('都好啦，点「'+$('#send').textContent+'」。');return}
  if(usesBasket(order)){
    const more=inBag()>takeGoal();
    const j=counts.findIndex(Boolean);
    (more?$('#basket'):tray[j])?.classList.add('check');
    speak(more?'点篮里的蛋糕，放回 '+(inBag()-takeGoal())+' 个。':'还要取 '+(takeGoal()-inBag())+' 个，点盒里的蛋糕。');return
  }
  const goals=Bakery.targets(order,answer);
  const i=counts.findIndex((n,k)=>n!==goals[k]);
  if(i<0||!tray[i])return;
  const d=goals[i]-counts[i];
  tray[i].querySelectorAll('.cell').forEach((cell,j)=>{
    if(j>=Math.min(counts[i],goals[i])&&j<Math.max(counts[i],goals[i]))cell.classList.add(d>0?'guide':'excess')
  });
  speak(flavor(i)+(d>0?'再添 ':'拿出 ')+Math.abs(d)+' 个。')
}
function packEdit(i,d,via){
  if(phase!=='pack'||busy()||order.kind==='open'||!tray[i]||!d||order.fillBox&&i===0)return;
  const q=order,n=counts[i]+d;
  if(n<0||n>Bakery.BOX)return;
  if(usesBasket(q)&&(n>q.stock[i]||inBag()-d>Bakery.BOX))return;
  if(q.kind==='change'){
    const from=q.stock[i],to=from+q.delta;
    if(i!==q.index||n<Math.min(from,to)||n>Math.max(from,to)){
      speak(counts[i]===to?'已经改好啦。':q.delta>0?'这次要添蛋糕哦。':'这次要拿出蛋糕哦。');return
    }
  }
  clearFlights();
  const move=transferStart(i,d,via);
  saveStep();counts[i]=n;clearMark();draw(i,d);move?.();
  counterSound((d>0)!==usesBasket(q)?'take':'putBack')
}
function saveStep(){
  historyStack.push(counts.slice());
  if(historyStack.length>60)historyStack.shift()
}
function undoPacking(){
  if(phase!=='pack'||busy()||!historyStack.length)return;
  clearFlights();
  const prior=historyStack.pop(),i=counts.findIndex((v,k)=>v!==prior[k]);
  const move=i>=0?transferStart(i,prior[i]-counts[i]):null;
  counts=prior;clearMark();draw();move?.()
}
$('#undo').onclick=undoPacking;
$('#reset').onclick=()=>{
  if(phase!=='pack'||busy())return;
  if(handWrap){
    handWrap=false;counts=Bakery.targets(order,answer);historyStack=[];showPhase('wrap');return
  }
  clearFlights();saveStep();counts=packStart();clearMark();draw()
};
// 点按、键盘与拖放走同一套增减和容量校验。
function source(el){
  const pos=el.closest('[data-index]');
  const i=pos?+pos.dataset.index:+el.dataset.return;
  const from=el.hasAttribute('data-return')?'bag':el.hasAttribute('data-pos')?'box':el.hasAttribute('data-add')?'stock':'take';
  return {i,from,d:['bag','stock'].includes(from)?1:-1}
}
boxes.onclick=e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled||drag)return;
  if(b.hasAttribute('data-fill')){
    const i=+b.closest('[data-index]').dataset.index;
    packEdit(i,+b.dataset.fill-counts[i]);return
  }
  if(b.hasAttribute('data-five')){packEdit(+b.dataset.five,usesBasket(order)?-5:5);return}
};
function packMove(d){
  const all=d.from==='box'?tray[d.i].querySelectorAll('[data-pos]'):$('#basket')?.querySelectorAll('[data-return="'+d.i+'"]');
  const index=all?[...all].indexOf(d.el):-1;
  packEdit(d.i,d.d,index<0?null:{indices:[index],end:d.end})
}
movable(boxes,'.scoop,button.cell:not([data-fill])',{
  read:pickSource,sweep:pickRange,previewRow:previewPick,takeRow:takePick,cancel:clearPick,
  tap:packMove,drop:packMove,target:'.tools,.grid,#pickup,.box',
  draw(g,d){
    g.innerHTML=cake(d.i);
    g.style.width=Math.max(42,tray[d.i].getBoundingClientRect().width*.2)+'px'
  },
  accepts(d,dest){
    const target=dest.closest('.box');
    if(d.from==='take')return !!dest.closest('#pickup');
    if(d.from==='box')return usesBasket(order)?!!dest.closest('#pickup'):target===tray[d.i]&&dest.matches('.tools');
    return target===tray[d.i]&&!dest.matches('.tools')
  },
  reject(d){
    if(['stock','bag'].includes(d.from))speak('请放进'+flavor(d.i)+'盒。',true)
  }
});
