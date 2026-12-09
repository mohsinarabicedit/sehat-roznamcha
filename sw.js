const CACHE="sehat-v49";
const FILES=["./","index.html","quran.json","fonts/AlQalamQuranMajeed.ttf","fonts/UthmanTahaNaskh.ttf","fonts/Almarai-ExtraBold.ttf","manifest.webmanifest","icons/night-192.png","icons/night-512.png","fonts/NotoNastaliqUrdu-Variable.ttf","reminders.ics","img/dome.webp","img/mishkat-logo.webp","img/mk/beri.webp","img/mk/shilajit-honey.webp","img/mk/dryfruit.webp","img/mk/badi.webp","img/mk/ghee.webp","img/mk/shilajit.webp","img/ex/walk.jpg","img/ex/wind.jpg","img/ex/squat.jpg","img/ex/wallpush.jpg","img/ex/bridge.jpg","img/ex/plank.jpg","img/ex/deadbug.jpg","img/ex/birddog.jpg"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!=="sehat-audio").map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const u=new URL(e.request.url);
  if(u.origin!==location.origin){if(/\.mp3$/.test(u.pathname))e.respondWith(caches.open("sehat-audio").then(c=>c.match(u.href)).then(m=>m||fetch(e.request)));return}
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(ca=>ca.put(e.request,c));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||caches.match("index.html"))));
});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{for(const c of cs){if("focus" in c)return c.focus()}return self.clients.openWindow("./")}))});
