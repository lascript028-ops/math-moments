'use strict';
// 每一行是一趟到店。客人和数学关系有固定的顺序，口味随店长的选择改变。
const ShopPlan=(()=>{
  const tasks=[
    {name:'小店开张',goal:'小兔和小熊要去野餐，帮它们装好点心。',note:'先装两盒，再试三盒。',gift:'预订本',scene:'野餐',list:[
      [0,'add',8,5],[1,'add',7,3,6]]},
    {name:'花园茶会',goal:'有客人只记得总数，帮她把蛋糕配齐。',note:'从总数里找少的一盒。',gift:'双拼礼盒',scene:'茶会',list:[
      [5,'missing',8,5],[6,'missing',6,9],[0,'swap',12]]},
    {name:'双拼礼盒',goal:'给两位好朋友分蛋糕，有人想多吃一点。',note:'先比多少，最后一单还要算总数。',gift:'改单夹',scene:'分享会',list:[
      [2,'compare',5,2],[3,'compare',6,-3],[4,'bill',6,3]]},
    {name:'生日派对',goal:'客人临时换了人数，记得只改那一盒。',note:'加几个，拿走几个，再核对新单。',gift:'留货篮',scene:'生日会',list:[
      [4,'change',6,5,0,3],[6,'change',8,7,1,-4],[1,'amend',7,6,0,-3]]},
    {name:'分两趟拿',goal:'给小鸭留好蛋糕。等它回来，别拿错啦！',note:'先算还剩几个，回来再合起来。',gift:'三味订单',scene:'池塘聚会',list:[
      [2,'pickup',7,6,8],[0,'missing',9,7],[2,'collect'],[5,'bill',6,-2]]},
    {name:'三味花篮',goal:'三种口味拼成一篮，最后一盒请你算。',note:'把知道的两盒凑起来，再想还差几个。',gift:'零钱盘',scene:'春游',list:[
      [6,'missing',6,4,5],[3,'missing',8,5,4],[1,'amend',6,8,1,2],[0,'missing',7,6,6]]},
    {name:'今天我收银',goal:'每个蛋糕 1 元，交货时把零钱找给客人。',note:'先算该收多少，再用零钱拼出要找的钱。',gift:'庆典请柬',scene:'小集市',list:[
      [3,'payAdd',4,3],[2,'payAdd',8,5],[5,'payChange',9,7,0,-2],[4,'payBill',6,2]]},
    {name:'星光庆典',goal:'粥粥的庆典开场啦！留好订单，收对钱。',note:'留货、改订单、配三盒，最后收银。',gift:'金爪招牌',scene:'星光庆典',list:[
      [0,'pickup',9,7,9],[1,'payAmend',7,8,1,-3],[5,'payMissing',5,8,4],[6,'payBill',7,-2],[0,'payCollect']]}
  ];
  const special=['露营餐车','池塘晚会','树屋派对','花园市集'];
  function fresh(seed=Math.floor(Math.random()*100000)){
    return {day:0,slot:0,seed,star:0,stage:'opening',log:[],history:[],visits:0,delivered:0,sales:0}
  }
  // 庆典后，按市集轮换数学主题。每次保留一个完整的取货或改单双步骤。
  function market(s){
    const k=s.day-8,i=(s.seed+Math.floor(k/4))%4,guest=(n)=>(n+k)%7;
    const later=[
      [[0,'payBill',5+i,2],[3,'payAmend',7,6+i,0,-2],[4,'paySwap',13+i],[2,'payMissing',5,7,3+i]],
      [[2,'pickup',7+i,6,8],[0,'payMissing',6,4+i,5],[5,'payBill',6,-2],[2,'payCollect']],
      [[6,'paySwap',11+i],[3,'payChange',9,5,0,-3],[1,'payAmend',6,5+i,1,2],[5,'payMissing',8,5,4]],
      [[4,'pickup',9,6+i,9],[0,'payAmend',5,7+i,1,-3],[3,'payBill',7,-2],[4,'payCollect']]
    ];
    const n=k%4;
    const list=later[n].map(([g,...rest])=>[guest(g),...rest]);
    const plans=['算好双拼盒，配好三味篮。','有人会回来取货，第二趟一起付钱。','客人想换口味，还会临时改订单。','给客人留货，改好礼盒，再找零钱。'];
    return {name:special[n],scene:special[n],goal:plans[n],note:'四次接待，最后核对今天的收入。',gift:'市集印章',list}
  }
  const today=s=>tasks[s.day]||market(s);
  const limit=s=>Math.min(9,s.day+3);
  function choices(s){
    const next=Math.min(8,s.day+3);
    if(s.day<6)return [next,(s.day+1)%3];
    const a=(s.seed+s.day*2)%9;
    return [a,(a+4)%9]
  }
  function mission(s,reserved){
    const [guest,type,...numbers]=today(s).list[s.slot];
    const paid=type.startsWith('pay');
    const kind=paid?type[3].toLowerCase()+type.slice(4):type;
    const [a,b,c,d]=numbers;
    let q;
    if(kind==='collect'){
      if(!reserved||reserved.guest!==guest)throw Error('还没有留货');
      q={...reserved.ticket};
    }else{
      const base={given:[a,b],total:a+b};
      if(kind==='add')q={kind,given:numbers,total:numbers.reduce((x,y)=>x+y,0)};
      if(kind==='missing')q={kind,given:numbers.map((v,i)=>i===numbers.length-1?null:v),total:numbers.reduce((x,y)=>x+y,0)};
      if(kind==='swap')q={kind:'open',given:[null,null],total:a,swap:true};
      if(kind==='compare'||kind==='bill')q={kind:'compare',given:[a,null],delta:b,total:a*2+b,bill:kind==='bill'};
      if(kind==='change')q={kind,index:c,delta:d,stock:[a,b],given:[null,null],total:a+b+d};
      if(kind==='amend')q={kind:'add',...base,amend:[c,d]};
      if(kind==='pickup')q={kind,stock:[a,b],total:a+b,take:c,given:[null,null]};
      const cap=limit(s);
      // 第一天从草莓、蓝莓开始。第一单包含亲自选的招牌，以后轮流尝新。
      const start=s.slot===0?s.star:(s.seed+s.day+s.slot*2)%cap;
      const options=Array.from({length:cap},(_,i)=>(start+i)%cap);
      if(s.day>0&&s.day<=6&&s.slot===1&&start!==cap-1)options.splice(1,0,options.splice(options.indexOf(cap-1),1)[0]);
      q.flavors=options.slice(0,q.given.length)
    }
    if(paid)q.pay=q.total<10?10:20;
    return {guest,q}
  }
  function follow(q,ns){
    const flavors=q.flavors.slice(),pay=q.pay?{pay:q.pay}:{};
    if(q.amend){
      const [index,delta]=q.amend;
      const total=q.total+delta;
      return {kind:'change',given:[null,null],stock:ns.slice(),index,delta,flavors,total,...pay}
    }
    if(q.bill)return {kind:'add',given:ns.slice(),flavors,total:q.total,subtotal:true,...pay};
    if(q.swap)return {kind:'open',given:[null,null],flavors,total:q.total,swapAgain:true,...pay};
    return null
  }
  const last=s=>s.slot+1===today(s).list.length;
  function record(s,q,guest,ns){
    const amount=q.kind==='pickup'?q.take:q.kind==='collect'?q.total-q.take:q.total;
    const cash=q.pay?q.total:0;
    s.log.push({guest,kind:q.kind,count:amount,cash});
    s.delivered+=amount;
    s.visits++;
    s.sales+=cash
  }
  const totals=s=>s.log.reduce((acc,r)=>({count:acc.count+r.count,cash:acc.cash+r.cash}),{count:0,cash:0});
  function close(s){
    if(s.stage!=='active'||s.log.length!==today(s).list.length||!last(s))return false;
    s.history.push({day:s.day,star:s.star,...totals(s)});
    if(s.history.length>16)s.history.splice(8,1);
    s.stage='closing';return true
  }
  function next(s,star){
    if(s.stage!=='closing'||!choices(s).includes(star))return false;
    s.slot=0;s.day++;s.star=star;s.log=[];s.stage='opening';return true
  }
  return {tasks,today,fresh,mission,limit,choices,follow,last,record,totals,close,next}
})();
if(typeof module!=='undefined' && module.exports)module.exports=ShopPlan;
