const cacheName='krikbuzz-shell-v15';
const pages=['/','/match','/schedule','/standings','/feed','/predictions','/leaderboard','/chat','/ask'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(['/','/style.css','/app.js','/pitch.js','/logo.png','/flags/in.svg','/flags/au.svg','/flags/nz.svg','/flags/za.svg','/flags/eng.svg']))));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(url.origin===self.location.origin && pages.includes(url.pathname))event.respondWith(fetch(event.request).catch(()=>caches.match('/')));
 else if(url.origin===self.location.origin && ['/style.css','/app.js','/pitch.js','/logo.png','/flags/in.svg','/flags/au.svg','/flags/nz.svg','/flags/za.svg','/flags/eng.svg'].includes(url.pathname))event.respondWith(fetch(event.request).catch(()=>caches.match(event.request)));
});
self.addEventListener('push',event=>{
 const message=event.data.json();
 event.waitUntil(self.registration.showNotification(message.title,{body:message.body,icon:'/logo.png'}));
});
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil(clients.openWindow('/'));});
