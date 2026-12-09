/* PizzaVibes Pro · offline. Pagine e codice: prima la rete (così gli aggiornamenti arrivano), copia salvata se offline. Immagini: prima la copia salvata. */
const CACHE='pizzavibes-pro-v4';
const ASSETS=['./','./index.html','./app.js','./pizzette.jpg','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin)return;
  if(/\.(png|jpg|jpeg|webp)$/i.test(url.pathname)){e.respondWith(caches.match(req).then(r=>r||fetch(req)));return;}
  e.respondWith(fetch(req).then(r=>{if(r&&r.ok){const copia=r.clone();caches.open(CACHE).then(c=>c.put(req,copia))}return r})
    .catch(()=>caches.match(req).then(r=>r||(req.mode==='navigate'?caches.match('./index.html'):undefined))));
});
