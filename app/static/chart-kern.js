/* ---------- Chart im Demo-Konto ---------- */
const KTF=[["1m","1 Min"],["2m","2 Min"],["3m","3 Min"],["5m","5 Min"],["15m","15 Min"],["30m","30 Min"],["1h","1 Std"],["4h","4 Std"],["1d","Tag"]];
let CH=null,chTf="1m",chBusy=false,chHover=null,chMaus=null;
let KLVL=[],KLHOV=null;   // KLVL: gezeichnete Level-Linien (25/50/75/100 ...) mit Bildschirm-y; KLHOV: Preis der Level-Linie, auf der die Maus steht (Linie wird dicker)
try{chTf=localStorage.getItem("kTf")||"1m";if(chTf==="30s")chTf="1m"}catch(e){}
const KSEK={"30s":30,"1m":60,"2m":120,"3m":180,"5m":300,"15m":900,"30m":1800,"1h":3600,"4h":14400,"1d":86400};
function kRest(per0){if(!CH||!(CH.bars||[]).length)return null;const per=KSEK[CH.tf]||per0||60,t=(CH.roh||CH.bars)[(CH.roh||CH.bars).length-1][0],now=Date.now()/1000,k=Math.max(1,Math.floor((now-t)/per)+1);return t+k*per-now}
function kUhrZeigen(){const e=$("kUhr");if(!e)return;const r=kRest();if(r==null){e.textContent="";return}
  const n=new Date(),z=n.toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit",second:"2-digit"}),s=Math.floor(r),
  t=s>=3600?Math.floor(s/3600)+":"+String(Math.floor(s%3600/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0"):String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
  const per=KSEK[CH.tf]||60,tl=(CH.roh||CH.bars)[(CH.roh||CH.bars).length-1][0],alt=Math.floor(n.getTime()/1000-(tl+per)),
  lz=per>=86400?new Date(tl*1000).toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"}).replace(/.$/,""):new Date(tl*1000).toLocaleTimeString("de-DE",per<60?{hour:"2-digit",minute:"2-digit",second:"2-digit"}:{hour:"2-digit",minute:"2-digit"});
  const spaet=alt>Math.max(90,per*0.5),min=Math.round(alt/60);
  e.innerHTML=z+" Uhr · Letzte Kerze <b>"+lz+"</b> · endet in <b>"+t+"</b>"+(spaet?` <span style="color:var(--rot);font-weight:700">⚠ ${min>=60?Math.round(min/60)+" Std":min+" Min"} alt (verzögert oder Markt zu)</span>`:"")}
setInterval(()=>{if(VIEW==="konto")kUhrZeigen()},500);
function kTfsBauen(){$("kTfs").innerHTML=KTF.map(t=>`<button data-t="${t[0]}" class="${t[0]===chTf?"an":""}" onclick="kTfWahl('${t[0]}')">${t[1]}</button>`).join("")}
async function kTfWahl(t){const vor=chTf;BWm=KBW;PRm=null;OFF=0;kAutoSet(true);chTf=t;try{localStorage.setItem("kTf",t)}catch(e){}kTfsBauen();CH=null;
  if(t==="30s"||vor==="30s"){   // 30 Sekunden gibt es nur live: das rechte TradingView-Fenster stellt mit um und beim Verlassen zurueck auf 1 Min
    try{const r=await j("/tv-res",{symbol:$("kMarkt").value||"auto",res:t==="30s"?"30S":"1"});if(!r.ok)kMsg(r)}catch(e){}}
  chartLade()}
let TVF=true;try{TVF=localStorage.getItem("kTvf")!=="0"}catch(e){}
let TVF_last=null;
function kTvfKlick(){TVF=!TVF;try{localStorage.setItem("kTvf",TVF?1:0)}catch(e){}TVF_last=null;const b=$("kTvfBtn");if(b)b.classList.toggle("an",TVF);if(TVF&&CH&&CH.tv_aktiv)kTvFolgen(CH.tv_aktiv)}
setTimeout(()=>{const b=$("kTvfBtn");if(b)b.classList.toggle("an",TVF)},0);
function kTvFolgen(a){   // Das Büro geht mit, wenn du in TradingView Markt oder Zeitebene deines aktiven Charts änderst
  if(!TVF||!a||!(a.sym))return;const key=a.sym+"|"+a.res;if(key===TVF_last)return;
  const sel=$("kMarkt");let neuTf=false,neuMarkt=false;
  const listeDa=!a.ysym||(sel&&[...sel.options].some(o=>o.value===a.ysym));   // Marktliste noch nicht geladen: beim naechsten Abruf nochmal versuchen
  TVF_last=(listeDa||(sel&&sel.dataset.fertig))?key:null;   // nur wenn die Liste noch fehlt, spaeter erneut versuchen
  if(a.tf&&KTF.some(t=>t[0]===a.tf)&&a.tf!==chTf){chTf=a.tf;try{localStorage.setItem("kTf",chTf)}catch(e){}kTfsBauen();neuTf=true}
  if(a.ysym&&sel&&sel.value!==a.ysym&&[...sel.options].some(o=>o.value===a.ysym)){sel.value=a.ysym;neuMarkt=true}
  if(neuMarkt){kMarktWechsel();return}
  if(neuTf){BWm=KBW;PRm=null;OFF=0;kAutoSet(true);CH=null;chartLade()}
}
async function chartLade(){
  if(chBusy||VIEW!=="konto")return;chBusy=true;
  try{const sym=$("kMarkt").value||"auto";const um=(()=>{try{return localStorage.getItem("zUm")==="0"?0:1}catch(e){return 1}})();
    const neu=await j("/chart?symbol="+encodeURIComponent(sym)+"&tf="+chTf+"&umschalten="+um+"&ma="+(KIND?KMA:"ema"));
    if(neu.ok===false&&CH&&CH.ok&&CH.tf===chTf&&chTf!=="30s")CH.tvx=neu.message;else CH=neu}catch(e){if(!CH||!CH.ok)CH={ok:false,message:"Keine Antwort vom Server."}}
  chBusy=false;chartZeichnen();if(CH&&CH.tv_aktiv)kTvFolgen(CH.tv_aktiv)
}
let KSC=1;
function kKopf(tfLabel){const s=$("kMarkt"),o=s&&s.selectedOptions&&s.selectedOptions[0],auto=!s||s.value==="auto";
  const name=!auto&&o?o.textContent:(KD&&KD.markt?KD.markt.name:"");
  const tf=tfLabel||(KTF.find(t=>t[0]===chTf)||[0,""])[1];const pc=CH&&typeof CH.tagpct==="number"?"  ·  "+(CH.tagpct>0?"+":"")+CH.tagpct.toFixed(2).replace(".",",")+" %":"";return (name?name+" · ":"")+tf+pc}
function kKopfH(tfLabel){const full=kKopf(tfLabel);   // Titel mit farbigem Tages-Prozentwert: gruen im Plus, rot im Minus
  if(CH&&typeof CH.tagpct==="number"){const pc="  ·  "+(CH.tagpct>0?"+":"")+CH.tagpct.toFixed(2).replace(".",",")+" %",base=full.endsWith(pc)?full.slice(0,full.length-pc.length):full,col=CH.tagpct>0?"var(--gt)":CH.tagpct<0?"var(--rt)":"inherit";
    return esc(base)+'  ·  <b style="color:'+col+';font-weight:800">'+esc(pc.replace(/^  ·  /,""))+'</b>'}
  return esc(full)}
// Platz fuer die Werkzeugleiste am linken Rand (nur wenn sie dort liegt)
function kZR(){return typeof kZLinks==="function"?kZLinks():0}
// Auge in der Werkzeugleiste: 0 = alles, 1 = ohne Zeichnungen, 2 = Chart komplett clean (auch ohne Indikatoren). Kerzen, Positionen, Orders, SL/TP bleiben immer.
let KSICHT=0;try{KSICHT=parseInt(localStorage.getItem("kSicht"))||0}catch(e){}
function chartZeichnen(){
  const cv=$("kCv"),cvW=cv.clientWidth,cvH=cv.clientHeight;if(!cvW||!cvH)return;
  KSC=Math.min(2.4,Math.max(1,Math.pow(parseFloat(getComputedStyle(document.documentElement).fontSize)/14.6,1.4)));document.documentElement.style.setProperty("--ks",KSC);   // grosse Bildschirme: Schrift und Masse im Chart mitwachsen lassen
  const w=cvW/KSC,hh=cvH/KSC;
  const dpr=window.devicePixelRatio||1;if(cv.width!==Math.round(cvW*dpr)||cv.height!==Math.round(cvH*dpr)){cv.width=Math.round(cvW*dpr);cv.height=Math.round(cvH*dpr)}
  const g=cv.getContext("2d");g.setTransform(dpr*KSC,0,0,dpr*KSC,0,0);g.clearRect(0,0,w,hh);
  const cs=getComputedStyle(document.documentElement),C=n=>cs.getPropertyValue(n).trim();
  if(!CH||CH.ok===false||!(CH.bars||[]).length){g.fillStyle=C("--mut");g.font="14px sans-serif";g.fillText(CH&&CH.message?CH.message:"Lade Chart …",16,52);$("kChov").innerHTML=kKopfH();$("kCInfo").textContent="";return}
  kFormAnw();kUhrZeigen();kPctZeigen();$("kCInfo").textContent=CH.quelle+(CH.live?" · live aus deinem Chart":"")+(CH.tvx?" · "+CH.tvx:"")+(KIND&&CH.ind&&CH.ind.vw_ok===false?" · VWAP ungenau (Tagesbeginn nicht geladen)":"");
  document.querySelectorAll("#kTvLive button").forEach(b=>b.classList.toggle("an",!!CH.live&&((CH.sym==="SI=F"||CH.sym==="SIL=F")?(b.dataset.m==="GC=F"?"SI=F":"SIL=F"):b.dataset.m)===CH.sym));
  {const b=$("kTvBtn"),zeig=!CH.live&&CH.tv_da&&!CH.tv_passt&&CH.tv_name;b.style.display=zeig?"":"none";if(zeig)b.textContent="TradingView auf "+CH.tv_name+" stellen";
   if(!CH.live&&CH.tv_da===false)$("kCInfo").textContent=CH.quelle+" · "+(CH.tv_fehler||"TradingView antwortet nicht (Desktop-App offen, Chart sichtbar?)")}
  const R=(()=>{try{const lc0=(CH.bars[CH.bars.length-1]||[])[4]||0,kk=CH.sym+"|"+chTf+"|"+KSC+"|"+Math.floor(Math.log10(Math.max(1,lc0*1.02))),ca=window.KRC;if(ca&&ca.k===kk)return ca.R;const r0=(()=>{try{const lc=(CH.bars[CH.bars.length-1]||[])[4]||0,ff=" ui-sans-serif,system-ui,sans-serif",btc=CH.sym==="BTC-USD",m15=kGM()&&chTf==="15m",gr=btc||(kGM()&&(chTf==="1m"||chTf==="15m")),big=lc*1.02,mw=(f,t)=>{g.font=f+ff;return g.measureText(t).width},ganz=btc||m15,z0=t=>t.replace(/\d/g,"0"),sk=mw(m15?"800 18.5px":gr?(btc?"800 15.5px":"800 14.5px"):"800 13px",z0(ganz?kPx(big).replace(/,00$/,""):kPx(big))),tg=Math.max(mw("bold 11px",z0(kPxT(big))),mw("900 12px",z0(kPxT(big))),0);return Math.max(40,Math.min(96,Math.ceil(Math.max(sk+4,tg+8))))}catch(e){return 0}})();if(!r0)return 64;window.KRC={k:kk,R:r0};return r0}catch(e){return 64}})(),B=22,T=8,pw=w-R-2,ph=hh-B-T;const all=CH.bars;
  {const wn=kKopf().split(" · ");const sz=Math.max(18,Math.min(pw/Math.max(8,wn[0].length*0.9),ph/6)*.62);g.save();g.globalAlpha=.08;g.fillStyle=C("--txt");g.textAlign="center";g.textBaseline="middle";g.font="bold "+sz+"px ui-sans-serif,system-ui,sans-serif";g.fillText(wn[0],pw/2,T+ph/2-sz*.1);g.font="bold "+(sz*.38)+"px ui-sans-serif,system-ui,sans-serif";if(wn[1])g.fillText(wn[1],pw/2,T+ph/2+sz*.55);const za=typeof kAnteil==="function"?kAnteil():null;if(za){if(za.zieht){g.globalAlpha=.4;g.font="bold "+(sz*.8)+"px ui-sans-serif,system-ui,sans-serif"}g.fillText(za.p+" %",pw/2,T+ph/2+sz*(za.zieht?1.45:1.1))}g.restore()}
  const nAuto=Math.min(all.length,Math.max(30,Math.floor(pw/7)));let BW=BWm?Math.min(60,Math.max(1.5,BWm)):pw/nAuto;
  const vis=Math.max(5,Math.ceil(pw/BW)),maxOff=Math.max(0,all.length-Math.min(vis,all.length));if(OFF>maxOff)OFF=maxOff;if(AUTOY&&OFF<0)OFF=0;{const mn=-(vis-3);if(OFF<mn)OFF=mn}const FUT=AUTOY&&OFF<=0?Math.min(Math.floor(vis*0.4),kFreiKerzen()):Math.max(0,-OFF);   // A an: immer ca. 15 Minuten freier Platz rechts neben der letzten Kerze;{const lb=$("kLive");if(lb)lb.style.display=OFF!==0?"block":"none"}   // A aus: Chart darf nach links geschoben werden, rechts bleibt Platz fuer kommende Kerzen (FUT Platzhalter); A an: letzte Kerze direkt an der Preisskala
  const end=all.length-Math.max(0,OFF),bars=all.slice(Math.max(0,end-(vis-FUT)),end),cnt=bars.length;
  if(OFF<=0&&cnt===end&&cnt>0&&(cnt+FUT)*BW<pw-0.5)BW=pw/(cnt+FUT);   // weniger Verlauf als Platz (z. B. 15 Min im breiten linken Chart): Kerzen breiter ziehen, damit sie links buendig anfangen
  const m=KD&&KD.markt&&KD.markt.sym===CH.sym?KD.markt:null,lines=[];
  const ov=(kind,id,pv)=>DR&&DR.kind===kind&&DR.id===id&&DR.price!=null?DR.price:pv;
  const waeh=KD?KD.konto.waehrung:"";
  if(m){lines.push({p:m.bid,c:C("--rot"),l:"Bid",d:[2,3]});lines.push({p:m.ask,c:C("--ok"),l:"Ask",d:[2,3]})}
  const mult=m?m.mult:1;
  const kInfo=(einst,seite,units,sl,tp,tick,v,art)=>{const d=seite==="buy"?1:-1,pf=x=>d*(x-einst)*units*mult,R=sl?Math.abs(pf(sl)):0,W=tp?Math.abs(pf(tp)):0,eq=KD&&KD.konto&&KD.konto.equity;return{art,preis:v,geld:pf(v),ticks:tick>0?Math.abs(v-einst)/tick:0,crv:R>0&&W>0?W/R:0,pct:eq>0?pf(v)/eq*100:0}};   // Hover-Info an SL/TP: Geld, Ticks, Prozent vom Konto, CRV
  // Mehrere Trades im selben Markt: Uhrzeit an SL und TP, damit klar ist, was zu wem gehoert (bei gleicher Minute mit Sekunden)
  const kAlleT=KD?KD.positionen.concat(KD.orders||[]).filter(p=>p.sym===CH.sym):[],kHM=(t,sek)=>{const d=new Date(t*1000);return (d.toDateString()===new Date().toDateString()?"":d.toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"})+" ")+d.toLocaleTimeString("de-DE",sek?{hour:"2-digit",minute:"2-digit",second:"2-digit"}:{hour:"2-digit",minute:"2-digit"})},
    kReihe=kAlleT.slice().sort((a,b)=>(a.zeit||0)-(b.zeit||0)||a.id-b.id),kNr=x=>{if(kAlleT.length<2)return"";const i=kReihe.indexOf(x);return i<0?"":String(i+1)},   // gleiche Nummer an Einstieg, SL und TP eines Trades
    kWann=x=>kAlleT.length<2||!x.zeit?"":" "+kNr(x)+" "+kHM(x.zeit,kAlleT.some(y=>y!==x&&y.zeit&&kHM(y.zeit)===kHM(x.zeit)));
  (KD?KD.positionen:[]).filter(p=>p.sym===CH.sym).forEach(p=>{
    const d=p.seite==="buy"?1:-1,pa=pr=>d*(pr-p.einstieg)*p.einheiten*mult,fm=v=>{v=Math.abs(v)<0.005?0:v;return (v>0?"+":"")+kMoney(v)+" "+waeh};
    lines.push({p:p.einstieg,c:p.seite==="buy"?C("--ok"):C("--rot"),l:"",w:p.sl&&Math.abs(p.sl-p.einstieg)<=(p.tick||0)*0.5+1e-9?1.4:2,pos:p});
    if(p.sl){const v=ov("psl",p.id,p.sl);lines.push({p:v,c:C("--rot"),l:"SL"+kWann(p)+" · "+fm(pa(v)),w:1.1,d:[6,4],be:Math.abs(v-p.einstieg)<=(p.tick||0)*0.5+1e-9,sltp:1,drag:{kind:"psl",id:p.id},info:kInfo(p.einstieg,p.seite,p.einheiten,p.sl,p.tp,p.tick,v,"SL")})}
    if(!p.sl&&DR&&DR.kind==="psl"&&DR.id===p.id&&DR.price!=null){const v=DR.price;lines.push({p:v,c:C("--rot"),l:"SL "+fm(pa(v)),w:1.1,d:[6,4],sltp:1,drag:{kind:"psl",id:p.id}})}
    if(!p.tp&&DR&&DR.kind==="ptp"&&DR.id===p.id&&DR.price!=null){const v=DR.price;lines.push({p:v,c:C("--ok"),l:"TP "+fm(pa(v)),w:1.1,d:[6,4],sltp:1,drag:{kind:"ptp",id:p.id}})}
    if(p.tp){const v=ov("ptp",p.id,p.tp);lines.push({p:v,c:C("--ok"),l:"TP"+kWann(p)+" · "+fm(pa(v)),w:1.1,d:[6,4],sltp:1,drag:{kind:"ptp",id:p.id},info:kInfo(p.einstieg,p.seite,p.einheiten,p.sl,p.tp,p.tick,v,"TP"),weg:1,wegId:"q|lwp"+p.id,wegFn:()=>kTpAus(p.id)})}
    (p.stufen||[]).forEach((x,i)=>{const id=p.id+"#"+i,v=x.ok?x.preis:ov("pst",id,x.preis);lines.push({p:v,c:x.ok?C("--grau"):C("--ok"),l:"TP"+(i+1)+" · "+x.pz+" %"+(x.ok?" ✓":"")+" · "+fm(pa(v)),w:x.ok?1:1.1,d:x.ok?[2,5]:[6,4],sltp:1,drag:x.ok?undefined:{kind:"pst",id:id}})})});   // Take-Profit-Stufen: TP1, TP2 ... mit Prozent; erreichte Stufen grau
  (KD?KD.orders:[]).filter(o=>o.sym===CH.sym&&o.preis).forEach(o=>{const v=ov("opr",o.id,o.preis);lines.push({p:v,c:C("--grau"),l:(o.typ==="limit"?"Limit ":"Stop ")+(o.seite==="buy"?"Kauf ":"Verkauf ")+o.einheiten+" @ "+kPx(v),w:1.5,d:[3,3],drag:{kind:"opr",id:o.id},ord:o});   // wartende Limit-/Stop-Order: ihr SL und TP stehen ebenfalls als Linien im Chart
    if(o.sl){const v=ov("osl",o.id,+o.sl);lines.push({p:v,c:C("--rot"),l:"SL"+kWann(o)+" "+kPx(v)+" (Order)",w:1,d:[4,3],sltp:1,drag:{kind:"osl",id:o.id},info:kInfo(o.preis,o.seite,o.einheiten,+o.sl,+o.tp||0,m?m.tick:0,v,"SL")})}if(o.tp){const v=ov("otp",o.id,+o.tp);lines.push({p:v,c:C("--ok"),l:"TP"+kWann(o)+" "+kPx(v)+" (Order)",w:1,d:[4,3],sltp:1,drag:{kind:"otp",id:o.id},info:kInfo(o.preis,o.seite,o.einheiten,+o.sl||0,+o.tp,m?m.tick:0,v,"TP")})}});
  if(m){
    if(KS.typ!=="market"&&!KLAUS){const pv=ov("tpr",0,parseFloat($("kPreis").value));
      if(pv>0){const falsch=kPreisFalsch(pv);   // die Seite (Kauf/Verkauf) bleibt, wie DU sie gewaehlt hast; bei falscher Preisseite gibt es nur eine Warnung
        lines.push({p:pv,c:falsch?C("--rot"):C("--akz"),l:(KS.seite==="buy"?"Kauf ":"Verkauf ")+(KS.typ==="limit"?"Limit ":"Stop ")+"@ "+kPx(pv)+" · "+kPT(pv-all[all.length-1][4],m.tick)+(falsch?" · falsche Seite":""),w:1.5,d:[8,4],drag:{kind:"tpr",id:0},weg:1})}}
    const ref=KS.typ==="market"?(KS.seite==="buy"?m.ask:m.bid):parseFloat($("kPreis").value),dd=KS.seite==="buy"?1:-1;
    const offen=(KD.positionen||[]).some(p=>p.sym===CH.sym&&p.seite===KS.seite);
    if(ref>0&&!offen&&!KQAUS){   // nach dem Wegklicken (X) auch keine SL-/TP-Vorschau mehr
      const uq=parseFloat($("kUnits").value)||0,kmq=2*kKom(uq,ref,m),usd=v=>Math.abs(v-ref)*uq*m.mult;
      const tpv=$("kTpOn").checked?ov("ttp",0,ref+dd*(parseFloat($("kTpT").value)||1)*m.tick):0,slv=$("kSlOn").checked?ov("tsl",0,ref-dd*(parseFloat($("kSlT").value)||1)*m.tick):0;   // Vorschau bei Markt/Limit/Stop: gleiche Hover-Info wie bei offenen Positionen
      if(tpv)lines.push({p:tpv,c:C("--ok"),l:"TP +"+kMoney(usd(tpv)-kmq)+" "+waeh,w:1,d:[2,3],sltp:1,drag:{kind:"ttp",id:0},info:kInfo(ref,KS.seite,uq,slv,tpv,m.tick,tpv,"TP"),weg:1,wegId:"q|lwt",wegFn:()=>kTpWechsel()});
      if(slv)lines.push({p:slv,c:C("--rot"),l:"SL −"+kMoney(usd(slv)+kmq)+" "+waeh,w:1,d:[2,3],sltp:1,drag:{kind:"tsl",id:0},info:kInfo(ref,KS.seite,uq,slv,tpv,m.tick,slv,"SL")})}}
  let lo=Math.min(...bars.map(b=>b[3])),hi=Math.max(...bars.map(b=>b[2]));
  if(kIndOK()){const rr=kIndRange(CH.ind,end-cnt,end,lo,hi);lo=rr[0];hi=rr[1]}
  const pad=(hi-lo)*0.04||1;lo-=pad;hi+=pad;
  lines.filter(l=>l.w).forEach(l=>{if(l.p<lo)lo=l.p-pad;if(l.p>hi)hi=l.p+pad});
  const autoLo=lo,autoHi=hi;const lcK=bars[bars.length-1][4];if(AUTOY){PRm=null;if(!AUTOH&&KHP&&lcK>0)AUTOH=KHP*lcK;if(!AUTOH&&hi>lo)AUTOH=hi-lo;if(AUTOH){   // "A" mit festem Massstab: Kerzengroesse bleibt, der Chart folgt nur dem Kurs
    const lc=bars[bars.length-1][4];FOL={lo:lc-AUTOH/2,hi:lc+AUTOH/2};   // A: letzte Kerze immer in der Mitte
    lo=FOL.lo;hi=FOL.hi}}else if(!PRm)PRm={lo,hi};if(PRm){lo=PRm.lo;hi=PRm.hi}
  // Kerzenmass merken (Breite in px, Hoehe als Anteil vom Kurs): gilt dann bei jedem Markt-/Zeitrahmenwechsel
  try{if(BWm&&BWm!==KBW){KBW=BWm;localStorage.setItem('kBW',KBW)}if(PRm&&lcK>0&&hi>lo){const h=(hi-lo)/lcK;if(!KHP||Math.abs(h/KHP-1)>0.001){KHP=h;localStorage.setItem('kHP',KHP)}}}catch(e){}
  const Y=v=>T+(hi-v)/(hi-lo)*ph,X=i=>pw-(cnt-i-0.5+FUT)*BW;CHY={lo,hi,T,ph,pw,hh,B,autoLo,autoHi};CHV={bars,BW,pw,cnt,FUT,i0:end-cnt};
  g.font="11px ui-sans-serif,system-ui,sans-serif";g.textBaseline="middle";
  const step=(()=>{const need=(hi-lo)*50/ph,e0=Math.floor(Math.log10(Math.max(need,1e-9)))-1;for(let e=e0;e<e0+6;e++){const mg=Math.pow(10,e);for(const f of [1,2.5,5,10]){if(f*mg>=need)return f*mg}}return need})();   // Preisskala: Schritte 1 / 2,5 / 5 / 10 / 25 ... ; je weiter hineingezoomt, desto kleiner der Schritt (ein Preis alle ~50 Pixel)
  g.strokeStyle=C("--line");g.fillStyle=(themaIst()==="light"?C("--txt"):C("--mut"));g.lineWidth=1;
  const PL=kPLHol(),TFF=KPLTF[chTf]||{k:0,m:0,g:1};   // Preislinien-Einstellung dieses Marktes (Gold: 25/50/100, Bitcoin: 250/500/1000 usw.)
  const kOben=kSkalaOben();KLVL=[];
  for(const v of kPreisWerte(lo,hi,step,Y)){const y=Math.round(Y(v))+.5,ist=u=>u>0&&Math.abs(v/u-Math.round(v/u))<1e-6,lv=ist(PL.g.u)?"g":ist(PL.m.u)?"m":ist(PL.k.u)?"k":"",fa=lv?(TFF[lv]||0):0,hundert=fa>0&&lv==="g",f50=fa>0&&lv==="m",dick=fa>0;g.lineWidth=dick?Math.max(1,PL[lv].w*fa*((KSEK[chTf]||60)>=900?.3:1)):1;g.strokeStyle=dick?C("--mut"):C("--line");g.globalAlpha=(dick?(hundert?.8:.5)*(fa<.5?.6:1):1)*((KSEK[chTf]||60)>=900?.55:1);if(kGM()&&chTf==="15m"&&Math.abs(v/25-Math.round(v/25))<1e-6){const h100=Math.abs(v/100-Math.round(v/100))<1e-6;g.lineWidth=h100?2.8:1.7;g.strokeStyle=C("--mut");g.globalAlpha=h100?.85:.6}const q=kViertel(),b15=q&&chTf==="15m"&&Math.abs(v/q-Math.round(v/q))<1e-6;if(b15){const t=Math.abs(v/(4*q)-Math.round(v/(4*q)))<1e-6;g.lineWidth=t?1.8:1;g.strokeStyle=C("--mut");g.globalAlpha=t?.85:.55}   // Bitcoin und Silber 15 Min: ganz schmale Linien, volle 1000 bzw. volle Dollar etwas kraeftiger
    if(dick||b15||(kGM()&&chTf==="15m"&&Math.abs(v/25-Math.round(v/25))<1e-6)){KLVL.push({v:v,y:y});if(KLHOV!=null&&Math.abs(v-KLHOV)<1e-6){g.lineWidth=Math.min(7,Math.max(g.lineWidth*2,4.5));g.globalAlpha=1;g.strokeStyle=C("--mut")}}if(KPLIN){g.beginPath();g.moveTo(0,y);g.lineTo(pw,y);g.stroke()}g.lineWidth=1;g.globalAlpha=1;g.strokeStyle=C("--line");g.textAlign="left";const hell=themaIst()==="light",m15=kGM()&&chTf==="15m",gross=CH.sym==="BTC-USD"||(kGM()&&(chTf==="1m"||chTf==="15m"));
    g.font=(m15?(v%100===0?"800 18.5px":v%25===0?"800 17.5px":"500 17px"):gross?(hundert?(CH.sym==="BTC-USD"?"800 15.5px":"800 14.5px"):f50?(CH.sym==="BTC-USD"?"700 14.5px":"700 14px"):"13.5px"):(hundert?"800 13px":f50?"700 12px":"11px"))+" ui-sans-serif,system-ui,sans-serif";g.fillStyle=(hundert||f50||(m15&&v%25===0))?C("--zahl"):(hell?C("--txt"):C("--mut"));if(y>kOben)g.fillText(CH.sym==="BTC-USD"?kPx(v).replace(/,00$/,""):kGM()&&chTf==="15m"?(Number.isInteger(v)?kPx(v).replace(/,00$/,""):""):kPx(v),pw+6,y);   // Preisskala: 100er am dicksten (und schwarz im hellen Modus), 50er etwas dick, der Rest normal
    g.font="11px ui-sans-serif,system-ui,sans-serif";g.fillStyle=hell?C("--txt"):C("--mut")}
  const per=(CH.roh&&KF.f==="re")?(KSEK[CH.tf]||60):all.length>1?all[1][0]-all[0][0]:60,tfm=Math.max(1,Math.ceil(90/BW));
  const kZt=ts=>{const d=new Date(ts*1000);return per>=86400?d.toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"}).replace(/.$/,""):d.toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"})};
  const lastX=OFF<=0&&cnt?X(cnt-1):-999;let lastSkip=false;
  {   // Zeitachse: Beschriftung an runden Uhrzeiten; drei Groessen je Zeitrahmen (klein / mittel / gross)
    //  1 Min: mittel = :15 :30 :45, gross = volle Stunde | 3 und 5 Min: mittel = halbe Stunde, gross = volle Stunde | 15 Min: mittel = Stunde, gross = 4 Std | 30 Min und 1 Std: mittel = 4 Std, gross = Tag | 4 Std: mittel = Tag, gross = Woche | Tag: mittel = Woche, gross = Monat | Woche: mittel = Monat, gross = Jahr
    const stepsMin=[1,5,15,30,60,120,240,480,720,1440];let stMin=1440;
    if(per<86400){for(const m of stepsMin){if(m*60>=per&&m*60/per*BW>=78){stMin=m;break}}}
    const WOCHE=10080,MONAT=43200,JAHR=525600;
    const [uM,uJ]=per<=60?[15,60]:per<=300?[30,60]:per<=900?[60,240]:per<=3600?[240,1440]:per<=14400?[1440,WOCHE]:per<86400*3?[WOCHE,MONAT]:[MONAT,JAHR];
    const lt=ts=>{const d=new Date(ts*1000);return{mins:d.getHours()*60+d.getMinutes(),day:d.getFullYear()*10000+d.getMonth()*100+d.getDate(),mon:d.getFullYear()*100+d.getMonth(),jahr:d.getFullYear(),woche:Math.floor((Math.floor((ts-d.getTimezoneOffset()*60)/86400)+3)/7)}};
    const key=(a,u)=>u<1440?a.day*10000+Math.floor(a.mins/u):u===1440?a.day:u===WOCHE?a.woche:u===MONAT?a.mon:a.jahr;
    const i0=(CHV&&CHV.i0)||0,vorher=i=>{const k=i0+i-1;return k>=0&&all[k]?all[k][0]:null};
    KBLINK_ZEIT=false;const gez=[];const perB=(CH.roh&&KF.f==="re")?per:(()=>{let m=1e9;for(let i=1;i<Math.min(all.length,40);i++){const d=all[i][0]-all[i-1][0];if(d>0&&d<m)m=d}return m<1e9?m:per})();   // Kerzenlaenge robust (Luecken am Anfang stoeren nicht)
    const fn=l=>l>=3?"bold 15.5px ui-sans-serif,system-ui,sans-serif":l>=2?"bold 14px ui-sans-serif,system-ui,sans-serif":l===1?"600 12.5px ui-sans-serif,system-ui,sans-serif":"11px ui-sans-serif,system-ui,sans-serif";let lx=-999;g.textAlign="center";
    const axBars=FUT>0&&cnt?bars.concat(Array.from({length:FUT},(_,j)=>[bars[cnt-1][0]+(j+1)*perB])):bars;   // rechts neben der letzten Kerze: Uhrzeiten der noch kommenden Kerzen
    for(let i=0;i<axBars.length;i++){const t=axBars[i][0],a=lt(t),pt=i>0?axBars[i-1][0]:vorher(0),pa=pt==null?null:lt(pt);
      const gk=per>=86400?(uM===WOCHE?a.woche:key(a,uM)):key(a,stMin);if(pa!=null&&gk===(per>=86400?(uM===WOCHE?pa.woche:key(pa,uM)):key(pa,stMin)))continue;
      const x=X(i);if(x<28||x>pw-24||Math.abs(x-lx)<50)continue;
      const neuerTag=per<86400&&pa!=null&&pa.day!==a.day;
      const v4=per<14400&&pa!=null&&key(a,240)!==key(pa,240),l=pa==null?0:v4?3:(neuerTag||key(a,uJ)!==key(pa,uJ))?2:key(a,uM)!==key(pa,uM)?1:0;   // 3 = neue 4-Stunden-Kerze (00, 04, 08, 12, 16, 20 Uhr)
      const txt=neuerTag?new Date(t*1000).toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"}).replace(/.$/,""):kZt(t);   // neuer Tag: Datum statt Uhrzeit
      let dauer=0;const mm=a.mins;   // Blinkdauer in Sekunden ab dem Beginn der Marke
      {const d=perB<=60?[900,300,180,60]:perB<=180?[900,300,60,0]:perB<=300?[900,300,0,0]:perB<=3600?[900,0,0,0]:[0,0,0,0];dauer=mm%240===0?d[0]:mm%60===0?d[1]:mm%30===0?d[2]:mm%15===0?d[3]:0}   // Dauer in Sekunden je Zeitrahmen: [4 Std, Stunde, halbe Stunde, Viertelstunde]; 1 Min [900,300,180,60]; 3 Min [900,300,60,0]; 5 Min [900,300,0,0]; 15 Min bis 1 Std nur die 4-Stunden-Marke
      const rot=mm===870&&per<86400;if(rot&&perB<=3600)dauer=180;const nt=neuerTag&&!rot;   // nt: Tageswechsel   // 14:30 Uhr (US-Boerse): immer rot, blinkt 3 Minuten hellrot
      const seit=Date.now()/1000-t,blinkt=dauer>0&&seit>=0&&seit<dauer,aus=blinkt&&Math.floor(Date.now()/500)%2===1;if(blinkt)KBLINK_ZEIT=true;
      if(Math.abs(x-lastX)<36)lastSkip=true;   // Marke direkt neben der letzten Kerze: sie bleibt, das Uhrzeit-Feld der letzten Kerze weicht
      if(KZLIN){g.globalAlpha=rot?(aus?.3:.55):blinkt?(aus?.05:.6):(l>=3?.36:l>=2?.26:l?.17:.1);if((KSEK[chTf]||60)>=900&&!blinkt)g.globalAlpha*=.5;if(nt)g.globalAlpha=Math.max(g.globalAlpha,.5);g.strokeStyle=rot?"#FF3B30":nt?C("--akz"):C("--mut");{const w0=l>=3?3:l>=2?2:l?(mm%60===30?1.8:1.2):1;g.lineWidth=(KSEK[chTf]||60)>=900&&!blinkt?1:blinkt&&l<2?Math.max(w0,mm%60===30?2.2:1.6):w0}g.beginPath();g.moveTo(Math.round(x)+.5,T);g.lineTo(Math.round(x)+.5,hh-B);g.stroke();g.globalAlpha=1;}   // senkrechte Linie durch den Chart: volle Stunde dick, die anderen duenner
      g.globalAlpha=rot?(aus?.35:1):aus?.2:1;g.strokeStyle=rot?"#FF3B30":l?C("--mut"):C("--line");g.lineWidth=l>=3?3:l>=2?2:l?1.5:1;g.beginPath();g.moveTo(Math.round(x)+.5,hh-B);g.lineTo(Math.round(x)+.5,hh-B+(l>=3?10:l>=2?8:l?6:4));g.stroke();
      if(nt){   // Tageswechsel: Datum samt Wochentag als farbiges Schild, damit man den neuen Tag sofort sieht
        const dt=new Date(t*1000).toLocaleDateString("de-DE",{weekday:"short",day:"2-digit",month:"2-digit"}).replace(".,","").replace(/.$/,""),f2="bold 12.5px ui-sans-serif,system-ui,sans-serif";g.font=f2;const tw=g.measureText(dt).width+14,bx=Math.min(Math.max(x-tw/2,2),pw+R-tw-2);
        g.globalAlpha=1;g.fillStyle=C("--akz");g.beginPath();if(g.roundRect)g.roundRect(bx,hh-B+3,tw,B-6,5);else g.rect(bx,hh-B+3,tw,B-6);g.fill();g.fillStyle="#fff";g.fillText(dt,bx+tw/2,hh-B/2+3)}
      else{g.font=fn(l);g.fillStyle=rot?"#FF3B30":(l||themaIst()==="light")?C("--txt"):C("--mut");g.fillText(txt,x,hh-B/2+3)}g.globalAlpha=1;lx=x;gez.push(x)}
    // 15-Minuten-Chart: jede volle Stunde blinkt die Linie 1 Minute lang sanft; die 4-Stunden-Linie blinkt immer (auch wenn oben keine Uhrzeit-Marke Platz hat)
    if(perB===900)for(let i=axBars.length-1;i>=0;i--){const t=axBars[i][0],seit=Date.now()/1000-t;if(seit<0)continue;if(seit>=900)break;
      const mm=lt(t).mins;if(mm%60)continue;const vier=mm%240===0,x=X(i);if(x<0||x>pw)continue;
      if(vier?gez.some(u=>Math.abs(u-x)<1):seit>=60)continue;
      KBLINK_ZEIT=true;const welle=.5-.5*Math.cos(seit*Math.PI/1.2);   // weiches An- und Abschwellen, ein Durchgang alle 2,4 Sekunden
      g.globalAlpha=vier?(Math.floor(Date.now()/500)%2?.05:.6):.08+.34*welle;g.strokeStyle=C("--mut");g.lineWidth=vier?3:2;g.beginPath();g.moveTo(Math.round(x)+.5,T);g.lineTo(Math.round(x)+.5,hh-B);g.stroke();g.globalAlpha=1;g.lineWidth=1}
    if(per<=60)for(let i=0;i<cnt;i++){const t=bars[i][0],a=lt(t);if(a.mins%5!==0||(per<60&&t%60>=per))continue;const x=X(i);if(x<28||x>pw-24||gez.some(u=>Math.abs(u-x)<4))continue;   // 5-Minuten-Linien dazwischen: nur Strich und Linie, ohne Uhrzeit
      g.globalAlpha=.09;g.strokeStyle=C("--mut");g.lineWidth=1;if(KZLIN){g.beginPath();g.moveTo(Math.round(x)+.5,T);g.lineTo(Math.round(x)+.5,hh-B);g.stroke()}g.globalAlpha=.7;g.beginPath();g.moveTo(Math.round(x)+.5,hh-B);g.lineTo(Math.round(x)+.5,hh-B+4);g.stroke();g.globalAlpha=1}
    g.font=fn(0);g.fillStyle=(themaIst()==="light"?C("--txt"):C("--mut"));g.lineWidth=1}
  if(OFF<=0&&cnt&&!lastSkip){const lab=per<60?new Date(bars[cnt-1][0]*1000).toLocaleTimeString("de-DE"):kZt(bars[cnt-1][0]),tw=g.measureText(lab).width+12,x=Math.min(lastX,pw-tw/2);g.fillStyle=C("--akz");g.fillRect(x-tw/2,hh-B+2,tw,B-4);g.fillStyle="#fff";g.font="bold 11px ui-sans-serif,system-ui,sans-serif";g.textAlign="center";g.fillText(lab,x,hh-B/2+1);g.font="11px ui-sans-serif,system-ui,sans-serif";g.fillStyle=C("--mut")}
  KTRI=[];
  g.save();g.beginPath();g.rect(0,0,w,hh-B);g.clip();
  if(KSICHT<2){kZonenZeichnen(g,Y,X,end-cnt,pw,hh,B,T);kNiveausZeichnen(g,Y,pw,hh,B,T)}
  g.restore();
  g.save();g.beginPath();g.rect(0,0,w,hh-B);g.clip();   // Kerzen, Wolken und Linien reichen nie in die Zeitleiste unten hinein
  g.save();g.beginPath();g.rect(0,0,pw,hh-B);g.clip();   // und nie in die Preisleiste rechts
  if(kIndOK())kIndFill(g,Y,X,CH.ind,end-cnt,cnt);
  if(KSICHT<2&&typeof kSessZeichnen==="function")kSessZeichnen(g,Y,X,end-cnt,pw,T,ph);
  kVierFlaeche(g,Y,X,end-cnt,pw,T,ph);
  const cw=(CH.roh&&KF.f==="re")?Math.max(2,BW-1):Math.max(1,BW*0.72);   // Renko: Ziegel fuellen die ganze Spaltenbreite
  const kf=kKfFarben(C);
  bars.forEach((b,i)=>{const up=b[4]>=b[1],fu=up?kf.uf:kf.df,rd=up?kf.ub:kf.db,x=Math.round(X(i))+.5;
    g.lineWidth=cw>=30?3:cw>=16?2:1;g.strokeStyle=rd;g.beginPath();g.moveTo(x,Y(b[2]));g.lineTo(x,Y(b[3]));g.stroke();const y1=Y(Math.max(b[1],b[4])),y2=Y(Math.min(b[1],b[4])),hk=Math.max(1,y2-y1);
    if(fu!=="transparent"){g.fillStyle=fu;g.fillRect(x-cw/2,y1,cw,hk)}
    if(cw>=3){g.strokeStyle=rd;g.strokeRect(Math.round(x-cw/2)+.5,y1+.5,Math.max(1,cw-1),Math.max(0,hk-1))}else if(fu==="transparent"){g.fillStyle=rd;g.fillRect(x-cw/2,y1,cw,hk)}});
  if(kIndOK()){kIndLinien(g,C,Y,X,CH.ind,end-cnt,cnt);kIndSignale(g,Y,X,CH.ind,end-cnt,cnt)}
  g.restore();if(kIndOK())kVwapMarke(g,Y,CH.ind,lo,hi,pw);
  g.restore();
  g.save();g.beginPath();g.rect(0,0,w,hh-B);g.clip();
  const zhk=KZHOV||KZFERN;if(zhk&&KSICHT<2){const zh=kZonSicht().find(z=>kZKey(z)===zhk);if(zh)kZonenZeichnen(g,Y,X,end-cnt,pw,hh,B,T,zh)}   // Maus auf einer Zone: Zone samt Schrift ueber die Kerzen
  kMessZeichnen(g,C,Y,X,end-cnt,pw,hh,B,T);
  g.restore();
  if(typeof kLinZeichnen==="function")kLinZeichnen(g,C,pw,T,ph);
  const last=(CH.roh||all)[(CH.roh||all).length-1];g.setLineDash([2,3]);g.lineWidth=1;g.strokeStyle=themaIst()==="light"?C("--txt"):"#f2f2f2";g.beginPath();g.moveTo(0,Y(last[4]));g.lineTo(pw,Y(last[4]));g.stroke();g.setLineDash([]);
    const hits=[],drgs=[],busy=[];
  const chip=(x,y,text,o)=>{const sc=o.scale||1;g.font="bold "+(11*sc)+"px ui-sans-serif,system-ui,sans-serif";const tw=g.measureText(text).width+14*sc,hx=x,h2=18*sc,hy=y-h2/2;
    g.beginPath();g.roundRect?g.roundRect(hx,hy,tw,h2,4):g.rect(hx,hy,tw,h2);g.fillStyle=o.fill||C("--card");g.fill();g.lineWidth=o.dick?2:1;g.strokeStyle=o.stroke||o.fill||C("--line");g.stroke();
    g.fillStyle=o.color||C("--txt");g.textAlign="left";g.textBaseline="middle";g.fillText(text,hx+7*sc,y);if(o.fn||o.drag||o.hoverId!=null)hits.push({x:hx,y:hy,w:tw,h:h2,fn:o.fn,drag:o.drag,hoverId:o.hoverId,t:text});g.font="11px ui-sans-serif,system-ui,sans-serif";g.lineWidth=1;return tw+4};
  const fitT=(t,wt,sz)=>{const FF=" ui-sans-serif,system-ui,sans-serif";g.font=wt+" "+sz+"px"+FF;const mx=R-8,w0=g.measureText(t).width;if(w0>mx)g.font=wt+" "+(sz*mx/w0)+"px"+FF};
  const tag=(y,text,col)=>{g.fillStyle=col;g.fillRect(pw,y-9,R,18);g.fillStyle="#fff";g.textAlign="left";g.font="bold 11px ui-sans-serif,system-ui,sans-serif";g.fillText(text,pw+6,y);g.font="11px ui-sans-serif,system-ui,sans-serif"};
  const posTag=(y,l,p,pre,hot)=>{const buy=p.seite==="buy",col=buy?C("--ok"):C("--rot");   // Einstiegs-Marke auf der Preisskala: Richtung + Einstiegspreis, weiss umrandet
    g.fillStyle=col;g.fillRect(pw,y-14,R,28);g.strokeStyle="#fff";g.lineWidth=hot?3.5:1.5;g.strokeRect(pw+(hot?1.75:.75),y-(hot?12.25:13.25),R-(hot?3.5:1.5),hot?24.5:26.5);g.lineWidth=1;
    g.fillStyle="#fff";g.textAlign="left";{const t1=(pre||"")+(buy?"LONG ":"SHORT ")+p.einheiten;fitT(t1,hot?"900":"bold",hot?11:10);g.fillText(t1,pw+5,y-6)}
    g.font=(hot?"900 12px":"bold 11px")+" ui-sans-serif,system-ui,sans-serif";g.fillText(kPxT(l.p),pw+5,y+6);g.font="11px ui-sans-serif,system-ui,sans-serif"};
  KHZ=[];
  const kOwn=l=>l.pos?String(l.pos.id):l.ord?"o"+l.ord.id:(l.drag&&/^(psl|ptp|osl|otp|opr)$/.test(l.drag.kind))?(l.drag.kind[0]==="o"?"o":"")+l.drag.id:(l.drag&&/^(tsl|ttp)$/.test(l.drag.kind))?"v":null;   // zu welcher Position/Order gehoert die Linie
  const hk=KXHOV!=null?String(KXHOV).split("|")[0]:null;
  {if(hk!==null){const vorn=lines.filter(l=>kOwn(l)===hk),hinten=lines.filter(l=>kOwn(l)!==hk);if(vorn.length){lines.length=0;hinten.concat(vorn).forEach(l=>lines.push(l))}}}   // Maus auf einer Order/Position: deren Preise, SL, TP und ✕ werden zuletzt gezeichnet und liegen damit oben
  const kFokus=hk!==null&&/^o?\d+$/.test(hk)&&lines.some(l=>kOwn(l)===hk);   // Maus auf einem Trade: seine Linien leuchten, die anderen Trades werden blass
  const kZeilen=lines.filter(l=>(l.pos||l.ord)&&l.p>=lo&&l.p<=hi).map(l=>Math.round(Y(l.p))+.5),kSchilder=[];
  if(!KQAUS){const q=(CH.roh||all)[(CH.roh||all).length-1];kZeilen.push(Math.round(Y(q[4])))}   // Hoehen der Positions-/Order-Zeilen: Schilder weichen ihnen aus
  const kFrei=y=>{const stoert=ly=>ly<48||kZeilen.some(z=>Math.abs(ly+8-z)<20)||kSchilder.some(o=>Math.abs(ly-o)<18);let ly=y-17;if(stoert(ly)){for(let k=1;k<12;k++){const hoch=y-17-k*9,tief=y+1+(k-1)*9;if(hoch>=T&&!stoert(hoch)){ly=hoch;break}if(tief<=T+ph-16&&!stoert(tief)){ly=tief;break}}}kSchilder.push(ly);return ly};
  [0,1,2].forEach(lage=>lines.forEach((l,i)=>{if(lage&&(lage===2)!==!!(l.pos||l.ord))return;const eig=kOwn(l);g.globalAlpha=kFokus&&eig!==null&&eig!=="v"&&eig!==hk?.18:1;if(l.pos&&(l.p<lo||l.p>hi)){if(lage!==2)return;const up=l.p>hi;const ks=parseFloat(getComputedStyle(document.getElementById("kCW")).getPropertyValue("--ks"))||1;posTag(up?Math.max(T+16,Math.round(4+18*ks+4+14)):T+ph-16,l,l.pos,up?"▲ ":"▼ ");return}if(l.p<lo||l.p>hi)return;const y=Math.round(Y(l.p))+.5,hot=(hk!==null&&kOwn(l)===hk)||(KWAHL!=null&&kOwn(l)===String(KWAHL));if(!lage){if(l.info&&kOwn(l)!=null)KHZ.push({y:y,id:kOwn(l)+"|l"+l.drag.kind});else if(l.pos||l.ord)KHZ.push({y:y,id:eig+"|e"});if(kFokus&&eig===hk){g.save();g.strokeStyle=l.c;g.lineWidth=11;g.globalAlpha=l.pos||l.ord?.16+.34*(.5+.5*Math.sin(Date.now()/320)):.22;g.beginPath();g.moveTo(0,y);g.lineTo(pw,y);g.stroke();g.restore()}if(l.drag)drgs.push({y:y,kind:l.drag.kind,id:l.drag.id});g.lineWidth=(l.w||1)+(hot?2.5:0);if(l.be){g.lineWidth+=.3;g.strokeStyle="#22c55e";g.setLineDash([]);g.beginPath();g.moveTo(0,y);g.lineTo(pw,y);g.stroke()}g.strokeStyle=l.be?"#ff3b30":l.c;g.setLineDash(l.be?[8,8]:l.d||[]);g.beginPath();g.moveTo(0,y);g.lineTo(pw,y);g.stroke();g.setLineDash([]);g.lineWidth=1;return}
    if(l.pos){const p=l.pos,buy=p.seite==="buy",pn=p.pnl,pnC=pn>=0?C("--ok"):C("--rot");let x=8+kZR();
      if(kNr(p))x+=chip(x,y,kNr(p),{fill:C("--akz"),color:"#fff",scale:1.3,hoverId:p.id+"|n"});
      if(KWAHL===p.id)x+=chip(x,y,"✔ gewählt",{fill:C("--akz"),color:"#fff",dick:true});
      if(p.quelle&&String(p.quelle).indexOf("Agent")===0)x+=chip(x,y,"12er-Team KI"+(kSignal(p.quelle)?" · "+kSignal(p.quelle):""),{fill:C("--akz"),color:"#fff"});
      const hs=(id,b)=>b*(KXHOV===id||(id===p.id+"|s"&&KXHOV===p.id+"|lpsl")||(id===p.id+"|t"&&KXHOV===p.id+"|lptp")?1.5:1);   // Maus drueber: Knopf wird 50 % groesser
      x+=chip(x,y,(buy?"+":"−")+p.einheiten,{fill:l.c,color:"#fff",scale:hs(p.id+"|m",1.3),hoverId:p.id+"|m"});
      if(p.zeit){const d_=new Date(p.zeit*1000),heute=d_.toDateString()===new Date().toDateString();   // Uhrzeit der Eroeffnung (an einem anderen Tag mit Datum)
        x+=chip(x,y,(heute?"":d_.toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"})+" ")+d_.toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}),{stroke:C("--line"),color:C("--mut"),scale:hs(p.id+"|z",1.3),hoverId:p.id+"|z"})}   // Maus drueber: Uhrzeit wird 50 % groesser
      x+=chip(x,y,(pn>=0?"+":"")+kMoney(pn)+" "+KD.konto.waehrung,{stroke:pnC,color:pnC,scale:hs(p.id+"|g",1.3),dick:true,hoverId:p.id+"|g"});   // Gewinn/Verlust der Position: groesser, damit man ihn besser sieht
      x+=chip(x,y,kPT((buy?1:-1)*((p.aktuell||p.einstieg)-p.einstieg),p.tick||CH.tick),{stroke:pnC,color:pnC,scale:hs(p.id+"|p",1.3),hoverId:p.id+"|p"});   // Punkte und Ticks im Plus/Minus seit dem Einstieg
      x+=chip(x,y,p.sl?"SL ✓":"+ SL",{stroke:C("--rot"),color:C("--rot"),fn:p.sl?null:()=>kSltpSetzen(p.id,"sl"),drag:{kind:"psl",id:p.id},scale:hs(p.id+"|s",1.3),hoverId:p.id+"|s"});if(p.be_done)x+=chip(x,y,"BE",{fill:C("--ok"),color:"#fff"});   // neben dem ✕: SL und TP; fehlt eines, setzt ein Klick es (danach per Linie ziehen verschieben)
      x+=chip(x,y,(p.stufen&&p.stufen.length)?"TP "+p.stufen.filter(q=>q.ok).length+"/"+p.stufen.length:p.tp?"TP ✓":"+ TP",{stroke:C("--ok"),color:C("--ok"),fn:p.tp||(p.stufen&&p.stufen.length)?null:()=>kSltpSetzen(p.id,"tp"),drag:{kind:"ptp",id:p.id},scale:hs(p.id+"|t",1.3),hoverId:p.id+"|t"});
      {const hv=KXHOV===p.id;x+=chip(x,y,"✕",{stroke:C("--rot"),fill:hv?C("--rot"):null,color:hv?"#fff":C("--rot"),fn:()=>kZu(p.id),scale:hv?1.95:1.3,dick:true,hoverId:p.id})}busy.push({y:y,x:x});
      posTag(y,l,p,"",hot)}
    else if(l.l.length>4){const hvL=!!(l.drag&&kOwn(l)!=null&&KXHOV===kOwn(l)+"|l"+l.drag.kind),bh=hvL?24:16;g.font="bold "+(hvL?15:11)+"px ui-sans-serif,system-ui,sans-serif";const tw=g.measureText(l.l).width+12,ly=l.ord?y-17:kFrei(y),lyy=ly-(bh-16)/2,lx=l.sltp?37+kZR():pw-tw-4;g.fillStyle=l.c;g.fillRect(lx,lyy,tw,bh);g.fillStyle="#fff";g.textAlign="left";g.fillText(l.l,lx+6,lyy+bh/2);g.font="11px ui-sans-serif,system-ui,sans-serif";if(l.sltp)tag(y,kPxT(l.p),l.c);if(l.drag){hits.push({x:lx,y:lyy,w:tw,h:bh,drag:l.drag,hoverId:kOwn(l)!=null?kOwn(l)+"|l"+(l.drag?l.drag.kind:""):null});if(l.sltp)hits.push({x:pw,y:y-9,w:R,h:18,drag:l.drag,hoverId:kOwn(l)!=null?kOwn(l)+"|l"+(l.drag?l.drag.kind:""):null})}
      if(l.weg){const wid=l.wegId||'q|lweg',hv=KXHOV===wid,wx=l.sltp?8+kZR():pw-tw-4-24;chip(wx,ly+8,'✕',{stroke:C('--rot'),fill:hv?C('--rot'):null,color:hv?'#fff':C('--rot'),fn:l.wegFn||(()=>kVorschauAus()),scale:hv?1.875:1.25,dick:true,hoverId:wid});g.font='11px ui-sans-serif,system-ui,sans-serif';g.textAlign='left';g.lineWidth=1}   // ✕ an der blauen Limit-/Stop-Linie: Linie ausblenden
      if(l.ord){const o=l.ord;let x=8+kZR();if(kNr(o))x+=chip(x,y,kNr(o),{fill:C("--akz"),color:"#fff",scale:1.3,hoverId:"o"+o.id+"|n"});if(kTeam(o.quelle))x+=chip(x,y,"12er-Team KI"+(kSignal(o.quelle)?" · "+kSignal(o.quelle):""),{fill:C("--akz"),color:"#fff"});
        x+=chip(x,y,(o.typ==="limit"?"Limit ":"Stop ")+(o.seite==="buy"?"Kauf ":"Verkauf ")+o.einheiten,{fill:C("--grau"),color:"#fff",hoverId:"o"+o.id+"|c"});
        if(o.zeit){const d_=new Date(o.zeit*1000),heute=d_.toDateString()===new Date().toDateString();   // Uhrzeit, zu der die Limit-/Stop-Order aufgegeben wurde
          x+=chip(x,y,(heute?"":d_.toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"})+" ")+d_.toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}),{stroke:C("--line"),color:C("--mut"),scale:KXHOV==="o"+o.id+"|z"?1.5:1,hoverId:"o"+o.id+"|z"})}
        x+=chip(x,y,kPT(o.preis-last[4],CH.tick)+" vom Kurs",{stroke:C("--line"),color:C("--mut"),scale:KXHOV==="o"+o.id+"|p"?1.5:1,hoverId:"o"+o.id+"|p"});   // Abstand der wartenden Order zum aktuellen Kurs
        {const hv=KXHOV==="o"+o.id;x+=chip(x,y,"✕",{stroke:C("--rot"),fill:hv?C("--rot"):null,color:hv?"#fff":C("--rot"),fn:()=>kAb(o.id),scale:hv?1.875:1.25,dick:true,hoverId:"o"+o.id})}busy.push({y:y,x:x})}}}));g.globalAlpha=1;
  kVierGriffZeichnen(g,C,chip,pw,T,ph);
  KM.kreuze.forEach((k,i)=>{const id="m|"+i,hv=KXHOV===id,w=hv?26:17,cx=Math.min(k.x,pw-w/2-2),cy=Math.max(k.y,T+w/2+2);g.save();   // jede Messung hat ihr X oben rechts; Maus drauf: wird groesser
    g.fillStyle=hv?C("--rot"):C("--card");g.strokeStyle=C("--rot");g.lineWidth=1.5;g.beginPath();if(g.roundRect)g.roundRect(cx-w/2,cy-w/2,w,w,4);else g.rect(cx-w/2,cy-w/2,w,w);g.fill();g.stroke();
    g.fillStyle=hv?"#fff":C("--rot");g.font="bold "+(hv?17:12)+"px ui-sans-serif,system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText("✕",cx,cy+.5);g.restore();
    hits.push({x:cx-w/2,y:cy-w/2,w:w,h:w,fn:()=>kMessWeg(k.m),hoverId:id})});
  // (der graue Knopf "Alle Orders loeschen" im Chart ist entfernt: es gibt ihn nur noch neben Break-Even)
  {const mm=KXHOV!=null?/^(o?\d+|v)\|(s|t|lpsl|lptp|losl|lotp|ltsl|lttp)$/.exec(KXHOV==="q|sl"?"v|s":KXHOV==="q|tp"?"v|t":String(KXHOV)):null;   // Maus auf SL/TP (Knopf, Linie oder Schild): Info-Kasten mit Geld, Ticks, % vom Konto und CRV
    if(mm){const art=mm[2]==="s"||/sl$/.test(mm[2])?"SL":"TP",ln=lines.find(l=>l.info&&l.info.art===art&&kOwn(l)===mm[1]);
      if(ln){const i=ln.info,w2=KD.konto.waehrung,fz=(x,d)=>x.toLocaleString("de-DE",{minimumFractionDigits:d,maximumFractionDigits:d});
        const t1=(art==="SL"?"Stop-Loss":"Take-Profit")+" bei "+kPx(i.preis),t2=(i.geld>=0?"+":"−")+fz(Math.abs(i.geld),2)+" "+w2+"  ·  "+Math.round(i.ticks).toLocaleString("de-DE")+" Ticks  ·  "+fz(Math.abs(i.pct),2)+" % vom Konto",t3=i.crv>0?"CRV 1 : "+fz(i.crv,2):"";
        const rows=t3?[t1,t2,t3]:[t1,t2];g.font="bold 11px ui-sans-serif,system-ui,sans-serif";const bw=Math.max(...rows.map(t=>g.measureText(t).width))+18,bh=rows.length*15+8,yl=Math.round(Math.min(T+ph,Math.max(T,Y(ln.p))));   // auch wenn die Linie ausserhalb des Charts liegt (z. B. weit entferntes TP): Info trotzdem zeigen

        let by=art==="TP"?Math.min(yl,KMY)-bh-14:Math.max(yl,KMY)+18;by=Math.max(T+4,Math.min(hh-B-bh-4,by));let bx=Math.max(8,Math.min(pw-bw-8,KMX+14));
        {const trifft=(x_,y_)=>busy.some(z=>x_<z.x+6&&y_<z.y+18&&y_+bh>z.y-18);   // nie ueber eine Positions- oder Order-Zeile legen: erst daneben, sonst darueber/darunter
          if(trifft(bx,by)){const rechts=Math.max(...busy.map(z=>z.x))+12;if(rechts+bw<=pw-8)bx=Math.max(bx,rechts);else for(let k=1;k<30;k++){const o_=by-k*12,u_=by+k*12;if(o_>=T+4&&!trifft(bx,o_)){by=o_;break}if(u_+bh<=hh-B-4&&!trifft(bx,u_)){by=u_;break}}}}
        g.fillStyle=C("--card");g.strokeStyle=ln.c;g.lineWidth=2;g.beginPath();g.roundRect?g.roundRect(bx,by,bw,bh,6):g.rect(bx,by,bw,bh);g.fill();g.stroke();g.lineWidth=1;
        g.textAlign="left";rows.forEach((t,k)=>{g.fillStyle=k===0?ln.c:C("--txt");g.fillText(t,bx+9,by+4+k*15+8)});g.font="11px ui-sans-serif,system-ui,sans-serif"}}}
  /* aktueller Preis: Schnell-Order-Leiste links, Preis mit Kerzen-Countdown rechts */
  const ly=Math.round(Y(last[4]));
  if(ly>12&&ly<hh-B-12&&!KQAUS){let x=8+kZR();busy.forEach(b=>{if(Math.abs(b.y-ly)<22)x=Math.max(x,b.x+8)});const sl=$("kSlOn").checked,tp=$("kTpOn").checked,buy=KS.seite==="buy";
    const hq=(id,b)=>b*(KXHOV===id?1.5:1);   // Maus drueber: Knopf wird 50 % groesser
    if(KS.typ==="market"){
      x+=chip(x,ly,"Sell",{fill:C("--rot"),color:"#fff",fn:()=>kSchnell("sell"),scale:hq("q|sell",1),hoverId:"q|sell"});
      x+=chip(x,ly,"Buy",{fill:C("--ok"),color:"#fff",fn:()=>kSchnell("buy"),scale:hq("q|buy",1),hoverId:"q|buy"})}
    else x+=chip(x,ly,(buy?"Buy ":"Sell ")+(KS.typ==="limit"?"Limit":"Stop"),{fill:buy?C("--ok"):C("--rot"),color:"#fff",fn:()=>kSchnell(KS.seite),scale:hq("q|ord",1),hoverId:"q|ord"});
    // Reihenfolge wie bei der offenen Position: erst SL, dann TP (SL ist Pflicht und bleibt immer an)
    x+=chip(x,ly,"SL",{stroke:C("--rot"),color:"#fff",fill:C("--rot"),fn:()=>{kSlWarnung("Der Stop-Loss ist Pflicht und bleibt immer eingeschaltet. Den Abstand stellst du in der Orderleiste unter Stop-Loss ein.")},scale:hq("q|sl",1),hoverId:"q|sl"});
    x+=chip(x,ly,"TP",{stroke:C("--ok"),color:tp?"#fff":C("--ok"),fill:tp?C("--ok"):C("--card"),fn:()=>kTpWechsel(),scale:hq("q|tp",1),hoverId:"q|tp"});
    x+=chip(x,ly,String(parseFloat($("kUnits").value)||0),{stroke:C("--line"),color:C("--txt"),scale:hq("q|menge",1),hoverId:"q|menge"});
    x+=chip(x,ly,(KS.typ==="market"?"Markt":KS.typ==="limit"?"Limit":"Stop")+" ▾",{stroke:C("--akz"),color:C("--akz"),fn:()=>kTyp(KS.typ==="market"?"limit":KS.typ==="limit"?"stop":"market"),scale:hq("q|typ",1),hoverId:"q|typ"});
    window.KQB=x+30;
    chip(x,ly,"✕",{stroke:C("--rot"),fill:KXHOV==="q|aus"?C("--rot"):null,color:KXHOV==="q|aus"?"#fff":C("--rot"),fn:()=>kVorschauAus(),scale:hq("q|aus",1),hoverId:"q|aus"})}   // ✕: Schnell-Orderleiste ausblenden, kommt erst wieder mit Klick auf "Markt" oben im Orderfeld
  {const rest=Math.max(0,kRest(per)),mm=Math.floor(rest/60),ss=Math.floor(rest%60),cd=rest>=3600?Math.floor(rest/3600)+":"+String(Math.floor(rest%3600/60)).padStart(2,"0")+":"+String(ss).padStart(2,"0"):String(mm).padStart(2,"0")+":"+String(ss).padStart(2,"0");
    g.fillStyle=C("--txt");g.fillRect(pw,ly-9,R,31);g.fillStyle=C("--card");g.textAlign="left";g.font="bold 11px ui-sans-serif,system-ui,sans-serif";g.fillText(kPxT(last[4]),pw+6,ly);fitT(cd,"bold",11);g.fillText(cd,pw+6,ly+14);g.font="11px ui-sans-serif,system-ui,sans-serif"}
  {KPF_AKTIV=false;   // Kurs ausserhalb des Charts: grosser Pfeil am Rand (oben / unten / rechts); Klick bringt den Chart zum aktuellen Kurs
    const pf=(id,dir,cx,cy,txt)=>{KPF_AKTIV=true;const hov=KXHOV===id,sc=hov?1.4:1,ph_=Math.floor(Date.now()/450)%2;g.save();g.globalAlpha=hov?1:(ph_?1:.5);g.strokeStyle=C("--akz");g.lineWidth=4.5*sc;g.lineCap="round";g.lineJoin="round";
      for(let k=0;k<=0;k++){const o=k*36*sc;g.beginPath();   // ein Pfeil (frueher drei nebeneinander)
        if(dir==="u"){g.moveTo(cx+o-13*sc,cy+6*sc);g.lineTo(cx+o,cy-7*sc);g.lineTo(cx+o+13*sc,cy+6*sc)}
        else if(dir==="d"){g.moveTo(cx+o-13*sc,cy-6*sc);g.lineTo(cx+o,cy+7*sc);g.lineTo(cx+o+13*sc,cy-6*sc)}
        else{g.moveTo(cx-6*sc,cy+o-13*sc);g.lineTo(cx+7*sc,cy+o);g.lineTo(cx-6*sc,cy+o+13*sc)}g.stroke()}
      g.font="bold "+(12*sc)+"px ui-sans-serif,system-ui,sans-serif";g.fillStyle=C("--txt");g.textBaseline="middle";const tw=g.measureText(txt).width;let hx,hy,hw,hh_;
      if(dir==="r"){g.textAlign="right";g.fillText(txt,cx-20*sc,cy);hx=cx-28*sc-tw;hy=cy-26*sc;hw=tw+28*sc+26*sc;hh_=52*sc}
      else{g.textAlign="left";g.fillText(txt,cx+24*sc,cy);hx=cx-22*sc;hy=cy-22*sc;hw=tw+22*sc+30*sc;hh_=44*sc}
      g.restore();g.textAlign="left";g.textBaseline="alphabetic";g.font="11px ui-sans-serif,system-ui,sans-serif";g.lineWidth=1;hits.push({x:hx,y:hy,w:hw,h:hh_,fn:kZurueckLive,hoverId:id})};
    const lp=last[4];
    const zt=m=>m<120?Math.round(m)+" Min":m<2880?(Math.round(m/6)/10).toLocaleString("de-DE")+" Std":(Math.round(m/144)/10).toLocaleString("de-DE")+" Tage";   // Kerzen in Zeit umrechnen (je Zeitrahmen)
    const tk_=Number(CH.tick)>0?Number(CH.tick):0.01,pk=v=>(Math.round(Math.round(v/tk_)*tk_*1e6)/1e6).toLocaleString("de-DE",{maximumFractionDigits:2});   // Abstand: hoechstens 2 Nachkommastellen
    if(lp>hi)pf("pf|u","u",pw/2,T+30,"Kurs "+kPxT(lp)+" · "+pk(lp-hi)+" Punkte über dem Chart");
    else if(lp<lo)pf("pf|d","d",pw/2,T+ph-30,"Kurs "+kPxT(lp)+" · "+pk(lo-lp)+" Punkte unter dem Chart");
    if(OFF>0)pf("pf|r","r",pw-70,T+ph/2,OFF+" Kerze"+(OFF===1?"":"n")+" ("+zt(OFF*per/60)+") weiter rechts")
    if(KPF_AKTIV){const ph2=Math.floor(Date.now()/450)%2;g.save();g.globalAlpha=ph2?1:.45;g.fillStyle=C("--akz");   // nur blinkende Felder: Preis (rechts) und Uhrzeit (unten), keine Linien
      const hy2=lp>hi?Math.max(T+16,Math.round(4+18*(parseFloat(getComputedStyle(document.getElementById("kCW")).getPropertyValue("--ks"))||1)+4+14))+(lines.some(l=>l.pos&&l.p>hi)?24:0):lp<lo?T+ph-16-(lines.some(l=>l.pos&&l.p<lo)?24:0):Math.min(T+ph-2,Math.max(T+2,Y(lp)));   // Preisfeld liegt unter Zahnrad/Preis/+/−/A bzw. unter dem Positions-Schild
      g.font="bold 11px ui-sans-serif,system-ui,sans-serif";g.textBaseline="middle";g.textAlign="left";g.fillRect(pw,hy2-9,R,18);g.fillStyle="#fff";g.fillText(kPxT(lp),pw+6,hy2);
      {const lab=kZt(last[0]),tw=g.measureText(lab).width+12,cx=OFF>0?pw-tw/2:Math.min(lastX,pw-tw/2);g.globalAlpha=1;g.clearRect(cx-tw/2-2,hh-B+1,tw+4,B-2);g.globalAlpha=ph2?1:.45;g.fillStyle=C("--akz");g.fillRect(cx-tw/2,hh-B+2,tw,B-4);g.fillStyle="#fff";g.textAlign="center";g.fillText(lab,cx,hh-B/2+1)}
      g.restore()}}
  if(kDalOK())kDalZeichnen(g,Y,X,CH.dal,end-cnt,cnt,BW);   // Golden-DAL-Dreiecke als LETZTES zeichnen: liegen immer ganz oben, nichts (Linien, Kaufleiste, Marken) ueberdeckt sie
  kZeitMarke(g,C,X,bars,hh,B,pw,T,w);
  CHITS=hits;CHDRG=drgs;
  if(chHover!=null&&bars[chHover]){const b=bars[chHover];$("kChov").textContent=new Date(b[0]*1000).toLocaleString("de-DE",{dateStyle:"short",timeStyle:"short"})+(chTri?"  ·  "+chTri.txt:"")}
  else $("kChov").innerHTML=kKopfH(CH.label)
}
// 2 Charts: das Fadenkreuz des einen Charts erscheint zur gleichen Uhrzeit und zum gleichen Preis auch im anderen
let KFERN=null,KFRAF=0,KZFERN=null,KNFERN=null;   // KZFERN/KNFERN: Zone bzw. Hoch-/Tief-Linie, auf der die Maus im ANDEREN Chart (15 Min <-> 1 Min) steht
function kHovSenden(){try{const w=window.KLINKS?parent:(document.querySelector("#kLinksBox iframe")||{}).contentWindow;if(w&&w.kHovSetzen)w.kHovSetzen(CH&&CH.sym,KZHOV,KNHOV)}catch(e){}}
function kHovSetzen(sym,z,n){if(!CH||CH.sym!==sym){z=null;n=null}if(z===KZFERN&&n===KNFERN)return;KZFERN=z;KNFERN=n;if(!KFRAF)KFRAF=requestAnimationFrame(()=>{KFRAF=0;chartZeichnen()})}
function kFernSetzen(p){if(!p&&!KFERN)return;KFERN=p;if(p){chMaus=null;chHover=null;chTri=null}if(!KFRAF)KFRAF=requestAnimationFrame(()=>{KFRAF=0;chartZeichnen()})}
function kFernSenden(p){try{const w=window.KLINKS?parent:(document.querySelector("#kLinksBox iframe")||{}).contentWindow;if(w&&w.kFernSetzen)w.kFernSetzen(p)}catch(e){}}
function kFernMelden(){KFERN=null;const b=CHV&&CHV.bars,n=b?b.length:0;let t=null;if(chHover!=null&&n)t=chHover<n?b[chHover][0]:b[n-1][0]+(chHover-n+1)*(K_PER[CH.tf]||60);
  const p=chMaus&&CHY?kYPreis(chMaus.y):null;kFernSenden(t==null&&p==null?null:{sym:CH.sym,t:t,p:p})}
setInterval(()=>{if((chMaus||chHover!=null)&&CH&&CHV&&!AX&&!document.hidden)kFernMelden()},500);   // Maus steht still, aber die Skala wandert mit dem Kurs
$("kCv").addEventListener("mousemove",e=>{if(!CH||!CH.bars||!CHV||AX){chMaus=null;kFernSenden(null);return}const r=$("kCv").getBoundingClientRect(),x=(e.clientX-r.left)/KSC,y=(e.clientY-r.top)/KSC;let i=Math.floor((x-(CHV.pw-(CHV.cnt+(CHV.FUT||0))*CHV.BW))/CHV.BW);
  chTri=null;let bd=1e9;for(const t of KTRI){const dd=Math.hypot(t.x-x,t.y-y);if(dd<=t.r&&dd<bd){bd=dd;chTri=t}}if(chTri)i=chTri.i;
  chHover=(i>=0&&i<CHV.cnt+(CHV.FUT||0))?i:null;chMaus=(x>=0&&x<=CHY.pw&&y>=CHY.T&&y<=CHY.hh-CHY.B)?{y:y}:null;chartZeichnen();kFernMelden()});

let KBW=null,KHP=null;try{KBW=parseFloat(localStorage.getItem('kBW'))||null;KHP=parseFloat(localStorage.getItem('kHP'))||null}catch(e){}
let DR=null,CHY=null,CHDRG=[],CHV=null,BWm=KBW,OFF=0,PRm=null,AX=null,AUTOY=true,AUTOH=null,FOL=null;
AUTOY=true;   // A (Autofolgen) ist immer beim Start an
let KIND=true;try{KIND=localStorage.getItem("kInd")!=="0"}catch(e){}
let KMA="ema";try{KMA=localStorage.getItem("kMa")==="alma"?"alma":"ema"}catch(e){}   // Golden EMA oder Golden ALMA (dein Indikator im TradingView)
function kMaAnzeige(){const a=$("kIndBtn"),b=$("kAlmaBtn");if(a)a.classList.toggle("an",KIND&&KMA==="ema");if(b)b.classList.toggle("an",KIND&&KMA==="alma")}
function kMaWechsel(art){if(KIND&&KMA===art)KIND=false;else{KIND=true;KMA=art}try{localStorage.setItem("kInd",KIND?1:0);localStorage.setItem("kMa",KMA)}catch(e){}kMaAnzeige();chartZeichnen();if(KIND&&CH&&(!CH.ind||CH.ind.ma!==KMA)){chBusy=false;chartLade()}}
function kIndKlick(){kMaWechsel("ema")}
function kAlmaKlick(){kMaWechsel("alma")}
setTimeout(kMaAnzeige,0);
const kIndOK=()=>KSICHT<2&&KIND&&CH&&CH.ind&&CH.ind.e9&&CH.ind.e9.length===CH.bars.length&&CH.ind.ma===KMA;
let KDAL=true;try{KDAL=localStorage.getItem("kDal")!=="0"}catch(e){}
function kDalKlick(){KDAL=!KDAL;try{localStorage.setItem("kDal",KDAL?1:0)}catch(e){}const b=$("kDalBtn");if(b)b.classList.toggle("an",KDAL);chartZeichnen()}
setTimeout(()=>{const b=$("kDalBtn");if(b)b.classList.toggle("an",KDAL)},0);
const kDalOK=()=>KSICHT<2&&KDAL&&CH&&CH.dal&&CH.dal.e20&&CH.dal.e20.length===CH.bars.length;
let KTRI=[],chTri=null,chPin=null;   // Dreiecke im Bild (zum Anfahren und Anklicken); angeklicktes Dreieck bleibt markiert
let KBLINK_ZEIT=false;(function takt(){setTimeout(()=>{takt();const e=document.getElementById("kErinn");if(e)e.style.opacity=Math.floor(Date.now()/500)%2?".45":"1";if(KBLINK_ZEIT&&!document.hidden)chartZeichnen()},500-Date.now()%500+10)})();   // Takt nach der Uhr: beide Charts und die Kerzen-Erinnerung wechseln im selben Moment   // Zeitmarken unten blinken (1 Min: 4 Std 15 Min lang, Stunde 5 Min, halbe Stunde 3 Min, Viertelstunde 1 Min; bis 1 Std-Chart: nur die 4-Stunden-Marke)
let KPF_AKTIV=false;setInterval(()=>{if(KPF_AKTIV&&!document.hidden)chartZeichnen()},450);
let KBLINK_AKTIV=false,KPIEP=true,KAU=null,KNURBAND=false;
try{KNURBAND=localStorage.getItem("kNurBand")==="1"}catch(e){}
function kWolkKlick(){KNURBAND=!KNURBAND;try{localStorage.setItem("kNurBand",KNURBAND?1:0)}catch(e){}const b=$("kWolkBtn");if(b)b.classList.toggle("an",KNURBAND);chartZeichnen()}
setTimeout(()=>{const b=$("kWolkBtn");if(b)b.classList.toggle("an",KNURBAND)},0);
function kBandPasst(idx,buy){   // Wolke 9/21 (die farbige Flaeche im Chart): gruen = EMA 9 ueber EMA 21, sonst rot. Ohne Daten wird nichts versteckt.
  const a=CH.ind&&CH.ind.e9,b=CH.ind&&CH.ind.e21;if(!a||!b||a[idx]==null||b[idx]==null)return true;return (a[idx]>b[idx])===buy}
// Preise, an denen Linie und Zahl stehen. Micro Gold 15 Min: zusaetzlich immer jede 25er-Marke (25/50/75/100), solange zwischen zwei Marken 16 px Platz sind.
const kGM=()=>!!CH&&(CH.sym==="MGC=F"||CH.sym==="GC=F");   // Gold Mikro und Gold Spot (XAUUSD) bekommen dieselbe Preisskala und dieselben Preislinien
const kViertel=()=>!CH?0:CH.sym==="BTC-USD"?250:CH.sym==="SI=F"||CH.sym==="SIL=F"?.25:0;
const kPxT=x=>CH&&CH.sym==="BTC-USD"&&x!=null?Math.round(x).toLocaleString("de-DE"):kPx(x);
function kPreisWerte(lo,hi,step,Y){const w=[];for(let n=Math.ceil(lo/step-1e-9);n*step<hi;n++)w.push(Math.round(n*step*1e6)/1e6);
  if(kViertel()){const q=kViertel();if(Math.abs(Y(0)-Y(q))<(chTf==="15m"?10:16))return w;   // Bitcoin (250) und Silber (0,25): die Viertel-Level liegen immer als Linie im Chart
    const m=[];for(let n=Math.ceil(lo/q-1e-9);n*q<hi;n++)m.push(n*q);return w.filter(v=>m.every(x=>Math.abs(v-x)<1e-6||Math.abs(Y(v)-Y(x))>=16)&&!m.some(x=>Math.abs(v-x)<1e-6)).concat(m)}
  if(kGM()&&chTf!=="15m"&&Math.abs(Y(0)-Y(25))>=16){const m=[];for(let n=Math.ceil(lo/25-1e-9);n*25<hi;n++)if(!w.some(v=>Math.abs(v-n*25)<1e-6))m.push(n*25);return w.concat(m)}   // Gold Spot und Micro: die 25er-Level (25/50/75/100) liegen immer als Linie im Chart, auch wenn die Preisskala nur in 10er-Schritten laeuft
  if(!(kGM()&&chTf==="15m")||Math.abs(Y(0)-Y(25))<16)return w;
  const m=[];for(let n=Math.ceil(lo/25-1e-9);n*25<hi;n++)m.push(n*25);
  return w.filter(v=>m.every(x=>Math.abs(Y(v)-Y(x))>=16)).concat(m)}   // andere Zahlen, die einer Marke zu nahe kaemen, entfallen
// Unterkante der Knoepfe oben rechts (Preis-Skala), in Chart-Einheiten: dort steht keine Preiszahl
function kSkalaOben(){const k=document.querySelector(".kzp");return k?(k.getBoundingClientRect().bottom-$("kCv").getBoundingClientRect().top)/(KSC||1)+7:0}
