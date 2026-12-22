// GET /api/rate: today's gold and silver rate per tola with its sources. Kept in D1 because a feed drops the story after some hours.
import {parseFeed,combine,FEEDS} from "../lib/ratefeed.js";
const J=(o,s=200,c="no-store")=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json","cache-control":c}});
let mem=null;
export async function onRequestGet({env}){
  if(mem&&Date.now()-mem.t<18e5)return J(mem.o);
  let rows=[];const got=await Promise.all(FEEDS.map(async([n,u])=>{try{const r=await fetch(u,{headers:{"user-agent":"Mozilla/5.0 (compatible; RateReader/1.0)"},signal:AbortSignal.timeout(9000),cf:{cacheTtl:900,cacheEverything:true}});return r.ok?parseFeed(await r.text(),n):[]}catch(e){return[]}}));
  got.forEach(g=>rows.push(...g));
  if(env.DB)try{
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS rates(src TEXT,day TEXT,gold INTEGER,silver INTEGER,url TEXT,at INTEGER,PRIMARY KEY(src,day))").run();
    const st=env.DB.prepare("INSERT INTO rates(src,day,gold,silver,url,at) VALUES(?,?,?,?,?,?) ON CONFLICT(src,day) DO UPDATE SET gold=excluded.gold,silver=COALESCE(excluded.silver,silver),url=excluded.url,at=excluded.at WHERE excluded.at>=rates.at");
    if(rows.length)await env.DB.batch(rows.slice().sort((a,b)=>a.at-b.at).map(r=>st.bind(r.src,r.day,r.gold,r.silver,r.url,r.at)));
    const q=await env.DB.prepare("SELECT src,day,gold,silver,url,at FROM rates ORDER BY day DESC,at DESC LIMIT 20").all();if(q.results.length)rows=q.results
  }catch(e){}
  const c=combine(rows);if(!c.gold&&!c.silver)return J({ok:false},502);
  const o={ok:true,...c,by:"آل پاکستان جیمز اینڈ جیولرز صرافہ ایسوسی ایشن",seen:Date.now()};mem={t:Date.now(),o};return J(o)}
