'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const os=require('node:os'),http=require('node:http');
const actual=process.argv[2];
const dest=process.argv[3];
const args=[];
const flags={channel:process.env.BROWSER_CHANNEL||'chrome',headless:true,args};
const stories=fs.readFileSync(path.join(__dirname,'营业操作.js'),'utf8');
let origin,live,server;
const errors=[],leaks=[];
function simulate(){
  const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'mathmoments-'));
  const pack=version=>{
    const folder=path.join(scratch,version);
    execFileSync('python3',['-B',path.join(__dirname,'..','打包.py'),'--pwa-only','--pwa',folder,'--version',version]);
    return Object.fromEntries(fs.readdirSync(folder).map(n=>[n,fs.readFileSync(path.join(folder,n))]))
  };
  const old=pack('test.1'),next=pack('test.2'),corrupt={...pack('test.broken'),'friends.webp':Buffer.from('missing')};
  live=old;
  server=http.createServer((req,res)=>{
    const key=req.url.slice(1)||'index.html';
    if(!Object.hasOwn(live,key)){res.writeHead(404);res.end();return}
    const type={'html':'text/html','js':'text/javascript','webmanifest':'application/manifest+json','png':'image/png','webp':'image/webp'};
    res.writeHead(200,{'Content-Type':type[key.split('.').pop()],'Cache-Control':'no-store'});
    res.end(live[key])
  });
  return {old,next,corrupt}
}
(async()=>{
  let apps;
  if(actual){
    const target=new URL(actual);
    assert.equal(target.protocol,'https:');assert(target.hostname.endsWith('.local'));
    const dir=path.join(os.homedir(),'Library','Application Support','MathMoments','https');
    const cert=new crypto.X509Certificate(fs.readFileSync(path.join(dir,'server.pem')));
    assert(cert.checkHost(target.hostname));
    // 临时测试进程仅认可刚才校验过的家庭站点公钥，不向用户钥匙串导入任何根证书。
    const pin=crypto.createHash('sha256').update(cert.publicKey.export({type:'spki',format:'der'})).digest('base64');
    const ip=cert.subjectAltName.match(/IP Address:([0-9.]+)/)[1];
    args.push('--ignore-certificate-errors-spki-list='+pin,'--host-resolver-rules=MAP '+target.hostname+' '+ip,'--no-proxy-server');
    origin=actual
  }else{
    apps=simulate();
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    origin='http://127.0.0.1:'+server.address().port+'/'
  }
  const browser=await chromium.launch(flags);
  try{
    const ctx=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const page=async()=>{
      const p=await ctx.newPage();
      p.setDefaultTimeout(14000);
      p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)});
      p.on('request',req=>{if(!req.url().startsWith(origin)&&/^https?:/.test(req.url()))leaks.push(req.url())});
      p.on('console',msg=>{if(msg.type()==='error'&&!msg.text().includes('ERR_INTERNET_DISCONNECTED'))console.log(msg.text().slice(0,160))});
      return p
    };
    const waitReady=async p=>{
      await p.waitForFunction(()=>navigator.serviceWorker?.controller&&offlineLabel==='可离线');
      assert(await p.evaluate(()=>isSecureContext&&isPWA&&storageOK));
      const r=await p.evaluate(()=>workerMessage(navigator.serviceWorker.controller,'STATUS'));
      assert(r.ready);return r
    };
    let p=await page();
    const first=await p.goto(origin);
    assert.equal(first.status(),200);
    const r=await waitReady(p);
    console.log('完整缓存已就绪',r);
    const offlineCount=await p.evaluate(async()=>{const names=await caches.keys();const c=await caches.open(names[0]);return (await c.keys()).length});
    assert.equal(offlineCount,11);
    if(dest)await p.screenshot({path:path.join(dest,'ready.jpg'),quality:92});
    await p.locator('#startDay').tap();await p.evaluate(stories);await p.locator('[data-five="0"]').tap();
    await p.close();await ctx.setOffline(true);
    p=await page();const cold=await p.goto(origin);
    assert(cold.fromServiceWorker());assert.equal(cold.status(),200);
    assert.equal((await waitReady(p)).revision,r.revision);
    assert.deepEqual(await p.evaluate(()=>counts),[5,0]);
    const media=await p.evaluate(async()=>{
      const dom=document.querySelector('#name');
      const test=await Promise.all(['window.webp','counter.webp','kitten.webp','friends.webp','cakes.webp','flavors.webp','icon-180.png','icon-192.png','icon-512.png'].map(async f=>{
        const i=new Image();i.src='./'+f;await i.decode();return i.naturalWidth
      }));
      const manifest=await (await fetch('./manifest.webmanifest')).json();
      return {sizes:test,display:manifest.display,heading:dom.textContent}
    });
    assert.equal(media.display,'standalone');assert.deepEqual(media.sizes.slice(-3),[180,192,512]);
    await p.evaluate(stories);assert(await p.evaluate(()=>done&&shop.visits===1&&slips.length===1));
    await p.reload();await waitReady(p);
    assert(await p.evaluate(()=>done&&shop.visits===1&&slips.length===1));
    await p.locator('#next').tap();await p.evaluate(stories);
    assert(await p.isVisible('#wrapPanel'));
    await p.locator('#byHand').tap();await p.locator('[data-five="0"]').tap();
    await p.locator('#music').tap();
    assert.equal(await p.locator('#music').getAttribute('aria-pressed'),'false');
    await p.reload();await waitReady(p);
    console.log('通过 断网关闭后重开、图片解码、半单恢复、交单不重复、音乐设置');
    if(!actual){
      const saved=await p.evaluate(()=>JSON.stringify(progressData()));
      await ctx.setOffline(false);
      live=apps.corrupt;
      const installState=await p.evaluate(async()=>{
        const r=await navigator.serviceWorker.ready;
        return new Promise(async resolve=>{
          const stop=setTimeout(()=>resolve('timeout'),15000);
          r.addEventListener('updatefound',()=>{
            const w=r.installing;
            w.addEventListener('statechange',()=>{if(['redundant','installed'].includes(w.state)){clearTimeout(stop);resolve(w.state)}})
          },{once:true});try{await r.update()}catch{resolve('failed')}
        })
      });
      assert.equal(installState,'redundant');
      assert.equal((await waitReady(p)).version,'test.1');
      await ctx.setOffline(true);await p.reload();await waitReady(p);
      assert.equal(await p.evaluate(()=>JSON.stringify(progressData())===localStorage.getItem(STORE)),true);
      assert.equal(await p.evaluate(()=>JSON.stringify(progressData())),saved);
      console.log('通过 故意损坏新版插画，拒绝不完整升级并保留上一版离线能力');
      live=apps.next;
      await ctx.setOffline(false);
      await p.evaluate(()=>checkInstall(true));
      await p.waitForFunction(()=>waiting?.state==='installed');
      assert.equal(await p.evaluate(()=>gameVersion),'test.1');
      await p.locator('#later').tap();
      assert.equal(await p.evaluate(()=>JSON.stringify(progressData())),saved);
      await p.locator('#name').tap();await p.locator('#familyButton').tap();
      assert.equal(await p.locator('#checkUpdate').innerText(),'保存并更新');
      await Promise.all([p.waitForEvent('load'),p.locator('#checkUpdate').tap()]);
      await p.waitForFunction(()=>gameVersion==='test.2');
      assert.equal((await waitReady(p)).version,'test.2');
      assert.equal(await p.evaluate(()=>JSON.stringify(progressData())),saved);
      await ctx.setOffline(true);await p.reload();await waitReady(p);
      assert.equal(await p.evaluate(()=>JSON.stringify(progressData())),saved);
      console.log('通过 暂缓、手动升级、保留营业进度、升级后离线重开');
      await p.evaluate('(()=>{let k=0;while(!directFinish()&&k++<230){'+stories+'}if(k>=230)throw Error("没有完成八天")})()');
      const [pdf]=await Promise.all([p.waitForEvent('download'),p.locator('#getPaper').tap()]);
      assert(fs.readFileSync(await pdf.path()).equals(fs.readFileSync(path.resolve(__dirname,'../../../output/pdf/猫咪蛋糕店-通关试卷.pdf'))));
      await p.locator('#enterScore').tap();
      for(const n of [1,0,0])await p.locator('[data-score="'+n+'"]').tap();
      await p.locator('#submitScore').tap();await p.locator('#acceptScore').tap();
      await p.close();p=await page();
      assert((await p.goto(origin)).fromServiceWorker());await waitReady(p);
      assert.equal(await p.innerText('#awardName'),'完美通关');
      assert.deepEqual(await p.evaluate(()=>shop.exam),{last:100,best:100});
      console.log('通过 离线完成第八天、下载原版试卷、满分交卷、关掉重开保留称号')
    }
    assert.deepEqual(errors,[]);assert.deepEqual(leaks,[]);
    console.log('通过 只使用游戏源站，无第三方请求或脚本错误')
  }finally{await browser.close();server?.close()}
})().catch(e=>{console.error(e);server?.close();process.exitCode=1})
