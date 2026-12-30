(()=>{
  const style=document.createElement('style');
  style.innerText='*,*::before,*::after{animation:none!important;transition:none!important}';
  document.head.appendChild(style);
  if(LAB)return JSON.stringify(measure11());
  const warnings=[];
  try{
    let j=0;
    while((shop.fair?.marks?.length!==16||shop.stage!=='closing')&&j++<500)playStep11({gift:1});
    if(shop.visits!==92||shop.sales!==1813||shop.delivered!==2060||shop.fair.marks.length!==16)warnings.push('四轮结算异常');
    const raw=JSON.stringify(progressData());
    if(!validSave(JSON.parse(raw),Bakery,ShopPlan))warnings.push('存档校验失败');
    return JSON.stringify({visits:shop.visits,sales:shop.sales,delivered:shop.delivered,marks:shop.fair.marks.length,storageOK,warnings})
  }catch(e){return JSON.stringify({warnings:[e.message,shop.day+' '+shop.slot,e.stack?.slice(0,500)]})}
})()
