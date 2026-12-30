'use strict';
// 在原柜台、头像、提示和小票夹之间切换，不让上一位客人的工具留在窗前。
const fairBase=()=>Fair.current(shop);
const fairOrder=()=>Journey.current(shop,counter11);
const amount11=(n,u='个')=>'<b>'+n+'</b><small>'+u+'</small>';
const token11=(k,n,u)=>'<span class="orderNumber">'+k+'<b>'+n+'<small> '+u+'</small></b></span>';
const giftPicture=i=>'<span class="parcel11 '+(i?'goldBox':'')+'">'+pic('parcel')+(i?stickerPic('star'):'')+'</span>';
const cake11=(i=shop.star)=>pic(cakes[i]);
const fGuest=()=>shop.log.find(x=>x.kind==='pickup')||shop.fair.marks[shop.fair.at]?.log.find(x=>x.kind==='pickup');
const helpText=t=>t.tip||({
  math:t.op==='＋'?'先看看有几盒，再看看散的。':'不够拿，可以打开一整盒。',
  share:'多的一边给少的一边，直到两边一样多。',move:'从左桌拿，右桌就会多。',flavor:t.atLeast?'刚好六个也可以。':t.blue?'蓝莓要比草莓多。':'让草莓比蓝莓多一点。',
  pack:'一只扣好的盒子里有 10 个。',gift:'先挑一种礼盒，再看价签。',
  pickup:'算一算，拿走以后还剩多少？',return:'看看客人手里的贴纸。'
}[t.k]||'看一看客人留下的图。');
function startFair(saved){
  cancelSlide();cancelDrag();clearMark();closeTalk();clearCopy();resetStall();
  afterTalk=null;tender=null;pending=null;historyStack=[];previous=[];queue=[];deck=[];
  answer='';pair='';middle=null;sign='';marked='';seal='';choosing=false;handWrap=false;bySlip=false;
  counter11=saved.w;till11=saved.money;
  const f=fairBase();guest=f.g;phase='market';
  order={kind:'market',given:[],flavors:[shop.star],total:f.out||0};counts=[];
  board.classList.add('visiting');board.dataset.phase='market';board.dataset.kind=f.k;
  board.classList.remove('three');board.dataset.place=shop.fair.at%4;
  $('#friend').innerHTML='<div class="arrive">'+facePair(guest,f.other)+'</div>';
  $('#friend').setAttribute('aria-label','再看'+names[guest]+'的要求');
  decorate();
  if(counter11.screen==='cash'&&!till11)till11=Journey.till();
  renderFair();
  if(saved.talk>=0)showTalk(saved.talk)
}
function chainText(t,w){
  if(t.half)return {first:t.startExpr,mid:t.mid,second:t.mid+' ＋ '+t.last[2]};
  const [a,x,b]=t.first,[,y,c]=t.last;
  let first=t.first,last=t.last;
  if(w.path===1){
    if(t.teacher){first=[b,'−',c];last=[a,'＋',null]}
    else if(x==='−'&&y==='−'){first=[b,'＋',c];last=[a,'−',null]}
    else if(x==='＋'&&y==='＋'){first=[b,'＋',c];last=[a,'＋',null]}
    else {first=[a,y,c];last=[null,x,b]}
  }
  if(w.path===2&&x===y){first=[a,x,c];last=[null,y,b]}
  const mid=first[1]==='＋'?first[0]+first[2]:first[0]-first[2];
  return {first:first.join(' '),mid,second:last.map(x=>x===null?mid:x).join(' ')}
}
function fairLine(page){
  const t=fairBase(),w=counter11;
  let words=t.lines[page],props=tags11(t,true,page);
  if(t.blue){
    const n=shop.fair.marks[2]?.log[2]?.portion??shop.fair.oldPortion;
    if(n)props=token11('上次草莓',n,'个')+token11('上次蓝莓',14-n,'个')+cake11(1)
  }
  if(t.hands==='add'&&shop.fair.run&&page===0){
    const original=shop.fair.marks[0]?.log[2]?.flag??replayHome?.shop?.fair?.marks[0]?.log[2]?.flag;
    if(original!==undefined)props=flagSvg(original)+props
  }
  const reply=({claim:'我来认',gift:'我来挑',cash:'我来收银',divide:'我来分',pick:'我来取货',tag:'继续贴',mat:'我来摆'})[w.screen]||'我来算';
  return {words:words.replace(/\d+\s*(?:个|盒|元|位|人|篮)?/g,d=>'<em>'+d.trim()+'</em>'),props,reply}
}
// 普通整盒能按十个数，另有价签的成品礼盒沿用自己的数量与标价。
const tenOrder11=t=>t.gift===undefined&&t.tags.some(row=>row[2]==='盒');
function tenKey11(){
  return '<span class="tenKey11">'+whole()+'<strong>1 盒＝10 个</strong></span>'
}
function tags11(t,intro=false,page=1){
  const w=counter11;
  if(t.k==='return'){
    const slip=fGuest();
    return '<span class="guestTicket">'+stickerPic(slip.tag)+stickers[slip.tag].name+'取货单</span>'+
      (intro?'':token11('留店',t.out,'个'))
  }
  if(t.k==='chain'){
    const tags=intro&&!page?t.tags.slice(0,t.firstTags):t.tags;
    return tags.map(row=>token11(...row)).join('')
  }
  if(t.k==='gift')return giftPicture(0)+token11('预算',36,'元')+giftPicture(1);
  const product=tenOrder11(t)?tenKey11():t.gift!==undefined?giftPicture(t.gift):t.k==='flavor'?cake11(t.atLeast?2:0):t.flags?flagSvg(w.flag):cake11();
  let tags=t.tags;
  if(!intro&&transferTask11(t)&&w.screen==='divide'){
    tags=t.k==='move'?[['每桌原有',t.a,'个'],['向右挪',t.delta,'个']]:
      tags.map(([k,n,u])=>[k+'原有',n,u])
  }
  if(intro&&!page&&t.duet)tags=tags.slice(0,1);
  if(intro&&!page&&t.lines.length>1&&t.k!=='ready'&&t.other===undefined&&t.hands!=='borrow')tags=tags.slice(0,1);
  return product+tags.map(([label,n,u])=>token11(label,n,t.people&&u==='个'?'人':u)).join('')+
    (t.people?'<small class="per11">每人 1 个</small>':'')
}
function flagSvg(i){
  return '<svg class="flag11" viewBox="0 0 64 64" aria-hidden="true"><path d="M13 59V6" stroke="#824829" stroke-width="5" stroke-linecap="round"/><path d="M15 8Q35 16 58 9L48 25L58 39Q39 45 15 39Z" stroke="#824829" stroke-width="2" fill="'+(i?'#5088c8':'#d95c46')+'"/><path d="M29 19l11 9-11 5z" fill="#fff6cf"/></svg>'
}
function renderFairHeader(){
  const t=fairOrder(),w=counter11,paid=w.screen==='cash',sold=w.screen==='sold';
  const who=paid?names[chargedNow().g]:names[guest];
  let title=paid?(t.k==='return'?'两趟一起付！':t.pay.length>1?'各付各的！':'给你！'):t.lines.at(-1);
  if(t.k==='chain'&&!paid)title=t.ask;
  if(t.duet&&!paid)title=t.k==='ready'?'这次各付各的！':names[t.pay[0].g]+'请客，两篮合在一起。';
  if(w.screen==='tag')title='给留下的蛋糕贴个记号吧。';
  if(sold)title=t.k==='pickup'?'记好啦，我会再回来！':'谢谢小店长！';
  $('#buyer').innerHTML='<b>'+who+'</b><span>'+title+'</span>';
  let content=tags11(t);
  if(sold||paid){
    const rec=shop.log.at(-1);
    content=(t.gift!==undefined?giftPicture(t.gift):cake11())+
      token11(t.k==='return'?'这次拿':t.k==='pickup'?'先取':'带走',t.out,'个')+
      (t.cost?token11(t.k==='return'?'两趟共':'合计',t.cost,'元'):token11('留好',t.n,'个'));
    if(sold&&rec?.tag)content=stickerPic(rec.tag)+content
  }
  if(w.screen==='tag')content=token11('拿走',t.b,'个')+token11('还留',t.n,'个');
  $('#req').innerHTML=content;
  const hold=shop.log[0]?.kind==='pickup'&&shop.slot>0&&shop.slot<3?shop.log[0]:null;
  $('#trail').innerHTML=(hold?'<span class="hold11">'+stickerPic(hold.tag)+'留货</span>':'')+
    '<span aria-current="step">'+(sold?'送出啦':paid?'收银':Fair.titles[shop.fair.at])+'</span>'+

    (shop.fair.run?'换题再来':'')+'<span>'+(shop.slot+1)+' / 4</span>'
}
function fairTip(t){
  const w=counter11;
  if(fairError)return fairError;
  if(w.hint){
    if(w.screen==='claim')return '找一张和上面一样的贴纸。';
    if(w.screen==='tag')return '挑一张贴纸，回来凭它取货。';
    if(w.hand)return ({add:'只添 4 个散的。',boxes:'看清是 2 盒，每盒有 10 个。',carry:'把一盘凑到 10 个，另一盘留下几个？',borrow:'先打开一盒，让散件够拿。'})[t.hands];
    if(t.unitBox)return w.hint===1?'一整盒装着两排，每排 5 个。':'1 盒是 10 个，数一数要添几盒。';
    if(w.screen==='divide'&&transferTask11(t)&&w.left===t.n)return '看看两边，满意就可以交给客人。';
    if(t.budget)return '先留出车费，看看还能花多少钱。';
    if(t.k==='gift')return helpText(t);
    if(t.gift!==undefined)return '礼盒按价签算钱。';
    if(w.hint===1)return Journey.bundle(t)?'两张票里，一共有几只整盒？':helpText(t);
    if(t.k==='chain')return '可以先算 '+chainText(t,w).first+'。';
    if(w.screen==='divide'&&transferTask11(t)){
      return '从'+(w.left>t.n?'左':'右')+t.place+'送一个到'+(w.left>t.n?'右':'左')+t.place+'。'
    }
    if(t.k==='share')return '多的那边先给另一边 1 个。';
    if(t.k==='flavor')return t.atLeast?'巧克力 6 个也够。':'两边各 7 个，再挪一个给'+(t.blue?'蓝莓':'草莓')+'。';
    if(t.op==='−'&&t.a%10<t.b%10)return '打开一盒，'+t.a+' 变成 '+(Math.floor(t.a/10)-1)+' 盒零 '+(10+t.a%10)+' 个。';
    if(t.op==='＋'&&t.a%10+t.b%10>=10)return '先给 '+t.a+' 添 '+(10-t.a%10)+' 个，凑到整十。';
    return t.op==='−'?'先拿整十，再拿散的。':'先看整盒，再看散件。'
  }
  if(w.screen==='tag')return '选一张贴纸，贴在留货上。';
  if(w.screen==='divide'&&transferTask11(t))return '点一下送一个，也能拖到另一'+t.place+'。';
  if(w.screen==='divide')return '点格子或横划，两边一起变。';
  if(w.screen==='pick')return '按口味拿，点到第几格就取几个。';
  if(w.screen==='mat')return matTip(t);
  if(t.k==='chain')return w.step===1?'先把这一步记下来。':w.step===2?'用刚才的数接着算。':'可以直接算，也可以先算一步。';
  if(t.flags)return '哪队先上车？点一面队旗。';
  if(t.unitBox)return '把「盒」换成「个」，再合起来。';
  return t.budget?'留好的钱，放回客人的口袋。':t.gift!==undefined?'看清「元」和「个」。':'想动手，点「自己摆」。'
}
function note11(t){
  const w=counter11;
  if(!fairError&&w.hint===3&&!w.hand&&['pick','divide','mat','math'].includes(w.screen)){
    return button11('assist',pic('paw')+(t.k==='chain'?'一起算这步':'一起摆'),'','buddy11')
  }
  return '<div class="whisper11 '+(fairError?'ouch':'')+'" role="status">'+fairTip(t)+'</div>'
}
function math11(t){
  const w=counter11,chain=t.k==='chain',parts=chain&&chainText(t,w);
  let expr=w.step===1?parts.first:w.step===2?parts.second:t.expr;
  let ask=w.step===1?t.firstLabel||'先算这一步':t.ask;
  if(t.k==='share')expr=(t.a+t.b)+' 个平分';
  if(t.k==='move')expr=t.a+' − '+t.delta;
  if(t.unitBox)expr=t.a+' 个 ＋ <span class="boxUnit11">'+(t.b/10)+' 盒</span>';
  if(t.k==='pack')expr='<span class="boxUnit11">'+t.a+' 盒</span>'+(t.b?'零 '+t.b+' 个':'');
  let choices=chain?button11('step',w.step?'直接算':'分步算')+
    (!t.half&&!w.step?button11('route','先算 '+chainText(t,{path:1}).first,'','path11'):''):
    button11('showMat',t.budget||t.gift!==undefined?'摆钱':'自己摆');
  if(chain&&t.threeTeams&&!w.step)choices+=button11('route','先算 '+chainText(t,{path:2}).first,2,'path11');
  if(chain&&w.step===2)choices+=button11('stepBack','上一步');
  if(t.flags)choices+=['红队','蓝队'].map((name,i)=>button11('flag',flagSvg(i)+name,i,'flagButton', 'aria-pressed="'+(i===w.flag)+'"')).join('');
  if(fairBase().k==='gift')choices+=button11('otherGift','换礼盒');
  const earlier=w.step===2?'<span class="completed11">'+parts.first+' ＝ '+parts.mid+' ✓</span>':chain&&!w.step?'<small class="story11">'+t.lines.join('')+'</small>':'';
  const q=expr||'一共',long=q.replace(/<[^>]*>/g,'').length>11;
  const demo=w.hint>1&&!chain&&t.op&&t.gift===undefined&&!t.budget?'<div class="smallDemo">'+handful(t.a)+t.op+handful(t.b)+'</div>':'';
  return '<div class="mathSide"><h2>'+ask+'</h2>'+earlier+
    '<div class="problem11 '+(long?'long11':'')+'"><strong>'+q+'</strong>'+(t.half&&!w.step?'':' ＝ ')+
    '<output class="entry11" aria-label="答案">'+(w.entry||'？')+'</output></div>'+demo+
    '<div class="actions11">'+choices+'</div>'+note11(t)+'</div>'+
    pad11(w.entry,'answer',w.step===1?'记下这一步':t.k==='pickup'?'留好':t.gift!==undefined?'确认小票':'就这样装')
}
function gift11(t){
  return '<div class="giftDesk"><h2>给小浣熊挑一份礼盒</h2><div class="parcelChoices">'+Fair.gifts.map((g,i)=>
    button11('chooseGift',giftPicture(i)+'<strong>'+g.name+'</strong><span class="giftLook">'+cake11().repeat(g.size)+'</span><span class="giftTerms">'+g.size+' 个 <strong>'+g.price+' 元</strong></span>',i,'giftChoice')
  ).join('')+'</div><div class="whisper11">带了 36 元，剩下的买散装。</div></div>'
}
function label11(t){
  const w=counter11,claim=w.screen==='claim',tag=claim?fGuest().tag:'';
  const options=[0,1,2].map(i=>Fair.stickers[(i+shop.fair.at)%6]);
  if(claim&&!options.includes(tag))options[1]=tag;
  if(claim)options.push(options.shift());
  const remaining=claim?fGuest().left:w.leftovers;
  const easy=remaining.map((n,i)=>n?'<span>'+cake11((shop.star+i)%9)+flavours[(shop.star+i)%9]+' '+n+' 个</span>':'').join('');
  return '<div class="labelDesk"><h2>'+(claim?'哪张是'+names[t.g]+'的取货单？':'给 '+t.n+' 个留货贴上记号')+'</h2>'+
    '<div class="cachedGoods" data-goal="sticker">'+easy+'</div><div class="labels11">'+options.map(k=>
      button11(claim?'claim':'label',stickerPic(k)+stickers[k].name,k,'label11')).join('')+'</div>'+note11(t)+'</div>'
}

