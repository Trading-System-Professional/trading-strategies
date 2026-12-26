function kWolkPruefen(buy){   // Warnfenster: Long in der roten Wolke oder Short in der gruenen Wolke (EMA 9/21 der letzten Kerze). Gibt true zurueck, wenn der Trade weitergehen soll.
  return new Promise(res=>{
    const e9=CH&&CH.ind&&CH.ind.e9,e21=CH&&CH.ind&&CH.ind.e21,i=CH&&CH.bars?CH.bars.length-1:-1;
    if(!e9||!e21||i<0||e9[i]==null||e21[i]==null){res(true);return}
    const gruen=e9[i]>e21[i];if(buy===gruen){res(true);return}   // Richtung passt zur Wolke: keine Warnung
    const dl=document.createElement("dialog");dl.style.cssText="border:2px solid "+(gruen?"var(--ok)":"var(--rot)")+";border-radius:12px;padding:20px 22px;max-width:420px;background:var(--card,#1e293b);color:var(--txt,#e5e7eb);font-size:1rem";
    dl.innerHTML='<div style="font-size:1.15rem;font-weight:700;margin-bottom:10px">⚠️ Achtung!</div><div style="line-height:1.5">Du bist gerade in der <b style="color:'+(gruen?"var(--ok)":"var(--rot)")+'">'+(gruen?"GRÜNEN":"ROTEN")+' Wolke</b> und willst <b>'+(buy?"LONG (Kaufen)":"SHORT (Verkaufen)")+'</b> handeln. Das geht gegen die Farbe der Wolke.<br><br><b>Willst du den Trade wirklich machen?</b></div><div style="display:flex;gap:10px;margin-top:16px;justify-content:flex-end"><button class="knopf" id="kWwNein" style="padding:8px 18px;font-weight:700">Nein, abbrechen</button><button class="knopf" id="kWwJa" style="padding:8px 18px;background:'+(gruen?"var(--ok)":"var(--rot)")+';color:#fff;border-color:transparent">Ja, Trade machen</button></div>';
    document.body.appendChild(dl);const zu=v=>{try{dl.close()}catch(e){}dl.remove();res(v)};
    dl.querySelector("#kWwNein").onclick=()=>zu(false);dl.querySelector("#kWwJa").onclick=()=>zu(true);dl.addEventListener("cancel",ev=>{ev.preventDefault();zu(false)});
    dl.showModal();dl.querySelector("#kWwNein").focus()})}
function kSlWarnung(text){const d=$("kSlDlg");if(!d)return;$("kSlDlgT").textContent=text||"Jeder Trade braucht einen Stop-Loss. Ohne Stop-Loss wird kein Trade eröffnet.";try{if(!d.open)d.showModal()}catch(e){alert("Trading ohne Stop-Loss ist nicht erlaubt.")}}
function kSlPflicht(el){if(!el.checked){el.checked=true;kSlWarnung("Der Stop-Loss lässt sich nicht ausschalten. Trading ohne Stop-Loss ist nicht erlaubt: Jeder Trade braucht einen Stop-Loss.")}kRechne()}
async function kOrder(){
  const m=KD&&KD.markt;if(!m)return;const buy=KS.seite==="buy",r=kRef(),d=buy?1:-1;
  if(!(await kWolkPruefen(buy))){const e=$("kMeld");e.textContent="Trade abgebrochen.";e.className="kmeld fehl";return}
  if(!$("kSlOn").checked||!(parseFloat($("kSlT").value)>0)||!r){$("kSlOn").checked=true;const e0=$("kMeld");e0.textContent="Kein Trade: Stop-Loss fehlt.";e0.className="kmeld fehl";kSlWarnung("Es wurde kein Trade eröffnet, weil kein gültiger Stop-Loss gesetzt ist. Bitte einen Stop-Loss (Ticks größer als 0) eintragen.");return}   // Sicherheitsregel: Stop-Loss ist Pflicht
  const b={symbol:m.sym,seite:KS.seite,typ:KS.typ,einheiten:$("kUnits").value,preis:KS.typ==="market"?null:$("kPreis").value,tf:window.KTF||chTf};
  if($("kTpOn").checked&&r)b.tp=(r+d*(parseFloat($("kTpT").value)||0)*m.tick).toFixed(6);
  if($("kStOn")&&$("kStOn").checked&&r){const sd=kStDaten(r,d,m.tick);if(sd.fehler){const e1=$("kMeld");e1.textContent=sd.fehler;e1.className="kmeld fehl";return}b.stufen=sd.stufen;b.nach=sd.nach;delete b.tp}
  if($("kSlOn").checked&&r)b.sl=(r-d*(parseFloat($("kSlT").value)||0)*m.tick).toFixed(6);
  const x=await j("/konto-order",b);const e=$("kMeld");e.textContent=x.message;e.className="kmeld "+(x.ok?"gut":"fehl");kLade()
}
async function kSltpSetzen(id,kind){const p=(KD.positionen||[]).find(x=>x.id===id);if(!p)return;   // fehlenden Stop-Loss oder Take-Profit einer offenen Position setzen (Abstand aus der Orderleiste), danach in der Linie ziehen
  const d=p.seite==="buy"?1:-1,t=p.tick||(KD.markt&&KD.markt.tick)||0.01,px=p.aktuell||p.einstieg;let sl=p.sl,tp=p.tp;
  if(kind==="tp"){const n=Math.max(1,parseFloat($("kTpT").value)||500),basis=d>0?Math.max(p.einstieg,px):Math.min(p.einstieg,px);tp=+(basis+d*n*t).toFixed(6)}
  else{const n=Math.max(1,parseFloat($("kSlT").value)||300),basis=d>0?Math.min(p.einstieg,px):Math.max(p.einstieg,px);sl=+(basis-d*n*t).toFixed(6)}
  const x=await j("/konto-modify",{id:id,symbol:"",sl:sl,tp:tp});kMsg(x);kFrisch()}
