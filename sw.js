const CACHE_NAME='hassan-fx-web-20261226-18';
const ASSETS=['./index.html','./manifest.json','./icon-192.png','./icon-512.png','./journal-core.js','./starter-data.js?v=20261224-4','./local-store.js?v=4','./journal-ui.js?v=20261224-4','./forward-core.js','./forward-ui.js?v=5','./crt-journal.js?v=10','./strategy-journal.js?v=11','./discipline-test.js?v=2','./neon.css?v=13','./icons.js?v=2','./neon.js?v=11','./animations.css?v=1','./animations.js?v=1','./xlsx.full.min.js','./honda.jpg'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('hassan-fx-')&&k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin||new URL(event.request.url).pathname.startsWith('/api/'))return;
 event.respondWith(fetch(event.request,{cache:"no-cache"}).catch(async()=>await caches.match(event.request)||(event.request.mode==="navigate"?await caches.match("./index.html"):undefined)));
});
