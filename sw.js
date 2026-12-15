const prefix='chatstudio-'+self.registration.scope+'-',key=prefix+'1.3.0';
const assets=['./','index.html','app.js','features.js','appearance.js','typography.js','fonts/Huninn-Regular.ttf','fonts/fluent3d.woff2','fonts/noto.woff2','art.js','render.js','style.css','manifest.webmanifest','icons/logo.svg','icons/icon192.png','icons/icon512.png','icons/maskable.png','icons/apple.png'];
const targets=assets.map(name=>new URL(name,self.registration.scope).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const store=await caches.open(key);
 await store.addAll(targets.map(url=>new Request(url,{cache:'reload'})));
 await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(let name of await caches.keys())if(name.startsWith(prefix)&&name!==key)await caches.delete(name);
 await self.clients.claim()
})()));
self.addEventListener('fetch',ev=>{
 if(ev.request.method!=='GET')return;
 const url=new URL(ev.request.url);url.search='';url.hash='';
 if(targets.includes(url.href))ev.respondWith((async()=>{let store=await caches.open(key);return await store.match(url.href)||fetch(ev.request)})())
});