async function kTpAus(id){const p=(KD.positionen||[]).find(x=>x.id===id);if(!p)return;const x=await j("/konto-modify",{id:id,symbol:"",sl:p.sl,tp:null});kMsg(x);kFrisch()}   // Take-Profit abschalten (Stop-Loss bleibt); wieder an: Knopf "+ TP" anklicken und hochziehen
async function kZu(id){await j("/konto-close",{id:id,symbol:""});kLade()}
async function kAlleZu(){if(!KD||!KD.positionen.length)return;{await j("/konto-closeall",{symbol:""});kLade()}}
async function kFrisch(){let n=0;while(kBusy&&n++<60)await new Promise(r=>setTimeout(r,80));await kLade()}   // wartet, bis ein laufendes Laden fertig ist, und laedt dann wirklich neu
let KBL={be:[],p25:[],p50:[],p75:[]};try{const t=JSON.parse(localStorage.getItem("kBlink")||"{}");for(const k in KBL)if(Array.isArray(t[k]))KBL[k]=t[k]}catch(e){}
function kBlinkMerk(k,ids){KBL[k]=[...new Set(KBL[k].concat(ids))];try{localStorage.setItem("kBlink",JSON.stringify(KBL))}catch(e){}kBlinkUpdate()}
function kBlinkUpdate(){if(!KD||!KD.positionen)return;const offen=new Set(KD.positionen.map(p=>p.id));let geaendert=false;   // blinkt, solange mindestens eine betroffene Position noch offen ist
  [["be","kBtnBE"],["p25","kBtnP25"],["p50","kBtnP50"],["p75","kBtnP75"]].forEach(([k,id])=>{const aufBE=pid=>{const p=KD.positionen.find(q=>q.id===pid);return !!(p&&p.sl!=null&&Math.abs(p.sl-p.einstieg)<=(p.tick||0)*0.5+1e-9)};   // Break-even-Blinken endet, sobald der Stop nicht mehr auf dem Einstieg steht (z. B. ins Minus oder Plus verschoben)
    const rest=KBL[k].filter(x=>offen.has(x)&&(k!=="be"||aufBE(x)));if(rest.length!==KBL[k].length){KBL[k]=rest;geaendert=true}const vomProg=KD.positionen.some(p=>k==="be"?p.be&&aufBE(p.id):(p.teil||[]).includes(+k.slice(1)));const b=$(id);if(b)b.classList.toggle("kblink",rest.length>0||vomProg)});   // vomProg: auch am Handy geschlossen
  if(geaendert)try{localStorage.setItem("kBlink",JSON.stringify(KBL))}catch(e){}}
