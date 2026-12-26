const CACHE='project-us-v4';
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(['./','./index.html','./manifest.json','./styles.css','./core.js','./vault.js','./content.js','./app.js'])));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('project-us-')&&key!==CACHE).map(key=>caches.delete(key)))));
});
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 if(event.request.mode==='navigate'){
  const network=fetch(event.request);
  event.waitUntil(network.then(response=>{if(response.ok){const copy=response.clone();return caches.open(CACHE).then(cache=>cache.put(event.request,copy));}}).catch(()=>{}));
  event.respondWith(network.catch(async()=>{const cache=await caches.open(CACHE);return (await cache.match(event.request))||(await cache.match('./index.html'));}));
  return;
 }
 const response=caches.open(CACHE).then(async cache=>(await cache.match(event.request))||fetch(event.request));
 event.waitUntil(response.then(result=>{if(result.ok){const copy=result.clone();return caches.open(CACHE).then(cache=>cache.put(event.request,copy));}}).catch(()=>{}));
 event.respondWith(response);
});
