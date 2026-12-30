'use strict';
// 在独立的浏览器环境中从旧版网站更新，两个版本共用同一临时回环地址。
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const {chromium}=require('playwright');
const old=process.argv[2]||path.resolve(__dirname,'../../../保留版/15-v1.0.3-金爪小店长正式版/家庭应用');
const next=process.argv[3]||path.resolve(__dirname,'../../../家庭应用');
const read=dir=>Object.fromEntries(fs.readdirSync(dir).filter(n=>/^[\w.-]+\.(js|webmanifest|html|png|webp)$/.test(n)).map(n=>[n,fs.readFileSync(path.join(dir,n))]));
const before=read(old),after=read(next);
assert.equal(before['manifest.webmanifest'].toString(),after['manifest.webmanifest'].toString());
const stories=fs.readFileSync(path.join(__dirname,'../营业操作.js'),'utf8');
let live=before;
const app=http.createServer((req,res)=>{
  const name=req.url.slice('/math-moments/'.length)||'index.html';
  if(!req.url.startsWith('/math-moments/')||!Object.hasOwn(live,name)){res.writeHead(404);res.end();return}
  const type={html:'text/html; charset=utf-8',js:'text/javascript',webmanifest:'application/manifest+json',png:'image/png',webp:'image/webp'}[name.split('.').pop()];
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(live[name])
});
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 try{
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+app.address().port+'/math-moments/';
  const ctx=await b.newContext({hasTouch:true,isMobile:true,viewport:{width:1024,height:768},reducedMotion:'reduce'});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(14000);
  p.on('pageerror',e=>errors.push(String(e)));
  const ready=async v=>{
    await p.waitForFunction(()=>navigator.serviceWorker?.controller&&offlineLabel==='可离线');
    const r=await p.evaluate(()=>workerMessage(navigator.serviceWorker.controller,'STATUS'));
    assert.deepEqual([r.version,r.ready,await p.evaluate(()=>storageOK&&gameVersion)],[v,true,v])
  };
  await p.goto(origin);await ready('1.0.3');
  const saved=await p.evaluate(action=>{
    for(let n=0;n<300&&!directFinish();n++)eval(action);
    if(shop.visits!==28||!directFinish())throw Error('未到第八天收店');
    shop.exam={best:100,last:100};remember();
    const old=localStorage.getItem(STORE);
    localStorage.setItem(OTHER,old);localStorage.setItem(BEFORE,old);return old
  },stories);
  live={...after,'places.webp':Buffer.from('incomplete')};
  const state=await p.evaluate(async()=>{
    const r=await navigator.serviceWorker.ready;
    return new Promise(resolve=>{
      const stop=setTimeout(()=>resolve('timeout'),15000);
      r.addEventListener('updatefound',()=>{
        const w=r.installing;
        w.addEventListener('statechange',()=>{if(['redundant','installed'].includes(w.state)){clearTimeout(stop);resolve(w.state)}})
      },{once:true});r.update().catch(()=>resolve('failed'))
    })
  });
  assert.equal(state,'redundant');
  await ctx.setOffline(true);await p.reload();await ready('1.0.3');
  assert.equal(await p.evaluate(()=>JSON.stringify(progressData())),saved);
  console.log('新版文件不全时保留旧版缓存与第八天进度。');
  live=after;
  await ctx.setOffline(false);
  await p.evaluate(()=>checkInstall(true));
  await p.waitForFunction(()=>waiting?.state==='installed');
  // 庆典仍在前景，从庆典下方的家庭设置进入更新。
  await p.locator('#familyButton').tap();
  await p.waitForFunction(()=>$('#checkUpdate').innerText==='保存并更新');
  await Promise.all([p.waitForEvent('load'),p.locator('#checkUpdate').tap()]);
  await ready('1.1.0');
  const migrated=await p.evaluate(()=>[JSON.stringify(progressData()),...['cake-shop-v1','cake-other-shop-v1','cake-before-import-v1',STORE,OTHER,BEFORE].map(k=>localStorage.getItem(k))]);
  assert(migrated.every(v=>v===saved),'主店、备用店、撤回记录或原版记录不一致');
  await ctx.setOffline(true);await p.reload();await ready('1.1.0');
  const info=await p.evaluate(async()=>{
    const keys=await caches.keys();
    return [keys.length,(await (await caches.open(keys[0])).keys()).length,shop.exam.best,shop.visits]
  });
  assert.deepEqual(info,[1,14,100,28]);
  await p.locator('[data-star]').first().tap();
  await p.locator('[data-go=resume]').tap();
  for(let line=0;line<3&&await p.locator('#talkGo').isVisible();line++){
    await p.locator('#talkGo').tap();await p.waitForTimeout(260)
  }
  await p.locator('[data-act=ones][data-v="3"]').tap();
  const updated=await p.evaluate(()=>{remember();return localStorage.getItem(STORE)});
  await p.reload();await ready('1.1.0');
  assert.deepEqual(await p.evaluate(()=>[shop.fair.at,counter11.ones,shop.exam.best,localStorage.getItem(STORE)===JSON.stringify(progressData())]),[0,3,100,true]);
  await p.goto(origin+'try.html');
  await p.locator('[data-go=startLab][data-i="1"]').tap();
  await p.locator('#name').tap();await p.locator('[data-go=exitLab]').tap();await p.waitForURL('**/index.html');
  assert.equal(await p.evaluate(()=>localStorage.getItem(STORE)),updated);
  assert.equal(await p.evaluate(()=>localStorage.getItem('cake-shop-v1')),saved);
  assert.deepEqual(errors,[]);
  console.log('保存并更新、双店与撤回记录、皇冠、第一站、断网重开、选关隔离通过。')
 }finally{app.close();await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,850));process.exitCode=1})
