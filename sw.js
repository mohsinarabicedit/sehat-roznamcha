const CACHE="sehat-v137";
const FILES=["./","quran.json","fonts/AlQalamQuranMajeed.ttf","fonts/UthmanTahaNaskh.ttf","fonts/Almarai-ExtraBold.ttf","manifest.webmanifest","icons/night-192.png","icons/night-512.png","fonts/JameelNooriNastaleeq.woff2","reminders.ics","img/dome.webp", "img/launch.webp","img/pt/p1.webp","img/pt/p2.webp","img/pt/p3.webp","img/pt/p4.webp","img/pt/p5.webp","img/pt/p6.webp","img/pt/p7.webp","img/pt/p8.webp","img/pt/p9.webp","img/mishkat-logo.webp","data/hd.json","data/di-audio.json","img/t/quran.webp","img/t/hizb.webp","img/t/ibadat.webp","img/t/drd.webp","img/t/ts.webp","img/t/dua.webp","img/t/hadith.webp","img/t/qb.webp","img/t/cal.webp","img/t/kh.webp","img/t/rep.webp","img/t/record.webp","img/t/ib2.webp","audio/azan.webm","audio/azan-fajr.webm","data/hu-data.js","data/hu.js","data/hu-book.json","data/dh.json","data/rd.json","data/rz-core.js","data/rz.js","data/rz-bs.json","data/rz-fr.json","data/zk-calc.js","data/zk.js","img/hizb/h1.webp","img/hizb/h2.webp","img/hizb/h3.webp","img/hizb/h4.webp"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!=="sehat-audio"&&k!=="sehat-offline").map(k=>caches.delete(k)))).then(()=>caches.open("sehat-offline")).then(c=>c.keys().then(rs=>Promise.all(rs.filter(r=>new URL(r.url).pathname.startsWith("/api/")).map(r=>c.delete(r))))).catch(()=>{}).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(u.origin===location.origin&&u.pathname.startsWith("/api/"))return;
  if(e.request.method!=="GET")return;
  // v88: Quran audio goes straight to the network while online. Routing it through the worker (and answering the player's
  // mid-file range requests with the whole saved file) made long recitations stop half-way, also with the screen off.
  // The saved copy is used only when there is no internet.
  if(u.origin!==location.origin){if(u.hostname==="cdn.jsdelivr.net"){e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(RT).then(x=>x.put(e.request,c)))}return r}).catch(()=>caches.match(e.request).then(m=>m||Response.error())));return}if(/\.mp3$/.test(u.pathname)){e.respondWith(auPref(e.request,u.href));return}return}
  if(u.pathname.startsWith("/api/"))return;if(u.pathname.endsWith("version.json"))return;
  // v90: the saved copy opens at once (home no longer waits on a slow or missing connection);
  // a fresh copy is fetched in the background and used from the next opening. A new version still arrives through
  // the update button / a new worker, which replaces the whole saved app.
  // v94: Cloudflare Pages redirects /index.html to /, and Chrome refuses a redirected answer to a page opening
  // (ERR_FAILED). Pages are therefore always served from "./", and any redirected copy is rebuilt as a plain one.
  if(e.request.mode==="navigate"){if(/\/(index\.html)?$/.test(u.pathname))e.respondWith(swr(e,"./"));return}
  e.respondWith(swr(e,e.request));
});
const RT="sehat-offline";
function keep(req,r){const b=new URL("./",self.registration.scope).pathname,p=new URL(req.url||req,self.registration.scope).pathname.slice(b.length);
  return caches.open(p===""||FILES.includes(p)?CACHE:RT).then(c=>c.put(req,r))}
function clean(r){return r&&r.redirected?new Response(r.body,{status:r.status,statusText:r.statusText,headers:r.headers}):r}
async function swr(e,req){
  const nav=req==="./";const hit=clean(nav?await (await caches.open(CACHE)).match("./"):await caches.match(req,{ignoreSearch:true}));
  // v124: files saved with this version are not asked for again on every opening (that kept slow connections busy)
  if(hit&&!nav&&await (await caches.open(CACHE)).match(req,{ignoreSearch:true}))return hit;
  const net=fetch(new Request(req,{cache:"no-cache"})).then(r=>{r=clean(r);if(r&&r.ok){const c=r.clone();e.waitUntil(keep(req,c).catch(()=>{}))}return r});
  if(hit){e.waitUntil(net.catch(()=>{}));return hit}
  return net.catch(async()=>clean(await caches.match("./"))||Response.error())}
// v108: a saved readable copy is played from the phone even while online (with the screen off the network is throttled and streaming stalls);
// opaque copies (servers without CORS) are used only when there is no internet
async function auPref(req,href){try{const c=await caches.open("sehat-audio"),m=await c.match(href);if(m&&m.type!=="opaque")return auOff(req,href);if(m&&self.navigator.onLine===false)return auOff(req,href)}catch(e){}
  if(req.mode==="cors"&&req.destination==="audio"&&new URL(href).hostname==="data2.dawateislami.net")return Response.redirect(new URL("/api/dl?s=1&u="+encodeURIComponent(href),self.location.href).href,302);
  return fetch(req)}
// saved audio, offline: a readable copy is cut to the asked range (206), an opaque copy can only be handed over whole
async function auOff(req,href){const c=await caches.open("sehat-audio");const m=await c.match(href);if(!m)return fetch(req);
  const rg=req.headers.get("range");if(!rg||m.type==="opaque")return m;
  const b=await m.blob(),mt=/bytes=(\d*)-(\d*)/.exec(rg);if(!mt)return m;
  let s=mt[1]===""?Math.max(0,b.size-Number(mt[2])):Number(mt[1]),en=mt[1]!==""&&mt[2]!==""?Math.min(b.size-1,Number(mt[2])):b.size-1;
  if(s>=b.size)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+b.size}});
  return new Response(b.slice(s,en+1),{status:206,headers:{"Content-Type":m.headers.get("Content-Type")||"audio/mpeg","Content-Range":`bytes ${s}-${en}/${b.size}`,"Content-Length":String(en-s+1),"Accept-Ranges":"bytes"}})}
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{for(const c of cs){if("focus" in c)return c.focus()}return self.clients.openWindow("./")}))});
