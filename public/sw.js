const cacheName='krikbuzz-shell-v1';
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(['/','/style.css','/app.js']))));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(url.origin===self.location.origin && ['/','/style.css','/app.js'].includes(url.pathname))event.respondWith(fetch(event.request).catch(()=>caches.match(event.request)));
});