function lid11(q){
  const n=q.given[0];
  return '<i class="tenPack lidTen11" aria-label="合成一盒，十个">'+cake11(q.flavors[0]).repeat(n)+cake11(q.flavors[1]).repeat(10-n)+'</i>'
}
function whole(fl=shop.star){
  return '<i class="tenPack" aria-label="一盒十个">'+cake11(fl).repeat(10)+'</i>'
}
function handful(n,fl=shop.star){
  return '<span class="handful">'+whole(fl).repeat(Math.max(0,Math.floor(n/10)))+
    '<span class="loose11">'+cake11(fl).repeat(Math.max(0,n%10))+'</span></span>'
}
// 可点目标格，也可沿同一排扫到需要的位置。指针松开前不改数量。
function strip11(cmd,length,selected,fl,offset=0,box=false,reverse=false,empty=false,money=false){
  return '<div class="strip11 '+(box?'caseStrip':'pieceStrip')+'" data-row="'+cmd+'">'+
    Array.from({length},(_,i)=>{
      const n=i+offset+1,label=n+(money?(box?' 张十元':' 元'):(box?' 盒':' 个'));
      return button11(cmd,money?banknote(box?10:1):box?whole(fl):cake11(fl),n,'pick11 '+((n<=selected)!==reverse?'lit11':'')+(empty?' empty11':''),
        'aria-label="'+label+'" aria-pressed="'+(n<=selected)+'"')}).join('')+'</div>'
}
// 两桌（或两篮）用同一种蛋糕，左边送出一只，右边就实实在在多一只。
const transferTask11=t=>t.k==='share'||t.k==='move';
function tables11(t){
  const w=counter11,total=t.a+t.b,amounts=[w.left,total-w.left],moved=t.a-w.left;
  // 两边用同样大小的格子。每行五个，移到极端分法时也不省略任何一只。
  const rows=Math.max(total<=16?2:4,Math.ceil(Math.max(...amounts)/5));
  const table=(i)=>{
    const side=(i?'右':'左')+t.place,n=amounts[i];
    const cap='<span class="tableName11">'+side+'<b>'+n+' 个</b></span>';
    const food='<span class="tableCakes11">'+cake11().repeat(n)+'</span>';
    const body='<span class="tableSurface11">'+(n?food:'<span class="emptyPlate11">空了</span>')+'</span>';
    return '<button class="serving11" data-act="passCake" data-v="'+i+'" data-goal="plate" '+
      'aria-label="'+side+'有 '+n+' 个，'+(n?'点一下送一个到'+(i?'左':'右')+t.place:'可以放到这里')+'" aria-disabled="'+!n+'">'+cap+body+'</button>'
  };
  const title=t.k==='move'?'左桌挪 '+t.delta+' 个到右桌':'让两'+t.place+'一样多';
  const arrows='<svg viewBox="0 0 64 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">'+
    (!moved?'<path d="M7 14h48l-9-9m9 9-9 9M57 34H9l9-9M9 34l9 9"/>':
      '<path '+(moved<0?'transform="translate(64 0) scale(-1 1)"':'')+' d="M6 24h51L42 9m15 15L42 39"/>')+'</svg>';
  const center='<div class="between11" aria-live="polite">'+arrows+(moved?'<b>'+Math.abs(moved)+' 个</b>':'')+'</div>';
  return '<div class="pairDesk tables11"><div class="workTitle"><span class="countBoth11">共 '+total+' 个</span><h2>'+title+'</h2>'+button11('brain','心算')+'</div>'+
    '<div class="tablePair11" style="--cakeRows:'+rows+'">'+table(0)+center+table(1)+'</div>'+
    '<div class="workFoot">'+button11('undo11','撤销','','',w.undo.length?'':'disabled')+note11(t)+
    button11('useWork',t.k==='share'?'这样分':'挪好了','','green11')+'</div></div>'
}
function passCake11(side,from){
  const w=counter11,t=fairOrder();
  if(w.screen!=='divide'||!transferTask11(t)||![0,1].includes(side))return;
  if(!(side?t.a+t.b-w.left:w.left))return;
  const target=i=>stall.querySelector('.serving11[data-v="'+i+'"] .pic:last-child');
  const rect=from||itemRect(target(side));
  w.undo.push(Journey.snap(w));if(w.undo.length>40)w.undo.shift();
  w.left+=side?1:-1;
  w.used=true;w.hint=0;fairError='';
  counterSound('step');renderFair();
  passItem(rect,target(1-side))
}
function pair11(t,pick){
  if(transferTask11(t))return tables11(t);
  const w=counter11,flavor=t.k==='flavor',sum=pick?t.a:t.a+t.b;
  const names2=pick?[flavours[shop.star],flavours[(shop.star+1)%9]]:[t.atLeast?'巧克力':'草莓','蓝莓'];
  const take=Fair.sum(w.moved);
  const body=[0,1].map(i=>{
    const fl=pick?(shop.star+i)%9:(i?1:t.atLeast?2:0);
    const n=pick?w.moved[i]:i?sum-w.left:w.left,cmd=pick?'pick'+i:'side'+i;
    const len=pick?Math.min(10,t.parts[i],t.b):10;
    const title=names2[i]+(pick?' '+t.parts[i]+' 个':'');
    const text=pick?'取 '+n:n+' 个';
    return '<div class="pairLine" style="'+paint(fl)+'"><div class="lineHead"><span>'+title+'</span><b>'+text+'</b></div>'+
      '<div class="lineSteps">'+button11('decr','−',i,'minus11','aria-label="'+names2[i]+'减少一个"')+
      strip11(cmd,len,n,fl,0,false,false,true)+
      button11('incr','＋',i,'plus11','aria-label="'+names2[i]+'增加一个"')+'</div></div>'
  }).join('');
  const title=pick?'这趟带 '+t.b+' 个　已取 '+take:t.ask;
  return '<div class="pairDesk"><div class="workTitle"><h2>'+title+'</h2>'+
    (!flavor?button11('brain','心算'):'')+'</div>'+body+
    '<div class="workFoot">'+button11('undo11','撤销')+note11(t)+
    button11('useWork',pick?'去留货':'这样分','','green11')+'</div></div>'
}
function matTip(t){
  const w=counter11;
  if(w.hand&&t.hands==='carry')return '点要移的个数，给另一盘凑十。';
  if(Journey.bundle(t))return w.joined?'把两张票合成几盒零几个。':'点两张票，可以靠拢来看。';
  if(w.hand&&t.hands==='borrow')return '打开一盒，让散的够拿。';
  if(t.k==='pack')return '点到第几盒，就装几盒。';
  if(t.unitBox)return '上排是整盒，下排是散装。';
  if(t.budget||t.gift!==undefined)return '大面额可以换开。';
  return t.op==='−'?'整盒能打开，多拿的可以放回。':'点格子，选择要添的数量。'
}
function carry11(t){
  return '<div class="pairDesk carryDesk"><div class="workTitle"><h2>帮 28 和 5 凑一整盒</h2></div>'+
    [8,5].map((n,i)=>'<div class="pairLine" data-goal="carry'+(1-i)+'" style="'+paint((shop.star+i)%9)+'"><div class="lineHead">'+
      (i?'新来的 5 个':'原有 2 盒，另有 8 个')+'<b>移到另一盘 '+(i?'↑':'↓')+'</b></div>'+
      strip11('carry'+i,n,n,(shop.star+i)%9)+'</div>').join('')+
    '<div class="workFoot"><span></span>'+note11(t)+'<span></span></div></div>'
}
function groups11(t){
  const w=counter11,people=t.flags?['红队','蓝队']:[names[t.g],names[t.other]];
  const events=[t.a,t.b];
  const ticket=i=>button11('putTogether','<span>'+(t.flags?flagSvg(i):pic(faces[i?t.other:t.g]))+people[i]+' '+events[i]+'</span>'+handful(events[i]),i,'team11','data-goal="group"');
  return '<div class="teams11 '+(w.joined?'touching11':'')+'">'+[w.flag,1-w.flag].map(ticket).join('')+
    '<small>'+(w.joined?'点一下分开':'点一下靠拢')+'</small></div>'
}
function mat11(t){
  const w=counter11,pack=t.k==='pack',sub=t.op==='−',money=t.unit==='元'||t.gift!==undefined;
  if(t.hands==='carry'&&w.hand)return carry11(t);
  const combine=Journey.bundle(t);
  const a=pack||combine?0:t.a,wholeN=Math.floor(a/10),unit=a%10,boxes=wholeN-w.opened-w.tens,singles=unit+w.opened*10-w.ones;
  const start=pack?0:sub?a-w.tens*10-w.ones:a+w.tens*10+w.ones;
  const tens=sub?boxes:Math.floor(start/10),pieces=sub?singles:start%10;
  const tenLabel=money?'张十元':'盒',oneLabel=money?'元':'个';
  const moving=money?(sub?'拿出':'加上'):pack||combine?'装车':sub?'取走':'添上';
  const caption=(pack||combine?'装好':sub?'还在这里':'现在')+'　'+tens+' '+tenLabel+'　'+pieces+' '+oneLabel;
  const amount=w.tens*10+w.ones;
  const spares=Math.max(pieces-20,0);
  const cabinet=combine?groups11(t):'<div class="boxDisplay" data-goal="basket">'+
    '<span class="packed11">'+(money?banknote(10):whole()).repeat(tens)+'</span>'+
    '<span class="loose11">'+(money?banknote(1):cake11()).repeat(Math.min(pieces,20))+'</span>'+
    (spares?'<small>还放着 '+spares+' '+oneLabel+'</small>':'')+
    (start===0&&pack?'<b>把整盒放上来</b>':'')+'</div>';
  const row=(box,n,selected)=>{
    if(!n)return '';
    const section=box?'tens':'ones',unit=box?tenLabel:oneLabel;
    return '<div class="transferRow"><span>'+selected+' '+unit+'</span>'+
      strip11(section,n,selected,shop.star,0,box,false,true,money)+
      button11('unpick','−',section,'minus11','aria-label="放回一个单位"')+'</div>'
  };
  const countTens=sub?Math.min(10,wholeN-w.opened):pack||combine?10:t.hands==='add'&&w.hand?0:5;
  const countOnes=sub?Math.min(10,unit+10*w.opened):pack&&t.b===0?0:10;
  const action=sub?'<div class="actions11">'+button11('unbox',money?'换开 10 元':'开一盒','','red11',boxes<=0?'disabled':'')+
    (w.opened&&singles>=10?button11('closeBox',money?'换回':'合回'):'')+'</div>':'';
  const extras=[];
  if(reward11(2)&&!sub&&!money&&countTens>=5&&!w.hand)extras.push(button11('rowFive','装 5 盒'));
  if(sub&&w.ones&&w.ones<=5&&countOnes>=w.ones+5&&w.ones+5+10*w.tens<=t.b)extras.push(button11('plusFive','＋ 5 '+oneLabel));
  if(!sub&&!pack&&!combine&&!money&&w.ones>=5)extras.push(button11('carryTen','凑一盒','','',w.ones===10?'':'disabled'));
  const title=w.hand?({add:'给新来的 4 人添点心',boxes:'再添两整盒',borrow:'先给山下队 27 个'})[t.hands]:t.ask;
  return '<div class="matDesk '+(money?'useMoney':'')+'"><div class="workTitle"><h2>'+title+'</h2>'+
    (w.hand?'':button11('brain','心算'))+'</div>'+
    '<div class="matArea"><div class="board11">'+(combine?'':'<div class="trayCaption">'+caption+'</div>')+cabinet+action+'</div>'+
    '<div class="takeBoard"><strong>'+moving+'　'+(w.tens?w.tens+' '+tenLabel:'')+
      (w.ones||!w.tens?(w.tens?'　':'')+w.ones+' '+oneLabel:'')+'</strong>'+
    row(true,countTens,w.tens)+row(false,countOnes,w.ones)+(extras.length?'<div class="extra11">'+extras.join('')+'</div>':'')+'</div></div>'+
    '<div class="workFoot">'+button11('undo11','撤销')+note11(t)+
      button11('useWork',pack||combine?'装好了':sub?'拿好了':'添好了','','green11',w.hand&&sub?'disabled':'')+'</div></div>'
}
function receipt11(q,r){
  if(q.k==='gift'||q.gift!==undefined)return Fair.gifts[q.gift].name+' · 交 '+q.out+' 个，收 '+q.cost+' 元';
  if(q.k==='pickup')return '已取 '+q.out+' 个，留 '+q.n+' 个';
  if(q.k==='return')return q.b+' ＋ '+q.out+' ＝ '+q.cost+' 个';
  if(q.k==='flavor')return r.portion+' ＋ '+(q.out-r.portion)+' ＝ '+q.out;
  if(q.k==='share'||q.k==='move')return '左 '+r.portion+' 个 · 右 '+(q.out-r.portion)+' 个';
  if(q.k==='chain'&&q.half)return q.expr;
  if(q.expr)return q.expr+' ＝ '+q.n;
  return '交 '+q.out+' 个 · 收 '+q.cost+' 元'
}
function sumLine11(r){
  if(!r.pay.length)return '回来的时候一起付';
  return r.pay.map(x=>{
    const n=Fair.sum(x.bills),d=n-x.due;
    return names[x.g]+(d===0?'正好 '+n+' 元':d>0?'付 '+n+' 找 '+d:'付 '+n+' 补 '+(-d))
  }).join(' · ')
}
function fairSale(){
  const w=counter11,q=fairOrder();
  if(w.screen==='sold')return;
  till11??=Journey.till();
  if(!Journey.tillOK(q.pay,till11,true))return;
  const r=Journey.record(shop,w,till11);
  if(!Fair.ledger(Fair.current(shop),r))throw Error('交货前的数量和小票不一致');
  shop.log.push(r);shop.visits++;shop.sales+=r.cash;shop.delivered+=r.count;
  w.screen='sold';w.entry='';w.hint=0;w.undo=[];
  if(q.k!=='pickup'){
    const tag=q.k==='return'?fGuest()?.tag:null,parts=q.k==='chain'&&w.step===2?chainText(q,w):null;
    const front=receipt11(q,r),carried=w.carry===2?['28 ＋ 2 ＝ 30','30 ＋ 3 ＝ 33']:w.carry===5?['5 ＋ 5 ＝ 10','20 ＋ 10 ＋ 3 ＝ 33']:null;
    slips.unshift({guest:q.g,title:Fair.places[shop.fair.at%4],...(tag?{seal:tag}:{}),
      ...(carried?{first:carried[0]}:parts?{first:parts.first+' ＝ '+parts.mid}:{}),front:carried?carried[1]:parts?parts.second+' ＝ '+q.n:front,
      caption:'实收 '+q.cost+' 元',back:sumLine11(r)});
    slips.length=Math.min(slips.length,6)
  }
  renderFair();counterSound('seal');
  animateCue($('.sentStamp'),[{opacity:0,transform:'rotate(-9deg) scale(1.4)'},{opacity:1,transform:'rotate(-6deg) scale(1)'}],260)
}
function sold11(t){
  const r=shop.log.at(-1),held=t.k==='pickup'||t.k==='return',flag=t.flags?flagSvg(r.flag):'';
  const thumb=t.gift!==undefined?giftPicture(t.gift):held?stickerPic(fGuest().tag):flag||cake11();
  const result=t.k==='pickup'?'留好啦':t.k==='return'?'取齐啦':'送到啦';
  const caption=t.k==='pickup'?stickers[r.tag].name+'取货单':t.flags?(r.flag?'蓝队':'红队')+'先上车':t.gift!==undefined?Fair.gifts[t.gift].name:Fair.titles[shop.fair.at];
  const route=t.k==='chain'&&counter11.step===2?chainText(t,counter11):null;
  const record=r.carry===2?'28 ＋ 2 ＝ 30<br>30 ＋ 3 ＝ 33':r.carry===5?'5 ＋ 5 ＝ 10<br>20 ＋ 10 ＋ 3 ＝ 33':route?route.first+' ＝ '+route.mid+'<br>'+route.second+' ＝ '+t.n:receipt11(t,r);
  const actual=t.k==='pickup'?'<div class="reserved11">'+r.left.map((v,i)=>v?cake11((shop.star+i)%9)+v:'').join('')+'</div>':'';
  const boxes=t.k==='math'&&t.hands?'<div class="handResult">'+handful(t.n)+'</div>':'';
  return '<div class="fairSold"><div class="miniPrint">'+scene11(shop.fair.at)+'<div class="ticketMedal">'+thumb+'</div><b>'+caption+'</b></div>'+
    '<div class="sent11"><span class="sentStamp">'+result+'</span><strong>'+record+'</strong>'+actual+boxes+
    '<div>'+sumLine11(r)+'</div>'+button11('next',ShopPlan.last(shop)?'收店啦':shop.log[0]?.tag&&shop.slot===2?'回来取货':'下一位客人','','green11')+'</div></div>'
}
function renderFair(){
  cancel11();clearFlights();
  const w=counter11,t=fairOrder();
  done=w.screen==='sold';phase='market';$('#cat').disabled=done;$('#friend').disabled=done;
  cat(done||w.hint>0);$('#cat').setAttribute('aria-expanded',String(w.hint>0));
  progress();board.classList.toggle('pay11',w.screen==='cash');
  if(w.screen==='cash'){paintTill();return}
  renderFairHeader();
  const draw={math:math11,mat:mat11,gift:gift11,pick:x=>pair11(x,true),divide:x=>pair11(x,false),tag:label11,claim:label11,sold:sold11};
  stall.className='paper work11 stage-'+w.screen;stall.hidden=false;
  stall.innerHTML=draw[w.screen](t);
  if(w.hint>=2)showWhere11(t,w);
  rememberSoon()
}

