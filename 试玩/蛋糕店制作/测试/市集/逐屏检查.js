function measure11(){
  const warnings=[],min={},seen={},shorts={},pages={};
  const tap=b=>{if(!b)throw Error('操作不存在');b.click()};
  const act=(s,n)=>tap($('[data-act="'+s+'"]'+(n==null?'':'[data-v="'+n+'"]')));
  const check=()=>{
    const tag=shopPanel.open?'menu':talkIndex!==-1?'talk':atFair()?counter11.screen:phase;
    const loc=[shop.fair?.run?'再':'首',shop.day,shop.slot,tag].join('/');
    pages[tag]=(pages[tag]||0)+1;
    const root=shopPanel.open?shopPanel:talkIndex!==-1?talkScene:board;
    const warn=(detail,kind)=>{const id=tag+'/'+kind;if(!seen[id]){warnings.push(loc+' '+detail);seen[id]=1}};
    for(const el of root.querySelectorAll('button:not(:disabled),a[href]')){
      if(!el.offsetWidth||!el.offsetHeight)continue;
      const rect=el.getBoundingClientRect(),name=el.dataset.act||el.dataset.go||el.id||el.className;
      const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
      if(shopPanel.open&&(rect.y<shopPanel.getBoundingClientRect().top||rect.bottom>shopPanel.getBoundingClientRect().bottom))continue;
      if(!el.contains(document.elementFromPoint(x,y)))warn(name+' 的中心被遮挡',name+'hit');
      if(el.closest('#stall')&&rect.width>=2&&rect.height>=2){
        const bound=stall.getBoundingClientRect();
        if(Math.min(rect.left-bound.left,rect.top-bound.top,bound.right-rect.right,bound.bottom-rect.bottom)<-2)warn(name+' 超出操作台',name+'crop');
        const size=Math.round(Math.min(rect.width,rect.height));
        min[name]=Math.min(min[name]||1000,size);
        if(size<48)shorts[name]=Math.min(size,shorts[name]||1000)
      }
    }
    if(talkIndex!==-1&&!shopPanel.open)for(const el of [$('#props'),$('#words')]){
      const a=el.getBoundingClientRect(),b=$('#bubble').getBoundingClientRect(),btn=$('#talkGo').getBoundingClientRect();
      if(a.left<b.left-2||a.right>b.right+2||a.bottom>btn.top+2)warn(el.id+' 对话过界',el.id)
    }
    if(!shopPanel.open&&atFair()){
      const t=fairOrder(),w=counter11;
      const area=talkIndex>=0?$('#props'):$('#req');
      const badge=area.querySelector('.tenKey11');
      const isBox=!!t.unitBox||t.k==='pack'||t.tags.some(row=>row[2]==='盒');
      if((talkIndex>=0||!['sold','cash'].includes(w.screen))&&isBox){
        if(!badge||badge.querySelectorAll('.pic').length!==10||!badge.textContent.includes('1 盒＝10 个'))warn('缺少十个装图签','ten');
        else if([...badge.querySelectorAll('.pic')].some(icon=>!icon.offsetWidth||!icon.offsetHeight))warn('十个装有空图','missing')
      }else if(badge)warn('十个装图签串到了别处','oldBadge');
      if(talkIndex===-1&&w.screen==='divide'&&['share','move'].includes(t.k)){
        const trays=[...root.querySelectorAll('.serving11')];
        if(trays.length!==2)warn('应有两个托盘','missingTrays');
        for(const [side,b] of trays.entries()){
          const cakes=Array.from(b.querySelectorAll('.pic')),count=side?t.a+t.b-w.left:w.left;
          const parent=b.getBoundingClientRect();
          if(cakes.length!==count||!b.textContent.includes(count+' 个'))warn('蛋糕与桌签不一致','cakeNumber');
          let previous;
          for(const cake of cakes){
            const box=cake.getBoundingClientRect();
            if(box.width<5||box.height<5||box.left<parent.left-1||box.right>parent.right+1||box.top<parent.top-1||box.bottom>parent.bottom+1)warn('蛋糕没有完整显示','cakeClip');
            if(previous&&box.x<previous.right-1&&box.top<previous.bottom-1)warn('蛋糕叠在一起','overlap');
            previous=box
          }
        }
      }
    }
    if(!shopPanel.open&&talkIndex===-1){
      for(const el of root.querySelectorAll('#docket,#req,#buyer,#stall,.traySide,.billSide,.mathSide,.matDesk,.askSide,.pairDesk,.tablePair11,.serving11,.tableSurface11,.board11,.takeBoard,.boxDisplay,.step11,.problem11,.team11')){
        if(!el.offsetWidth)continue;
        if(el.scrollWidth>el.clientWidth+4||el.scrollHeight>el.clientHeight+4)
          warn((el.id||el.className)+' 溢出 '+(el.scrollWidth-el.clientWidth)+'×'+(el.scrollHeight-el.clientHeight),el.id||el.className)
      }
    }
  };
  if(!LAB)throw Error('仅用于选关试玩');
  check();
  labRuns11.fill(0);
  for(let r=0;r<2;r++){
    labPage=r?'remix':'route';
    for(let at=0;at<16;at++){
      labSelect(at,false);
      for(let loop=0;loop<65&&!shopPanel.open;loop++){
        check();
        if(talkIndex>=0){tap(talkGo);continue}
        const t=fairOrder(),w=counter11;
        if(w.screen==='math'&&t.k!=='chain'){
          act('showMat');check();
          if(t.op==='−'&&t.a>=10){
            act('unbox');check();if($('[data-act=closeBox]'))act('closeBox')
          }
          if($('[data-act=putTogether]')){act('putTogether');check()}
          act('brain')
        }
        if(w.screen==='divide'&&!r&&(t.k==='share'||t.k==='move')){
          const origin=w.left;
          for(let j=0;j<origin;j++)act('passCake',0);
          check();
          for(let j=0;j<t.a+t.b;j++){act('passCake',1);check()}
          if(w.left!==t.a+t.b)throw Error('从空盘向另一边移动的个数不对');
          for(let j=t.a+t.b;j>origin;j--)act('passCake',0);
          if(w.left!==origin)throw Error('原来两桌的个数没有恢复')
        }
        if(w.screen==='cash'){
          act('askCash');check();act('askCash');
          for(let hint=0;hint<4;hint++){tap($('#cat'));check()}
        }
        playStep11({path:r?2:0,gift:r,keepTalk:true})
      }
      check();labPicker()
    }
  }
  return {size:[innerWidth,innerHeight],pages,shorts,warnings}
}
