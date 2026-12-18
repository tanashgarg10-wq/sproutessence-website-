// A root-level script permits the /owner scope without custom hosting headers.
const CACHE = 'se-orders-shell-v1';
const DEVICE_STATE = '/owner/__local_device_state';
const STATE_CACHE = 'se-orders-device-state';
self.addEventListener('install', event => { event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(['/owner/offline.html', '/owner/icon-192.png', '/owner/icon-512.png'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', event => { event.waitUntil(Promise.all([self.clients.claim(), caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('se-orders-shell-') && key !== CACHE).map(key => caches.delete(key))))])); });
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  // Customer records and authenticated HTML/API responses are never persisted in a shared cache.
  if (url.origin === self.location.origin && url.pathname.startsWith('/owner') && event.request.mode === 'navigate') event.respondWith(fetch(event.request).catch(() => caches.match('/owner/offline.html')));
});
self.addEventListener('push', event => {
  event.waitUntil((async () => {
    let data = {title:'SproutEssence Orders', body:'You have an order update. Open the app to review.',url:'/owner'};
    try { data = {...data, ...event.data.json()}; } catch {}
    const state=await(await caches.open(STATE_CACHE)).match(DEVICE_STATE);
    const device=state?await state.json():null;
    if(!device || device.id!==data.deviceId){await self.registration.showNotification('SproutEssence Orders',{body:'Open your authorised workspace to review notification settings.',tag:'se-registration-changed',data:{url:'/owner'}});return;}
    const url = new URL(data.url, self.location.origin);
    if (url.origin !== self.location.origin || url.pathname !== '/owner') data.url = '/owner';
    // Apple requires visible notifications even with a foreground app. The app refreshes its inbox without a second toast/sound.
    await self.registration.showNotification(data.title, {body:data.body, icon:'/owner/icon-192.png', badge:'/owner/icon-192.png', tag:data.tag || data.id, renotify:false, data:{url:data.url,id:data.id}});
    const clients = await self.clients.matchAll({type:'window',includeUncontrolled:true});
    clients.filter(client => new URL(client.url).pathname.startsWith('/owner')).forEach(client => client.postMessage({type:'order-push',id:data.id}));
  })());
});
self.addEventListener('notificationclick', event => { event.notification.close(); event.waitUntil((async () => {const target = new URL(event.notification.data?.url || '/owner',self.location.origin); if(target.origin !== self.location.origin || target.pathname !== '/owner')return; const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true}); const current=clients.find(client=>new URL(client.url).pathname.startsWith('/owner')); if(current){await current.navigate(target.href);await current.focus();}else await self.clients.openWindow(target.href);})()); });
self.addEventListener('pushsubscriptionchange', event => { event.waitUntil((async () => { try { const saved=await(await caches.open(STATE_CACHE)).match(DEVICE_STATE);const previous=saved?await saved.json():null;if(!previous?.id)throw new Error('Registration required');const subscription = event.newSubscription || await self.registration.pushManager.subscribe(event.oldSubscription.options); const response=await fetch('/api/owner/devices',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','x-owner-request':'1'},body:JSON.stringify({subscription:subscription.toJSON(),previousDeviceId:previous.id})});if(!response.ok)throw new Error('Refresh required');const data=await response.json();await(await caches.open(STATE_CACHE)).put(DEVICE_STATE,new Response(JSON.stringify({id:data.id}))); } catch { const clients=await self.clients.matchAll({type:'window'});clients.forEach(client=>client.postMessage({type:'push-refresh-required'})); } })()); });
self.addEventListener('message', event => {
  if(event.data?.type==='bind-device')event.waitUntil(caches.open(STATE_CACHE).then(cache=>cache.put(DEVICE_STATE,new Response(JSON.stringify({id:event.data.id})))));
  if(event.data?.type==='clear-notifications')event.waitUntil(Promise.all([caches.open(STATE_CACHE).then(cache=>cache.delete(DEVICE_STATE)),self.registration.getNotifications().then(notifications=>notifications.forEach(notification=>notification.close()))]));
});
