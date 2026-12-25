'use strict';
const FILES=@@FILES@@;
const VERSION='@@VERSION@@',REV='@@REVISION@@';
const ROOT=new URL('./',self.location.href);
const CACHE_PREFIX='math-moments-bakery-'+ROOT.pathname+'-';
const STORE=CACHE_PREFIX+REV;
const url=name=>new URL(name,ROOT).href;
async function fetchFile(name){
  const source=await fetch(url(name),{cache:'no-store',redirect:'error',credentials:'same-origin'});
  if(!source.ok)throw Error('缺少文件 '+name);
  const data=await source.clone().arrayBuffer();
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',data));
  const hash=Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
  if(FILES[name]!==hash)throw Error('版本不一致 '+name);
  return source
}
async function install(){
  const cache=await caches.open(STORE);
  // 只在所有清单文件完整时激活。新版网络中断不影响之前的柜台。
  try{
    const files=Object.keys(FILES);
    while(files.length){
      await Promise.all(files.splice(0,3).map(async name=>cache.put(url(name),await fetchFile(name))))
    }
  }catch(error){
    await caches.delete(STORE);throw error
  }
}
async function activate(){
  await self.clients.claim();
  const names=(await caches.keys()).filter(k=>k.startsWith(CACHE_PREFIX)&&k!==STORE);
  for(const name of names)await caches.delete(name)
}
self.addEventListener('install',event=>event.waitUntil(install()));
self.addEventListener('activate',event=>event.waitUntil(activate()));
self.addEventListener('message',event=>{
  if(event.data==='APPLY')event.waitUntil(self.skipWaiting());
  if(event.data==='STATUS'&&event.ports[0])event.waitUntil((async()=>{
    const cache=await caches.open(STORE);
    const entries=new Set((await cache.keys()).map(r=>r.url));
    event.ports[0].postMessage({version:VERSION,revision:REV,ready:Object.keys(FILES).every(f=>entries.has(url(f)))})
  })());
  if(event.data==='REPAIR'&&event.ports[0])event.waitUntil((async()=>{
    try{
      const cache=await caches.open(STORE);
      for(const name of Object.keys(FILES)){
        if(!await cache.match(url(name)))await cache.put(url(name),await fetchFile(name))
      }
      event.ports[0].postMessage(true)
    }catch{event.ports[0].postMessage(false)}
  })())
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const target=new URL(event.request.url);
  if(target.origin!==ROOT.origin||!target.pathname.startsWith(ROOT.pathname))return;
  const name=target.pathname.slice(ROOT.pathname.length)||'index.html';
  if(!Object.hasOwn(FILES,name))return;
  event.respondWith((async()=>{
    const cache=await caches.open(STORE);
    const saved=await cache.match(url(name));
    if(saved)return saved;
    try{
      const res=await fetchFile(name);await cache.put(url(name),res.clone());return res
    }catch{return new Response('请在家里连上小店，再打开一次。',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}
  })())
});
