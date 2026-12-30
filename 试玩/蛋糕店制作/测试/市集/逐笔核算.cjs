'use strict';
// 期望表来自设计 23 的主线、四轮首玩和换题示例，独立于实际入账函数。
const assert=require('node:assert/strict');
const Fair=global.Fair=require('../../市集计划.js');
const Plan=global.ShopPlan=require('../../开店计划.js');
const B=require('../../订单规则.js');
const story=[
  [[[13],0,[],""],[[16],0,[],""]],
  [[[14],0,[],""],[[15],0,[],""],[[13],0,[],""]],
  [[[12],0,[],""],[[9],0,[],""],[[15],0,[],""]],
  [[[17],0,[],""],[[12],0,[],""],[[10],0,[],""]],
  [[[8],0,[],""],[[16],0,[],""],[[7],0,[],""],[[12],0,[],""]],
  [[[16],0,[],""],[[17],0,[],""],[[16],0,[],""],[[19],0,[],""]],
  [[[8],8,["10"],"找"],[[15],15,["10＋5"],"正"],[[12],12,["20"],"找"],[[14],14,["10＋5"],"找"]],
  [[[9],0,[],""],[[12],12,["10＋2"],"正"],[[17],17,["20"],"找"],[[13],13,["10＋5"],"找"],[[7],16,["10＋5"],"补"]]
];
const stations=[
  [[[17],17,["夹17"],"正"],[[13],13,["10＋5"],"找"],[[27],27,["夹27"],"正"],[[24],24,["20＋2"],"补"]],
  [[[7],0,[],""],[[10],10,["10"],"正"],[[10],10,["5＋2＋2"],"补"],[[9],16,["20"],"找"]],
  [[[14],14,["夹14"],"正"],[[13],13,["10＋5"],"找"],[[14],14,["夹14"],"正"],[[6],8,["10"],"找"]],
  [[[6],0,[],""],[[13],13,["10","5＋1"],"找正"],[[12],12,["10＋2"],"正"],[[9],15,["10＋2＋2"],"补"]],
  [[[44],44,["夹44"],"正"],[[26],26,["20＋5＋2"],"找"],[[27],27,["夹27"],"正"],[[37],37,["20＋10＋5"],"补"]],
  [[[12],0,[],""],[[18],18,["20"],"找"],[[35],35,["20＋10＋5"],"正"],[[26],38,["20＋10＋5"],"补"]],
  [[[27],27,["夹27"],"正"],[[28],28,["夹28"],"正"],[[26],26,["20＋10"],"找"],[[34],34,["20＋10"],"补"]],
  [[[12],0,[],""],[[23],23,["夹23"],"正"],[[10],12,["10＋2"],"正"],[[23],35,["20＋20"],"找"]],
  [[[33],33,["夹33"],"正"],[[20],20,["20＋5"],"找"],[[25],25,["20"],"补"],[[33],33,["夹33"],"正"]],
  [[[7],0,[],""],[[12],12,["10＋2"],"正"],[[11],13,["10＋5"],"找"],[[25],32,["20＋10"],"补"]],
  [[[32],32,["20＋10＋5"],"找"],[[30],30,["20＋10"],"正"],[[22],22,["20"],"补"],[[42],42,["夹42"],"正"]],
  [[[18],0,[],""],[[13],13,["20"],"找"],[[33],33,["50"],"找"],[[15],33,["夹33"],"正"]],
  [[[73],73,["夹73"],"正"],[[34],34,["20＋10＋5"],"找"],[[30],30,["20","10＋5"],"找正"],[[73],73,["夹73"],"正"]],
  [[[28],0,[],""],[[50],50,["20＋20＋5"],"补"],[[27],27,["20＋10"],"找"],[[34],62,["夹62"],"正"]],
  [[[46],46,["夹46"],"正"],[[36],36,["20＋20"],"找"],[[52],52,["夹52"],"正"],[[100],100,["50＋50"],"正"]],
  [[[18],0,[],""],[[36],36,["50"],"找"],[[34,32],36,["夹36"],"正"],[[44],62,["夹62"],"正"]]
];
const next=[[3,16,16],[2,13,13],[2,14,14],[3,13,13],[3,29,29],[2,16,16],[3,28,28],[2,13,13],[2,27,27],[2,17,17],[2,35,35],[3,26,26],[4,55,55],[3,57,57],[3,52,52],[2,17,17]];
const sign=p=>Fair.sum(p.bills)>p.due?'找':Fair.sum(p.bills)<p.due?'补':'正';
for(let day=0;day<8;day++){
  const s={...Plan.fresh(2026),day};
  let pending;
  for(let slot=0;slot<story[day].length;slot++){
    s.slot=slot;
    const [counts,money,bills,kind]=story[day][slot],{q,guest}=Plan.mission(s,pending);
    if(q.kind==='pickup'){
      const kept=[q.stock[0]-Math.min(q.stock[0],q.take),q.stock[1]-Math.max(0,q.take-q.stock[0])];
      pending={ticket:B.reserve(q,kept,'heart'),guest}
    }
    const qty=q.total+(q.amend?.[1]||0);
    const count=q.kind==='pickup'?q.take:q.kind==='collect'?q.total-q.take:qty;
    assert.deepEqual([count,q.pay?qty:0],[counts[0],money]);
    if(q.pay){
      const coins=Plan.storyMoney(s,qty);
      assert.deepEqual([coins.join('＋'),sign({bills:coins,due:qty})],[bills[0],kind])
    }
  }
}
for(let at=0;at<16;at++){
  const standard=Fair.goods(at);
  assert.equal(standard.length,4);
  for(let i=0;i<4;i++){
    const t=standard[i],[counts,cash,bills,types]=stations[at][i];
    for(let pick=0;pick<counts.length;pick++){
      const q=Fair.selectGift(t,pick);
      const actual=[q.out,q.cost,q.pay.map((p,i)=>bills[i]?.startsWith('夹')&&p.auto?'夹'+Fair.sum(p.bills):p.bills.join('＋')),q.pay.map(sign).join('')];
      assert.deepEqual(actual,[counts[pick],cash,bills,types],'市集第 '+(at+1)+' 站第 '+(i+1)+' 笔')
    }
    if(at>=12&&t.k!=='ready'&&t.k!=='pickup')assert(t.pay.every(p=>p.auto));
  }
  const order=Fair.goods(at,1).find(t=>t.k==='chain');
  assert.deepEqual([Fair.goods(at,1).findIndex(t=>t.k==='chain')+1,order.out,order.cost],next[at]);
  for(let run=1;run<=12;run++){
    const goods=Fair.goods(at,run);
    assert.equal(goods.filter(t=>t.k==='chain').length,1);
    const rows=goods.flatMap(t=>t.pay),styles=rows.map(sign).join('');
    assert(styles.includes('正')&&styles.includes('找')&&!/(.)\1\1/.test(styles),[at,run,styles].join('/'));
    assert(rows.filter(p=>p.bills.join()==='20').length<=1);
    for(let t of goods){
      t=Fair.selectGift(t,run%2);
      assert(t.out>=1&&t.out<=[30,50,50,100][at>>2]);
      assert.equal(Fair.sum(t.pay.map(p=>p.due)),t.cost);
      if(t.k==='chain'){
        assert(t.pay.every(p=>p.auto&&sign(p)==='正'));
        assert(t.mid>=0&&t.mid<=[30,50,50,100][at>>2]);
        assert(t.n>=0&&t.n<=[30,50,50,100][at>>2])
      }
      for(const p of t.pay)if(p.need)assert(Fair.sum(p.bills)-p.due>=p.need)
    }
    if(goods[0].k==='pickup'){
      assert.equal(goods[0].g,goods[3].g);
      assert.equal(goods[0].out+goods[3].out,goods[3].cost)
    }
  }
}
console.log('主线 28 趟、市集 64 趟、两种礼盒、16 笔重玩示例与设计 23 对齐。另查 192 场重玩的计算范围、分票和取货守恒。')
