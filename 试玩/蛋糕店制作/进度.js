'use strict';
// 首次打开时复制原版的店铺，保留旧版记录，方便原版继续读取。
const STORE='cake-shop-v2',BEFORE='cake-before-import-v2';
const OTHER='cake-other-shop-v2';
let storageOK=true,saving=false,queued=false,interrupted=false,unsavedFile=null;
// 再玩一天使用独立柜台。恢复时先保留原店，再进入练习；退出练习只留下换题次数。
let replayHome=null;
function progressData(){
  const allDesks=Object.fromEntries(desks);
  allDesks[mode]=currentDesk();
  const current={version:shop.edition===3?2:1,shop,mode,desks:allDesks,slips,music:state.music};
  return replayHome?{...replayHome,music:state.music,replay:current}:current
}
function noticeStorage(){
  const s=interrupted?'另一页有新进度。这里已暂停保存，请关闭重复窗口，再打开小店。':storageOK?'小店已自动保存。导出只包含当前店，换设备前请分别备份两家店。':'设备存储不可用或进度异常。请先导出进度，避免丢失。';
  $('#storageText').textContent=s;
  $('#name').classList.toggle('saveAlert',!storageOK||interrupted);
  $('#familyButton').classList.toggle('saveAlert',!storageOK||interrupted)
}
function remember(){
  if(LAB||!saving||interrupted)return;
  try{
    const next=progressData();
    if(!validSave(next,Bakery,ShopPlan))throw Error('进度未通过检查');
    const packed=JSON.stringify(next);
    if(localStorage.getItem(STORE)!==packed)localStorage.setItem(STORE,packed);
    storageOK=true
  }catch(error){storageOK=false;console.warn('本次未保存',error.message)}
  noticeStorage()
}
function rememberSoon(){
  if(!saving||queued)return;
  queued=true;
  queueMicrotask(()=>{queued=false;remember()})
}
function restore(data,requested=''){
  if(LAB&&data.version!==2)return;
  cancel11();cancelSlide();cancelDrag();clearFlights();
  saving=false;
  const {replay,...root}=data;
  replayHome=replay?root:null;
  if(replay){data=replay;requested=''}
  shop=data.shop;slips.splice(0,slips.length,...data.slips);desks.clear();
  Object.entries(data.desks).forEach(([k,v])=>desks.set(k,v));
  mode=data.mode;
  const current=desks.get(mode);
  desks.delete(mode);
  restoreDesk(current);
  if(requested&&requested!==mode&&requested!=='shop')switchMode(requested);
  saving=true
}
function startGame(){
  if(LAB){launchLab();return}
  $('#labEntry').hidden=false;
  $('#labEntry').onclick=()=>{
    remember();
    if(!storageOK||interrupted){openFamily();return}
    location.href=isPWA?'./try.html':'./市集选关试玩.html'
  }
  const requested=location.hash.slice(1);
  let snapshot=null,bad=false;
  try{
    let source=localStorage.getItem(STORE);
    if(source===null){
      const old=localStorage.getItem('cake-shop-v1');
      if(old!==null){
        // 备用店和撤回记录各自校验。损坏的备用记录不能阻止主店继续营业。
        for(const [key,dest] of [['cake-other-shop-v1',OTHER],['cake-before-import-v1',BEFORE]]){
          const raw=localStorage.getItem(key);
          if(!raw||localStorage.getItem(dest)!==null)continue;
          let previous;
          try{previous=JSON.parse(raw)}catch{continue}
          if(validSave(previous,Bakery,ShopPlan))localStorage.setItem(dest,raw)
        }
        source=old
      }
    }
    if(source){
      snapshot=JSON.parse(source);
      if(!validSave(snapshot,Bakery,ShopPlan)){bad=true;snapshot=null}
    }
  }catch{bad=true}
  if(snapshot)restore(snapshot,requested);
  else if(inShop())startVisit();else begin();
  if(bad){
    storageOK=false;
    // 保留无法识别的旧数据，直到家长主动导入。
    saving=false;noticeStorage()
  }else{saving=true;remember()}
  if(inShop()&&(shop.stage!=='active'||location.protocol==='https:' &&typeof navigator.serviceWorker!=='undefined'&&!navigator.serviceWorker.controller))openShop();
  if(bad)openFamily();
  else if(inShop()&&!replayHome&&shop.stage==='closing'&&shop.fair?.marks.length===16){
    pick11=shop.fair.at;freeFront11()
  }
  setupInstall()
}
function playDay(day){
  if(!replayHome){
    if(!shop.history.some(h=>h.day===day)||day<0||day>7)return;
    remember();
    if(!saving||interrupted||!storageOK){$(shopPanel.dataset.page==='diary'?'#stats':'#nextTip').textContent='原店还没有保存好，请先到家庭设置导出进度。';return}
    replayHome=JSON.parse(JSON.stringify(progressData()))
  }
  const home=replayHome.shop;
  home.rounds??=Array(8).fill(0);
  const round=++home.rounds[day];
  const next={...ShopPlan.fresh(home.seed),day,round,star:home.history.find(h=>h.day===day).star};
  const desk=firstDesk(next);
  restore({...replayHome,replay:{version:2,shop:next,desks:{shop:desk},mode:'shop',slips:[],music:state.music}});
  markMode();remember();showFront()
}
function leaveReplay(){
  if(!replayHome)return;
  const home=replayHome;
  restore(home);markMode();remember();showFront()
}
function openFamily(){
  if(LAB){labPicker();return}
  if(!shopPanel.open)openShop();
  navigateStore('family');
  noticeStorage();installText();
  $('#confirmImport').hidden=true;
  $('#familyTools').hidden=false;
  $('#shopChoice').hidden=true;
  $('#confirmShop').onclick=null;
  try{$('#swapShop').hidden=!localStorage.getItem(OTHER)}catch{$('#swapShop').hidden=true}
  unsavedFile=null;
  try{$('#rollback').hidden=!localStorage.getItem(BEFORE)}catch{$('#rollback').hidden=true}
}
function firstDesk(plan){
  if(Fair.is(plan))return {market:1,w:Journey.desk(plan),talk:0,money:null};
  const {guest,q}=ShopPlan.mission(plan,null);
  return {guest,order:q,talkIndex:0,queue:[],deck:[],counts:Bakery.start(q),answer:'',sign:'',
    historyStack:[],previous:[],pending:null,tender:null,done:false,choosing:q.kind==='compare',
    phase:Bakery.firstPhase(q),...(Bakery.firstPhase(q)==='model'?{row:Bakery.reference(q)}:{}),pair:q.showOld?'01':'',middle:q.showOld?Bakery.sum(q.stock):null}
}
function firstDay(){
  const fresh=ShopPlan.fresh();
  const desk=firstDesk(fresh);
  return {version:2,shop:fresh,desks:{shop:desk},mode:'shop',slips:[],music:state.music}
}
function shopSummary(s){
  const d=s.shop;
  if(Fair.is(d))return Fair.label(d.fair.at)+' · '+d.fair.marks.length+' 枚章';
  return (d.day<8?'第 '+(d.day+1)+' 天':'市集 '+(d.day-7))+' · '+ShopPlan.today(d).name+'，已接待 '+d.visits+' 次'+(d.exam?(d.exam.best===100?' · 完美通关':' · 最高 '+d.exam.best+' 分'):'')
}
function chooseShop(restart){
  const fail=message=>{openFamily();$('#storageText').textContent=message};
  if(!saving||interrupted)return fail('进度尚未同步。请先导出进度，关闭重复窗口再打开。');
  remember();
  if(!storageOK)return fail('当前进度保存失败，请先导出进度。');
  let old,other,target;
  try{
    old=localStorage.getItem(STORE);other=localStorage.getItem(OTHER);
    if(!old||old!==JSON.stringify(progressData()))throw Error();
    const previousShop=other?JSON.parse(other):null;
    if(other&&!validSave(previousShop,Bakery,ShopPlan))throw Error();
    target=restart?firstDay():previousShop;
    if(!validSave(target,Bakery,ShopPlan))throw Error();
    $('#choiceTitle').textContent=restart?'从第 1 天重新开始？':'切换到另一家小店？';
    $('#choiceText').textContent='当前小店 · '+shopSummary(progressData())+'。\n'+
      (restart?'新店从第一天开始。当前小店会保留，可从「切换小店」回来。'+
        (other?'\n已有两家店。继续会替换另一家店（'+shopSummary(previousShop)+'）。如需保留，请先切换过去导出。':''):
        '即将打开 · '+shopSummary(target)+'。\n当前小店也会保存，随时可以切回来。')
  }catch{return fail('无法读取小店进度。请先导出当前进度。')}
  $('#familyTools').hidden=true;
  $('#shopChoice').hidden=false;
  $('#confirmShop').textContent=restart?(other?'替换另一家店并重开':'从第 1 天开始'):'确认切换';
  $('#cancelShop').focus();
  $('#confirmShop').onclick=()=>{
    try{
      if(interrupted||localStorage.getItem(STORE)!==old||localStorage.getItem(OTHER)!==other)
        return fail('小店进度有变化，请关闭重复窗口后重新打开。');
      target.music=state.music;
      // 先保留本店，写入新店失败时还原备用位置。导入撤回使用独立的位置。
      localStorage.setItem(OTHER,old);
      try{localStorage.setItem(STORE,JSON.stringify(target))}
      catch(error){
        if(other===null)localStorage.removeItem(OTHER);else localStorage.setItem(OTHER,other);
        throw error
      }
    }catch{return fail('无法保存两家店。当前小店未更换，请先导出进度。')}
    $('#confirmShop').onclick=null;
    restore(target);markMode();remember();showFront()
  }
}
$('#restartShop').onclick=()=>chooseShop(true);
$('#swapShop').onclick=()=>chooseShop(false);
$('#cancelShop').onclick=openFamily;
$('#familyButton').onclick=openFamily;
$('#familyBack').onclick=showFront;
$('#exportSave').onclick=()=>{
  const data=progressData();
  if(!validSave(data,Bakery,ShopPlan)){$('#storageText').textContent='当前进度不完整，暂时不能导出。';return}
  const output=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  const a=document.createElement('a');
  const name=data.shop.fair?Fair.label(data.shop.fair.at):'第'+(data.shop.day+1)+'天';
  a.href=output;a.download='蛋糕店进度-'+name+'.save.json';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(output),30000);
  $('#storageText').textContent='请把进度文件存到“文件”里，留给下次恢复。'
};
$('#importSave').onclick=()=>{$('#restoreFile').value='';$('#restoreFile').click()};
function prepareImport(text){
  let candidate;
  try{candidate=JSON.parse(text)}catch{}
  if(!validSave(candidate,Bakery,ShopPlan)){
    $('#confirmImport').hidden=true;unsavedFile=null;
    $('#storageText').textContent='这份文件无法识别，原有进度没有改变。';return
  }
  unsavedFile=candidate;
  $('#confirmImport').hidden=false;
  $('#storageText').textContent=shopSummary(candidate)+'。将替换当前小店，可撤回一次。'
}
$('#restoreFile').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{prepareImport(file.size<=300000?await file.text():'')}catch{prepareImport('')}
};
$('#rollback').onclick=()=>{try{prepareImport(localStorage.getItem(BEFORE))}catch{prepareImport('')}};
$('#rejectImport').onclick=openFamily;
$('#acceptImport').onclick=()=>{
  if(LAB||!unsavedFile||interrupted)return;
  try{
    const old=localStorage.getItem(STORE);
    if(old)localStorage.setItem(BEFORE,old);
    localStorage.setItem(STORE,JSON.stringify(unsavedFile))
  }catch{$('#storageText').textContent='没有足够的存储空间，原进度不变。';return}
  interrupted=false;storageOK=true;
  if(typeof unsavedFile.music==='boolean'){state.music=unsavedFile.music;save();musicIcon();audio()}
  restore(unsavedFile);markMode();unsavedFile=null;remember();
  if(inShop())showFront();else shopPanel.close()
};
window.addEventListener('pagehide',remember);
document.addEventListener('visibilitychange',()=>{if(document.hidden)remember()});
window.addEventListener('storage',e=>{
  if(!LAB&&e.key===STORE&&saving&&e.newValue!==JSON.stringify(progressData())){
    interrupted=true;noticeStorage()
  }
});
