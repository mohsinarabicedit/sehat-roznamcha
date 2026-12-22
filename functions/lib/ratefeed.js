// Reads the All-Pakistan (Karachi) Gems and Jewellers Sarafa Association rate out of two newspapers' public RSS feeds.
// A number is taken only from the sentence that names it; anything unclear returns null (never a guess).
const dec=s=>s.replace(/<!\[CDATA\[|\]\]>/g,"").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#0?39;|&apos;/g,"'").replace(/&nbsp;|&#160;/g," ").replace(/&amp;/g,"&");
const txt=s=>dec(dec(s)).replace(/<(script|style)[\s\S]*?<\/\1>/gi," ").replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim();
const num=s=>+String(s).replace(/,/g,"");const M="Rs\\.? ?([\\d,]{4,9})";
const tag=(x,n)=>{const m=new RegExp("<"+n+"[^>]*>([\\s\\S]*?)</"+n+">").exec(x);return m?m[1]:""};
export function pkDay(ms){return new Date(ms+5*36e5).toISOString().slice(0,10)}
const pick=(t,res)=>{for(const r of res){const m=new RegExp(r,"i").exec(t);if(m)return num(m[1])}return null};
export function parseFeed(xml,src){const out=[];
  for(const it of xml.match(/<item[ >][\s\S]*?<\/item>/g)||[]){
    const title=txt(tag(it,"title"));if(!/gold/i.test(title)||!/per tola/i.test(title)||/\b(india|dubai|saudi|uae)\b/i.test(title))continue;
    const at=Date.parse(txt(tag(it,"pubDate")));if(!at)continue;
    let body=txt(it.replace(/<title[\s\S]*?<\/title>/,"")).replace(/\bOn (?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day, (?:the )?(?:gold|silver) price[^.]*\./gi," ");
    // current price only: "reached RsX", "settle at RsX", "holding at RsX", "to RsX per tola"
    const gold=pick(body,["gold price per tola (?:reached|remained(?: unchanged| stable)? at|stood at|settled at|was) "+M,"24-karat gold per tola \\w+(?: by Rs\\.? ?[\\d,]+)? to (?:settle at|reach) "+M,"24-karat gold holding at "+M+" per tola"])
      ??pick(title,["to "+M+" per tola","at "+M+" per tola"]);
    if(!gold||gold<1e5||gold>5e6)continue;
    const ten=pick(body,["10-gram gold was sold at "+M]);if(ten&&Math.abs(gold/ten-1.16638)>.006)continue;   // the two printed prices must agree
    let silver=pick(body,["price of silver[^.]*?(?:reach|settle at|to) "+M+" per tola","silver[^.]*?(?:remained|unchanged|stood|stable)[^.]*? at "+M+" per tola"]);if(silver&&(silver<1e3||silver>1e5))silver=null;
    // papers print yesterday's rate shortly after midnight
    const day=pkDay(new Date(at+5*36e5).getUTCHours()<7?at-864e5/3:at);
    out.push({src,gold,silver:silver||null,day,at,url:txt(tag(it,"link"))})}
  return out.sort((a,b)=>b.at-a.at)}
// newest day wins; a second source is compared only on the same day
export function combine(rows,now=Date.now()){
  const by=(k)=>{const L=rows.filter(r=>r[k]).sort((a,b)=>b.day.localeCompare(a.day)||b.at-a.at);if(!L.length)return null;const day=L[0].day,S={};
    for(const r of L)if(r.day===day&&!S[r.src])S[r.src]={src:r.src,price:r[k],url:r.url};
    const s=Object.values(S),same=s.every(x=>x.price===s[0].price);
    return{day,sources:s,price:same?s[0].price:null,check:s.length<2?"one":same?"same":"differ",old:(Date.parse(pkDay(now))-Date.parse(day))/864e5>3}};
  return{gold:by("gold"),silver:by("silver")}}
export const FEEDS=[["Business Recorder","https://www.brecorder.com/feeds/markets"],["The Nation","https://www.nation.com.pk/rss/business"]];
