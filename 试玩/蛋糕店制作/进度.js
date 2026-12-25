'use strict';
const STORE='cake-shop-v1',BEFORE='cake-before-import-v1';
let storageOK=true,saving=false,queued=false,interrupted=false,unsavedFile=null;
function progressData(){
  const allDesks=Object.fromEntries(desks);
  allDesks[mode]=currentDesk();
  return {version:1,shop,mode,desks:allDesks,slips,music:state.music}
}
function noticeStorage(){
  const s=interrupted?'另一页有新进度。这里已暂停保存，请关闭重复窗口，再打开小店。':storageOK?'已自动保存在这台设备。换设备、清理网站数据或移除应用前，请先导出。':'设备存储不可用或进度异常。请先导出进度，避免丢失。';
  $('#storageText').textContent=s;
  $('#name').classList.toggle('saveAlert',!storageOK||interrupted);
  $('#familyButton').classList.toggle('saveAlert',!storageOK||interrupted)
}
function remember(){
  if(!saving||interrupted)return;
  try{
    const next=progressData();
    if(!validSave(next,Bakery,ShopPlan))throw Error('进度未通过检查');
    const packed=JSON.stringify(next);
    if(localStorage.getItem(STORE)!==packed)localStorage.setItem(STORE,packed);
    storageOK=true
  }catch{storageOK=false}
  noticeStorage()
}
function rememberSoon(){
  if(!saving||queued)return;
  queued=true;
  queueMicrotask(()=>{queued=false;remember()})
}
function restore(data,requested=''){
  saving=false;
  shop=data.shop;slips.splice(0,slips.length,...data.slips);desks.clear();
  Object.entries(data.desks).forEach(([k,v])=>desks.set(k,v));
  mode=data.mode;
  const current=desks.get(mode);
  desks.delete(mode);
  restoreDesk(current);
  if(requested&&requested!==mode)switchMode(requested);
  saving=true
}
function startGame(){
  const requested=location.hash.slice(1);
  let snapshot=null,bad=false;
  try{
    const source=localStorage.getItem(STORE);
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
  if(inShop()&&(shop.stage!=='active'||location.protocol==='https:'&&typeof navigator.serviceWorker!=='undefined'&&!navigator.serviceWorker.controller))openShop();
  if(bad)openFamily();
  setupInstall()
}
function openFamily(){
  if(!shopPanel.open)openShop();
  navigateStore('family');
  noticeStorage();installText();
  $('#confirmImport').hidden=true;
  unsavedFile=null;
  try{$('#rollback').hidden=!localStorage.getItem(BEFORE)}catch{$('#rollback').hidden=true}
}
$('#familyButton').onclick=openFamily;
$('#familyBack').onclick=showFront;
$('#exportSave').onclick=()=>{
  const data=progressData();
  if(!validSave(data,Bakery,ShopPlan)){$('#storageText').textContent='当前进度不完整，暂时不能导出。';return}
  const output=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  const a=document.createElement('a');
  a.href=output;a.download='蛋糕店进度-第'+(shop.day+1)+'天.save.json';document.body.append(a);a.click();a.remove();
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
  $('#storageText').textContent='文件里是第 '+(candidate.shop.day+1)+' 天，共接待 '+candidate.shop.visits+' 次。要替换本机进度吗？可撤回一次。'
}
$('#restoreFile').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{prepareImport(file.size<=300000?await file.text():'')}catch{prepareImport('')}
};
$('#rollback').onclick=()=>{try{prepareImport(localStorage.getItem(BEFORE))}catch{prepareImport('')}};
$('#rejectImport').onclick=openFamily;
$('#acceptImport').onclick=()=>{
  if(!unsavedFile)return;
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
  if(e.key===STORE&&saving&&e.newValue!==JSON.stringify(progressData())){
    interrupted=true;noticeStorage()
  }
});
