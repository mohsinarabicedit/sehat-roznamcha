/* روزے کے مسائل: the search itself (no screen code; tested by tests/search.test.js). It only finds the books' own text, it never writes an answer. */
(function(root,f){if(typeof module==="object"&&module.exports)module.exports=f();else root.RZC=f()})(typeof self!=="undefined"?self:this,function(){
const norm=s=>String(s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0654\u0610-\u061A\u06D6-\u06ED\u200B-\u200F\u0640]/g,"").replace(/[يىئ]/g,"ی").replace(/ك/g,"ک").replace(/[هةۃۂھہە]/g,"ہ").replace(/[أإآٱ]/g,"ا").replace(/ؤ/g,"و").replace(/ء/g,"").replace(/[^\u0621-\u06D3a-z0-9]+/g," ").replace(/ی+/g,"ی").trim();
// روزہ/روزے/روزوں, آنکھ/آنکھیں/آنکھوں ... to one form; only endings are cut
const stem=w=>{if(w.length<4)return w;for(const e of["یوں","یاں","وں","یں","اں","ے","ہ","ا","ی"])if(w.endsWith(e)&&w.length-e.length>=3)return w.slice(0,-e.length);return w};
const key=s=>norm(s).split(" ").filter(Boolean).map(stem).join(" ");
const STOP=new Set("کے کی کا کو میں سے پر اور یا ہے ہیں ہو ہوں ہوا ہوی ہوتا ہوتی تھا تھی تھے کیا کیسے کیسا کیسی کون کونسی کونسا سا سی بارے متعلق بتایں بتاو چاہیے چاہیے مجہے ہمیں کچہ کوی جو وہ یہ اس ان والی والا والے تو نے گا گی گے بہی ہی اگر کر کرے کرنا کرنے کرتے کرنی جاے جاتا جاتی جاتے گیا گی گیے رہے رہا لیے لیا لی دے دیا دیں کب کیوں کتنا کتنے کتنی شخص مسلہ مسایل حکم سوال جواب بعد پہلے وقت دوران ساتہ ایک دو طرح حالت حال صورت آدمی بندہ جس جن جب تک نہ نہیں بن ہم میرا میری میرے مہربانی سکتا سکتی سکتے سکے سکا سکیں رکھ رکھے رکھنا رکھنے رکھنی رکھتا رکھا رکھی رکھوں چھوڑ چھوڑنا چھوڑے چھوڑنے آ آنا آنے آئے آیا آئی آگئی آگیا گئی لگانا لگانے لگا لگوانا لگوانے لگائے ڈالنا ڈالنے ڈالا ڈالے دینا دینے جائز ناجائز ضروری لازم فرض واجب پڑھ لینا لینے ہونا ہونے ہوگا ہوگی ہوجائے ہوگیا ہوگئی کروں کریں کسی تمام سب مجھ اپنے اپنی اپنا اس کچھ فرق باوجود ka ki ke ko se me mein men main hai hain ho kya kia ya aur agar to par per kar karna karne jata jati jaye gaya wala koi nahi na aa aaye ajaye jaaye ana aana hota hoti hua hui karke sakta sakti sakte sake rakh rakhna rakhne lag lagana dalna dalne dena lena liya li diya kitna kaise kaisa hukum hukm masla masail jayez jaiz gai gayi hoga hogi hogaya ho gya".split(" ").map(norm).map(stem));
/* words that mean the same: people's word first, then the words of the two books. w = weight (generic words weigh little) */
const G=[
 {w:.25,v:["روزہ","روزے","صوم","roza","rozay","roze","rozah","fast","fasting"]},{w:.25,v:["رمضان","ramzan","ramadan"]},
 {w:.6,k:"break",v:["ٹوٹ","ٹوٹنا","ٹوٹتا","ٹوٹے","ٹوٹے گا","ٹوٹ جاتا","توڑ","توڑنا","توڑنے","توڑا","فاسد","جاتا رہا","جاتا رہے گا","جاتا رہتا","روزہ گیا","خراب","tut","toot","tootta","tutta","toot jata","tut jata","torna","break"]},
 {v:["الٹی","قے","قی","متلی","ulti","qai","qay","vomit","vomiting"]},
 {v:["بھول کر","بھولے","بھول","غلطی سے کھا","یاد نہ رہا","یاد نہیں","bhool","bhul","bhool kar"]},
 {v:["کھانا","کھایا","کھا لیا","کھا لیں","کھاپی","کھائے","کھانے","khana","khaya","kha"],w:.5},{v:["پانی","pani","water"],w:.45},{v:["پینا","پیا","پی لیا","پینے","پئے","پی لے","pina","piya"],w:.5},
 {v:["سگریٹ","سگرٹ","حقہ","شیشہ","بیڑی","سگار","چرٹ","دھواں","تمباکو نوشی","ویپ","cigarette","cigrate","sigret","smoking","huqqa","vape"]},
 {v:["پان","تمباکو","گٹکا","نسوار","naswar","paan","gutka","tambaku"]},
 {v:["تھوک","لعاب","رال","thook","thuk","saliva"]},{v:["بلغم","balgham","رینٹھ","کھنکار"]},
 {v:["دانت","ڈاڑھ","dant","daant","tooth"]},{v:["خون","khoon","khun","blood"]},
 {v:["فصد","پچھنے","پچھنا","سنگی","حجامہ","خون دینا","خون نکلوانا","خون نکالنا","بلڈ ٹیسٹ","خون کا عطیہ","hijama","cupping"]},
 {v:["مسواک","برش","دانت صاف","miswak","brush"]},{v:["کلی","غرارہ","غرارے","کلّی","kulli","gargle"]},{v:["ناک","نتھنوں","نتھنے","naak","nose"]},
 {v:["کان","کانوں","kaan","ear"]},{v:["آنکھ","سرمہ","سُرمہ","کاجل","aankh","ankh","surma","kajal"]},{v:["تیل","tel","oil"]},
 {v:["خوشبو","عطر","مشک","گلاب","پرفیوم","سونگھنا","سونگھے","سونگھی","khushbu","perfume","attar","itr"]},{v:["دھونی","اگربتی","اگر بتی","لوبان","بخور","عود","دھواں سونگھ","agarbatti"]},
 {v:["غسل","نہانا","نہایا","نہائے","نہا لے","نہا","nahana","ghusl"]},{v:["جنابت","جنب","ناپاک","ناپاکی","غسل فرض","janabat","napak"]},
 {v:["احتلام","نائٹ فال","ehtelam","ihtilam","nightfall"]},{v:["انزال","منی","مشت زنی","جلق","ہاتھ سے منی","manzi","mani"]},
 {v:["جماع","ہمبستری","ہم بستری","صحبت","مباشرت","وطی","ازدواجی","jima","humbistari","hambistari","sex"]},{v:["بوسہ","چومنا","گلے لگانا","گلے لگایا","bosa","kiss"]},
 {v:["حیض","ماہواری","مہینہ آنا","پیریڈ","ایام مخصوصہ","haiz","periods","period","mahwari"]},{v:["نفاس","زچگی","ولادت","nifas"]},
 {v:["حمل","حاملہ","حمل والی","pregnant","pregnancy","پیٹ سے","hamla","hamila"]},{v:["دودھ پلانا","دودھ پلانے","دودھ پلاتی","بچے کو دودھ","doodh pilane","doodh pilana","breastfeeding"]},
 {v:["عورت","بیوی","خاتون","aurat","biwi","woman"],w:.3},{v:["منہ","مونھ","منھ","muh","munh","moonh","mouth"],w:.5},{v:["چھوڑا ہوا","چھوٹے ہوئے","چھوٹ گئے","رہ گئے","پچھلے روزے"],w:.6},{v:["شوہر","خاوند","shohar","husband"]},
 {v:["بیمار","مریض","مرض","بیماری","شوگر","بخار","ذیابیطس","bemar","bimar","mareez","sugar","sick","bukhar"]},{v:["دوا","دوائی","گولی","dawa","dawai","medicine"]},{v:["زخم","مرہم","zakhm"]},{v:["منجن","ٹوتھ پیسٹ","پیسٹ","toothpaste","tooth paste","paste"]},{v:["غوطہ","ڈبکی","تیرنا","تیراکی","swimming"]},{v:["کان کا میل","تنکا"]},{v:["ڈکار","dakar"]},{v:["خشکی","ہونٹ"]},{v:["تراویح","taraweeh"]},
 {v:["بوڑھا","بوڑھے","بوڑھی","بڑھاپا","شیخ فانی","ضعیف","عمر رسیدہ","بزرگ","کمزور بوڑھا","boorha","burha","buzurg","old"]},{v:["کمزور","کمزوری","ضعف","kamzor","kamzori"]},
 {v:["سفر","مسافر","safar","musafir","travel"]},{v:["بھوک","bhook","hunger"]},{v:["پیاس","pyas","thirst"]},{v:["سانپ","saanp","snake"]},
 {v:["قضا","قضاء","qaza","qada"]},{v:["کفارہ","کفارے","ساٹھ روزے","kaffara","kafara","kaffarah"]},{v:["فدیہ","فدیے","fidya","fidyah"]},
 {v:["نیت","ارادہ","niyat","niyyat","intention"]},{v:["سحری","سحر","sehri","sahri","suhoor"]},{v:["افطار","افطاری","کھولنا","روزہ کھول","iftar","iftari","aftari"]},{v:["اذان","azan","adhan"]},
 {v:["چاند","رویت","ہلال","chand","moon"]},{v:["بچہ","بچے","نابالغ","بالغ","لڑکا","bacha","bache","child"]},{v:["میت","فوت","انتقال","مر گیا","مرحوم","وصیت","mayyat","mayyit"]},
 {v:["نفل","نفلی","nafl","nafal","nafli"]},{v:["منت","نذر","mannat"]},{v:["اعتکاف","معتکف","itikaf","aitkaf","etikaf"]},{v:["غیبت","چغلی","جھوٹ","گالی","ghibat","gheebat","jhoot"]},
 {v:["مکھی","مچھر","makhi","fly"]},{v:["غبار","گرد","دھول","آٹا","مٹی","dust"]},{v:["آنسو","ansoo","tears"]},{v:["پسینہ","paseena","sweat"]},{v:["چکھنا","چکھ","چکھے","ذائقہ","نمک","chakhna","taste"]},{v:["چبانا","چبا","چیونگم","chewing gum","chewing","chabana"]},
 {v:["حقنہ","انیما","پیچھے کے مقام","پاخانہ کے مقام","enema"]},{v:["استنجا","istinja"]},{v:["بے ہوش","بےہوش","غشی","بیہوش","behosh"]},{v:["پاگل","مجنون","جنون","majnoon"]},{v:["صدقہ فطر","فطرہ","فطرانہ","صدقۂ فطر","fitra","fitrana","sadqa fitr","sadaqatul fitr"]},
 {v:["مزدور","مزدوری","نوکر","محنت","mazdoor","labour"]},{v:["عید","eid"]},{v:["عاشورا","عاشورہ","محرم","ashura"]},{v:["شوال","شش عید","shawwal"]},{v:["عرفہ","arafa"]},{v:["شعبان","شب برات","shaban"]},{v:["سوتے","سویا","نیند","سونا","neend","sleep"],w:.7},{v:["جان بوجھ","جان بوجہ","قصدا","قصداً","عمدا","jaan bujh"]},{v:["مجبور","زبردستی","اکراہ","majboor"]},{v:["پیٹ","شکم","pet"]},{v:["ٹیڑھا","کھیل"]}
];
/* things that came after these books: say so honestly and offer the nearest passages under their own heading */
const NEW=[[["انجکشن","انجیکشن","ٹیکہ","ٹیکا","ڈرپ","گلوکوز","ویکسین","سوئی لگ","injection","drip","vaccine"],["زخم","پیٹ یا دماغ","دوا"]],[["انہیلر","انھیلر","نیبولائزر","inhaler","nebulizer","آکسیجن"],["دھواں","غبار"]],[["ٹوتھ پیسٹ","پیسٹ","toothpaste","paste"],["منجن","مسواک"]],[["آنکھ میں دوا","آنکھ کے قطرے","آئی ڈراپ","eye drops","ڈراپس","drops"],["سرمہ"]],[["ڈائلیسس","ڈائیلاسز","dialysis","اینڈوسکوپی","انڈوسکوپی","endoscopy","الٹراساؤنڈ","انسولین","insulin"],["زخم","پیٹ یا دماغ","حقنہ"]],[["بلڈ ٹیسٹ","خون دینا","خون نکلوانا","خون نکالنا","خون کا عطیہ","blood test","blood donation"],["فصد","پچھنے"]],[["ویپ","vape"],["سگریٹ"]],[["چیونگم","chewing gum"],["چبانا"]]].map(([a,b])=>({a:a.map(key),raw:a,b}));
G.forEach(g=>{g.w=g.w||1;g.s=[...new Set(g.v.map(key))].filter(x=>x&&!STOP.has(x))});
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const has=(t,p)=>(" "+t+" ").includes(" "+p+" ");
/* the searchable texts: every masla of the fasting chapters and of sadqa-e-fitr, and the Fatawa Razawiyya questions with their answers */
function docs(bs,fr){const D=[];bs.forEach((c,ci)=>{if(c.s==="r"||/فطر/.test(c.t))c.p.forEach((p,i)=>{if(p[1])D.push({id:p[0]+"/"+p[1],c:c.t,t:p[2],pg:p[0],n:p[1],ci,i})})});
  fr.forEach((f,i)=>D.push({id:"fr"+f.n,fr:1,c:f.s,h:f.q.map(x=>x[1]).join(" "),t:f.q.concat(f.a).filter(x=>x[0]!==1).map(x=>x[1]).join(" "),pg:f.p,n:f.n,i}));return D}
/* docs: [{id,c:chapter title,t:text,b:book}] */
function index(docs){const D=docs.map(d=>{const t=key(d.t);return{d,t,c:key(d.c||""),n:t.split(" ").length,h:key((d.h||d.t).slice(0,160))}});return{D,df:{}}}
const cnt=(t,p)=>{let i=0,n=0;const s=" "+t+" ",q=" "+p+" ";while((i=s.indexOf(q,i))>=0){n++;i+=q.length-1}return n};
function concepts(q){let s=" "+key(q)+" ";const C=[];const all=[];G.forEach((g,i)=>g.s.forEach(v=>all.push([v,g,i])));all.sort((a,b)=>b[0].length-a[0].length);const seen=new Set();
  for(const[v,g,i]of all)if(s.includes(" "+v+" ")){s=s.split(" "+v+" ").join("  ");if(!seen.has(i)){seen.add(i);C.push({s:g.s,w:g.w,k:g.k,u:v})}}
  for(const w of s.split(" "))if(w.length>1&&!STOP.has(w)&&!/^\d+$/.test(w)&&!seen.has(w)){seen.add(w);C.push({s:[w],w:1,u:w,free:1})}
  return C}
/* everyday questions -> the masla that names exactly this case, shown first (page/masla of Bahar-e-Shariat, or fr + masla) */
const F=(...a)=>a.map(x=>x.split("|").map(key));
const PIN=[
 {y:F("بھول|بھولے|بھول کر|یاد نہیں|bhool|bhul|bhool kar","کھا|کھانا|کھایا|پانی|پینا|پیا|پی|khana|khaya|kha|pani"),i:["981/1","989/2"]},
 {y:F("بھول|بھولے|بھول کر","جماع|ہمبستری|صحبت"),i:["981/1","983/10"]},
 {y:F("جماع|ہمبستری|ہم بستری|صحبت|jima|humbistari|hambistari|sex"),n:F("بھول|اعتکاف|بوسہ|bhool")[0].concat(F("اعتکاف|بوسہ")[0]),i:["985/1","991/1","994/25"]},
 {y:F("احتلام|نائٹ فال|ehtelam|ihtilam|nightfall"),i:["984/14","984/15"]},
 {y:F("غسل فرض|جنابت|ناپاک|ناپاکی|جنب|janabat|napak"),i:["984/15","fr۲۵۵","fr۲۵۶"]},
 {y:F("نیت|niyat|niyyat","کب|وقت|تک|دن|kab|time|waqt"),i:["967/6","968/11"]},
 {y:F("نیت|niyat|niyyat"),i:["968/9","967/6","969/20"]},
 {y:F("کفارہ|کفارے|kaffara|kafara|kaffarah","کیا|کتنا|کیسے|طریقہ|کتنے|کتنی|kya|kitna|kaise|دے|دینا|ادا|توڑ|توڑنے"),i:["994/25","995/26"]},
 {y:F("کفارہ|کفارے|kaffara|kafara|kaffarah","کب|کن|لازم|واجب|فرض|kab"),i:["991/1","991/2"]},
 {y:F("قضا|قضاء|qaza|qada","کب|رکھ|رکھیں|رکھنا|طریقہ|ادا|kab|rakh|rakhna"),n:F("کفارہ|میت|فوت|اعتکاف")[0],i:["1004/14","971/31"]},
 {y:F("بوڑھا|بوڑھے|بوڑھی|شیخ فانی|بزرگ|ضعیف|burha|boorha|buzurg"),i:["1006/21","1006/22"]},
 {y:F("فدیہ|فدیے|fidya|fidyah"),i:["1006/21","1005/17"]},
 {y:F("سحری|صبح صادق|صبح|فجر|اذان|sehri|azan|fajr","کھا|کھایا|کھانا|کھاتے|کھاتا|پیا|پانی|پی|پیتے|ختم|بعد|khana|kha|khaya|pani|baad"),i:["989/1","998/14","999/17"]},
 {y:F("الٹی|قے|ulti|qai|vomit"),i:["988/19","988/20"]},{y:F("سرمہ|کاجل|surma|kajal"),i:["982/4","997/6"]},{y:F("آنکھ|aankh|ankh","دوا|قطرے|ڈراپ|dawa|drops"),i:["982/4"]},
 {y:F("خوشبو|عطر|پرفیوم|perfume|khushbu|attar|itr"),i:["997/6","982/3"]},{y:F("اگربتی|اگر بتی|دھونی|لوبان|دھواں|agarbatti"),i:["982/3","fr۲۲۵"]},
 {y:F("نسوار|naswar"),i:["fr۲۲۲","986/2"]},{y:F("پان|گٹکا|تمباکو|paan|gutka|tambaku"),i:["986/2","fr۲۲۲"]},
 {y:F("کلی|غرارہ|غرارے|وضو|kulli|wazu","پانی|حلق|چلا|اتر|pani|halq"),i:["987/11","998/9"]},{y:F("تھوک|رال|thook|thuk"),i:["983/8","998/11","987/13"]},{y:F("بلغم|balgham"),i:["983/8","988/20"]},
 {y:F("دانت|daant|dant|منہ|muh|munh","خون|khoon|khun"),i:["986/3","986/4"]},{y:F("خون|khoon|blood","نکل|نکلنا|چوٹ|زخم|دینا|دینے|دیا|عطیہ|ٹیسٹ|نکلوانا|test|dena|donation"),i:["997/8","fr۲۲۴"]},
 {y:F("حیض|ماہواری|پیریڈ|haiz|period|periods|mahwari|نفاس|nifas"),i:["1004/9","1004/10","969/15"]},{y:F("مسواک|miswak"),i:["997/7"]},{y:F("برش|پیسٹ|ٹوتھ پیسٹ|منجن|toothpaste|paste|brush"),i:["fr۲۵۲","997/7"]},
 {y:F("جان بوجھ|قصدا|jaan bujh"),i:["991/1","994/25","971/32"]},{y:F("افطار|iftar|aftari|افطاری","وقت|جلدی|کب|دیر|تاخیر|time|waqt|kab"),i:["998/15"]},{y:F("افطار|iftar|افطاری|کھولنا","دعا|dua"),i:["fr۲۷۱"]},
 {y:F("کان|kaan"),i:["987/10"]},{y:F("ناک|naak"),i:["987/11","998/9"]},{y:F("بیمار|مریض|بیماری|شوگر|بخار|مرض|bimar|bemar|mareez|sugar|bukhar|sick"),i:["1003/6","1003/7","1006/21"]},
 {y:F("سفر|مسافر|safar|musafir|travel"),i:["1003/2","1005/15","1003/3"]},{y:F("بوسہ|چومنا|گلے لگانا|bosa|kiss"),i:["982/5","988/18","997/5"]},
 {y:F("بچہ|بچے|نابالغ|bacha|bache|bachon"),n:F("دودھ|حمل|doodh")[0],i:["990/6"]},{y:F("غیبت|چغلی|جھوٹ|گالی|ghibat|gheebat|jhoot"),i:["996/1","984/14"]},{y:F("نفل|نفلی|nafl|nafli","توڑ|توڑنا|توڑے|ٹوٹ|قضا|torna"),i:["1007/27","1007/28"]},
 {y:F("حمل|حاملہ|pregnant|hamla|hamila|دودھ پلانے|دودھ پلانا|دودھ پلاتی|doodh pilane"),i:["1003/5","1002/1"]},{y:F("چکھنا|چکھ|نمک|chakhna"),i:["996/2","997/3"]},{y:F("بھوک|پیاس|bhook|pyas"),i:["1004/11"]},{y:F("کمزوری|کمزور|kamzori|kamzor"),i:["998/12","998/13"]},
 {y:F("کن|کون|کونسی|کس|kin|kis|kon","چیزوں|چیز|cheez|cheezon|cheezo|باتوں","ٹوٹ|ٹوٹتا|توڑ|جاتا|toot|tut|tootta|tutta"),i:["985/1","986/2","986/3","987/9","987/10","987/11","988/19","981/1","982/3","982/4"]},
 {y:F("فطرہ|فطرانہ|صدقہ فطر|fitra|fitrana","کتنا|مقدار|کتنی|kitna"),i:["938/25","939/31"]},{y:F("فطرہ|فطرانہ|صدقہ فطر|fitra|fitrana"),i:["935/1","935/4","936/7","938/25"]},{y:F("تراویح|taraweeh"),i:[]},{y:F("نہانا|نہا|نہانے|غسل|nahana|ghusl"),i:["982/6","984/15"]}
];
function pinned(q){const k=" "+key(q)+" ",h=v=>k.includes(" "+v+" "),o=[];for(const p of PIN)if(p.y.every(g=>g.some(h))&&!(p.n&&p.n.some(h)))for(const i of p.i)if(!o.includes(i))o.push(i);return o}
function search(ix,q,max){const C=concepts(q),N=ix.D.length;if(!C.length&&!pinned(q).length)return{hits:[],miss:[],concepts:C};
  for(const c of C){const k=c.s.join("|");if(ix.df[k]===undefined)ix.df[k]=ix.D.filter(x=>c.s.some(v=>has(x.t,v)||has(x.c,v))).length;c.df=ix.df[k];c.i=c.df?Math.log(1+N/c.df)*c.w:0}
  const miss=C.filter(c=>!c.df&&c.w>=.5),K=C.filter(c=>c.df),main=K.filter(c=>c.w>=.8),brk=C.some(c=>c.k==="break"),hits=[];
  const top=main.length?Math.max(...main.map(c=>c.i)):0;
  for(const x of ix.D){let s=0,m=0,mm=0;for(const c of K){let n=0;for(const v of c.s)n+=cnt(x.t,v);const inH=c.s.some(v=>has(x.h,v)),inC=c.s.some(v=>has(x.c,v));if(!n&&!inC)continue;
      const tf=n?n/(n+.6+.9*Math.min(x.n,2500)/90):0;s+=c.i*(tf*1.6+(inH?.75:0)+(inC?.35:0)+(n?.35:0));if(n||inC){m++;if(c.w>=.8&&n)mm++}}
    if(!m||main.length&&!mm)continue;
    if(main.length>1)s*=.35+.65*(mm/main.length);
    if(brk&&(/(توڑن|ٹوٹ|نہیں جات|کفار|قض)/.test(x.c)||x.d.c&&/(توڑنے|نہیں جاتا|قضا|کفارہ)/.test(x.d.c)))s*=1.22;
    hits.push({d:x.d,s,mm})}
  hits.sort((a,b)=>b.s-a.s);const best=hits.length?hits[0].s:0;
  const pin=pinned(q).slice(0,10),top2=pin.map(i=>ix.D.find(x=>x.d.id===i)).filter(Boolean).map(x=>({d:x.d,s:best+1,pin:1}));
  return{hits:top2.concat(hits.filter(h=>h.s>=best*.34&&!top2.some(t=>t.d===h.d))).slice(0,max||12),miss:miss.map(c=>c.u),concepts:C}}
function modern(q){const k=" "+key(q)+" ";for(const m of NEW){const i=m.a.findIndex(a=>k.includes(" "+a+" "));if(i>=0)return{word:m.raw[i],near:m.b}}return null}
/* words to mark in a text: every written form whose stem is in the asked concepts */
function marks(text,C){const S=new Set();C.filter(c=>c.w>=.5).forEach(c=>c.s.forEach(v=>{if(!v.includes(" "))S.add(v)}));return text.split(/([\s،۔؟:؛()‘’]+)/).map(w=>w&&/[\u0621-\u06D3]/.test(w)&&S.has(key(w))?[1,w]:[0,w])}
return{norm,stem,key,index,search,modern,marks,concepts,pinned,docs,PIN}});
