self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener('push', event => {
  let payload={};try{payload=event.data.json();}catch{return;}
  event.waitUntil(self.registration.showNotification(payload.title||'Administration',{body:payload.body||'',icon:'/app-icon-192.png',data:{url:payload.url||'/administration/dashboard'}}));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();const requested=new URL(event.notification.data?.url||'/administration/dashboard',self.location.origin);
  const url=requested.origin===self.location.origin?requested.href:self.location.origin+'/administration/dashboard';
  event.waitUntil(self.clients.openWindow(url));
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.mode !== "navigate" || url.origin !== self.location.origin || url.pathname.startsWith("/field/") || url.pathname.startsWith("/api/")) return;
  event.respondWith(fetch(event.request));
});
