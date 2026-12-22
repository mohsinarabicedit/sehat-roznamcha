// GET /api/rate: today's gold and silver rate per tola with its sources. Kept in D1 because a feed drops the story after some hours.
import {parseFeed,combine,FEEDS,DUNYA,dunyaLinks,parseDunya} from "../lib/ratefeed.js";
const J=(o,s=200,c="no-store")=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json","cache-control":c}});
let mem=null;
export async function onRequestGet({env}){
  if(mem&&Date.now()-mem.t<(mem.o.gold&&mem.o.silver?18e5:3e5))return J(mem.o);
  const read=async u=>{try{const r=await fetch(u,{headers:{"user-agent":"Mozilla/5.0 (compatible; RateReader/1.0)"},signal:AbortSignal.timeout(7000),cf:{cacheEverything:true,cacheTtlByStatus:{"200-299":900,"300-599":0}}});return r.ok?await r.text():""}catch(e){return""}};
  let rows=[];const got=await Promise.all([...FEEDS.map(async([n,u])=>parseFeed(await read(u),n)),read(DUNYA).then(h=>Promise.all(dunyaLinks(h).map(async u=>parseDunya(await read(u),u)))).then(x=>x.flat())].map(p=>p.catch(()=>[])));
  got.forEach(g=>rows.push(...g));
  if(env.DB)try{
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS rates(src TEXT,day TEXT,gold INTEGER,silver INTEGER,url TEXT,at INTEGER,PRIMARY KEY(src,day))").run();
    const st=env.DB.prepare("INSERT INTO rates(src,day,gold,silver,url,at) VALUES(?,?,?,?,?,?) ON CONFLICT(src,day) DO UPDATE SET gold=COALESCE(excluded.gold,gold),silver=COALESCE(excluded.silver,silver),url=excluded.url,at=excluded.at WHERE excluded.at>=rates.at");
    if(rows.length)await env.DB.batch(rows.slice().sort((a,b)=>a.at-b.at).map(r=>st.bind(r.src,r.day,r.gold,r.silver,r.url,r.at)));
    const q=await env.DB.prepare("SELECT src,day,gold,silver,url,at FROM rates ORDER BY day DESC,at DESC LIMIT 20").all();if(q.results.length)rows=q.results
  }catch(e){}
  const c=combine(rows);if(!c.gold&&!c.silver)return J({ok:false},502);
  const o={ok:true,...c,by:"آل پاکستان جیمز اینڈ جیولرز صرافہ ایسوسی ایشن",seen:Date.now()};mem={t:Date.now(),o};return J(o)}
