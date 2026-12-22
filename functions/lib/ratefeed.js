// Reads the All-Pakistan (Karachi) Gems and Jewellers Sarafa Association rate out of two newspapers' public RSS feeds and Dunya News' business page.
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
// Dunya News has no feed: its business page lists the stories, the story carries date, gold and silver
export const DUNYA="https://dunyanews.tv/en/Business";
export function dunyaLinks(h){return [...new Set((h.match(/\/Business\/\d+-[a-z0-9-]*gold[a-z0-9-]*/gi)||[]))].sort((a,b)=>num(b.split("/")[2].split("-")[0])-num(a.split("/")[2].split("-")[0])).slice(0,3).map(x=>"https://dunyanews.tv/en"+x)}
const MON=["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
export function parseDunya(h,url){
  let t=txt(h);const i=t.search(/Added on \d/);if(i<0)return[];t=t.slice(i);const e=t.indexOf("Browse Topics");if(e<0)return[];t=t.slice(0,e);
  const d=/Added on (\d{1,2}) ([A-Za-z]{3})\w* (\d{2}),? (\d{1,2}):(\d{2})/.exec(t);if(!d||MON.indexOf(d[2].toLowerCase())<0)return[];
  const at=Date.UTC(2000+ +d[3],MON.indexOf(d[2].toLowerCase()),+d[1],+d[4],+d[5])-5*36e5;
  // both the tola and the 10-gram price must be there and agree, so a change or a world price is never taken for the rate
  const one=(k,lo,hi)=>{for(const m of t.matchAll(new RegExp("price of "+k+"[^.]*?(?:to|at) "+M+" per tola[^.]*?(?:to|at) "+M,"gi"))){const a=num(m[1]),b=num(m[2]);if(a>=lo&&a<=hi&&Math.abs(a/b-1.16638)<=.006)return a}return null};
  const gold=one("gold",1e5,5e6),silver=one("silver",1e3,1e5);if(!gold&&!silver)return[];
  return[{src:"Dunya News",gold,silver,day:pkDay(new Date(at+5*36e5).getUTCHours()<7?at-864e5/3:at),at,url}]}
// newest day wins; a second source is compared only on the same day
export function combine(rows,now=Date.now()){
  const by=(k)=>{const L=rows.filter(r=>r[k]).sort((a,b)=>b.day.localeCompare(a.day)||b.at-a.at);if(!L.length)return null;const day=L[0].day,S={};
    for(const r of L)if(r.day===day&&!S[r.src])S[r.src]={src:r.src,price:r[k],url:r.url};
    const s=Object.values(S),same=s.every(x=>x.price===s[0].price);
    return{day,sources:s,price:same?s[0].price:null,check:s.length<2?"one":same?"same":"differ",old:(Date.parse(pkDay(now))-Date.parse(day))/864e5>3}};
  return{gold:by("gold"),silver:by("silver")}}
export const FEEDS=[["Business Recorder","https://www.brecorder.com/feeds/markets"],["The Nation","https://www.nation.com.pk/rss/business"]];
