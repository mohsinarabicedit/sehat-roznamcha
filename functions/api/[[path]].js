// Istikhara messages: accounts + private chat between each user and the owner. Cloudflare Pages Function + D1 (binding DB). The owner is the user row with adm=1.
const enc=new TextEncoder();
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json","cache-control":"no-store"}});
const hex=u=>[...u].map(x=>x.toString(16).padStart(2,"0")).join("");
const rnd=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
async function pbk(pass,saltHex){const k=await crypto.subtle.importKey("raw",enc.encode(pass),"PBKDF2",false,["deriveBits"]);const salt=Uint8Array.from(saltHex.match(/../g).map(h=>parseInt(h,16)));return hex(new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt,iterations:100000},k,256)))}
async function sha(t){return hex(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(t))))}
const GCID="";
let ready=null;
function init(db){return ready||(ready=db.batch([
  db.prepare("CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,hash TEXT NOT NULL,created INTEGER NOT NULL,adm INTEGER NOT NULL DEFAULT 0)"),
  db.prepare("CREATE TABLE IF NOT EXISTS sessions(th TEXT PRIMARY KEY,uid INTEGER NOT NULL,created INTEGER NOT NULL)"),
  db.prepare("CREATE TABLE IF NOT EXISTS msgs(id INTEGER PRIMARY KEY AUTOINCREMENT,uid INTEGER NOT NULL,adm INTEGER NOT NULL,kind TEXT NOT NULL,body TEXT,mime TEXT,seen INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL)"),
  db.prepare("CREATE INDEX IF NOT EXISTS ix_msgs ON msgs(uid,id)")]).then(()=>db.prepare("ALTER TABLE users ADD COLUMN gid TEXT").run().catch(()=>{})).catch(e=>{ready=null;throw e}))}
