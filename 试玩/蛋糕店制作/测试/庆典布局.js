(()=>{
  // 从真实的第八天收店状态开始。在隔离的浏览器存档里覆盖两种称号和全部交卷步骤。
  const warnings=[],sizes={},seen=e=>e.getBoundingClientRect().width>0,measure=e=>e.getBoundingClientRect();
  if(!directFinish())throw Error('请先完成第八天的收店');
  const checks=label=>{
    for(const a of document.getAnimations())if(a.effect?.getComputedTiming().endTime<Infinity)a.finish();
    const dialog=measure(shopPanel),fail=why=>warnings.push(label+' '+why);
    if(shopPanel.scrollHeight>shopPanel.clientHeight+1||shopPanel.scrollWidth>shopPanel.clientWidth+1)fail('需滚动 '+(shopPanel.scrollHeight-shopPanel.clientHeight));
    if(dialog.x<0||dialog.y<0||dialog.bottom>innerHeight+1||dialog.right>innerWidth+1)fail('通关画面越界');
    for(const b of all('#front button,#front a,input#testScore,#shopNav button,#headline,#brief,#examText,#examTitle,#awardName,#scoreHint').filter(seen)){
      const r=measure(b),name=b.id||b.dataset.score||b.dataset.star;
      if(b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2)fail(name+' 文字越界');
      if(r.top<dialog.top-1||r.bottom>dialog.bottom+1||r.left<dialog.left-1||r.right>dialog.right+1)fail(name+' 超出对话框');
      if(!b.matches('button,a,input'))continue;
      if(!b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))fail(name+' 被遮挡');
      if(b.matches('#enterScore,#getPaper,#submitScore,#acceptScore,#honor,[data-score="5"]')){
        sizes[name]=Math.round(Math.min(r.width,r.height));
        if(sizes[name]<29)fail(name+' 触控范围小 '+sizes[name])
      }
    }
  };
  checks('通关');
  if(!$('#getPaper').href.startsWith('blob:'))warnings.push('缺少本地试卷');
  const hit=s=>$(s).click();
  hit('#enterScore');checks('填分');
  hit('#submitScore');checks('空白');
  hit('[data-score="9"]');hit('[data-score="5"]');hit('#submitScore');checks('95 分');
  hit('#enterScore');hit('[data-score="1"]');hit('[data-score="0"]');hit('[data-score="0"]');
  hit('#submitScore');checks('核对');hit('#acceptScore');checks('满分');
  if(!shop.exam||shop.exam.best!==100||!seen($('#goldCrown'))||$('#awardName').innerText!=='完美通关')warnings.push('未解锁称号');
  hit('#enterScore');hit('[data-score="9"]');hit('[data-score="9"]');hit('#submitScore');checks('再交');
  hit('[data-star]');hit('#seePrize');checks('市集回看');hit('#prizeBack');
  if(shop.day!==8||shop.stage!=='opening'||shop.exam?.last!==99||shop.exam?.best!==100)warnings.push('成绩与进度不符');
  return JSON.stringify({w:innerWidth,h:innerHeight,sizes,warnings})
})()
