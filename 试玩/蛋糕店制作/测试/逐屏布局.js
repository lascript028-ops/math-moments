(()=>{
  if(shopPanel.open)$('#startDay').click();
  saving=false;
  const warnings=new Set(),min={};
  const r=e=>e.getBoundingClientRect(),seen=e=>e?.getClientRects().length>0&&r(e).width>0&&r(e).height>0;
  function outside(rect,container){return rect.left<container.left-1.5||rect.top<container.top-1.5||rect.right>container.right+1.5||rect.bottom>container.bottom+1.5}
  function overlap(a,b){return Math.min(a.right,b.right)-Math.max(a.left,b.left)>1.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1.5}
  let n=0;
  function checkTalk(){
    if(talkIndex===1)$('#talkBack').click();
    for(let line=0;line<2&&!$('#talkScene').hidden;line++){
      for(const a of document.getAnimations())if(a.effect.getComputedTiming().endTime<Infinity)a.finish();
      n++;
      const fail=why=>warnings.add([order.kind,order.confirmed?'改口':order.swapAgain?'换口味':'',line+1,why].join(' '));
      const page=r(board),box=r($('#bubble'));
      if(seen($('#counter'))||seen($('#docket'))||seen($('#friend'))||seen($('#cat')))fail('能碰到柜台');
      const major=all('#guestClose,#bubble,#name,#music,#choose');
      for(const [i,a] of major.entries()){
        if(!seen(a)||outside(r(a),page))fail(a.id+' 越界');
        for(const b of major.slice(i+1))if(overlap(r(a),r(b)))fail(a.id+' 与 '+b.id+' 相交')
      }
      const inside=all('#speaker,#words,#props>span,#talkBack,#talkGo').filter(seen);
      for(const [i,a] of inside.entries()){
        const rect=r(a),name=a.id||a.className;
        if(outside(rect,a.id==='speaker'?page:box))fail(name+' 越界');
        if(a.scrollWidth>a.clientWidth+2||a.scrollHeight>a.clientHeight+2)fail(name+' 文字越界');
        for(const b of inside.slice(i+1))if(overlap(rect,r(b)))fail(name+' 与 '+(b.id||b.className)+' 相交');
        if(a.tagName==='BUTTON'){
          if(!a.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)))fail(name+' 按钮被挡');
          min[name]=Math.min(min[name]||999,Math.round(Math.min(rect.width,rect.height)))
        }
      }
      if(!seen($('#talkGo'))||!!line!==seen($('#talkBack')))fail('前后按钮错误');
      $('#talkGo').click()
    }
    if(!$('#talkScene').hidden)throw Error('对话没有结束')
  }
  const check=()=>{
    checkTalk();
    // 对齐到动效结束时，避免把正在跨排移动的蛋糕当成原来那一排溢出。
    for(const anim of document.getAnimations())if(anim.effect.getComputedTiming().endTime<Infinity)anim.finish();
    n++;
    const tag=(order.confirmed?'amend':order.kind)+' '+phase+(pair?' '+pair:'');
    const fail=s=>warnings.add(tag+' '+s);
    const panels=all('#counter>section').filter(seen);
    if(panels.length!==1)fail('面板数 '+panels.length);
    const panel=panels[0],workspace=r(panel),page=r(board);
    const parts=all('#docket,#cat,#friend,#name,#music,#choose').concat(panel);
    if(page.right>innerWidth+1||page.bottom>innerHeight+1||page.left< -1||page.top< -1)fail('界面越界');
    for(const e of parts){
      if(outside(r(e),page))fail(e.id+' 越界');
      if(e!==panel&&overlap(r(e),workspace))fail(e.id+' 撞操作区')
    }
    const regions=['#buyer','#req','#trail','#question','#amount','#working','#calcNote','#buttons','#coach','#selectSign','#worktop','#boxes','#packFoot','#moneyHead','#moneyTray','#bank','.cashFoot','#counterSlip','#gifts','#receipt'];
    regions.push('#prepared','#station','#modelHead','.lane.watch','.lane.play','#modelFoot');
    const shown=regions.map(s=>$(s)).filter(seen);
    for(const [i,e] of shown.entries()){
      const rect=r(e);
      if(outside(rect,r(e.closest('#docket')||panel)))fail((e.id||e.className)+' 越界');
      for(const t of shown.slice(i+1))if(overlap(rect,r(t)))fail(e.id+' 与 '+t.id+' 相交')
    }
    for(const sel of ['#modelHead','#modelFoot','.lane','#labels','.parts','#counterSlip','#coach','#station','#prepared','.box','#sheet','#docket']){
      for(const holder of all(sel).filter(seen)){
        const siblings=[...holder.children].filter(seen);
        for(const [i,a] of siblings.entries()){
          if(outside(r(a),r(holder)))fail(sel+' / '+(a.id||a.className)+' 超出');
          for(const b of siblings.slice(i+1))if(overlap(r(a),r(b)))fail(sel+' / '+(a.id||a.className)+' 与 '+(b.id||b.className)+' 重叠')
        }
      }
    }
    for(const e of all('#counter button,#readTag,#counter input,#cat,#friend,#name,#music,#choose').filter(seen)){
      const rect=r(e),name=e.id||e.className||e.tagName;
      if(outside(rect,e.closest('#counter')?workspace:page))fail(name+' 按键越界');
      if(!e.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)))fail(name+' 被挡住');
      if(e.tagName==='BUTTON'&&e.scrollHeight>e.clientHeight+2)fail(name+' 文字溢出');
      if(['erase','checkAnswer','send','payOut','next','undo'].includes(e.id)||e.matches('.scoop,.five,[data-pair],[data-portion]')){
        const key=e.matches('[data-pair]')?'pair':e.matches('[data-portion]')?'portion':name;
        min[key]=Math.min(min[key]||999,Math.round(Math.min(rect.width,rect.height)))
      }
    }
    for(const e of all('#modelBoard,#modelHead,#modelTask,.lane,.rowCaption,.rack,#modelFoot,#modelNote,#labels,.haul,.keptOrder,.parts,#matCopy,#workMat,#wrapPanel,#prepared,#station,#seals,.batch,.matRow,#countOn,#counterSlip,#docket,#worktop,#packGoal,#packNote,.boxlabel,.meter,.tools,.box,#pickup,#till,#sheet,.stepLine,#working,#pairs,#amount,#pad,#receipt,#cashDesk,#moneyTray,#due,#bank,#gifts,#sold,#cashier,#trail,#question,.grid').filter(seen)){
      if(e.scrollHeight>e.clientHeight+3||e.scrollWidth>e.clientWidth+3)fail((e.id||e.className)+' 撑开 '+(e.scrollWidth-e.clientWidth)+'/'+(e.scrollHeight-e.clientHeight))
    }
  };
  const fill=n=>{String(n).split('').forEach(key);confirmMath()};
  shop.day=7;shop.slot=1;shop.seed=3;guest=6;
  for(const q of [
    {kind:'change',stock:[8,9],index:0,delta:-4,given:[null,null],total:13,model:true,pay:20},
    {kind:'change',stock:[5,8],index:1,delta:2,given:[null,null],total:15,model:true},
    {kind:'compare',given:[7,null],delta:3,total:17,model:true},
    {kind:'compare',given:[4,null],delta:-3,total:5,model:true},
    {kind:'pickup',stock:[9,8],take:9,total:17,given:[null,null],tagged:true},
    {kind:'collect',stock:[3,6],take:8,total:17,given:[null,null],tag:'heart',pay:20},
    {kind:'collect',stock:[0,8],take:8,total:16,given:[null,null],tag:'fish'},
    {kind:'add',given:[10,7,3],total:20},
    {kind:'missing',given:[9,7,null],total:19,pay:20},
    {kind:'missing',given:[9,null],total:17},
    {kind:'missing',given:[9,null],total:17,fillBox:true},
    {kind:'add',given:[7,9],total:16,pay:20,amend:[1,-3]},
    {kind:'compare',given:[7,null],delta:2,total:16,bill:true,inverse:true,pay:20},
    {kind:'compare',given:[7,null],delta:-2,total:12},
    {kind:'change',stock:[7,9],index:0,delta:-4,given:[null,null],total:12,pay:20,confirmed:true},
    {kind:'change',stock:[6,9],index:0,delta:3,given:[null,null],total:18},
    {kind:'pickup',stock:[9,8],take:9,total:17,given:[null,null]},
    {kind:'collect',stock:[4,4],take:9,total:17,given:[null,null],pay:20},
    {kind:'open',given:[null,null],total:14,swap:true,pay:20}
  ]){
    q.flavors=[2,6,8].slice(0,q.given.length);begin(q);showTalk();check();
    if(phase==='model'){
      hint();check();checkRow();check();setRow(0);checkRow();check();setRow(10);check();
      $('#toNumbers').click();check();$('#useHands').click();check();
      setRow(Bakery.reference(q)+q.delta);check();checkRow();check();
      if(q.kind==='change'){fill(99);check();fill(q.total);check()}
      begin(q);$('#toNumbers').click();check()
    }
    if(q.tag&&$('#useTicket')){
      fill(99);check();$('#useTicket').click();check();hint();check();hideCoach();
      fill(99);check();$('#changePair').click();$('#readTag').click();check();$('#changePair').click();check()
    }
    if(phase==='calc'){
      fill(99);check();hint();check();$('#demo').click();check();$('#try').click();check();
      if(!$('#matCopy').hidden){$('#matCopy').click();check();hideCoach()}
      if(pair&&!q.confirmed)choosePair('');
      if(choosing){chooseSign(q.delta>0?'+':'-');check()}
      if(!q.confirmed)for(const route of Bakery.paths(q)){
        choosePair(route.id);check();hint();$('#demo').click();$('#try').click();check();
        fill(route.value);check();hint();$('#demo').click();$('#try').click();check();fill(99);check()
      }
      fill(Bakery.result(q));check()
    }
    if(order!==q){hint();check();$('#demo').click();check();hideCoach();fill(Bakery.result(order));check()}
    if(phase==='wrap'){
      for(let i=0;i<2;i++){guest=i;buildWrapping();check()}
      $('#seals button').click();check();
      begin(q);if(phase==='model')$('#toNumbers').click();if(choosing)chooseSign(q.delta>0?'+':'-');
      fill(Bakery.result(q));$('#byHand').click();check();
      $('#reset').click();check();$('#byHand').click();check()
    }
    if(q.fillBox){
      $('[data-fill="10"]').click();check();send();check();
      $('#reset').click();hint();check();$('[data-fill="8"]').click();check()
    }
    else if(q.kind==='open'){
      const pick=(i,n)=>tray[i].querySelector('[data-portion="'+n+'"]').click();
      check();pick(1,1);check();pick(0,7);check();pick(1,7);check();send();check();
      hint();check();pick(1-order.more,order.moreBy);check();pick(order.more,8);check();pick(order.more,7+order.moreBy);check()
    }
    else if(q.kind==='pickup')counts=[2,6];
    else if(q.kind==='collect')counts=[0,0];
    else if(phase==='pack')counts=Bakery.targets(order,answer);
    if(phase==='pack'){draw();check();if(q.tagged)$('[data-tag]').click();else send()}
    if(phase==='wrap'){check();$('#seals button').click()}
    if(tender){
      check();hint();check();tender=[1];renderCoins();check();
      for(const n of [6,7,12,13,16]){tender=Array(n).fill(1);renderCoins();check()}
      tender=Array(order.pay-order.total).fill(1);renderCoins();check();payOut()
    }
    check()
  }
  return JSON.stringify({w:innerWidth,h:innerHeight,n,min,warnings:[...warnings]})
})()
