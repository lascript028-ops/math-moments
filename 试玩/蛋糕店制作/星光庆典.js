'use strict';
const demoEnding=false;
let trialMark;
// 在点击前准备本地地址，下载或在新的 PDF 查看器中打开都不会离开当前柜台。
function readyPaper(){
  const a=$('#getPaper');
  if(a.hasAttribute('href'))return;
  const source=$('#paperData').textContent;
  try{
    const bytes=Uint8Array.from(atob(source),c=>c.charCodeAt(0));
    a.href=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
  }catch{a.href='data:application/pdf;base64,'+source}
}
const scoreField=$('#testScore');
const latestExam=()=>demoEnding?trialMark:shop.exam;
const canEnter=()=>demoEnding||!replayHome&&ShopPlan.completed(shop);
const directFinish=()=>!demoEnding&&shop.day===7&&shop.stage==='closing'&&canEnter();
function setPrizeEntry(open){
  $('#scoreEntry').hidden=!open;
  $('#notice').hidden=open;
  $('#shopNav').hidden=open||shopPanel.dataset.page!=='front'
}
function awardOnFront(final){
  const enabled=canEnter()&&!demoEnding;
  $('#seePrize').hidden=!enabled||final;
  $('#seePrize').innerHTML=stickerPic('star')+(shop.exam?.best===100?'完美通关':'通关试卷')+' ›';
  $('#front').classList.remove('celebrating','perfect');
  $('#ceremony').hidden=$('#examCard').hidden=$('#prizeBack').hidden=true;
  $('#awning').hidden=$('#nextTip').hidden=$('#visits').hidden=$('#startButtons').hidden=false;
  setPrizeEntry(false);$('#burst').replaceChildren();
  if(enabled&&final)showPrize()
}
function showPrize(submitted=false){
  if(!canEnter())return;
  const exam=latestExam(),perfect=exam?.best===100,review=!directFinish();
  shopPanel.dataset.page=review?'prize':'front';
  setPrizeEntry(false);
  $('#front').classList.add('celebrating');
  $('#front').classList.toggle('perfect',perfect);
  $('#ceremony').hidden=$('#examCard').hidden=false;
  readyPaper();
  $('#seePrize').hidden=$('#awning').hidden=$('#visits').hidden=true;
  $('#prizeBack').hidden=!review;
  $('#prizeBack').textContent=demoEnding?'回到试玩':'回到店里';
  $('#nextTip').hidden=$('#startButtons').hidden=review;
  $('#dayHeading').textContent=demoEnding?'通关试玩 · 不保存分数':review?'星光庆典 · 八天回顾':'第 8 天 · 收店庆典';
  $('#awardName').textContent=perfect?'完美通关':'金爪小店长';
  $('#goldScore').hidden=!perfect;
  $('#goldCrown').toggleAttribute('hidden',!perfect);
  $('#honor').setAttribute('aria-label',perfect?'满分奖章，点一下放烟花':'金爪奖章，点一下放烟花');
  $('#headline').textContent=perfect?'满分小店长！':'八天通关啦！';
  const cakes=shop.history.slice(0,8).reduce((n,r)=>n+r.count,0);
  const visits=ShopPlan.tasks.reduce((n,t)=>n+t.list.length,0);
  $('#brief').textContent=demoEnding?'粥粥和朋友们来给你庆祝啦！':'接待了 '+visits+' 次，送出 '+cakes+' 个蛋糕。';
  $('#examTitle').textContent=!exam?'小店长通关卷':exam.last===exam.best?'通关卷 · '+exam.last+' 分':'这次 '+exam.last+' 分 · 最高 '+exam.best+' 分';
  $('#examText').textContent=perfect?'「完美通关」称号是你的啦！':exam?'错题再试试，满分就能完美通关！':'考到 100 分，就能完美通关！';
  $('#enterScore').textContent=perfect?'再交一次':exam?'交新分数':'交分数';
  $('#enterScore').classList.toggle('action',!perfect);
  if(!review)$('#nextTip').textContent='选个招牌，去「'+ShopPlan.today({...shop,day:8}).name+'」';
  $('#examAlert').hidden=demoEnding||storageOK&&!interrupted;
  $('#examAlert').textContent=interrupted?'另一页有新进度。请在那一页提交。':'还没存好，请到家庭设置导出进度。';
  shopPanel.scrollTop=0;
  $('#headline').tabIndex=-1;$('#headline').focus({preventScroll:true});
  if(submitted&&exam.last!==100){
    animateCue($('#examTitle'),[{transform:'scale(.94)'},{transform:'scale(1.08)'},{transform:'none'}],350);
    counterSound('step')
  }else celebrate(submitted)
}
function leavePrize(){
  if(demoEnding){shopPanel.close();samples();return}
  showFront()
}
function backToPrize(){
  scoreField.value='';showPrize()
}
function scoreReady(){
  const raw=scoreField.value.trim().replace(/[０-９]/g,d=>String(d.charCodeAt(0)-65296));
  return /^(?:0|[1-9][0-9]?|100)$/.test(raw)?Number(raw):null
}
function updateHint(problem=false){
  const invalid=scoreReady()===null&&(problem||scoreField.value!=='');
  scoreField.setAttribute('aria-invalid',String(invalid));
  $('#scoreHint').classList.toggle('invalid',invalid);
  $('#scoreHint').textContent=invalid?'请填 0 到 100 的整数。':'批改好，再照着试卷填。'
}
function editScore(){
  $('#writeScore').hidden=false;$('#checkScore').hidden=true;
  updateHint();scoreField.focus({preventScroll:true});scoreField.select()
}
function recordExam(n){
  if(!canEnter()||shopPanel.dataset.page!=='score'||!shopPanel.open||n!==scoreReady()||!Number.isInteger(n)||n<0||n>100)return;
  if(n===100&&$('#checkScore').hidden)return;
  if(!demoEnding&&interrupted){showPrize();return}
  const score={last:n,best:Math.max(n,latestExam()?.best??0)};
  if(demoEnding)trialMark=score;
  else {shop.exam=score;remember()}
  scoreField.value='';
  showPrize(true)
}
$('#enterScore').onclick=()=>{
  if(!canEnter()||!demoEnding&&interrupted){showPrize();return}
  shopPanel.dataset.page='score';
  setPrizeEntry(true);scoreField.value='';editScore();shopPanel.scrollTop=0
};
$('#scoreKeys').innerHTML=[1,2,3,4,5,6,7,8,9,'清空',0,'退格'].map(k=>'<button type="button" data-score="'+k+'">'+k+'</button>').join('');
$('#scoreKeys').onclick=e=>{
  const key=e.target.closest('button')?.dataset.score;
  if(!key)return;
  if(key==='清空')scoreField.value='';
  else if(key==='退格')scoreField.value=scoreField.value.slice(0,-1);
  else scoreField.value=(scoreReady()===0||scoreReady()===null?'':scoreField.value)+key;
  updateHint()
};
scoreField.oninput=()=>updateHint();
scoreField.onkeydown=e=>{if(e.key==='Enter'&&e.repeat)e.preventDefault()};
$('#scoreEntry').onsubmit=e=>{
  e.preventDefault();if($('#writeScore').hidden)return;
  const n=scoreReady();
  if(n===null){updateHint(true);scoreField.focus({preventScroll:true});scoreField.select();return}
  if(n===100){
    $('#writeScore').hidden=true;$('#checkScore').hidden=false;
    $('#editScore').focus({preventScroll:true});return
  }
  recordExam(n)
};
$('#acceptScore').onclick=()=>recordExam(100);
$('#editScore').onclick=()=>{scoreField.value='';editScore()};
$('#cancelScore').onclick=backToPrize;
$('#prizeBack').onclick=leavePrize;
$('#seePrize').onclick=()=>showPrize();
$('#honor').onclick=()=>celebrate(true);
$('#bulbs').innerHTML=Array.from({length:18},(_,i)=>{
  const x=11+i*22.2,u=i<9?x/200:(x-200)/200;
  const y=(i<9?24:19)*(1-u)**2+200*u*(1-u)+(i<9?19:24)*u**2;
  return '<g transform="translate('+x+' '+y+')"><path d="M0 0v9" stroke="#683222" stroke-width="2"/><circle cy="11" r="4.5" fill="'+['#fff5a1','#ff9883','#a4ffe1'][i%3]+'"/></g>'
}).join('');
function celebrate(sound){
  const box=$('#burst');box.replaceChildren();
  if(sound)counterSound(latestExam()?.best===100?'award':'seal');
  if(quiet.matches||!box.animate)return;
  if(latestExam()?.best===100){
    animateCue($('#goldCrown'),[{transform:'translateY(-115%) rotate(-12deg)',opacity:0},{transform:'translateY(9%) rotate(3deg)',opacity:1,offset:.68},{transform:'none'}],520,110);
    animateCue($('#awardName'),[{opacity:0},{opacity:0,offset:.32},{opacity:1}],570)
  }
  animateCue($('#honor svg'),[{transform:'scale(.42) rotate(-16deg)'},{transform:'scale(1.14) rotate(6deg)',offset:.61},{transform:'none'}],530,110);
  for(const [x,y,delay] of [[18,24,100],[80,29,360],[54,15,610]]){
    for(let i=0;i<16;i++){
      const t=i*Math.PI/8,dist=box.clientWidth*(i%2 ? .113 : .164);
      const dot=document.createElement('i');
      dot.style.cssText='left:'+x+'%;top:'+y+'%;background:'+['#fff5a5','#ff9a86','#99ffe1','#ffe182'][i%4];
      box.append(dot);
      const pos=r=>'rotate('+t+'rad) translateX('+r+'px)';
      const a=dot.animate([{transform:pos(0),opacity:0},{transform:pos(dist*.75),opacity:1,offset:.39},{transform:pos(dist)+' scale(.4)',opacity:0}],{duration:850,delay,fill:'backwards',easing:'ease-out'});
      a.onfinish=()=>dot.remove()
    }
  }
}