/* ---------- Trailing Stop ---------- */
try{const t=localStorage.getItem("kTrailT");if(t&&$("kTrailT"))$("kTrailT").value=t}catch(e){}
async function kTrailStep(d){const e=$("kTrailT");let v=parseFloat(e.value)||50;v=KS.slMarkt==="BTC-USD"?Math.max(100,v+Math.sign(d)*100):Math.max(10,Math.round((v+d)/10)*10);e.value=v;kTrailMerk();   // jederzeit aenderbar, in 10er-Schritten
  const m=KD&&KD.markt;if(m&&KD.positionen.some(p=>p.sym===m.sym&&p.trail_t))await kTrailing(true)}   // laeuft der Trailing Stop schon, gilt der neue Abstand sofort
function kTrailStatus(){const b=$("kBtnTR"),m=KD&&KD.markt;if(!b||!m)return;const t=(KD.positionen.find(p=>p.sym===m.sym&&p.trail_t)||{}).trail_t;b.style.background="#7c3aed";b.classList.toggle("kblink",!!t);b.title=(t?"Trailing Stop ist AN ("+t+" Ticks Abstand). ":"")+"Trailing Stop: Der Stop folgt dem Kurs im eingestellten Abstand (in Ticks) und wird nur nachgezogen, nie zurückgesetzt. Gilt für alle Positionen DIESES Marktes."}
function kTrailMerk(){try{localStorage.setItem("kTrailT",$("kTrailT").value)}catch(e){}}
async function kTrailing(an){const m=KD&&KD.markt;if(!m||!KD.positionen.some(p=>p.sym===m.sym)){kMsg({ok:false,message:"Keine offene Position in diesem Markt."});return}
  const t=an?parseFloat($("kTrailT").value):0;if(an&&!(t>0)){kMsg({ok:false,message:"Bitte eine Tick-Zahl größer als 0 eingeben."});return}
  kTrailMerk();const x=await j("/konto-trailing",{symbol:m.sym,ticks:t});kMsg(x);await kFrisch()}
async function kBreakEven(){const m=KD&&KD.markt;if(!m||!KD.positionen.some(p=>p.sym===m.sym)){kMsg({ok:false,message:"Keine offene Position in diesem Markt."});return}const nur=KWAHL;const x=await j("/konto-breakeven",{symbol:m.sym,id:nur||0});kMsg(x);if(x&&x.ok&&nur){KWAHL=null}await kFrisch();if(x&&x.ok)kBlinkMerk("be",KD.positionen.filter(p=>p.sym===m.sym&&(!nur||p.id===nur)&&p.sl!=null&&Number(p.sl)===Number(p.einstieg)).map(p=>p.id))}
/* ---------- Eine Position im Chart auswaehlen (Klick auf Einstiegs-, SL- oder TP-Linie): Break-Even gilt dann nur fuer sie ---------- */
let KWAHL=null,KMD=null;
function kWahlKnopf(){const b=$("kBtnBE");if(!b)return;if(KWAHL!=null&&(((KD&&KD.positionen)||[]).filter(p=>CH&&p.sym===CH.sym).length<2)||KWAHL!=null&&!((KD&&KD.positionen)||[]).some(p=>p.id===KWAHL&&CH&&p.sym===CH.sym))KWAHL=null;
  b.textContent=KWAHL!=null?"BE nur gewählte":"Break-Even";b.style.boxShadow=KWAHL!=null?"inset 0 0 0 2px #fff":""}
function kWahlKlick(e){if(!CHY||!KD||!CH||KM.on||e.shiftKey)return;
  if(KD.positionen.filter(p=>p.sym===CH.sym).length<2){if(KWAHL!=null){KWAHL=null;kWahlKnopf();chartZeichnen()}return}   // "gewaehlt" gibt es nur bei 2 oder mehr Positionen im Markt (bei einer ist Break-Even eindeutig)if(KMD&&Math.hypot(e.clientX-KMD[0],e.clientY-KMD[1])>4)return;   // gezogen statt geklickt
  const r=$("kCv").getBoundingClientRect(),y=(e.clientY-r.top)/KSC;if(y>=CHY.hh-CHY.B)return;const Y=v=>CHY.T+(CHY.hi-v)/(CHY.hi-CHY.lo)*CHY.ph;
  const nah=KD.positionen.filter(p=>p.sym===CH.sym).map(p=>({id:p.id,d:Math.min(...[p.einstieg,p.sl,p.tp].map((v,i)=>v?Math.abs(Y(v)-y)-(i?0:4):1e9))})).filter(o=>o.d<=7).sort((a,b)=>a.d-b.d).map(o=>o.id);
  const i=nah.indexOf(KWAHL);KWAHL=!nah.length?null:i<0?nah[0]:nah.length>1?nah[(i+1)%nah.length]:null;kWahlKnopf();chartZeichnen()}
