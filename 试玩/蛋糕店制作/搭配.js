'use strict';
// 先自己决定两种口味的数量。客人看过以后，只要选一盒的新数量，另一盒随之调整。
function buildMix(){
  const second=previous.length>0;
  $('#packing').className=second?'mixing adjusting':'mixing';
  $('#labels').replaceChildren();$('#labels').hidden=true;
  $('#send').hidden=false;
  $('#send').textContent=order.swap?'给'+names[guest]+'看看':order.pay?'去收银':'打包送出';
  $('#reset').textContent=second?'还原':'重装';
  boxes.dataset.cols=2;
  boxes.innerHTML=order.flavors.map((f,i)=>{
    const slots=Array.from({length:Bakery.BOX},(_,j)=>{
      const n=j+1;
      const blocked=second&&!Bakery.portion(order.total,i,n);
      return '<button class="mixSlot'+(blocked?' limited':'')+'" data-portion="'+n+'" aria-label="'+
        flavor(i)+'选 '+n+' 个">'+cake(i)+'<b>'+n+'</b></button>'
    });
    return '<div class="box" data-index="'+i+'" style="'+paint(f)+'">'+
      '<div class="boxlabel">'+cake(i)+'<strong>'+flavor(i)+'</strong><span class="meter"></span><span class="diff"></span></div>'+
      '<div class="grid" role="group" aria-label="选择'+flavor(i)+'的数量">'+slots.join('')+'</div></div>'
  }).join('');
  tray=Array.from(boxes.querySelectorAll('.box'));
  drawMix()
}
function mixChange(d){
  return d?(d>0?'多 ':'少 ')+Math.abs(d)+' 个':'没变'
}
function drawMix(ns=counts){
  const q=order,old=previous.at(-1),i=q.more,total=Bakery.sum(ns);
  const error=Bakery.check(q,ns,answer,previous).error;
  const ok=!error,goal=$('#packGoal');
  const equation=ns.join(' ＋ ')+' ＝ '+total;
  const change=old&&i!==undefined?ns[i]-old[i]:0;
  tray.forEach((el,k)=>{
    const n=ns[k],diff=old?n-old[k]:0;
    el.classList.toggle('ready',ok);
    const before=old?(diff?old[k]+' → ':'原有 '):'';
    el.querySelector('.meter').textContent=before+(n||old?n:'？')+' 个';
    const mark=el.querySelector('.diff');
    mark.textContent=diff?mixChange(diff):q.moreBy?'要'+mixChange(k===i?q.moreBy:-q.moreBy):'';
    mark.classList.toggle('less',diff<0||!diff&&!!q.moreBy&&k!==i);
    el.querySelectorAll('[data-portion]').forEach((cell,j)=>{
      const has=j<n,was=old&&j<old[k];
      cell.classList.toggle('full',has);
      cell.classList.toggle('gain',!!old&&has&&!was);
      cell.classList.toggle('loss',!!was&&!has);
      cell.setAttribute('aria-pressed',String(j+1===n))
    })
  });
  if(!old){
    const short=ns.findIndex(n=>n&&n+Bakery.BOX<q.total);
    goal.textContent=short>=0?'一共要 '+q.total+' 个':ns.includes(0)?ns.map(n=>n||'？').join(' ＋ ')+' ＝ '+q.total:equation;
    speak(ok?'刚好 '+q.total+' 个！':short>=0?flavor(short)+'再多选些，另一盒放不下。':
      !total?'想装几个，就点数字几。':ns.includes(0)?'再给'+flavor(ns.indexOf(0))+'选个数。':
      '客人要 '+q.total+' 个，'+(total<q.total?'还差 ':'多了 ')+Math.abs(total-q.total)+' 个。',short>=0||total>q.total)
  }else if(total!==q.total||ns.includes(0)){
    // 旧柜台允许单边取放。接续时先展示原进度，等孩子选择后再补齐两盒。
    goal.textContent='要 '+q.total+' 个，已装 '+total+' 个';
    speak('选一盒的数量，另一盒会补齐。')
  }else if(ok){
    goal.textContent=equation;
    const k=i??(ns[0]>old[0]?0:1);
    speak(flavor(k)+mixChange(ns[k]-old[k])+'，'+flavor(1-k)+mixChange(ns[1-k]-old[1-k])+'。')
  }else{
    const wish=i===undefined?'换种搭配':flavor(i)+(q.moreBy?'要多 '+q.moreBy+' 个':'多一点');
    goal.textContent=change||!q.moreBy?wish+'，共 '+q.total+' 个':'总数还是 '+q.total+' 个';
    speak(change?flavor(i)+'现在'+mixChange(change)+'，再试试。':
      error==='again'&&ns[0]!==old[0]?'试过这一种了，换个数吧。':'点一盒的新数量，另一盒跟着变。')
  }
  if(ns!==counts)return;
  $('#undo').disabled=!historyStack.length;
  $('#reset').disabled=ns.every((n,k)=>n===(old?.[k]??0));
  $('#send').disabled=!ok;
  focusTask(true);rememberSoon()
}
function mixClue(i){
  const old=previous.at(-1),sign=i===order.more?'＋':'−';
  tray[i].classList.add('check');
  $('#packGoal').textContent=flavor(i)+' '+old[i]+' '+sign+' '+order.moreBy+' ＝ ？';
  speak('换完后有几个，就点几。')
}
function mixHint(){
  const q=order,old=previous.at(-1),i=q.more;
  if(!$('#send').disabled){speak('都好啦，点「'+$('#send').textContent+'」。');return}
  if(!old){
    const total=Bakery.sum(counts),k=counts.findIndex(n=>n>0&&n+Bakery.BOX<q.total);
    if(k>=0){tray[k].classList.add('check');speak('每盒最多 10 个，'+flavor(k)+'多选些。');return}
    speak(!total?'两种都要，先给一盒选个数。':counts.includes(0)?'从 '+total+' 数到 '+q.total+'，还差几个？':
      '现在有 '+total+' 个，要'+(total<q.total?'多 ':'少 ')+Math.abs(q.total-total)+' 个。');
    return
  }
  if(i===undefined){speak('选个没试过的数量，另一盒一起变。');return}
  if(q.moreBy){mixClue(i);return}
  tray[i].classList.add('check');
  speak(flavor(i)+'要比 '+old[i]+' 个多。')
}
function mixSelection(i,n){
  if(previous.length)return Bakery.portion(order.total,i,n);
  const ns=counts.slice();ns[i]=n;return ns
}
function pickPortion(i,n){
  if(phase!=='pack'||order.kind!=='open'||busy())return;
  const ns=mixSelection(i,n);
  clearMark();
  // 容易把“换几个”当成“这一盒还剩几个”。先核对新数量，正好剩 2 或 3 个也算对。
  const clue=n===order.moreBy&&(!ns||ns[order.more]!==previous.at(-1)[order.more]+order.moreBy);
  if(!ns){
    if(clue){mixClue(i);return}
    speak(n>=order.total?'两种都要，给另一盒留一些。':'另一盒最多放 10 个，这盒再多选些。',true);return
  }
  if(ns.some((v,k)=>v!==counts[k])){saveStep();counts=ns}
  drawMix();if(clue)mixClue(i)
}
// 滑动中只预览。手指松开才记为一步，滑出盒子、来电或切屏都不会改变已选的数量。
movable(boxes,'[data-portion]',{
  target:'[data-portion]',
  read:el=>({i:+el.closest('.box').dataset.index,n:+el.dataset.portion}),
  draw(g){g.hidden=true},
  accepts(d,dest){return dest.closest('.box')===tray[d.i]},
  tap(d){pickPortion(d.i,d.n)},
  preview(d,dest){
    const n=+dest.dataset.portion;
    if(d.last===n)return;
    d.last=n;drawMix(mixSelection(d.i,n)||counts)
  },
  cancel(d){if(d.last)drawMix()},
  drop(d,dest){pickPortion(d.i,+dest.dataset.portion)}
});
