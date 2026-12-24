/* زکوٰۃ کیلکولیٹر: screen only. The rules are in zk-calc.js (Bahar-e-Shariat pages), the day's rate comes from /api/rate. */
(function(){
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const RS=n=>Math.round(n).toLocaleString("en-PK"),W=n=>String(+(+n).toFixed(3)),T=ZKC.TOLA;
const css=`#vZk .zkH{font-size:16px;color:var(--tl);font-weight:600;margin:16px 0 4px;display:flex;justify-content:space-between;align-items:center;gap:8px}#vZk .zkI{display:flex;align-items:center;gap:8px;margin:6px 0}#vZk .zkI label{flex:1;font-size:16.5px;line-height:1.8}#vZk .zkI label small{display:block;color:var(--mut);font-size:14px}#vZk .zkI input{width:128px;flex:none;direction:ltr;text-align:center;font-family:Almarai,Arial,sans-serif}#vZk .zkI select{width:98px;flex:none;min-height:44px;border-radius:10px;border:1px solid var(--ln);background:var(--bg);color:var(--ink);font:inherit;font-size:15.5px;padding:0 6px}
#vZk .zkU{display:inline-flex;border:1px solid rgba(230,196,110,.3);border-radius:20px;overflow:hidden}#vZk .zkU button{background:none;border:0;color:var(--mut);font:inherit;font-size:15px;min-height:36px;padding:0 14px;cursor:pointer}#vZk .zkU button[aria-pressed=true]{background:var(--tl);color:#0a0f1d;font-weight:600}
#vZk .zkP{border:1px solid rgba(230,196,110,.3);border-radius:16px;padding:10px 12px;margin:10px 0;background:rgba(255,255,255,.04)}#vZk .zkS{font-size:15px;line-height:2;color:var(--mut);margin:4px 0}#vZk .zkS b{color:var(--ink)}#vZk .zkS a{color:var(--tl)}#vZk .zkW{color:#ffc2ae;font-size:15px;line-height:2;margin:4px 0}
#vZk .zkO{border-radius:18px;padding:14px;margin:14px 0;border:1.5px solid rgba(230,196,110,.6);background:linear-gradient(150deg,#1b2a4a,#121a30);text-align:center}#vZk .zkO.no{border-color:var(--ln)}#vZk .zkO h3{margin:0;font-size:18px;color:var(--tl);line-height:2}#vZk .zkO .n{font-size:32px;font-weight:700;color:#fff3cf;direction:ltr;font-family:Almarai,Arial,sans-serif;margin:4px 0}#vZk .zkO p{font-size:16px;line-height:2.1;margin:4px 0}#vZk .zkO table{width:100%;border-collapse:collapse;font-size:15.5px;margin:8px 0}#vZk .zkO td{padding:5px 2px;border-top:1px solid rgba(255,255,255,.08);text-align:start;line-height:1.9}#vZk .zkO td:last-child{direction:ltr;text-align:end;font-family:Almarai,Arial,sans-serif;white-space:nowrap}
#vZk .zkL{background:none;border:0;color:var(--tl);font:inherit;font-size:15px;min-height:36px;padding:0 6px;cursor:pointer;text-decoration:underline;text-underline-offset:5px}#vZk ol.zkSt{margin:6px 0;padding-inline-start:22px;font-size:16.5px;line-height:2.2}#vZk .zkAdd{background:none;border:1px dashed rgba(230,196,110,.5);border-radius:20px;color:var(--tl);font:inherit;font-size:15px;min-height:40px;padding:0 14px;cursor:pointer}#vZk details{border:1px solid var(--ln);border-radius:14px;padding:4px 12px;margin:8px 0}#vZk summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-size:16px;color:var(--tl)}`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
const B=(pg,n,t)=>`<button type="button" class="zkL" data-b="${pg}/${n}">${t||"کتاب کی عبارت"} (صفحہ ${pg}، مسئلہ ${n})</button>`;
let tab="m",R=null,rTried=0;const KS=[24,22,21,20,18,16,14];
/* his money figures stay on this phone only: own storage key, never part of the synced settings */
let ZD=null;const Z=()=>{if(!ZD){try{ZD=JSON.parse(localStorage.getItem("mk-zakat")||"null")}catch(e){}if(!ZD||!Array.isArray(ZD.gold)||!ZD.gold.length||!ZD.us)ZD={u:"t",gold:[{w:"",k:24}],us:{w:"full"}}}return ZD};
const save1=()=>{try{localStorage.setItem("mk-zakat",JSON.stringify(ZD))}catch(e){}};
const inp=(k,l,s,ph)=>`<div class="zkI"><label for="zk_${k}">${l}${s?`<small>${s}</small>`:""}</label><input id="zk_${k}" type="number" min="0" step="any" inputmode="decimal" data-k="${k}" value="${esc(Z()[k]||"")}" placeholder="${ph||"0"}"></div>`;
const day=d=>{const x=new Date(d+"T12:00:00");return isNaN(x)?d:x.toLocaleDateString("ur-PK",{day:"numeric",month:"long",year:"numeric"})};
async function rate(){if(R||rTried&&Date.now()-rTried<6e4)return;rTried=Date.now();try{const r=await fetch("api/rate",{cache:"no-store"}),j=await r.json();if(!r.ok||!j.ok)throw 0;R=j}catch(e){R=null}
  const el=$("zkRate");if(el){el.innerHTML=rateBox();out()}}
/* a price is filled in by itself only when it is fresh and the sources agree; his own number always wins */
const fresh=m=>R&&R[m]&&R[m].price&&!R[m].old&&R[m].check!=="differ"?R[m].price:0;
const price=m=>+Z()[m==="gold"?"gp":"sp"]||fresh(m);
const SRC={"Business Recorder":"بزنس ریکارڈر","The Nation":"دی نیشن","Dunya News":"دنیا نیوز"};
function rLine(m,n){const own=+Z()[m==="gold"?"gp":"sp"],r=R&&R[m];if(own)return`<p class="zkS">${n}: <b>آپ کی لکھی ہوئی قیمت</b>${fresh(m)?` <button type="button" class="zkL" data-rs="${m}">آج کی خبر والی قیمت لگائیں (${RS(fresh(m))})</button>`:""}</p>`;
  if(!R)return"";if(!r||!r.sources||!r.sources.length)return`<p class="zkW">${n} کی قیمت ابھی نہیں ملی، خود لکھیں۔</p>`;
  const src=r.sources.map(s=>`${esc(SRC[s.src]||s.src)} (${RS(s.price)})`).join("، ");
  if(r.check==="differ")return`<p class="zkW">${n}: ذرائع میں فرق ہے: ${src}۔ صرافہ بازار سے پوچھ کر خود لکھیں۔</p>`;
  if(r.old)return`<p class="zkW">${n}: ملی ہوئی قیمت پرانی ہے (${day(r.day)}): ${src}۔ آج کی قیمت خود لکھیں۔</p>`;
  return`<p class="zkS">${n}: <b>${RS(r.price)} روپے</b> فی تولہ · ${day(r.day)} · ${src}${r.check==="same"?" ✓ دونوں ایک جیسے":" · دوسرا ذریعہ آج نہیں ملا"}</p>`}
function rateBox(){const g=fresh("gold"),s=fresh("silver"),z=Z();return`<div class="zkH" style="margin-top:0"><span>آج کی قیمت، فی تولہ</span></div>
  <div class="zkI"><label for="zk_gp">سونا 24 کیرٹ</label><input id="zk_gp" type="number" min="0" step="any" inputmode="decimal" data-k="gp" value="${esc(z.gp||g||"")}" placeholder="قیمت لکھیں"></div>
  <div class="zkI"><label for="zk_sp">چاندی</label><input id="zk_sp" type="number" min="0" step="any" inputmode="decimal" data-k="sp" value="${esc(z.sp||s||"")}" placeholder="قیمت لکھیں"></div>
  <div id="zkRS">${rSrc()}</div>`}
const rSrc=()=>(!R?`<p class="zkW">${rTried&&!R&&navigator.onLine&&Date.now()-rTried<9000&&!rate.done?"آج کی قیمت دیکھی جا رہی ہے…":"آج کی قیمت خود بخود نہیں آ سکی۔ صرافہ بازار کی قیمت خود لکھیں۔"}</p>`:"")+rLine("gold","سونا")+rLine("silver","چاندی")+(R?`<p class="zkS">نرخ: ${esc(R.by)}</p>`:"");
const tl=w=>{w=+w||0;return Z().u==="g"?w/T:w},un=()=>Z().u==="g"?"گرام":"تولہ";
function money(){const z=Z();return`<div class="zkP" id="zkRate">${rateBox()}</div>
  <div class="zkH"><span>سونا</span><span class="zkU" role="group" aria-label="وزن"><button type="button" data-u="t" aria-pressed="${z.u!=="g"}">تولہ</button><button type="button" data-u="g" aria-pressed="${z.u==="g"}">گرام</button></span></div>
  ${z.gold.map((g,i)=>`<div class="zkI"><label for="zkg${i}">وزن (${un()})</label><select data-gk="${i}" aria-label="کیرٹ">${KS.map(k=>`<option value="${k}"${+g.k===k?" selected":""}>${k} کیرٹ</option>`).join("")}</select><input id="zkg${i}" type="number" min="0" step="any" inputmode="decimal" data-gw="${i}" value="${esc(g.w||"")}" placeholder="0"></div>`).join("")}
  <button type="button" class="zkAdd" id="zkGA">+ دوسرے کیرٹ کا سونا</button>
  <div class="zkH"><span>چاندی</span></div>${inp("silver",`وزن (${un()})`)}
  <div class="zkH"><span>رقم اور مال (روپے)</span></div>${inp("cash","نقد رقم اور بینک")}${inp("goods","تجارت کا مال","بیچنے کی نیت سے خریدا ہوا، آج کی قیمت پر")}${inp("lent","لوگوں سے لینا ہے","دیا ہوا قرض یا بیچے ہوئے مال کی رقم")}${inp("debt","لوگوں کا دینا ہے","آپ پر قرض، ابھی ادا کرنا ہے")}
  <div id="zkOut"></div>
  <details><summary>حساب کیسے ہوتا ہے؟</summary><ol class="zkSt">
  <li>سونے کا نصاب ساڑھے سات تولہ، چاندی کا ساڑھے باون تولہ ہے۔ زکوٰۃ چالیسواں حصہ ہے۔ ${B(902,1)}</li>
  <li>صرف سونا یا صرف چاندی ہو تو وزن دیکھا جاتا ہے، قیمت نہیں۔ ${B(902,1)}</li>
  <li>نصاب سے اوپر جو بڑھے، اس پر زکوٰۃ تب ہے جب وہ نصاب کا پانچواں حصہ ہو: سونا ڈیڑھ تولہ، چاندی ساڑھے دس تولہ۔ ${B(903,5)}</li>
  <li>نقد رقم اور تجارت کا مال قیمت سے دیکھے جاتے ہیں کہ سونے یا چاندی کے نصاب کو پہنچیں۔ ${B(903,4,"تجارت کا مال")} ${B(905,9,"رائج پیسے")}</li>
  <li>سونا، چاندی، رقم الگ الگ کم ہوں تو قیمت لگا کر ملائے جاتے ہیں۔ ${B(904,8)}</li>
  <li>جو قرض ابھی دینا ہے وہ پہلے نکالا جاتا ہے۔ ${B(878,17)} میعادی قرض (جس کی تاریخ مقرر ہے): ${B(879,19,"میعادی قرض")}</li>
  <li>جو رقم لوگوں سے لینی ہے: ${B(905,10,"کب واجب، کب ادا")}</li>
  <li>گھر، پہننے کے کپڑے، گھر کا سامان، سواری: ${B(880,26,"حاجتِ اصلیہ")}</li></ol></details>`}
function out(){const o=$("zkOut");if(!o)return;const z=Z(),gp=price("gold"),sp=price("silver"),r=ZKC.wealth({gold:z.gold.map(g=>({w:tl(g.w),k:g.k})),silver:tl(z.silver),cash:z.cash,goods:z.goods,lent:z.lent,debt:z.debt,gp,sp});
  if(r.state==="empty"){o.innerHTML=`<div class="zkO no"><p>اوپر جو چیز آپ کے پاس ہے صرف وہ لکھیں، حساب یہاں آئے گا۔</p></div>`;return}
  if(r.state==="price"){o.innerHTML=`<div class="zkO no"><h3>پہلے آج کی قیمت لکھیں</h3><p>${[r.needG?"سونے":"",r.needS?"چاندی":""].filter(Boolean).join(" اور ")} کی فی تولہ قیمت کے بغیر یہ حساب نہیں ہو سکتا۔</p></div>`;return}
  const row=(a,b)=>`<tr><td>${a}</td><td>${b}</td></tr>`,nis=ZKC.SN*sp;let h="";
  if(r.state==="yes"){
    const why=r.parts.map(p=>p.k==="gold"?"سونا ساڑھے سات تولہ یا اس سے زیادہ ہے":p.k==="silver"?"چاندی ساڑھے باون تولہ یا اس سے زیادہ ہے":`${r.mode==="mix"?"سب ملا کر قیمت":"قیمت"} ${p.k==="joinS"?"چاندی":"سونے"} کے نصاب کے حساب میں آتی ہے`);
    const L={gold:"سونا",silver:"چاندی",joinS:"باقی مال، چاندی کے حساب سے",joinG:"باقی مال، سونے کے حساب سے"};
    h=`<div class="zkO"><h3>زکوٰۃ فرض ہے، اگر سال پورا ہو چکا ہے</h3><div class="n">Rs ${RS(r.zakat)}</div><p>وجہ: ${[...new Set(why)].join("، اور ")}۔</p>
    <table>${debtRow(r,row)}${r.parts.map(p=>row(`${L[p.k]} (${W(p.t)} تولہ)`,"Rs "+RS(p.v))).join("")}${row("جس پر زکوٰۃ ہے","Rs "+RS(r.base))}${row("اس کا چالیسواں حصہ","Rs "+RS(r.zakat))}${r.free>.5?row("پانچویں حصے سے کم، اس پر زکوٰۃ نہیں","Rs "+RS(r.free)):""}</table>
    ${r.full-r.zakat>.5?`<p>پورے مال کا ڈھائی فیصد گنیں تو <b>Rs ${RS(r.full)}</b> بنتا ہے۔ فرق اس لیے ہے کہ کتاب میں نصاب کے بعد پانچویں حصے سے کم بڑھا ہوا مال معاف لکھا ہے۔</p>${B(903,5)}`:B(903,3)}</div>`}
  else{const t=r.reason==="gold"?`صرف سونا ہے اور ${W(r.nG)} تولہ ہے۔ سونے کا نصاب ساڑھے سات تولہ ہے۔`:r.reason==="silver"?`صرف چاندی ہے اور ${W(r.nS)} تولہ ہے۔ چاندی کا نصاب ساڑھے باون تولہ ہے۔`:r.reason==="debt"?"قرض نکالنے کے بعد کچھ نہیں بچتا۔":`کل مال Rs ${RS(r.net)} ہے۔ چاندی کا نصاب آج Rs ${RS(nis)} ہے، مال اس سے کم ہے۔`;
    h=`<div class="zkO no"><h3>اس حساب سے زکوٰۃ فرض نہیں</h3><p>وجہ: ${t}</p>${r.debt>0&&r.reason!=="debt"?`<p>قرض Rs ${RS(r.debt)} پہلے نکالا گیا ہے۔</p>`:""}${r.reason==="debt"?B(878,17):B(902,1)}</div>`}
  o.innerHTML=h+NOTE}
const debtRow=(r,row)=>r.debt>0?row("قرض جو نکالا گیا","Rs "+RS(r.debt)):"";
const NOTE=`<p class="foot" style="text-align:start">آپ کی لکھی ہوئی رقمیں صرف اسی فون میں رہتی ہیں۔ نصاب پر چاند کا پورا سال گزرنا شرط ہے۔ یہ حساب بہارِ شریعت، جلد 1، حصہ 5 کے مطابق ہے، آپ کی صورت الگ ہو تو سنی مفتی صاحب سے پوچھ لیں۔</p>`;
function ushr(){const u=Z().us;return`<p class="msg">فصل، پھل یا سبزی کی پیداوار لکھیں (من، کلو یا روپے، جو آپ گنتے ہیں)۔</p>${inp("uq","کل پیداوار","خرچہ نکالے بغیر")}
  <div class="seg" role="group" aria-label="پانی"><button type="button" data-uw="full" aria-pressed="${u.w!=="half"}">بارش، نہر، نالے کا پانی</button><button type="button" data-uw="half" aria-pressed="${u.w==="half"}">ڈول، چرسہ یا خریدا ہوا پانی</button></div><div id="zkOut"></div>
  <details open><summary>حساب کیسے ہوتا ہے؟</summary><ol class="zkSt"><li>بارش یا نہر نالے کے پانی والی زمین: دسواں حصہ۔ ڈول، چرسے سے یا خرید کر پانی دیا ہو: بیسواں حصہ۔ دونوں طرح کا پانی ہو تو جس کا زیادہ ہو اس کا حساب۔ ${B(917,13)}</li><li>اس میں سال گزرنا شرط نہیں، ہر فصل پر ہے۔ ${B(917,10)}</li><li>اس میں نصاب بھی شرط نہیں۔ ${B(917,11)}</li><li>کھیتی کا خرچہ نکالے بغیر کل پیداوار پر ہے۔ ${B(918,16)}</li><li>ٹیوب ویل کا نام کتاب میں نہیں ہے، اس کا حکم مفتی صاحب سے پوچھ لیں۔</li></ol></details>`}
function outU(){const o=$("zkOut"),q=+Z().uq||0,h=Z().us.w==="half";if(!o)return;o.innerHTML=q>0?`<div class="zkO"><h3>${h?"نصف عشر: بیسواں حصہ":"عشر: دسواں حصہ"}</h3><div class="n">${W(ZKC.ushr(q,h?"half":"full"))}</div><p>${W(q)} میں سے۔ وجہ: ${h?"پانی محنت یا قیمت سے دیا گیا":"بارش یا نہر کا پانی"}۔</p></div>`:""}
function animals(){return`<p class="msg">صرف وہ جانور جو سال کا زیادہ حصہ باہر مفت چرتے ہوں اور دودھ، بچے یا فربہ کرنے کے لیے رکھے ہوں (سائمہ)۔ ${B(892,1,"سائمہ")}</p>${inp("cow","گائے اور بھینس","دونوں ملا کر تعداد")}${inp("goat","بکری، بھیڑ، دنبہ","سب ملا کر تعداد")}${inp("camel","اونٹ","تعداد")}<div id="zkOut"></div>
  <details open><summary>حساب کیسے ہوتا ہے؟</summary><ol class="zkSt"><li>گائے، بھینس: 30 سے کم پر زکوٰۃ نہیں۔ ${B(895,1)} ${B(896,2,"بھینس")}</li><li>بکری، بھیڑ، دنبہ: 40 سے کم پر زکوٰۃ نہیں۔ ${B(896,1)} ${B(897,3,"بھیڑ، دنبہ")}</li><li>اونٹ: 5 سے کم پر زکوٰۃ نہیں۔ ${B(893,1)}</li><li>بیچنے کے لیے خریدے ہوئے جانور تجارت کا مال ہیں، انھیں «مال» والے خانے میں قیمت سے لکھیں۔ ${B(903,4,"تجارت کا مال")}</li></ol></details>`}
function outA(){const o=$("zkOut");if(!o)return;const z=Z(),n=k=>Math.floor(+z[k]||0),L=a=>a.map(x=>`${x[0]} ${x[1]}`).join(" + ");let h="";
  const box=(t,k,min,due)=>{if(!n(k))return"";h+=due?`<div class="zkO"><h3>${t}: ${n(k)}</h3><p style="font-size:18px;color:#fff3cf">${due}</p><p>وجہ: تعداد ${min} یا اس سے زیادہ ہے، اگر سال پورا ہو چکا ہے۔</p></div>`:`<div class="zkO no"><h3>${t}: ${n(k)}</h3><p>زکوٰۃ نہیں، کیونکہ نصاب ${min} ہے۔</p></div>`};
  box("گائے، بھینس","cow",30,ZKC.cows(n("cow")).map(L).join("<br>یا<br>"));const g=ZKC.goats(n("goat"));box("بکری، بھیڑ، دنبہ","goat",40,g?`${g} بکری یا بکرا (ایک سال سے کم نہ ہو)`:"");box("اونٹ","camel",5,L(ZKC.camels(n("camel"))));o.innerHTML=h}
const upd=()=>tab==="m"?out():tab==="u"?outU():outA();
function render(){document.querySelectorAll("#zkSeg button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.t===tab)));$("zkBox").innerHTML=tab==="m"?money():tab==="u"?ushr():animals();upd()}
$("zkSeg").onclick=e=>{const b=e.target.closest("[data-t]");if(b){tab=b.dataset.t;render()}};
$("zkBox").oninput=e=>{const i=e.target,z=Z();if(i.dataset.k){z[i.dataset.k]=i.value;if(i.dataset.k==="gp"||i.dataset.k==="sp"){const x=$("zkRS");if(x)x.innerHTML=rSrc()}}else if(i.dataset.gw)z.gold[+i.dataset.gw].w=i.value;else if(i.dataset.gk)z.gold[+i.dataset.gk].k=+i.value;else return;upd();clearTimeout(save1.t);save1.t=setTimeout(save1,500)};
$("zkBox").onclick=e=>{const b=e.target.closest("button");if(!b)return;const z=Z(),d=b.dataset;
  if(d.b){const[p,n]=d.b.split("/");rzOpenAt(+p,+n);return}
  if(d.u){if(d.u!==z.u){const f=w=>w?String(+((d.u==="g"?w*T:w/T)).toFixed(4)):"";z.gold.forEach(g=>g.w=f(g.w));z.silver=f(z.silver);z.u=d.u}}else if(b.id==="zkGA"){z.gold.push({w:"",k:22})}else if(d.uw)z.us.w=d.uw;else if(d.rs){z[d.rs==="gold"?"gp":"sp"]=""}else return;save1();render()};
/* a typed price is for that day only: next day the field is free again */
window.zkInit=()=>{const z=Z(),t=new Date().toDateString();if((z.gp||z.sp)&&z.pd!==t){z.gp=z.sp=""}z.pd=t;render();rate().then(()=>{rate.done=1;const x=$("zkRS");if(x)x.innerHTML=rSrc()})};
})();
