const CACHE='lifebound-living-v10-iphone-publish';
const ASSETS=['./','./index.html','./style.css','./app.js','./cloud.js','./config.js','./manifest.webmanifest','./assets/icon.svg','./assets/icon-180.png','./assets/icon-192.png','./assets/icon-512.png','./assets/realm.webp','./assets/roster.webp','./assets/nyxara-action.gif','./assets/longwei-action.gif','./assets/anukhet-action.gif','./assets/veyra-action.gif','./assets/zyphren-action.gif',...['nyxara','longwei','anukhet','veyra','zyphren'].map(k=>'./assets/motion/'+k+'-idle.webp')];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).then(r=>{let copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return r}).catch(()=>caches.match('./index.html')));return}
 e.respondWith(caches.match(e.request).then(c=>c||fetch(e.request).then(r=>{if(r.ok && new URL(e.request.url).pathname.includes('/assets/motion/'))caches.open(CACHE).then(cache=>cache.put(e.request,r.clone()));return r})))});
