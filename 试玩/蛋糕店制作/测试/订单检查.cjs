'use strict';
const assert=require('node:assert/strict');
const B=require('../订单规则.js');
const nums=Array.from({length:10},(_,i)=>i+1);
const solvable=(q,ns,n='',used=[])=>!B.check(q,ns,String(n),used).error;
let cases=0;
for(const a of nums)for(const b of nums)for(const c of [0,...nums]){
  const given=c?[a,b,c]:[a,b],total=a+b+c;
  if(total>20)continue;
  const q={kind:'add',given,total};
  assert(solvable(q,given,total));
  assert(!solvable(q,given,String(total+1)));
  assert(!solvable(q,given,''));
  assert(!solvable(q,[a-1,b+1,...given.slice(2)],total));
  if(a+b>10 && a<10 && b<10 && c===0){
    const q2={kind:'missing',given:[a,null],total};
    for(let n=0;n<=10;n++)for(let z=0;z<=10;z++){
      assert.equal(solvable(q2,[a,n],z),n===b&&z===b);
      assert(!solvable(q2,[a-1,n],z))
    }
  }
  cases++
}
assert.equal(cases,880);
for(let total=9;total<=16;total++){
  const q={kind:'open',given:[null,null],total};
  const valid=[];
  for(let a=0;a<=11;a++)for(let b=0;b<=11;b++){
    const ok=a>0&&b>0&&a<=10&&b<=10&&a+b===total;
    assert.equal(solvable(q,[a,b],'',valid),ok);
    if(ok){
      valid.push([a,b]);
      assert(!solvable(q,[a,b],'',valid));
    }
  }
  assert.deepEqual(B.choices(q),valid)
}
let seed=401;
function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
for(const kind of B.kinds){
  const seen=new Set();
  for(let j=0;j<12000;j++){
    const q=B.make(kind,rng);
    assert(q.total<=20&&q.total>0);
    assert.equal(q.given.length,q.flavors.length);
    assert.equal(new Set(q.flavors).size,q.flavors.length);
    assert(q.flavors.every(i=>i>=0&&i<9));
    q.flavors.forEach(i=>seen.add(i));
    if(kind==='add')assert(solvable(q,q.given,q.total));
    if(kind==='missing'){
      const x=q.total-B.sum(q.given);
      assert(x>0&&x<=10&&q.total>10);
      assert(solvable(q,[...q.given.slice(0,-1),x],x))
    }
    if(kind==='change'){
      const ns=q.stock.slice();
      ns[q.index]+=q.delta;
      assert(ns.every(x=>x>0&&x<=10)&&B.sum(ns)===q.total);
      assert(solvable(q,ns,q.total));
      assert(!solvable(q,q.stock,q.total));
      assert(!solvable(q,ns,q.total-1));
      const wrong=q.stock.slice();
      wrong[1-q.index]+=q.delta;
      assert(!solvable(q,wrong,q.total));
    }
    if(kind==='compare'){
      const n=q.given[0],d=Math.abs(q.delta);
      assert(n-d>0&&n+d<=10&&d>0);
      assert.equal(q.total,n+n+q.delta)
    }
    if(kind==='pickup'){
      assert.equal(q.total,B.sum(q.stock));
      assert(q.total>10&&q.take<10&&q.total-q.take<10);
      assert(q.stock.every(x=>x>=3&&x<=10))
    }
    if(kind==='open')assert(B.choices(q).length>1)
  }
  assert.equal(seen.size,9);
  console.log('已验证',kind,'12000 次生成')
}
console.log('通过 880 组普通订单、补数双重检查、搭配穷举')
let pickWays=0,comparisonCases=0;
for(let total=11;total<=18;total++){
  for(const take of nums){
    if(take>9||total-take>9)continue;
    for(const a of nums){
      const b=total-a;
      if(b<1||b>10)continue;
      const q={kind:'pickup',stock:[a,b],given:[null,null],take,total};
      for(let x=0;x<=10;x++)for(let y=0;y<=10;y++){
        const valid=x<=a&&y<=b&&x+y===total-take;
        assert.equal(solvable(q,[x,y],total-take),valid);
        assert(!solvable(q,[x,y],total-take+1));
        if(valid){
          pickWays++;
          const left=[x,y];
          const remaining=B.reserve({...q,flavors:[0,1]},left);
          left[0]++;
          assert.deepEqual(remaining.stock,[x,y]);
          assert(solvable(remaining,[0,0],total));
          assert(!solvable(remaining,[0,0],total-take));
          assert(!solvable(remaining,[x,y],total));
          assert.equal(B.result(remaining),remaining.total);
          assert.deepEqual(B.expression(remaining),[q.take,'+',x+y]);
        }
      }
    }
  }
}
for(const a of nums)for(const b of nums){
  if(a===b)continue;
  const q={kind:'compare',given:[a,null],delta:b-a,total:a+b};
  for(const sign of ['+','-',''])for(let x=0;x<=10;x++){
    const ok=sign===(b>a?'+':'-')&&x===b;
    assert.equal(!B.check(q,[a,x],String(b),[],sign).error,ok);
    assert.equal(!B.check(q,[a,b],String(x),[],sign).error,ok);
    assert(B.check(q,[a-1,b],String(b),[],sign).error);
    comparisonCases++;
  }
}
console.log('通过',pickWays,'种取货分法，',comparisonCases,'组比较校验');

function verify(line){
  const [lhs,rhs]=line.split(' ＝ '),tokens=lhs.split(' ');
  let value=Number(tokens[0]);
  for(let j=1;j<tokens.length;j+=2){
    assert(['＋','−'].includes(tokens[j]));
    value+=(tokens[j]==='＋'?1:-1)*Number(tokens[j+1]);
    assert(value>=0&&value<=20)
  }
  assert.equal(value,Number(rhs),line)
}
function receipt(q,ns,answer,sign){
  const result=B.check(q,ns,String(answer),[],sign);
  assert(!result.error);
  verify(result.line);
  if(result.label.includes('＝'))verify(result.label);
  if(q.kind!=='pickup')verify(B.related(q,ns).line)
}
for(const a of nums)for(const b of nums)for(const c of [0,...nums]){
  const given=c?[a,b,c]:[a,b],total=a+b+c;
  if(total<=20)receipt({kind:'add',given,total},given,total)
}
for(let j=0;j<1000;j++){
  const deck=B.round(rng);
  assert(B.kinds.every(k=>deck.includes(k))&&deck.length===7);
  for(const kind of B.kinds){
    const q=B.make(kind,rng),[a]=q.given;
    if(kind==='add')receipt(q,q.given,q.total);
    if(kind==='missing'){const x=q.total-B.sum(q.given);receipt(q,[...q.given.slice(0,-1),x],x)}
    if(kind==='open')B.choices(q).forEach(ns=>receipt(q,ns,''));
    if(kind==='change'){
      const ns=q.stock.slice();ns[q.index]+=q.delta;receipt(q,ns,q.total)
    }
    if(kind==='compare')receipt(q,[a,a+q.delta],a+q.delta,q.delta>0?'+':'-');
    if(kind==='pickup'){
      const fromFirst=Math.min(q.stock[0],q.take);
      const remaining=[q.stock[0]-fromFirst,q.stock[1]-(q.take-fromFirst)];
      receipt(q,remaining,q.total-q.take);
      receipt(B.reserve(q,remaining),[0,0],q.total)
    }
  }
}
console.log('通过 1000 轮混合订单生成和小票算式校验')
