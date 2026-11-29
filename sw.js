// Change this version whenever published assets change.
const CACHE='igra-shell-20261129-v7';
const FILES=['index.html','style.css','planner.css','planner.js','app.js','data.js','store.js','strategy-data.js','strategy.js','progress.js','mobile.css','pwa.js','manifest.webmanifest','icon.svg'];
const urls=FILES.map(file=>new URL(file,self.registration.scope).href);
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(urls))));
// Wait for old tabs to close; never interrupt an editor or touch saved progress.
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('igra-shell-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const url=new URL(event.request.url),root=new URL(self.registration.scope);
 if(url.origin!==root.origin)return;
 let key=url.href;
 if(event.request.mode==='navigate'&&(url.pathname===root.pathname||url.pathname===root.pathname+'index.html'))key=new URL('index.html',root).href;
 if(!urls.includes(key))return;
 event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(key))||fetch(event.request)));
});
