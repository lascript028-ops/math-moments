'use strict';
const FILES={"cakes.webp": "6e9ae28a2a4655f0af4a869aaa2edc2f38491cfeabb133616d4fed8556ea18f0", "counter.webp": "9291dc31771fc5e34a755f3e99cfe1f0e3ff314f2c6fee16a4604f76dfeb062c", "flavors.webp": "47fe1d73e4faac09850abbca9279c15520e157b09d27b21c55d165646303bc16", "friends.webp": "b4cb0bad6415acfaf889c1a685e3060749a41de847894521c108556452d5541f", "icon-180.png": "2faaa46e444152671a1a2c8dc3ccc34ae4b4ba1c93dde222ebb07f14ceb6469f", "icon-192.png": "b50963ebf3b75da18df32c77f70450c2c337708cfd21dc488f9fd45ad353a55a", "icon-512.png": "6cb427532988a05ebd2cc0b54f261ff5adba2c5ea8f91682730f9b58298f2c87", "index.html": "610a6e31479080756d71f45b73c6d7c0bfba755a416ca42c27b548ba08599060", "kitten.webp": "3d0fd9ddc9e497a2eb9bbe98bdf6c2f7aef343324752dd72fce892d191a4be90", "manifest.webmanifest": "9fb2a044124c84e0a7b24271ce2f8d8c976a7b9bb45a5f5659abddd308f1fa46", "places.webp": "75e6e6f42ce5e427f8f28d72413b888158319ef5af2b3220f4441b43fdd0a38f", "try.html": "db9e2b25a2ee91b9a89c86c18190e2ad211122e33fa036d8ce4b7d7887fabf6f", "visitors.webp": "7cb326bd93bbb72d43c2d322a9b5ff868fc6f953747c2dba759e4657167c11dd", "window.webp": "a2e702fb1e5a947e57fbe42851acef16243753c275c71627ef444a5cadc0540b"};
const VERSION='1.1.0',REV='1baaa6f58a193c4f';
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
