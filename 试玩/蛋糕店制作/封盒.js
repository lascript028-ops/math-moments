'use strict';
// 粥粥把记好的数装成十格盒。店长选的贴纸会跟着礼物和这张小票走。
const stickers={
  flower:{name:'小花',thanks:'花花和我的礼物真配！',tone:'#f38b93',paper:'#ffdfdb',
    art:'<g fill="#ff9299">'+[0,72,144,216,288].map(a=>'<ellipse cx="50" cy="28" rx="16" ry="18" transform="rotate('+a+' 50 50)"/>').join('')+'</g><circle cx="50" cy="50" r="18" fill="#ffdc73"/>'},
  star:{name:'星星',thanks:'我要把这颗星星留下来！',tone:'#eab447',paper:'#fff0b7',
    art:'<path fill="#ffcf55" d="M44 14Q50 2 56 14L67 33L87 36Q98 38 89 48L75 63L77 83Q78 94 66 88L50 79L31 89Q20 94 22 81L25 62L10 47Q2 38 15 36L34 33Z"/><path stroke="#fff3b5" stroke-width="5" d="M50 18L43 30"/>'},
  heart:{name:'爱心',thanks:'这颗心也送给你！',tone:'#e16669',paper:'#ffdad6',
    art:'<path fill="#f57979" d="M50 89C16 68 2 45 12 26C18 11 39 9 50 26C64 7 84 14 89 29C97 51 73 77 50 89Z"/><path d="M21 36Q22 26 31 25" fill="none" stroke="#ffd9cc" stroke-width="6"/>'},
  paw:{name:'猫爪',thanks:'咦，粥粥在盒上踩了一脚！',tone:'#de965c',paper:'#ffe8c9',
    art:'<g fill="#ffaf73"><ellipse cx="18" cy="43" rx="10" ry="13" transform="rotate(-24 18 43)"/><ellipse cx="38" cy="23" rx="10" ry="14"/><ellipse cx="62" cy="23" rx="10" ry="14"/><ellipse cx="82" cy="43" rx="10" ry="13" transform="rotate(24 82 43)"/><path d="M50 40C68 40 88 72 74 85Q66 92 50 86Q33 94 24 84C10 70 33 40 50 40Z"/></g>',y:15},
  fish:{name:'小鱼',thanks:'小鱼要跟我一起回家啦！',tone:'#609bce',paper:'#d9efff',
    art:'<path fill="#73bbde" d="M71 42Q84 30 94 29L89 50L95 71Q80 70 70 58Z"/><path fill="#83c5e5" d="M33 27Q44 9 60 17L57 30"/><ellipse cx="40" cy="50" rx="34" ry="26" fill="#76cee6"/><path stroke="#baeef3" d="M49 34Q58 50 49 66" fill="none" stroke-width="6"/>',x:-17},
  leaf:{name:'嫩芽',thanks:'小嫩芽，我带你去花园！',tone:'#65a677',paper:'#dcf3d6',
    art:'<path d="M50 61Q51 40 48 32" fill="none" stroke="#468968" stroke-width="6"/><path fill="#8fc86b" d="M49 42Q14 48 11 13Q42 8 49 42M49 42Q54 12 86 13Q85 44 49 42"/><path d="M29 22L42 35M72 23L58 35" fill="none" stroke="#d5f59f" stroke-width="4"/><ellipse cx="50" cy="67" rx="33" ry="23" fill="#f2ce83"/>',y:16}
};
function stickerPic(key){
  const s=stickers[key];
  return '<svg viewBox="0 0 100 100" class="sealArt" aria-hidden="true" fill="none" stroke="#84452c" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">'+s.art+
    '<g transform="translate('+(s.x||0)+' '+(s.y||0)+')"><path stroke="#562f24" stroke-width="5" d="M41 46v3M59 46v3"/><path d="M46 54Q50 60 54 54" stroke-width="3"/>'+
    '<g fill="#dc654d" stroke="none" opacity=".68"><ellipse cx="37" cy="54" rx="4" ry="2.8"/><ellipse cx="63" cy="54" rx="4" ry="2.8"/></g></g></svg>'
}
function boxPicture(i,n){
  return Array.from({length:10},(_,j)=>'<span class="cell" aria-hidden="true" style="--i:'+j+'">'+(j<n?cake(i):'')+'</span>').join('')
}
function buildWrapping(){
  const prepared=$('#prepared');
  prepared.innerHTML=counts.map((n,i)=>'<div class="batch" style="'+paint(order.flavors[i])+'"><b>'+flavor(i)+' '+n+' 个</b>'+
    '<div class="grid">'+boxPicture(i,n)+'</div></div>').join('');
  $('#seals').innerHTML=stickerChoices(false);
  $('#byHand').hidden=handWrap;
  speak((handWrap?'装得刚刚好，共 ':'粥粥装好了，共 ')+order.total+' 个。')
}
$('#byHand').onclick=()=>{
  if(phase!=='wrap'||busy())return;
  handWrap=true;counts=Bakery.start(order);historyStack=[];showPhase('pack')
};

