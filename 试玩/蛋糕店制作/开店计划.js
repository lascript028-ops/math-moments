'use strict';
// 每一行是一趟到店。保留原题供旧进度接续，新营业日按题型换题。
const ShopPlan=(()=>{
  const tasks=[
    {name:'小店开张',goal:'小兔和小熊要去野餐，帮它们装好点心。',note:'你来接单，粥粥帮你装蛋糕。',gift:'预订本',scene:'野餐',list:[
      [0,'add',8,5],[1,'add',7,3,6]]},
    {name:'花园茶会',goal:'有客人只记得总数，帮她把蛋糕配齐。',note:'有一盒已经装好，另一盒还差几个？',gift:'双拼礼盒',scene:'茶会',list:[
      [5,'missing',8,5],[6,'missing',6,9],[0,'swap',12]]},
    {name:'双拼礼盒',goal:'给两位好朋友分蛋糕，有人想多吃一点。',note:'谁要得多？谁要得少？',gift:'改单夹',scene:'分享会',list:[
      [2,'compare',5,2],[3,'compare',6,-3],[4,'bill',6,3]]},
    {name:'生日派对',goal:'客人临时换了人数，记得只改那一盒。',note:'先改那一盒，再算两盒一共几个。',gift:'留货篮',scene:'生日会',list:[
      [4,'change',6,5,0,3],[6,'change',8,7,1,-4],[1,'amend',7,6,0,-3]]},
    {name:'分两趟拿',goal:'给小鸭留好蛋糕。等它回来，别拿错啦！',note:'今天怎么分，等它回来就怎么拿。',gift:'三味订单',scene:'池塘聚会',list:[
      [2,'pickup',7,6,8],[0,'missing',9,7],[2,'collect'],[5,'bill',6,-2]]},
    {name:'三味花篮',goal:'三种口味拼成一篮，最后一盒请你算。',note:'可以一个个减，也可以先把两盒加起来。',gift:'零钱盘',scene:'春游',list:[
      [6,'missing',6,4,5],[3,'missing',8,5,4],[1,'amend',6,8,1,2],[0,'missing',7,6,6]]},
    {name:'今天我收银',goal:'每个蛋糕 1 元，交货时把零钱找给客人。',note:'粥粥来装盒，你来找零钱。',gift:'庆典请柬',scene:'小集市',list:[
      [3,'payAdd',4,3],[2,'payAdd',8,5],[5,'payChange',9,7,0,-2],[4,'payBill',6,2]]},
    {name:'星光庆典',goal:'粥粥的庆典开场啦！留好订单，收对钱。',note:'留货、改订单、配三盒，最后收银。',gift:'金爪招牌',scene:'星光庆典',list:[
      [0,'pickup',9,7,9],[1,'payAmend',7,8,1,-3],[5,'payMissing',5,8,4],[6,'payBill',7,-2],[0,'payCollect']]}
  ];
  // 新店的首轮和设计稿逐笔对应。从日历再来，数字沿用原来的换题机制。
  const story=[
    [[0,'add',8,5],[1,'add',7,3,6]],
    [[5,'missing',6,8],[6,'missing',6,9],[0,'swap',13]],
    [[7,'compare',5,2],[2,'compare',6,-3],[5,'bill',6,3]],
    [[4,'change',5,8,0,4],[6,'change',9,8,0,-5],[1,'amend',7,6,0,-3]],
    [[2,'pickup',9,6,8],[0,'missing',9,7],[2,'collect'],[5,'bill',5,2]],
    [[6,'missing',6,4,6],[3,'missing',8,5,4],[1,'amend',6,8,1,2],[0,'missing',7,6,6]],
    [[3,'payAdd',3,5],[8,'payAdd',6,9],[5,'payChange',8,6,0,-2],[4,'payBill',6,2]],
    [[0,'pickup',9,7,9],[1,'payAmend',7,8,1,-3],[6,'payMissing',5,8,4],[7,'payBill',7,-1],[0,'payCollect']]
  ];
  const special=['露营餐车','池塘晚会','树屋派对','花园市集'];
  function fresh(seed=Math.floor(Math.random()*100000)){
    return {day:0,slot:0,seed,edition:3,star:0,stage:'opening',log:[],history:[],visits:0,delivered:0,sales:0}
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
  // 题型和故事顺序固定。候选按本关难度分组，只有满足所有约束的订单才能入选。
  const pools={};
  function add(key,...ns){(pools[key]??=[]).push(ns)}
  for(let a=2;a<=9;a++)for(let b=2;b<=9;b++){
    const n=a+b;
    if(a>=7&&b>=3&&b<=6&&n>=11&&n<=15)add('welcome',a,b);
    if(a<=6&&b<=5&&n>=6&&n<=9)add('small',a,b);
    if(a>=5&&b>=4&&n>=11&&n<=16)add('cross',a,b);
    if(a>=6&&b>=3&&n>=11&&n<=16)add('gap',a,b);
    for(let c=3;c<=8;c++){
      if(a>=6&&a<=8&&n===10&&c<=7&&a!==c&&b!==c)add('three',a,b,c);
      if(a>=4&&b>=3&&n===10&&a!==b)add('ten',a,b,c);
      if(a>=5&&b>=4&&n>=11&&n+c<=19&&a!==b)add('basket',a,b,c);
      if(a>=5&&b>=4&&n>=12&&n<=17&&c>=6&&n-c>=4&&n-c<=9)add('store',a,b,c)
    }
    if(a<5||b<4||n<11)continue;
    for(const i of [0,1])for(const delta of [-4,-3,-2,2,3]){
      const next=[a,b][i]+delta;
      if(next<2||next>10||n+delta<10||n+delta>19)continue;
      add(delta>0?'more':'less',a,b,i,delta)
    }
  }
  for(let a=4;a<=8;a++)for(let b=1;b<=3;b++){
    if(a+b>10||a-b<1)continue;
    add('longer',a,b);add('shorter',a,-b);
    if(2*a+b>=11&&2*a+b<=18)add('billPlus',a,b);
    if(2*a-b>=10)add('billMinus',a,-b)
  }
  for(let n=11;n<=16;n++)add('match',n);
  function poolFor(type,ns,slot){
    if(type==='add')return ns.length===3?'three':'welcome';
    if(type==='payAdd')return slot?'cross':'small';
    if(type==='compare')return ns[1]>0?'longer':'shorter';
    if(type==='bill'||type==='payBill')return ns[1]>0?'billPlus':'billMinus';
    if(type==='missing'||type==='payMissing')return ns.length===2?'gap':slot===0?'ten':'basket';
    if(type==='pickup')return 'store';
    if(type==='swap'||type==='paySwap')return 'match';
    if(type==='collect'||type==='payCollect')return null;
    if(['change','payChange','amend','payAmend'].includes(type))return ns[3]>0?'more':'less';
    throw Error('未知订单类型 '+type)
  }
  // 相同的店、营业日、重玩次数总能重建同一张单。刷新、打开日历都不抽新题。
  function pick(s,k,size){
    const position=(s.seed+3571*(s.day+1)+113*k)%100003;
    const mixed=(position*position+position*(1709+13*k)+k*101)%100003;
    // 跨着取题，避免相邻两轮只是把同一盒多放一个。步长与候选数互质，走遍之后才循环。
    let step=Math.max(1,Math.floor(size*.61));
    function gcd(a,b){while(b)[a,b]=[b,a%b];return a}
    while(gcd(size,step)>1)step--;
    return (mixed+(s.round||0)*step)%size
  }
  function vary(s,day){
    const guests=s.edition===3?Array.from({length:12},(_,i)=>i):[0,1,2,3,4,5,6];
    // 野餐的两位客人和回来取货的客人要与当天故事相符。
    const fixed=s.day===0?[0,1]:s.day===4?[2]:s.day===7?[0]:[];
    const choices=guests.filter(n=>!fixed.includes(n));
    const rotation=pick(s,31,choices.length);
    choices.forEach((g,i)=>guests[g]=choices[(i+rotation)%choices.length]);
    const seen=new Set();
    const list=day.list.map(([g,type,...old],slot)=>{
      const key=poolFor(type,old,slot);
      if(!key)return [guests[g],type];
      const pool=pools[key];
      let i=pick(s,slot+1,pool.length);
      while(seen.has(key+':'+i))i=(i+1)%pool.length;
      seen.add(key+':'+i);
      const nums=pool[i];
      // 开张先让相邻的两盒凑十。再玩时轮换它们的位置，保留同样的数量难度。
      if(key==='three'&&s.round){
        const [a,b,c]=nums;
        if(s.round%3===1)return [guests[g],type,a,c,b];
        if(s.round%3===2)return [guests[g],type,c,a,b]
      }
      return [guests[g],type,...nums]
    });
    return {...day,list}
  }
  function today(s){
    if(Fair.is(s))return Fair.plan(s);
    if(s.edition===3&&s.day<8){
      const base={...tasks[s.day],list:story[s.day]};
      if(s.day===6){base.goal='收好、找钱，看看客人付了多少。';base.note='每个蛋糕 1 元。客人的钱在上面。'}
      if(s.day===5)base.note='正好十个，可以合成一盒！';
      if(!s.round)return base;
      const next=vary(s,base);
      // 重玩也保留关键人物，不能把妹妹或代付人的对白交给别的客人。
      next.list.forEach((row,i)=>{row[0]=base.list[i][0]});
      return next
    }
    const base=tasks[s.day]||market(s);
    return s.edition===2?vary(s,base):base
  }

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
      // 第一单包含店长挑的招牌。第二单让刚上架的口味露面。
      const start=s.slot===0?s.star:s.edition===2?pick(s,61+s.slot,cap):(s.seed+s.day+s.slot*2)%cap;
      const options=Array.from({length:cap},(_,i)=>(start+i)%cap);
      if(s.edition>=2){
        const shift=pick(s,72+s.slot,cap-1);
        options.push(...options.splice(1,shift))
      }
      if(s.day>0&&s.day<=6&&s.slot===1&&start!==cap-1)options.splice(1,0,options.splice(options.indexOf(cap-1),1)[0]);
      q.flavors=options.slice(0,q.given.length)
    }
    // 只在新客人进门时启用新操作。旧店正在处理的订单和待取货单保留原来的步骤。
    if(q.kind==='change'||q.kind==='compare'&&s.day===2&&!q.bill)q.model=true;
    if(q.kind==='pickup')q.tagged=true;
    if(s.edition>=2){
      // 第一次补数直接在十格盒里做。茶会第二单再把同一种关系写成算式。
      if(q.kind==='missing'&&q.given.length===2&&(s.slot===0||s.day===4))q.fillBox=true;
      // 先熟悉正向比较。之后偶尔让客人从已知的那盒说起。
      if(q.kind==='compare'&&(s.day===4||s.day===6||s.day>=7&&pick(s,32,2)===1))q.inverse=true
    }
    if(s.edition===3){
      if(s.day===2&&s.slot===0)q.sisters=true;
      if(s.day===2&&s.slot===2)q.withGuest=6;
      if(s.day===7&&s.slot===3){q.inverse=true;q.withGuest=5}
      if(s.day===3&&s.slot<2)q.showOld=true;
      if(s.day===5&&s.slot===0&&a+b===10){
        q.tenLid=true;
        if(!s.round)q.flavors=[0,1,3]
      }
      if(!s.round&&s.day===5&&s.slot===1)q.flavors=[7,3,0];
      if(!s.round&&s.day===6&&s.slot===1)q.flavors=[8,3];
    }
    if(paid){
      if(s.edition===3){
        const amount=q.total+(q.amend?.[1]||0);
        q.pay=Fair.sum(storyMoney(s,amount))
      }else q.pay=q.total<10?10:20
    }
    return {guest,q}
  }
  function storyMoney(s,due){
    if(!s.round)return (s.day===6?[[10],[10,5],[20],[10,5]]:[null,[10,2],[20],[10,5],[10,5]])[s.slot].slice();
    const diff=(s.day===6?[2,0,3,1]:[0,0,2,1,-1])[s.slot];
    return Fair.bills(Math.min(20,due+diff))
  }
  function follow(q,ns){
    const flavors=q.flavors.slice(),pay=q.pay?{pay:q.pay}:{};
    if(q.amend){
      const [index,delta]=q.amend;
      const total=q.total+delta;
      return {kind:'change',given:[null,null],stock:ns.slice(),index,delta,flavors,total,confirmed:true,model:true,...pay}
    }
    if(q.bill)return {kind:'add',given:ns.slice(),flavors,total:q.total,subtotal:true,compared:q.delta,...(q.withGuest!==undefined?{withGuest:q.withGuest}:{}),...pay};
    if(q.swap){
      // 从孩子实际装好的两盒出发。两种都要有，不能溢出，也不出只把两个数掉个头的题。
      const options=[];
      for(const more of [0,1])for(const moreBy of [2,3]){
        const next=ns[more]+moreBy,other=ns[1-more];
        if(next<=10&&other>moreBy&&next!==other)options.push({more,moreBy})
      }
      // 第一次遇到相邻的两个数，先用小一点的步子练习。市集按口味轮换。
      const easy=!q.pay&&Math.abs(ns[0]-ns[1])===1&&options.find(x=>x.moreBy===2&&ns[x.more]<ns[1-x.more]);
      const wish=easy||options[(flavors[0]*3+flavors[1]+q.total)%options.length];
      return {kind:'open',given:[null,null],flavors,total:q.total,swapAgain:true,...wish,...pay}
    }
    return null
  }
  const last=s=>s.fair?.kind==='single'||s.slot+1===today(s).list.length;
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
    if(s.stage!=='active'||s.log.length!==(s.fair?.kind==='single'?1:today(s).list.length)||!last(s))return false;
    s.history.push({day:s.day,star:s.star,...totals(s)});
    if(s.history.length>16)s.history.splice(8,1);
    s.stage='closing';if(Fair.is(s))Fair.mark(s);return true
  }
  function next(s,star){
    if(s.stage!=='closing'||!choices(s).includes(star))return false;
    if(s.fair?.marks.length===16)return false;
    s.slot=0;s.day++;s.edition=3;s.star=star;s.log=[];s.stage='opening';
    if(s.day>=8)Fair.begin(s,s.fair?.marks.length||0);
    return true
  }
  // 前八天的收店记录始终保留，日历里的单日练习没有这些记录。
  function completed(s){
    return (s.day>7||s.day===7&&s.stage==='closing')&&tasks.every((_,i)=>s.history[i]?.day===i)
  }
  return {tasks,today,fresh,storyMoney,mission,limit,choices,follow,last,record,totals,close,next,completed}
})();
if(typeof module!=='undefined' && module.exports)module.exports=ShopPlan;