$("kCv").addEventListener("mousedown",e=>{KMD=[e.clientX,e.clientY]},true);
addEventListener("keydown",e=>{if(e.key==="Escape"&&KWAHL!=null){KWAHL=null;kWahlKnopf();chartZeichnen()}});
async function kHalb(pz){pz=pz||50;const m=KD&&KD.markt;const ps=m?KD.positionen.filter(p=>p.sym===m.sym):[];if(!ps.length){kMsg({ok:false,message:"Keine offene Position in diesem Markt."});return}let n=0,f="";const okIds=[];for(const p of ps){const x=await j("/konto-partial",{id:p.id,prozent:pz,symbol:""});if(x&&x.ok){n++;okIds.push(p.id)}else if(x&&x.message)f=x.message}kMsg(n?{ok:true,message:n+" Position(en) zu "+pz+" % geschlossen."+(n<ps.length?" "+(ps.length-n)+" nicht möglich: "+f:"")}:{ok:false,message:f||"Nicht möglich."});await kFrisch();if(okIds.length)kBlinkMerk("p"+pz,okIds)}
async function kOrdLoesch(){await kOrdAlleWeg()}
let AMP=null,AMPT=0,AMPSYM="",AMPBUSY=false;
async function kAmpelLade(force){if(AMPBUSY)return;const sym=(KD&&KD.markt&&KD.markt.sym)||"auto";if(!force&&sym===AMPSYM&&Date.now()-AMPT<20000)return;AMPBUSY=true;
  try{const x=await j("/ampel?symbol="+encodeURIComponent(sym));if(x&&x.ok){AMP=x;AMPSYM=sym;AMPT=Date.now();kAmpelZeichnen()}}catch(e){}AMPBUSY=false}
function kAmpelZeichnen(){if(!AMP)return;const n=AMP.gesamt,L=AMP.long,S=AMP.short,dom=L>S?"long":S>L?"short":"";
  const stufe=c=>c>=n?3:c>=Math.ceil(n*2/3)?2:c>=Math.ceil(n*4/9)?1:0;   // 9 von 9 = sehr stark, 6-8 = stark, 4-5 = schwach, darunter kaum
  const txt=["kaum","schwach","stark","sehr stark"];
  const farbe={long:["#6b7280","#4d7c5a","var(--ok)","var(--ok)"],short:["#6b7280","#8a5252","var(--rot)","var(--rot)"]};   // stark und sehr stark: genau das Gruen/Rot der Zeitebenen-Kacheln
  const tab=AMP.zeitrahmen.map(r=>r.label+": "+(r.richtung==="long"?"grün (Kaufen)":r.richtung==="short"?"rot (Verkaufen)":r.richtung==="neutral"?"neutral":"keine Daten")).join("\n");
  const k=dom||"",c=k==="long"?L:k==="short"?S:Math.max(L,S),st=k?stufe(c):0,name=k==="long"?"Long":k==="short"?"Short":"Neutral",fb=k==="long"?"grün":k==="short"?"rot":"";
  const such=k&&st>=2?" – "+name+" suchen":"";const bt=$("kAmpS");if(!bt)return;
  bt.style.background=k?farbe[k][st]:"#6b7280";bt.style.borderColor=bt.style.background;bt.style.color="#fff";
  const zz=(t,g)=>"<span style='display:block;font-size:"+g+"rem;font-weight:800;line-height:1.2;white-space:nowrap'>"+t+"</span>";
  bt.innerHTML=k?zz(name+" "+c+" von "+n+" "+fb,".95")+zz(Math.round(c/n*100)+" %"+(AMP.zeit?" · "+String(AMP.zeit).slice(0,5):""),"1.1")+zz(txt[st]+such.replace(" – "," · "),".95"):zz("Neutral · "+L+" grün, "+S+" rot",".95")+zz("kein klarer Trend",".95");
  bt.title="Zählt die Kacheln: Kurs über EMA 9 und 21 = grün, unter beiden = rot, dazwischen neutral. Stand "+AMP.zeit+":\n"+tab+"\n\nKlick = neu berechnen."}
