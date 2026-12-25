(()=>{
  const ok=(v,what)=>{if(!v)throw Error([what,shop.day,shop.slot,JSON.stringify(order),speech.textContent].join(' / '))};
  const hit=s=>{const el=$(s);ok(el&&!el.disabled&&!el.closest('[hidden]'),'不可用 '+s);el.click()};
  const put=(i,n)=>{
    const k=order.flavors[i];
    while(n-counts[i]>=5)hit('[data-five="'+i+'"]');
    while(counts[i]<n)hit('[data-add="'+k+'"]');
    while(counts[i]>n)hit('[data-pos="'+i+'"]')
  };
  const fill=n=>[...String(n)].forEach(k=>hit('[data-k="'+k+'"]'));
  if(shopPanel.open){
    if(shop.stage==='closing')hit('[data-star]');
    else hit('#startDay')
  }else if(done)hit('#next');
  else if(tender){
    let left=order.pay-order.total-Bakery.sum(tender);
    for(const n of [10,5,2,1])while(left>=n){hit('[data-money="'+n+'"]');left-=n}
    hit('#payOut');ok(done,'收银失败')
  }else{
    const q=order,[a,b]=q.given;
    switch(q.kind){
      case 'add':
        q.given.forEach((n,i)=>put(i,n));fill(q.total);break;
      case 'missing':
        q.given.forEach((n,i)=>put(i,n===null?q.total-Bakery.sum(q.given):n));
        fill(q.total-Bakery.sum(q.given));break;
      case 'compare':
        hit(q.delta>0?'[data-op="+"]':'[data-op="-"]');
        fill(a+q.delta);put(0,a);put(1,a+q.delta);break;
      case 'change':
        put(q.index,q.stock[q.index]+q.delta);fill(q.total);break;
      case 'pickup':{
        const x=Math.min(q.take,q.stock[1]);put(1,q.stock[1]-x);put(0,q.stock[0]-q.take+x);fill(q.total-q.take);break
      }
      case 'collect':
        put(0,0);put(1,0);fill(q.total);break;
      case 'open':
        if(previous.length)hit('[data-exchange="0"]');
        else {const split=Math.floor(q.total/2);put(0,split);put(1,q.total-split)}
        break;
      default:ok(false,'未知订单')
    }
    hit('#send');ok(done||tender||order!==q,'订单没有推进')
  }
  const snapshot=progressData();
  ok(validSave(snapshot,Bakery,ShopPlan),'非法进度 '+JSON.stringify(snapshot.desks.shop).slice(0,800));
  return [shop.day,shop.slot,shop.stage,shop.visits,shop.delivered,order.kind,done,Boolean(tender),shop.sales,shop.star,shopPanel.open]
})()
