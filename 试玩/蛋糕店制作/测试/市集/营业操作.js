function playStep11(opt={}){
  const ok=(v,what)=>{if(!v)throw Error([what,shop.day,shop.slot,phase,JSON.stringify(order),speech.textContent].join(' / '))};
  let taps=0;
  const hit=s=>{ok(++taps<=48,'这一步没有推进 '+s);const el=$(s);ok(el&&!el.disabled&&!el.closest('[hidden]'),'不可用 '+s);el.click()};
  const put=(i,n)=>{
    const k=order.flavors[i];
    // 单练改单只有「添 1 个」，包括客人正好要再添 5 个的情况。
    while(order.kind!=='change'&&n-counts[i]>=5)hit('[data-five="'+i+'"]');
    while(counts[i]<n)hit('[data-add="'+k+'"]');
    while(counts[i]>n)hit('[data-pos="'+i+'"]')
  };
  const hear=()=>{
    for(let i=0;i<2&&$('#talkGo')&&!$('#talkScene').hidden&&!board.querySelector('dialog[open]');i++)hit('#talkGo')
  };
  hear();
  function act(name,n){
    hit('[data-act="'+name+'"]'+(n===undefined?'':'[data-v="'+n+'"]'))
  }
  function answer11(n,btn='answer'){
    for(const c of String(n))act('digit',c);
    act(btn)
  }
  const q=order;
  const fair=atFair(),c=till11,w=counter11,t=fair&&fairOrder();
  if(shopPanel.open&&fair){
    if(shop.stage==='closing')hit('[data-go="next"]');
    else hit('[data-go="resume"]');
  }else if(fair&&done)act('next');
  else if(isModernCash()||fair&&w.screen==='cash'){
    const p=chargedNow(),v=Fair.sum(p.bills)-p.due;
    if(v===0)act('keep');
    else if(v<0){
      if(!c.ask)act('askCash');
      if(c.entry)act('digit','清空');
      answer11(-v,'request')
    }else{
      if(c.ask)act('askCash');
      let left=v-Fair.sum(c.coins);
      if(p.need&&!c.coins.includes(p.need)){act('coin',p.need);left-=p.need}
      for(const n of [50,20,10,5,2,1])while(left>=n){act('coin',n);left-=n}
      act('payBack')
    }
    ok(!fair?done:done||c.paid.length,'收银没有推进')
  }else if(fair){
    switch(w.screen){
      case 'mat':
        if(w.hand&&t.hands==='carry'){act('carry1',2);break}
        if(w.hand&&t.hands==='borrow'&&!w.opened){act('unbox');break}
        if(t.op==='−'&&t.a%10<t.b%10&&!w.opened)act('unbox');
        if(t.k==='pack'){act('tens',t.a);if(t.b)act('ones',t.b)}
        else{
          if(t.b>=10)act('tens',Math.floor(t.b/10));
          if(t.b%10)act('ones',t.b%10)
        }
        act('useWork');break;
      case 'math':
        if(w.entry)act('digit','清空');
        if(t.flags)act('flag',1);
        if(t.k==='chain'&&opt.path&&!w.step)act(opt.path===2&&!t.half?'route':'step');
        if(w.step===1)answer11(chainText(t,w).mid);else answer11(t.n);
        break;
      case 'gift':act('chooseGift',opt.gift||0);break;
      case 'divide':
        if(t.k==='flavor')act('side0',t.blue?5:t.atLeast?6:9);
        else while(w.left!==t.n)act('passCake',w.left>t.n?0:1);
        act('useWork');break;
      case 'pick':{
        const n=Math.min(t.parts[0],Math.ceil(t.b/2));act('pick0',n);
        if(n<t.b)act('pick1',t.b-n);act('useWork');break}
      case 'tag':act('label');break;
      case 'claim':act('claim',fGuest().tag);break;
      default:ok(false,'未知市集步骤 '+w.screen)
    }
  }else
  if(shopPanel.open){
    if(shop.stage==='closing')hit('[data-star]');
    else hit('#startDay')
  }else if(done)hit('#next');
  else if(phase==='wrap')hit('[data-seal]');
  else if(tender){
    let left=order.pay-order.total-Bakery.sum(tender);
    for(const n of [10,5,2,1])while(left>=n){hit('[data-money="'+n+'"]');left-=n}
    hit('#payOut');ok(done,'收银失败')
  }else if(phase==='model'){
    const n=(q.kind==='compare'?q.given[0]:q.stock[q.index])+q.delta;
    hit('[data-slot="'+n+'"]');hit('#useRow');ok(phase!=='model','摆好没有推进')
  }else if(phase==='calc'){
    const [a]=q.given;
    if(choosing)hit(q.delta>0?'[data-op="+"]':'[data-op="-"]');
    if(answer)hit('[data-k="清空"]');
    const n=isFirst()?selectedPath().value:q.kind==='pickup'?q.total-q.take:q.kind==='missing'?q.total-Bakery.sum(q.given):
      q.kind==='compare'?a+q.delta:q.total;
    const before=middle;
    [...String(n)].forEach(k=>hit('[data-k="'+k+'"]'));
    hit('#checkAnswer');ok(phase!=='calc'||q!==order||before!==middle,'记单没有推进')
  }else{
    switch(q.kind){
      case 'add':q.given.forEach((n,i)=>put(i,n));break;
      case 'missing':case 'compare':q.given.forEach((n,i)=>{if(!q.fillBox||i)put(i,n??(q.fillBox?Bakery.result(q):Number(answer)))});break;
      case 'change':put(q.index,q.stock[q.index]+q.delta);break;
      case 'pickup':{
        while(inBag()>q.take)hit('[data-return]');
        while(inBag()<q.take)hit(counts[1]?'[data-pos="1"]':'[data-pos="0"]');
        break
      }
      case 'collect':put(0,0);put(1,0);break;
      case 'open':
        if($('[data-portion]')){
          const pick=(i,n)=>hit('[data-index="'+i+'"] [data-portion="'+n+'"]');
          if(q.more!==undefined)pick(q.more,previous.at(-1)[q.more]+(q.moreBy||1));
          else if(previous.length)pick(0,Bakery.choices(q).find(ns=>!Bakery.check(q,ns,'',previous).error)[0]);
          else {const split=Math.floor(q.total/2);pick(0,split);pick(1,q.total-split)}
        }else if(q.more!==undefined)hit('[data-exchange="'+q.more+'"]');
        else if(previous.length)hit(!$('[data-exchange="0"]').disabled?'[data-exchange="0"]':'[data-exchange="1"]');
        else {const split=Math.floor(q.total/2);put(0,split);put(1,q.total-split)}
        break;
      default:ok(false,'未知订单')
    }
    hit(q.tagged?'[data-tag]':'#send');ok(done||tender||order!==q||phase==='wrap','订单没有推进')
  }
  if(!opt.keepTalk)hear();
  const snapshot=progressData();
  if(!LAB)ok(validSave(snapshot,Bakery,ShopPlan),'非法进度 '+JSON.stringify(snapshot.desks.shop).slice(0,800));
  return [shop.day,shop.slot,shop.stage,shop.visits,shop.delivered,order.kind,done,Boolean(tender),shop.sales,shop.star,shopPanel.open]
}
