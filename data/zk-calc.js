/* زکوٰۃ کا حساب: every rule is from Bahar-e-Shariat jild 1 hissa 5 (page in brackets) and, for joining gold with silver,
   Fatawa Razawiyya jild 10 (Tajalli al-Mishkat). No screen code here, so tests/zakat.test.js can run it with node. */
(function(root,f){if(typeof module==="object"&&module.exports)module.exports=f();else root.ZKC=f()})(typeof self!=="undefined"?self:this,function(){
const TOLA=11.6638038,GN=7.5,SN=52.5,GF=1.5,SF=10.5,E=1e-7;           // nisab [902]; a fifth of the nisab: 1.5 tola gold, 10.5 tola silver [903]
const fl=x=>Math.floor(x+E),n0=x=>{x=+x;return x>0&&isFinite(x)?x:0};
/* wealth({gold:[{w:tola,k:karat}],silver:tola,cash,goods,lent,debt,gp:24k price per tola,sp:silver price per tola}) */
function wealth(o){
  const gp=n0(o.gp),sp=n0(o.sp),items=(o.gold||[]).map(x=>({w:n0(x.w),k:n0(x.k)||24})).filter(x=>x.w>0);
  let G=items.reduce((a,x)=>a+x.w,0),gv=items.reduce((a,x)=>a+x.w*gp*x.k/24,0),S=n0(o.silver);
  const ga=G>0?gv/G:gp;                                               // average price of his own gold; alloy is counted as gold by full weight [904]
  const V0=n0(o.cash)+n0(o.goods)+n0(o.lent);let debt=n0(o.debt);const r={G,S,V:V0,debt,needG:false,needS:false,kinds:0,reason:"",parts:[]};
  const moneyPart=V0>0||debt>0;r.kinds=(G>0?1:0)+(S>0?1:0)+(V0>0?1:0);
  if(!r.kinds){r.state="empty";return r}
  // prices are needed only where a value is used
  r.needG=G>0&&!gp;r.needS=(r.kinds>1||V0>0||S>0)&&!sp;
  if(G>0&&!gp||(V0>0||S>0||debt>0)&&!sp||(V0>0||S>0&&debt>0)&&!gp){r.state="price";r.needG=!gp&&(G>0||V0>0||debt>0);r.needS=!sp;return r}
  // debt is met first from money, then trade goods/receivables, then silver, then gold [878, 880]
  let V=V0,d=debt;const take=v=>{const t=Math.min(v,d);d-=t;return v-t};V=take(V);
  let sv=S*sp;sv=take(sv);S=sp?sv/sp:S;let g2=take(gv);G=ga?g2/ga:G;gv=g2;
  r.net=V+S*sp+gv;r.nG=G;r.nS=S;r.nV=V;r.left=d;
  if(r.net<=E){r.state="no";r.reason="debt";return r}
  const k2=(G>E?1:0)+(S>E?1:0)+(V>E?1:0);
  // complete nisabs stand on their own, counted in whole fifths [903]
  const fg=G+E>=GN?fl(G/GF):0,fs=S+E>=SN?fl(S/SF):0,rG=Math.max(0,G-fg*GF),rS=Math.max(0,S-fs*SF);
  if(fg)r.parts.push({k:"gold",t:fg*GF,v:fg*GF*ga});if(fs)r.parts.push({k:"silver",t:fs*SF,v:fs*SF*sp});
  // what is left (below a nisab, or below a fifth) is joined by value, in the metal that leaves less uncovered [904-905; FR 10]
  const R=rG*ga+rS*sp+V,joins=k2>1||V>E;r.nisabG=GN*gp;r.nisabS=SN*sp;
  if(joins&&R>E){
    const qs=fl((rS+(rG*ga+V)/sp)/SF),qg=gp?fl((rG+(rS*sp+V)/gp)/GF):0;
    const us=fs||qs>=5?qs:0,ug=fg||qg>=5?qg:0,vs=Math.min(R,us*SF*sp),vg=Math.min(R,ug*GF*gp);
    if(vs>0||vg>0)r.parts.push(vs>=vg?{k:"joinS",t:us*SF,v:vs}:{k:"joinG",t:ug*GF,v:vg})}
  r.base=r.parts.reduce((a,p)=>a+p.v,0);r.zakat=r.base/40;r.full=r.net/40;r.state=r.base>0?"yes":"no";
  r.free=Math.max(0,r.net-r.base);
  if(r.state==="no")r.reason=k2===1&&G>E?"gold":k2===1&&S>E?"silver":"value";
  r.mode=k2===1?(G>E?"gold":S>E?"silver":"cash"):"mix";return r}
/* grazing animals [893-897]: lists what is due */
function camels(n){n=Math.floor(n0(n));const H="حِقّہ (تین برس کی اونٹنی)",L="بنتِ لبون (دو برس کی اونٹنی)",M="بنتِ مخاض (ایک برس کی اونٹنی)",J="جذعہ (چار برس کی اونٹنی)",B="بکری";
  if(n<5)return[];if(n<25)return[[fl(n/5),B]];if(n<=35)return[[1,M]];if(n<=45)return[[1,L]];if(n<=60)return[[1,H]];if(n<=75)return[[1,J]];if(n<=90)return[[2,L]];if(n<=120)return[[2,H]];
  const out=(h,r)=>r<5?[[h,H]]:r<25?[[h,H],[fl(r/5),B]]:null;
  if(n<150)return out(2,n-120)||[[2,H],[1,M]];
  const m=n-150,h=3+Math.floor(m/50),r=m%50;return out(h,r)||(r<=35?[[h,H],[1,M]]:r<=45?[[h,H],[1,L]]:[[h+1,H]])}
/* cows and buffaloes together; every possible choice of 30s and 40s */
function cows(n){n=Math.floor(n0(n));const T="تبیع یا تبیعہ (سال بھر کا بچھڑا یا بچھیا)",U="مُسِنّ یا مُسِنّہ (دو سال کا بچھڑا یا بچھیا)";
  if(n<30)return[];if(n<40)return[[[1,T]]];if(n<60)return[[[1,U]]];
  const t=Math.floor(n/10),o=[];for(let b=0;b*4<=t;b++)if((t-b*4)%3===0){const a=(t-b*4)/3;o.push([[a,T],[b,U]].filter(x=>x[0]))}return o}
function goats(n){n=Math.floor(n0(n));return n<40?0:n<=120?1:n<=200?2:n<400?3:Math.floor(n/100)}
/* crops [917-918]: no nisab, no year, no costs taken off; half when watered by paid or drawn water for the larger part */
function ushr(q,w){return n0(q)/(w==="half"?20:10)}
return{TOLA,GN,SN,GF,SF,wealth,camels,cows,goats,ushr}});
