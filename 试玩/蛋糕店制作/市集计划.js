'use strict';
// 价签跟着商品，钱跟着付款人，货跟着实际领取的那一趟走。
const Fair = (() => {
  const places=['露营餐车','池塘晚会','树屋派对','花园市集'];
  const rounds=['初到市集','团体订单','人气小店','明星店长'];
  const titles=['两队来野餐','月亮船','铃铛篮','各带一个钱袋','两面队旗','两趟接驳船','两桌客人','车票口袋',
    '多来的五个人','一盒能打开','从这桌送到那桌','零钱小摊','山上的两支队伍','最后两班船','长桌与短桌','花园夜市'];
  const rewards=['双队旗板','大号送货车','双人收银台','店长订单簿'];
  const gifts=[{name:'蝴蝶结礼盒',size:6,price:8},{name:'星星礼盒',size:8,price:12}];
  const stickers=['heart','flower','paw','fish','star','leaf'];
  const sum=ns=>ns.reduce((a,b)=>a+b,0);
  const label=i=>rounds[i>>2]+' · '+places[i%4];
  const idx=s=>s.fair.at;
  const is=s=>s?.edition===3&&s.day>=8&&!!s.fair;
  const total=(a,op,b)=>op==='＋'?a+b:a-b;
  const numbers=(due,bills,g,need=0,auto=false)=>({due,bills,g,need,auto});
  function bills(n){
    const result=[];
    for(const d of [50,20,10,5,2,1])while(n>=d){result.push(d);n-=d}
    return result
  }
  const pay=(n,stack,g,need=0)=>numbers(n,stack||bills(n),g,need,!stack);
  const cells=(...rows)=>rows;
  const tag=(name,n,u='个')=>[name,n,u];
  const val=(x,n,unit)=>x+' '+n+' '+(unit||'个');
  function ticket(g,k,words,tags,ask,n,out,cost,coins,opts={}){
    return {g,k,lines:typeof words==='string'?[words]:words,tags,ask,n,out,cost,
      pay:cost?[pay(cost,coins,g,opts.need)]:[],...opts}
  }
  function calc(g,a,op,b,words,first,second,ask,coins,opts={}){
    const n=total(a,op,b),out=opts.out??n;
    return ticket(g,'math',words,[tag(first,a,opts.unit),tag(second,b,opts.unit)],ask,n,out,opts.cost??out,coins,
      {a,b,op,expr:a+' '+op+' '+b, ...opts})
  }
  function ready(g,n,words,coins,opts={}){
    const due=opts.cost??n;
    return ticket(g,'ready',words,[tag('已装',n),tag('应收',due,'元')],'收好这一笔',null,n,due,coins,opts)
  }
  function pickup(g,a,b,words,parts){
    return ticket(g,'pickup',words,[tag('原单',a),tag('先取',b)],'店里还要留几个？',a-b,b,0,null,
      {a,b,op:'−',expr:a+' − '+b,parts:parts||[a,0]})
  }
  function back(first,words,coins){
    const q=ticket(first.g,'return',words,[tag('上次',first.b),tag('留店',first.n)],'认一认取货贴纸',null,first.n,first.a,coins);
    q.a=first.a;q.b=first.b;return q
  }
  function share(g,a,b,words,coins,place='篮'){
    const n=(a+b)/2;
    return ticket(g,'share',words,[tag('左'+place,a),tag('右'+place,b)],'两'+place+'一样多，每'+place+'几个？',n,a+b,a+b,coins,
      {a,b,place,expr:(a+b)+' 个平分'})
  }
  function pack(g,b,s,words,coins,opts={}){
    const n=b*10+s;
    return ticket(g,'pack',words,[tag('十个装',b,'盒'),tag('散装',s)],'合起来有几个？',n,n,n,coins,{a:b,b:s,expr:b+' 盒 ＋ '+s+' 个',...opts})
  }
  function pair(early){
    const g=early?0:2,other=early?1:5,x=early?7:15,y=early?6:15;
    return ready(g,x+y,[early?'我的篮子还是 7 个。':'我要 15 个。',early?'我拿 6 个，这次自己付！':'我也要 15 个，各付各的！'],null,
      {other,duet:true,tags:[tag(early?'小兔':'小鸭',x),tag(early?'小熊':'小羊',y)],
       pay:[pay(x,early?[10]:[20],g),numbers(y,early?[5,1]:[10,5],other,0,!early)]})
  }
  function gift(level,extra=4){
    const {size,price}=gifts[0],gift=0;
    if(level===0)return ready(1,size,'带一份蝴蝶结礼盒！',[10],{cost:price,gift,tags:[tag('里面',6),tag('整份',8,'元')]});
    if(level===1)return calc(9,price,'＋',extra,['一份蝴蝶结礼盒。','再来 '+extra+' 个散的，一共多少钱？'],'礼盒','散装','应收几元？',null,
      {gift,out:size+extra,cost:price+extra,unit:'元',tags:[tag('礼盒',price,'元'),tag('散装',extra,'个')]});
    if(level===2)return ready(8,size+5,['一份蝴蝶结礼盒，再拿这 5 个。','找的钱，我要去坐船。'],[10,5],
      {gift,cost:price+5,tags:[tag('礼盒',price,'元'),tag('散装',5,'元')]});
    return ticket(9,'gift',['挑一份礼盒，剩下的买散的。','36 元正好花完。'],[tag('预算',36,'元')],'还能买几个散的？',null,null,36,null,{a:36})
  }
  function selectGift(q,index){
    if(q.k!=='gift'||!gifts[index])return q;
    const gift=gifts[index],n=q.a-gift.price;
    return {...q,k:'math',n,gift:index,b:gift.price,op:'−',expr:q.a+' − '+gift.price,out:n+gift.size,unit:'元',
      tags:[tag('预算',q.a,'元'),tag('礼盒',gift.price,'元')]}
  }
  function station(at,run=0){
    const plus='＋',minus='−';
    let t,r;
    switch(at){
    case 0:
      r=[
        calc(9,13,plus,4,['露营队里有 13 人。','又来了 4 人，每人一个！'],'原来','又来','队里一共要几个？',null,{hands:'add',people:true}),
        calc(0,7,plus,6,['我的篮子放 7 个。','我带 6 个，小兔请客！'],'小兔','小熊','两篮合起来有几个？',[10,5],{other:1,duet:true}),
        calc(4,12,plus,15,'红队 12 个，蓝队 15 个。','红队','蓝队','两队一共几个？',null,{flags:true}),
        pack(6,2,4,'两整盒，另带 4 个。',[20,2],{k:'ready'})];break;
    case 1:
      t=pickup(10,16,7,['我订了 16 个。','船上先放 7 个，口味你来挑！'],[8,8]);
      r=[t,calc(2,5,plus,5,'两条小船各放 5 个。','这条船','那条船','两条船一共几个？',[10]),
        calc(5,6,minus,2,'我带 6 个，小熊比我少 2 个。','我拿','少拿','小熊带几个？',[5,2,2],{out:10,other:1,compare:true}),
        back(t,'船回来啦，两趟一起付！',[20])];break;
    case 2:
      r=[share(11,8,6,'14 个，分成一样多的两篮。',null),
        calc(7,5,plus,3,'左篮 5 个，右篮多 3 个。','左篮','多放','右篮装几个？',[10,5],{out:13,compare:true}),
        ticket(3,'flavor','14 个，两种都要，草莓多一点。',[tag('一共',14),tag('草莓','多','些')],'草莓要多一点',null,14,14,null,{a:7,b:7}),
        gift(0)];break;
    case 3:
      t=pickup(4,15,6,'一共 15 个，先给花摊送 6 个。',[9,6]);
      r=[t,pair(true),calc(8,15,minus,3,['我带了 15 元，要留 3 元坐车。','剩下的全买蛋糕！'],'钱袋','车费','能买几个蛋糕？',null,{unit:'元',budget:true}),
        back(t,'把花摊那份也算上。',[10,2,2])];break;
    case 4:
      r=[calc(9,24,plus,20,'原来 24 个，再添 2 盒！','原单','添','现在共几个？',null,
          {hands:'boxes',tags:[tag('原单',24),tag('再添',2,'盒')],unitBox:true}),
        calc(7,24,plus,2,'我的也有 24 个，只添 2 个。','原单','再添','现在共几个？',[20,5,2]),
        calc(0,12,plus,15,'红队 12 个，蓝队 15 个。','红队','蓝队','两队合起来有几个？',null,{other:1,flags:true}),
        calc(4,24,plus,13,'大车带 24 个，小车带 13 个。','大车','小车','两车共几个？',[20,10,5])];break;
    case 5:
      t=pickup(10,38,12,'订了 38 个，第一船要 12 个。');
      r=[t,calc(1,15,plus,3,'原来 15 个，加 3 个给船夫。','原来','再添','一共几个？',[20]),
        calc(6,25,plus,10,'本来 25 个，另一条船再要一整盒。','原单','再添','一共要几个？',[20,10,5],
          {tags:[tag('原单',25),tag('再添',1,'盒')],unitBox:true}),
        back(t,'两张船票一起结。',[20,10,5])];break;
    case 6:
      r=[calc(7,12,plus,3,'叶子桌 12 个，星星桌多 3 个。','叶子桌','多','星星桌要几个？',null,{out:27,compare:true}),
        share(3,16,12,'左桌 16 个，右桌 12 个。能一样多吗？',null,'桌'),
        calc(5,11,plus,4,'我有 11 个，比小兔少 4 个。','小羊','相差','小兔有几个？',[20,10],{out:26,other:0,compare:true}),
        calc(8,12,plus,10,'两桌各 12 个，右桌再添 1 盒。','右桌','再添','右桌现在几个？',[20,10],{out:34,tags:[tag('各有',12),tag('右桌添',1,'盒')],unitBox:true})];break;
    case 7:
      t=pickup(5,35,12,'35 个，先把 12 个送到花车上。');
      r=[t,calc(8,28,minus,5,'28 元，留 5 元坐车，剩下全买。','钱袋','车费','可以买几个蛋糕？',null,{budget:true,unit:'元'}),
        gift(1,4+(run%2)),back(t,'花车回来啦，两趟一起付。',[20,20])];break;
    case 8:
      r=[calc(9,28,plus,5,'队里 28 人，又来了 5 人！','原来','又来','一共要几个？',null,{hands:'carry',people:true}),
        calc(0,16,plus,4,'16 个孩子，再加 4 位老师。','孩子','老师','准备几个？',[20,5],{people:true}),
        calc(1,25,minus,5,['这一箱 25 个。','拨给隔壁队 5 个，我一起付！'],'原有','拨出','本队还有几个？',[20],{out:25}),
        calc(4,18,plus,15,'两队 18 人和 15 人，一起算。','红队','蓝队','合起来有几个？',null,{people:true,flags:true})];break;
    case 9:
      t=pickup(10,32,7,'32 个，先带 7 个上船。');
      r=[t,share(7,7,5,'12 个，妹妹和我一样多。',[10,2]),gift(2),back(t,'船票还在！两趟都算上。',[20,10])];break;
    case 10:
      r=[ticket(7,'move','两桌各 16 个。左桌挪 3 个到右桌。',[tag('每桌',16),tag('挪走',3)],'左桌还剩几个？',13,32,32,[20,10,5],{a:16,b:16,place:'桌',delta:3,expr:'16 − 3'}),
        share(6,18,12,'两篮 18 和 12，想一样多。',[20,10]),
        calc(5,18,plus,4,'这桌有 18 个，又来 4 位。','原有','再添','现在需要几个？',[20]),
        calc(11,27,plus,15,'楼下 27 个，楼上 15 个。','楼下','楼上','一共几个？',null)];break;
    case 11:
      t=pickup(0,33,18,'一共 33 个，先带 18 个去布摊。');
      r=[t,ready(8,13,'要 13 个。找的钱里要一张 5 元。',[20],{need:5}),
        ready(1,33,'这两篮 33 元，给你 50 元。',[50]),back(t,'给你两趟的钱。',null)];break;
    case 12:
      r=[calc(9,73,minus,27,['共 73 个，山下队先领 27 个。','山上队能带几个？'],'共订','山下','山上队有几个？',null,{hands:'borrow',out:73}),
        ready(7,34,'这 34 个帮我装车。',[20,10,5]),pair(false),
        calc(4,46,plus,27,'登山队 46 个，探路队 27 个。','登山队','探路队','两队一共几个？',null,{flags:true})];break;
    case 13:
      t=pickup(10,62,28,'共 62 个，早班船先带 28 个。');
      r=[t,ready(6,50,'这 5 篮，一起结吧。',run?[50,5]:[20,20,5]),
        ready(8,27,'这 27 个，零钱给我买票。',[20,10]),back(t,'晚班船来啦，剩下的都给我。',null)];break;
    case 14:
      r=[calc(7,23,plus,23,'两篮各装 23 个，帮我合一下。','左篮','右篮','共几个？',null),
        ready(5,36,'两桌的 36 个，我来付！',[20,20]),
        calc(11,24,plus,4,'短桌 24 个，长桌多 4 个。','短桌','多','长桌要几个？',null,{out:52,compare:true}),
        pack(3,10,0,'十个装，满满 10 盒！',null)];break;
    case 15:
      t=pickup(0,62,18,'夜市订了 62 个，先拿 18 个。');
      r=[t,ready(8,36,'36 个，能找一张 10 元给我吗？',[50],{need:10}),gift(3),
        back(t,'灯亮了，最后一车给我吧！',run?[50,10,5]:null)];break;
    default:throw Error('没有这个市集')
    }
    if(run)remix(at,run,r);
    return r
  }

  // 票据的小图跟着两句要求依次出现。比较中的同一个数只写一次。
  function chainTags(at,a,b,c,right){
    const item=(k,n,u='个')=>[k,n,u];
    const money=(k,n)=>item(k,n,'元'),person=(k,n)=>item(k,n,'人');
    switch(at){
      case 0:return [item('平分',a),item('再添',c)];
      case 1:return [item('这条船',a),item('那条船',b),item('船夫',c)];
      case 2:return [item('右篮',a),item('左篮少',b)];
      case 3:return [money('带来',a),money('车费',b),money('买花',c)];
      case 4:return [item('红队',a),item('蓝队',b),item('带队',c)];
      case 5:return [person('一共',a),person('不上船',b),item('岸上',c)];
      case 6:return [item('小象',a),item('多了',b)];
      case 7:return [money('带来',a),money('买花',b),money('车费',c)];
      case 8:return [person('孩子',a),person('老师',b),person('不吃',c)];
      case 9:return [item('蓝莓',a),item('草莓',b),item('少要',c)];
      case 10:return [item('左桌',a),item('右桌',right),person('新来',c)];
      case 11:return [money('带来',a),money('看灯',b),money('坐船',c)];
      case 12:return [item('一队',a),item('二队',b),item('三队',c)];
      case 13:return [person('大船',a),person('小船',b),person('自带',c)];
      case 14:return [item('短桌',a),item('长桌多',b)];
      case 15:return [money('带来',a),money('买花',b),money('花灯',c)]
    }
  }
  // 重玩只替换一个位置。其余三趟保留情境，换收款、数目或搭法。
  function remix(at,run,r){
    const u=(run-1)%3, y=(run-1)%2;
    const chain=(pos,g,lines,first,last,ask,finish,opts={})=>{
      const mid=total(...first),end=last.map(x=>x===null?mid:x),n=total(...end),out=finish??n;
      const symbol=first[1],expr=first.join(' ')+' '+last[1]+' '+last[2];
      const tags=chainTags(at,first[0],first[2],last[2],opts.right);
      r[pos]=ticket(g,'chain',lines,tags,ask,n,out,out,null,
        {first,last,mid,firstTags:at===0?1:2,teacher:at===8,threeTeams:at===12,
          expr:opts.expr||expr,tip:'先算 '+first.join(' '),...opts})
    };
    switch(at){
    case 0:{
      const n=14+2*u;
      chain(2,7,[n+' 个，妹妹和我一样多。','再给我的篮子添 2 个。'],[n,'−',n/2],[null,'＋',2],'我的篮有几个？',n+2,
        {firstLabel:'两篮一样多，每篮几个？',lastLabel:'我的篮再加 2 个',startExpr:n+' 个平分',expr:n+' 个平分后再添 2 个',tip:'两只篮子各摆一样多。',half:true});break}
    case 1:chain(1,2,['两条船各拿 5 个。','再给船夫 '+(3+u)+' 个。'],[5,'＋',5],[null,'＋',3+u],'两船共拿几个？');break;
    case 2:chain(1,2,['右篮 8 个，左篮少 '+(2+u)+' 个。','合起来给我吧！'],[8,'−',2+u],[null,'＋',8],'两篮一共几个？');break;
    case 3:chain(2,6,['带了 '+(18+u)+' 元，留 3 元坐车。','再留 2 元买花，其他都买。'],[18+u,'−',3],[null,'−',2],'能买几个蛋糕？',null,{money:true});break;
    case 4:chain(2,0,['红队 12 个，蓝队 '+(15-u)+' 个。','再给带队的添 2 个。'],[12,'＋',15-u],[null,'＋',2],'总共几个？',null,{other:1});break;
    case 5:chain(1,2,['18 人里 '+(5+u)+' 人不上船。','岸上另要 3 个。'],[18,'−',5+u],[null,'＋',3],'要带几个？',null,{people:true});
      r[2].pay=[pay(35,[20,20],6)];break;
    case 6:chain(2,11,['我有 '+(15+u)+' 个，比小兔多 2 个。','两份一起包。'],[15+u,'−',2],[null,'＋',15+u],'一共几个？',null,{other:0});
      r[3].pay=[pay(34,[20,10,5],8)];break;
    case 7:chain(1,7,['带 '+(38-u)+' 元，留 20 元买花。','再留 5 元坐车，其余都买。'],[38-u,'−',20],[null,'−',5],'能买几个？',null,{money:true});break;
    case 8:chain(1,11,['24 个孩子，6 位老师。','有 '+(3+u)+' 位老师不吃。'],[24,'＋',6],[null,'−',3+u],'要几个蛋糕？',null,{people:true});
      r[2].pay=[pay(25,[20,10],1)];break;
    case 9:chain(1,3,['蓝莓 18 个，草莓 '+(6+u)+' 个。','蓝莓少要 7 个！'],[18,'＋',6+u],[null,'−',7],'现在一共几个？');break;
    case 10:{
      const a=17+u,b=13-u;
      chain(1,2,['两桌 '+a+' 和 '+b+' 个，先分一样多。','左桌又来 5 位。'],[a,'−',a-15],[null,'＋',5],'左桌现在几个？',35,
        {people:true,right:b,firstLabel:'两桌一样多，每桌几个？',startExpr:a+' 和 '+b+' 分一样多',expr:'两桌分匀，左桌再添 5 个',tip:'从左桌移一些给右桌。',half:true});break}
    case 11:chain(2,3,['50 元留 '+(15+u)+' 元看灯。','再留 9 元坐船，其余全买。'],[50,'−',15+u],[null,'−',9],'可以买几个？',null,{money:true});break;
    case 12:chain(3,4,['两队要 '+(24-u)+' 个、'+(18-u)+' 个。','第三队再来 '+(13+2*u)+' 个！'],[24-u,'＋',18-u],[null,'＋',13+2*u],'三队共几个？');break;
    case 13:chain(2,1,['大船 '+(46-u)+' 人，小船 18 人。','7 人自带了点心。'],[46-u,'＋',18],[null,'−',7],'还要几个？',null,{people:true});break;
    case 14:chain(2,11,['短桌 24 个，长桌多 '+(4+u)+' 个。','两桌一共多少？'],[24,'＋',4+u],[null,'＋',24],'两桌一共几个？');break;
    case 15:chain(1,7,['我有 80 元，买花用去 '+(36-u)+' 元。','花灯用了 27 元，剩下的全买。'],[80,'−',36-u],[null,'−',27],'可以买几个？',null,{money:true});break
    }
    // 换一趟取法或换一只钱袋。先留和回取共用同一笔总数。
    if(r[0].k==='pickup'&&at!==15){
      const f=r[0],old=r[3];
      const take=at===13?(y?26:34):at===9?(y?8:7):f.b+(y?1:-1);
      const n=at===9&&!y?24:f.a;
      const parts=at===9&&!y?[14,10]:f.parts;
      const first=pickup(f.g,n,take,'共 '+n+' 个，这次先取 '+take+' 个。',parts);
      r[0]=first;
      const stack=old.pay[0];
      const coins=stack.auto?null:n===f.a?stack.bills:bills(n-2);
      r[3]=back(first,old.lines,coins)
    }
    if(at===2){
      r[0].pay=[pay(14,y?[10,2,1]:[10,5],11)];
      if(!y)r[2]={...r[2],lines:['还是 14 个，这回蓝莓多一点！'],ask:'蓝莓多一点',blue:true,
        tags:[tag('共',14),tag('蓝莓','多','些')]}
    }
    if(at===6)r[1].pay=[pay(28,[20,5,2],3)];
    if(at===12){
      // 第二张票上次粥粥代收。这次两人都带钱，先收谁由小店长决定。
      r[2].pay[1].auto=false;
      if(y)r[2].pay[0].bills=[10,5,2]
    }
    if(at===2&&y){
      r[2]={...r[2],lines:['14 个，巧克力要够 6 个，多点也行。'],ask:'巧克力至少 6 个',atLeast:6,
        tags:[tag('共',14),tag('巧克力','至少 6')]}
    }
    if(at===0)r[1]={...r[1],lines:['我还是拿 7 个。','我拿 6 个，这次我请客！'],pay:[pay(13,[10,5],1)]};
    if(at===0&&y)r[3].pay=[pay(24,[20,2,1],6)];
    if(at===4&&y)r[1]=calc(7,23,'＋',3,'原来 23 个，添 3 个。','原来','再添','现在一共几个？',[20,5,2]);
    if(at===8)r[3]=calc(4,17+u,'＋',16-u,'两队分别要 '+(17+u)+' 个、'+(16-u)+' 个。','红队','蓝队','一共几个？',null,{flags:true});
    if(at===14)r[1]=ready(5,36,'两桌 36 个，我来付！',y?[50]:[20,10,10]);
    if(at===11)r[1]=ready(8,13,'买 13 个，想要一张 5 元。',y?[20,1]:[20],{need:5});
  }
  const goods=(at,run=0)=>station(at,run);
  function current(s){
    return goods(idx(s),s.fair.run)[s.slot]
  }
  function plan(s){
    const {at,run}=s.fair;
    return {name:places[at%4],goal:titles[at],gift:'市集印章',scene:places[at%4],
      list:goods(at,run).map(q=>[q.g,q.k])}
  }
  // 旧营业日按原算法结束。第一个新营业日独立起算市集位置。
  function begin(s,at,kind='road',run=0,slot=0){
    const old=s.fair;
    s.edition=3;s.slot=slot;s.log=[];s.stage='opening';
    s.fair={at,run,kind,marks:old?.marks||[],past:old?.past??(kind==='road'?Math.max(0,s.day-8):0),
      legacy:old?.legacy||s.history.filter(h=>h.day>=8&&h.day<s.day).map(h=>({...h})),
      runs:old?.runs||Array(16).fill(0),replays:old?.replays||Array(16).fill(0)};
    if(kind==='free')s.fair.runs[at]=run;
    return s
  }
  function mark(s){
    const f=s.fair;
    if(f.kind!=='road'||f.at!==f.marks.length)return;
    f.marks.push({star:s.star,log:s.log.map(r=>({...r}))})
  }
  const inRange=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function incoming(v){
    return v.map(p=>sum(p.bills))
  }
  function receipt(q,s){
    return {guest:q.g,kind:q.k,count:q.out,cash:q.cost,
      ...(q.gift!==undefined?{gift:q.gift}:{}),
      ...(q.hands==='carry'&&s.carry?{carry:s.carry}:{}),
      ...(q.op==='−'&&s.opened?{opened:s.opened}:{}),
      ...(q.flags?{flag:s.flag}:{}),
      ...(q.k==='flavor'||q.k==='share'||q.k==='move'?{portion:s.left}:{}),
      ...(q.k==='pickup'?{tag:s.tag,left:s.leftovers.slice()}:{}),
      pay:q.pay.map((p,i)=>({g:p.g,due:p.due,bills:p.bills,back:s.received[i]?.back||[],extra:Math.max(0,p.due-sum(p.bills))}))}
  }
  function ledger(t,rec){
    if(!rec)return false;
    const q=selectGift(t,rec.gift);
    if(t.k==='gift'&&!gifts[rec.gift])return false;
    if(q.flags&&![0,1].includes(rec.flag))return false;
    if(rec.opened!==undefined&&(q.op!=='−'||!inRange(rec.opened,1,Math.floor(q.a/10))))return false;
    if(rec.carry!==undefined&&(q.hands!=='carry'||![2,5].includes(rec.carry)))return false;
    if(q.k==='flavor'&&!inRange(rec.portion,q.blue?4:q.atLeast||8,q.blue?6:10))return false;
    if(['share','move'].includes(q.k)&&rec.portion!==q.n)return false;
    if(q.k==='pickup'&&(!stickers.includes(rec.tag)||!Array.isArray(rec.left)||rec.left.length!==2||
        !rec.left.every((x,i)=>inRange(x,0,q.parts[i]))||sum(rec.left)!==q.n))return false;
    if(!Array.isArray(rec.pay)||rec.pay.length!==q.pay.length)return false;
    if(!q.pay.every((p,i)=>paid(p,rec.pay[i])))return false;
    return same(receipt(q,{received:rec.pay,leftovers:rec.left,tag:rec.tag,left:rec.portion,flag:rec.flag,carry:rec.carry,opened:rec.opened}),rec)
  }
  function paid(p,x){
    return !!x&&Array.isArray(x.back)&&x.back.length<=32&&x.back.every(d=>[1,2,5,10,20,50].includes(d))&&
      sum(x.back)===Math.max(0,sum(p.bills)-p.due)&&(!p.need||x.back.includes(p.need))
  }
  const layout=(s)=>s.fair?.kind==='single'?[current(s)]:goods(idx(s),s.fair.run);
  return {places,rounds,titles,rewards,gifts,stickers,bills,label,is,idx,current,goods,plan,mark,begin,selectGift,
    sum,receipt,ledger,inRange,same,paid,pay,numbers,incoming,layout}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Fair;
