'use strict';
// 其他体验测试可直接走到柜台，逐句回看和中途离开另由客人点单测试覆盖。
module.exports=p=>async selector=>{
  await p.locator(selector).first().tap();
  if(!['#startDay','#next','#send','#checkAnswer','#shift'].includes(selector)&&!selector.startsWith('[data-sample='))return;
  for(let i=0;i<2&&await p.isVisible('#talkGo');i++){
    // 阅读后再点同一位置，避免故意触发连点保护。
    if(i||['#next','#send','#checkAnswer'].includes(selector))await p.waitForTimeout(240);
    await p.locator('#talkGo').tap()
  }
};
