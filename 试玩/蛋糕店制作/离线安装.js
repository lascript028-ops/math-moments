'use strict';
const isPWA=@@WEBAPP@@,gameVersion='@@VERSION@@';
const onlinePreview=location.hostname.endsWith('.github.io');
let reg,offlineLabel='准备中',detail='',updating=false,waiting=null,lastCheck=0;
function installText(){
  const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
  const title='猫咪蛋糕店  v'+gameVersion+'  ·  '+offlineLabel;
  const available=isPWA&&window.isSecureContext&&!!navigator.serviceWorker;
  const tip=isPWA&&!available?'进度只保存在这台设备的当前地址。':isPWA?(standalone?'显示「可离线」后就可以断网玩。更新时请先联网。':'iPad 请用 Safari 分享到主屏幕。添加后，保持联网，从新图标再打开一次。'):'这是单文件版。iPad 可从公开网址或家庭网址安装。';
  $('#homeText').textContent=title+'\n'+(detail?(onlinePreview?detail.replaceAll('家庭 Wi-Fi','网络').replaceAll('家庭服务器','游戏网站').replaceAll('家庭版本','游戏版本').replaceAll('打开 Mac 上的家庭服务后',''):detail)+'\n':'')+tip;
  $('#netMark').textContent=isPWA?offlineLabel:'';
  $('#checkUpdate').hidden=!available;
  $('#checkUpdate').textContent=waiting?'保存并更新':'检查更新'
}
function workerMessage(worker,type){
  return new Promise((resolve,reject)=>{
    const channel=new MessageChannel();
    const timer=setTimeout(()=>{channel.port1.close();reject(Error('响应超时'))},8500);
    channel.port1.onmessage=e=>{
      clearTimeout(timer);channel.port1.close();resolve(e.data)
    };
    worker.postMessage(type,[channel.port2])
  })
}
async function verifyOffline(repair=false){
  const control=navigator.serviceWorker?.controller;
  if(!control)return false;
  try{
    let r=await workerMessage(control,'STATUS');
    if(!r.ready&&repair&&await workerMessage(control,'REPAIR'))r=await workerMessage(control,'STATUS');
    offlineLabel=r.ready?'可离线':'未备齐';
    if(!r.ready)detail='保持家庭服务器开启，点检查更新补齐资源。';
    else if(r.version!==gameVersion)detail='已有新版，退出再打开即可使用。';
    installText();return r.ready
  }catch{return false}
}
function announce(worker){
  if(!worker||!navigator.serviceWorker.controller||worker===navigator.serviceWorker.controller)return;
  waiting=worker;
  detail='新版已备好。可以现在保存并更新，也可以稍后再用。';
  $('#updateText').textContent='小店有新版，已保留进度';
  $('#updateHint').hidden=false;
  installText()
}
function observe(worker){
  if(!worker)return;
  worker.addEventListener('statechange',()=>{
    if(worker.state==='installed'&&navigator.serviceWorker.controller)announce(worker);
    if(worker.state==='activated'){detail='';verifyOffline()}
    if(worker.state==='redundant'&&offlineLabel!=='可离线'){
      offlineLabel='未备齐';detail='离线资源下载中断，请联网后点检查更新。';installText()
    }
  })
}
async function checkInstall(manual=false){
  if(!isPWA||!navigator.serviceWorker||!window.isSecureContext)return;
  lastCheck=Date.now();
  if(manual){detail='正在检查家庭版本…';installText()}
  const had=await verifyOffline();
  try{
    if(!reg){
      reg=await navigator.serviceWorker.getRegistration('./');
      if(!reg||reg.scope!==new URL('./',location.href).href)reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
      reg.addEventListener('updatefound',()=>observe(reg.installing));
      observe(reg.installing);
      navigator.serviceWorker.ready.then(async ready=>{
        if(ready.active)await verifyOffline(true);
        if(ready.waiting)announce(ready.waiting)
      })
    }
    if(reg.waiting){announce(reg.waiting);return}
    if(reg.active&&!reg.installing&&navigator.onLine){
      await reg.update();
      if(manual&&!reg.installing&&!reg.waiting){
        detail='已经是当前家庭版本。';await verifyOffline(true)
      }
    }else if(!navigator.onLine&&manual)detail='当前离线，联网后再检查更新。'
  }catch{
    if(!had&&!(await verifyOffline()))offlineLabel='未备齐';
    if(manual||offlineLabel!=='可离线')detail=had?'暂时连不到家庭服务器，可以继续玩。':'请连上家庭 Wi-Fi，打开 Mac 上的家庭服务后重试。'
  }finally{installText()}
}
function applyUpdate(){
  if(!waiting||updating)return;
  remember();
  if(!storageOK||interrupted){
    detail='请先导出进度，并关闭重复窗口。';installText();return
  }
  updating=true;
  $('#updateHint').hidden=true;
  waiting.postMessage('APPLY')
}
function setupInstall(){
  if(!isPWA){offlineLabel='单文件';installText();return}
  if(!navigator.serviceWorker||!window.isSecureContext){
    offlineLabel='未就绪';detail='请使用支持离线安装的 HTTPS 网址。';installText();return
  }
  installText();
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(updating){remember();location.reload();return}
    waiting=null;$('#updateHint').hidden=true;detail='';verifyOffline()
  });
  $('#upgrade').onclick=applyUpdate;
  $('#later').onclick=()=>$('#updateHint').hidden=true;
  $('#checkUpdate').onclick=()=>waiting?applyUpdate():checkInstall(true);
  window.addEventListener('online',()=>checkInstall());
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&Date.now()-lastCheck>60000)checkInstall()
  });
  checkInstall()
}