// 留货时的贴纸随取货单走。第二次接待和最后的小票都沿用同一个记号。
function stickerChoices(keep){
  const keys=Object.keys(stickers);
  const offset=(guest+shop.day+shop.slot+(shop.round||0))%keys.length;
  return [0,1,2].map(j=>{
    const key=keys[(offset+j)%keys.length],s=stickers[key];
    return '<button data-'+(keep?'tag':'seal')+'="'+key+'" style="--rim:'+s.tone+';--paperTint:'+s.paper+
      '" aria-label="贴上'+s.name+(keep?'，留给':'，送给')+names[guest]+'">'+stickerPic(key)+'<span>'+s.name+'</span></button>'
  }).join('')
}
// 留货单贴在留下的蛋糕上，带走的那一篮不贴。点和拖都只结算一次。
function applySticker(d){
  if(busy()||done||!Object.hasOwn(stickers,d.key))return;
  if(d.keep){
    if(phase!=='pack'||!order.tagged||$('#labels').hidden)return;
    send(d.key)
  }else{
    if(phase!=='wrap')return;
    const bill=Bakery.check(order,counts,answer,previous,sign);
    if(bill.error)return;
    seal=d.key;finishSale(bill)
  }
  if(done){
    all('#gifts .sealArt').forEach((el,i)=>passItem(d.end?.width?d.end:d.begin,el,i*65,'seal'))
  }
}
function stickerSource(el){
  return {key:el.dataset.tag||el.dataset.seal,keep:!!el.dataset.tag,begin:itemRect(el.querySelector('.sealArt'))}
}
movable($('#counter'),'[data-tag],[data-seal]',{
  read:stickerSource,tap:applySticker,drop:applySticker,target:'#prepared,#boxes .box,#pickup',
  draw(g,d){
    g.classList.add('stickerInHand');
    g.innerHTML=stickerPic(d.key);
    g.style.width=Math.max(54,Math.min(90,d.el.offsetWidth*.9))+'px';
    const places=d.keep?tray.filter((el,i)=>counts[i]>0):[$('#prepared')];
    places.forEach(el=>el.classList.add('canLabel'));
    d.el.classList.add('peeling')
  },
  accepts(d,dest){
    return d.keep?dest.matches('.box')&&counts[+dest.dataset.index]>0:dest.id==='prepared'
  },
  reject(d,dest){
    if(d.keep)speak(dest.id==='pickup'?'这篮要带走，贴在留下的盒子上。':'这盒空了，贴到有蛋糕的盒子上。',true)
  },
  cancel(d){
    d.el.classList.remove('peeling');
    all('.canLabel').forEach(el=>el.classList.remove('canLabel'))
  }
});
function claimBadge(tag){
  const s=stickers[tag];
  return '<span class="claimBadge" style="--tagColor:'+s.paper+';--tagLine:'+s.tone+'" aria-label="'+s.name+'留货单">'+stickerPic(tag)+'</span>'
}
function claimSummary(q,tag){
  const stored=q.kind==='pickup'?counts:q.stock;
  const kept=q.kind==='pickup';
  const smallBox=(n,i)=>'<span class="part" style="'+paint(q.flavors[i])+'">'+cake(i)+flavor(i)+' '+n+'</span>';
  const batch=ns=>'<div class="parts">'+ns.map((n,i)=>n?smallBox(n,i):'').join('')+'</div>';
  const first=kept?batch(q.stock.map((v,i)=>v-counts[i])):'';
  return '<div class="haul"><div>'+pic(faces[guest])+'<b>'+(kept?'带走':'上次')+' '+q.take+' 个</b></div>'+first+'</div>'+
    '<div class="keptOrder"><div>'+claimBadge(tag)+'<b>'+(kept?'留好':'这次')+' '+Bakery.sum(stored)+' 个</b></div>'+batch(stored)+'</div>'
}
