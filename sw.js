/* REMAI service worker — offline shell + fast loads. Bump VERSION on every release. */
const VERSION='remai-v1',SHELL=['./','shop.html','owner.html','assets/css/app.css','assets/css/theme.css','assets/js/app.js','assets/js/remai.js','assets/js/boot.js','assets/js/sync.js','assets/img/mark.svg','assets/fonts/cairo.woff2','assets/fonts/montserrat.woff2','shop.webmanifest','owner.webmanifest','icons/shop-icon-192.png','icons/owner-icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==VERSION).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.hostname.endsWith('supabase.co'))return;
 if(!(u.origin===location.origin||u.hostname==='cdn.jsdelivr.net'))return;
 if(r.mode==='navigate'){e.respondWith(fetch(r).then(x=>{const c=x.clone();caches.open(VERSION).then(h=>h.put(r,c));return x}).catch(()=>caches.match(r).then(m=>m||caches.match('shop.html'))));return}
 e.respondWith(caches.match(r).then(m=>{const f=fetch(r).then(x=>{if(x.ok){const c=x.clone();caches.open(VERSION).then(h=>h.put(r,c))}return x}).catch(()=>m);return m||f}))});