function showWhere11(t,w){
  const point=(act,n)=>stall.querySelector('[data-act="'+act+'"]'+(n==null?'':'[data-v="'+n+'"]'))?.classList.add('nudge11');
  if(w.hand){
    const act={add:'ones',boxes:'tens',carry:'carry1',borrow:'unbox'}[t.hands];
    point(act,t.hands==='borrow'?null:w.hint===2?1:t.hands==='add'?4:2);
    return
  }
  if(w.screen==='mat'){
    if(t.op==='−'&&t.a%10+10*w.opened<t.b%10)point('unbox');
    else if(Journey.bundle(t)&&!w.joined)point('putTogether');
    else{
      const n=t.k==='pack'?t.n:Journey.bundle(t)?t.n:t.b;
      if(Math.floor(n/10)!==w.tens)point('tens',Math.floor(n/10));
      else if(n%10!==w.ones)point('ones',n%10)
    }
  }else if(w.screen==='claim')point('claim',fGuest().tag);
  else if(w.screen==='math'&&t.k==='chain'&&!w.step)point('step');
  else if(w.screen==='divide'){
    if(transferTask11(t)){
      if(w.left===t.n)point('useWork');
      else point('passCake',w.left>t.n?0:1)
    }else point('side0',t.blue?6:t.atLeast?6:8)
  }
}
function helpPrepare11(){
  const w=counter11,t=fairOrder();
  if(w.hand||w.hint!==3)return;
  const prev=Journey.snap(w);
  if(w.screen==='mat'){
    const n=t.k==='pack'||Journey.bundle(t)?t.n:t.b;
    w.tens=Math.floor(n/10);w.ones=n%10;
    if(t.op==='−')w.opened=Number(t.a%10<w.ones);
    if(Journey.bundle(t))w.joined=true
  }else if(w.screen==='pick'){
    const a=Math.min(t.parts[0],t.b-w.moved[1],Math.max(t.b-t.parts[1],w.moved[0],Math.floor(t.b/2)));
    w.moved=[a,t.b-a]
  }else if(w.screen==='divide'){
    if(!Journey.correctOnTray(t,w))w.left=t.k==='flavor'?(t.blue?6:t.atLeast?6:8):t.n
  }else if(w.screen==='math'&&t.k==='chain'){
    if(!w.step)w.step=1;
    w.entry=String(w.step===1?chainText(t,w).mid:t.n)
  }else return;
  if(!Fair.same(prev,Journey.snap(w))){
    w.undo.push(prev);if(w.undo.length>40)w.undo.shift()
  }
  w.hint=0;w.used=true;renderFair();counterSound('step');
  const line=stall.querySelector('.whisper11');
  if(line)line.textContent=w.screen==='math'?'看看这一步，确认后接着算。':'一起数数看，合适就交给客人。'
}
function turn11(stage){
  const w=counter11;w.screen=stage;w.entry='';w.hint=0;fairError='';
  renderFair()
}
function takePayment(){
  const w=counter11;
  w.hand=false;w.screen='cash';w.hint=0;w.entry='';till11=Journey.till();
  nextPayer()
}
function prepared(t){
  const w=counter11;
  w.hand=false;w.hint=0;
  if(t.k==='pickup'){
    const least=Math.max(w.moved[0],t.b-t.parts[1]),most=Math.min(t.parts[0],t.b-w.moved[1]);
    const a=w.screen==='pick'?w.moved[0]:Math.min(most,Math.max(least,Math.ceil(t.b/2)));
    w.leftovers=[t.parts[0]-a,t.parts[1]-(t.b-a)];
    turn11('tag');return
  }
  if(t.k==='move'||t.k==='share')w.left=t.n;
  takePayment()
}
function oops11(message){
  fairError=message;renderFair()
}
function decided(){
  const w=counter11,t=fairOrder(),asked=w.step===1?chainText(t,w).mid:t.n;
  if(!w.entry)return oops11('在问号里填一个数。');
  if(w.entry!==String(asked)){
    if(t.k==='chain'&&!w.step&&!t.half){
      const route=[0,1,...(t.first[1]===t.last[1]?[2]:[])].find(path=>w.entry===String(chainText(t,{path}).mid));
      if(route!==undefined){w.path=route;w.step=2;turn11('math');return}
    }
    w.entry='';
    if(t.gift!==undefined)return oops11('看一看礼盒上挂着的价签。');
    if(t.unitBox||t.k==='pack')return oops11('1 盒有 10 个。数数合起来有几个。');
    return oops11(w.step===2?'上一步对啦，用刚才的数接着算。':'再看一看，点粥粥可以帮忙。')
  }
  if(w.step===1){w.step=2;turn11('math');counterSound('step');return}
  prepared(t)
}
function useWork(){
  const w=counter11,t=fairOrder();
  if(w.hand&&t.hands==='borrow')return oops11('先打开一盒看看。');
  if(!Journey.correctOnTray(t,w)){
    if(w.screen==='divide')return oops11(t.k==='flavor'?(t.atLeast?'巧克力要够 6 个哦。':t.blue?'这次想多一点蓝莓。':'两种都要，草莓多一些。'):t.k==='move'?'左边少 3 个，右边多 3 个。':'看看两边一样多吗？');
    if(w.screen==='pick')return oops11('看看这次先取几个。');
    if(t.unitBox||t.k==='pack')return oops11(t.unitBox&&w.ones===10?'10 个正好装满 1 盒，点「凑一盒」。':'一盒 10 个。看看要装几盒？');
    return oops11('数数看，和客人要的一样吗？')
  }
  prepared(t)
}
function adjust11(cmd,n){
  const w=counter11,t=fairOrder(),last=Journey.snap(w);
  const save=()=>{if(!Fair.same(last,Journey.snap(w))){
    w.undo.push(last);if(w.undo.length>40)w.undo.shift();
    counterSound('step')
  }};
  if(w.screen==='divide'||w.screen==='pick'){
    if(transferTask11(t))return;
    const pick=w.screen==='pick',side=cmd==='incr'||cmd==='decr'?+n:Number(cmd.slice(-1));
    if(![0,1].includes(side))return;
    const old=pick?w.moved[side]:side?t.a+t.b-w.left:w.left;
    const v=cmd==='incr'?old+1:cmd==='decr'?old-1:+n;
    if(pick){
      if(v<0||v>t.parts[side]||v+w.moved[1-side]>t.b)return oops11('这趟先拿 '+t.b+' 个，可以先放回一些。');
      w.moved[side]=v
    }else{
      const k=side?t.a+t.b-v:v;
      if(k<0||k>t.a+t.b||t.k==='flavor'&&(k<4||k>10))return oops11('两盘都要装得下。');
      w.left=k
    }
  }else if(w.screen==='mat'){
    if(cmd==='closeBox'){
      if(!w.opened||t.a%10+(w.opened-1)*10<w.ones)return;
      w.opened--
    }else if(cmd==='rowFive'){
      if(t.op==='−'&&t.b<50+w.ones)return oops11('先看看，这一趟要带几个。');
      w.tens=5
    }else if(cmd==='plusFive'){
      if(w.ones>5||w.ones+5>t.a%10+w.opened*10)return;
      w.ones+=5
    }else if(cmd==='carryTen'){
      if(w.ones!==10||w.tens>=10)return;
      w.tens++;w.ones=0
    }else if(cmd==='unbox'){
      if(t.op!=='−'||Math.floor(t.a/10)-w.tens-w.opened<1)return;
      w.opened++;w.hand=false
    }else if(cmd==='unpick'){
      if(!['tens','ones'].includes(n))return;
      w[n]=Math.max(0,w[n]-1)
    }else if(cmd==='tens'||cmd==='ones'){
      if(+n<=0||+n>10)return;
      if(t.op==='−'&&(cmd==='tens'?+n+w.opened>Math.floor(t.a/10):+n>t.a%10+10*w.opened))return;
      if(t.op==='−'&&(+n*(cmd==='tens'?10:1)+(cmd==='tens'?w.ones:w.tens*10))>t.b)
        return oops11('这趟拿多了，整盒可以打开。');
      w[cmd]=+n
    }else if(cmd==='carry0'||cmd==='carry1'){
      const goal=cmd==='carry0'?5:2;
      if(+n!==goal)return oops11('移 '+n+' 个，另一盘会有 '+(+n+10-goal)+' 个。再试试。');
      w.hand=false;w.used=true;w.carry=goal;w.ones=5;w.tens=0;prepared(t);return
    }else return
  }else return;
  save();w.used=true;renderFair()
}
function fairAction(cmd,n){
  const w=counter11,t=fairOrder();
  fairError='';
  if(w.screen==='sold'){
    if(cmd==='next')nextVisit();
    return
  }
  if(w.screen==='cash'){cashAction(cmd,n);return}
  if(['pick0','pick1','side0','side1','incr','decr','tens','ones','unbox','closeBox','unpick','carry0','carry1','rowFive','plusFive','carryTen'].includes(cmd)){
    adjust11(cmd,n);return
  }
  switch(cmd){
    case 'passCake':passCake11(+n);return;
    case 'assist':helpPrepare11();return;
    case 'digit':if(w.screen!=='math')return;w.entry=type11(w.entry,n);break;
    case 'step':w.step=w.step?0:1;w.path=0;w.entry='';break;
    case 'stepBack':w.step=1;w.entry='';break;
    case 'route':w.path=t.threeTeams&&+n===2?2:1;w.step=1;w.entry='';break;
    case 'flag':w.flag=+n;break;
    case 'putTogether':w.joined=!w.joined;counterSound('step');break;
    case 'answer':if(w.screen==='math')decided();return;
    case 'chooseGift':w.gift=+n;turn11('math');return;
    case 'otherGift':counter11=Journey.desk(shop);break;
    case 'showMat':{
      let stage=['share','move'].includes(t.k)?'divide':t.k==='pickup'&&t.parts[1]?'pick':'mat';
      turn11(stage);return
    }
    case 'brain':if(!w.hand)turn11('math');return;
    case 'undo11':if(w.undo.length)Journey.rewind(w,w.undo.pop());break;
    case 'useWork':useWork();return;
    case 'label':if(w.screen==='tag'&&Fair.stickers.includes(n)){w.tag=n;takePayment()}return;
    case 'claim':
      if(w.screen!=='claim')return;
      if(n!==fGuest().tag)return oops11('看看客人带来的贴纸。');
      takePayment();return;
    default:return
  }
  renderFair()
}
function askHelper(){
  if(done||busy())return;
  fairError='';
  if(isModernCash()||counter11?.screen==='cash'){
    const c=till11;
    c.hint=(c.hint+1)%4;
    if(c.hint>=2&&Fair.sum(chargedNow().bills)>chargedNow().due)c.count=true;
    if(c.hint===0)c.count=false;
    paintTill();return
  }
  const w=counter11,t=fairOrder();
  w.hint=(w.hint+1)%4;
  if(w.hint===3){
    if(w.hand){renderFair();return}
    if(w.screen==='math'&&t.k==='chain'&&!w.step){w.step=1;w.entry=''}
    else if(w.screen==='math'&&t.k!=='chain'){
      w.screen=['share','move'].includes(t.k)?'divide':t.k==='pickup'&&t.parts[1]?'pick':'mat'
    }
  }
  renderFair()
}
function dispatch11(cmd,value){
  if(busy()||stall.hidden)return;
  if(atFair())fairAction(cmd,value);
  else if(isModernCash())cashAction(cmd,value)
}
function stallKeydown(e){
  if(e.key==='Enter'&&e.target.closest('button:focus-visible')&&!e.target.matches('[data-act="digit"]'))return;
  if(e.key==='Enter'){
    e.preventDefault();
    const cmd=stall.querySelector('[data-act="answer"],[data-act="request"],[data-act="useWork"]');
    if(cmd&&!cmd.disabled)cmd.click()
  }else if(/^\d$/.test(e.key)||e.key==='Backspace'||e.key==='Delete'){
    e.preventDefault();dispatch11('digit',e.key.length===1?e.key:e.key==='Delete'?'清空':'退')
  }
}
let held11=null;
function cancel11(){
  if(held11?.float)held11.float.remove();
  held11?.el?.classList.remove('sending11');
  held11=null;
  for(const b of stall.querySelectorAll('.hover11'))b.classList.remove('hover11')
}
function hit11(e){
  return document.elementFromPoint(e.clientX,e.clientY)
}
function selectable11(d,e){
  const el=hit11(e);if(!el)return null;
  const to=el.closest('[data-act]'),dest=el.closest('[data-goal]');
  if(d.cmd==='passCake')return to?.dataset.act==='passCake'&&to!==d.el?d.el:null;
  if(d.row&&to?.closest('[data-row]')===d.row)return to;
  if(d.cmd==='putTogether'&&dest?.dataset.goal==='group'&&dest!==d.el)return d.el;
  if(d.cmd==='received'&&dest?.dataset.goal==='till'||d.cmd==='coin'&&el.closest('.tray11')||d.cmd==='uncoin'&&el.closest('.bank11')||
     d.cmd==='label'&&dest?.dataset.goal==='sticker'||d.cmd.startsWith('carry')&&dest?.dataset.goal===d.cmd||
     ['ones','tens'].includes(d.cmd)&&dest?.dataset.goal==='basket')return d.el;
  return null
}
stall.addEventListener('pointerdown',e=>{
  const el=e.target.closest('[data-act]');
  if(!e.isPrimary||e.button!==0||!el||el.disabled||busy()||held11)return;
  const row=el.closest('[data-row]'),cmd=el.dataset.act;
  if(cmd==='passCake'&&el.getAttribute('aria-disabled')==='true')return;
  if(!row&&!['coin','uncoin','label','received','putTogether','passCake'].includes(cmd))return;
  held11={id:e.pointerId,row,cmd,el,x:e.clientX,y:e.clientY};
  el.setPointerCapture(e.pointerId)
});
stall.addEventListener('pointermove',e=>{
  const d=held11;
  if(!d||e.pointerId!==d.id||busy())return;
  const next=selectable11(d,e);
  stall.querySelectorAll('.hover11').forEach(b=>b.classList.remove('hover11'));
  if(d.cmd==='passCake'){
    if(!d.float&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>12){
      const piece=d.el.querySelector('.pic:last-child');
      if(!piece)return;
      const size=Math.max(38,piece.getBoundingClientRect().width);
      d.float=piece.cloneNode();
      d.float.classList.add('flying');
      Object.assign(d.float.style,{width:size+'px',height:size+'px',transform:'translate(-50%,-58%)'});
      document.body.append(d.float);
      d.el.classList.add('sending11')
    }
    if(d.float)Object.assign(d.float.style,{left:e.clientX+'px',top:e.clientY+'px'});
    if(next)hit11(e)?.closest('.serving11')?.classList.add('hover11');
    return
  }
  if(next&&d.row)for(const b of d.row.children)b.classList.toggle('hover11',+b.dataset.v<=+next.dataset.v);
  else if(next)hit11(e)?.closest('.tray11,.bank11,[data-goal]')?.classList.add('hover11')
});
stall.addEventListener('pointerup',e=>{
  const d=held11;if(!d||d.id!==e.pointerId)return;
  const tap=!d.float&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<14;
  const dest=tap&&hit11(e)?.closest('[data-act]')===d.el?d.el:selectable11(d,e);
  const from=itemRect(d.float);
  cancel11();
  if(d.cmd==='passCake'){
    if(dest&&!busy()&&d.el.isConnected&&atFair())passCake11(+d.el.dataset.v,from);
    return
  }
  if(dest)dispatch11(d.cmd==='received'&&!tap?'keep':d.cmd,dest.dataset.v)
});
for(const ev of ['pointercancel','lostpointercapture'])stall.addEventListener(ev,e=>{if(e.pointerId===held11?.id)cancel11()});
for(const ev of ['blur','resize','pagehide'])window.addEventListener(ev,cancel11);
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel11();clearFlights()}});
stall.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');
  if(!b||b.disabled||e.detail&&(b.closest('[data-row]')||['coin','uncoin','label','received','putTogether','passCake'].includes(b.dataset.act)))return;
  dispatch11(b.dataset.act,b.dataset.v)
});
