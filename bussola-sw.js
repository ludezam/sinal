// Increment this version whenever a cached asset changes.
const cacheName='sinal-bussola-v1'
const files=['bussola.html','bussola/style.css','bussola/app.js','bussola/heading.js',
  'bussola/app.webmanifest','bussola/192.png','bussola/512.png']
  .map(path=>new URL(path,self.location.href).href)
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  await cache.addAll(files.map(path=>new Request(path,{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for (const name of await caches.keys())
    if (name.startsWith('sinal-bussola-') && name!==cacheName) await caches.delete(name)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url)
  url.search=''
  if (e.request.method!=='GET' || !files.includes(url.href)) return
  e.respondWith((async()=>{
    const cache=await caches.open(cacheName)
    return await cache.match(url.href) || fetch(e.request)
  })())
})
