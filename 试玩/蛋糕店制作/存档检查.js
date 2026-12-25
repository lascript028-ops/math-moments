'use strict';
// 只读检查，既不执行导入内容，也不把文件里的文字拼成页面。
function validSave(s,B,P){
  const int=(n,min=0,max=100000000)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  const list=(a,n,f)=>Array.isArray(a)&&a.length<=n&&a.every(f);
  const counts=(a,n)=>list(a,n,x=>int(x,0,10))&&a.length===n;
  const text=t=>typeof t==='string'&&t.length<=80&&!/[<>\x00-\x1f]/.test(t);
  const guest=i=>int(i,0,6);
  const mode=m=>m==='shop'||m==='mix'||B.kinds.includes(m);
  const kind=k=>k==='collect'||B.kinds.includes(k);
  function recipe(q){
    if(!q||!kind(q.kind)||!list(q.flavors,3,v=>int(v,0,8))||!int(q.total,2,20))return false;
    const n=q.flavors.length;
    if(n<2||new Set(q.flavors).size!==n||!list(q.given,n,v=>v===null||int(v,1,10))||q.given.length!==n)return false;
    if(n===3&&!['missing','add'].includes(q.kind))return false;
    if(q.pay!==undefined&&(![10,20].includes(q.pay)||q.pay<=q.total))return false;
    if(['bill','subtotal','swap','swapAgain'].some(f=>q[f]!==undefined&&typeof q[f]!=='boolean'))return false;
    if(q.amend&&(!Array.isArray(q.amend)||q.amend.length!==2||!int(q.amend[0],0,1)||!int(q.amend[1],-5,5)||q.kind!=='add'))return false;
    if(q.stock&&!counts(q.stock,n))return false;
    const [a,b]=q.given;
    if(q.kind==='add')return q.given.every(Boolean)&&B.sum(q.given)===q.total;
    if(q.kind==='missing')return q.given.at(-1)===null&&q.given.slice(0,-1).every(Boolean)&&int(q.total-B.sum(q.given),1,10);
    if(q.kind==='compare')return !!a&&b===null&&int(q.delta,-9,9)&&!!q.delta&&int(a+q.delta,1,10)&&2*a+q.delta===q.total;
    if(a!==null||b!==null)return false;
    if(q.kind==='open')return q.total>=2;
    if(!q.stock)return false;
    if(q.kind==='change')return int(q.delta,-5,5)&&int(q.index,0,1)&&B.sum(q.stock)+q.delta===q.total&&int(q.stock[q.index]+q.delta,1,10);
    if(!int(q.take,1,10)||!int(q.total-q.take,1,10))return false;
    return B.sum(q.stock)+(q.kind==='collect'?q.take:0)===q.total
  }
  function desk(d){
    if(!d||!recipe(d.order)||!guest(d.guest)||!list(d.queue,7,guest)||!list(d.deck,8,x=>B.kinds.includes(x)))return false;
    const q=d.order,l=q.given.length;
    const state=t=>t&&counts(t.counts,l)&&typeof t.answer==='string'&&/^[0-9]{0,2}$/.test(t.answer)&&
      ['','+','-'].includes(t.sign)&&typeof t.choosing==='boolean'&&
      (!['pickup','collect'].includes(q.kind)||t.counts.every((v,i)=>v<=q.stock[i])&&B.sum(q.stock)-B.sum(t.counts)<=10);
    if(!state(d)||!list(d.historyStack,60,state)||typeof d.done!=='boolean'||!list(d.previous,10,ns=>counts(ns,2)&&ns.every(Boolean)&&B.sum(ns)===q.total))return false;
    if(d.pending&&(!guest(d.pending.guest)||!int(d.pending.wait,0,2)||!recipe(d.pending.ticket)||d.pending.ticket.kind!=='collect'))return false;
    if(d.tender!==null&&(!q.pay||d.done||!list(d.tender,16,i=>[1,2,5,10].includes(i))))return false;
    if(d.done||d.tender){
      const history=d.done&&q.kind==='open'?d.previous.slice(0,-1):d.previous;
      if(B.check(q,d.counts,d.answer,history,d.sign).error)return false
    }
    return true
  }
  try{
    if(!s||s.version!==1||!mode(s.mode)||!s.desks||!s.desks[s.mode]||!Object.entries(s.desks).every(([k,d])=>mode(k)&&desk(d)))return false;
    if(!list(s.slips,6,r=>guest(r.guest)&&[r.title,r.front,r.back,r.caption].every(text)))return false;
    const x=s.shop;
    if(!x||![x.seed,x.day,x.slot,x.visits,x.delivered,x.sales].every(v=>int(v))||!int(x.star,0,P.limit(x)-1))return false;
    if(!['opening','active','closing'].includes(x.stage)||x.slot>=P.today(x).list.length)return false;
    if(!list(x.log,6,r=>guest(r.guest)&&kind(r.kind)&&int(r.count,1,20)&&int(r.cash,0,20)))return false;
    if(!list(x.history,16,r=>int(r.day)&&int(r.star,0,8)&&int(r.count,1,120)&&int(r.cash,0,120)))return false;
    const h=s.desks.shop;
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
