'use strict';
const assert=require('node:assert/strict'),B=require('../订单规则.js'),P=require('../开店计划.js');
const calc=([a,op,b])=>op==='+'?a+b:a-b;
let routes=0,groups=0;
function verify(q,ways){
  const menu=B.paths(q);
  assert.equal(menu.length,ways);
  for(const r of menu){
    assert.equal(calc(r.first),r.value);
    const answer=B.resolveStep(r,r.value);
    assert.equal(calc(answer),B.result(q));
    assert([r.value,calc(answer)].every(n=>n>=0&&n<=20));
    assert(!r.first.includes(null)&&!answer.includes(null));
    routes++
  }
}
for(let a=1;a<=10;a++)for(let b=1;b<=10;b++){
  for(let c=1;c<=10&&a+b+c<=20;c++){
    verify({kind:'add',given:[a,b,c],total:a+b+c},3);
    const q={kind:'missing',given:[a,b,null],total:a+b+c};
    verify(q,3);assert.deepEqual(B.paths(q)[2].first,[a,'+',b])
  }
  for(const index of [0,1])for(let d=-5;d<=5;d++){
    const n=[a,b][index]+d;
    if(!d||n<1||n>10)continue;
    const q={kind:'change',given:[null,null],total:a+b+d,stock:[a,b],index,delta:d};
    verify(q,2);assert.equal(B.paths(q)[1].value,n)
  }
}
console.log('穷举连加、连减和指定口味改单，共',routes,'条分步路径');
let kept=0,single=0;
const start=routes;
for(let a=1;a<=10;a++)for(let b=1;b<=10;b++){
  const total=a+b;
  for(let take=Math.max(1,total-10);take<=10&&take<total;take++){
    const q={kind:'pickup',given:[null,null],stock:[a,b],flavors:[2,3],total,take,tagged:true};
    for(let i=Math.max(0,take-b);i<=Math.min(take,a);i++){
      const left=[a-i,b-take+i],f=B.reserve(q,left,'fish');
      assert.deepEqual(f.stock,left);assert.equal(f.tag,'fish');
      assert.deepEqual(B.expression(B.reserve(q,left)),[take,'+',total-take]);
      if(left.every(Boolean)){
        verify(f,3);
        assert.deepEqual(B.paths(f).find(r=>r.id==='12').first,[left[0],'+',left[1]])
      }else{
        verify(f,0);assert.deepEqual(B.expression(f),[take,'+',total-take]);single++
      }
      kept++
    }
  }
}
console.log('两趟取货穷举',kept,'种留法，单口味',single,'种，两盒合计等分步路径',routes-start,'条');
const sets=P.tasks.map(()=>new Set());
for(let seed=0;seed<180;seed++){
  const s=P.fresh(seed);
  for(let day=0;day<8;day++){
    let old;
    for(let round=0;round<9;round++){
      const current={...s,day,round};
      const plan=P.today(current);
      assert.deepEqual(plan,P.today(JSON.parse(JSON.stringify(current))));
      const numbers=plan.list.map(row=>row.slice(2).join(','));
      if(old)numbers.forEach((v,i)=>{if(v)assert.notEqual(v,old[i],JSON.stringify(current))});
      old=numbers;
      const guests=new Set();
      let pending=null;
      for(let i=0;i<plan.list.length;i++){
        const {q,guest}=P.mission({...current,slot:i},pending);
        if(i===0)assert.equal(q.flavors[0],current.star);
        if(i===1&&day>0&&day<=6)assert(q.flavors.includes(P.limit(current)-1));
        if(q.kind==='collect'){
          assert.equal(pending.guest,guest);assert.deepEqual(pending.ticket.stock,q.stock);pending=null
        }else{
          assert(!guests.has(guest));guests.add(guest);
          if(q.kind==='pickup'){
            assert(q.total-q.take>0&&q.total-q.take<=10);
            const t=Math.min(q.take,q.stock[1]);
            pending={guest,ticket:B.reserve(q,[q.stock[0]-(q.take-t),q.stock[1]-t])}
          }
        }
        if(q.kind==='compare')assert(q.given[0]-q.delta>=1&&q.given[0]-q.delta<=10);
        if(q.kind==='change'||q.amend){
          const f=q.amend?P.follow(q,q.given):q;
          assert(B.targets(f).every(n=>n>0&&n<=10));
          assert(f.total<=20&&(!f.pay||f.total<f.pay))
        }
        if(q.kind==='missing')assert(B.result(q)>0&&B.result(q)<=10);
        if(q.pay)assert(q.total<q.pay&&q.pay-q.total<=10);
        if(day===0&&i===1){
          const routes=B.paths(q).filter(r=>r.value===10);
          assert.deepEqual(routes.map(r=>r.id),[['01'],['02'],['12']][round%3])
        }
        if(q.fillBox)assert.deepEqual(B.start(q),[q.given[0],0]);
        if(q.kind==='compare'&&(day===4||day===6))assert(q.inverse)
      }
      assert(!pending);
      sets[day].add(numbers.join('|'));groups++
    }
  }
}
sets.forEach((s,i)=>assert(s.size>10,'第 '+(i+1)+' 天变化有限'));
console.log('换题、恢复稳定性、招牌、上架、顾客及留货通过，共',groups,'组营业日');
const classic=P.fresh(23);delete classic.edition;
assert.deepEqual(P.today(classic).list[0],[0,'add',8,5]);
for(let i=0;i<8;i++)assert.deepEqual(P.today({...classic,day:i}).list,P.tasks[i].list);
// 穷举出场的全部总数、口味顺序、首次搭配，以及两盒各自能点到的每一个数。
let attempts=0,rounds=0;
const seen=new Set();
for(let total=11;total<=16;total++)for(let a=0;a<9;a++)for(let b=0;b<9;b++)for(const paid of [false,true]){
  if(a===b)continue;
  const q={kind:'open',total,given:[null,null],flavors:[a,b],swap:true,...(paid?{pay:20}:{})};
  for(const before of B.choices(q)){
    const request=P.follow(q,before),i=request.more,d=request.moreBy;
    assert([0,1].includes(i)&&[2,3].includes(d));
    const want=before.slice();want[i]+=d;want[1-i]-=d;
    assert.deepEqual(request,P.follow(q,before));
    assert.deepEqual(request.flavors,q.flavors);assert.equal(request.pay,q.pay);
    assert.equal(B.sum(want),total);assert(want.every(n=>n>=1&&n<=10));
    assert.notEqual(want[i],before[1-i]);
    assert(!B.check(request,want,'',[before]).error);
    assert.equal(B.check(request,before,'',[before]).error,'again');
    const classic={...request};delete classic.moreBy;
    for(const ns of B.choices(q)){
      const reason=B.check(request,ns,'',[before]).error;
      assert.equal(reason,ns[i]===want[i]?undefined:ns[i]===before[i]?'again':ns[i]<before[i]?'prefer':'amount');
      assert.equal(!B.check(classic,ns,'',[before]).error,ns[i]>before[i]);
      attempts++
    }
    for(const k of [0,1])for(let n=0;n<=11;n++){
      const ns=B.portion(total,k,n);
      if(n>10||n<1||total-n>10||total-n<1)assert.equal(ns,null);
      else{
        assert.equal(ns[k],n);assert.equal(B.sum(ns),total);
        assert.equal(!B.check(request,ns,'',[before]).error,n===want[k])
      }
    }
    rounds++;seen.add(i+'+'+d)
  }
}
assert.equal(seen.size,4);
console.log('等量换口味、排除两数对调、两盒任选、旧进度接续通过，共',rounds,'种首配，',attempts,'种搭配对照');
