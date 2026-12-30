'use strict';
// 只读检查，既不执行导入内容，也不把文件里的文字拼成页面。
function validSave(s,B,P,inside=false){
  const int=(n,min=0,max=100000000)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  const list=(a,n,f)=>Array.isArray(a)&&a.length<=n&&a.every(f);
  const counts=(a,n)=>list(a,n,x=>int(x,0,10))&&a.length===n;
  const text=t=>typeof t==='string'&&t.length<=80&&!/[<>\x00-\x1f]/.test(t);
  const modern=s?.shop?.edition===3;
  const guest=i=>int(i,0,modern?11:6);
  const mode=m=>m==='shop'||m==='mix'||B.kinds.includes(m);
  const kind=k=>k==='collect'||B.kinds.includes(k);
  function recipe(q){
    if(!q||!kind(q.kind)||!list(q.flavors,3,v=>int(v,0,8))||!int(q.total,2,20))return false;
    const n=q.flavors.length;
    if(n<2||new Set(q.flavors).size!==n||!list(q.given,n,v=>v===null||int(v,1,10))||q.given.length!==n)return false;
    if(n===3&&!['missing','add'].includes(q.kind))return false;
    if(q.pay!==undefined&&(modern?!int(q.pay,1,20):(![10,20].includes(q.pay)||q.pay<=q.total)))return false;
    if(q.tenLid!==undefined&&(!modern||q.tenLid!==true||q.kind!=='missing'||n!==3||q.given[0]+q.given[1]!==10))return false;
    if(q.showOld!==undefined&&(!modern||q.showOld!==true||q.kind!=='change'))return false;
    if(q.withGuest!==undefined&&(!modern||!guest(q.withGuest)))return false;
    if(['bill','subtotal','swap','swapAgain','confirmed'].some(f=>q[f]!==undefined&&typeof q[f]!=='boolean'))return false;
    if(q.amend&&(!Array.isArray(q.amend)||q.amend.length!==2||!int(q.amend[0],0,1)||!int(q.amend[1],-5,5)||q.kind!=='add'))return false;
    if(q.stock&&!counts(q.stock,n))return false;
    if(q.confirmed&&q.kind!=='change')return false;
    if(q.fillBox!==undefined&&(q.fillBox!==true||q.kind!=='missing'||n!==2||q.pay))return false;
    if(q.tagged!==undefined&&(q.kind!=='pickup'||q.tagged!==true))return false;
    if(q.tag!==undefined&&(q.kind!=='collect'||!sticker(q.tag)))return false;
    if(q.model!==undefined&&(q.model!==true||!['compare','change'].includes(q.kind)||q.bill))return false;
    if(q.inverse!==undefined&&(q.inverse!==true||q.kind!=='compare'))return false;
    if(q.swap&&(q.kind!=='open'||q.swapAgain||!int(q.total,11,16)))return false;
    if(q.more!==undefined&&(!q.swapAgain||q.kind!=='open'||!int(q.more,0,1)))return false;
    if(q.moreBy!==undefined&&(q.more===undefined||!int(q.moreBy,2,3)))return false;
    if(q.compared!==undefined&&(!q.subtotal||!int(q.compared,-9,9)||q.given[0]+q.compared!==q.given[1]))return false;
    const [a,b]=q.given;
    if(q.kind==='add')return q.given.every(Boolean)&&B.sum(q.given)===q.total;
    if(q.kind==='missing')return q.given.at(-1)===null&&q.given.slice(0,-1).every(Boolean)&&int(q.total-B.sum(q.given),1,10);
    if(q.kind==='compare')return !!a&&b===null&&int(q.delta,-9,9)&&!!q.delta&&int(a+q.delta,1,10)&&2*a+q.delta===q.total;
    if(a!==null||b!==null)return false;
    if(q.kind==='open')return q.total>=2;
    if(!q.stock)return false;
    if(q.kind==='change')return q.delta!==0&&int(q.delta,-5,5)&&int(q.index,0,1)&&B.sum(q.stock)+q.delta===q.total&&int(q.stock[q.index]+q.delta,1,10);
    if(!int(q.take,1,10)||!int(q.total-q.take,1,10))return false;
    return B.sum(q.stock)+(q.kind==='collect'?q.take:0)===q.total
  }
  const sticker=v=>v===undefined||['heart','flower','paw','fish','star','leaf'].includes(v);
  function desk(d){
    if(!d||!recipe(d.order)||!guest(d.guest)||!list(d.queue,modern?12:7,guest)||!list(d.deck,8,x=>B.kinds.includes(x)))return false;
    const q=d.order,l=q.given.length;
    // v1.0.2 的旧柜台有完整的装盒历史，local.1 另存了前两数的小计。
    const legacy=d.phase===undefined;
    if(!sticker(d.seal)||d.seal&&!d.done||q.more!==undefined&&!d.previous?.length)return false;
    if(d.talkIndex!==undefined&&(d.done||!int(d.talkIndex,0,B.talkPages(q)-1)))return false;
    const ways=B.paths(q),route=ways.find(r=>r.id===d.pair);
    const boxesOK=ns=>counts(ns,l)&&(!q.moreBy||ns.every(Boolean)&&B.sum(ns)===q.total)&&(!q.fillBox||ns[0]===q.given[0])&&(!['pickup','collect'].includes(q.kind)||
      ns.every((v,i)=>v<=q.stock[i])&&B.sum(q.stock)-B.sum(ns)<=10);
    const oldStep=t=>t&&boxesOK(t.counts)&&(t.middle==null||t.middle===ways[0]?.value)&&
      typeof t.answer==='string'&&/^[0-9]{0,2}$/.test(t.answer)&&['','+','-'].includes(t.sign)&&typeof t.choosing==='boolean';
    if(!boxesOK(d.counts)||typeof d.answer!=='string'||!/^[0-9]{0,2}$/.test(d.answer)||
      !['','+','-'].includes(d.sign)||typeof d.choosing!=='boolean'||typeof d.done!=='boolean'||
      !list(d.previous,10,ns=>counts(ns,2)&&ns.every(Boolean)&&B.sum(ns)===q.total))return false;
    if(q.more!==undefined){
      // 交货时最后一项已是新搭配，检查要求能否做到要看交货前的那一项。
      const old=d.previous.at(d.done?-2:-1);
      if(!old||q.moreBy&&(d.previous.length!==(d.done?2:1)||d.done&&d.counts.some((v,i)=>v!==d.previous.at(-1)[i])))return false;
      const dest=old[q.more]+(q.moreBy??1);
      if(!B.portion(q.total,q.more,dest)||q.moreBy!==undefined&&dest===old[1-q.more])return false;
    }
    if(legacy){
      if(!oldStep(d)||!list(d.historyStack,60,oldStep))return false
    }else{
      if(!list(d.historyStack,60,boxesOK)||!['calc','model','pack','wrap','cash','sold'].includes(d.phase)||
        (d.phase==='sold')!==d.done||(d.phase==='cash')!==(d.tender!==null))return false;
      if(d.pair!==''&&!route||d.middle!==null&&(!route||d.middle!==route.value))return false;
      if(q.confirmed&&(!route||d.middle===null))return false;
      if((d.phase==='model'||d.row!==undefined)&&(!q.model||!int(d.row,0,B.BOX)))return false;
      if(d.phase==='calc'||d.phase==='model'){
        if(B.startsWithBoxes(q))return false
      }else if(q.fillBox&&d.phase==='pack'){
        if(d.answer!==''||d.pair!==''||d.choosing)return false
      }else if(q.kind!=='open'){
        if(d.answer!==String(B.result(q))||route&&d.middle===null||d.choosing||
          (q.kind==='compare'&&d.sign!==(q.delta>0?'+':'-')))return false
      }
    }
    if(d.pending&&(!guest(d.pending.guest)||!int(d.pending.wait,0,2)||!recipe(d.pending.ticket)||d.pending.ticket.kind!=='collect'))return false;
    if(q.tagged&&d.done&&(!d.pending?.ticket?.tag||d.pending.guest!==d.guest||
      d.pending.ticket.take!==q.take||!d.counts.every((v,i)=>v===d.pending.ticket.stock[i]&&q.flavors[i]===d.pending.ticket.flavors[i])))return false;
    if(d.tender!==null&&(!q.pay||d.done||!list(d.tender,modern?32:16,i=>[1,2,5,10].includes(i))))return false;
    if(modern&&q.pay&&(d.done||d.tender)){
      const rows=Journey.mainPay(s.shop,q);
      if(!Journey.tillOK(rows,d.money,d.done)||!d.done&&!Fair.same(d.tender,d.money.coins)||Fair.sum(rows[0].bills)!==q.pay)return false
    }else if(d.money!=null)return false;
    if(d.bySlip!==undefined&&(d.bySlip!==true||!q.tag||d.pair!=='12'||d.middle!==B.sum(q.stock)))return false;
    if(d.handWrap!==undefined&&(d.handWrap!==true||!['pack','wrap','sold'].includes(d.phase)))return false;
    if((d.phase==='wrap'||d.handWrap||d.seal)&&(q.pay||q.fillBox||q.amend||q.bill||!['add','missing','compare'].includes(q.kind)))return false;
    if(d.done||d.tender||d.phase==='wrap'){
      if(legacy&&ways.length&&d.middle===null)return false;
      const history=d.done&&q.kind==='open'?d.previous.slice(0,-1):d.previous;
      if(B.check(q,d.counts,d.answer,history,d.sign).error)return false
    }
    return true
  }
  try{
    if(!s||(s.version!==1&&s.version!==2)||!mode(s.mode)||!s.desks||!s.desks[s.mode]||!Object.entries(s.desks).every(([k,d])=>mode(k)&&(k==='shop'&&Fair.is(s.shop)?true:desk(d))))return false;
    if(!list(s.slips,6,r=>guest(r.guest)&&sticker(r.seal)&&
      (r.lid===undefined||modern&&Array.isArray(r.lid)&&r.lid.length===3&&r.lid[0]!==r.lid[1]&&int(r.lid[0],0,8)&&int(r.lid[1],0,8)&&int(r.lid[2],1,9))&&(r.first===undefined||text(r.first))&&[r.title,r.front,r.back,r.caption].every(text)))return false;
    const x=s.shop;
    if(x.edition!==undefined&&x.edition!==2&&!modern)return false;
    if(x.fair&&!Fair.is(x)||modern&&x.day>=8&&!Fair.is(x)||modern&&s.version!==2)return false;
    if(x.round!==undefined&&!int(x.round))return false;
    if(x.rounds!==undefined&&(!list(x.rounds,8,i=>int(i))||x.rounds.length!==8))return false;
    if(s.replay!==undefined&&(inside||!s.replay||s.replay.mode!=='shop'||!validSave(s.replay,B,P,true)||
      !(Fair.is(s.replay.shop)?(x.fair?.marks?.length>s.replay.shop.fair.at):
        (int(s.replay.shop.day,0,7)&&x.history.some(h=>h.day===s.replay.shop.day)))))return false;
    if(!x||![x.seed,x.day,x.slot,x.visits,x.delivered,x.sales].every(v=>int(v))||!int(x.star,0,P.limit(x)-1))return false;
    if(!['opening','active','closing'].includes(x.stage)||x.slot>=P.today(x).list.length)return false;
    if(!Fair.is(x)&&!list(x.log,6,r=>guest(r.guest)&&kind(r.kind)&&int(r.count,1,20)&&int(r.cash,0,20)))return false;
    if(!list(x.history,16,r=>int(r.day)&&int(r.star,0,8)&&int(r.count,1,modern?400:120)&&int(r.cash,0,modern?400:120)))return false;
    if(x.exam!==undefined){
      if(inside||!P.completed(x)||!x.exam||!int(x.exam.last,0,100)||!int(x.exam.best,x.exam.last,100))return false
    }
    const h=s.desks.shop;
    if(Fair.is(x))return Journey.validate(x,h,inside);
    if(h&&modern&&h.order.pay){
      const amount=h.order.total+(h.order.amend?.[1]||0);
      if(h.order.pay!==Fair.sum(P.storyMoney(x,amount)))return false
    }
    if(!h)return !x.day&&!x.slot&&!x.log.length&&x.stage==='opening';
    if(x.log.length!==x.slot+Number(h.done)||x.stage==='closing'&&(!P.last(x)||!h.done))return false;
    if(x.stage==='opening'&&(h.done||x.slot))return false;
    const visit=P.today(x).list[x.slot];
    if(visit[0]!==h.guest||h.order.flavors.some(k=>k>=P.limit(x)))return false;
    if(P.today(x).list.slice(x.slot+1).some(r=>/collect/i.test(r[1]))&&!h.pending&&!(h.order.kind==='pickup'&&!h.done))return false;
    return true
  }catch{return false}
}
if(typeof module!=='undefined'&&module.exports)module.exports=validSave;