// Instant alert to the owner when someone writes for istikhara. Any channel whose variables are set in
// Cloudflare Pages > Settings > Variables and Secrets is used (several can be on together):
//  WhatsApp via CallMeBot (free):   WA_PHONE (+923001234567), WA_KEY
//  WhatsApp via TextMeBot (paid):   WA_PHONE, TMB_KEY
//  Telegram bot (free, instant):    TG_TOKEN, TG_CHAT
function notify(env,wu,text){try{const e=encodeURIComponent,P=[];
 if(env.WA_PHONE&&env.WA_KEY)P.push(fetch("https://api.callmebot.com/whatsapp.php?phone="+e(env.WA_PHONE)+"&apikey="+e(env.WA_KEY)+"&text="+e(text)));
 if(env.WA_PHONE&&env.TMB_KEY)P.push(fetch("https://api.textmebot.com/send.php?recipient="+e(env.WA_PHONE)+"&apikey="+e(env.TMB_KEY)+"&text="+e(text)));
 if(env.TG_TOKEN&&env.TG_CHAT)P.push(fetch("https://api.telegram.org/bot"+env.TG_TOKEN+"/sendMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:env.TG_CHAT,text})}));
 const p=Promise.allSettled(P);if(wu)wu(p)}catch(e){}}
export async function onRequest({request,env,waitUntil}){
  try{
    if(!env.DB)return J({err:"DB binding missing"},500);
    await init(env.DB);const db=env.DB,u=new URL(request.url),p=u.pathname.replace(/^\/api\//,"").replace(/\/$/,""),now=Date.now();
    const get=request.method==="GET";let b={};if(!get){try{b=await request.json()}catch(e){}}
    const user=async()=>{const t=(request.headers.get("authorization")||"").replace(/^Bearer /,"");if(!t)return null;return await db.prepare("SELECT u.id,u.name,u.adm FROM sessions s JOIN users u ON u.id=s.uid WHERE s.th=?").bind(await sha(t)).first()};
    const okMsg=(x)=>{if(x.audio){if(typeof x.audio!=="string"||x.audio.length>1400000)return null;return {kind:"voice",body:x.audio,mime:String(x.mime||"audio/webm").slice(0,40)}}const t=String(x.text||"").trim().slice(0,1500);return t?{kind:"text",body:t,mime:null}:null};
    if(p==="auth"&&!get){
      const name=String(b.user||"").trim().replace(/\s+/g," "),pass=String(b.pass||"");
      let row;
      if(b.act==="google"){
        if(!GCID)return J({err:"گوگل لاگ اِن ابھی چالو نہیں"},400);
        const gr=await fetch("https://oauth2.googleapis.com/tokeninfo?id_token="+encodeURIComponent(String(b.cred||"")));const gt=await gr.json().catch(()=>({}));
        if(!gr.ok||gt.aud!==GCID||!gt.sub)return J({err:"گوگل سے تصدیق نہیں ہو سکی"},401);
        row=await db.prepare("SELECT id,name FROM users WHERE gid=?").bind(gt.sub).first();
        if(!row){const nm=(String(gt.given_name||gt.name||"user").replace(/\s+/g," ").trim().slice(0,18)||"user")+" "+rnd(2),salt=rnd(16);await db.prepare("INSERT INTO users(name,salt,hash,created,gid) VALUES(?,?,?,?,?)").bind(nm,salt,rnd(32),now,gt.sub).run();row=await db.prepare("SELECT id,name FROM users WHERE gid=?").bind(gt.sub).first()}
        const tok=rnd(32);await db.prepare("INSERT INTO sessions(th,uid,created) VALUES(?,?,?)").bind(await sha(tok),row.id,now).run();return J({token:tok,name:row.name})}
      if(name.length<3||name.length>24)return J({err:"نام 3 سے 24 حروف کا ہو"},400);if(pass.length<6||pass.length>64)return J({err:"پاس ورڈ کم از کم 6 حروف کا ہو"},400);
      if(b.act==="reg"){const salt=rnd(16),hash=await pbk(pass,salt);try{await db.prepare("INSERT INTO users(name,salt,hash,created) VALUES(?,?,?,?)").bind(name,salt,hash,now).run()}catch(e){return J({err:"یہ نام پہلے سے موجود ہے"},409)}row=await db.prepare("SELECT id,name FROM users WHERE name=?").bind(name).first();notify(env,waitUntil,"استخارہ: نیا اکاؤنٹ بنا: "+name)}
      else{const r=await db.prepare("SELECT id,name,salt,hash FROM users WHERE name=?").bind(name).first();if(!r||await pbk(pass,r.salt)!==r.hash)return J({err:"نام یا پاس ورڈ غلط ہے"},401);row=r}
      const tok=rnd(32);await db.prepare("INSERT INTO sessions(th,uid,created) VALUES(?,?,?)").bind(await sha(tok),row.id,now).run();return J({token:tok,name:row.name})}
    // saving Dawat-e-Islami audio for offline use: that server sends no CORS header, so the copy would be unreadable; pass it through our own origin (only that host is allowed)
    if(p==="dl"&&get){const t=u.searchParams.get("u")||"";let tu;try{tu=new URL(t)}catch(e){return J({err:"bad"},400)}
      if(tu.protocol!=="https:"||tu.hostname!=="data2.dawateislami.net"||!/\.mp3$/.test(tu.pathname))return J({err:"نہیں ہو سکتا"},400);
      // s=1 (v136): the player listens through here so the loudness can be lifted; a part of the file is passed on as a part (x-mk-range)
      if(u.searchParams.get("s")){const g=request.headers.get("range"),r=await fetch(tu.href,{headers:g?{range:g}:{}});if(!r.ok)return J({err:"نہیں ملا"},404);const h={"content-type":"audio/mpeg","cache-control":"no-store","access-control-allow-origin":"*","accept-ranges":"bytes"};for(const k of ["content-range","content-length"]){const v=r.headers.get(k);if(v)h[k]=v}return new Response(r.body,{status:r.status,headers:h})}
      const r=await fetch(tu.href);if(!r.ok)return J({err:"نہیں ملا"},404);return new Response(r.body,{headers:{"content-type":"audio/mpeg","cache-control":"no-store"}})}
    const us=await user();if(!us)return J({err:"لاگ اِن کریں"},401);
    if(p==="me"&&get)return J({name:us.name,adm:us.adm?1:0});
    if(p.startsWith("admin/")){
      if(!us.adm)return J({err:"اجازت نہیں"},401);
      if(p==="admin/reset"&&!get){const id=+b.u;const tg=await db.prepare("SELECT adm FROM users WHERE id=?").bind(id).first();if(!tg||tg.adm)return J({err:"نہیں ہو سکتا"},400);const pw=String(Math.floor(100000+Math.random()*900000)),salt=rnd(16);await db.prepare("UPDATE users SET salt=?,hash=? WHERE id=? AND adm=0").bind(salt,await pbk(pw,salt),id).run();await db.prepare("DELETE FROM sessions WHERE uid=?").bind(id).run();return J({pass:pw})}
      if(p==="admin/users"&&get){const r=await db.prepare("SELECT u.id,u.name,(SELECT COUNT(*) FROM msgs m WHERE m.uid=u.id AND m.adm=0 AND m.seen=0) AS unread,(SELECT MAX(id) FROM msgs m WHERE m.uid=u.id) AS last FROM users u ORDER BY unread DESC,last DESC").all();return J({users:r.results})}
      if(p==="admin/msgs"&&get){const id=+u.searchParams.get("u");const r=await db.prepare("SELECT id,adm,kind,CASE WHEN kind='text' THEN body END AS body,created FROM msgs WHERE uid=? ORDER BY id").bind(id).all();await db.prepare("UPDATE msgs SET seen=1 WHERE uid=? AND adm=0").bind(id).run();return J({msgs:r.results})}
      if(p==="admin/send"&&!get){const m=okMsg(b);if(!m)return J({err:"پیغام خالی ہے"},400);await db.prepare("INSERT INTO msgs(uid,adm,kind,body,mime,seen,created) VALUES(?,1,?,?,?,0,?)").bind(+b.u,m.kind,m.body,m.mime,now).run();return J({ok:1})}
    }
    if(p==="audio"&&get){const id=+u.searchParams.get("id"),m=await db.prepare("SELECT uid,body,mime FROM msgs WHERE id=? AND kind='voice'").bind(id).first();if(!m)return J({err:"نہیں ملا"},404);
      if(!us.adm&&us.id!==m.uid)return J({err:"اجازت نہیں"},401);
      const bin=atob(m.body),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return new Response(a,{headers:{"content-type":m.mime||"audio/webm","cache-control":"private, no-store"}})}
    if(p==="msgs"&&get){const r=await db.prepare("SELECT id,adm,kind,CASE WHEN kind='text' THEN body END AS body,created FROM msgs WHERE uid=? ORDER BY id").bind(us.id).all();await db.prepare("UPDATE msgs SET seen=1 WHERE uid=? AND adm=1").bind(us.id).run();return J({msgs:r.results,name:us.name})}
    if(p==="send"&&!get){const m=okMsg(b);if(!m)return J({err:"پیغام خالی ہے"},400);
      const c=await db.prepare("SELECT COUNT(*) AS n FROM msgs WHERE uid=? AND adm=0 AND created>?").bind(us.id,now-36e5).first();if(c.n>=30)return J({err:"کچھ دیر بعد کوشش کریں"},429);
      const un=await db.prepare("SELECT COUNT(*) AS n FROM msgs WHERE uid=? AND adm=0 AND seen=0").bind(us.id).first();await db.prepare("INSERT INTO msgs(uid,adm,kind,body,mime,seen,created) VALUES(?,0,?,?,?,0,?)").bind(us.id,m.kind,m.body,m.mime,now).run();if(!un.n)notify(env,waitUntil,"استخارہ: "+us.name+" کا نیا "+(m.kind==="voice"?"صوتی پیغام":"پیغام")+" آیا ہے۔ ایپ میں استخارہ کھول کر دیکھیں۔");return J({ok:1})}
    return J({err:"نہیں ملا"},404);
  }catch(e){return J({err:"سرور میں خرابی"},500)}}
