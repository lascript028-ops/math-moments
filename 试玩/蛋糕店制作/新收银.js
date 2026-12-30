'use strict';
const stall=$('#stall');
let till11=null,counter11=null,fairError='';
const atFair=()=>inShop()&&Fair.is(shop);
const isModernCash=()=>inShop()&&!atFair()&&shop.edition===3&&phase==='cash';
const facePair=(g,h)=>h===undefined?pic(faces[g]):'<span class="friends">'+pic(faces[g])+pic(faces[h])+'</span>';
function resetStall(){
  clearFlights();stall.hidden=true;stall.replaceChildren();
  board.classList.remove('pay11','visiting');delete board.dataset.place;
  fairError='';counter11=null;till11=null;
  $('#friend').classList.remove('delighted');
  $('#cat').setAttribute('aria-expanded','false')
}
const canonicalPay=()=>atFair()?fairOrder().pay:Journey.mainPay(shop,order);
const rowsDue=()=>till11?.reverse?canonicalPay().slice().reverse():canonicalPay();
const reward11=n=>atFair()&&(LAB?shop.fair.run>0||shop.fair.at>=n*4:(replayHome?.shop?.fair||shop.fair).marks.length>=n*4);
const canSwapPay=()=>reward11(3)&&rowsDue().length===2&&shop.fair.run>0&&!till11.paid.length&&!till11.coins.length&&!till11.ask;
const chargedNow=()=>rowsDue()[till11.paid.length];
function cashLine(q){
  const p=Journey.mainPay(shop,q)[0],v=Fair.sum(p.bills),d=v-p.due;
  return d>0?'找回 '+v+' − '+p.due+' ＝ '+d+' 元':d===0?'正好 '+v+' 元':'补了 '+(p.due-v)+' 元，共 '+p.due+' 元'
}
function openNewCash(money){
  clearFlights();cancelDrag();cancelSlide();clearMark();totalInput.blur();
  phase='cash';board.dataset.phase='cash';till11=money||Journey.till();tender=till11.coins;
  renderOrder();$('#cat').disabled=false;$('#friend').disabled=false;cat();
  paintTill()
}
function button11(cmd,label,v='',cls='',props=''){
  return '<button class="ctl11 '+cls+'" data-act="'+cmd+'" data-v="'+v+'" '+props+'>'+label+'</button>'
}
function pad11(value,cmd,label,short=false){
  return '<div class="pad11'+(short?' compactPad':'')+'">'+
    '<div class="digitRow">'+[1,2,3,4,5,6,7,8,9,'清空',0,'退'].map(n=>button11('digit',n==='退'?'⌫':n,n,
        typeof n==='string'?'alt11':'',n==='退'?'aria-label="退格"':'')).join('')+'</div>'+
    button11(cmd,label,'','green11')+'</div>'
}
function banknote(n){
  return '<span class="bill11 yuan'+n+'"><b>'+n+'</b><small>元</small></span>'
}
function showTotal(p,index){
  const nums=p.bills;
  const notes=nums.map(banknote).join('');
  const value=Fair.sum(nums);
  const tag=atFair()&&(shop.fair.at>=12||fairOrder().k==='ready'&&nums.length>1)||till11?.hint>0;
  return '<div class="notes11">'+notes+'</div>'+(tag&&nums.length>1?'<small class="given11">共 '+value+' 元</small>':'')
}
function cashCoach(p){
  const c=till11,given=Fair.sum(p.bills),made=Fair.sum(c.coins);
  if(fairError)return fairError;
  if(c.hint===3)return '点「一起收」，粥粥会示范下一步。';
  if(c.hint>=2)return given===p.due?'一样多，钱可以收好。':given<p.due?'客人给得少，请他从钱袋补一点。':
    (p.need&&!c.coins.includes(p.need)?'记得留一张 '+p.need+' 元。':'从 '+p.due+' 接着数到 '+given+'。');
  if(c.hint)return '比一比，应收和收到的，哪边多？';
  if(c.ask)return '让客人从自己的钱袋里补。';
  if(c.count&&given===p.due)return made?'两边一样多，零钱可以拿回。':'两边一样多，不用找钱。';
  if(c.count&&given<p.due)return made?'先拿回店里的钱，再请客人补钱。':'从收到的 '+given+' 元数到 '+p.due+' 元。';
  if(c.count)return '从小票上的 '+p.due+' 接着数。';
  if(made)return '点盘里的钱，可以拿回。';
  return p.need?'找的钱里想要一张 '+p.need+' 元。':atFair()&&fairOrder().gift!==undefined?'看礼盒上的价签。':'先看看小票，再看看收到的钱。'
}
function paintTill(){
  clearFlights();
  const c=till11,rows=rowsDue(),i=c.paid.length,p=rows[i],v=Fair.sum(p.bills);
  if(!atFair())tender=c.coins;
  board.classList.add('pay11');stall.hidden=false;stall.className='paper register11';
  const notes=c.coins,amt=Fair.sum(notes),last=notes.at(-1);
  const who=names[p.g],paid=rows.length>1?'<div class="twoBills">'+rows.map((x,k)=>{
    const label=names[x.g]+' '+x.due+' 元'+(k<i?' ✓':'');
    return k!==i&&canSwapPay()?button11('swapPay','先收'+label,'','switchBill11'):
      '<span class="'+(k===i?'dueNow':k<i?'accounted':'')+'">'+label+'</span>'
  }).join('')+'</div>':'';
  if(atFair())renderFairHeader();
  const extra=atFair()&&fairOrder().gift!==undefined?'<span class="tinyGift">'+giftPicture(fairOrder().gift)+'</span>':'';
  const payName=atFair()&&fairOrder().k==='return'||!atFair()&&order.kind==='collect'?'两趟应收':'应收';
  const datum=extra&&p.due===13?'礼盒 8 元 ＋ 散装 5 元':'';
  const counting=v<p.due?v+'　→　'+p.due:v===p.due?v+' ＝ '+p.due:
    p.due+(amt?' ＋ '+amt+' ＝ <b>'+(p.due+amt)+'</b>':'')+'　→　'+v;
  const handover='<div class="customerPay"><button class="payer11" data-act="listen" aria-label="再听一遍">'+pic(faces[p.g])+'</button><span>'+who+'给了</span>'+
    '<button class="received11" data-act="received" aria-label="把收到的钱滑到收好">'+showTotal(p,i)+'</button></div>';
  const left='<div class="billSide">'+paid+'<div class="price11">'+extra+'<span>'+payName+'</span><b>'+p.due+'</b>元'+
    (p.need?'<small>想要 '+p.need+' 元</small>':'')+'</div>'+(datum?'<small>'+datum+'</small>':'')+
    handover+(c.count?'<div class="count11">'+counting+'</div>':'')+
    '<div class="clerk11">'+button11('keep','收好','','green11','data-goal="till"')+
    button11('askCash',c.ask?'回零钱盘':'还差…','','pouch11')+
    (c.hint===3?button11('joinPay','一起收','','buddy11'):'')+'</div>'+
    '<div role="status" class="whisper11 '+(fairError?'ouch':'')+'">'+cashCoach(p)+'</div></div>';
  let right;
  if(c.ask)right='<div class="askSide"><div class="cashGoal">'+who+'还要补 <b class="entry11">'+(c.entry||'？')+'</b> 元</div>'+
    pad11(c.entry,'request','请'+who+'补钱',true)+'</div>';
  else{
    const denoms=atFair()&&shop.fair.at>=8?[1,2,5,10,20,50]:[1,2,5,10];
    const list=Array.from(new Set(notes)).map(n=>{
      const repeats=notes.filter(x=>x===n).length;
      return button11('uncoin',banknote(n)+(repeats===1?'':'<em>×'+repeats+'</em>'),n,'coin11','aria-label="拿回一张 '+n+' 元"')
    }).join('');
    right='<div class="traySide"><div class="trayTop"><span>零钱盘 · '+(notes.length>1?(amt-last)+'＋'+last+'＝':'')+'<b>'+amt+' 元</b></span>'+
      button11('count',c.count?'收起来':'接着数','','bare11')+'</div>'+
      '<div class="tray11" aria-label="要找回的零钱">'+(list||'<span>找钱时，把钱放在这里</span>')+'</div>'+
      '<div class="bank11">'+denoms.map(n=>button11('coin',banknote(n),n,'coin11','aria-label="放入 '+n+' 元"')).join('')+'</div>'+
      '<div class="clerk11">'+button11('undoCoin','拿回','','',notes.length?'':'disabled')+button11('payBack','交给'+who,'','green11')+'</div></div>'
  }
  stall.innerHTML=left+right;
  $('#cat').setAttribute('aria-expanded',String(c.hint>0));rememberSoon()
}
function nextPayer(){
  const c=till11;
  // 已点好的同额钱夹直接核对，保留分栏记录。
  while(chargedNow()?.auto)c.paid.push({back:[]});
  if(chargedNow()){fairError='';paintTill();return}
  if(atFair())fairSale();
  else finishSale(Bakery.check(order,counts,answer,previous,sign))
}
function finishPayer(){
  const c=till11,p=chargedNow();
  if(!p)return;
  const back=c.coins.slice();
  if(!Fair.paid(p,{back}))return;
  c.paid.push({back});
  c.coins=[];c.hint=0;c.count=false;c.ask=false;c.entry='';fairError='';
  counterSound('coin');nextPayer()
}
function type11(prev,input){
  return input==='清空'?'':input==='退'?prev.slice(0,-1):/^\d$/.test(input)?(prev==='0'||prev.length>=3?input:prev+input):prev
}
function cashAction(cmd,n){
  const c=till11,p=chargedNow();
  if(!p)return;
  const amount=Fair.sum(c.coins),v=Fair.sum(p.bills),d=v-p.due;
  fairError='';
  switch(cmd){
    case 'listen':showTalk();return;
    case 'received':c.count=!c.count;break;
    case 'swapPay':if(canSwapPay()){c.reverse=!c.reverse;c.entry='';c.hint=0;c.count=false}break;
    case 'joinPay':{
      if(c.hint!==3)return;
      c.hint=2;c.count=false;c.ask=d<0;c.coins=[];c.entry='';
      if(d>0){
        c.count=true;
        const first=p.need||Fair.bills(d)[0];
        c.coins=[first];fairError='先放 '+first+' 元。看看合起来是多少。'
      }else if(d<0)fairError='从 '+v+' 数到 '+p.due+'，请'+names[p.g]+'补足。';
      else fairError='两边都是 '+v+' 元，收好就行。';
      break
    }
    case 'askCash':c.ask=!c.ask;c.count=false;break;
    case 'digit':if(c.ask)c.entry=type11(c.entry,String(n));else return;break;
    case 'undoCoin':c.coins.pop();break;
    case 'uncoin':{const at=c.coins.lastIndexOf(+n);if(at>=0)c.coins.splice(at,1);break}
    case 'coin':
      if(![1,2,5,10,20,50].includes(+n)||c.ask)return;
      if(amount+(+n)>v)fairError='比收到的钱还多，再看看。';
      else if(c.coins.length>=32)fairError='把小面额的换成大面额吧。';
      else {c.coins.push(+n);counterSound('coin')}
      break;
    case 'count':c.count=!c.count;break;
    case 'keep':
    case 'payBack':
      // 空盘交给客人也代表不用找钱。两种手势只结清眼前这一栏。
      if(d===0){
        if(!amount)return finishPayer();
        fairError='刚好付清，先把盘里的钱拿回吧。'
      }else if(d<0)fairError=amount?'先拿回店里的钱，再请客人补钱。':c.ask?'看看还差多少，让客人补齐。':'收到的还不够，点「还差…」请客人补钱。';
      else if(cmd==='keep')fairError='收到的钱，和小票一样多吗？';
      else if(amount!==d){c.count=true;fairError=amount>d?'盘里多了点，可以拿回。':'从 '+p.due+' 接着数到 '+v+'。'}
      else if(p.need&&!c.coins.includes(p.need))fairError='总数对啦！能换出一张 '+p.need+' 元吗？';
      else return finishPayer();
      break;
    case 'request':
      if(!c.ask)return;
      if(d>=0)fairError='钱袋已经给够了，再看一看。';
      else if(amount)fairError='请先回零钱盘拿回店里的钱。';
      else if(c.entry!==String(-d)){c.entry='';fairError='还差几元才到 '+p.due+' 元？'}
      else return finishPayer();
      break;
    default:return
  }
  paintTill()
}
