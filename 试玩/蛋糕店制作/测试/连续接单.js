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
    const [a]=q.given;
    const ns=q.given.map(n=>n??(q.total-Bakery.sum(q.given)));
    if(q.kind==='compare'){
      click(q.delta>0?'[data-op="+"]':'[data-op="-"]');
      ns[1]=a+q.delta
    }
    if(q.kind!=='open'){
      if(q.given.length===3||q.kind==='change'){
        click('[data-pair="01"]');
        fill(q.kind==='missing'?q.total-a:q.kind==='change'?Bakery.sum(q.stock):a+q.given[1]);
        click('#checkAnswer')
      }
      fill(q.kind==='pickup'?q.total-q.take:['missing','compare'].includes(q.kind)?ns.at(-1):q.total);
      click('#checkAnswer');check(phase==='pack','计算没有进入装盒')
    }
    switch(q.kind) {
      case 'add':case 'compare':case 'missing':ns.forEach((x,i)=>put(i,x));break;
      case 'change':
        if(q.delta>0)put(q.index,q.delta);else pick(q.index,-q.delta);
        break;
      case 'collect':
        q.stock.forEach((n,i)=>pick(i,n));break;
      case 'pickup':{
        const second=Math.min(q.take,q.stock[1]);
        pick(1,second);pick(0,q.take-second);break
      }
      case 'open':{
        const first=Math.round(q.total/2);
        [first,q.total-first].forEach((n,i)=>click('[data-index="'+i+'"] [data-portion="'+n+'"]'));break
      }
      default:throw Error('未覆盖 '+q.kind)
    }
    click('#send');
    check(!one('#sold').hidden,'交单失败')
  }
  click('#choose');check(one('#book').open,'订单簿未打开');click('#back');
  if(mode==='mix')check([...Bakery.kinds,'collect'].every(k=>summary[k]),'客人轮换缺少题型');
  return JSON.stringify({sizes,summary});
})()