setInterval(()=>{try{kAmpelLade(false)}catch(e){}},3000);setTimeout(()=>kAmpelLade(true),1500);
async function kOrdAlleWeg(){if(((KD&&KD.orders)||[]).length){const x=await j("/konto-cancelall",{symbol:""});kMsg(x)}if(KS.typ!=="market")kTyp("market");kLade();chartZeichnen()}   // beide Loesch-Knoepfe: sofort, ohne Rueckfrage
async function kAb(id){const x=await j("/konto-cancel",{id:id,symbol:""});if(x&&x.message)kMsg(x);kLade()}
/* Verkauf/Kauf oben im Orderfeld: am Laptop/17 Zoll so hoch, dass Trailing-Stop unten abschliesst; der 49-Zoll uebernimmt dieselbe Hoehe. Schrift waechst mit. */
const KPR_MAX=110;   // hoechstens so hoch (147 war dem Nutzer zu hoch)
let KPRH=0;try{KPRH=Math.min(KPR_MAX,+localStorage.getItem("kPrH")||0)}catch(e){}
function kPrHoehe(){const v=$("kV"),k=$("kK"),sek=document.querySelector("section.karte.tk");if(!v||!k||!sek||!v.offsetHeight)return;
  const breit=matchMedia("(min-aspect-ratio:9/4)").matches,setzen=h=>[v,k].forEach(b=>{b.style.minHeight=h?h+"px":"";b.style.setProperty("--prf",breit&&$("kBid").dataset.f?(+$("kBid").dataset.f).toFixed(3):Math.min(1.15,Math.max(1,h/80)).toFixed(2))});
  if(!breit)delete $("kBid").dataset.f;
  if(innerWidth<1200){setzen(0);return}
  let h=KPRH||(breit?100:0);
  const tr=$("kTrBox");
  if(!breit&&tr&&tr.offsetHeight){const z=parseFloat(getComputedStyle(sek).zoom)||1,frei=(sek.getBoundingClientRect().bottom-tr.getBoundingClientRect().bottom)/z-9;
    if(Math.abs(frei)>2){h=Math.round(Math.min(KPR_MAX,Math.max(60,v.offsetHeight+frei)));KPRH=h;try{localStorage.setItem("kPrH",h);localStorage.setItem("kPrD",devicePixelRatio)}catch(e){}}}
  if(breit){let d=1.5;try{d=+localStorage.getItem("kPrD")||1.5}catch(e){}h=Math.round(h*Math.max(1,d/devicePixelRatio))}   // 49 Zoll: gleich viele echte Bildschirm-Pixel hoch wie am 17 Zoll (dort 150 % Skalierung)
  setzen(h);kPrSchrift(breit)}
/* Zahlen am 49 Zoll: dasselbe Verhaeltnis Zahl zu Knopfbreite wie am Laptop/17 Zoll (dort gemerkt), damit sie gleich aussehen */
function kPrSchrift(breit){const b=$("kBid"),v=$("kV"),k=$("kK");if(!b||!b.firstChild||!v.clientWidth)return;
  const r=document.createRange();r.selectNodeContents(b);const anteil=r.getBoundingClientRect().width/v.getBoundingClientRect().width;if(!anteil)return;
  if(!breit){try{localStorage.setItem("kPrR",anteil.toFixed(3))}catch(e){}return}
  let ziel=0;try{ziel=+localStorage.getItem("kPrR")||0}catch(e){}ziel=Math.min(.65,Math.max(.55,ziel||.65));
  const alt=+b.dataset.f||1,neu=Math.min(1.5,Math.max(.6,alt*ziel/anteil));b.dataset.f=neu;[v,k].forEach(x=>x.style.setProperty("--prf",neu.toFixed(3)))}
setInterval(()=>{try{kPrHoehe()}catch(x){console.error(x)}},500);addEventListener("resize",()=>setTimeout(kPrHoehe,50));
