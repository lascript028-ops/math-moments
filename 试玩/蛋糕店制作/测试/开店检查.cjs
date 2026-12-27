'use strict';
const assert=require('node:assert/strict');
const B=require('../订单规则.js'),P=require('../开店计划.js');
const solver=(q,old=[])=>{
  let ns,answer,sign='';
  switch(q.kind){
    case 'add':ns=q.given.slice();answer=q.total;break;
    case 'open':
      ns=B.choices(q).find(v=>!B.check(q,v,'',old).error);answer='';break;
    case 'compare':
      ns=[q.given[0],q.given[0]+q.delta];answer=ns[1];sign=q.delta>0?'+':'-';
      assert(q.given[0]-q.delta>=1&&q.given[0]-q.delta<=10);break;
    case 'missing':answer=q.total-B.sum(q.given);ns=q.given.map(v=>v??answer);break;
    case 'pickup':{
      const first=Math.min(q.stock[0],q.take);
      ns=[q.stock[0]-first,q.stock[1]-q.take+first];answer=q.total-q.take;break
    }
    case 'collect':ns=[0,0];answer=q.total;break;
    case 'change':ns=q.stock.slice();ns[q.index]+=q.delta;answer=q.total;break;
    default:assert.fail('未知题型')
  }
  const result=B.check(q,ns,String(answer),old,sign);
  assert(!result.error,JSON.stringify({q,ns,answer,old,result}));
  if(q.kind!=='open')assert(B.check(q,ns,'99',old,sign).error);
  if(q.kind==='missing'){
    const wrong=ns.slice();wrong[wrong.length-1]--;
    assert.equal(B.check(q,wrong,String(answer)).error,'match')
  }
  return ns
};
const tally={},orders=new Set();
let visits=0;
for(let seed=0;seed<128;seed++){
  const s=P.fresh(seed);
  let expectedCount=0,expectedCash=0;
  for(let day=0;day<32;day++){
    const plan=P.today(s);let pending=null;
    assert.equal(s.stage,'opening');s.stage='active';
    assert.equal(s.day,day);
    assert(!P.close(s));
    for(let i=0;i<plan.list.length;i++){
      s.slot=i;
      let {guest,q}=P.mission(s,pending);
      assert.equal(guest,plan.list[i][0]);
      if(i===0)assert.equal(q.flavors[0],s.star);
      if(day===0&&i===0)assert(q.total>=11&&q.total<=15);
      if(q.kind==='collect'){
        assert.equal(pending.guest,guest);
        assert.deepEqual(q.stock,pending.ticket.stock);
        assert.deepEqual(q.flavors,pending.ticket.flavors);pending=null
      }else if(pending)assert.notEqual(guest,pending.guest);
      let ns=solver(q);
      const follow=P.follow(q,ns);
      if(follow){
        assert.deepEqual(follow.flavors,q.flavors);
        if(q.amend)assert.deepEqual(follow.stock,ns);
        if(q.bill)assert.deepEqual(follow.given,ns);
        if(q.swap)assert.equal(B.check(follow,ns,'',[ns]).error,'again');
        q=follow;ns=solver(q,q.swapAgain?[ns]:[])
      }
      assert(q.total>0&&q.total<=20);
      assert.equal(new Set(q.flavors).size,q.flavors.length);
      assert(q.flavors.every(k=>k>=0&&k<P.limit(s)));
      if(q.kind==='pickup')pending={guest,ticket:B.reserve(q,ns)};
      if(q.pay){
        assert([10,20].includes(q.pay));assert(q.pay>q.total);
        assert(q.pay-q.total<=16)
      }
      if(s.day>=6&&q.kind!=='pickup')assert(q.pay);
      expectedCount+=q.kind==='pickup'?q.take:q.kind==='collect'?B.sum(q.stock):B.sum(ns);
      expectedCash+=q.pay?q.total:0;
      P.record(s,q,guest,ns);
      if(!P.last(s))assert(!P.close(s));
      visits++;tally[q.kind]=(tally[q.kind]||0)+1;
      orders.add(plan.list[i][1])
    }
    assert(!pending);
    if(day>=6)assert.equal(P.totals(s).count,P.totals(s).cash);
    assert(P.close(s));assert(!P.close(s));
    if(day===7)assert.deepEqual([s.visits,s.delivered,s.sales],[28,expectedCount,expectedCash]);
    const choices=P.choices(s);
    assert.equal(new Set(choices).size,2);assert(!P.next(s,100));
    const star=choices[(seed>>(day%7))&1];
    assert(P.next(s,star));assert(!P.next(s,star));assert(s.history.length<=16)
  }
}
console.log('通过 128 组经营选择，每组 32 天，共',visits,'次接待、',orders.size,'种任务组合。包含完整留货、找零和防重复收店。');
