const CACHE="sehat-v89";
const FILES=["./","index.html","quran.json","fonts/AlQalamQuranMajeed.ttf","fonts/UthmanTahaNaskh.ttf","fonts/Almarai-ExtraBold.ttf","manifest.webmanifest","icons/night-192.png","icons/night-512.png","fonts/JameelNooriNastaleeq.woff2","reminders.ics","img/dome.webp","img/pt/p1.webp","img/pt/p2.webp","img/pt/p3.webp","img/pt/p4.webp","img/pt/p5.webp","img/pt/p6.webp","img/pt/p7.webp","img/pt/p8.webp","img/pt/p9.webp","img/mishkat-logo.webp","data/hd.json","data/di-audio.json","img/t/quran.webp","img/t/hizb.webp","img/t/ibadat.webp","img/t/drd.webp","img/t/ts.webp","img/t/dua.webp","img/t/hadith.webp","img/t/qb.webp","img/t/cal.webp","img/t/kh.webp","img/t/rep.webp","img/t/record.webp","img/t/ib2.webp","audio/azan.webm","audio/azan-fajr.webm","data/hu-data.js","data/hu.js","data/hu-book.json","data/dh.json","img/hizb/h1.webp","img/hizb/h2.webp","img/hizb/h3.webp","img/hizb/h4.webp"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!=="sehat-audio"&&k!=="sehat-offline").map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const u=new URL(e.request.url);
  // v88: Quran audio goes straight to the network while online. Routing it through the worker (and answering the player's
  // mid-file range requests with the whole saved file) made long recitations stop half-way, also with the screen off.
  // The saved copy is used only when there is no internet.
  if(u.origin!==location.origin){if(/\.mp3$/.test(u.pathname)&&self.navigator.onLine===false)e.respondWith(auOff(e.request,u.href));return}
  if(u.pathname.endsWith("version.json"))return;
  // pages and data are revalidated, so an update reaches the phone as soon as it is published
  const fresh=e.request.mode==="navigate"||/(\/|\.html|\.json|\.js)$/.test(u.pathname);
  e.respondWith(fetch(fresh?new Request(e.request,{cache:"no-cache"}):e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(ca=>ca.put(e.request,c));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||caches.match("index.html"))));
});
// saved audio, offline: a readable copy is cut to the asked range (206), an opaque copy can only be handed over whole
async function auOff(req,href){const c=await caches.open("sehat-audio");const m=await c.match(href);if(!m)return fetch(req);
  const rg=req.headers.get("range");if(!rg||m.type==="opaque")return m;
  const b=await m.blob(),mt=/bytes=(\d*)-(\d*)/.exec(rg);if(!mt)return m;
  let s=mt[1]===""?Math.max(0,b.size-Number(mt[2])):Number(mt[1]),en=mt[1]!==""&&mt[2]!==""?Math.min(b.size-1,Number(mt[2])):b.size-1;
  if(s>=b.size)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+b.size}});
  return new Response(b.slice(s,en+1),{status:206,headers:{"Content-Type":m.headers.get("Content-Type")||"audio/mpeg","Content-Range":`bytes ${s}-${en}/${b.size}`,"Content-Length":String(en-s+1),"Accept-Ranges":"bytes"}})}
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{for(const c of cs){if("focus" in c)return c.focus()}return self.clients.openWindow("./")}))});
