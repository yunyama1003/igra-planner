const CACHE='igra-shell-20261129-v10';
const HASHES={"index.html": "81844c1d607b904d616d26e306649f32640320ead110ed8aa322fc8993d9dc2a", "style.css": "3185ba54f5843159d131057db7305c300cf23977cbbea7e8e9fb00c210fed1e3", "planner.css": "afdfb0aad16c2a055a2071b0289bf33b66a3656a6ce4314d4db76f622e64cc99", "planner.js": "79b75af3aa5db9fc2f63dfa39c9b7f39b1e1fbfb7d54bd32046b4e94fe30f9da", "app.js": "c085c812603655102b42ef6fb06daa972d77d8802df45c8a408cf22088161f6e", "data.js": "031d806f9736dc9c4a5c59b58ba36bc3f50ff99c91a43f937d7c6547a0d8753a", "store.js": "5e91d61a0c6221b59fe5d4ffb71728ad172a04f6b068dd789dbe17235cb8b817", "strategy-data.js": "8c0aded6f3f2e6914a2dfee1a2713c8229c831a53aab645875a3697ab9b74c3b", "strategy.js": "fb7aa8495422ff0478d154e95bd259a807e2aad3ed53f237fd3eaee8868eb303", "progress.js": "74d743d2458397c6fe0874f7866cc332faf88bd26c1fedb6e09c6a11319610db", "mobile.css": "e5ba8984a2d4000e263daceef237a7ec63eaab5499992f4924f4c431f2370c71", "pwa.js": "1fdc8d9eaba4bc80085d48e95372f93037545cadb291969f148d42eaf85ed000", "manifest.webmanifest": "0cfdb477eaf911b8888b65f90357fed9cf6d5c320c6795036840d9b6341652f0", "icon.svg": "4b2f7cd32378878a4a9f5d1bc190b9fb03fe7c2ef17a0d7c602551af9af473f8"};
const urls=Object.keys(HASHES).map(file=>new URL(file,self.registration.scope).href);
// Never install a mix of CDN versions or reuse an older HTTP cache entry.
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const responses=await Promise.all(Object.entries(HASHES).map(async([file,hash])=>{
  const url=new URL(file,self.registration.scope);url.searchParams.set('release',CACHE);
  const response=await fetch(url,{cache:'no-store'});
  if(!response.ok)throw new Error('Asset fetch failed: '+file);
  const text=(await response.clone().text()).replace(/\r\n/g,'\n');
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
  const actual=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  if(actual!==hash)throw new Error('Asset version mismatch: '+file);
  return [new URL(file,self.registration.scope).href,response];
 }));
 const cache=await caches.open(CACHE);
 await Promise.all(responses.map(([url,response])=>cache.put(url,response)));
})()));
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE_UPDATE')self.skipWaiting();});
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
