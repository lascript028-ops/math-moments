(()=>{
  const one=s=>document.querySelector(s);
  const check=(x,msg)=>{if(!x)throw Error(msg+' / '+JSON.stringify(order)+' / '+document.getElementById('say').textContent)};
  const click=s=>{const el=one(s);check(el&&!el.disabled&&!el.closest('[hidden]'),'无法点击 '+s);el.click()};
  const fill=n=>[...String(n)].forEach(k=>click('[data-k="'+k+'"]'));
  const put=(i,n)=>{while(n-->0)click('[data-add="'+order.flavors[i]+'"]')};
  const pick=(i,n)=>{while(n-->0)click('[data-pos="'+i+'"]')};
  check(CSS.supports('width','1cqw'),'浏览器需要支持容器尺寸单位');
  const game=one('main').getBoundingClientRect();
  const sizes=[game.width,game.height];
  const summary={};
  if(inShop()){if(shopPanel.open)shopPanel.close();switchMode('mix')}
  for(let t=0;t<36;t++){
    if(t>0)click('#next');
    const q=order;
    summary[q.kind]=(summary[q.kind]||0)+1;
    const [a,b]=q.given;
    switch(q.kind) {
      case 'add':
        q.given.forEach((x,i)=>put(i,x));
        fill(q.total);break;
      case 'missing':
        put(0,a);put(1,q.total-a);fill(q.total-a);break;
      case 'compare':
        click(q.delta>0?'[data-op="+"]':'[data-op="-"]');
        fill(a+q.delta);put(0,a);put(1,a+q.delta);break;
      case 'change':
        if(q.delta>0)put(q.index,q.delta);else pick(q.index,-q.delta);
        fill(q.total);break;
      case 'collect':
        q.stock.forEach((n,i)=>pick(i,n));fill(q.total);break;
      case 'pickup':
        const second=Math.min(q.take,q.stock[1]);
        pick(1,second);pick(0,q.take-second);fill(q.total-q.take);break;
      case 'open':
        const first=Math.round(q.total/2);
        put(0,first);put(1,q.total-first);break;
      default:throw Error('未覆盖 '+q.kind)
    }
    click('#send');
    check(!one('#sold').hidden,'交单失败')
  }
  click('#choose');check(one('#book').open,'订单簿未打开');click('#back');
  if(mode==='mix')check([...Bakery.kinds,'collect'].every(k=>summary[k]),'客人轮换缺少题型');
  return JSON.stringify({sizes,summary});
})()
