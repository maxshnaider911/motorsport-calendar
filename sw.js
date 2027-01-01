const CACHE='motorsport-calendar-shell-v41';
const DATA_CACHE='apex-data-v1';
const CORE=['./','./index.html','./styles.css','./app.js','./assets/editorial.css','./assets/pitwall.css','./manifest.webmanifest','./assets/icon.svg','./assets/apex-logo.svg','./assets/icon-192.png','./assets/icon-512.png','./assets/apple-touch-icon.png','./assets/cover-circuit.svg','./assets/cover-street.svg','./assets/cover-rally.svg'];
const DATA=['./data/meta.json','./data/series.json','./data/tracks.json','./data/series-covers.json','./data/series-guides.json','./data/results.json','./data/2027/events.json','./data/marathons.json','./data/sources.json'];
const matchesPath=(list,pathname)=>list.some(path=>new URL(path,self.registration.scope).pathname===pathname);

self.addEventListener('install',event=>event.waitUntil(
  caches.open(CACHE).then(cache=>cache.addAll(CORE)).then(()=>self.skipWaiting())
));

self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  const oldShells=keys.filter(key=>key.startsWith('motorsport-calendar-shell-v')&&key!==CACHE);
  const dataCache=await caches.open(DATA_CACHE);

  // Preserve the last downloaded JSON files when migrating from the previous cache.
  for(const key of oldShells){
    const oldCache=await caches.open(key);
    for(const path of DATA){
      const request=new Request(new URL(path,self.registration.scope).href);
      if(!await dataCache.match(request)){
        const saved=await oldCache.match(request);
        if(saved) await dataCache.put(request,saved);
      }
    }
  }

  await Promise.all(oldShells.map(key=>caches.delete(key)));
  await self.clients.claim();
})()));

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET') return;
  const url=new URL(request.url);
  if(url.origin!==location.origin) return;

  if(matchesPath(DATA,url.pathname)){
    event.respondWith((async()=>{
      try{
        const response=await fetch(request);
        if(response.ok){
          const cache=await caches.open(DATA_CACHE);
          await cache.put(request,response.clone());
        }
        return response;
      }catch(error){
        const cache=await caches.open(DATA_CACHE);
        return await cache.match(request)||Response.error();
      }
    })());
    return;
  }

  if(matchesPath(CORE,url.pathname)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      const saved=await cache.match(request);
      if(saved) return saved;
      const response=await fetch(request);
      if(response.ok) await cache.put(request,response.clone());
      return response;
    })());
  }
});
