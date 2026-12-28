const key='paw-teacher-03'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','qr.js','manifest.webmanifest','paw-192.png','paw-512.png','../island.webp','../speech/voice.js'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(u.origin!==location.origin||e.request.method!=='GET'||!u.pathname.includes('/teacher/')&&!u.pathname.endsWith('/island.webp')&&!u.pathname.endsWith('/speech/voice.js'))return
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(key).then(c=>c.put(e.request,copy)).catch(()=>{})}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))
}
