/* Handy-Ansicht: schlicht, wie die Handy-App eines Brokers. Chart, Sell/Buy mit Lot-Rad, Zeitrahmen-Auswahl, offene Trades.
   Konto waehlbar: 12er-Team oder Haupt (Demokonto, Spielgeld). Der Server erlaubt vom Handy nur: Order, Position schliessen. */
(function(){
const $=id=>document.getElementById(id);
const TF=[["1m","M1"],["3m","M3"],["5m","M5"],["15m","M15"],["30m","M30"],["1h","H1"],["4h","H4"],["1d","D1"]];
let S={};try{S=JSON.parse(localStorage.getItem("hS")||"{}")||{}}catch(e){}
S.tf=S.tf||"5m";S.sym=S.sym||"GC=F";S.k=S.k==="haupt"||S.k==="gast"?S.k:"regel";S.lot=S.lot||{};
const FARBEN=[["Wie im Hauptprogramm (Eisblau / Tiefblau)", "#B3E5FC", "#0277BD"], ["Standard Handy (Blau / Rot)", "#3b82f6", "#ef6a6a"], ["Classic Trading · Grün / Rot", "#26A69A", "#EF5350"], ["Schwarz / Blau", "#1d4ed8", "#000000"], ["Monochrome · Weiß / Grau", "#FFFFFF", "#707782"], ["Midnight Blue · Blau / Eisweiß", "#3399FF", "#DCE6F1"], ["Blue & Black · Royalblau / Silber", "#1769FF", "#AAB4C4"], ["Violet Haze · Violett / Pink", "#B56BFF", "#FF75C8"], ["Vaporwave · Cyan / Magenta", "#00FFFF", "#FF00FF"], ["Ocean · Türkis / Marineblau", "#20B2AA", "#1E3A5F"], ["Neon · Neongrün / Neonrot", "#39FF14", "#FF073A"], ["Lavender · Lavendel / Rosé", "#C4A1FF", "#D9A6C7"], ["Ice Blue · Eisblau / Tiefblau", "#B3E5FC", "#0277BD"], ["Blau / Orange", "#1D4ED8", "#C2410C"], ["Waldgrün / Bordeaux", "#166534", "#9F1239"], ["Weiß / Schwarz", "#FFFFFF", "#111827"], ["Violett / Ocker", "#6D28D9", "#B45309"], ["Lila / Koralle", "#957FEF", "#D99A86"], ["Himmelblau / Pink", "#6FD3F7", "#FF6FA2"], ["Mintgrün / Dunkelrot", "#4DB089", "#CC4F4F"], ["Smaragdgrün / Magenta", "#008F6B", "#C02678"], ["Goldgelb / Anthrazit", "#E5AE24", "#424B54"]];
S.farbe=S.farbe&&S.farbe.u&&S.farbe.d?S.farbe:{u:"#B3E5FC",d:"#0277BD"};
S.niv=Object.assign({tageshoch:1,tagestief:1,wochenhoch:1,wochentief:1,monatshoch:1,monatstief:1,lauf:0,fremd:0,aus:0},S.niv||{});
/* Standard-Reihenfolge der Maerkte: genau wie im Hauptprogramm im Order-Block (Futures, Gold/Silber Spot, Krypto) */
const STD_REIHE=["ES=F","NQ=F","YM=F","RTY=F","CL=F","NG=F","MGC=F","SIL=F","GC=F","SI=F","BTC-USD","ETH-USD","SOL-USD"];
/* Was im Chart und bei den Signalen zu sehen ist (alles einzeln ein- und ausschaltbar, Einstellungen) */
S.an=Object.assign({wolke:1,band:1,sess:1,asia:1,london:1,ny:1,wsig:1,gitP:1,gitZ:1,wAnz:1,marken:1,kerze:1,rot:1,blink:1,vwap:1,zonen:1,z4:1,ema:1,uhr:1,dal:2,scalp:1,lvl:1,amp:1,slFrei:0},S.an||{});if(!S.an.bandV2){S.an.bandV2=1;S.an.band=1}   // Band 100/200 (gruen/rot zwischen den beiden EMAs) wie am PC einmalig einschalten
S.st=Object.assign({on:0,n:3,t:[],p:[],voll:0,nach:{modus:"keine",ticks:100}},S.st||{});   // Take-Profit-Stufen (bis 5): je Stufe Ticks und Prozent, dazu die Regel nach Stufe 1
S.ton=Object.assign({alle:1},S.ton||{});{const TD={kurz:{an:1,vol:50},lang:{an:1,vol:50,dauer:60},wolke:{an:1,vol:50},zu:{an:1,vol:50}};for(const k in TD)S.ton[k]=Object.assign({},TD[k],S.ton[k]||{})}   // Toene wie am PC: je Ton an/aus und Lautstaerke
S.ma=S.ma==="ema"?"ema":"alma";   // Wolke und Linien: Golden ALMA (Haupteinstellung) oder Golden EMA
S.fav=Array.isArray(S.fav)?S.fav:[];S.reihe=Array.isArray(S.reihe)?S.reihe:[];S.nurFav=!!S.nurFav;
const T0={bg:"#0f1218",card:"#1a1f2b",nav:"#12161f",ln:"#2a3142",ln2:"#1c2230",txt:"#e8ecf4",mut:"#8e98ad",akz:"#2f7bd9",akz2:"#4a9bff",soft:"#161b26",txt2:"#c9d1e3"};
const mk=(o)=>Object.assign({},T0,o);
const THEMEN={hd:{n:"Handy dunkel (Standard)",v:T0,g:"#1d2433"},
 profi:{n:"Profi-Modus",v:mk({bg:"#111317",card:"#191c22",nav:"#191c22",ln:"#2a2f38",ln2:"#22262e",txt:"#e7e9ee",mut:"#9aa1ad",akz:"#3f7fe8",akz2:"#3f7fe8",soft:"#22262e",txt2:"#e7e9ee"}),g:"#20242c"},
 hell:{n:"Hell",v:mk({bg:"#d8dce4",card:"#e8ebf0",nav:"#e8ebf0",ln:"#bdc4d1",ln2:"#cdd2de",txt:"#0a0f1c",mut:"#34405a",akz:"#3a55d8",akz2:"#3a55d8",soft:"#dde1e8",txt2:"#0a0f1c"}),g:"#c9cfdb",hell:1},
 dark:{n:"Dunkelgrau",v:mk({bg:"#131417",card:"#1b1c20",nav:"#1b1c20",ln:"#2f3037",ln2:"#232429",txt:"#e8ebf2",mut:"#a0a3ad",akz:"#35a7e6",akz2:"#35a7e6",soft:"#232429",txt2:"#e8ebf2"}),g:"#25262b"},
 blau:{n:"Dunkelblau",v:mk({bg:"#0e1320",card:"#161d30",nav:"#161d30",ln:"#27314a",ln2:"#1d2640",txt:"#e8ecf6",mut:"#9aa6c0",akz:"#7c93ff",akz2:"#7c93ff",soft:"#1d2640",txt2:"#e8ecf6"}),g:"#1d2640"},
 saphir:{n:"Saphirblau",v:mk({bg:"#060a24",card:"#0c1440",nav:"#0c1440",ln:"#27377f",ln2:"#121d57",txt:"#eaeeff",mut:"#9aa8e0",akz:"#5b8cff",akz2:"#5b8cff",soft:"#121d57",txt2:"#eaeeff"}),g:"#121d57"},
 sterne:{n:"Blau Space",v:mk({bg:"#030a22",card:"rgba(8,13,46,.62)",nav:"rgba(8,13,46,.72)",ln:"#27377f",ln2:"rgba(91,140,255,.18)",txt:"#eaeeff",mut:"#9aa8e0",akz:"#5b8cff",akz2:"#7aa2ff",soft:"rgba(18,29,87,.7)",txt2:"#eaeeff"}),g:"rgba(150,180,255,.09)",img:"handy-bg-blau.jpg",ov:"rgba(3,8,30,.55)"},
 gruen:{n:"Smaragd Space",v:mk({bg:"#03221b",card:"rgba(3,34,27,.62)",nav:"rgba(3,34,27,.72)",ln:"#13604b",ln2:"rgba(16,201,143,.2)",txt:"#e9fbf4",mut:"#8fc7b2",akz:"#10a878",akz2:"#10c98f",soft:"rgba(11,68,53,.7)",txt2:"#e9fbf4"}),g:"rgba(120,255,210,.08)",img:"handy-bg-gruen.jpg",ov:"rgba(1,18,14,.58)"},
 lila:{n:"Dunkellila Space",v:mk({bg:"#100820",card:"rgba(22,11,46,.62)",nav:"rgba(22,11,46,.72)",ln:"#46307a",ln2:"rgba(181,123,255,.2)",txt:"#f2ecff",mut:"#b6a3dc",akz:"#9a5cf0",akz2:"#b57bff",soft:"rgba(41,26,76,.7)",txt2:"#f2ecff"}),g:"rgba(200,160,255,.09)",img:"handy-bg-lila.jpg",ov:"rgba(15,7,32,.58)"},
 violett:{n:"Violett Space",v:mk({bg:"#0b0412",card:"rgba(16,6,28,.62)",nav:"rgba(16,6,28,.72)",ln:"#4d2470",ln2:"rgba(168,85,232,.2)",txt:"#f4ecfb",mut:"#bba3d3",akz:"#9333d6",akz2:"#a855e8",soft:"rgba(42,17,66,.7)",txt2:"#f4ecfb"}),g:"rgba(210,150,255,.09)",img:"handy-bg-violett.jpg",ov:"rgba(10,3,18,.55)"}};
if(!THEMEN[S.th])S.th="hd";
S.ruhig=S.ruhig||{};
const sterneAus=k=>k in S.ruhig?!!S.ruhig[k]:k==="sterne";   // wie im Hauptprogramm: bei Blau Space ab Werk aus, bei den anderen Space-Designs an
let TH={};
function themaAnw(){const t=THEMEN[S.th]||THEMEN.hd,r=document.documentElement.style;for(const k in t.v)r.setProperty("--"+k,t.v[k]);
  r.setProperty("--bgimg",t.img?"linear-gradient("+t.ov+","+t.ov+"),url(/s/"+t.img+")":"none");
  document.body.classList.toggle("ruhig",!!t.img&&sterneAus(S.th));
  const m=document.querySelector("meta[name=theme-color]");if(m)m.content=t.v.bg;
  document.body.classList.toggle("pfm",S.th==="profi");
  TH={grid:t.g,mut:t.v.mut,txt:t.v.txt,ln:t.v.ln,akz:t.v.akz,hell:!!t.hell}}
themaAnw();
const dunkelFarbe=c=>{const n=parseInt(c.slice(1),16),R=n>>16&255,G=n>>8&255,B=n&255;return(.299*R+.587*G+.114*B)<45};
let favSend="";
const save=()=>{try{localStorage.setItem("hS",JSON.stringify(S))}catch(e){}favPush()};
/* Alle Einstellungen (Linien ein/aus, Farben, Favoriten, Reihenfolge, Sprache, Toene) zusaetzlich auf dem Rechner speichern:
   bleiben nach Neuladen, Cache-Loeschen oder anderer Adresse erhalten. Gesendet wird erst nach einer Beruehrung, damit ein nur geoeffnetes Geraet nichts ueberschreibt. */
let favBeruehrt=false,favAlt={};addEventListener("pointerdown",()=>{favBeruehrt=true},true);
function favStand(){const s=Object.assign({},S);delete s.k;const o={hS:s};["hLang","hWolkeTon"].forEach(k=>{const v=localStorage.getItem(k);if(v!=null)o[k]=v});return o}
function favPush(){if(!favBeruehrt||favSend==="")return;let t;try{t=JSON.stringify({werte:favStand()})}catch(e){return}if(t===favSend)return;favSend=t;try{fetch("/zeichnungen-favoriten",{method:"POST",headers:{"Content-Type":"application/json"},body:t})}catch(e){}}
setInterval(favPush,3000);
async function favHolen(){try{const r=await fetch("/zeichnungen-favoriten");if(!r.ok)return;const d=await r.json(),w=d&&d.werte;
  if(w&&w.hS){const soll=Object.assign({},w.hS);const ist=favStand();let anders=Object.keys(soll).some(k=>JSON.stringify(soll[k])!==JSON.stringify(ist.hS[k]))||["hLang","hWolkeTon"].some(k=>w[k]!=null&&w[k]!==ist[k]);
    favSend=JSON.stringify({werte:w});
    if(anders&&!favBeruehrt&&!sessionStorage.getItem("hGeholt")){localStorage.setItem("hS",JSON.stringify(Object.assign({},S,soll)));["hLang","hWolkeTon"].forEach(k=>{if(w[k]!=null)localStorage.setItem(k,w[k])});sessionStorage.setItem("hGeholt","1");location.reload()}}
  else favSend=" "}catch(e){favSend=" "}}
const kName=()=>S.k==="regel"?"12er-Team":S.k==="gast"?"Gast":"Haupt";
const setKontoCookie=k=>{document.cookie=k==="regel"||k==="gast"?"konto="+k+"; path=/; max-age=31536000; SameSite=Lax":"konto=; path=/; max-age=0"};
setKontoCookie(S.k);
let DR=null,HIT=[],VIEW=null;
let D=null,CH=null,off=0,nBars=S.nB>=15&&S.nB<=300?S.nB:70,presetI=0,pMan=null,RNG=null;
const j=async(u,b)=>{const r=await fetch(u,b?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)}:{});if(r.status===401&&!u.startsWith("/konto-")){location.href="/handy-login";throw new Error("login")}return r.json()};
const tfName=id=>(TF.find(x=>x[0]===id)||[0,id])[1];
const lotF=()=>S.sym==="GC=F"?100:1;
const einhName=()=>{const m=D&&D.margin_maerkte&&D.margin_maerkte.find(x=>x.sym===S.sym);return m?m.einheit:""};
const decim=()=>{const t=D&&D.markt&&D.markt.tick||0.01;return Math.max(0,Math.min(6,Math.round(-Math.log10(t))))};
const px=v=>v==null||!isFinite(v)?"–":Number(v).toFixed(decim());
const pxt=v=>{if(v==null||!isFinite(v))return"–";const d=decim();return Number(v).toFixed(d>=2?d-1:d)};   // Preisschilder aller Maerkte: eine Nachkommastelle weniger (Bitcoin/Gold 1, Silber 2); Stop/Ziel behalten alle
const pxs=v=>Number(v).toFixed(Math.max(decim(),2));   // Preisleiste: mindestens 2 Nachkommastellen
const PLTF={"30s":{k:1,m:1,g:1},"1m":{k:1,m:1,g:1},"2m":{k:.9,m:1,g:1},"3m":{k:.75,m:1,g:1},"5m":{k:.55,m:.9,g:1},"15m":{k:.3,m:.75,g:.9},"30m":{k:0,m:.6,g:.85},"1h":{k:0,m:.45,g:.8},"4h":{k:0,m:0,g:.7},"1d":{k:0,m:0,g:.6},"1w":{k:0,m:0,g:.5}};   // wie am PC: je hoeher der Zeitrahmen, desto weniger Gewicht fuer die kleinen Linien
const plStd=(p,gold)=>{if(gold)return{k:{u:25,w:3},m:{u:50,w:3},g:{u:100,w:5}};const e=Math.floor(Math.log10(Math.max(p,1e-9))),u=Math.pow(10,e-1);return{k:{u:u/4,w:3},m:{u:u/2,w:3},g:{u:u,w:6}}};   // Gold 25/50/100, Bitcoin 250/500/1000
const pxl=v=>{const sy=D&&D.markt?D.markt.sym:"",t=pxs(v);return sy==="BTC-USD"?t.replace(/\.00$/,""):(sy==="MGC=F"||sy==="GC=F")&&S.tf==="15m"?(Number.isInteger(v)?t.replace(/\.00$/,""):""):t};   // wie am PC: Bitcoin ohne ,00; Gold im 15-Min-Chart nur ganze Zahlen
const lotStr=u=>{const v=u/lotF();return lotF()===100?v.toFixed(2):String(+v.toFixed(4))};
function lotUnits(){const v=S.lot[S.sym];if(v>0)return v;const m=D&&D.markt;return lotF()===100?50:(m&&m.std_einheiten)||1}
function meld(t,ok){const e=$("meld");e.textContent=t;e.className=ok?"gut":"fehl";clearTimeout(meld.t);meld.t=setTimeout(()=>{e.className="";e.style.display="none"},4500);e.style.display="block"}

/* ---------- Kopf ---------- */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function kopf(){$("tfBtn").textContent=tfName(S.tf);
  document.querySelectorAll("#kontoSw button").forEach(b=>b.classList.toggle("an",b.dataset.k===S.k));
  if(D&&D.margin_maerkte&&!$("symSel").options.length){D.margin_maerkte.slice().sort((a,b)=>{const i=x=>{const n=STD_REIHE.indexOf(x.sym);return n<0?999:n};return i(a)-i(b)}).forEach(m=>{const o=document.createElement("option");o.value=m.sym;o.textContent=m.name;$("symSel").appendChild(o)});}
  if($("symSel").value!==S.sym)$("symSel").value=S.sym;
  $("lotWert").textContent=lotStr(lotUnits());
  {const mm=D&&D.markt&&D.markt.sym===S.sym?D.markt:null;$("sellP").textContent=mm?px(mm.bid):"–";$("buyP").textContent=mm?px(mm.ask):"–";
    const nm=(mm&&mm.name)||(((D&&D.margin_maerkte)||[]).find(x=>x.sym===S.sym)||{}).name||(Q[S.sym]&&Q[S.sym].name)||S.sym;
    {const v=CH&&CH.live===false&&!!mm;$("tTitel").innerHTML='<span id="tMk" class="tap">'+esc(nm)+' ▾</span> · <span id="tTf" class="tap">'+esc(tfName(S.tf))+' ▾</span>'+(v?" · ⚠ verzögert":"");$("tTitel").classList.toggle("verz",!!v);$("tTitel").title=v?"Kerzen kommen von Yahoo (ca. 10 Min. Verzögerung), weil TradingView am PC diesen Markt nicht zeigt":""}}
  const k=D&&D.konto;$("tKonto").textContent=""}   // Kontostand steht nur noch im Verlauf

/* ---------- Chart ---------- */
function schritt(r){const g=Math.pow(10,Math.floor(Math.log10(r))),f=r/g;return(f<1.5?1:f<3?2:f<7?5:10)*g}
const hellFarbe=c=>{const n=parseInt(c.slice(1),16);return .299*(n>>16&255)+.587*(n>>8&255)+.114*(n&255)>205};
/* Hoch und Tief von Vortag, Vorwoche, Vormonat (Farben aus deinem Skript, wie im Hauptprogramm) */
function niveauListe(){if(!CH||S.niv.aus||S.sicht===2)return[];const f=(CH.niveaus||[]).filter(n=>S.niv[n.titel.toLowerCase()]);
  const fa=v=>(f.find(n=>n.vor===v)||(CH.niveaus||[]).find(n=>n.vor===v)||{}).farbe;
  const l=S.niv.lauf?(CH.laufend||[]).map(n=>Object.assign({},n,{farbe:n.vor==="diese Woche"?(fa("Vorwoche")||"#ff9800"):(fa("Vormonat")||"#9c27b0"),stil:"gepunktet"})):[];
  const F=CH.niveaus_fremd,fr=S.niv.fremd&&F&&F.niveaus?F.niveaus.filter(n=>S.niv[n.titel.toLowerCase()]).map(n=>Object.assign({},n,{preis:n.preis+((n.art==="hoch"?F.offset_hoch:F.offset_tief)??F.offset??0),vor:n.vor+" · "+F.von+" "+px(n.preis)+" ≈",stil:"gestrichelt"})).filter(x=>!f.some(e=>e.art===x.art&&Math.abs(e.preis-x.preis)<2)):[];   // Niveaus des Schwestermarktes (Spot <-> Future), auf diesen Markt umgerechnet
  return f.concat(l,fr)}
const nText=l=>{if(l.length<2)return l[0].titel+" ("+l[0].vor+")";const e=l[0].art==="hoch"?"hoch":"tief";return l.slice(0,-1).map(m=>m.titel.slice(0,-e.length)+"-").join(", ")+" und "+l[l.length-1].titel};
function niveauZeichnen(g,Y,pw,lo,hi,tag){const N=niveauListe().filter(n=>n.preis>=lo&&n.preis<=hi);if(!N.length)return;
  const gr={};N.forEach(n=>{const k=n.art+Math.round(n.preis*100);(gr[k]=gr[k]||[]).push(n)});
  g.save();g.font="600 10px -apple-system,system-ui,sans-serif";g.textBaseline="middle";g.lineJoin="round";
  Object.values(gr).forEach(grp=>{const n=grp[0],y=Math.round(Y(n.preis))+.5;
    g.strokeStyle=n.farbe;g.lineWidth=1.4;g.setLineDash(n.stil==="gestrichelt"?[8,5]:n.stil==="gepunktet"?[2,4]:[]);g.beginPath();g.moveTo(0,y);g.lineTo(pw,y);g.stroke();g.setLineDash([]);
    const ty=n.art==="hoch"?y-8:y+9,tx=nText(grp)+" · "+px(n.preis);g.textAlign="right";g.lineWidth=3.5;g.strokeStyle=TH.hell?"rgba(255,255,255,.9)":"rgba(0,0,0,.6)";g.strokeText(tx,pw-6,ty);g.fillStyle=n.farbe;g.fillText(tx,pw-6,ty);
    tag(y,pxt(n.preis),"#fff",n.farbe)});
  g.restore()}
/* Wolke 9/21 (gruen: 9 ueber 21, sonst rot) und Band 100/200 (gruen: Kurs ueber VWAP) wie im Hauptprogramm */
function wolkeZeichnen(g,Y,X,i0,i1,pw,top,ph){const B=CH.bars,d=CH.ind;if(!d)return;
  const quad=(a,b,col)=>{if(!a||!b)return;for(let i=Math.max(1,i0);i<=i1&&i<B.length;i++){if(a[i]==null||a[i-1]==null||b[i]==null||b[i-1]==null)continue;g.fillStyle=col(i);g.beginPath();g.moveTo(X(i-1),Y(a[i-1]));g.lineTo(X(i),Y(a[i]));g.lineTo(X(i),Y(b[i]));g.lineTo(X(i-1),Y(b[i-1]));g.closePath();g.fill()}};
  g.save();g.beginPath();g.rect(0,top,pw,ph);g.clip();
  const al=d.ma==="alma",cu=al?"rgba(76,175,80,.5)":"rgba(34,197,94,.34)",cd=al?"rgba(242,54,69,.5)":"rgba(239,68,68,.34)",zu=al?"rgba(76,175,80,.2)":"rgba(34,197,94,.22)",zd=al?"rgba(242,54,69,.2)":"rgba(239,68,68,.22)";
  if(S.an.band&&d.vw)quad(d.e100,d.e200,i=>d.vw[i]!=null&&B[i][4]>d.vw[i]?zu:zd);
  if(S.an.wolke)quad(d.e9,d.e21,i=>d.e9[i]>d.e21[i]?cu:cd);
  g.restore()}
/* EMA 200 (hellblau) und EMA 100 (blau), 3 px dick, Farben wie im Hauptprogramm */
function emaZeichnen(g,Y,X,i0,i1,pw,top,ph){const B=CH.bars,d=CH.ind;if(!d)return;
  g.save();g.beginPath();g.rect(0,top,pw,ph);g.clip();g.lineJoin="round";g.lineWidth=d.ma==="alma"?3.2:2.6;
  [[d.e200,"#87CEFA"],[d.e100,"#2962ff"]].forEach(([a,c])=>{if(!a)return;g.strokeStyle=c;g.beginPath();let st=false;for(let i=Math.max(0,i0-1);i<=i1&&i<B.length;i++){const v=a[i];if(v==null){st=false;continue}st?g.lineTo(X(i),Y(v)):g.moveTo(X(i),Y(v));st=true}g.stroke()});
  g.restore()}
/* Tages-VWAP wie im Hauptprogramm: 3 px dicke Linie, gruen wenn der Kurs darueber schliesst, sonst rot; dazu die Marke an der Preisskala */
function vwapZeichnen(g,Y,X,i0,i1,pw,top,ph){const B=CH.bars,d=CH.ind;if(!d||!d.vw)return;
  g.save();g.beginPath();g.rect(0,top,pw,ph);g.clip();g.lineWidth=3;g.lineJoin="round";
  for(let i=Math.max(1,i0);i<=i1&&i<B.length;i++){const a=d.vw[i-1],b=d.vw[i];if(a==null||b==null)continue;g.strokeStyle=B[i][4]>b?"#16a34a":"#e11d48";g.beginPath();g.moveTo(X(i-1),Y(a));g.lineTo(X(i),Y(b));g.stroke()}
  g.restore()}
/* Support-/Resistance-Zonen (30- und 60-Min, aus TradingView) wie im Hauptprogramm: Kasten ab Entstehung bis zur Preisskala */
function zonenZeichnen(g,Y,X,i0,i1,pw,top,ph,bw){const Z=(CH.zonen||[]).filter(z=>String(z.tf)==="240"?S.an.z4:S.an.zonen);if(!Z.length)return;const B=CH.bars;g.save();g.beginPath();g.rect(0,top,pw,ph);g.clip();g.font="11px -apple-system,system-ui,sans-serif";g.textBaseline="middle";g.textAlign="right";
  Z.forEach(z=>{const y1=Y(z.oben),y2=Y(z.unten);if(y2<top||y1>top+ph)return;const sup=z.dir==="support",h60=String(z.tf)==="60",h4=String(z.tf)==="240",rgb=h4?(sup?"132,204,22":"234,179,8"):h60?(sup?"59,130,246":"217,70,239"):(sup?"26,216,194":"216,76,26");
    let x0=0;if(z.von&&z.von>B[0][0]){let a=0,b=B.length-1;while(a<b){const m=(a+b+1)>>1;if(B[m][0]<=z.von)a=m;else b=m-1}x0=Math.max(0,X(a)-bw/2)}
    if(x0>=pw-4)return;const h=Math.max(2,y2-y1);const pfz=document.body.classList.contains("pfm");g.fillStyle="rgba("+rgb+","+(pfz?.04:.12)+")";g.fillRect(x0,y1,pw-x0,h);g.strokeStyle="rgba("+rgb+","+(pfz?.35:.75)+")";g.lineWidth=pfz?1:h4?2:h60?1.6:1;g.strokeRect(x0+.5,y1+.5,pw-x0-1,h-1);
    const tx=(sup?"Support ":"Resistance ")+(h4?"4h":z.tf+"m");g.lineWidth=3;g.strokeStyle=TH.hell?"rgba(255,255,255,.9)":"rgba(0,0,0,.6)";g.strokeText(tx,pw-5,y1+h/2);g.fillStyle="rgb("+rgb+")";g.fillText(tx,pw-5,y1+h/2)});
  g.restore()}
/* Sitzungen Asia / London / New York als Kasten vom Hoch bis zum Tief (deutsche Zeit), wie im Hauptprogramm */
const SES=[{k:"asia",n:"Asia",von:60,bis:540,f:"#9c27b0",d:.14},{k:"london",n:"London",von:540,bis:840,f:"#2962ff",d:.14},{k:"ny",n:"New York",von:840,bis:1380,f:"#ff9800",d:.12}];
const SES_TF=["30s","1m","2m","3m","5m","15m","30m","1h"];
const BFMT=new Intl.DateTimeFormat("de-DE",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}),BC=new Map();
function bZeit(t){let z=BC.get(t);if(!z){const p={};BFMT.formatToParts(new Date(t*1000)).forEach(q=>p[q.type]=q.value);z={tag:p.year+p.month+p.day,min:(+p.hour)*60+(+p.minute)};if(BC.size>20000)BC.clear();BC.set(t,z)}return z}
/* Zeiten der Sitzungen (deutsche Zeit) sind einstellbar: S.sz = {asia:[von,bis],...} in Minuten seit Mitternacht */
const sesZeit=s=>{const v=S.sz&&S.sz[s.k];return v&&Number.isInteger(v[0])&&Number.isInteger(v[1])&&v[0]!==v[1]?v:[s.von,s.bis]};
const minHHMM=m=>String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
function sessZeitenHtml(){return '<div class="abschn">Zeiten der Sessions (deutsche Zeit)</div>'+SES.map(s=>{const z=sesZeit(s);return '<div class="eins"><span>'+s.n+'<small>von – bis</small></span><span class="zt"><input type="time" data-sz="'+s.k+'" data-i="0" value="'+minHHMM(z[0])+'"> – <input type="time" data-sz="'+s.k+'" data-i="1" value="'+minHHMM(z[1]%1440)+'"></span></div>'}).join("")+'<div class="eins"><span>Standardzeiten<small>Asia 01–09, London 09–14, New York 14–23 Uhr</small></span><button class="mini" style="float:none" id="szStd">Zurücksetzen</button></div>'}
function sessZeichnen(g,Y,X,i0,i1,pw,top,ph,bw){if(!S.an.sess||!SES_TF.includes(S.tf))return;const B=CH.bars;
  g.save();g.beginPath();g.rect(0,top,pw,ph);g.clip();g.font="600 10px -apple-system,system-ui,sans-serif";g.textBaseline="bottom";g.textAlign="left";
  SES.forEach(s=>{if(!S.an[s.k])return;const[sv,sb]=sesZeit(s);let c=null;const from=Math.max(0,i0-700),L=[];
    for(let i=from;i<=i1&&i<B.length;i++){const z=bZeit(B[i][0]),drin=sv<sb?(z.min>=sv&&z.min<sb):(z.min>=sv||z.min<sb);if(!drin){c=null;continue}
      if(!c||c.tag!==z.tag){c={tag:z.tag,a:i,b:i,h:B[i][2],t:B[i][3]};L.push(c)}else{c.b=i;c.h=Math.max(c.h,B[i][2]);c.t=Math.min(c.t,B[i][3])}}
    L.forEach(c=>{const x1=X(c.a)-bw/2,x2=X(c.b)+bw/2;if(x2<0||x1>pw)return;const y1=Y(c.h),y2=Y(c.t);
      g.globalAlpha=s.d*(document.body.classList.contains("pfm")?.3:1);g.fillStyle=s.f;g.fillRect(x1,y1,x2-x1,y2-y1);g.globalAlpha=document.body.classList.contains("pfm")?.25:.6;g.strokeStyle=s.f;g.lineWidth=1;g.strokeRect(x1,y1,x2-x1,y2-y1);
      g.globalAlpha=.95;g.fillStyle=s.f;g.fillText(s.n,Math.max(x1,0)+4,Math.max(y1-2,top+12))})});
  g.restore()}
/* A = Automatik: Standardansicht (letzte Kerze rechts, Preisachse automatisch). Blinkt leicht, sobald du verschoben oder gezoomt hast */
function autoStatus(){const b=$("autoBtn"),auto=off===0&&Math.round(nBars)===(S.nB>=15?S.nB:70)&&!pMan;b.classList.toggle("auto",auto);b.classList.toggle("blink",!auto)}
let nbG=0;   // Breite/Hoehe von Hand veraendert: beim Loslassen speichern
const nBStd=()=>S.nB>=15&&S.nB<=300?S.nB:70;   // deine gespeicherte Kerzenbreite (sonst 70)
$("autoBtn").onclick=()=>{off=0;nBars=nBStd();pMan=null;draw()};
/* Zeitachse wie im Hauptprogramm: Beschriftung an runden Uhrzeiten (nicht "jede n-te Kerze"), je Zeitrahmen grosse/mittlere/kleine Marken, Datum beim Tageswechsel */
let BLINK_AKT=false,BLINK_N=0;setInterval(()=>{if(document.hidden||S.seite!=="chart")return;BLINK_N++;if(BLINK_AKT||BLINK_N%4===0)try{draw()}catch(e){}},500);   // blinkt gerade eine Marke: alle 0,5 s neu zeichnen; sonst alle 2 s nachsehen, ob eine zu blinken beginnt   // Takt nach der Uhr, nur solange eine Marke blinkt
function zeitAchse(g,B,i0,i1,X,pw,H,bot,bw){BLINK_AKT=false;
  let perB=1e9;for(let i=1;i<Math.min(B.length,40);i++){const d=B[i][0]-B[i-1][0];if(d>0&&d<perB)perB=d}if(perB>=1e9)perB=tfSek(S.tf)||60;
  const per=B.length>1?B[1][0]-B[0][0]:perB,lastT=B[B.length-1][0],baseT=perB<14400?Math.floor(lastT/perB)*perB:lastT,tt=i=>i<B.length?B[i][0]:baseT+(i-(B.length-1))*perB;   // zukuenftige Kerzen auf runde Zeiten gelegt
  const stepsMin=[1,5,15,30,60,120,240,480,720,1440];let stMin=1440;
  if(per<86400){for(const m of stepsMin){if(m*60>=per&&m*60/per*bw>=42){stMin=m;break}}}
  const WO=10080,MO=43200,JA=525600,[uM,uJ]=per<=60?[15,60]:per<=300?[30,60]:per<=900?[60,240]:per<=3600?[240,1440]:per<=14400?[1440,WO]:per<86400*3?[WO,MO]:[MO,JA];
  const lt=ts=>{const d=new Date(ts*1000);return{mins:d.getHours()*60+d.getMinutes(),day:d.getFullYear()*10000+d.getMonth()*100+d.getDate(),mon:d.getFullYear()*100+d.getMonth(),jahr:d.getFullYear(),woche:Math.floor((Math.floor((ts-d.getTimezoneOffset()*60)/86400)+3)/7)}};
  const key=(a,u)=>u<1440?a.day*10000+Math.floor(a.mins/u):u===1440?a.day:u===WO?a.woche:u===MO?a.mon:a.jahr;
  const dat=ts=>new Date(ts*1000).toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"}).replace(/.$/,""),
    zt=ts=>per>=86400?dat(ts):new Date(ts*1000).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"});
  g.textAlign="center";g.textBaseline="middle";let lx=-999;const gez=[];const y0=H-bot,top0=0;
  for(let i=Math.max(0,i0-1);i<=i1;i++){const t=tt(i),a=lt(t),pt=i>0?tt(i-1):null,pa=pt==null?null:lt(pt);
    const gk=per>=86400?(uM===WO?a.woche:key(a,uM)):key(a,stMin);if(pa!=null&&gk===(per>=86400?(uM===WO?pa.woche:key(pa,uM)):key(pa,stMin)))continue;
    const x=X(i);if(x<46||x>pw-24||Math.abs(x-lx)<38)continue;
    const neuerTag=per<86400&&pa!=null&&pa.day!==a.day,v4=per<14400&&pa!=null&&key(a,240)!==key(pa,240),
      l=pa==null?0:v4?3:(neuerTag||key(a,uJ)!==key(pa,uJ))?2:key(a,uM)!==key(pa,uM)?1:0;
    // Blinken wie im Hauptprogramm: Dauer in Sekunden ab dem Beginn der Marke je Zeitrahmen [4 Std, Stunde, halbe Stunde, Viertelstunde]; 14:30 Uhr immer rot, blinkt 3 Minuten
    const mm=a.mins,dd=perB<=60?[900,300,180,60]:perB<=180?[900,300,60,0]:perB<=300?[900,300,0,0]:perB<=3600?[900,0,0,0]:[0,0,0,0];
    let dauer=mm%240===0?dd[0]:mm%60===0?dd[1]:mm%30===0?dd[2]:mm%15===0?dd[3]:0;
    const rot=!!S.an.rot&&mm===870&&per<86400;if(rot&&perB<=3600)dauer=180;
    const seit=Date.now()/1000-t,blinkt=!!S.an.blink&&dauer>0&&seit>=0&&seit<dauer,aus=blinkt&&Math.floor(Date.now()/500)%2===1;if(blinkt)BLINK_AKT=true;
    const nt=neuerTag&&!rot,hochZ=tfSek(S.tf)>=900;   // nt: Tageswechsel (Linie in Akzentfarbe)
    if(S.an.gitZ||rot){g.save();g.globalAlpha=rot?(aus?.3:.55):blinkt?(aus?.05:.6):(l>=3?.36:l>=2?.26:l?.17:.1);if(hochZ&&!blinkt)g.globalAlpha*=.5;if(nt)g.globalAlpha=Math.max(g.globalAlpha,.5);
      g.strokeStyle=rot?"#FF3B30":nt?TH.akz||"#4a9bff":TH.mut;{const w0=l>=3?3:l>=2?2:l?(mm%60===30?1.8:1.2):1;g.lineWidth=(hochZ&&!blinkt?1:blinkt&&l<2?Math.max(w0,mm%60===30?2.2:1.6):w0)*.8}
      g.beginPath();g.moveTo(Math.round(x)+.5,top0);g.lineTo(Math.round(x)+.5,y0);g.stroke();g.restore()}
    g.save();g.globalAlpha=rot?(aus?.35:1):aus?.2:1;g.strokeStyle=rot?"#FF3B30":l?TH.mut:TH.ln;g.lineWidth=l>=3?3:l>=2?2:l?1.5:1;g.beginPath();g.moveTo(Math.round(x)+.5,y0);g.lineTo(Math.round(x)+.5,y0+(l>=3?8:l>=2?6:l?5:3));g.stroke();
    g.font=(l>=3?"bold 12.5px":l>=2?"bold 11.5px":l||rot?"600 10.5px":"10px")+" -apple-system,system-ui,sans-serif";g.fillStyle=rot?"#FF3B30":l?TH.txt:TH.mut;g.fillText(neuerTag?dat(t):zt(t),x,H-bot/2+3);g.restore();lx=x;gez.push(x)}
  if(per<=60&&S.an.gitZ)for(let i=Math.max(0,i0-1);i<=Math.min(i1,B.length-1);i++){const t=B[i][0],a=lt(t);if(a.mins%5!==0||(per<60&&t%60>=per))continue;const x=X(i);if(x<46||x>pw-24||gez.some(u=>Math.abs(u-x)<4))continue;   // 5-Minuten-Linien dazwischen wie am PC: nur Strich und feine Linie, ohne Uhrzeit
    g.save();g.globalAlpha=.09;g.strokeStyle=TH.mut;g.lineWidth=1;g.beginPath();g.moveTo(Math.round(x)+.5,top0);g.lineTo(Math.round(x)+.5,y0);g.stroke();g.globalAlpha=.7;g.beginPath();g.moveTo(Math.round(x)+.5,y0);g.lineTo(Math.round(x)+.5,y0+3);g.stroke();g.restore()}
}
function draw(){autoStatus();const cv=$("cv"),r=cv.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
  if(cv.width!==Math.round(r.width*dpr)||cv.height!==Math.round(r.height*dpr)){cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr)}
  const g=cv.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);const W=r.width,H=r.height;g.clearRect(0,0,W,H);
  if(W<120||H<80)return;   // Chart-Seite verborgen oder winzig: nicht zeichnen (sonst Endlosschleife in den Achsen)
  if(!CH||!CH.bars||CH.bars.length<2)return;
  const sy0=D&&D.markt?D.markt.sym:"",gm0=sy0==="MGC=F"||sy0==="GC=F";g.font=(gm0&&S.tf==="15m"?"800 15px":sy0==="BTC-USD"||(gm0&&S.tf==="1m")?"800 13px":"800 11px")+" -apple-system,system-ui,sans-serif";const B=CH.bars,lc0=B[B.length-1][4],btc0=sy0==="BTC-USD",z0=t=>String(t).replace(/\d/g,"0"),lt0=btc0||(gm0&&S.tf==="15m")?pxl(Math.round(lc0)*1):pxl(lc0);let SWa=g.measureText(z0(lt0||pxs(lc0))).width+4;g.font="bold 11px -apple-system,system-ui,sans-serif";const SWb=g.measureText(z0(pxt(lc0))).width+7;const SW=Math.max(30,Math.ceil(Math.max(SWa,SWb)));g.font="10px -apple-system,system-ui,sans-serif";const pw=W-SW,uhrZ=!!S.an.uhr&&tfSek(S.tf)>0&&tfSek(S.tf)<86400,bot=20,top=2,ph=H-bot-top,bw=pw/nBars;   // Preisskala nur so breit wie die Zahlen
  off=Math.max(-(nBars-3),Math.min(B.length-12,off));   // nach rechts bis in die Zukunft scrollen (leerer Raum), links bis zur aeltesten Kerze
  const i1=B.length-1-Math.round(off),i0=Math.max(0,i1-Math.ceil(nBars)-1),zkR=zkPlatz(pw),X=i=>pw-zkR-(i1-i+.5)*bw;   // letzte Kerze liegt direkt an der Preisskala, links geht es bis zum Rand
  let hi=-1e18,lo=1e18;for(let i=Math.max(0,Math.min(i0,B.length-8));i<=i1&&i<B.length;i++){hi=Math.max(hi,B[i][2]);lo=Math.min(lo,B[i][3])}   // in der Zukunft: Preisbereich der letzten Kerzen behalten
  if(!(hi>lo)){hi+=1;lo-=1}const pad=(hi-lo)*.08;hi+=pad;lo-=pad;if(pMan){lo=pMan.lo;hi=pMan.hi}else if(S.hP>0){const c=(hi+lo)/2,sp=S.hP*B[B.length-1][4];lo=c-sp/2;hi=c+sp/2}RNG={lo,hi,ph};VIEW={i1:i1+zkR/bw,bw,pw,top,ph,lo,hi};const Y=v=>top+(hi-v)/(hi-lo)*ph;
  g.font="10px -apple-system,system-ui,sans-serif";g.textBaseline="middle";
  const st=(()=>{const need=(hi-lo)*50/ph,e0=Math.floor(Math.log10(Math.max(need,1e-9)))-1;for(let e=e0;e<e0+6;e++){const mg=Math.pow(10,e);for(const f of [1,2.5,5,10]){if(f*mg>=need)return f*mg}}return need})();   // wie im Hauptprogramm: Schritte 1 / 2,5 / 5 / 10 ..., ein Preis alle ~50 Pixel, genau wie am PCg.lineWidth=1;
  // Preislinien wie am PC: je Markt feine / mittlere / starke Linien (Gold 25/50/100, Bitcoin 250/500/1000 ...), Gewicht je Zeitrahmen, Bitcoin/Silber-Viertel, Gold-25er im 15-Min-Chart
  const sy=D&&D.markt?D.markt.sym:"",gm=sy==="MGC=F"||sy==="GC=F",qv=sy==="BTC-USD"?250:(sy==="SI=F"||sy==="SIL=F")?.25:0,tfs=tfSek(S.tf),t15=S.tf==="15m",hoch=tfs>=900,lastP=B[B.length-1][4];
  const PL=plStd(lastP,gm),TFF=PLTF[S.tf]||{k:0,m:0,g:1},K=.62;
  const pwerte=(()=>{const w=[];for(let n=Math.ceil(lo/st-1e-9);n*st<hi;n++)w.push(Math.round(n*st*1e6)/1e6);
    if(qv){if(Math.abs(Y(0)-Y(qv))<(t15?10:16))return w;const m=[];for(let n=Math.ceil(lo/qv-1e-9);n*qv<hi;n++)m.push(n*qv);return w.filter(v=>m.every(x=>Math.abs(v-x)<1e-6||Math.abs(Y(v)-Y(x))>=16)&&!m.some(x=>Math.abs(v-x)<1e-6)).concat(m)}
    if(gm&&!t15&&Math.abs(Y(0)-Y(25))>=16){const m=[];for(let n=Math.ceil(lo/25-1e-9);n*25<hi;n++)if(!w.some(v=>Math.abs(v-n*25)<1e-6))m.push(n*25);return w.concat(m)}
    if(!(gm&&t15)||Math.abs(Y(0)-Y(25))<16)return w;
    const m=[];for(let n=Math.ceil(lo/25-1e-9);n*25<hi;n++)m.push(n*25);return w.filter(v=>m.every(x=>Math.abs(Y(v)-Y(x))>=16)).concat(m)})();
  for(const v of pwerte){const y=Math.round(Y(v))+.5,ist=u=>u>0&&Math.abs(v/u-Math.round(v/u))<1e-6,lv=ist(PL.g.u)?"g":ist(PL.m.u)?"m":ist(PL.k.u)?"k":"",fa=lv?(TFF[lv]||0):0,hundert=fa>0&&lv==="g",f50=fa>0&&lv==="m",dick=fa>0;
    let lw=dick?Math.max(1,PL[lv].w*fa*K*(hoch?.3:1)):1,col=dick?TH.mut:TH.grid,al=(dick?(hundert?.8:.5)*(fa<.5?.6:1):1)*(hoch?.55:1);
    if(gm&&t15&&Math.abs(v/25-Math.round(v/25))<1e-6){const h=Math.abs(v/100-Math.round(v/100))<1e-6;lw=(h?2.8:1.7)*K+.3;col=TH.mut;al=h?.85:.6}
    const b15=qv&&t15&&Math.abs(v/qv-Math.round(v/qv))<1e-6;if(b15){const tt=Math.abs(v/(4*qv)-Math.round(v/(4*qv)))<1e-6;lw=tt?1.8:1;col=TH.mut;al=tt?.85:.55}
    if(S.an.gitP){g.save();g.lineWidth=lw;g.strokeStyle=col;g.globalAlpha=al;g.beginPath();g.moveTo(0,y);g.lineTo(pw,y);g.stroke();g.restore()}
    const m15=gm&&t15,gross=sy==="BTC-USD"||(gm&&(S.tf==="1m"||t15)),btc=sy==="BTC-USD";
    g.font=(m15?(Math.abs(v%100)<1e-6?"800 15px":Math.abs(v%25)<1e-6?"800 14px":"500 13px"):gross?(hundert?(btc?"800 13px":"800 12.5px"):f50?(btc?"700 12.5px":"700 12px"):"11.5px"):(hundert?"800 11px":f50?"700 10.5px":"10px"))+" -apple-system,system-ui,sans-serif";
    g.fillStyle=(hundert||f50||(m15&&Math.abs(v%25)<1e-6))?TH.txt:TH.mut;g.textAlign="left";if(y>18)g.fillText(pxl(v),pw+5,y)}
  g.font="10px -apple-system,system-ui,sans-serif";
  g.strokeStyle=TH.ln;g.beginPath();g.moveTo(pw+.5,0);g.lineTo(pw+.5,H-bot);g.stroke();
  // Zeitachse
  zeitAchse(g,B,i0,i1,X,pw,H,bot,bw);
  {const T=window.HT||(x=>x),lab=(txt,x,y,al,an)=>{g.save();g.font="bold 10px -apple-system,system-ui,sans-serif";g.textAlign=al;g.textBaseline="middle";g.fillStyle=an?TH.txt:TH.mut;g.globalAlpha=an?.95:.6;g.fillText(txt,x,y);const w=g.measureText(txt).width,x0=al==="left"?x:x-w;g.globalAlpha=an?.0:.8;g.strokeStyle=TH.mut;g.lineWidth=1;g.beginPath();g.moveTo(x0,y);g.lineTo(x0+w,y);g.stroke();g.restore()};   // Beschriftung zum Antippen: Zeit = senkrechte Zeitlinien, Preis = waagerechte Preislinien (durchgestrichen = aus)
  lab(T("Zeit"),4,H-bot/2+3,"left",!!S.an.gitZ);lab(T("Preis"),W-4,9,"right",!!S.an.gitP)}
  if(S.sicht!==2)sessZeichnen(g,Y,X,i0,i1,pw,top,ph,bw);
  if(S.sicht!==2&&(S.an.wolke||S.an.band))wolkeZeichnen(g,Y,X,i0,i1,pw,top,ph);
  if(S.sicht!==2&&(S.an.zonen||S.an.z4))zonenZeichnen(g,Y,X,i0,i1,pw,top,ph,bw);
  if(S.sicht!==2&&S.an.ema)emaZeichnen(g,Y,X,i0,i1,pw,top,ph);
  if(S.sicht!==2&&S.an.vwap)vwapZeichnen(g,Y,X,i0,i1,pw,top,ph);
  // Kerzen
  const bwd=Math.max(1,bw*.72);
  g.save();g.beginPath();g.rect(0,top,pw,ph);g.clip();   // Kerzen reichen nie in die Zeit- oder Preisleiste
  for(let i=i0;i<=i1&&i<B.length;i++){const b=B[i],x=Math.round(X(i))+.5,up=b[4]>=b[1],c=up?S.farbe.u:S.farbe.d;
    g.strokeStyle=dunkelFarbe(c)||(TH.hell&&hellFarbe(c))?"#6b7488":c;g.fillStyle=c;g.lineWidth=1;g.beginPath();g.moveTo(x,Y(b[2]));g.lineTo(x,Y(b[3]));g.stroke();
    const y1=Y(Math.max(b[1],b[4])),h=Math.max(1,Math.abs(Y(b[1])-Y(b[4])));g.fillRect(x-bwd/2,y1,bwd,h)}
  g.restore();
  zZeichnen(g);
  zkZeichnen(g,Y,pw,top,ph,zkR);
  // Linien: aktueller Kurs und eigene Positionen
  const belegt=[],lbl=[];
  const TAGS=new Map(),tag=(y,t,fg,bg)=>{const z=parseFloat(t);TAGS.set(isNaN(z)?t:z.toFixed(1),[y,t,fg,bg])};   // jeder Preis nur einmal in der Preisleiste (z. B. zwei gleiche Orders)
  const tagMalen=([y,t,fg,bg])=>{y=Math.max(top+8,Math.min(top+ph-8-(uhrZ?18:0),y));for(let n=0;n<8&&belegt.some(b=>Math.abs(b-y)<18);n++){y+=belegt.some(b=>Math.abs(b-(y+18))<18&&b>y)?-18:18}belegt.push(y);const w=g.measureText(t).width+10;g.fillStyle=bg;g.fillRect(pw+1,y-9,SW-1,18);g.fillStyle=fg;g.textAlign="left";{const f0=g.font,w0=g.measureText(t).width,mx=SW-6;if(w0>mx){const m=/(\d+(?:\.\d+)?)px/.exec(f0);if(m)g.font=f0.replace(m[0],(m[1]*mx/w0).toFixed(2)+"px")}g.fillText(t,pw+4,y);g.font=f0}};
  const linie=(v,farbe,dash,txt,tfg,tbg)=>{if(v==null||v<lo||v>hi)return;const y=Math.round(Y(v))+.5;g.save();g.strokeStyle=farbe;g.setLineDash(dash);g.lineWidth=1;g.beginPath();g.moveTo(0,y);g.lineTo(pw,y);g.stroke();g.restore();if(txt&&!lbl.some(b=>Math.abs(b-y)<14)){lbl.push(y);g.fillStyle=farbe;g.textAlign="left";g.fillText(txt,6,y-8)}tag(y,pxt(v),tfg,tbg)};
  HIT=[];
  if(S.sicht!==2&&S.an.vwap&&CH.ind&&CH.ind.vw&&CH.ind.vw.length){const vw=CH.ind.vw[CH.ind.vw.length-1],lc=B[B.length-1][4];if(vw!=null&&vw>=lo&&vw<=hi)tag(Y(vw),pxt(vw),"#fff",lc>vw?"#16a34a":"#e11d48")}   // VWAP-Marke an der Preisskala
  if(S.sicht!==2&&S.an.ema&&CH.ind){[[CH.ind.e100,"#2962ff","#fff"],[CH.ind.e200,"#87CEFA","#0b1220"]].forEach(([a,bg,fg])=>{const v=a&&a.length?a[a.length-1]:null;if(v!=null&&v>=lo&&v<=hi)tag(Y(v),pxt(v),fg,bg)})}   // EMA-100/200-Marken an der Preisskala
  const slTp=(p,k)=>{const v=DR&&DR.price!=null&&DR.id===p.id&&DR.kind===k?DR.price:p[k];if(v==null||v<lo||v>hi)return;
    const dd=p.seite==="buy"?1:-1,pl=dd*(v-p.einstieg)*p.einheiten*(p.mult||1),y=Y(v),yy=Math.round(y)+.5,farbe=k==="sl"?"#ef6a6a":"#3ddc97";
    g.save();g.strokeStyle=farbe;g.setLineDash([6,4]);g.lineWidth=1.8;g.beginPath();g.moveTo(0,yy);g.lineTo(pw,yy);g.stroke();g.restore();
    const t=(k==="sl"?"SL  ":"TP  ")+(pl>=0?"+":"−")+fmt(Math.abs(pl),2)+" USD  ⇅";g.save();g.font="600 10.5px -apple-system,system-ui,sans-serif";const w=g.measureText(t).width+14,by=yy-24<top?yy+4:yy-24;
    g.fillStyle=farbe;g.beginPath();if(g.roundRect)g.roundRect(6,by,w,20,6);else g.rect(6,by,w,20);g.fill();g.fillStyle=k==="sl"?"#fff":"#06220f";g.textAlign="left";g.fillText(t,13,by+10.5);g.restore();
    tag(yy,px(v),k==="sl"?"#fff":"#06220f",farbe);HIT.push({id:p.id,kind:k,y:yy})};
  const stLinien=p=>{(p.stufen||[]).forEach((x,i)=>{const v=!x.ok&&DR&&DR.price!=null&&DR.id===p.id&&DR.kind==="st"+i?DR.price:x.preis;if(v==null||v<lo||v>hi)return;   // Take-Profit-Stufen: TP1, TP2 ... mit Prozent und Gewinn; erreichte Stufen grau
    const dd=p.seite==="buy"?1:-1,pl=dd*(v-p.einstieg)*(p.einheiten0||p.einheiten)*x.pz/100*(p.mult||1),yy=Math.round(Y(v))+.5,farbe=x.ok?"#8a94a8":"#3ddc97";
    g.save();g.strokeStyle=farbe;g.setLineDash(x.ok?[2,5]:[6,4]);g.lineWidth=x.ok?1:1.8;g.beginPath();g.moveTo(0,yy);g.lineTo(pw,yy);g.stroke();g.restore();
    const t="TP"+(i+1)+" · "+x.pz+" %  "+(pl>=0?"+":"−")+fmt(Math.abs(pl),2)+" USD"+(x.ok?"  ✓":"  ⇅");g.save();g.font="600 10.5px -apple-system,system-ui,sans-serif";const w=g.measureText(t).width+14,by=yy-24<top?yy+4:yy-24;
    g.fillStyle=farbe;g.beginPath();if(g.roundRect)g.roundRect(6,by,w,20,6);else g.rect(6,by,w,20);g.fill();g.fillStyle="#06220f";g.textAlign="left";g.fillText(t,13,by+10.5);g.restore();
    tag(yy,px(v),"#06220f",farbe);if(!x.ok)HIT.push({id:p.id,kind:"st"+i,y:yy})})};
  if(D&&D.markt){linie(D.markt.bid,"#3ddc97",[2,3],"","#06220f","#3ddc97")}
  niveauZeichnen(g,Y,pw,lo,hi,tag);
  (D&&D.positionen||[]).filter(p=>p.sym===S.sym).forEach(p=>{const L=lotStr(p.einheiten),w=(p.seite==="buy"?"BUY ":"SELL ")+L,pn=(p.pnl>=0?"+":"")+Number(p.pnl).toFixed(2);
    linie(p.einstieg,"#9aa8c4",[3,3],w+" · "+pn+" USD","#0f1218","#9aa8c4");slTp(p,"sl");slTp(p,"tp");stLinien(p)});
  // wartende Limit-/Stop-Orders dieses Marktes: Preis, SL und TP der Order als Linien, mit dem Finger ziehbar (wie am PC)
  const ordL=(o,k,v,farbe,txt,tfg)=>{if(v==null||v<lo||v>hi)return;linie(v,farbe,[3,3],txt,tfg,farbe);HIT.push({id:o.id,kind:k,y:Math.round(Y(v))+.5})};
  (D&&D.orders||[]).filter(o=>o.sym===S.sym&&(o.typ==="limit"||o.typ==="stop")&&o.preis).forEach(o=>{const ov=(k,w)=>DR&&DR.price!=null&&DR.id===o.id&&DR.kind===k?DR.price:w;
    ordL(o,"opr",ov("opr",+o.preis),"#ffb020",(o.seite==="buy"?"BUY ":"SELL ")+(o.typ==="limit"?"LIMIT ":"STOP ")+lotStr(o.einheiten)+" ⇅","#1a1200");
    if(o.sl)ordL(o,"osl",ov("osl",+o.sl),"#ef6a6a","SL (Order) ⇅","#fff");if(o.tp)ordL(o,"otp",ov("otp",+o.tp),"#3ddc97","TP (Order) ⇅","#06220f")});
  TAGS.forEach(tagMalen);
  if(DR){const h=HIT.find(h=>h.id===DR.id&&h.kind===DR.kind);if(h){g.save();g.fillStyle="rgba(255,176,32,.22)";g.fillRect(0,h.y-9,pw,18);g.strokeStyle="#ffb020";g.lineWidth=2.5;g.beginPath();g.moveTo(0,h.y);g.lineTo(pw,h.y);g.stroke();g.restore()}}   // nach 2 Sekunden gegriffen: Linie leuchtet, jetzt verschiebbar
  // Golden DAL: grosse Aktivierungs-Dreiecke und kleine Dreiecke (Kerze ohne Docht); Modus 1 = nur wenn sie zur Wolke 9/21 passen, 2 = immer
  if(S.sicht!==2&&S.an.dal&&CH.dal){const dd=CH.dal,e9=CH.ind&&CH.ind.e9,e21=CH.ind&&CH.ind.e21,passt=(i,b)=>S.an.dal!==1||!e9||!e21||e9[i]==null||e21[i]==null||(e9[i]>e21[i])===b;
    g.save();g.beginPath();g.rect(0,top,pw,ph);g.clip();
    const tri=(i,buy,w,h,gross)=>{const x=X(i),o=h>11?6:3,y=buy?Y(B[i][3])+o:Y(B[i][2])-o,sg=buy?1:-1;g.fillStyle=buy?"#4CAF50":"#FF5252";g.strokeStyle="rgba(0,0,0,.55)";g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x-w,y+sg*h);g.lineTo(x+w,y+sg*h);g.closePath();g.fill();if(gross)g.stroke()};
    (dd.roh||[]).forEach(s=>{if(s[0]>=i0&&s[0]<=i1&&B[s[0]]&&passt(s[0],s[1]==="buy"))tri(s[0],s[1]==="buy",Math.min(6,Math.max(3.5,bw/1.7)),9,false)});
    (dd.sig||[]).forEach(s=>{if(s[0]>=i0&&s[0]<=i1&&B[s[0]]&&passt(s[0],s[1]==="buy"))tri(s[0],s[1]==="buy",10.5,16,true)});
    g.restore()}
  // Scalp-Signale wie im Hauptprogramm: Schild "KAUF (Scalp)" unter bzw. "VERKAUF (Scalp)" ueber der Kerze, Farbe nach Signal (die letzten 20)
  if(S.sicht!==2&&S.an.scalp&&CH.ind&&CH.ind.sig&&CH.ind.ma===S.ma){const F={gruen:"#16a34a",rot:"#e11d48",blau:"#1E88E5",grau:"#6b7280"},vis=CH.ind.sig.filter(s=>s[0]>=i0&&s[0]<=i1&&B[s[0]]).slice(-20);
    g.save();g.beginPath();g.rect(0,top,pw,ph);g.clip();g.font="bold 10px -apple-system,system-ui,sans-serif";g.textBaseline="middle";g.textAlign="center";
    vis.forEach(s=>{const x=X(s[0]),buy=s[1]==="buy",txt=buy?"KAUF (Scalp)":"VERKAUF (Scalp)",tw=g.measureText(txt).width+12,h=16,y0=buy?Y(B[s[0]][3])+8:Y(B[s[0]][2])-8-h;
      g.fillStyle=F[s[2]]||F.gruen;g.beginPath();if(g.roundRect)g.roundRect(x-tw/2,y0,tw,h,4);else g.rect(x-tw/2,y0,tw,h);g.fill();
      g.beginPath();if(buy){g.moveTo(x-4,y0);g.lineTo(x+4,y0);g.lineTo(x,y0-4)}else{g.moveTo(x-4,y0+h);g.lineTo(x+4,y0+h);g.lineTo(x,y0+h+4)}g.closePath();g.fill();
      g.fillStyle="#fff";g.fillText(txt,x,y0+h/2+.5)});
    g.restore()}
  // Uhrzeit (ohne Sekunden) unten rechts in der Schriftgroesse der Zeitachse, darueber die Sekunden bis die aktuelle Kerze endet
  if(S.an.uhr){const n=new Date(),per=tfSek(S.tf);g.save();g.font="10px -apple-system,system-ui,sans-serif";g.textAlign="right";g.textBaseline="middle";g.fillStyle=TH.txt;
    g.fillText(String(n.getHours()).padStart(2,"0")+":"+String(n.getMinutes()).padStart(2,"0"),W-4,H-bot/2+3);
    if(per>0&&per<86400){const now=n.getTime()/1000,t0=B[B.length-1][0];let r=t0+per-now;if(!(r>0&&r<=per))r=per-(now%per);const s=Math.ceil(r),tx=per<=60?String(s):s>=3600?Math.floor(s/3600)+":"+String(Math.floor(s%3600/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0"):Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
      const bw2=Math.max(g.measureText(tx).width+10,34);g.fillStyle="#1f2937";g.beginPath();if(g.roundRect)g.roundRect(W-bw2-1,H-bot-17,bw2,15,4);else g.rect(W-bw2-1,H-bot-17,bw2,15);g.fill();g.fillStyle="#fff";g.fillText(tx,W-6,H-bot-9.5);BLINK_AKT=true}
    g.restore()}
}

/* ---------- Linien-Knopf und Vollbild ---------- */
function nivKnopf(){}
function vollbild(an){document.body.classList.toggle("vb",an);const e=document.documentElement;
  try{if(an&&e.requestFullscreen&&!document.fullscreenElement)e.requestFullscreen().catch(()=>{});if(!an&&document.fullscreenElement)document.exitFullscreen()}catch(x){}
  requestAnimationFrame(()=>requestAnimationFrame(draw))}
/* ---------- Zeit-Kerzen (wie am PC): laufende 4H-, 1H-, 30M- und 15M-Kerze rechts im Chart, mit Restzeit ---------- */
const ZKT=[["4h","4H",14400],["1h","1H",3600],["30m","30M",1800],["15m","15M",900]];
let zkEin={sym:"",t:0,bars:null,laeuft:false};
const zkAktiv=()=>ZKT.filter(z=>S.zk&&S.zk[z[0]]);
function zkPlatz(pw){const n=zkAktiv().length;return n&&S.sicht!==2?Math.round(n*Math.min(50,pw*.56/n)+4):0}
function zkHolen(){const sym=S.sym;if(zkEin.laeuft||(zkEin.sym===sym&&Date.now()-zkEin.t<2500))return;zkEin.laeuft=true;
  j("/chart?symbol="+encodeURIComponent(sym)+"&tf=1m&umschalten=0").then(d=>{if(d&&d.ok&&d.bars&&d.bars.length&&sym===S.sym){zkEin={sym,t:Date.now(),bars:d.bars,laeuft:false};draw()}else zkEin.laeuft=false}).catch(()=>{zkEin.laeuft=false})}
/* 4 Std ab Berliner Mitternacht, die anderen ab der vollen Stunde (wie am PC und in TradingView) */
function zkStart(t,per){let o=0;if(per===14400){const d=new Date(t*1000);o=Math.round((new Date(d.toLocaleString("en-US",{timeZone:"Europe/Berlin"}))-new Date(d.toLocaleString("en-US",{timeZone:"UTC"})))/1000)}return Math.floor((t+o)/per)*per-o}
function zkZeichnen(g,Y,pw,top,ph,platz){const a=zkAktiv();if(!a.length||!platz)return;zkHolen();const B=zkEin.bars;if(!B||zkEin.sym!==S.sym)return;
  const K=a.map(([tf,kurz,per])=>{const bs=zkStart(B[B.length-1][0],per);let o=null,h=-1e18,l=1e18,c=null;for(let i=B.length-1;i>=0&&B[i][0]>=bs;i--){const b=B[i];o=b[1];h=Math.max(h,b[2]);l=Math.min(l,b[3]);if(c===null)c=b[4]}return{kurz,per,t:bs,o,h,l,c}});
  const slot=(platz-4)/a.length,fs=slot<46?9:10.5,kw=Math.min(15,slot*.4),maxR=Math.max(1e-9,...K.map(k=>k.h-k.l)),jetzt=Date.now()/1000,z=x=>String(x).padStart(2,"0");
  g.save();g.beginPath();g.rect(0,top,pw,ph);g.clip();g.textAlign="center";g.textBaseline="middle";g.font="bold "+fs+"px -apple-system,system-ui,sans-serif";
  K.forEach((k,i)=>{if(k.o===null)return;const cx=pw-platz+4+slot*(i+.5)-2,col=S.zkF==="rg"?(k.c>=k.o?"#22c55e":"#ef4444"):(k.c>=k.o?S.farbe.u:S.farbe.d),rand=dunkelFarbe(col)||(TH.hell&&hellFarbe(col))?"#6b7488":col,
      rH=Math.max(1,Y(k.l)-Y(k.h)),zH=Math.max(30,.45*ph*(k.h-k.l)/maxR),f=zH/rH,m0=(Y(k.h)+Y(k.l))/2,Z=v=>top+ph/2+(Y(v)-m0)*f,yH=Z(k.h),yL=Z(k.l),y1=Math.min(Z(k.o),Z(k.c)),bh=Math.max(2,Math.abs(Z(k.c)-Z(k.o)));
    g.strokeStyle=rand;g.fillStyle=col;g.lineWidth=1.4;g.beginPath();g.moveTo(cx,yH);g.lineTo(cx,yL);g.stroke();g.fillRect(cx-kw/2,y1,kw,bh);g.strokeRect(cx-kw/2,y1,kw,bh);
    const r=Math.max(0,Math.floor(k.t+k.per-jetzt)),rest=(r>=3600?Math.floor(r/3600)+":":"")+z(Math.floor(r%3600/60))+":"+z(r%60),oben=Math.max(top+20,yH-9),unten=Math.min(top+ph-20,yL+9);
    g.fillStyle=TH.txt;g.fillText(k.kurz,cx,oben-11);g.fillText(rest,cx,oben);g.fillText(rest,cx,unten);g.fillText(k.kurz,cx,unten+11)});
  g.restore()}
function zkKnopf(){$("zkBtn").classList.toggle("an",!!zkAktiv().length)}
function zkMenue(){let b=$("zkBox");if(b){b.remove();return}b=document.createElement("div");b.id="zkBox";
  const rg=S.zkF==="rg";b.innerHTML='<div><b>'+HT("Zeit-Kerzen")+'</b>'+ZKT.map(([tf,k])=>'<button data-zk="'+tf+'" class="'+(S.zk&&S.zk[tf]?"an":"")+'">'+k+'</button>').join("")+'</div><div><b>'+HT("Farben")+'</b><button data-zf="chart" class="'+(rg?"":"an")+'">'+HT("Wie die Chart-Kerzen")+'</button><button data-zf="rg" class="'+(rg?"an":"")+'">'+HT("Grün und Rot")+'</button></div>';
  document.body.appendChild(b);b.style.top=($("zkBtn").getBoundingClientRect().bottom+6)+"px";
  b.querySelectorAll("[data-zk]").forEach(e=>e.onclick=()=>{S.zk=S.zk||{};S.zk[e.dataset.zk]=!S.zk[e.dataset.zk];e.classList.toggle("an",S.zk[e.dataset.zk]);save();zkKnopf();draw()});
  b.querySelectorAll("[data-zf]").forEach(e=>e.onclick=()=>{S.zkF=e.dataset.zf;b.querySelectorAll("[data-zf]").forEach(x=>x.classList.toggle("an",x===e));save();draw()})}
$("zkBtn").onclick=ev=>{ev.stopPropagation();zkMenue()};
document.addEventListener("click",e=>{const b=$("zkBox");if(b&&!b.contains(e.target))b.remove()});
zkKnopf();
setInterval(()=>{if(S.seite==="chart"&&!document.hidden&&zkAktiv().length)draw()},1000);
/* Profi: Kopfzeile schlank (wie am PC): Zeichenleiste, Zeit-Kerzen und Vollbild erst nach einem Tipp auf den Mehr-Knopf */
$("pfMehr").onclick=()=>{const auf=document.body.classList.toggle("pfAuf");$("pfMehr").classList.toggle("an",auf)};
$("fsBtn").onclick=()=>vollbild(true);$("fsZu").onclick=()=>vollbild(false);
document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement&&document.body.classList.contains("vb"))vollbild(false)});
/* ---------- Zeichenwerkzeuge (wie im Hauptprogramm, fuers Handy vereinfacht): Trendlinie, Pfeil, Horizontale, Strahl, Parallelkanal, Fibonacci, Viereck, Rueckgaengig, Auge ----------
   Gespeichert in diesem Handy (localStorage "hLin"), Format wie "kLin" im Hauptprogramm. Zeichnungen gelten auf allen Zeitrahmen (alle!==false). */
const zsym=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const zring=(...pp)=>pp.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.1"/>`).join("");
const zfl='fill="currentColor" fill-opacity=".18" stroke="none"';
const ZI={
 trend:zsym(`<path d="M6.5 17.5l11-11"/>${zring([5,19],[19,5])}`),
 pfeil:zsym(`<path d="M6.5 17.5L15 9"/><path d="M20.5 3.5l-3 9.2-2.4-3.8-3.8-2.4z" fill="currentColor"/>${zring([5,19])}`),
 hlinie:zsym(`<path d="M2 12h1.4M7.6 12h8.8M20.6 12H22"/><path d="M5.5 4.5v3.5M5.5 16v3.5M18.5 4.5v3.5M18.5 16v3.5" opacity=".5"/>${zring([5.5,12],[18.5,12])}`),
 strahl:zsym(`<path d="M7.1 12H20"/><path d="M17 8l4.5 4-4.5 4"/>${zring([5,12])}`),
 pfad:zsym(`<path d="M4.9 17.3l3.2-6.6M10.5 10.5l2.8 2.8M15.6 12.6l3-6.6"/>${zring([4,19],[9,9],[14.8,14.8],[19.5,4.3])}`),
 kanal:zsym(`<path d="M3 13.5L13.5 3l7.5 7.5L10.5 21z" ${zfl}/><path d="M5 11.5l6.5-6.5M12.5 19L19 12.5"/><path d="M7 17L17 7" stroke-dasharray="1.6 2.4"/>${zring([3.5,13],[13,3.5],[11,20.5],[20.5,11])}`),
 fib:zsym(`<rect x="3" y="9" width="18" height="6" ${zfl}/><path d="M3 4h18M3 9h18M3 12h18M3 15h18M3 20h2M9 20h12"/><path d="M8.3 18.7L17.5 5.5" stroke-dasharray="2 2.2"/>${zring([7,20],[19,4])}`),
 mess:zsym(`<g transform="rotate(-45 12 12)"><rect x="1.5" y="8" width="21" height="8" rx="1.5" fill="currentColor" fill-opacity=".18"/><path d="M5 8v3M8.5 8v4.5M12 8v3M15.5 8v4.5M19 8v3"/></g>`),
 vier:zsym(`<rect x="4.5" y="6" width="15" height="12" ${zfl}/><path d="M6.6 6h10.8M19.5 8.1v7.8M17.4 18H6.6M4.5 15.9V8.1"/>${zring([4.5,6],[19.5,6],[19.5,18],[4.5,18])}`),
 kreis:zsym(`<circle cx="12" cy="12" r="8.5" ${zfl}/><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/><path d="M13.5 12h4.9" stroke-dasharray="1.5 2"/><circle cx="20.5" cy="12" r="2.1"/>`),
 rueck:zsym(`<path d="M9 4L4 9l5 5" stroke-width="1.9"/><path d="M4 9h10.5a5.5 5.5 0 010 11H9" stroke-width="1.9"/>`),
 auge0:zsym(`<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3.2" fill="currentColor" fill-opacity=".25"/><circle cx="12" cy="12" r="1" fill="currentColor"/>`),
 auge1:zsym(`<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3.2"/><path d="M4 20L20 4" stroke-width="2"/>`),
 stift:zsym(`<path d="M4 20l1-4.2L16.6 4.2a2 2 0 012.8 0l.4.4a2 2 0 010 2.8L8.2 19z"/>`),
 zahn:zsym(`<path d="M7.5 3.5h9L21 12l-4.5 8.5h-9L3 12z"/><circle cx="12" cy="12" r="3.2"/>`),
 zu:zsym(`<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>`),
 auf:zsym(`<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V8a4 4 0 017.5-2"/>`),
 korb:zsym(`<path d="M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13"/>`),
 stiftb:zsym(`<path d="M4 20l1-4.2L16.6 4.2a2 2 0 012.8 0l.4.4a2 2 0 010 2.8L8.2 19z"/>`)};
const ZFORMEN=["trend","pfeil","hlinie","strahl","pfad","kanal","fib","vier","kreis","mess"],ZREIHE=["mess","vier","kreis","trend","pfeil","hlinie","strahl","pfad","kanal","fib","rueck"],ZANZ=ZFORMEN;   // ZREIHE: Reihenfolge der Werkzeugleiste, genau wie am PC
const ZNAMEN={trend:"Trendlinie",pfeil:"Pfeil",hlinie:"Horizontale Linie",strahl:"Horizontaler Strahl",pfad:"Pfad",kanal:"Parallelkanal",fib:"Fibonacci",vier:"Viereck",kreis:"Kreis",mess:"Messen"};
const ZFIB=[0,0.5,0.618,0.786,1];
const ZMI_STD={25:"x",50:"",75:"x"};
const zMi=(l,r)=>{const v=l.mi&&l.mi[r];return v==null?ZMI_STD[r]:v};
/* Farbtafel wie am PC: Graustufen, kraeftige Farben, darunter helle und dunkle Stufen (je 10 nebeneinander) */
const ZGRAU=["#ffffff","#d9d9d9","#b8b8b8","#9c9c9c","#808080","#666666","#4a4a4a","#2e2e2e","#141414","#000000"];
const ZBUNT=["#f23645","#ff9800","#ffeb3b","#4caf50","#089981","#00bcd4","#2962ff","#673ab7","#9c27b0","#e91e63"];
const zMisch=(c,z,a)=>"#"+[1,3,5].map(i=>Math.round(parseInt(c.substr(i,2),16)*(1-a)+z*a).toString(16).padStart(2,"0")).join("");
const ZPAL=ZGRAU.concat(ZBUNT,...[[255,.75],[255,.6],[255,.4],[255,.2],[0,.15],[0,.35],[0,.55]].map(([z,a])=>ZBUNT.map(c=>zMisch(c,z,a))));
/* Farb-Fenster: bei Viereck und Kreis getrennt fuer Fuellung und Rand, dazu eigene Farbe und Deckkraft */
const zFlaeche=l=>l.form==="vier"||l.form==="kreis";
const zFeld=l=>zFlaeche(l)&&Z.fz!=="rc"?"fc":"rc";
const zDeckF=f=>f==="fc"?"deck":"ro";
function zFarbHtml(l){const f=zFeld(l),cur=String((f==="fc"?l.fc||l.rc:l.rc)||"#2962ff"),v=l[zDeckF(f)],d=v==null?(f==="fc"?20:100):v;
  return (zFlaeche(l)?`<div class="fz"><button data-fz="fc" class="${f==="fc"?"an":""}">${HT("Füllung")}</button><button data-fz="rc" class="${f==="rc"?"an":""}">${HT("Rand")}</button></div>`:"")+
    `<div class="fg">${ZPAL.map(c=>`<button data-zc="${c}" style="background:${c}" class="${cur.toLowerCase()===c?"an":""}"></button>`).join("")}</div>`+
    `<label class="feig"><span>${HT("Eigene Farbe")}</span><input type="color" data-zeig="1" value="${/^#[0-9a-f]{6}$/i.test(cur)?cur:"#2962ff"}"></label>`+
    `<div class="fdk"><span>${HT("Deckkraft")}</span><input type="range" data-zdk="1" min="0" max="100" step="5" value="${d}"><b>${d} %</b></div>`}
const ZDIK=[1,2,3,4,6];
const Z={on:"",neu:null,sel:null,drag:null,undo:[],liste:[],pop:"",sichtMenu:false};
S.sicht=S.sicht>0?(S.sicht|0):0;if(S.zbar==null)S.zbar=1;
try{Z.liste=JSON.parse(localStorage.getItem("hLin")||"[]");if(!Array.isArray(Z.liste))Z.liste=[]}catch(e){}
const ZAL={"MGC=F":"GC=F","SIL=F":"SI=F"},zSn=s=>ZAL[s]||s;   // Mikro- und Standard-Kontrakt gelten als derselbe Markt
let zExpStr="";
const zSave=()=>{try{localStorage.setItem("hLin",JSON.stringify(Z.liste))}catch(e){}zExport()};
function zExport(){const l=Z.liste.filter(x=>x.ho),s=JSON.stringify(l);if(s===zExpStr)return;zExpStr=s;try{fetch("/zeichnungen-handy",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({liste:l})}).catch(()=>{})}catch(e){}}
const zJ=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||d)}catch(e){return JSON.parse(d)}};
async function zHolen(){let d;try{const r=await fetch("/zeichnungen");if(!r.ok)return;d=await r.json()}catch(e){return}
  const eig=new Set(zJ("hEig","[]")),m=d.haupt||{},neu=[];
  (m.kLin||[]).forEach(x=>{if(x&&x.id&&ZANZ.includes(x.form)&&x.form!=="vier"&&!eig.has(x.id))neu.push(x)});
  (m.kVier||[]).forEach(x=>{if(!x||!x.id||x.hi==null||eig.has(x.id))return;neu.push({id:x.id,sym:x.sym,form:x.form==="kreis"?"kreis":"vier",t1:x.t1,p1:x.hi,t2:x.t2,p2:x.lo,fc:x.fc||x.rc,rc:x.rc||x.fc,deck:x.deck==null?20:x.deck,dk:1.5,tf:x.tf,alle:true})});
  const ges=zJ("hGes","{}"),ids=new Set();let ch=false;
  // am PC geloeschte Zeichnungen auch hier entfernen
  const gel=new Set(d.geloescht||[]);
  if(gel.size){const n0=Z.liste.length;Z.liste=Z.liste.filter(l=>!gel.has(l.id));if(Z.liste.length!==n0){ch=true;if(Z.sel&&gel.has(Z.sel))Z.sel=null}Object.keys(ges).forEach(id=>{if(gel.has(id)){delete ges[id];ch=true}})}
  // hier geloeschte Zeichnungen vom PC dem Programm melden
  {const weg=Object.keys(ges).filter(id=>!gel.has(id)&&neu.some(x=>x.id===id)&&!Z.liste.some(l=>l.id===id));
   if(weg.length){weg.forEach(id=>{delete ges[id];gel.add(id)});ch=true;try{fetch("/zeichnungen-loeschen",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ids:weg})}).catch(()=>{})}catch(e){}}}
  neu.forEach(x=>{if(gel.has(x.id))return;ids.add(x.id);const s=JSON.stringify(x);if(ges[x.id]===s)return;ges[x.id]=s;ch=true;const i=Z.liste.findIndex(l=>l.id===x.id);if(i<0)Z.liste.push(x);else if(!Z.liste[i].ho)Z.liste[i]=x});
  Object.keys(ges).forEach(id=>{if(!ids.has(id)){delete ges[id];ch=true;Z.liste=Z.liste.filter(l=>l.id!==id||l.ho);if(Z.sel===id)Z.sel=null}});
  if(!ch)return;try{localStorage.setItem("hGes",JSON.stringify(ges))}catch(e){}
  try{localStorage.setItem("hLin",JSON.stringify(Z.liste))}catch(e){}zUI();if(typeof draw==="function")draw()}

const zMeine=()=>S.sicht||!CH?[]:Z.liste.filter(l=>zSn(l.sym)===zSn(S.sym)&&(!l.tf||l.tf===S.tf||l.alle!==false));
const zGew=()=>Z.sel==null?null:zMeine().find(l=>l.id===Z.sel)||null;
const zPer=()=>tfSek(S.tf)||60;
function zZeit(gi){const A=CH.bars,n=A.length,per=zPer();if(gi<=0)return A[0][0]+gi*per;if(gi>=n-1){const lt=A[n-1][0];return(per<14400?Math.floor(lt/per)*per:lt)+(gi-(n-1))*per}const i=Math.floor(gi),f=gi-i;return A[i][0]+f*(A[i+1][0]-A[i][0])}
function zIdx(t){const A=CH.bars,n=A.length,per=zPer();if(t>=A[n-1][0]){const lt=A[n-1][0],b=per<14400?Math.floor(lt/per)*per:lt;return n-1+(t-b)/per}if(t<=A[0][0])return(t-A[0][0])/per;let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(A[m][0]<=t)lo=m;else hi=m}return lo+(t-A[lo][0])/(A[lo+1][0]-A[lo][0])}
const zX=t=>VIEW.pw-(VIEW.i1-zIdx(t)+.5)*VIEW.bw;
const zY=p=>VIEW.top+(VIEW.hi-p)/(VIEW.hi-VIEW.lo)*VIEW.ph;
const zIdxX=x=>VIEW.i1+.5-(VIEW.pw-x)/VIEW.bw;
const zPkt=(x,y,roh)=>{const i=zIdxX(x);return{t:zZeit(roh?i:Math.round(i)),i:i,p:VIEW.hi-(y-VIEW.top)/VIEW.ph*(VIEW.hi-VIEW.lo)}};
function zStd(f){if(f==="mess")return{rc:"#9ca3af",dk:1};return f==="pfeil"?{rc:"#f23645",dk:3}:f==="fib"?{rc:"#06b6d4",dk:2}:f==="vier"||f==="kreis"?{rc:"#3b82f6",fc:"#3b82f6",deck:20,dk:1.5}:{rc:"#eab308",dk:2}}
function zLage(l){const x1=zX(l.t1),y1=zY(l.p1);if(l.form==="strahl")return{x1,y1,x2:Math.max(VIEW.pw,x1),y2:y1};if(l.form==="hlinie")return{x1,y1,x2:zX(l.t2),y2:y1};return{x1,y1,x2:zX(l.t2),y2:zY(l.p2)}}
function zSegs(l){const a=zLage(l);
  if(l.form==="pfad"&&l.pts&&l.pts.length>1){const o=[];for(let i=0;i<l.pts.length-1;i++)o.push([[zX(l.pts[i].t),zY(l.pts[i].p)],[zX(l.pts[i+1].t),zY(l.pts[i+1].p)]]);return o}
  if(l.form==="kanal"){const d=zY(l.p1+l.off)-a.y1,d2=zY(l.p2+l.off)-a.y2;return[[[a.x1,a.y1],[a.x2,a.y2]],[[a.x1,a.y1+d],[a.x2,a.y2+d2]]]}
  if(l.form==="vier"||l.form==="kreis")return[[[a.x1,a.y1],[a.x2,a.y1]],[[a.x2,a.y1],[a.x2,a.y2]],[[a.x2,a.y2],[a.x1,a.y2]],[[a.x1,a.y2],[a.x1,a.y1]]];
  if(l.form==="fib"){const o=[[[a.x1,a.y1],[a.x2,a.y2]]];ZFIB.forEach(r=>{const y=zY(l.p2+r*(l.p1-l.p2));o.push([[Math.min(a.x1,a.x2),y],[Math.max(a.x1,a.x2),y]])});return o}
  return[[[a.x1,a.y1],[a.x2,a.y2]]]}
function zPunkte(l){const a=zLage(l);if(l.form==="pfad")return l.pts?l.pts.map((o,i)=>({k:"i"+i,x:zX(o.t),y:zY(o.p)})):[];if(l.form==="strahl")return[{k:"p1",x:a.x1,y:a.y1}];
  if(l.form==="kanal"){const s=zSegs(l)[1];return[{k:"p1",x:a.x1,y:a.y1},{k:"p2",x:a.x2,y:a.y2},{k:"off",x:(s[0][0]+s[1][0])/2,y:(s[0][1]+s[1][1])/2}]}
  return[{k:"p1",x:a.x1,y:a.y1},{k:"p2",x:a.x2,y:a.y2}]}
function zAbst(l,x,y){let m=1e9;zSegs(l).forEach(([A,B])=>{const dx=B[0]-A[0],dy=B[1]-A[1],n=dx*dx+dy*dy;let t=n?((x-A[0])*dx+(y-A[1])*dy)/n:0;t=Math.max(0,Math.min(1,t));m=Math.min(m,Math.hypot(x-(A[0]+t*dx),y-(A[1]+t*dy)))});
  if(l.form==="kreis"){const a=zLage(l),cx=(a.x1+a.x2)/2,cy=(a.y1+a.y2)/2,rx=Math.max(1,Math.abs(a.x2-a.x1)/2),ry=Math.max(1,Math.abs(a.y2-a.y1)/2),q=Math.hypot((x-cx)/rx,(y-cy)/ry);return q<=1?Math.min(10,Math.abs(q-1)*Math.min(rx,ry)):Math.abs(q-1)*Math.min(rx,ry)}   // Kreis/Oval: Abstand zum Rand, innen trifft man ihn auch
  if(l.form==="vier"){const a=zLage(l);if(x>=Math.min(a.x1,a.x2)&&x<=Math.max(a.x1,a.x2)&&y>=Math.min(a.y1,a.y2)&&y<=Math.max(a.y1,a.y2))m=Math.min(m,10)}return m}
function zEins(g,l,gew){const a=zLage(l),dk=l.dk||2,al=(l.ro==null?100:l.ro)/100;g.lineCap="round";g.lineJoin="round";
  if(l.form==="mess"){const up=l.p2>=l.p1,c=l.mf?l.rc:up?"#26a69a":"#ef5350",x=Math.min(a.x1,a.x2),y=Math.min(a.y1,a.y2),w=Math.abs(a.x2-a.x1),hh=Math.abs(a.y2-a.y1),t=(D&&D.markt&&D.markt.tick)||.01,dp=l.p2-l.p1,tk=Math.round(Math.abs(dp)/t),pz=l.p1?dp/l.p1*100:0,per=zPer(),n=Math.round((l.t2-l.t1)/per),sek=Math.abs(l.t2-l.t1),dau=sek>=86400?Math.floor(sek/86400)+" T "+Math.floor(sek%86400/3600)+" Std":sek>=3600?Math.floor(sek/3600)+" Std "+Math.floor(sek%3600/60)+" Min":Math.floor(sek/60)+" Min";
    g.globalAlpha=.16*al;g.fillStyle=c;g.fillRect(x,y,w,hh);g.globalAlpha=al;g.strokeStyle=c;g.lineWidth=1.4;g.setLineDash([]);g.beginPath();g.moveTo(a.x1,a.y1);g.lineTo(a.x2,a.y2);g.stroke();
    const ar=Math.atan2(a.y2-a.y1,a.x2-a.x1);g.beginPath();g.moveTo(a.x2-9*Math.cos(ar-.45),a.y2-9*Math.sin(ar-.45));g.lineTo(a.x2,a.y2);g.lineTo(a.x2-9*Math.cos(ar+.45),a.y2-9*Math.sin(ar+.45));g.stroke();
    const t1=(up?"▲ ":"▼ ")+tk+" "+HT("Ticks")+" · "+px(Math.abs(dp))+" ("+pz.toFixed(2).replace(".",",")+" %)",t2=(n>=0?"→ ":"← ")+Math.abs(n)+" "+HT("Kerzen")+" · "+dau;
    g.font="600 10.5px -apple-system,system-ui,sans-serif";const bw2=Math.max(g.measureText(t1).width,g.measureText(t2).width)+14,bx=Math.max(2,Math.min(VIEW.pw-bw2-2,x+w/2-bw2/2)),by=up?Math.max(VIEW.top+2,y-40):Math.min(VIEW.top+VIEW.ph-38,y+hh+4);
    g.fillStyle=c;g.beginPath();g.roundRect?g.roundRect(bx,by,bw2,34,7):g.rect(bx,by,bw2,34);g.fill();g.fillStyle="#fff";g.textAlign="left";g.textBaseline="middle";g.fillText(t1,bx+7,by+10);g.fillText(t2,bx+7,by+25);g.textBaseline="alphabetic";return}
  if(l.form==="kreis"){g.globalAlpha=(l.deck==null?20:l.deck)/100;g.fillStyle=l.fc||l.rc;g.beginPath();g.ellipse((a.x1+a.x2)/2,(a.y1+a.y2)/2,Math.max(1,Math.abs(a.x2-a.x1)/2),Math.max(1,Math.abs(a.y2-a.y1)/2),0,0,2*Math.PI);g.fill();g.globalAlpha=al;g.strokeStyle=l.rc;g.lineWidth=dk+(gew?.5:0);g.setLineDash(l.stil==="g"?[9,6]:l.stil==="p"?[2,6]:[]);g.stroke();g.setLineDash([]);g.globalAlpha=1;return}
  if(l.form==="vier"){const x=Math.min(a.x1,a.x2),y=Math.min(a.y1,a.y2),w=Math.abs(a.x2-a.x1),h=Math.abs(a.y2-a.y1);g.globalAlpha=(l.deck==null?20:l.deck)/100;g.fillStyle=l.fc||l.rc;g.fillRect(x,y,w,h);g.globalAlpha=al;g.strokeStyle=l.rc;g.lineWidth=dk+(gew?.5:0);g.setLineDash(l.stil==="g"?[9,6]:l.stil==="p"?[2,6]:[]);g.strokeRect(x,y,w,h);g.setLineDash([]);g.globalAlpha=1;return}
  if(l.form==="fib"){const xs=Math.min(a.x1,a.x2),xe=Math.max(a.x1,a.x2),pr=r=>l.p2+r*(l.p1-l.p2),bd=[[0,.5,"#9ca3af"],[.5,.618,"#e91e63"],[.618,.786,"#06b6d4"],[.786,1,"#9ca3af"]];
    g.globalAlpha=.2*al;bd.forEach(([r1,r2,c])=>{g.fillStyle=l.mf?l.rc:c;const y1=zY(pr(r1)),y2=zY(pr(r2));g.fillRect(xs,Math.min(y1,y2),xe-xs,Math.abs(y2-y1))});g.globalAlpha=1;
    const fa={0:"#787b86",.5:TH.hell?"#111":"#fff",.618:"#e91e63",.786:"#06b6d4",1:"#787b86"};g.lineWidth=dk*.6+(gew?.5:0);g.font="bold 10px -apple-system,system-ui,sans-serif";g.textAlign="right";g.textBaseline="middle";
    ZFIB.forEach(r=>{const y=zY(pr(r));g.strokeStyle=l.mf?l.rc:fa[r];g.fillStyle=l.mf?l.rc:fa[r];g.globalAlpha=al;g.beginPath();g.moveTo(xs,y);g.lineTo(xe,y);g.stroke();g.fillText((r===0||r===1?r:String(r).replace(".",","))+" ("+px(pr(r))+")",xs>70?xs-4:xe-2,xs>70?y:y-7)});
    g.textAlign="left";g.textBaseline="alphabetic";g.globalAlpha=al;g.strokeStyle=l.rc;g.lineWidth=dk*.6;g.setLineDash([6,5]);g.beginPath();g.moveTo(a.x1,a.y1);g.lineTo(a.x2,a.y2);g.stroke();g.setLineDash([]);g.globalAlpha=1;return}
  g.globalAlpha=al;g.strokeStyle=l.rc;g.fillStyle=l.rc;g.lineWidth=dk+(gew?.5:0);g.setLineDash(l.stil==="g"?[9,6]:l.stil==="p"?[2,6]:[]);
  const sg=zSegs(l);
  if(l.form==="kanal"&&sg.length===2){g.globalAlpha=.12*al;g.beginPath();g.moveTo(sg[0][0][0],sg[0][0][1]);g.lineTo(sg[0][1][0],sg[0][1][1]);g.lineTo(sg[1][1][0],sg[1][1][1]);g.lineTo(sg[1][0][0],sg[1][0][1]);g.closePath();g.fill();g.globalAlpha=al}
  g.beginPath();sg.forEach(([A,B])=>{g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1])});g.stroke();
  if(l.form==="kanal"&&sg.length===2){[25,50,75].forEach(r=>{const s=zMi(l,r);if(s==="x")return;const f=r/100,A=sg[0],B=sg[1],x1=A[0][0]+f*(B[0][0]-A[0][0]),y1=A[0][1]+f*(B[0][1]-A[0][1]),x2=A[1][0]+f*(B[1][0]-A[1][0]),y2=A[1][1]+f*(B[1][1]-A[1][1]);
    g.lineWidth=Math.max(1,dk*.6);g.setLineDash(s==="g"?[9,6]:s==="p"?[2,6]:[]);g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.setLineDash([]);
    g.font="bold 10px -apple-system,system-ui,sans-serif";g.textAlign="right";g.textBaseline="bottom";g.fillText(r+" %",x2-4,y2-2);g.textAlign="left";g.textBaseline="alphabetic"});g.lineWidth=dk+(gew?.5:0)}
  if(l.form==="pfeil"){const an=Math.atan2(a.y2-a.y1,a.x2-a.x1),k=14+dk*2.5;g.setLineDash([]);g.beginPath();g.moveTo(a.x2-k*Math.cos(an-.75),a.y2-k*Math.sin(an-.75));g.lineTo(a.x2,a.y2);g.lineTo(a.x2-k*Math.cos(an+.75),a.y2-k*Math.sin(an+.75));g.stroke()}
  else if(l.form==="strahl"||l.form==="hlinie"){g.setLineDash([]);g.beginPath();g.arc(a.x1,a.y1,2+dk,0,7);g.fill();if(l.form==="hlinie"){g.beginPath();g.arc(a.x2,a.y2,2+dk,0,7);g.fill()}}
  g.setLineDash([]);g.globalAlpha=1}
function zAusNeu(){const n=Z.neu,f=n.form,s=zStd(f);
  if(f==="pfad"){const q=n.pts.concat([n.cur]);return Object.assign({form:f,pts:q,t1:q[0].t,p1:q[0].p,t2:n.cur.t,p2:n.cur.p},s)}
  if(f==="kanal"){const A=n.pts[0];if(n.pts.length<2)return Object.assign({form:"trend",t1:A.t,p1:A.p,t2:n.cur.t,p2:n.cur.p},s);const B=n.pts[1];return Object.assign({form:f,t1:A.t,p1:A.p,t2:B.t,p2:B.p,off:n.cur.p-(A.p+B.p)/2},s)}
  return Object.assign({form:f,t1:n.a.t,p1:n.a.p,t2:f==="strahl"?n.a.t:n.b.t,p2:(f==="hlinie"||f==="strahl")?n.a.p:n.b.p},s)}
function zZeichnen(g){if(!VIEW||!CH||!CH.bars||CH.bars.length<2)return;g.save();g.beginPath();g.rect(0,VIEW.top,VIEW.pw,VIEW.ph);g.clip();g.setLineDash([]);
  zMeine().forEach(l=>zEins(g,l,l.id===Z.sel));if(Z.neu)zEins(g,zAusNeu(),true);
  const s=zGew();if(s&&!Z.neu)zPunkte(s).forEach(q=>{g.beginPath();g.arc(q.x,q.y,9,0,7);g.fillStyle=TH.hell?"#fff":"#10131a";g.fill();g.lineWidth=2.5;g.strokeStyle="#2962ff";g.stroke()});
  if(Z.neu&&Z.neu.pts)Z.neu.pts.forEach(q=>{g.beginPath();g.arc(zX(q.t),zY(q.p),6,0,7);g.fillStyle="#2962ff";g.fill()});
  g.restore()}
function zFertig(l){l.id=Date.now()+"-"+Math.floor(Math.random()*1000);l.sym=S.sym;l.tf=S.tf;if(l.form!=="mess")l.ho=1;{const e=zJ("hEig","[]");e.push(l.id);try{localStorage.setItem("hEig",JSON.stringify(e.slice(-500)))}catch(x){}}Z.liste.push(l);zSave();Z.undo.push({typ:"nl",id:l.id});Z.on="";Z.neu=null;Z.sel=l.id;zUI()}
function zStart(x,y){if(!VIEW||x>VIEW.pw||y>VIEW.top+VIEW.ph||!CH||!CH.bars||CH.bars.length<2)return null;const p=zPkt(x,y);
  if(Z.on){if(Z.on==="strahl"){zFertig(Object.assign({form:"strahl",t1:p.t,p1:p.p,t2:p.t,p2:p.p},zStd("strahl")));return"zeichnen"}
    if(Z.on==="kanal"){if(!Z.neu)Z.neu={form:"kanal",pts:[p],cur:p,sx:x,sy:y};else Z.neu.cur=p;return"zeichnen"}
    if(Z.on==="pfad"){if(!Z.neu)Z.neu={form:"pfad",pts:[],cur:p,sx:x,sy:y};else{Z.neu.cur=p;Z.neu.sx=x;Z.neu.sy=y}return"zeichnen"}
    Z.neu={form:Z.on,a:p,b:p,sx:x,sy:y};return"zeichnen"}
  const l=zGew();if(l&&!l.lock){const q=zPunkte(l).find(q=>Math.hypot(x-q.x,y-q.y)<=26);
    if(q){Z.drag={id:l.id,teil:q.k,alt:JSON.parse(JSON.stringify(l)),si:p.i,sp:p.p,bew:false};return"dz"}
    if(zAbst(l,x,y)<=18){Z.drag={id:l.id,teil:"mitte",alt:JSON.parse(JSON.stringify(l)),si:p.i,sp:p.p,bew:false};return"dz"}}
  return null}
function zMove(x,y){if(Z.neu){const p=zPkt(x,y);if(Z.neu.form==="kanal"||Z.neu.form==="pfad")Z.neu.cur=p;else Z.neu.b=p;Z.neu.dist=Math.hypot(x-Z.neu.sx,y-Z.neu.sy);draw();return}
  const d=Z.drag;if(!d)return;const l=Z.liste.find(v=>v.id===d.id);if(!l)return;const p=zPkt(x,y),a=d.alt;d.bew=true;
  if(d.teil==="mitte"){const di=Math.round(p.i-d.si),dp=p.p-d.sp,vt=t=>zZeit(zIdx(t)+di);l.t1=vt(a.t1);l.t2=vt(a.t2);l.p1=a.p1+dp;l.p2=a.p2+dp;if(a.pts)l.pts=a.pts.map(o=>({t:vt(o.t),p:o.p+dp}))}
  else if(/^i\d+$/.test(d.teil)&&l.pts){const k=+d.teil.slice(1);l.pts[k]={t:p.t,p:p.p};l.t1=l.pts[0].t;l.p1=l.pts[0].p;const e=l.pts[l.pts.length-1];l.t2=e.t;l.p2=e.p}
  else if(d.teil==="p1"){l.t1=p.t;l.p1=p.p;if(l.form==="hlinie"||l.form==="strahl")l.p2=p.p}
  else if(d.teil==="p2"){l.t2=p.t;l.p2=p.p;if(l.form==="hlinie")l.p1=p.p}
  else if(d.teil==="off"){l.off=p.p-(l.p1+l.p2)/2}
  draw()}
function zEnde(x,y){if(Z.neu){const n=Z.neu;
    if(n.form==="pfad"){const p=zPkt(x,y),L=n.pts[n.pts.length-1];
      if(L&&Math.hypot(x-zX(L.t),y-zY(L.p))<16){if(n.pts.length>=2){const q=n.pts.slice();zFertig(Object.assign({form:"pfad",pts:q,t1:q[0].t,p1:q[0].p,t2:q[q.length-1].t,p2:q[q.length-1].p},zStd("pfad")))}else Z.neu=null}   // letzten Punkt nochmal tippen = fertig
      else{n.pts.push(p);n.cur=p}
      zUI();draw();return}
    if(n.form==="kanal"){if(n.pts.length===1){const d=Math.hypot(x-n.sx,y-n.sy);if(d>8){n.pts.push(n.cur);n.cur=zPkt(x,y);n.sx=x;n.sy=y}else{Z.neu=null}}
      else{const A=n.pts[0],B=n.pts[1];zFertig(Object.assign({form:"kanal",t1:A.t,p1:A.p,t2:B.t,p2:B.p,off:n.cur.p-(A.p+B.p)/2},zStd("kanal")))}}
    else if((n.dist||0)>8)zFertig(zAusNeu());else Z.neu=null;zUI();return}
  if(Z.drag){if(Z.drag.bew){zSave();Z.undo.push({typ:"set",id:Z.drag.id,alt:Z.drag.alt})}Z.drag=null;zUI()}}
function zAbbruch(){if(Z.drag){const l=Z.liste.find(v=>v.id===Z.drag.id);if(l)Object.assign(l,Z.drag.alt);Z.drag=null}if(Z.neu&&!(Z.neu.pts&&Z.neu.pts.length>1))Z.neu=null}
function zTap(x,y){if(Z.on||!VIEW)return;let best=null,bd=22;zMeine().forEach(l=>{const d=zAbst(l,x,y);if(d<=bd){bd=d;best=l}});Z.sel=best?best.id:null;Z.pop="";zUI();draw()}
function zRueck(){const u=Z.undo.pop();if(!u){meld("Nichts zum Zurücknehmen.",false);return}
  if(u.typ==="nl")Z.liste=Z.liste.filter(l=>l.id!==u.id);else if(u.typ==="l")Z.liste.splice(Math.min(u.i,Z.liste.length),0,u.l);
  else if(u.typ==="set"){const l=Z.liste.find(v=>v.id===u.id);if(l)Object.assign(l,u.alt)}
  if(Z.sel&&!Z.liste.some(l=>l.id===Z.sel))Z.sel=null;zSave();zUI();draw()}
function zWeg(id){const i=Z.liste.findIndex(l=>l.id===id);if(i<0||Z.liste[i].lock)return;Z.undo.push({typ:"l",l:Z.liste[i],i});Z.liste.splice(i,1);Z.sel=null;Z.pop="";zSave();zUI();draw()}
function zWerkzeug(f){if(S.sicht){S.sicht=0;save()}Z.on=Z.on===f?"":f;Z.neu=null;Z.sel=null;Z.pop="";Z.sichtMenu=false;zUI();draw()}
function zSicht(n){S.sicht=n;save();if(n){Z.on="";Z.neu=null;Z.sel=null}Z.sichtMenu=false;Z.pop="";zUI();draw()}
function zSet(k,w){const l=zGew();if(!l||l.lock)return;l[k]=w;if(k==="rc"||k==="fc")l.mf=1;zSave();zUI();draw()}   // mf = Farbe selbst gewaehlt (gilt dann auch fuer Fibonacci und Messen)
function zDick(d){const l=zGew();if(!l||l.lock)return;const c=l.dk||2,i=ZDIK.indexOf(c);let n;if(i<0)n=d>0?ZDIK.find(x=>x>c)||ZDIK[ZDIK.length-1]:[...ZDIK].reverse().find(x=>x<c)||ZDIK[0];else n=ZDIK[Math.max(0,Math.min(ZDIK.length-1,i+d))];zSet("dk",n)}
function zWinkelTxt(l){const a=zLage(l),w=-Math.atan2(a.y2-a.y1,a.x2-a.x1)*180/Math.PI,pz=l.p1?(l.p2-l.p1)/l.p1*100:0,f=(v,n)=>v.toLocaleString("de-DE",{minimumFractionDigits:n,maximumFractionDigits:n});return f(w,1)+"°  ("+(pz>0?"+":"")+f(pz,2)+" %)"}
function zWinkel(r){const l=zGew();if(!l||l.lock||l.form!=="kanal")return;const a=zLage(l),dx=a.x2-a.x1,sg=dx<0?-1:1,ax=Math.abs(dx);if(ax<1)return;Z.undo.push({typ:"set",id:l.id,alt:JSON.parse(JSON.stringify(l))});const w=Math.atan2(-(a.y2-a.y1)*sg,ax)*180/Math.PI;let n=r>0?Math.floor(w/5+1e-6)*5+5:Math.ceil(w/5-1e-6)*5-5;n=Math.max(-85,Math.min(85,n));const y2=a.y1-sg*Math.tan(n*Math.PI/180)*ax;l.p2=VIEW.hi-(y2-VIEW.top)/VIEW.ph*(VIEW.hi-VIEW.lo);zSave();zUI();draw()}
function zMitte(r,s){const l=zGew();if(!l||l.lock)return;l.mi=Object.assign({25:zMi(l,25),50:zMi(l,50),75:zMi(l,75)},l.mi||{});l.mi[r]=s;zSave();zUI();draw()}
const zBar=document.createElement("div"),zSel=document.createElement("div"),zPop=document.createElement("div");zBar.id="zBar";zSel.id="zSel";zPop.id="zPop";
{const m=document.querySelector("#p-chart main");m.appendChild(zBar);m.appendChild(zSel);m.appendChild(zPop);
 [zBar,zSel,zPop].forEach(e=>["pointerdown","pointermove","pointerup","touchstart"].forEach(t=>e.addEventListener(t,ev=>ev.stopPropagation())))}
/* Werkzeugleiste verschieben: am Griff oben anfassen und ziehen; beim Ein-/Ausschalten (‹ ›) springt sie zurück an den normalen Platz */
function zBarReset(){["top","left","transform"].forEach(p=>zBar.style.removeProperty(p))}
{let d=null;zBar.addEventListener("pointerdown",e=>{const g=e.target.closest("#zGrip");if(!g)return;e.preventDefault();const m=zBar.parentElement.getBoundingClientRect(),r=zBar.getBoundingClientRect();d={dx:e.clientX-r.left,dy:e.clientY-r.top,m,w:r.width,h:r.height};zBar.setPointerCapture(e.pointerId)});
 zBar.addEventListener("pointermove",e=>{if(!d)return;const x=Math.max(0,Math.min(d.m.width-d.w,e.clientX-d.m.left-d.dx)),y=Math.max(0,Math.min(d.m.height-d.h,e.clientY-d.m.top-d.dy));zBar.style.setProperty("left",x+"px","important");zBar.style.setProperty("top",y+"px","important");zBar.style.setProperty("transform","none","important")});
 ["pointerup","pointercancel"].forEach(t=>zBar.addEventListener(t,()=>{d=null}))}
function zUI(){
  const b=ZREIHE.map(f=>f==="rueck"?`<button data-zr="1" title="Rückgängig">${ZI.rueck}</button>`:`<button data-zf="${f}" class="${Z.on===f?"an":""}" title="${ZNAMEN[f]}">${ZI[f]}</button>`).join("");
  zBar.style.display=S.zbar?"flex":"none";const tg=$("zTg");if(tg){tg.textContent=S.zbar?"‹":"›";tg.classList.toggle("an",!!S.zbar)}
  zBar.innerHTML='<div id="zGrip" title="Verschieben"><i></i><i></i><i></i></div>'+b+`<button data-za="1" class="${S.sicht?"an2":""}" title="Ansicht">${S.sicht?ZI.auge1:ZI.auge0}</button>`;
  zBar.querySelectorAll("[data-zf]").forEach(e=>e.onclick=()=>zWerkzeug(e.dataset.zf));
  const r=zBar.querySelector("[data-zr]");if(r)r.onclick=zRueck;
  const a=zBar.querySelector("[data-za]");if(a)a.onclick=()=>{Z.sichtMenu=!Z.sichtMenu;Z.pop="";zUI()};
  const l=zGew(),tip=Z.on?({kanal:Z.neu?(Z.neu.pts.length===1?"Parallelkanal: Linie ziehen":"Parallelkanal: jetzt die parallele Linie ziehen"):"Parallelkanal: zuerst die Linie ziehen",strahl:"Strahl: einmal tippen",pfad:Z.neu&&Z.neu.pts.length?"Pfad: nächsten Punkt tippen, den letzten Punkt nochmal tippen = fertig":"Pfad: Punkt für Punkt tippen"})[Z.on]||ZNAMEN[Z.on]+": von A nach B ziehen":"";
  if(Z.sichtMenu){zPop.className="sicht";zPop.style.display="flex";zPop.innerHTML=["Alles anzeigen","Zeichnungen ausblenden","Chart komplett clean"].map((t,i)=>`<button data-zs="${i}" class="${S.sicht===i?"an":""}">${t}</button>`).join("");zPop.querySelectorAll("[data-zs]").forEach(e=>e.onclick=()=>zSicht(+e.dataset.zs))}
  else if(l&&!Z.on&&Z.pop){zPop.className="auswahl";zPop.style.display="flex";
    if(Z.pop==="farbe")zPop.innerHTML=zFarbHtml(l);
    else{zPop.innerHTML=[["","Durchgezogen"],["g","Gestrichelt"],["p","Gepunktet"]].map(([k,t])=>`<button data-zst="${k}" class="${(l.stil||"")===k?"an":""}">${t}</button>`).join("")+(l.form==="kanal"?`<div class="ueb">Teilungslinien im Kanal</div>`+[25,50,75].map(r=>`<div class="mz"><span>${r} %</span>`+[["x","Aus"],["","—"],["g","- -"],["p","···"]].map(([k,t])=>`<button data-zm="${r}|${k}" class="${zMi(l,r)===k?"an":""}">${t}</button>`).join("")+"</div>").join("")+`<div class="ueb">Winkel</div><div class="mz wkz"><button data-zw="1">+</button><b>${zWinkelTxt(l)}</b><button data-zw="-1">−</button></div>`:"")}
    zPop.querySelectorAll("[data-zw]").forEach(e=>e.onclick=()=>zWinkel(+e.dataset.zw));
    zPop.querySelectorAll("[data-zc]").forEach(e=>e.onclick=()=>zSet(zFeld(l),e.dataset.zc));
    zPop.querySelectorAll("[data-fz]").forEach(e=>e.onclick=()=>{Z.fz=e.dataset.fz;zUI()});
    const eig=zPop.querySelector("[data-zeig]");if(eig)eig.onchange=()=>zSet(zFeld(l),eig.value);
    const dk2=zPop.querySelector("[data-zdk]");if(dk2){dk2.oninput=()=>{if(l.lock)return;l[zDeckF(zFeld(l))]=+dk2.value;dk2.nextElementSibling.textContent=dk2.value+" %";draw()};dk2.onchange=()=>zSave()}   // beim Schieben nicht neu aufbauen
    zPop.querySelectorAll("[data-zst]").forEach(e=>e.onclick=()=>zSet("stil",e.dataset.zst));
    zPop.querySelectorAll("[data-zm]").forEach(e=>e.onclick=()=>{const q=e.dataset.zm.split("|");zMitte(+q[0],q[1])})}
  else{zPop.style.display="none";zPop.innerHTML=""}
  if(tip){zSel.style.display="flex";zSel.className="tipp";zSel.innerHTML=`<span>${tip}</span><button data-zx="1">Abbrechen</button>`;zSel.querySelector("[data-zx]").onclick=()=>{Z.on="";Z.neu=null;zUI();draw()}}
  else if(l){const ue=l.alle!==false,lk=!!l.lock,dk=l.dk||2;zSel.style.display="flex";zSel.className="";
    zSel.innerHTML=`<button data-zp="farbe" ${lk?"disabled":""} title="Farbe">${ZI.stift}<i style="background:${l.rc}"></i></button><span class="sp"></span><button data-zd="-1" ${lk?"disabled":""}>−</button><b>${dk} px</b><button data-zd="1" ${lk?"disabled":""}>+</button><span class="sp"></span><button data-zp="set" title="Einstellungen">${ZI.zahn}</button><button data-zal="1" class="${ue?"an2":""}" title="${ue?"Auch in den anderen Zeitrahmen sichtbar":"Nur in diesem Zeitrahmen sichtbar"}">${ZI.auge0}</button><button data-zl="1" title="${lk?"Entsperren":"Sperren"}">${lk?ZI.zu:ZI.auf}</button><button data-zk="1" ${lk?"disabled":""} title="Löschen">${ZI.korb}</button>`;
    zSel.querySelectorAll("[data-zp]").forEach(e=>e.onclick=()=>{Z.pop=Z.pop===e.dataset.zp?"":e.dataset.zp;zUI()});
    zSel.querySelectorAll("[data-zd]").forEach(e=>e.onclick=()=>zDick(+e.dataset.zd));
    zSel.querySelector("[data-zal]").onclick=()=>{l.alle=l.alle===false;zSave();zUI();draw()};
    zSel.querySelector("[data-zl]").onclick=()=>{l.lock=!l.lock;zSave();zUI()};
    zSel.querySelector("[data-zk]").onclick=()=>zWeg(l.id)}
  else{zSel.style.display="none";zSel.innerHTML=""}}

/* Hinweise im Chart (oben links): Wolken-Anzeige, Kerzen-Erinnerung, Marken-Meldungen. Wie im Hauptprogramm, alles in den Einstellungen schaltbar. */
const HIN_KERZEN=[[14400,300,"4-Stunden"],[3600,180,"1-Stunden"],[1800,60,"30-Minuten"],[900,30,"15-Minuten"]],HIN_MARK={};
const hZwei=v=>v.toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:3}),hKomma=v=>v.toFixed(1).replace(".",",");
const HIN_CFG={gold:{name:"Gold",marke:"100er-Marke ",einh:"Punkte",komma:hKomma,step:25,gross:100,nah:3,tipp:.3,gleich:.5,fmt:v=>String(v)},
  btc:{name:"BTC",marke:"1000er-Marke ",einh:"Punkte",komma:hKomma,step:250,gross:1000,nah:30,tipp:3,gleich:5,fmt:v=>Math.round(v).toLocaleString("de-DE")},
  spot:{name:"Silber Spot",marke:"Dollar-Marke ",einh:"USD",komma:hZwei,step:.25,gross:1,nah:.05,tipp:.005,gleich:.01,fmt:hZwei},
  mikro:{name:"Silber Mikro",marke:"Dollar-Marke ",einh:"USD",komma:hZwei,step:.25,gross:1,nah:.05,tipp:.005,gleich:.01,fmt:hZwei}};
const hinCfg=()=>!CH||!CH.live?null:["GC=F","MGC=F"].includes(S.sym)?HIN_CFG.gold:S.sym==="BTC-USD"?HIN_CFG.btc:S.sym==="SI=F"?HIN_CFG.spot:S.sym==="SIL=F"?HIN_CFG.mikro:null;
const hMmss=r=>{const s=Math.ceil(r);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
function hinNiv(){return((CH&&CH.niveaus)||[]).concat((CH&&CH.laufend)||[]).map(n=>{
  const vor={Vortag:n.art==="hoch"?"Vortageshoch":"Vortagestief",Vorwoche:"Vor"+n.titel.toLowerCase(),Vormonat:"Vor"+n.titel.toLowerCase()}[n.vor];
  return{key:n.titel+"|"+n.vor,name:vor||n.titel+" ("+n.vor+")",preis:n.preis}})}
function hinZeichnen(){const el=$("hHin");if(!el)return;if(S.seite&&S.seite!=="chart"&&$("hPct"))$("hPct").innerHTML="";const out=[],jetzt=Date.now();
  if(S.seite&&S.seite!=="chart"){return}
  {let pc="",wk="";   // Tagesänderung in Prozent (wie am PC, z. B. -1,04 %) links neben der Wolken-Anzeige, grün im Plus, rot im Minus
  if(CH&&typeof CH.tagpct==="number"){const v=CH.tagpct;pc='<span class="hp '+(v>0?"g":v<0?"r":"")+'">'+(v>0?"+":"")+v.toFixed(2).replace(".",",")+" %</span>"}
  if(S.an.wAnz&&CH&&CH.ind&&CH.bars){const d=CH.ind,L=CH.bars.length-1;if(L>=0&&d.e9&&d.e21&&d.e9[L]!=null&&d.e21[L]!=null){const gr=d.e9[L]>d.e21[L];wk='<span class="hw '+(gr?"g":"r")+'">'+(gr?"▲":"▼")+" Wolke 9/21 "+(gr?"grün":"rot")+"</span>"}}
  if(wk)out.push('<div class="hz">'+wk+"</div>");if($("hPct"))$("hPct").innerHTML=pc}
  if(S.an.kerze){const n=new Date(),z=[];
    [[14,30,"Rote Linie 14:30"],[18,30,"18:30 Uhr"]].forEach(([h,m,t])=>{const d=n.getDay();if(d===0||d===6)return;const rr=(new Date(n.getFullYear(),n.getMonth(),n.getDate(),h,m,0)-n)/1000;if(rr>0&&rr<=180)z.push(t+" in "+hMmss(rr))});
    const s=n.getHours()*3600+n.getMinutes()*60+n.getSeconds()+n.getMilliseconds()/1000;
    for(const[p,v,name]of HIN_KERZEN){const r=p-(s%p);if(r>0&&r<=v){z.push("Neue "+name+"-Kerze in "+hMmss(r));break}}
    z.forEach(t=>out.push('<div class="hk">'+t+"</div>"))}
  if(S.an.marken){const c=hinCfg();
    if(c&&CH.bars&&CH.bars.length){const R=CH.roh||CH.bars,p=R[R.length-1][4],L=Math.round(p/c.step)*c.step,abst=Math.abs(p-L),h=L%c.gross===0,nah=[];
      if(abst<=c.nah){const nm=(h?c.marke:"Marke ")+c.fmt(L);nah.push({k:"M"+L,h,t:c.name+": "+(abst<=c.tipp?"an "+nm:"Nahe an "+(h?nm:c.fmt(L))+" (noch "+c.komma(abst)+" "+c.einh+")")})}
      const N=hinNiv().filter(n=>Math.abs(p-n.preis)<=c.nah).sort((a,b)=>a.preis-b.preis),g=[];
      N.forEach(n=>{const x=g[g.length-1];if(x&&n.preis-x.preis<=c.gleich){x.n.push(n.name);x.k+="+"+n.key}else g.push({preis:n.preis,n:[n.name],k:"N"+n.key})});
      g.forEach(x=>{const a=Math.abs(p-x.preis),nm=x.n.length<3?x.n.join(" und "):x.n.slice(0,-1).join(", ")+" und "+x.n[x.n.length-1];nah.push({k:x.k,h:false,t:c.name+": "+(a<=c.tipp?"an "+nm+" "+c.komma(x.preis):"Nahe an "+nm+" "+c.komma(x.preis)+" (noch "+c.komma(a)+" "+c.einh+")")})});
      const key=S.sym;HIN_MARK[key]=HIN_MARK[key]||{};const M=HIN_MARK[key];
      nah.forEach(m=>{M[m.k]={t:m.t,h:m.h,bis:jetzt+60000}});   // eine Minute stehen lassen, auch wenn der Kurs wieder weg ist
      Object.keys(M).forEach(k=>{if(M[k].bis<jetzt)delete M[k]});
      Object.keys(M).slice(-3).forEach(k=>out.push('<div class="hm'+(M[k].h?" h":"")+'">'+M[k].t+"</div>"))}}
  const h=out.join("");if(el.kS!==h){el.kS=h;el.innerHTML=h}}
setInterval(()=>{try{hinZeichnen()}catch(e){}},700);
zHolen();setInterval(()=>{if(!Z.drag&&!Z.neu)zHolen()},7000);document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!Z.drag&&!Z.neu)zHolen()});zExport();
$("zTg").onclick=()=>{S.zbar=S.zbar?0:1;zBarReset();if(!S.zbar){Z.on="";Z.neu=null;Z.sichtMenu=false}save();zUI();draw()};
zUI();

/* ---------- Offene Trades ---------- */
let posOffen=false,PMT=0;
function posListe(){const P=(D&&D.positionen)||[],sum=P.reduce((a,p)=>a+(+p.pnl||0),0),bt=$("posBtn");
  const pm=$("posMin");if(!P.length&&S.pMin){S.pMin=0;save()}   // ohne Trade: beim naechsten Trade wieder ausgeklappt
  bt.hidden=!P.length||!!S.pMin;pm.hidden=!P.length;   // mit offenem Trade steht oben rechts "Trades N · Ergebnis", der Pfeil klappt es zu (dann blinkt ein kleiner Pfeil nach links)
  if(P.length){bt.textContent="Trades "+P.length+" · "+(sum>=0?"+":"")+sum.toFixed(2);bt.className=sum>=0?"plus":"minus";pm.textContent=S.pMin?"‹":"›";pm.className=S.pMin?"zu":"";ampPlatz()}
  return;
  const el=$("blatt");el.className="blatt dunkel";
  if(!P.length){el.innerHTML='<div class="kopfz"><span>Keine offenen Trades</span><button id="posZu">Schließen</button></div>';$("posZu").onclick=zu;return}
  el.innerHTML='<div class="kopfz"><span>Offen: '+P.length+' · <b class="'+(sum>=0?"plus":"minus")+'">'+(sum>=0?"+":"")+sum.toFixed(2)+' USD</b></span><button id="alleZu">Alle schließen</button></div>'+
   P.map(p=>'<div class="zeile"><div class="l"><b>'+(p.seite==="buy"?"BUY":"SELL")+' '+lotStrFor(p)+'</b> '+(p.name||p.sym)+'<small>'+px2(p,p.einstieg)+(p.tf?' · '+tfName(p.tf):'')+'</small></div><div class="p '+(p.pnl>=0?"plus":"minus")+'">'+(p.pnl>=0?"+":"")+Number(p.pnl).toFixed(2)+'</div><button data-zu="'+p.id+'">✕</button></div>').join("");
  $("alleZu").onclick=()=>{if(confirm("Alle offenen Trades schließen?"))senden("/konto-closeall",{symbol:""})};
  el.querySelectorAll("[data-zu]").forEach(b=>b.onclick=()=>{if(confirm("Diesen Trade schließen?"))senden("/konto-close",{id:+b.dataset.zu})})}
$("posBtn").onclick=()=>zeige("handel");
$("posMin").onclick=()=>{const n=Date.now();if(n-PMT<350){PMT=0;S.pMin=S.pMin?0:1;save();posListe();zeige("handel");return}PMT=n;S.pMin=S.pMin?0:1;save();posListe()};   // Antippen klappt zu/auf, Doppeltippen geht direkt auf Handel (der erste Tipp wird dabei zurueckgenommen)
const lotStrFor=p=>p.sym==="GC=F"?(p.einheiten/100).toFixed(2):String(+(+p.einheiten).toFixed(4));
const px2=(p,v)=>Number(v).toFixed(p.sym===S.sym?decim():2);
function slTpSenden(d){if(d.kind[0]==="o"){const o=(D&&D.orders||[]).find(x=>x.id===d.id);if(!o)return;   // wartende Order: Preis, SL oder TP verschoben
    if(d.kind==="opr"){if(Math.abs(o.preis-d.price)<1e-9)return;o.preis=d.price;draw();senden("/konto-orderpreis",{id:o.id,symbol:"",preis:d.price});return}
    const sl=d.kind==="osl"?d.price:o.sl,tp=d.kind==="otp"?d.price:o.tp;if(Math.abs((d.kind==="osl"?o.sl:o.tp)-d.price)<1e-9)return;o.sl=sl;o.tp=tp;draw();senden("/konto-order-sltp",{id:o.id,symbol:"",sl:sl,tp:tp});return}
  const p=(D&&D.positionen||[]).find(x=>x.id===d.id);if(!p)return;
  if(d.kind.slice(0,2)==="st"){const i=+d.kind.slice(2),st=p.stufen||[],x=st[i];if(!x||x.ok)return;const t=p.tick||.01,dd=p.seite==="buy"?1:-1,unten=i>0?st[i-1].preis:p.einstieg,oben=i<st.length-1?st[i+1].preis:null;   // Stufe bleibt zwischen Vorgaenger und Nachfolger
    let pr=d.price;pr=dd>0?Math.max(pr,unten+t):Math.min(pr,unten-t);if(oben!=null)pr=dd>0?Math.min(pr,oben-t):Math.max(pr,oben+t);pr=+pr.toFixed(decim()+2);if(Math.abs(x.preis-pr)<1e-9)return;x.preis=pr;draw();
    senden("/konto-stufen",{id:p.id,stufen:st.filter(q=>!q.ok).map(q=>({preis:q.preis,pz:q.pz})),nach:p.nach||{modus:"keine",ticks:100}});return}
  const alt=p[d.kind];if(alt!=null&&Math.abs(alt-d.price)<1e-9)return;
  const sl=d.kind==="sl"?d.price:p.sl,tp=d.kind==="tp"?d.price:p.tp;p[d.kind]=d.price;draw();senden("/konto-modify",{id:d.id,symbol:"",sl:sl,tp:tp})}
let DEMO=false;   // Probe-Ansicht: nur Anzeige, nichts wird gesendet, das Konto bleibt unberuehrt
async function senden(u,b){if(DEMO){meld("Probe-Ansicht: es wird nichts gesendet.",false);return}try{const x=await j(u,b);meld(x.message||(x.ok?"OK":"Fehler"),!!x.ok);await lade(true)}catch(e){meld("Keine Verbindung.",false)}}

/* ---------- Blaetter ---------- */
function blatt(html){posOffen=false;$("blatt").className="blatt";$("blatt").innerHTML=html;$("sheet").hidden=false}
function zu(){posOffen=false;$("sheet").hidden=true;if(S.seite==="handel")seitenInhalt()}
$("sheet").addEventListener("click",e=>{if(e.target===$("sheet"))zu()});
$("tfBtn").onclick=()=>{const ix=Math.max(0,TF.findIndex(x=>x[0]===S.tf));
  blatt('<h3>Zeitrahmen</h3><div class="radwrap"><div class="rad" id="rad">'+TF.map(x=>'<div>'+x[1]+'</div>').join("")+'</div><div class="radmitte"></div><button class="radpf" id="tfL" style="left:4px"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 9l7 7 7-7" fill="none" stroke="#10131a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="radpf" id="tfR" style="right:4px"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 15l7-7 7 7" fill="none" stroke="#10131a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div><button class="knopf grau" id="tfOk">Fertig</button>');
  const rad=$("rad");rad.scrollTop=ix*42;radLive(rad);let t;rad.onscroll=()=>{clearTimeout(t);t=setTimeout(()=>{const i=Math.max(0,Math.min(TF.length-1,Math.round(rad.scrollTop/42)));if(TF[i][0]!==S.tf){S.tf=TF[i][0];save();off=0;pMan=null;CH=null;kopf();lade(true)}},200)};
  const sp=d=>{const i=Math.max(0,Math.min(TF.length-1,Math.round(rad.scrollTop/42)+d));rad.scrollTo({top:i*42,behavior:"smooth"})};
  radHalten($("tfL"),-1,rad,TF.length,sp);radHalten($("tfR"),1,rad,TF.length,sp);
  $("tfOk").onclick=zu};
$("tTitel").addEventListener("click",e=>{
  if(e.target.closest("#tTf")){$("tfBtn").click();return}
  if(e.target.closest("#tMk")){zeige("kurse")}});   // Tipp auf den Markt: direkt zur Kurse-Seite, kein extra Fenster
$("symSel").onchange=e=>{S.sym=e.target.value;save();off=0;pMan=null;CH=null;D=null;lade(true)};
document.querySelectorAll("#kontoSw button").forEach(b=>b.onclick=()=>{if(S.k===b.dataset.k)return;S.k=b.dataset.k;save();setKontoCookie(S.k);D=null;kopf();lade(true)});
/* Pfeile am Zahlenrad: kurz tippen = ein Schritt, gedrückt halten = läuft los und wird nach und nach schneller */
function radHalten(btn,d,rad,N,sp){let t1=null,t2=null,n=0,hielt=false;
  const stop=()=>{clearTimeout(t1);clearInterval(t2);t1=t2=null;if(hielt){hielt=false;rad.style.scrollSnapType="";const i=Math.max(0,Math.min(N-1,Math.round(rad.scrollTop/42)));rad.scrollTo({top:i*42,behavior:"smooth"})}};
  btn.onpointerdown=e=>{e.preventDefault();stop();n=0;sp(d);t1=setTimeout(()=>{hielt=true;rad.style.scrollSnapType="none";t2=setInterval(()=>{n++;const schritt=n>40?4:n>20?2:1;rad.scrollTop=Math.max(0,Math.min((N-1)*42,rad.scrollTop+d*42*schritt))},n>20?40:70)},380)};
  ["pointerup","pointerleave","pointercancel"].forEach(ev=>btn.addEventListener(ev,stop));btn.onclick=e=>e.preventDefault()}
function radLive(rad){let a=-1;const f=()=>{const i=Math.round(rad.scrollTop/42);if(i===a)return;const C=rad.children,mk=(j,on)=>{const c=C[j];if(!c)return;const d=Math.abs(j-i);c.classList.toggle("gross",on&&d===0);c.classList.toggle("d1",on&&d===1);c.classList.toggle("d2",on&&d===2)};if(a>=0)for(let j=a-3;j<=a+3;j++){const c=C[j];if(c)c.classList.remove("gross","d1","d2")};a=i;for(let j=i-3;j<=i+3;j++)mk(j,true)};rad.addEventListener("scroll",()=>requestAnimationFrame(f));[...rad.children].forEach((c,n)=>c.onclick=()=>rad.scrollTo({top:n*42,behavior:"smooth"}));f();setTimeout(f,50)}
function lotWerte(){const a=[];if(lotF()===100){for(let i=1;i<=100;i++)a.push(i/100);for(let i=11;i<=50;i++)a.push(i/10)}else{[0.01,0.05,0.1,0.25,0.5,1,2,3,4,5,10,15,20,25,30,40,50,75,100,150,200,300,500,1000].forEach(v=>a.push(v))}return a}
function lotRad(){const W=lotWerte(),cur=lotUnits()/lotF();let ix=W.reduce((b,v,i)=>Math.abs(v-cur)<Math.abs(W[b]-cur)?i:b,0);
  blatt('<h3>'+(lotF()===100?"Lots":einhName()||"Menge")+'</h3><div class="radwrap"><div class="rad" id="rad">'+W.map(v=>'<div>'+(lotF()===100?v.toFixed(2):v)+'</div>').join("")+'</div><div class="radmitte"></div><button class="radpf" id="radL" style="left:4px"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 9l7 7 7-7" fill="none" stroke="#10131a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="radpf" id="radR" style="right:4px"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 15l7-7 7 7" fill="none" stroke="#10131a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div><button class="knopf grau" id="lotOk">Fertig</button>');
  const rad=$("rad");rad.scrollTop=ix*42;radLive(rad);let t;rad.onscroll=()=>{clearTimeout(t);t=setTimeout(()=>{const i=Math.max(0,Math.min(W.length-1,Math.round(rad.scrollTop/42)));S.lot[S.sym]=W[i]*lotF();save();kopf()},120)};
  const sp=d=>{const i=Math.max(0,Math.min(W.length-1,Math.round(rad.scrollTop/42)+d));rad.scrollTo({top:i*42,behavior:"smooth"})};
  radHalten($("radL"),-1,rad,W.length,sp);radHalten($("radR"),1,rad,W.length,sp);
  $("lotOk").onclick=zu}
$("lotWert").onclick=lotRad;
function lotFein(){if(lotF()===100)return lotWerte();const a=[0.01,0.05];for(let i=1;i<=9;i++)a.push(i/10);for(let v=1;v<=10;v+=.5)a.push(v);lotWerte().forEach(v=>{if(v>10)a.push(v)});return a}   // Plus/Minus: kleine Schritte; das Zahlenrad (Tipp auf die Zahl) behält die grobe Liste
const stufe=d=>{const W=lotFein(),cur=lotUnits()/lotF();let ix=W.reduce((b,v,i)=>Math.abs(v-cur)<Math.abs(W[b]-cur)?i:b,0);ix=Math.max(0,Math.min(W.length-1,ix+d));S.lot[S.sym]=W[ix]*lotF();save();kopf()};
$("lotMin").onclick=()=>stufe(-1);$("lotPlus").onclick=()=>stufe(1);

function presets(){const s=D&&D.settings||{};const P=(s.presets_sym&&s.presets_sym[S.sym])||s.presets||[{name:"Standard",sl:300,tp:600}],ov=(S.pov&&S.pov[S.sym])||{};return P.map((x,i)=>ov[i]?Object.assign({},x,ov[i]):x)}   // deine Änderungen an Standard / Option 2 / Option 3 gelten danach für Markt, Limit und Stop
/* Design "Profi": die Vorlagen erst nach einem Tipp auf den Knopf zeigen, sonst wie bisher */
let vorOffen=false;
function vorlagenKlapp(h){if(S.th!=="profi")return h;return'<button type="button" class="knopf grau" data-vor="1" style="margin:8px 0 0;padding:9px;font-size:14px;background:var(--soft);color:var(--txt);border:1px solid var(--ln)">'+HT("Vorlagen")+(vorOffen?" \u25b4":" \u25be")+'</button><div'+(vorOffen?'':' style="display:none"')+'>'+h+'</div>'}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-vor]");if(!b)return;vorOffen=!vorOffen;b.textContent=HT("Vorlagen")+(vorOffen?" \u25b4":" \u25be");b.nextElementSibling.style.display=vorOffen?"":"none"});
function presetMerk(){const P=presets();let i=P.findIndex(x=>x.sl===OR.pi_sl&&x.tp===OR.pi_tp);if(i<0)i=OR.pi!=null?OR.pi:0;S.pov=S.pov||{};S.pov[S.sym]=S.pov[S.sym]||{};S.pov[S.sym][i]={sl:OR.sl,tp:OR.tp};OR.pi=i;OR.pi_sl=OR.sl;OR.pi_tp=OR.tp;save()}
function orderBlatt(seite){if(!D||!D.markt){meld("Noch kein Kurs.",false);return}
  const m=D.markt,P=presets(),buy=seite==="buy",ref=buy?m.ask:m.bid,t=m.tick||0.01,u=lotUnits(),p=P[Math.min(presetI,P.length-1)];
  const sl=buy?ref-p.sl*t:ref+p.sl*t,tp=buy?ref+p.tp*t:ref-p.tp*t;
  blatt('<h3>'+(buy?"Buy":"Sell")+' '+lotStr(u)+(lotF()===100?" Lot":" "+einhName())+' · '+(m.name||S.sym)+'</h3>'+
   '<div class="info">Zum Marktpreis <b>'+px(ref)+'</b><br>Stop-Loss <b>'+px(sl)+'</b> · Take-Profit <b>'+px(tp)+'</b><br><small>Konto: '+kName()+' (Demo, Spielgeld)</small></div>'+
   vorlagenKlapp('<div class="chips">'+P.map((x,i)=>'<button data-p="'+i+'" class="'+(i===presetI?"an":"")+'">'+x.name+'</button>').join("")+'</div>')+
   '<button class="knopf '+(buy?"buy":"sell")+'" id="okOrder">'+(buy?"Buy":"Sell")+' bestätigen</button><button class="knopf grau" id="abbr">Abbrechen</button>');
  document.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{presetI=+b.dataset.p;orderBlatt(seite)});
  $("abbr").onclick=zu;
  $("okOrder").onclick=async()=>{zu();await senden("/konto-order",{symbol:S.sym,seite:seite,einheiten:u,typ:"market",sl:+sl.toFixed(decim()+2),tp:+tp.toFixed(decim()+2),tf:S.tf})}}
$("sellBtn").onclick=()=>orderBlatt("sell");$("buyBtn").onclick=()=>orderBlatt("buy");

/* ---------- Bedienung im Chart ----------
   Im Chart: 1 Finger = verschieben, 2 Finger = zoomen (waagerecht = Zeit, senkrecht = Preis)
   Streifen rechts (Preis): hoch/runter ziehen = Preisachse strecken/stauchen
   Streifen unten (Zeit): nach links/rechts ziehen = Zeit zoomen   |   Doppeltipp = alles zurueck auf Automatik */
{const cv=$("cv"),ptr=new Map();let lastTap=0,zone="chart",p0=null,n0=70,r0=null;
  const bereich=()=>RNG?{lo:RNG.lo,hi:RNG.hi}:null;
  /* SL, TP, TP-Stufen und wartende Orders erst nach 2 Sekunden Gedrueckthalten verschiebbar: wischt der Finger vorher weg, scrollt nur der Chart */
  let halt=null;const haltAus=()=>{if(halt){clearTimeout(halt.t);halt=null}};
  cv.style.userSelect=cv.style.webkitUserSelect=cv.style.webkitTouchCallout="none";cv.addEventListener("contextmenu",e=>e.preventDefault());
  const setP=(c,h)=>{h=Math.max(h,1e-6);pMan={lo:c-h,hi:c+h};const lc=CH&&CH.bars&&CH.bars.length?CH.bars[CH.bars.length-1][4]:0;if(lc>0)S.hP=2*h/lc;nbG=1};
  cv.addEventListener("pointerdown",e=>{cv.setPointerCapture(e.pointerId);const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});
    if(ptr.size===1){zone=x>r.width-62?"preis":y>r.height-20?"zeit":"chart";
      haltAus();if(zone==="chart"){let b=null,bd=26;HIT.forEach(h=>{const d=Math.abs(h.y-y);if(d<bd){bd=d;b=h}});const zz=zStart(x,y);if(zz)zone=zz;
        if(b)halt={id:e.pointerId,t:setTimeout(()=>{halt=null;zAbbruch();zone="drag";DR={id:b.id,kind:b.kind,price:null};lastTap=0;try{navigator.vibrate&&navigator.vibrate(30)}catch(x){}draw()},2000)}}}
    else if(ptr.size===2){haltAus();zAbbruch();zone="chart";DR=null;const a=[...ptr.values()];p0={dx:Math.abs(a[0].x-a[1].x),dy:Math.abs(a[0].y-a[1].y)};n0=nBars;const b=bereich();r0=b?{c:(b.hi+b.lo)/2,h:(b.hi-b.lo)/2}:null}
    const n=Date.now();if(ptr.size===1&&n-lastTap<300&&!Z.on&&zone!=="zeichnen"&&zone!=="dz"){off=0;nBars=nBStd();pMan=null;draw();lade(true)}lastTap=n});
  cv.addEventListener("pointermove",e=>{const p=ptr.get(e.pointerId);if(!p)return;const w=cv.getBoundingClientRect().width,ph=RNG?RNG.ph:300;
    if(halt&&halt.id===e.pointerId&&Math.hypot(e.clientX-p.sx,e.clientY-p.sy)>10)haltAus();
    if((zone==="zeichnen"||zone==="dz")&&ptr.size===1){const r=cv.getBoundingClientRect();zMove(e.clientX-r.left,e.clientY-r.top);return}
    if(zone==="drag"&&DR&&ptr.size===1){if(RNG){const t=(D&&D.markt&&D.markt.tick)||.01,y=e.clientY-cv.getBoundingClientRect().top,v=RNG.hi-(y-VIEW.top)/RNG.ph*(RNG.hi-RNG.lo);DR.price=+(Math.round(v/t)*t).toFixed(decim()+2)}draw();return}
    if(ptr.size===1){const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
      if(zone==="preis"){const b=bereich();if(b){const f=Math.exp(dy/180);setP((b.hi+b.lo)/2,(b.hi-b.lo)/2*f)}}
      else if(zone==="zeit"){nBars=Math.max(15,Math.min(300,nBars*Math.exp(-dx/180)));nbG=1}
      else{off+=dx/((w-62)/nBars);if(!pMan&&RNG&&Math.abs(e.clientY-p.sy)>8)pMan={lo:RNG.lo,hi:RNG.hi};   // senkrecht ziehen verschiebt den Chart sofort, ohne vorher die Preisskala anzufassen
      if(pMan&&RNG){const u=(pMan.hi-pMan.lo)/ph*dy;pMan={lo:pMan.lo+u,hi:pMan.hi+u}}}
      draw()}
    else if(ptr.size===2){p.x=e.clientX;p.y=e.clientY;const a=[...ptr.values()],dx=Math.abs(a[0].x-a[1].x),dy=Math.abs(a[0].y-a[1].y);
      if(p0){const horiz=p0.dx>24&&dx>8,vert=p0.dy>24&&dy>8;
        if(horiz||!vert){nBars=Math.max(15,Math.min(300,n0*(horiz?p0.dx/dx:Math.hypot(p0.dx,p0.dy)/Math.max(8,Math.hypot(dx,dy)))));nbG=1}
        if(vert&&r0)setP(r0.c,r0.h*p0.dy/dy)}
      draw()}});
  const ende=e=>{haltAus();const p0=ptr.get(e.pointerId);ptr.delete(e.pointerId);
  if(p0&&ptr.size===0&&(zone==="zeit"||zone==="preis")&&Math.hypot(e.clientX-p0.sx,e.clientY-p0.sy)<9){const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    if(zone==="zeit"&&x<64){S.an.gitZ=S.an.gitZ?0:1;save();zone="chart";draw();return}if(zone==="preis"&&y<24){S.an.gitP=S.an.gitP?0:1;save();zone="chart";draw();return}}
if(nbG&&ptr.size===0){nbG=0;S.nB=Math.round(nBars);save()}   // deine Breite und Hoehe merken, A und Doppeltipp behalten sie
  if(zone==="zeichnen"||zone==="dz"){const r=cv.getBoundingClientRect();zEnde(e.clientX-r.left,e.clientY-r.top);zone="chart";draw();return}if(zone==="chart"&&p0&&ptr.size===0&&!Z.on&&Math.hypot(e.clientX-p0.sx,e.clientY-p0.sy)<9){const r=cv.getBoundingClientRect();zTap(e.clientX-r.left,e.clientY-r.top)}if(zone==="drag"){const d=DR;DR=null;zone="chart";if(d&&d.price!=null)slTpSenden(d);draw();return}if(ptr.size===1){const q=[...ptr.values()][0];zone="chart"}};cv.addEventListener("pointerup",ende);cv.addEventListener("pointercancel",e=>{haltAus();ptr.delete(e.pointerId);DR=null;zAbbruch();zone="chart";draw()})}
addEventListener("resize",draw);addEventListener("hlang",()=>{try{seitenInhalt()}catch(e){}try{draw()}catch(e){}});


/* ---------- Seiten mit unterer Leiste ---------- */
const SEITEN=["kurse","chart","handel","verlauf","info","einst"];
S.seite=SEITEN.includes(S.seite)?S.seite:"chart";
const Q={};   // Kurse aller Maerkte
const fmt=(v,d)=>v==null||!isFinite(v)?"–":Number(Math.abs(v)<Math.pow(10,-d)/2?0:v).toLocaleString("de-DE",{minimumFractionDigits:d,maximumFractionDigits:d});
const cls=v=>v>=0?"plus":"minus";
const kd=m=>Math.max(0,Math.min(6,Math.round(-Math.log10(m||0.01))));
function zeige(s){if(s!=="kurse")KVON=null;S.seite=s;save();SEITEN.forEach(x=>{$("p-"+x).hidden=x!==s});
  document.querySelectorAll("#tabs button").forEach(b=>b.classList.toggle("an",b.dataset.s===s));
  if(s==="chart")requestAnimationFrame(draw);else seitenInhalt();if(s==="kurse")kurseLaden();if(s==="verlauf"||s==="info")lade(true)}
document.querySelectorAll("#tabs button").forEach(b=>b.onclick=()=>zeige(b.dataset.s));
const KZ={aktiv:false,sperre:0};   // aktiv: Zeile wird gerade verschoben (Liste nicht neu zeichnen)
const TG={};   // Hoch und Tief von heute je Markt (Tageskerze), alle 60 s neu
async function tagLaden(sym){const t=TG[sym];if(t&&Date.now()-t.t<60000)return;TG[sym]={t:Date.now(),hi:t&&t.hi,lo:t&&t.lo};
  try{const c=await j("/chart?symbol="+encodeURIComponent(sym)+"&tf=1d&umschalten=0");if(c&&c.ok&&c.bars&&c.bars.length){const b=c.bars[c.bars.length-1];TG[sym]={t:Date.now(),hi:b[2],lo:b[3]}}}catch(e){}}
/* Kurse sofort zeigen: jede Zeile erscheint, sobald ihr Kurs da ist. Hoch/Tief (langsam) laedt danach einzeln, damit es die Kurse nicht aufhaelt. */
let kurseLaeuft=false,tagLaeuft=false;
const kurseMalen=()=>{if(S.seite==="kurse"&&!KZ.aktiv)seitenInhalt()};
async function tageLaden(M){if(tagLaeuft)return;tagLaeuft=true;for(const m of M){const v=TG[m.sym];await tagLaden(m.sym);if(TG[m.sym]!==v)kurseMalen()}tagLaeuft=false}
async function kurseLaden(){const M=(D&&D.margin_maerkte)||[];if(kurseLaeuft||!M.length)return;kurseLaeuft=true;
  await Promise.all(M.map(async m=>{try{const a=await j("/konto?symbol="+encodeURIComponent(m.sym));if(a&&a.markt){const o=Q[m.sym]||{};Q[m.sym]={name:m.name,bid:a.markt.bid,ask:a.markt.ask,tick:a.markt.tick,spread:a.markt.spread,dir:o.bid!=null?(a.markt.bid>o.bid?1:a.markt.bid<o.bid?-1:o.dir||0):0}}else if(a){const o=Q[m.sym]||{};Q[m.sym]={name:m.name,bid:null,ask:null,tick:o.tick,spread:null,dir:0,zu:true}}}catch(e){};kurseMalen()}));
  kurseLaeuft=false;tageLaden(M)}
/* schon im Hintergrund holen, damit beim Antippen von "Kurse" alles bereitsteht */
setTimeout(()=>kurseLaden(),1500);setInterval(()=>{if(!document.hidden&&S.seite!=="kurse")kurseLaden()},20000);
function kzReihe(ids){const pos=x=>{const i=S.reihe.indexOf(x);if(i>=0)return i;const n=STD_REIHE.indexOf(x);return 1000+(n<0?999:n)};
  return ids.slice().sort((a,b)=>pos(a)-pos(b))}   // reine eigene Reihenfolge: der Stern markiert nur (Filter oben rechts zeigt nur Favoriten)
/* ---------- Positionen verwalten: schliessen, 25/50/75 %, Break-Even, Trailing Stop ---------- */
const VW={sc:"alle"};
/* Blinken der Knöpfe wie am Computer: nach Break-Even / 25 / 50 / 75 % blinkt der Knopf, solange mindestens eine betroffene Position noch offen ist (bei Break-Even: solange der Stop noch auf dem Einstieg steht) */
const KB=(()=>{try{const o=JSON.parse(localStorage.getItem("hKbl")||"{}");return {be:o.be||[],p25:o.p25||[],p50:o.p50||[],p75:o.p75||[]}}catch(e){return {be:[],p25:[],p50:[],p75:[]}}})();
function kbSave(){try{localStorage.setItem("hKbl",JSON.stringify(KB))}catch(e){}}
function kbMerk(k,ids){KB[k]=[...new Set(KB[k].concat(ids))];kbSave();try{seitenInhalt()}catch(e){}}
function kbK(k,src){const offen=new Map((src||(D&&D.positionen)||[]).map(p=>[p.id,p]));const aufBE=p=>p.sl!=null&&Math.abs(p.sl-p.einstieg)<=Math.max((p.tick||0)*.5,Math.abs(p.einstieg)*1e-5);const rest=KB[k].filter(id=>{const p=offen.get(id);return !!p&&(k!=="be"||aufBE(p))});if(rest.length!==KB[k].length){KB[k]=rest;kbSave()}const vomProg=[...offen.values()].some(p=>k==="be"?p.be&&aufBE(p):(p.teil||[]).includes(+k.slice(1)));return rest.length||vomProg?" kblink":""}
async function serie(url,liste,mk,okTxt){let ok=0,fehl=0,letzte="";
  for(const p of liste){try{const x=await j(url,mk(p));if(x&&x.ok)ok++;else{fehl++;letzte=(x&&x.message)||""}}catch(e){fehl++;letzte="Keine Verbindung."}}
  await lade(true);meld(ok?okTxt(ok)+(fehl?" · "+fehl+" nicht möglich ("+letzte+")":""):(letzte||"Nicht möglich."),ok>0);return ok}
function aktion(a,L,was){if(!L.length){meld("Keine Position gewählt.",false);return}
  if(a==="close"){if(confirm("Schließen: "+was+" ("+L.length+")?"))serie("/konto-close",L,p=>({id:p.id}),n=>n+" Position(en) geschlossen.");return}
  if(a==="25"||a==="50"||a==="75"){if(confirm(a+" % schließen: "+was+" ("+L.length+")?"))serie("/konto-partial",L,p=>({id:p.id,symbol:"",prozent:+a}),n=>a+" % geschlossen bei "+n+" Position(en).").then(n=>{if(n>0)kbMerk("p"+a,L.map(p=>p.id))});return}
  if(a==="be"){serie("/konto-breakeven",L,p=>({symbol:p.sym,id:p.id}),n=>"Break-Even gesetzt bei "+n+" Position(en).").then(n=>{if(n>0)kbMerk("be",L.map(p=>p.id))});return}
  if(a==="tr"||a==="tr0"){const t=a==="tr"?(parseFloat(S.trail)||50):0;const M=[...new Set(L.map(p=>p.sym))].map(s=>({sym:s}));
    serie("/konto-trailing",M,m=>({symbol:m.sym,ticks:t}),n=>a==="tr"?"Trailing Stop an ("+t+" Ticks) bei "+n+" Markt/Märkten.":"Trailing Stop aus bei "+n+" Markt/Märkten.")}}
let TRO=null;
/* Verlauf: Tipp auf einen geschlossenen Trade zeigt alle Daten dieses Trades */
function verlaufBlatt(id){const p=((D&&D.verlauf)||[]).find(x=>x.id===id);if(!p)return;
  const d=kd(p.tick||0.01),R=(a,b,c)=>'<div class="reihe"><span>'+a+'</span><b'+(c?' class="'+c+'"':'')+'>'+b+'</b></div>',
    dt=t=>t?new Date(t*1000).toLocaleString(HLANG.get()==="de"?"de-DE":undefined,{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"}):"–",
    sek=p.zeit&&p.zeit_auf?Math.max(0,Math.round(p.zeit-p.zeit_auf)):null,
    dauer=sek==null?"–":(sek>=3600?Math.floor(sek/3600)+" Std ":"")+(sek>=60?Math.floor(sek%3600/60)+" Min ":"")+(sek%60)+" Sek",
    kauf=p.seite==="buy",pts=(p.ausstieg-p.einstieg)*(kauf?1:-1),ticks=Math.round(pts/(p.tick||0.01)),
    OT={markt:"Markt-Order",limit:"Limit-Order",stop:"Stop-Order",markt_wartet:"Markt-Order"},
    team=vomTeamQ(p),von=team?"Bot (12er-Team)":"Du (manuell)";
  blatt('<h3>'+(p.name||p.sym)+' · '+(kauf?"Kauf":"Verkauf")+'</h3><div class="vdet">'+
    R("Instrument",marktVoll(p.sym,p.name||p.sym))+R("Richtung",kauf?"Kauf":"Verkauf",kauf?"plus":"minus")+R("Menge",lotStrFor(p))+
    R("Eröffnet",dt(p.zeit_auf))+R("Geschlossen",dt(p.zeit))+R("Dauer",dauer)+R("Zeitrahmen",(TF.find(x=>x[0]===p.tf)||[0,"–"])[1])+
    R("Order-Art",OT[p.ordertyp]||"–")+R("Von",von)+(p.quelle?R("Quelle",p.quelle):"")+
    R("Einstieg",fmt(p.einstieg,d))+R("Ausstieg",fmt(p.ausstieg,d))+R("Punkte",(pts>0?"+":"")+fmt(pts,d),cls(pts))+R("Ticks",(ticks>0?"+":"")+ticks,cls(pts))+
    R("Grund",p.grund||"–")+R("Provision",fmt(p.provision||0,2))+R("Ergebnis",(p.pnl>0?"+":"")+fmt(p.pnl,2),cls(p.pnl))+'</div><button class="knopf grau" id="lotOk">Schließen</button>');
  $("lotOk").onclick=zu}
const vomTeamQ=p=>String(p.quelle||"").indexOf("Agent")===0||String(p.quelle||"").indexOf("Golden DAL")>=0;
/* Handel: Tipp auf eine offene Position zeigt dieselben Angaben wie im Verlauf (Dauer, Kurs und Ergebnis laufen mit) */
let PBT=null;
function posDet(p){const d=kd(p.tick||0.01),R=(a,b,c)=>'<div class="reihe"><span>'+a+'</span><b'+(c?' class="'+c+'"':'')+'>'+b+'</b></div>',
  dt=p.zeit?new Date(p.zeit*1000).toLocaleString(HLANG.get()==="de"?"de-DE":undefined,{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"}):"–",
  sek=p.zeit?Math.max(0,Math.round(Date.now()/1000-p.zeit)):null,
  dauer=sek==null?"–":(sek>=3600?Math.floor(sek/3600)+" Std ":"")+(sek>=60?Math.floor(sek%3600/60)+" Min ":"")+(sek%60)+" Sek",
  kauf=p.seite==="buy",pts=p.aktuell!=null?(p.aktuell-p.einstieg)*(kauf?1:-1):null,ticks=pts==null?null:Math.round(pts/(p.tick||0.01)),
  OT={markt:"Markt-Order",limit:"Limit-Order",stop:"Stop-Order",markt_wartet:"Markt-Order"};
  return R("Instrument",marktVoll(p.sym,p.name||p.sym))+R("Richtung",kauf?"Kauf":"Verkauf",kauf?"plus":"minus")+R("Menge",lotStrFor(p))+
    R("Eröffnet",dt)+R("Dauer",dauer)+R("Zeitrahmen",(TF.find(x=>x[0]===p.tf)||[0,"–"])[1])+
    R("Order-Art",OT[p.ordertyp]||"–")+R("Von",vomTeamQ(p)?"Bot (12er-Team)":"Du (manuell)")+(p.quelle?R("Quelle",p.quelle):"")+
    R("Einstieg",fmt(p.einstieg,d))+R("Aktueller Kurs",p.aktuell!=null?fmt(p.aktuell,d):"–")+R("Stop-Loss",p.sl?fmt(p.sl,d):"–")+R("Take-Profit",p.tp?fmt(p.tp,d):"–")+
    (pts==null?"":R("Punkte",(pts>0?"+":"")+fmt(pts,d),cls(pts))+R("Ticks",(ticks>0?"+":"")+ticks,cls(pts)))+
    R("Provision",fmt(p.kosten_auf||0,2))+R("Ergebnis",(p.pnl>0?"+":"")+fmt(p.pnl,2),cls(p.pnl))}
function posBlatt(id){const p=((D&&D.positionen)||[]).find(x=>x.id===id);if(!p)return;const was=(p.name||p.sym)+" "+(p.seite==="buy"?"Buy":"Sell")+" "+lotStrFor(p);
  blatt('<h3>'+was+'</h3><div class="vdet zwei" id="pbDet">'+posDet(p)+'</div>'+(p.stufen&&p.stufen.length||p.trail_t?'<div class="info">'+(p.stufen&&p.stufen.length?p.stufen.map((x,i)=>'TP'+(i+1)+' <b>'+fmt(x.preis,kd(p.tick||0.01))+'</b> · '+x.pz+' %'+(x.ok?' ✓':'')).join(' · '):'')+(p.trail_t?(p.stufen&&p.stufen.length?' · ':'')+'Trailing <b>'+p.trail_t+'</b> Ticks':'')+'</div>':'')+
    '<div class="verw" style="margin:0"><div class="vz vg"><button data-pa="be" class="gruen'+kbK("be")+'">Break-Even</button><button data-pa="50" class="'+kbK("p50")+'">50 % schließen</button><button data-pa="25" class="'+kbK("p25")+'">25 % schließen</button><button data-pa="75" class="'+kbK("p75")+'">75 % schließen</button><button data-pa="close" class="rot">Schließen</button><button data-pa="tr" class="lila'+(p.trail_t>0?' an kblink':'')+'">Trailing Stop</button><input id="trP" type="text" readonly inputmode="none" value="'+((TRO&&TRO.id===p.id)?TRO.v:(p.trail_t||S.trail||50))+'"><button data-pa="tr0" class="trAus">Aus</button></div><button class="stKn" id="pbSt">'+(p.stufen&&p.stufen.length?HTPL("stKn",{a:p.stufen.filter(x=>x.ok).length,b:p.stufen.length}):"TP in Stufen aufteilen")+'</button><div class="vh">Trailing gilt für alle Positionen dieses Marktes.</div></div><button class="knopf grau" id="pbZu">Fenster zu</button>');
  $("pbZu").onclick=()=>{TRO=null;zu()};clearInterval(PBT);PBT=setInterval(()=>{const el=$("pbDet");if(!el||$("sheet").hidden){clearInterval(PBT);return}const q=((D&&D.positionen)||[]).find(x=>x.id===id);if(q)el.innerHTML=posDet(q)},1000);$("pbSt").onclick=()=>{TRO=null;SP=null;stufenBlatt(p.id)};$("trP").onclick=()=>zahlRad("Trailing Stop (Ticks)",parseFloat($("trP").value)||50,v=>{TRO={id:p.id,v:v}},()=>posBlatt(p.id));document.querySelectorAll("[data-pa]").forEach(b=>b.onclick=()=>{let a=b.dataset.pa;if(a==="trtog")a=p.trail_t>0?"tr0":"tr";if(a==="tr"){const v=parseFloat($("trP").value);if(!(v>0)){meld("Bitte eine Tick-Zahl größer 0 eintragen.",false);return}S.trail=v;save();$("trP").value=v}TRO=null;zu();aktion(a,[p],was)})}

/* ---------- Neue Order im Handel-Tab (wie im Hauptprogramm: Verkauf/Kauf, Markt/Limit/Stop, Einheiten, Take-Profit, Stop-Loss) ---------- */
const OR={seite:"buy",typ:"market",preis:"",sl:null,tp:null,tpOn:1,preset:-1};
function ordPresetPreis(){const m=D&&D.markt;if(!m||OR.typ==="market")return;const t=OR.typ,dist=Math.max(m.tick*20,m.spread*3),buy=OR.seite==="buy";
  OR.preis=+(buy?m.ask-(t==="limit"?1:-1)*dist:m.bid+(t==="limit"?1:-1)*dist).toFixed(decim()+1)}
function ordTicks(){if(OR.sl==null){const P=presets()[0]||{sl:300,tp:600};OR.sl=P.sl;OR.tp=P.tp}}
function ordHtml(){if(!D||!D.markt)return'<div class="leer">Kurs wird geladen …</div>';
  const m=D.markt,buy=OR.seite==="buy",t=m.tick||.01,d=buy?1:-1;ordTicks();if(OR.typ!=="market"&&!(OR.preis>0))ordPresetPreis();
  const ref=OR.typ==="market"?(buy?m.ask:m.bid):parseFloat(OR.preis),u=lotUnits(),tv=t*(m.mult||1)*u,
    slP=ref>0&&OR.sl>0?ref-d*OR.sl*t:null,tpP=ref>0&&OR.tp>0&&OR.tpOn?ref+d*OR.tp*t:null,
    opt=(D.margin_maerkte||[]).slice().sort((a,b)=>{const i=x=>{const n=STD_REIHE.indexOf(x.sym);return n<0?999:n};return i(a)-i(b)}).map(x=>'<option value="'+x.sym+'"'+(x.sym===S.sym?" selected":"")+'>'+x.name+'</option>').join(""),
    P=presets();
  return'<div class="ord"><button id="oMarkt" class="mktBtn"><span>'+marktVoll(S.sym,((D.margin_maerkte||[]).find(x=>x.sym===S.sym)||{name:m.name||S.sym}).name)+'</span><i>▾</i></button>'+
   '<div class="op"><button class="v'+(buy?"":" an")+'" data-os="sell"><small>Verkauf</small><b>'+px(m.bid)+'</b></button><button class="k'+(buy?" an":"")+'" data-os="buy"><small>Kauf</small><b>'+px(m.ask)+'</b></button></div>'+
   '<div class="vz sc"><button data-ot="market" class="'+(OR.typ==="market"?"an":"")+'">Markt</button><button data-ot="limit" class="'+(OR.typ==="limit"?"an":"")+'">Limit</button><button data-ot="stop" class="'+(OR.typ==="stop"?"an":"")+'">Stop</button></div>'+
   (OR.typ!=="market"?'<div class="zr z3"><span>Preis</span><input id="oPreis" type="text" readonly inputmode="none" value="'+(OR.preis>0?px(parseFloat(OR.preis)):"")+'"><small>'+(OR.typ==="limit"?"Limit":"Stop")+'</small></div>':'')+
   '<div class="zr z3"><span>'+(lotF()===100?"Lots":einhName()||"Menge")+'</span><div class="mal"><button data-oe="-1">−</button><button id="oEh">'+lotStr(u)+'</button><button data-oe="1">+</button></div><span></span></div>'+
   '<div class="zr zrTick"><span>Tick-Wert</span><b>'+fmt(tv,2)+' USD</b></div>'+
   vorlagenKlapp('<div class="chips">'+P.map((x,i)=>'<button data-op="'+i+'" class="'+(OR.sl===x.sl&&OR.tp===x.tp?"an":"")+'">'+x.name+'</button>').join("")+'</div>')+
   '<div class="zr"><label class="kc"><input type="checkbox" id="oStOn" '+(stAn()?"checked":"")+'> Take-Profit in Stufen aufteilen</label></div>'+
   (stAn()?stufenHtml(stFuell(S.st,OR.tp),ref>0?ref:null,d,t,tv,"o"):'<div class="zr z3"><label class="kc"><input type="checkbox" id="oTpOn" '+(OR.tpOn?"checked":"")+'> Take-Profit</label><input id="oTp" type="text" readonly inputmode="none" value="'+(OR.tp||"")+'"><small>Ticks'+(tpP!=null?' · '+px(tpP):'')+(OR.tpOn&&OR.tp>0?'<br><b class="plus">Ziel +'+fmt(OR.tp*tv,2)+' USD</b>':'')+'</small></div>')+
   '<div class="zr z3"><label class="kc"><input type="checkbox" id="oSlOn" '+(OR.slOn!==0||!S.an.slFrei?"checked":"")+(S.an.slFrei?"":" disabled")+'> Stop-Loss</label><input id="oSl" type="text" readonly inputmode="none" value="'+(OR.sl||"")+'"><small>Ticks'+(slP!=null?' · '+px(slP):'')+(OR.sl>0?'<br><b class="minus">Risiko −'+fmt(OR.sl*tv,2)+' USD</b>':'')+'</small></div>'+
   '<div class="vh">Konto: '+kName()+' (Demo)</div>'+
   '<button class="gokn '+(buy?"buy":"sell")+'" id="oGo">'+(buy?"Kauf":"Verkauf")+(OR.typ==="market"?"":" ("+(OR.typ==="limit"?"Limit":"Stop")+")")+' bestätigen</button></div>'}
/* Zahlen-Rad (Revolver) fuer Take-Profit und Stop-Loss in Ticks, gleiche Optik wie das Lot- und Zeitrad */
function zahlRad(titel,cur,set,nach,opt){let W=[];if(opt&&opt.W)W=opt.W;else{for(let v=5;v<=5000;v+=5)W.push(v);if(cur>0&&!W.includes(cur)){W.push(cur);W.sort((a,b)=>a-b)}}
  const F=(opt&&opt.f)||(v=>v);let ix=0;if(opt&&opt.W){let bd=1e18;W.forEach((v,i)=>{const d=Math.abs(v-cur);if(d<bd){bd=d;ix=i}})}else{ix=Math.max(0,W.indexOf(cur));if(cur>0&&ix<0)ix=0}
  blatt('<h3>'+titel+'</h3><div class="radwrap"><div class="rad" id="rad">'+W.map(v=>'<div>'+F(v)+'</div>').join("")+'</div><div class="radmitte"></div><button class="radpf" id="radL" style="left:4px"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 9l7 7 7-7" fill="none" stroke="#10131a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="radpf" id="radR" style="right:4px"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 15l7-7 7 7" fill="none" stroke="#10131a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div><button class="knopf grau" id="lotOk">Fertig</button>');
  const rad=$("rad");rad.scrollTop=ix*42;radLive(rad);let t;const onS=()=>{clearTimeout(t);t=setTimeout(()=>{const i=Math.max(0,Math.min(W.length-1,Math.round(rad.scrollTop/42)));set(W[i])},120)};
  if(W.length>200){rad.style.scrollSnapType="none";setTimeout(()=>{rad.scrollTop=ix*42;setTimeout(()=>{rad.style.scrollSnapType="";rad.scrollTop=ix*42;setTimeout(()=>{rad.onscroll=onS},150)},80)},120)}else rad.onscroll=onS;
  const sp=d=>{const i=Math.max(0,Math.min(W.length-1,Math.round(rad.scrollTop/42)+d));rad.scrollTo({top:i*42,behavior:"smooth"})};
  radHalten($("radL"),-1,rad,W.length,sp);radHalten($("radR"),1,rad,W.length,sp);$("lotOk").onclick=()=>{zu();(nach||seitenInhalt)()}}
/* Voller Name des Marktes (oben im Handel ist Platz dafür) */
const MARKT_VOLL={"GC=F":"Gold Spot (XAUUSD)","SI=F":"Silver Spot (XAGUSD)","BTC-USD":"Bitcoin (BTCUSD)","ETH-USD":"Ethereum (ETHUSD)","SOL-USD":"Solana (SOLUSD)","ES=F":"E-mini S&P 500 Futures (ES)","NQ=F":"E-mini Nasdaq-100 Futures (NQ)","YM=F":"E-mini Dow Jones Futures (YM)","RTY=F":"E-mini Russell 2000 Futures (RTY)","CL=F":"WTI Crude Oil Futures (CL)","NG=F":"Natural Gas Futures (NG)","MGC=F":"Gold Micro Futures (MGC1)","SIL=F":"Silver Micro Futures (SIL1)"};
const marktVoll=(sym,kurz)=>MARKT_VOLL[sym]||kurz;
/* Tipp auf den Markt oben im Handel: springt zu Kurse; nach der Auswahl geht es zurück in den Handel */
let KVON=null;function marktListe(){KVON="handel";zeige("kurse")}
/* ---------- Take-Profit-Stufen (bis 5): je Stufe Ticks und Prozent der Position, dazu eine Regel nach Stufe 1 ---------- */
const MAXST=5,r5=v=>Math.max(5,Math.round(v/5)*5);
function stFuell(st,basis){const n=Math.max(1,Math.min(MAXST,+st.n||1));st.n=n;st.t=Array.isArray(st.t)?st.t:[];st.p=Array.isArray(st.p)?st.p:[];st.nach=st.nach||{modus:"keine",ticks:100};
  const b=basis>0?basis:150,dp=Math.max(5,Math.floor(70/n/5)*5);for(let i=0;i<n;i++){if(!(st.t[i]>0)){st.t[i]=r5(b*(i+1)/n);if(i>0&&st.t[i]<=st.t[i-1])st.t[i]=st.t[i-1]+r5(b/n)}   // neue Stufe liegt immer weiter weg als die davor
if(!(st.p[i]>0))st.p[i]=dp}return st}
const stVoll=(st,bisher)=>{if(!st.voll)return;let z=bisher||0;for(let i=0;i<st.n-1;i++)z+=st.p[i]||0;st.p[st.n-1]=Math.max(0,100-z)};   // "Alles aufteilen": die letzte Stufe bekommt automatisch den Rest
const stSumme=(st,von)=>{let z=0;for(let i=von||0;i<st.n;i++)z+=st.p[i]||0;return z};
/* ids: Vorsatz der Bedienelemente; fix = Anzahl schon erreichter Stufen (nicht mehr aenderbar); bisher = deren Prozent */
function stufenHtml(st,ref,d,t,tv,vor,fix,bisher){fix=fix||0;bisher=bisher||0;stVoll(st,bisher);let h='<div class="stbox"><div class="stkopf"><span>Anzahl der Stufen</span><div class="chips stN">'+[1,2,3,4,5].map(n=>'<button data-sn="'+n+'" class="'+(n<=st.n?"an":"")+'">'+n+'</button>').join("")+'</div></div>';
  for(let i=0;i<st.n;i++){const gew=st.t[i]*tv*(st.p[i]/100),pr=ref>0?ref+d*st.t[i]*t:null;
    h+='<div class="stz"><b>TP '+(i+1)+'</b><button class="stT" data-i="'+i+'">'+HTPL("stTk",{n:st.t[i]})+'</button><button class="stP'+(st.voll&&i===st.n-1?" fest":"")+'" data-i="'+i+'">'+st.p[i]+' %</button><small>'+(pr!=null?px(pr)+'<br>':'')+'<b class="plus">+'+fmt(gew,2)+' USD</b></small></div>'}
  const sum=bisher+stSumme(st),rest=100-sum;
  h+='<div class="stkopf"><span>Rest der Position</span><div class="vz sc stVoll">'+[[0,"Läuft weiter"],[1,"Alles aufteilen"]].map(a=>'<button data-sv="'+a[0]+'" class="'+((st.voll?1:0)===a[0]?"an":"")+'">'+a[1]+'</button>').join("")+'</div></div>';
  h+='<div class="vh '+(rest<0||(st.voll&&st.p[st.n-1]<=0)?"minus":"")+'">'+(rest<0?"Zusammen mehr als 100 % – bitte kürzen.":st.voll?(st.p[st.n-1]<=0?"Die anderen Stufen ergeben schon 100 % – die letzte Stufe bekommt nichts.":"Alle 100 % werden verteilt, die letzte Stufe schließt den Rest."):HTPL("stRest",{n:rest}))+'</div>';
  h+='<div class="stkopf"><span>Nach TP 1</span><div class="vz sc stNach">'+[["keine","Nichts"],["be","Break-Even"],["trail","Trailing"]].map(a=>'<button data-sm="'+a[0]+'" class="'+(st.nach.modus===a[0]?"an":"")+'">'+a[1]+'</button>').join("")+'</div></div>';
  if(st.nach.modus==="trail")h+='<div class="stkopf"><span>Trailing-Abstand</span><button class="stT" id="stTr">'+HTPL("stTk",{n:st.nach.ticks})+'</button></div>';
  if(st.nach.modus==="be")h+='<div class="vh">Nach TP 1 springt der Stop-Loss auf den Einstieg.</div>';
  if(st.nach.modus==="trail")h+='<div class="vh">Nach TP 1 zieht der Stop dem Kurs im gewählten Abstand nach.</div>';
  return h+'</div>'}
function stufenBind(st,neu,basis){
  document.querySelectorAll("[data-sn]").forEach(b=>b.onclick=()=>{st.n=+b.dataset.sn;stFuell(st,basis);neu()});
  document.querySelectorAll(".stT[data-i]").forEach(b=>b.onclick=()=>{const i=+b.dataset.i;zahlRad(HTPL("stTi",{n:i+1}),st.t[i],v=>{st.t[i]=v},neu)});
  document.querySelectorAll("[data-sv]").forEach(b=>b.onclick=()=>{st.voll=+b.dataset.sv;neu()});
  document.querySelectorAll(".stP:not(.fest)").forEach(b=>b.onclick=()=>{const i=+b.dataset.i,W=[];for(let v=5;v<=100;v+=5)W.push(v);zahlRad(HTPL("stPr",{n:i+1}),st.p[i],v=>{st.p[i]=v},neu,{W,f:v=>v+" %"})});
  document.querySelectorAll("[data-sm]").forEach(b=>b.onclick=()=>{st.nach.modus=b.dataset.sm;neu()});
  const tr=$("stTr");if(tr)tr.onclick=()=>zahlRad("Trailing nach TP 1 (Ticks)",st.nach.ticks,v=>{st.nach.ticks=v},neu)}
/* Stufen einer offenen Position aendern */
let SP=null;
function stufenBlatt(id){const p=((D&&D.positionen)||[]).find(x=>x.id===id);if(!p)return;const t=p.tick||.01,buy=p.seite==="buy",d=buy?1:-1,erl=(p.stufen||[]).filter(x=>x.ok),offen=(p.stufen||[]).filter(x=>!x.ok);
  if(!SP||SP.id!==id){const stn={id:id,n:Math.max(1,Math.min(MAXST-erl.length,offen.length||1)),t:offen.map(x=>Math.max(5,Math.round(Math.abs(x.preis-p.einstieg)/t))),p:offen.map(x=>x.pz),nach:Object.assign({modus:"keine",ticks:100},p.nach||{})};if(!stn.nach.ticks)stn.nach.ticks=100;SP=stn}
  const st=SP,max=MAXST-erl.length;if(st.n>max)st.n=max;stFuell(st,150);const mt=(D.markt&&D.markt.sym===p.sym&&D.markt.mult)||1,tv=t*mt*(p.einheiten||1);
  const neu=()=>stufenBlatt(id);
  blatt('<h3>'+HTPL("stH",{m:(p.name||p.sym)})+'</h3>'+(erl.length?'<div class="info">'+erl.map((x,i)=>HTPL("stEr",{n:i+1,p:x.pz})).join('<br>')+'</div>':'')+stufenHtml(st,p.einstieg,d,t,tv,"s",erl.length,erl.reduce((a,x)=>a+x.pz,0))+'<button class="knopf" id="stSave">Speichern</button><button class="knopf grau" id="lotOk">Abbrechen</button>');
  stufenBind(st,neu,150);$("lotOk").onclick=()=>{SP=null;zu()};
  $("stSave").onclick=async()=>{stVoll(st,erl.reduce((a,x)=>a+x.pz,0));if(st.voll&&st.p[st.n-1]<=0){meld(HT("Die Prozent der Stufen ergeben mehr als 100 %."),false);return}const b={id:id,stufen:st.t.slice(0,st.n).map((tk,i)=>({preis:+(p.einstieg+d*tk*t).toFixed(decim()+2),pz:st.p[i]})),nach:st.nach};SP=null;zu();await senden("/konto-stufen",b)}}
/* Profi: Stufen sind immer an, ausser du schaltest sie selbst ab (in den anderen Designs gilt weiter der Haken wie zuvor) */
function stAn(){return S.th==="profi"?!S.st.pfAus:!!S.st.hand}
function ordBind(){const q=s=>document.querySelector(s);if(!q("#oMarkt"))return;
  $("oMarkt").onclick=marktListe;
  document.querySelectorAll("[data-os]").forEach(b=>b.onclick=()=>{OR.seite=b.dataset.os;if(OR.typ!=="market")ordPresetPreis();seitenInhalt()});
  document.querySelectorAll("[data-ot]").forEach(b=>b.onclick=()=>{OR.typ=b.dataset.ot;OR.preis="";if(OR.typ!=="market")ordPresetPreis();seitenInhalt()});
  document.querySelectorAll("[data-oe]").forEach(b=>b.onclick=()=>{stufe(+b.dataset.oe);seitenInhalt()});
  $("oEh").onclick=lotRad;
  document.querySelectorAll("[data-op]").forEach(b=>b.onclick=()=>{const x=presets()[+b.dataset.op];OR.sl=x.sl;OR.tp=x.tp;OR.tpOn=1;OR.pi=+b.dataset.op;OR.pi_sl=x.sl;OR.pi_tp=x.tp;seitenInhalt()});
  const pe=$("oPreis");if(pe)pe.onclick=()=>{const m=D.markt,t=m.tick||.01,mid=(m.bid+m.ask)/2,c=parseFloat(OR.preis)||mid,n0=Math.round(mid/t),W=[];for(let i=n0-500;i<=n0+500;i++)W.push(+(i*t).toFixed(decim()+2));zahlRad("Preis ("+(OR.typ==="limit"?"Limit":"Stop")+")",c,v=>{OR.preis=String(v)},null,{W,f:v=>px(v)})};
  $("oStOn").onchange=e=>{if(S.th==="profi")S.st.pfAus=e.target.checked?0:1;else S.st.hand=e.target.checked?1:0;save();seitenInhalt()};
  if(stAn())stufenBind(S.st,()=>{save();seitenInhalt()},OR.tp);
  const tpo=$("oTpOn");if(tpo){tpo.onchange=e=>{OR.tpOn=e.target.checked?1:0;seitenInhalt()};
  $("oTp").onclick=()=>zahlRad("Take-Profit (Ticks)",OR.tp||0,v=>{OR.tp=v;OR.tpOn=1;presetMerk()})}
  $("oSlOn").onchange=e=>{OR.slOn=e.target.checked?1:0;seitenInhalt()};
  $("oSl").onclick=()=>zahlRad("Stop-Loss (Ticks)",OR.sl||0,v=>{OR.sl=v;presetMerk()});
  if(pe)pe.onchange=()=>seitenInhalt();
  $("oGo").onclick=ordSenden}
async function ordSenden(){const m=D&&D.markt;if(!m){meld("Noch kein Kurs.",false);return}
  const buy=OR.seite==="buy",t=m.tick||.01,d=buy?1:-1,ref=OR.typ==="market"?(buy?m.ask:m.bid):parseFloat(OR.preis);
  if(!(ref>0)){meld("Bitte einen Preis eintragen.",false);return}
  const slAus=!!S.an.slFrei&&OR.slOn===0;
  if(!slAus&&!(OR.sl>0)){meld("Kein Trade: Der Stop-Loss fehlt (Ticks größer als 0).",false);return}
  const e9=CH&&CH.ind&&CH.ind.e9,e21=CH&&CH.ind&&CH.ind.e21,i=CH&&CH.bars?CH.bars.length-1:-1;   // Warnung: Long in roter Wolke, Short in gruener Wolke
  if(e9&&e21&&i>=0&&e9[i]!=null&&e21[i]!=null){const gruen=e9[i]>e21[i];if(buy!==gruen&&!confirm(HTPL("wolke",{w:HTPL(gruen?"gruen":"rot"),r:buy?"LONG":"SHORT"})))return}
  const u=lotUnits(),b={symbol:S.sym,seite:OR.seite,typ:OR.typ,einheiten:u,preis:OR.typ==="market"?null:ref,tf:S.tf};if(!slAus)b.sl=+(ref-d*OR.sl*t).toFixed(decim()+2);
  let stTxt="";
  if(stAn()){const st=stFuell(S.st,OR.tp);stVoll(st,0);const sum=stSumme(st);if(sum>100||(st.voll&&st.p[st.n-1]<=0)){meld(HT("Die Prozent der Stufen ergeben mehr als 100 %."),false);return}
    b.stufen=st.t.slice(0,st.n).map((tk,i)=>({preis:+(ref+d*tk*t).toFixed(decim()+2),pz:st.p[i]}));b.nach=st.nach;stTxt=b.stufen.map((x,i)=>"TP"+(i+1)+" "+px(x.preis)+" ("+x.pz+" %)").join(" · ")}
  else if(OR.tpOn&&OR.tp>0)b.tp=+(ref+d*OR.tp*t).toFixed(decim()+2);
  if(!confirm((buy?"Kauf":"Verkauf")+" "+lotStr(u)+(lotF()===100?" Lot":" "+einhName())+" "+(m.name||S.sym)+" · "+(OR.typ==="market"?"zum Marktpreis":(OR.typ==="limit"?"Limit ":"Stop ")+px(ref))+"\nSL "+(b.sl?px(b.sl):"–")+(b.tp?" · TP "+px(b.tp):"")+(stTxt?"\n"+stTxt:"")+"\nKonto: "+kName()+" (Demo)"))return;
  await senden("/konto-order",b)}
const Wi={aktiv:false,nein:false};
/* Kerzenfarben: nur die ersten 3 (die gewaehlte ist immer dabei), "Mehr" zeigt alle */
function cfZeig(i){return true;const a=FARBEN.findIndex(f=>S.farbe.u.toLowerCase()===f[1].toLowerCase()&&S.farbe.d.toLowerCase()===f[2].toLowerCase());return a>2?i===a:i===2}
/* Design: nur 3 Vorschlaege (der gewaehlte ist immer dabei), "Mehr" klappt alle auf */
function designHtml(){const keys=Object.keys(THEMEN),erste=keys.slice(0,3),zeig=keys;
  return '<div class="abschn">Design</div><div id="thListe">'+zeig.map(k=>{const t=THEMEN[k];return '<div class="cf th" data-t="'+k+'"><span class="sw2" style="background:'+(t.img?"#222":t.v.bg)+(t.img?" url(/s/"+t.img+") center/cover":"")+';border:1px solid #4a5468"></span><span class="sw2" style="background:'+t.v.akz2+'"></span><span class="cn">'+t.n+'</span>'+(S.th===k?'<span class="plus">✓</span>':'')+'</div>'}).join("")+'</div>'
   +(THEMEN[S.th].img?'<div class="eins"><span>Sterne im Chart<small>Hintergrundbild hinter den Kerzen</small></span><div class="sw sn"><button data-v="1" class="'+(sterneAus(S.th)?"":"an")+'">An</button><button data-v="0" class="'+(sterneAus(S.th)?"an":"")+'">Aus</button></div></div>':"")}
/* ---------- Verlauf: Kalender, Wochen-, Monats- und Jahresbericht. Grundlage sind die Tagessummen vom Server (D.tage) ---------- */
let VT="leist",VKM=null,VKW=null,VTD=null,KUM="kum";   // VKW = Montag der am Rad gewaehlten Kalenderwoche
const iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const tagD=k=>new Date(k+"T12:00");
const lok=()=>HLANG.get()==="de"?"de-DE":HLANG.get();
const vz=(x,d)=>{x=Math.round(x*100)/100;return(x>0?"+":"")+fmt(x,d==null?2:d)};
const fb=x=>Math.round(x*100)?cls(x):"";
const montag=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()+6)%7),12);
const isoKW=d=>{const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));t.setUTCDate(t.getUTCDate()+4-(t.getUTCDay()||7));return Math.ceil(((t-Date.UTC(t.getUTCFullYear(),0,1))/864e5+1)/7)};
/* Filter der Info-Seite: Alle, nur 12er-Team oder nur deine Trades (der Verlauf bleibt ungefiltert) */
let FI="alle";
const filtert=()=>S.seite==="info"&&FI!=="alle";
function tageF(){const T=(D&&D.tage)||{};if(!filtert())return T;const o={},F=["n","g","r","s","pos","neg"];
  Object.keys(T).forEach(k=>{const t=T[k],x={tn:0,tg:0,tr:0,ts:0,tpos:0,tneg:0};F.forEach(f=>x[f]=FI==="team"?t["t"+f]||0:t[f]-(t["t"+f]||0));if(!x.n)return;const v=FI==="team"?"t":"e";x.best=t[v+"best"];x.worst=t[v+"worst"];o[k]=x});return o}
const passtF=p=>!filtert()||vomTeamQ(p)===(FI==="team");
function summe(keys){const T=tageF(),a={n:0,g:0,r:0,s:0,pos:0,neg:0,tn:0,tg:0,tr:0,ts:0,tpos:0,tneg:0,best:null,worst:null,tage:0,bt:null,wt:null};
  keys.forEach(k=>{const t=T[k];if(!t)return;["n","g","r","s","pos","neg","tn","tg","tr","ts","tpos","tneg"].forEach(f=>a[f]+=t[f]||0);a.tage++;
    if(t.best!=null&&(a.best==null||t.best>a.best))a.best=t.best;if(t.worst!=null&&(a.worst==null||t.worst<a.worst))a.worst=t.worst;
    if(!a.bt||t.s>T[a.bt].s)a.bt=k;if(!a.wt||t.s<T[a.wt].s)a.wt=k});return a}
const proz=(x,n)=>n?Math.round(x/n*100)+" %":"–";
const kurzTag=k=>tagD(k).toLocaleDateString(lok(),{weekday:"short",day:"2-digit",month:"2-digit"});
/* Kennzahlen eines Zeitraums als Karte */
function karte(titel,badge,a,teile,offen,id){const k=D&&D.konto,T=tageF(),R=(n,v,c)=>'<div class="brow"><span>'+n+'</span><b'+(c?' class="'+c+'"':'')+'>'+v+'</b></div>',
  tz=(nm,n,g,r,s,pos,neg)=>'<div class="tteil"><span>'+nm+'</span><span>'+n+' Trades</span><span>'+proz(g,g+r)+'</span><b class="'+(n?fb(s):'')+'">'+(n?vz(s):'–')+'</b></div>'+(n?'<div class="tgv"><span class="plus">'+HT("Im Plus")+' '+g+' · '+vz(pos)+'</span><span class="minus">'+HT("Im Minus")+' '+r+' · '+vz(neg)+'</span></div>':'');
  return '<div class="tkarte bkarte"><div class="tkopf"><span class="tdat">'+titel+'</span><b class="'+fb(a.s)+'">'+vz(a.s)+(k&&k.waehrung?" "+k.waehrung:"")+'</b></div>'+(badge?'<div class="bbadge'+(badge==="läuft"?" an":"")+'">'+badge+'</div>':'')+
    '<div class="tstat vier"><div><small>Trades</small><b>'+a.n+'</b></div><div><small>Gewinnrate</small><b class="plus">'+proz(a.g,a.g+a.r)+'</b></div><div><small>Im Plus</small><b class="plus">'+a.g+'</b><em class="plus">'+vz(a.pos)+'</em></div><div><small>Im Minus</small><b class="minus">'+a.r+'</b><em class="minus">'+vz(a.neg)+'</em></div></div>'+
    '<div class="tbalk"><i class="g" style="width:'+(a.g+a.r?Math.round(a.g/(a.g+a.r)*100):0)+'%"></i></div>'+
    (filtert()?"":tz("12er-Team KI",a.tn,a.tg,a.tr,a.ts,a.tpos,a.tneg)+tz("Deine Trades",a.n-a.tn,a.g-a.tg,a.r-a.tr,a.s-a.ts,a.pos-a.tpos,a.neg-a.tneg))+
    '<details class="bauf" data-bid="mehr'+id+'"'+(BOFF["mehr"+id]?" open":"")+'><summary>'+HT("Mehr")+'</summary>'+
      R("Bei null",a.n-a.g-a.r)+R("Handelstage",a.tage)+R("Ø pro Trade",a.n?vz(a.s/a.n):"–",fb(a.s))+R("Bester Trade",a.best==null?"–":vz(a.best),a.best==null?"":fb(a.best))+R("Schlechtester Trade",a.worst==null?"–":vz(a.worst),a.worst==null?"":fb(a.worst))+
    (a.bt?R("Bester Tag",kurzTag(a.bt)+" · "+vz(T[a.bt].s),fb(T[a.bt].s))+R("Schlechtester Tag",kurzTag(a.wt)+" · "+vz(T[a.wt].s),fb(T[a.wt].s)):"")+'</details>'+
    (teile&&teile.length?'<details class="bauf"'+(offen?" open":"")+'><summary>Aufteilung</summary>'+teile.map(t=>'<div class="tteil"><span>'+t[0]+'</span><span>'+t[1].n+' Trades</span><span>'+proz(t[1].g,t[1].g+t[1].r)+'</span><b class="'+fb(t[1].s)+'">'+vz(t[1].s)+'</b></div>').join("")+'</details>':"")+'</div>'}
const BOFF={};
/* Kopf fuer Tag / Woche / Monat: Pfeile blaettern, Tipp auf Monat oder Jahr oeffnet die Auswahl */
function zeitStand(){const n=new Date();if(!VKM)VKM={y:n.getFullYear(),m:n.getMonth()};return VKM}
const monName=(m,art)=>new Date(2024,m,1,12).toLocaleDateString(lok(),{month:art||"long"});
/* gewaehlter Tag der Tag-Ansicht: Tageszahl im gezeigten Monat (ohne Wahl: heute) */
function tagWahl(){const v=zeitStand(),len=new Date(v.y,v.m+1,0).getDate();return new Date(v.y,v.m,Math.min(VTD||new Date().getDate(),len),12)}
function tagSetzen(d){VKM={y:d.getFullYear(),m:d.getMonth()};VTD=d.getDate()}
const tagKurz=d=>d.toLocaleDateString(lok(),{weekday:"short"}).replace(".","")+" "+d.getDate();
function zeitKopf(art){const v=zeitStand(),n=new Date(),nurJahr=art==="jahr",kw=art==="woche"&&VKW,st=nurJahr?12:1,
    heute=!kw&&v.y===n.getFullYear()&&(nurJahr||v.m===n.getMonth())&&(art!=="tag"||tagWahl().getDate()===n.getDate()),pf=d=>kw?'data-kws="'+d+'"':'data-km="'+d*st+'"';
  return '<div class="bkopf'+(art==="tag"?" eng":"")+'"><button '+pf(-1)+'>‹</button><span class="bwahl">'+(nurJahr?"":'<button data-zw="m">'+monName(v.m,art==="woche"||art==="tag"?"short":"long")+' ▾</button>')+'<button data-zw="j">'+v.y+' ▾</button>'+
    (art==="woche"?'<button data-kwr="'+(VKW||"")+'"'+(VKW?' class="an"':'')+'>'+HT("KW")+(VKW?" "+isoKW(tagD(VKW)):"")+' ▾</button>':"")+(art==="tag"?'<button data-kwr="">'+HT("KW")+" "+isoKW(tagWahl())+' ▾</button><button data-tr="1">'+tagKurz(tagWahl())+' ▾</button>':"")+'</span><button '+pf(1)+'>›</button></div>'+
    (heute?"":'<button class="bheute" data-heute="1">↩ '+HT("Zurück zu heute")+'</button>')}
/* Kalenderwoche am Zahlenrad (wie Zeitrahmen und Menge): darunter Zeitraum und Ergebnis der Woche */
function kwZu(mo){VKW=iso(mo);const don=new Date(mo.getFullYear(),mo.getMonth(),mo.getDate()+3,12);VKM={y:don.getFullYear(),m:don.getMonth()}}
function kwRad(start){const v=zeitStand(),T=tageF(),heute=new Date();
  let mo=start?tagD(start):KT2==="tag"?montag(tagWahl()):v.y===heute.getFullYear()&&v.m===heute.getMonth()?montag(heute):montag(new Date(v.y,v.m,4,12));
  const jahr=new Date(mo.getFullYear(),mo.getMonth(),mo.getDate()+3,12).getFullYear(),w1=montag(new Date(jahr,0,4,12)),N=isoKW(new Date(jahr,11,28,12));
  const W=Array.from({length:N},(x,i)=>new Date(w1.getFullYear(),w1.getMonth(),w1.getDate()+i*7,12)),ix=Math.max(0,Math.min(N-1,isoKW(mo)-1));
  const pf=(id,seite,d)=>'<button class="radpf" id="'+id+'" style="'+seite+':4px"><svg viewBox="0 0 24 24" width="22" height="22"><path d="'+d+'" fill="none" stroke="#10131a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
  blatt('<h3>'+HT("Kalenderwoche")+' · '+jahr+'</h3><div class="radwrap"><div class="rad" id="rad">'+W.map((x,i)=>'<div>'+HT("KW")+' '+(i+1)+'</div>').join("")+'</div><div class="radmitte"></div>'+pf("kwL","left","M5 9l7 7 7-7")+pf("kwR","right","M5 15l7-7 7 7")+'</div><div class="kwinfo" id="kwInfo"></div><button class="knopf grau" id="lotOk">Fertig</button>');
  const rad=$("rad"),pos=()=>Math.max(0,Math.min(N-1,Math.round(rad.scrollTop/42))),
    info=()=>{const x=W[pos()],tage=Array.from({length:7},(y,i)=>iso(new Date(x.getFullYear(),x.getMonth(),x.getDate()+i,12))),a=summe(tage.filter(k=>T[k])),f=k=>tagD(k).toLocaleDateString(lok(),{day:"2-digit",month:"2-digit"});
      $("kwInfo").innerHTML='<span>'+f(tage[0])+' – '+f(tage[6])+'</span>'+(a.n?'<b class="'+fb(a.s)+'">'+vz(a.s)+'</b><small>'+a.n+' Trades</small>':'<b>–</b>')};
  rad.scrollTop=ix*42;radLive(rad);info();rad.onscroll=()=>requestAnimationFrame(info);
  const sp=d=>rad.scrollTo({top:Math.max(0,Math.min(N-1,pos()+d))*42,behavior:"smooth"});
  radHalten($("kwL"),-1,rad,N,sp);radHalten($("kwR"),1,rad,N,sp);
  $("lotOk").onclick=()=>{const x=W[pos()];
    if(KT2==="tag")tagSetzen(new Date(x.getFullYear(),x.getMonth(),x.getDate()+(tagWahl().getDay()+6)%7,12));else{kwZu(x);KT2="woche";BOFF["woche"+VKW]=true}
    zu();seitenInhalt()}}
/* Tag am Zahlenrad: die sieben Tage der gewaehlten Woche */
function tagRad(){const T=tageF(),sel=tagWahl(),mo=montag(sel),W=Array.from({length:7},(x,i)=>new Date(mo.getFullYear(),mo.getMonth(),mo.getDate()+i,12)),ix=(sel.getDay()+6)%7;
  const pf=(id,seite,d)=>'<button class="radpf" id="'+id+'" style="'+seite+':4px"><svg viewBox="0 0 24 24" width="22" height="22"><path d="'+d+'" fill="none" stroke="#10131a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
  blatt('<h3>'+HT("Tag")+' · '+HT("KW")+' '+isoKW(mo)+'</h3><div class="radwrap"><div class="rad" id="rad">'+W.map(x=>'<div>'+kurzTag(iso(x))+'</div>').join("")+'</div><div class="radmitte"></div>'+pf("tgL","left","M5 9l7 7 7-7")+pf("tgR","right","M5 15l7-7 7 7")+'</div><div class="kwinfo" id="kwInfo"></div><button class="knopf grau" id="lotOk">Fertig</button>');
  const rad=$("rad"),pos=()=>Math.max(0,Math.min(6,Math.round(rad.scrollTop/42))),
    info=()=>{const k=iso(W[pos()]),a=summe(T[k]?[k]:[]);$("kwInfo").innerHTML=a.n?'<b class="'+fb(a.s)+'">'+vz(a.s)+'</b><small>'+a.n+' Trades</small>':'<b>–</b>'};
  rad.scrollTop=ix*42;radLive(rad);info();rad.onscroll=()=>requestAnimationFrame(info);
  const sp=d=>rad.scrollTo({top:Math.max(0,Math.min(6,pos()+d))*42,behavior:"smooth"});
  radHalten($("tgL"),-1,rad,7,sp);radHalten($("tgR"),1,rad,7,sp);
  $("lotOk").onclick=()=>{tagSetzen(W[pos()]);zu();seitenInhalt()}}
/* Zahlen des gewaehlten Tages direkt unter dem Kalender */
function tagUnten(){const T=tageF(),d=tagWahl(),k=iso(d),a=summe(T[k]?[k]:[]),R=(n,v,c)=>'<div class="brow"><span>'+n+'</span><b'+(c?' class="'+c+'"':'')+'>'+v+'</b></div>';
  return '<div class="tkarte bkarte btag"><div class="tkopf"><span class="tdat">'+d.toLocaleDateString(lok(),{weekday:"long",day:"2-digit",month:"2-digit"})+'</span><b class="'+(a.n?fb(a.s):'')+'">'+(a.n?vz(a.s):'–')+'</b></div>'+
    (a.n?R("Trades",a.n)+R("Gewinnrate",proz(a.g,a.g+a.r))+R("Im Plus",a.g+" · "+vz(a.pos),"plus")+R("Im Minus",a.r+" · "+vz(a.neg),"minus")+'<button class="knopf grau" data-kt="'+k+'">'+HT("Trades ansehen")+'</button>':'<div class="leer">'+HT("Keine Trades an diesem Tag")+'</div>')+'</div>'}
/* Auswahl im Blatt: 12 Monate des gewaehlten Jahres bzw. alle Jahre, je mit Ergebnis */
function zeitWahl(was){const v=zeitStand(),T=tageF(),keys=Object.keys(T).filter(k=>k!=="?"),jetzt=new Date().getFullYear();
  const feld=(wert,name,pre,an)=>{const l=keys.filter(k=>k.startsWith(pre)),a=summe(l);return'<button data-w="'+wert+'" class="'+(an?"an":"")+'"><span>'+name+'</span>'+(a.n?'<b class="'+fb(a.s)+'">'+vz(a.s)+'</b><small>'+a.n+'×</small>':'<b>–</b><small>&nbsp;</small>')+'</button>'};
  let h;if(was==="m")h=Array.from({length:12},(x,i)=>feld(i,monName(i,"short"),v.y+"-"+String(i+1).padStart(2,"0"),i===v.m)).join("");
  else{const js=keys.map(k=>+k.slice(0,4)).concat(jetzt,v.y),von=Math.min(jetzt-2,...js),bis=Math.max(jetzt+1,...js);h=Array.from({length:bis-von+1},(x,i)=>feld(von+i,von+i,String(von+i),von+i===v.y)).join("")}
  blatt('<h3>'+HT(was==="m"?"Monat wählen":"Jahr wählen")+(was==="m"?" · "+v.y:"")+'</h3><div class="zwahl">'+h+'</div><button class="knopf grau" id="lotOk">Schließen</button>');
  $("lotOk").onclick=zu;document.querySelectorAll(".zwahl [data-w]").forEach(e=>e.onclick=()=>{VKW=null;VKM=was==="m"?{y:v.y,m:+e.dataset.w}:{y:+e.dataset.w,m:v.m};zu();seitenInhalt()})}
function berichtHtml(art){const T=tageF(),keys=Object.keys(T).filter(k=>k!=="?").sort(),
  schl=k=>art==="woche"?iso(montag(tagD(k))):art==="monat"?k.slice(0,7):k.slice(0,4),gr={};
  keys.forEach(k=>{(gr[schl(k)]=gr[schl(k)]||[]).push(k)});const jetzt=schl(iso(new Date()));
  if(!keys.length)return'<div class="leer">Noch keine geschlossenen Trades</div>';
  /* Woche: die Wochen des gewaehlten Monats (oder die eine gewaehlte KW); Monat: der gewaehlte Monat; Jahr: das gewaehlte Jahr */
  let kopf="",zeigen=Object.keys(gr);
  {const v=zeitStand(),pre=art==="jahr"?String(v.y):v.y+"-"+String(v.m+1).padStart(2,"0");kopf='<div class="bkal">'+zeitKopf(art)+'</div>';
    zeigen=zeigen.filter(g=>{if(art!=="woche")return g.startsWith(pre);if(VKW)return g===VKW;const mo=tagD(g);return g.startsWith(pre)||iso(new Date(mo.getFullYear(),mo.getMonth(),mo.getDate()+6,12)).startsWith(pre)});
    if(!zeigen.length)return kopf+'<div class="leer">'+HT("Keine Trades in diesem Zeitraum")+'</div>'}
  return kopf+zeigen.sort().reverse().map((g,i)=>{const l=gr[g];let titel,teile;
    if(art==="woche"){const mo=tagD(g),so=new Date(mo.getFullYear(),mo.getMonth(),mo.getDate()+6,12),f=d=>d.toLocaleDateString(lok(),{day:"2-digit",month:"2-digit"});titel=HT("KW")+" "+isoKW(mo)+" · "+f(mo)+" – "+f(so);teile=l.map(k=>[kurzTag(k),summe([k])])}
    else if(art==="monat"){titel=tagD(g+"-01").toLocaleDateString(lok(),{month:"long",year:"numeric"});const w={};l.forEach(k=>{const m=iso(montag(tagD(k)));(w[m]=w[m]||[]).push(k)});teile=Object.keys(w).sort().map(m=>[HT("KW")+" "+isoKW(tagD(m)),summe(w[m])])}
    else{titel=g;const m={};l.forEach(k=>{(m[k.slice(0,7)]=m[k.slice(0,7)]||[]).push(k)});teile=Object.keys(m).sort().map(x=>[tagD(x+"-01").toLocaleDateString(lok(),{month:"long"}),summe(m[x])])}
    const id=art+g;return karte(titel,g===jetzt?"läuft":"abgeschlossen",summe(l),teile,BOFF[id],id).replace('<details class="bauf"'+(BOFF[id]?" open":"")+'><summary>Aufteilung','<details data-bid="'+id+'" class="bauf"'+(BOFF[id]?" open":"")+'><summary>Aufteilung')}).join("")}
/* Kalender wie am PC: Tagesergebnis je Feld, rechts die Wochensumme, Feiertage markiert */
function feiertag(dt){const y=dt.getFullYear(),m=dt.getMonth(),d=dt.getDate(),ost=(()=>{const a=y%19,b=Math.floor(y/100),c=y%100,dd=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),gg=Math.floor((b-f+1)/3),h=(19*a+b-dd-gg+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,mm=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*mm+114)/31),ta=(h+l-7*mm+114)%31+1;return new Date(y,mo-1,ta)})(),
  rel=n=>{const x=new Date(ost.getFullYear(),ost.getMonth(),ost.getDate()+n);return x.getMonth()===m&&x.getDate()===d},
  nteMo=(wt,n)=>{const e=new Date(y,m,1),off=(wt-e.getDay()+7)%7;return d===1+off+(n-1)*7},letzterMo=()=>{const l=new Date(y,m+1,0),off=(l.getDay()-1+7)%7;return d===l.getDate()-off};
  if(m===0&&d===1)return"Neujahr";if(rel(-2))return"Karfreitag";if(rel(0))return"Ostersonntag";if(rel(1))return"Ostermontag";if(m===4&&d===1)return"Tag der Arbeit";if(rel(39))return"Himmelfahrt";if(rel(49))return"Pfingstsonntag";if(rel(50))return"Pfingstmontag";
  if(m===9&&d===3)return"Tag der Einheit";if(m===11&&d===25)return"1. Weihnachtstag";if(m===11&&d===26)return"2. Weihnachtstag";
  if(m===0&&nteMo(1,3))return"US: MLK Day";if(m===1&&nteMo(1,3))return"US: Presidents Day";if(m===4&&letzterMo())return"US: Memorial Day";if(m===5&&d===19)return"US: Juneteenth";if(m===6&&d===4)return"US: Unabhängigkeitstag";if(m===8&&nteMo(1,1))return"US: Labor Day";if(m===10&&nteMo(4,4))return"US: Thanksgiving";
  return""}
function kalHtml(){const T=tageF(),n=new Date();if(!VKM)VKM={y:n.getFullYear(),m:n.getMonth()};
  const y=VKM.y,m=VKM.m,start=montag(new Date(y,m,1,12)),hk=iso(n),pre=y+"-"+String(m+1).padStart(2,"0"),ms=summe(Object.keys(T).filter(k=>k.startsWith(pre))),kurz=x=>(x>0?"+":"")+fmt(x,Math.abs(x)<100?2:0),fest=[];
  let h='<div class="bkal">'+zeitKopf("tag")+
    '<div class="bsum"><span>'+ms.n+' Trades</span><b class="'+fb(ms.s)+'">'+vz(ms.s)+'</b></div><div class="bgrid">';
  for(let i=0;i<7;i++)h+='<div class="bh">'+new Date(2024,0,1+i,12).toLocaleDateString(lok(),{weekday:"short"}).replace(".","")+'</div>';
  h+='<div class="bh kwk" data-kwr="">'+HT("KW")+' ▾</div>';
  for(let w=0;w<6;w++){const wk=[];let zeile="",drin=false;
    for(let i=0;i<7;i++){const dt=new Date(start.getFullYear(),start.getMonth(),start.getDate()+w*7+i,12),k=iso(dt),ink=dt.getMonth()===m,t=ink?T[k]:null,fe=ink?feiertag(dt):"";
      if(ink)drin=true;if(t)wk.push(k);if(fe)fest.push([dt.getDate(),fe]);
      zeile+='<div class="bd'+(ink?"":" aus")+(fe?" fe":"")+(t?(t.s>=0?" gew":" verl"):"")+(k===hk?" heute":"")+(ink&&dt.getDate()===tagWahl().getDate()?" wahl":"")+'"'+(ink?' data-tg="'+dt.getDate()+'"':"")+'><span>'+dt.getDate()+'</span>'+(t?'<b class="'+cls(t.s)+'">'+kurz(t.s)+'</b><small>'+t.n+'×</small>':"")+'</div>'}
    if(!drin)continue;const a=summe(wk);
    h+=zeile+'<div class="bd bw" data-kwr="'+iso(new Date(start.getFullYear(),start.getMonth(),start.getDate()+w*7,12))+'"><span>'+isoKW(new Date(start.getFullYear(),start.getMonth(),start.getDate()+w*7,12))+'</span>'+(wk.length?'<b class="'+fb(a.s)+'">'+kurz(a.s)+'</b><small>'+a.n+'×</small>':"")+'</div>'}
  h+='</div>'+tagUnten()+fest.map(f=>'<div class="bfe"><span>'+f[0]+'.'+(m+1)+'.</span><span>'+f[1]+'</span></div>').join("")+'</div>';return h}
/* Tipp auf einen Kalendertag: Zahlen des Tages und seine Trades */
function tagBlatt(k){const a=summe([k]),l=((D&&D.verlauf)||[]).filter(p=>p.datum===k&&passtF(p)),R=(n,v,c)=>'<div class="reihe"><span>'+n+'</span><b'+(c?' class="'+c+'"':'')+'>'+v+'</b></div>';
  blatt('<h3>'+tagD(k).toLocaleDateString(lok(),{weekday:"long",day:"2-digit",month:"2-digit",year:"numeric"})+'</h3><div class="vdet">'+R("Ergebnis",vz(a.s),fb(a.s))+R("Trades",a.n)+R("Gewinnrate",proz(a.g,a.g+a.r))+R("Verlustrate",proz(a.r,a.g+a.r))+
    l.map(p=>'<div class="reihe tz" data-tz="'+p.id+'"><span>'+(p.uhr||"")+' · '+(p.name||p.sym)+' '+(p.seite==="buy"?"buy":"sell")+' '+lotStrFor(p)+'</span><b class="'+cls(p.pnl)+'">'+vz(p.pnl)+' ›</b></div>').join("")+'</div><button class="knopf grau" id="lotOk">Schließen</button>');
  $("lotOk").onclick=zu;document.querySelectorAll("[data-tz]").forEach(e=>e.onclick=()=>verlaufBlatt(+e.dataset.tz))}
/* Kurven: Kontoentwicklung (Gesamt, 12er-Team, deine Trades) und Gewinn- und Verlustrechnung (kumulativ / taeglich) */
function svgKurve(reihen,labels,balken){const W=Math.max(280,Math.min(500,($("iBody").clientWidth||360)-28)),H=190,L=46,R=8,T=8,B=20,alle=reihen.flatMap(r=>r.w),n=labels.length;
  let lo=Math.min(0,...alle),hi=Math.max(0,...alle);if(hi-lo<1){hi+=1;lo-=1}const pad=(hi-lo)*.08;lo-=pad;hi+=pad;
  const roh=(hi-lo)/4,mag=Math.pow(10,Math.floor(Math.log10(roh))),f=roh/mag,st=(f<1.5?1:f<3?2:f<7?5:10)*mag,Y=v=>T+(hi-v)/(hi-lo)*(H-T-B),X=i=>balken?L+(i+.5)/n*(W-L-R):L+(n<2?0:i/(n-1))*(W-L-R);
  let g="";for(let v=Math.ceil(lo/st)*st;v<=hi;v+=st)g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" class="'+(Math.abs(v)<st/1e3?"null":"")+'"/><text x="'+(L-5)+'" y="'+(Y(v)+3.5)+'" text-anchor="end">'+(Math.round(v)||0).toLocaleString("de-DE")+'</text>';
  if(balken){const bw=Math.max(2,Math.min(30,(W-L-R)/n*.65));g+=reihen[0].w.map((v,i)=>'<rect x="'+(X(i)-bw/2)+'" y="'+Math.min(Y(0),Y(v))+'" width="'+bw+'" height="'+Math.max(1.5,Math.abs(Y(v)-Y(0)))+'" rx="2" fill="'+(v>=0?"#3ddc97":"#ef6a6a")+'"/>').join("")}
  else g+=reihen.map(r=>'<polyline points="'+r.w.map((v,i)=>X(i).toFixed(1)+","+Y(v).toFixed(1)).join(" ")+'" fill="none" stroke="'+r.farbe+'" stroke-width="'+(r.dick||1.6)+'" stroke-linejoin="round"/>').join("");
  let vor=-99;g+=labels.map((l,i)=>{if(!l)return"";const x=Math.min(W-18,Math.max(L+8,X(i)));if(x-vor<46)return"";vor=x;return'<text x="'+x+'" y="'+(H-6)+'" text-anchor="middle">'+l+'</text>'}).join("");
  return '<svg class="bsvg" viewBox="0 0 '+W+' '+H+'">'+g+'</svg>'}
function kurvenHtml(){const T=tageF(),keys=Object.keys(T).filter(k=>k!=="?").sort(),k=D&&D.konto,w=k&&k.waehrung?" "+k.waehrung:"";
  if(!keys.length)return'<div class="leer">Noch keine geschlossenen Trades</div>';
  const tm=x=>tagD(x).toLocaleDateString(lok(),{day:"2-digit",month:"2-digit"}),ges=[0],team=[0],eig=[0];
  keys.forEach(x=>{const t=T[x],n=a=>a[a.length-1];ges.push(n(ges)+t.s);team.push(n(team)+(t.ts||0));eig.push(n(eig)+t.s-(t.ts||0))});
  const A=summe(keys),nur=filtert()?(FI==="team"?["12er-Team KI","#b07cff",team]:["Deine Trades","#4da3ff",eig]):null,zahl=(n,v)=>'<span><i></i>'+n+'<b class="'+fb(v)+'">'+vz(v)+'</b></span>';
  let h='<div class="tkarte bkarte"><div class="tkopf"><span class="tdat">Kontoentwicklung</span><b'+(nur?' class="'+fb(A.s)+'">'+vz(A.s)+w:'>'+(k?fmt(k.balance,2)+w:"–"))+'</b></div>'+
    (nur?svgKurve([{w:[0].concat(keys.map((x,i)=>keys.slice(0,i+1).reduce((a,y)=>a+T[y].s,0))),farbe:nur[1],dick:2.4}],["Start"].concat(keys.map(tm))):
      svgKurve([{w:ges,farbe:"#e8ecf4",dick:2.4},{w:team,farbe:"#b07cff"},{w:eig,farbe:"#4da3ff"}],["Start"].concat(keys.map(tm)))+
    '<div class="bleg">'+zahl("Gesamt",A.s)+zahl("12er-Team KI",A.ts)+zahl("Deine Trades",A.s-A.ts)+'</div>')+'</div>';
  return h}
/* Leistung wie am PC: Kennzahlen, Kompass-Score und Gewinn-/Verlustkurve (kumulativ / taeglich) */
let KT2="tag",DM="pct",PLM="inst";
const seg=(attr,cur,liste)=>'<div class="vseg'+(liste.length===4?" vier":"")+'">'+liste.map(a=>'<button data-'+attr+'="'+a[0]+'" class="'+(cur===a[0]?"an":"")+'">'+a[1]+'</button>').join("")+'</div>';
const trades=()=>((D&&D.verlauf)||[]).filter(t=>typeof t.pnl==="number"&&passtF(t)).slice().sort((a,b)=>a.zeit-b.zeit);
const kopfK=(t,r)=>'<div class="tkopf"><span class="tdat">'+t+'</span>'+(r||"")+'</div>';
const LEER='<div class="leer">Noch keine geschlossenen Trades</div>';
function leistungHtml(){const v=trades(),n=v.length;if(!n)return LEER;const k=D&&D.konto,w=k&&k.waehrung?" "+k.waehrung:"",T=tageF(),keys=Object.keys(T).filter(x=>x!=="?").sort(),A=summe(keys);
  const gew=v.filter(t=>t.pnl>0),verl=v.filter(t=>t.pnl<0),gw=gew.reduce((a,t)=>a+t.pnl,0),gl=-verl.reduce((a,t)=>a+t.pnl,0),netto=gw-gl,wr=gew.length+verl.length?gew.length/(gew.length+verl.length)*100:0,
    pf=gl>0?gw/gl:(gw>0?Infinity:0),aw=gew.length?gw/gew.length:0,al=verl.length?gl/verl.length:0,ratio=al>0?aw/al:(aw>0?Infinity:0);
  let eq=(k&&k.start)||0,peak=eq,dd=0,ddp=0;v.forEach(t=>{eq+=t.pnl;peak=Math.max(peak,eq);const d=peak-eq;if(d>dd)dd=d;if(peak>0&&d/peak*100>ddp)ddp=d/peak*100});
  const gt=keys.filter(x=>T[x].s>0).length,rf=dd>0?netto/dd:(netto>0?Infinity:0),cl=x=>Math.max(0,Math.min(100,x)),fin=x=>isFinite(x)?x:999,zahl=x=>isFinite(x)?fmt(x,2):"∞",
    sc=[["Gewinnrate",cl(wr)],["Max. Drawdown",cl(100-ddp*5)],["Konstanz",cl(keys.length?gt/keys.length*100:0)],["Profitfaktor",cl((fin(pf)-0.5)/2.5*100)],["Ø Gewinn/Verlust",cl(fin(ratio)/3*100)],["Erholung",cl(fin(rf)/3*100)]],
    score=Math.round(sc.reduce((a,x)=>a+x[1],0)/sc.length),kach=(t,w2,c,u)=>'<div class="bkach"><small>'+t+'</small><b'+(c?' class="'+c+'"':'')+'>'+w2+'</b><em>'+u+'</em></div>';
  let h=kurvenHtml()+'<div class="bkacheln">'+kach("Nettogewinn",vz(netto),fb(netto),'<span>Gewinne</span> '+fmt(gw,0)+' · <span>Verluste</span> −'+fmt(gl,0))+kach("Gewinnrate",Math.round(wr)+" %","",gew.length+" / "+(gew.length+verl.length))+
    kach("Profitfaktor",zahl(pf),"","<span>Gewinne geteilt durch Verluste</span>")+kach("Ø Gewinn zu Verlust",zahl(ratio),"",fmt(aw,2)+" / "+fmt(al,2))+'</div>'+
    '<div class="tkarte bkarte">'+kopfK("Kompass-Score",'<b>'+score+'</b>')+sc.map(x=>'<div class="bskala"><span>'+x[0]+'</span><i><u style="width:'+Math.round(x[1])+'%"></u></i><b>'+Math.round(x[1])+'</b></div>'+(x[0]==="Max. Drawdown"?'<div class="bhin"><b class="minus">−'+fmt(ddp,1)+' % · −'+fmt(dd,2)+w+'</b> <span>ab 20 % Rückgang 0 Punkte</span></div>':"")).join("")+'</div>';
  const tm=x=>tagD(x).toLocaleDateString(lok(),{day:"2-digit",month:"2-digit"});let werte,labels;
  if(KUM==="tag"){werte=keys.map(x=>T[x].s);labels=keys.map(tm)}
  else{const drin={};v.forEach(p=>drin[p.datum]=(drin[p.datum]||0)+p.pnl);let s=0;werte=[0];labels=["Start"];
    keys.forEach(x=>{const alt=T[x].s-(drin[x]||0);if(Math.abs(alt)>.005){s+=alt;werte.push(s);labels.push(tm(x))}v.filter(p=>p.datum===x).forEach(p=>{s+=p.pnl;werte.push(s);labels.push(tm(x))})});
    labels=labels.map((l,i)=>i&&l===labels[i-1]?"":l)}
  return h+'<div class="tkarte bkarte">'+seg("kum",KUM,[["kum","Kumulativ"],["tag","Täglich"]])+svgKurve([{w:werte,farbe:A.s>=0?"#3ddc97":"#ef6a6a",dick:2.2}],labels,KUM==="tag")+'</div>'}
/* Daueranalyse wie am PC: Haltedauer je Gruppe, gruen = Gewinn, rot = Verlust */
function dauerHtml(){const T=trades().filter(t=>t.zeit_auf&&t.zeit>=t.zeit_auf);if(!T.length)return LEER;
  const s=HT("Sek"),m=HT("Min"),st=HT("Std"),B=[[0,15,"< 15 "+s],[15,45,"15–45 "+s],[45,60,"45–60 "+s],[60,120,"1–2 "+m],[120,300,"2–5 "+m],[300,600,"5–10 "+m],[600,1800,"10–30 "+m],[1800,3600,"30–60 "+m],[3600,14400,"1–4 "+st],[14400,1e12,"> 4 "+st]].map(b=>({lo:b[0],hi:b[1],l:b[2],w:0,v:0}));
  T.forEach(t=>{const d=t.zeit-t.zeit_auf,b=B.find(b=>d>=b.lo&&d<b.hi);if(t.pnl>0)b.w++;else if(t.pnl<0)b.v++});
  const gew=T.filter(t=>t.pnl>0),ver=T.filter(t=>t.pnl<0),mw=a=>a.length?a.reduce((x,y)=>x+y.pnl,0)/a.length:0,dm=Math.round(T.reduce((x,t)=>x+t.zeit-t.zeit_auf,0)/T.length),z=x=>String(x).padStart(2,"0"),
    fd=(dm>=3600?Math.floor(dm/3600)+":"+z(Math.floor(dm%3600/60)):z(Math.floor(dm/60)))+":"+z(dm%60),pc=DM==="pct",
    val=b=>pc?[b.w/T.length*100,b.v/T.length*100]:(b.w+b.v?[b.w/(b.w+b.v)*100,b.v/(b.w+b.v)*100]:[0,0]),mx=pc?Math.max(10,...B.flatMap(val)):100,R=(a,b,c)=>'<div class="brow"><span>'+a+'</span><b'+(c?' class="'+c+'"':'')+'>'+b+'</b></div>';
  B.forEach(b=>{const l=T.filter(t=>{const d=t.zeit-t.zeit_auf;return d>=b.lo&&d<b.hi});b.n=l.length;b.s=l.reduce((a,t)=>a+t.pnl,0)});
  const genug=B.filter(b=>b.n>=5).sort((a,b)=>b.s-a.s),satz=(t,b)=>'<div class="bklar"><span>'+t+'</span> <b>'+b.l+'</b> · <b class="'+fb(b.s)+'">'+vz(b.s)+'</b> · '+b.n+' Trades</div>';
  const klar=(genug.length&&genug[0].s>0?satz("Am besten:",genug[0]):"")+(genug.length&&genug[genug.length-1].s<0?satz("Am schwächsten:",genug[genug.length-1]):"");
  return'<div class="tkarte bkarte">'+kopfK("Daueranalyse")+klar+R("Durchschnittlicher Gewinn",vz(mw(gew)),"plus")+R("Durchschnittlicher Verlust",vz(mw(ver)),"minus")+R("Durchschnittliche Handelsdauer",fd)+
    seg("dm",DM,[["pct","Anteil der Trades"],["rate","Nach Gewinnrate"]])+
    B.map(b=>{const[g,r]=val(b);return'<div class="bdau"><span>'+b.l+'</span><i><u class="g" style="width:'+(g/mx*100)+'%"></u><u class="r" style="width:'+(r/mx*100)+'%"></u></i><em>'+(b.w+b.v?'<span class="plus">'+Math.round(g)+' %</span> <span class="minus">'+Math.round(r)+' %</span>':"–")+'</em></div>'}).join("")+'</div>'}
/* Gewinn- und Verlustrechnung wie am PC: je Instrument, je Tag, oder Gewinne und Verluste nebeneinander */
function gvHtml(){const v=trades();if(!v.length)return LEER;const T=tageF(),neben=PLM==="neben";let items;
  if(PLM==="tag")items=Object.keys(T).filter(x=>x!=="?").sort().reverse().map(x=>({l:kurzTag(x),p:T[x].s}));
  else{const m={};v.forEach(t=>{const n=t.name||t.sym,o=m[n]||(m[n]={g:0,v:0,p:0});o.p+=t.pnl;if(t.pnl>0)o.g+=t.pnl;else o.v+=t.pnl});items=Object.keys(m).map(n=>Object.assign({l:n},m[n])).sort((a,b)=>b.p-a.p)}
  const mx=Math.max(1,...items.map(o=>neben?Math.max(o.g,-o.v):Math.abs(o.p))),br=x=>(Math.abs(x)/mx*100);
  return'<div class="tkarte bkarte">'+kopfK("Gewinn- und Verlustrechnung")+seg("pl",PLM,[["inst","Von Instrument"],["tag","Nach Tagen"],["neben","Nebeneinander"]])+
    items.map(o=>'<div class="bgv"><div><span>'+o.l+'</span>'+(neben?'<b><span class="plus">'+vz(o.g)+'</span> <span class="minus">'+vz(o.v)+'</span></b>':'<b class="'+fb(o.p)+'">'+vz(o.p)+'</b>')+'</div><i><u class="r" style="width:'+(neben?br(o.v):o.p<0?br(o.p):0)+'%"></u></i><i><u class="g" style="width:'+(neben?br(o.g):o.p>0?br(o.p):0)+'%"></u></i></div>').join("")+'</div>'}
/* Hinweis nach Monatsende: "Dein Monatsbericht ist fertig", bis er angesehen oder weggetippt ist */
const vormonat=()=>{const n=new Date();return iso(new Date(n.getFullYear(),n.getMonth()-1,1,12)).slice(0,7)};
const mbNeu=()=>{const m=vormonat();return S.mbGesehen!==m&&Object.keys((D&&D.tage)||{}).some(k=>k.startsWith(m))?m:""};
function mbHtml(){const m=mbNeu();return m?'<div class="bmonat"><button data-mb="auf"><b>Dein Monatsbericht ist fertig</b><small>'+tagD(m+"-01").toLocaleDateString(lok(),{month:"long",year:"numeric"})+' ›</small></button><button data-mb="zu">✕</button></div>':""}
function mbBind(B){B.querySelectorAll("[data-mb]").forEach(e=>e.onclick=()=>{S.mbGesehen=vormonat();save();if(e.dataset.mb==="auf"){VT="kal";KT2="monat";FI="alle";BOFF["monat"+S.mbGesehen]=true;VKM={y:+S.mbGesehen.slice(0,4),m:+S.mbGesehen.slice(5,7)-1};zeige("info");setTimeout(()=>{const k=document.querySelector('[data-bid="monat'+S.mbGesehen+'"]');if(k)k.closest(".bkarte").scrollIntoView()},0)}else seitenInhalt()})}
/* Beschriftung der Menueknoepfe nie mitten im Wort umbrechen: passt sie nicht (schmales Handy, groessere Schrift, lange Sprache), wird sie kleiner */
function knopfSchrift(){document.querySelectorAll("#iBody .vseg button").forEach(b=>{b.style.fontSize="";b.style.whiteSpace=b.textContent.trim().includes(" ")?"normal":"nowrap";let g=parseFloat(getComputedStyle(b).fontSize);while((b.scrollWidth>b.clientWidth||b.scrollHeight>b.clientHeight)&&g>7.5){g-=.5;b.style.fontSize=g+"px"}})}
function berichtBind(){const B=$("iBody");setTimeout(knopfSchrift,0);
  mbBind(B);
  [["fi",x=>{FI=x}],["ks",x=>{KT2=x}],["dm",x=>{DM=x}],["pl",x=>{PLM=x}]].forEach(([a,f])=>B.querySelectorAll("[data-"+a+"]").forEach(e=>e.onclick=()=>{f(e.getAttribute("data-"+a));seitenInhalt()}));
  B.querySelectorAll("[data-kum]").forEach(e=>e.onclick=()=>{KUM=e.dataset.kum;seitenInhalt()});
  B.querySelectorAll("[data-vt]").forEach(e=>e.onclick=()=>{VT=e.dataset.vt;VKM=null;VKW=null;VTD=null;seitenInhalt();B.scrollTop=0});
  B.querySelectorAll("[data-km]").forEach(e=>e.onclick=()=>{const d=new Date(VKM.y,VKM.m+ +e.dataset.km,1);VKM={y:d.getFullYear(),m:d.getMonth()};seitenInhalt()});
  B.querySelectorAll("[data-zw]").forEach(e=>e.onclick=()=>zeitWahl(e.dataset.zw));
  B.querySelectorAll("[data-heute]").forEach(e=>e.onclick=()=>{VKM=null;VKW=null;VTD=null;seitenInhalt()});
  B.querySelectorAll("[data-tg]").forEach(e=>e.onclick=()=>{VTD=+e.dataset.tg;const y=B.scrollTop;seitenInhalt();B.scrollTop=y});
  B.querySelectorAll("[data-tr]").forEach(e=>e.onclick=tagRad);
  B.querySelectorAll("[data-kwr]").forEach(e=>e.onclick=()=>kwRad(e.dataset.kwr));
  B.querySelectorAll("[data-kws]").forEach(e=>e.onclick=()=>{const m=tagD(VKW);kwZu(new Date(m.getFullYear(),m.getMonth(),m.getDate()+7*e.dataset.kws,12));BOFF["woche"+VKW]=true;seitenInhalt()});
  B.querySelectorAll("[data-kt]").forEach(e=>e.onclick=()=>tagBlatt(e.dataset.kt));
  B.querySelectorAll("details[data-bid]").forEach(e=>e.ontoggle=()=>{BOFF[e.dataset.bid]=e.open})}
function seitenInhalt(){const s=S.seite,k=D&&D.konto;
  if(s==="kurse"){if(KZ.aktiv)return;$("kKonto").textContent="Kurse · "+kName();
    $("kFav").className=S.nurFav?"an":"";$("kFav").textContent=S.nurFav?"★":"☆";
    const alle=Object.keys(Q),ids=kzReihe(alle).filter(x=>!S.nurFav||S.fav.includes(x));
    $("kList").innerHTML=ids.length?'<div class="khint">☆ antippen = Favorit · Zeile lange drücken und ziehen = verschieben · <a href="#" id="kStd" style="color:var(--akz2)">Reihenfolge wie im Hauptprogramm</a></div>'+ids.map(sym=>{const q=Q[sym],d=kd(q.tick),c=q.dir>0?"up":q.dir<0?"dn":"",f=S.fav.includes(sym),t=TG[sym],
        hi=!q.zu&&t&&t.hi!=null?Math.max(t.hi,q.bid):null,lo=!q.zu&&t&&t.lo!=null?Math.min(t.lo,q.bid):null;
      return '<div class="kz" data-sym="'+sym+'"><button class="stern '+(f?"an":"")+'" data-fav="'+sym+'">'+(f?"★":"☆")+'</button><div class="n"><b>'+q.name+'</b><small class="vn">'+marktVoll(sym,"").replace(/ \([^)]*\)$/,"")+'</small><small>'+(q.zu?"":"Spread: "+fmt(q.spread/(q.tick||1),0))+'</small><span class="hl">'+(q.zu?"Markt geschlossen":hi!=null?'Tief '+fmt(lo,d)+' · Hoch '+fmt(hi,d):'Tief / Hoch …')+'</span></div><div class="pr '+c+'">'+(q.zu?"–":fmt(q.bid,d))+'<small>Bid</small></div><div class="pr '+c+'">'+(q.zu?"–":fmt(q.ask,d))+'<small>Ask</small></div></div>'}).join(""):(alle.length&&S.nurFav?'<div class="leer">Noch keine Favoriten – oben ☆ ausschalten und bei einem Markt den Stern antippen.</div>':'<div class="leer">Kurse werden geladen …</div>');
    document.querySelectorAll(".kz").forEach(e=>e.onclick=ev=>{if(Date.now()-KZ.sperre<600)return;S.sym=e.dataset.sym;S.lot=S.lot||{};off=0;pMan=null;CH=null;D=null;OR.preis="";const zz=KVON||"chart";KVON=null;save();zeige(zz);kopf();lade(true)});
    const kst=$("kStd");if(kst)kst.onclick=ev=>{ev.preventDefault();S.reihe=[];save();seitenInhalt()};
    document.querySelectorAll("[data-fav]").forEach(b=>b.onclick=ev=>{ev.stopPropagation();const y=b.dataset.fav,i=S.fav.indexOf(y);if(i<0)S.fav.push(y);else S.fav.splice(i,1);save();seitenInhalt()})}
  else if(s==="handel"){$("hEq").textContent=k?fmt(k.equity,2)+" "+(k.waehrung||"USD"):"–";let P=(D&&D.positionen)||[],O=(D&&D.orders)||[];
    if(DEMO){const px0=(D&&D.markt&&D.markt.preis)||3695;P=[{id:-1,sym:"GC=F",name:"MGC1",seite:"buy",einheiten:200,einstieg:px0-4.2,sl:px0-12.2,tp:px0+11.8,tick:0.1,pnl:84.0,trail_t:50},{id:-2,sym:"GC=F",name:"MGC1",seite:"sell",einheiten:100,einstieg:px0+3.1,sl:px0+9.1,tp:px0-8.9,tick:0.1,pnl:-31.0}];O=[{id:-3,sym:"GC=F",name:"MGC1",seite:"buy",typ:"limit",einheiten:100,preis:px0-6}]}
    const R=(a,b)=>'<div class="reihe"><span>'+a+'</span><span>'+b+'</span></div>';
    let h=(DEMO?'<div class="info" style="margin:8px 12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:180px"><b>Probe-Ansicht</b> · erfundene Positionen, kein echter Trade, dein Konto bleibt unverändert.</span><button id="demoAus" class="mini">Beenden</button></div>':"")+ordHtml();
    let hV="",hL="",hO="";const accH=k?'<div class="abschn abk'+(S.kdOpen?" offen":"")+'" id="kdTog">Kontodaten</div><div id="kdBox"'+(S.kdOpen?"":" hidden")+">"+R("Kontostand",fmt(k.balance,2))+R("Equity",fmt(k.equity,2))+R("Margin",fmt(k.margin,2))+R("Freie Margin",fmt(k.frei,2))+R("Margin-Level (%)",k.level==null?"–":fmt(k.level,0))+"</div>":"";
    if(P.length){const nb=P.filter(p=>p.seite==="buy").length,ns=P.length-nb;if(VW.sc==="buy"&&!nb||VW.sc==="sell"&&!ns)VW.sc="alle";
      hV+='<div class="abschn">Positionen verwalten</div><div class="verw"><div class="vz sc"><button data-sc="alle" class="'+(VW.sc==="alle"?"an":"")+'">Alle ('+P.length+')</button><button data-sc="buy" class="'+(VW.sc==="buy"?"an":"")+'" '+(nb?"":"disabled")+'>Longs ('+nb+')</button><button data-sc="sell" class="'+(VW.sc==="sell"?"an":"")+'" '+(ns?"":"disabled")+'>Shorts ('+ns+')</button></div>'+
        '<div class="vz vg'+(O.length?' mitO':'')+'"><button data-va="be" class="gruen'+kbK("be",P)+'">Break-Even</button>'+(O.length?'<button data-va="ordweg" class="grau2">Orders löschen</button>':'')+'<button data-va="50" class="'+kbK("p50",P)+'">50 % schließen</button><button data-va="25" class="'+kbK("p25",P)+'">25 % schließen</button><button data-va="75" class="'+kbK("p75",P)+'">75 % schließen</button><button data-va="close" class="rot">Alle schließen</button><button data-va="tr" class="lila'+(P.some(p=>p.trail_t>0)?' an kblink':'')+'">Trailing Stop</button><input id="trT" type="text" readonly inputmode="none" value="'+(S.trail||50)+'"><button data-va="tr0" class="trAus">Aus</button></div>'+
        '<div class="vh">Gilt für die gewählten Positionen. Trailing gilt für alle Positionen des jeweiligen Marktes. Eine Position antippen = nur diese verwalten.</div></div>'}
    const pSum=Math.round(P.reduce((x,p)=>x+(+p.pnl||0),0)*100)/100;
    hL+='<div class="abschn" style="display:flex;align-items:center;gap:10px"><span>Positionen ('+P.length+')</span>'+(P.length?'<b class="'+cls(pSum)+'" style="margin-left:auto">'+(pSum>0?"+":"")+fmt(pSum,2)+'</b><button id="alleZu" class="mini" style="float:none">Alle schließen</button>':'')+'</div>';
    hL+=P.length?P.map(p=>{const d=kd(p.tick||0.01);return '<div class="zeile"><div class="l" data-pb="'+p.id+'"><b>'+(p.name||p.sym)+', <span class="'+(p.seite==="buy"?"plus":"minus")+'">'+(p.seite==="buy"?"buy":"sell")+' '+lotStrFor(p)+'</span></b><small>'+fmt(p.einstieg,d)+(p.sl?' · SL '+fmt(p.sl,d):'')+(p.tp?' · TP '+fmt(p.tp,d):'')+(p.trail_t?' · Trailing '+p.trail_t:'')+'</small></div><div class="p '+cls(p.pnl)+'">'+fmt(p.pnl,2)+'</div><button data-zu="'+p.id+'">✕</button></div>'}).join(""):'<div class="leer">Keine offenen Positionen</div>';
    if(O.length){hO+='<div class="abschn">Aufträge ('+O.length+')</div>'+O.map(o=>'<div class="zeile"><div class="l"><b>'+(o.name||o.sym)+', <span class="'+(o.seite==="buy"?"plus":"minus")+'">'+(o.seite==="buy"?"buy":"sell")+' '+(o.typ==="markt_wartet"?"markt":o.typ)+'</span></b><small>'+lotStrFor(o)+(o.preis!=null?' bei '+fmt(o.preis,kd(0.01)):'')+'</small></div><button data-st="'+o.id+'">✕</button></div>').join("")}
    if(document.activeElement&&["trT","oPreis","oTp","oSl"].includes(document.activeElement.id))return;if(Wi.aktiv)return;   // beim Tippen der Ticks nicht neu zeichnen
    h+=hL+hV+hO+accH;
    h+=DEMO?"":'<div class="vh" style="text-align:center;margin:14px 0"><button id="demoEin" class="mini">Probe-Trade ansehen (nur Anzeige)</button></div>';
    $("hBody").innerHTML=h;
    const kt=$("kdTog");if(kt)kt.onclick=()=>{S.kdOpen=!S.kdOpen;save();kt.classList.toggle("offen");$("kdBox").hidden=!S.kdOpen};
    const de=$("demoEin");if(de)de.onclick=()=>{DEMO=true;seitenInhalt()};const da=$("demoAus");if(da)da.onclick=()=>{DEMO=false;seitenInhalt()};
    const az=$("alleZu");if(az)az.onclick=()=>{if(confirm("Alle offenen Positionen schließen?"))senden("/konto-closeall",{symbol:""})};
    document.querySelectorAll("[data-zu]").forEach(b=>b.onclick=()=>{if(confirm("Diese Position schließen?"))senden("/konto-close",{id:+b.dataset.zu})});
    document.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{if(confirm("Auftrag löschen?"))senden("/konto-storno",{id:+b.dataset.st})});
    ordBind();
    document.querySelectorAll("[data-sc]").forEach(b=>b.onclick=()=>{VW.sc=b.dataset.sc;seitenInhalt()});
    document.querySelectorAll(".verw [data-va]").forEach(b=>b.onclick=()=>b.dataset.va==="ordweg"?serie("/konto-storno",O,o=>({id:o.id}),n=>n+" Auftrag/Aufträge gelöscht."):aktion(b.dataset.va==="trtog"?(P.some(p=>p.trail_t>0)?"tr0":"tr"):b.dataset.va,P.filter(p=>VW.sc==="alle"||p.seite===VW.sc),VW.sc==="alle"?"alle Positionen":VW.sc==="buy"?"alle Longs":"alle Shorts"));
    const tt=$("trT");if(tt)tt.onclick=()=>zahlRad("Trailing Stop (Ticks)",parseFloat(tt.value)||50,v=>{S.trail=v;save()});
    document.querySelectorAll("[data-pb]").forEach(e=>e.onclick=()=>{if(Wi.nein){Wi.nein=false;return}posBlatt(+e.dataset.pb)});
    document.querySelectorAll(".zeile:has([data-pb])").forEach(row=>{const id=+row.querySelector("[data-pb]").dataset.pb;row.classList.add("wi");
      let x0=null,y0=0,dx=0,wag=false;
      row.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;x0=e.clientX;y0=e.clientY;dx=0;wag=false});
      row.addEventListener("pointermove",e=>{if(x0==null)return;const mx=e.clientX-x0,my=e.clientY-y0;
        if(!wag){if(Math.abs(mx)>10&&Math.abs(mx)>Math.abs(my)*1.6&&mx<0){wag=true;Wi.aktiv=true;try{row.setPointerCapture(e.pointerId)}catch(x){}}else{if(Math.abs(my)>12)x0=null;return}}
        dx=Math.max(-170,Math.min(0,mx));row.style.transition="none";row.style.transform="translateX("+dx+"px)";row.classList.toggle("bereit",dx<-105)});
      const ende=()=>{if(x0==null)return;const ok=wag&&dx<-105;x0=null;row.style.transition="transform .2s";row.style.transform="";row.classList.remove("bereit");
        if(wag){Wi.nein=true;setTimeout(()=>{Wi.nein=false},400)}
        setTimeout(()=>{Wi.aktiv=false},300);
        if(ok){const p=((D&&D.positionen)||[]).find(q=>q.id===id);if(p)aktion("close",[p],(p.name||p.sym)+" "+(p.seite==="buy"?"Buy":"Sell")+" "+lotStrFor(p))}};
      row.addEventListener("pointerup",ende);row.addEventListener("pointercancel",ende)})}
  else if(s==="verlauf"){const V=(D&&D.verlauf)||[],A=D&&D.tage?summe(Object.keys(D.tage)):null,st=D&&D.statistik&&(A?{gesamt:Math.round(A.s*100)/100,heute:D.statistik.heute,trades:A.n,gewinnrate:A.g+A.r?Math.round(A.g/(A.g+A.r)*100):0}:D.statistik);
    let h=st?'<div class="vsum"><div class="reihe"><span>Gewinn gesamt</span><b class="'+cls(st.gesamt)+'">'+fmt(st.gesamt,2)+'</b></div><div class="reihe"><span>Heute</span><b class="'+cls(st.heute)+'">'+fmt(st.heute,2)+'</b></div><div class="reihe"><span>Trades · Gewinnrate</span><span>'+st.trades+' · '+st.gewinnrate+' %</span></div><div class="reihe"><span>Kontostand</span><span>'+(k?fmt(k.balance,2):"–")+'</span></div></div>':"";
    const zl=p=>{const d=kd(p.tick||0.01);return '<div class="zeile vh2" data-vh="'+p.id+'"><div class="l"><b>'+(p.name||p.sym)+', <span class="'+(p.seite==="buy"?"plus":"minus")+'">'+(p.seite==="buy"?"buy":"sell")+' '+lotStrFor(p)+'</span></b><small>'+fmt(p.einstieg,d)+' → '+fmt(p.ausstieg,d)+(p.grund?' · '+p.grund:'')+'</small></div><div style="text-align:right"><div class="p '+cls(p.pnl)+'">'+fmt(p.pnl,2)+'</div><small style="color:#7d879c;font-size:11px">'+(p.uhr||"")+'</small></div></div>'};
    /* je Tag eine Karte: Ergebnis, Trefferquote, Anzahl Trades, im Plus / im Minus / bei null (wie im Hauptprogramm) */
    const vomTeam=p=>String(p.quelle||"").indexOf("Agent")===0||String(p.quelle||"").indexOf("Golden DAL")>=0;
    const sumG=l=>l.reduce((x,p)=>x+Math.max(p.pnl,0),0),sumV=l=>l.reduce((x,p)=>x+Math.min(p.pnl,0),0),plusF=x=>(x>0?'+':'')+fmt(x,2);
    const teilZ=(nm,l)=>{const n=l.length,s=Math.round(l.reduce((x,p)=>x+p.pnl,0)*100)/100,g=l.filter(p=>p.pnl>0).length;return '<div class="tteil"><span>'+nm+'</span><span>'+n+' Trades</span><span>'+(n?Math.round(g/n*100)+' %':'–')+'</span><b class="'+(n?cls(s):'')+'">'+(n?(s>0?'+':'')+fmt(s,2):'–')+'</b></div>'+(n?'<div class="tgv"><span class="plus">'+HT("Im Plus")+' '+g+' · '+plusF(sumG(l))+'</span><span class="minus">'+HT("Im Minus")+' '+l.filter(p=>p.pnl<0).length+' · '+plusF(sumV(l))+'</span></div>':'')};
    h=mbHtml()+h;
    const tage=[],mp={};V.slice(0,300).forEach(p=>{const d=p.datum||"?";if(!mp[d]){mp[d]=[];tage.push(d)}mp[d].push(p)});
    h+=tage.length?tage.map(d=>{const l=mp[d],n=l.length,s=Math.round(l.reduce((x,p)=>x+p.pnl,0)*100)/100,g=l.filter(p=>p.pnl>0).length,r=l.filter(p=>p.pnl<0).length,z=n-g-r,q=g+r?Math.round(g/(g+r)*100):null,
      dt=d==="?"?"?":new Date(d+"T12:00").toLocaleDateString(HLANG.get()==="de"?"de-DE":undefined,{weekday:"short",day:"2-digit",month:"2-digit"});
      return '<div class="tkarte klein"><span class="tdat">'+dt+'</span><span class="tq"><span>Trefferquote</span> '+(q==null?'–':q+' %')+'</span><b class="'+cls(s)+'">'+(s>0?"+":"")+fmt(s,2)+(k&&k.waehrung?" "+k.waehrung:"")+'</b></div>'+l.map(zl).join("")}).join(""):'<div class="leer">Noch keine geschlossenen Trades</div>';
    $("vBody").innerHTML=h;document.querySelectorAll("[data-vh]").forEach(e=>e.onclick=()=>verlaufBlatt(+e.dataset.vh));mbBind($("vBody"))}
  else if(s==="info"){const kal=()=>seg("ks",KT2,[["tag","Tag"],["woche","Woche"],["monat","Monat"],["jahr","Jahr"]])+(KT2==="tag"?kalHtml():berichtHtml(KT2));
    $("iBody").innerHTML=mbHtml()+seg("fi",FI,[["alle","Alle"],["team","12er-Team KI"],["ich","Meine"]])+'<div class="vseg haupt">'+[["kal","Kalender"],["leist","Leistung"],["dauer","Daueranalyse"],["gv","Gewinn/Verlust"]].map(a=>'<button data-vt="'+a[0]+'" class="'+(VT===a[0]?"an":"")+'">'+a[1]+'</button>').join("")+'</div>'+(VT==="kal"?kal():VT==="dauer"?dauerHtml():VT==="gv"?gvHtml():leistungHtml());berichtBind()}
  else if(s==="einst"){$("eBody").innerHTML='<div class="eins"><span>Sprache</span><select id="langSel" class="kopf">'+HLANG.list.map(x=>'<option value="'+x[0]+'"'+(HLANG.get()===x[0]?" selected":"")+'>'+x[1]+'</option>').join("")+'</select></div><div class="abschn">Konto</div><div class="eins"><span>Angezeigtes Konto</span><div class="sw" id="kontoSw2"><button data-k="regel" class="'+(S.k==="regel"?"an":"")+'">12er-Team</button><button data-k="haupt" class="'+(S.k==="haupt"?"an":"")+'">Haupt</button><button data-k="gast" class="'+(S.k==="gast"?"an":"")+'">Gast</button></div></div><div class="eins"><span>Stop-Loss abwählbar<small>Aus: Haken bleibt fest. Hinweis: Der Server verlangt trotzdem einen Stop-Loss.</small></span><div class="sw an2" data-n="slFrei"><button data-v="1" class="'+(S.an.slFrei?"an":"")+'">An</button><button data-v="0" class="'+(S.an.slFrei?"":"an")+'">Aus</button></div></div><div class="abschn">Linien im Chart (Hoch / Tief)</div>'+[["aus","Alle Linien"],["tageshoch","Tageshoch (Vortag)"],["tagestief","Tagestief (Vortag)"],["wochenhoch","Wochenhoch (Vorwoche)"],["wochentief","Wochentief (Vorwoche)"],["monatshoch","Monatshoch (Vormonat)"],["monatstief","Monatstief (Vormonat)"],["lauf","Laufende Woche und laufender Monat"],["fremd","Niveaus des anderen Marktes (Spot ↔ Futures)"]].map(a=>{const an=a[0]==="aus"?!S.niv.aus:!!S.niv[a[0]];return '<div class="eins"><span>'+a[1]+'</span><div class="sw nv" data-n="'+a[0]+'"><button data-v="1" class="'+(an?"an":"")+'">An</button><button data-v="0" class="'+(an?"":"an")+'">Aus</button></div></div>'}).join("")+'<div class="abschn">Im Chart anzeigen</div><div class="eins"><span>Wolke berechnet mit<small>ALMA = Golden ALMA (Haupteinstellung), EMA = Golden EMA; gilt auch für das Wolken-Signal</small></span><div class="sw maW"><button data-v="alma" class="'+(S.ma==="alma"?"an":"")+'">ALMA</button><button data-v="ema" class="'+(S.ma==="ema"?"an":"")+'">EMA</button></div></div><div class="eins"><span>Golden DAL<small>Dreiecke im Chart: Aus, nur wenn die Wolke 9/21 passt, oder immer</small></span><div class="sw dalW">'+[[0,"Aus"],[1,"Mit Wolke"],[2,"Immer"]].map(a=>'<button data-v="'+a[0]+'" class="'+((S.an.dal|0)===a[0]?"an":"")+'">'+a[1]+'</button>').join("")+'</div></div>'+[["wolke","Wolke 9/21","grün / rot, wie im Hauptprogramm"],["zonen","Zonen (Support / Resistance)","30- und 60-Minuten-Zonen aus TradingView, wie im Hauptprogramm"],["z4","4-Stunden-Zonen","Support / Resistance aus TradingView"],["vwap","Tages-VWAP","Linie grün / rot nach Kurs, dazu Marke an der Preisskala"],["band","Band 100/200","grün / rot, zeigt Kurs über oder unter VWAP"],["sess","Sessions (alle)","Kästen Hoch bis Tief, deutsche Zeit, bis 1 Std"],["asia","Asia","01:00 – 09:00 Uhr"],["london","London","09:00 – 14:00 Uhr"],["ny","New York","14:00 – 23:00 Uhr"],["gitP","Preislinien","waagerechte Gitterlinien, dezent"],["gitZ","Zeitlinien","senkrechte Gitterlinien, dezent"],["rot","Rote 14:30-Linie","US-Börsenbeginn, in jedem Zeitrahmen unter 1 Tag, blinkt 3 Minuten"],["amp","Trend-Ampel","Pille oben neben dem Zeitrahmen: wie viele Zeitrahmen grün oder rot sind, antippen zeigt alle"],["blink","Blinken der Zeitlinien","neue 15-Min-, 30-Min-, Stunden- und 4-Std-Marke blinkt je nach Zeitrahmen, wie am großen Bildschirm"]].map(a=>'<div class="eins"><span>'+a[1]+'<small>'+a[2]+'</small></span><div class="sw an2" data-n="'+a[0]+'"><button data-v="1" class="'+(S.an[a[0]]?"an":"")+'">An</button><button data-v="0" class="'+(S.an[a[0]]?"":"an")+'">Aus</button></div></div>').join("")+sessZeitenHtml()+toeneHtml()+'<div class="abschn">Hinweise im Chart</div>'+[["wAnz","Wolken-Anzeige","in welcher Wolke der Chart gerade steht (grün / rot)"],["scalp","Scalp-Signale (KAUF / VERKAUF)","Schilder im Chart unter bzw. über der Kerze, wie im Hauptprogramm"],["lvl","Gold-Level 25 / 50 / 75","bei Gold (Spot und Mikro): feste Linien bei jedem 25er-Preis, 100er am kräftigsten, mit Zahlen an der Preisskala"],["ema","EMA 100 / 200","dicke Linien im Chart (hellblau 200, blau 100) mit den Zahlen an der Preisskala"],["uhr","Uhrzeit und Kerzen-Countdown","unten rechts: aktuelle Uhrzeit, darüber die Zeit bis die Kerze endet"],["marken","Marken-Meldungen","100er-Marke bei Gold, Hoch/Tief von Vortag, Woche und Monat, bei Bitcoin und Silber ihre Marken"],["kerze","Kerzen-Erinnerung","kurz vor einer neuen 15-Min-, 30-Min-, 1-Std- oder 4-Std-Kerze mit Countdown, dazu Rote Linie 14:30 und 18:30"]].map(a=>'<div class="eins"><span>'+a[1]+'<small>'+a[2]+'</small></span><div class="sw an2" data-n="'+a[0]+'"><button data-v="1" class="'+(S.an[a[0]]?"an":"")+'">An</button><button data-v="0" class="'+(S.an[a[0]]?"":"an")+'">Aus</button></div></div>').join("")+'<div class="abschn">Signale</div><div class="eins"><span>Wolken-Signal „Trades schließen“<small>Warnfenster mit Ton, wenn die Wolke gegen deine offene Position dreht (im angezeigten Zeitrahmen, Seite muss offen sein)</small></span><div class="sw an2" data-n="wsig"><button data-v="1" class="'+(S.an.wsig?"an":"")+'">An</button><button data-v="0" class="'+(S.an.wsig?"":"an")+'">Aus</button></div></div>'+'<div class="eins"><span>Vollbild<small>Auf dem iPhone: Seite im Safari-Menü „Zum Home-Bildschirm“ – dann ohne Leisten</small></span><button class="mini" style="float:none" id="fsEin">Chart-Vollbild</button></div>'+designHtml()+'<div class="abschn">Kerzenfarben</div><div class="eins"><span>Steigend<small>eigene Farbe</small></span><input type="color" id="cfU" value="'+S.farbe.u.toLowerCase()+'"></div><div class="eins"><span>Fallend<small>eigene Farbe</small></span><input type="color" id="cfD" value="'+S.farbe.d.toLowerCase()+'"></div><div id="cfListe">'+FARBEN.map((f,i)=>[f,i]).filter(x=>cfZeig(x[1])).map(([f,i])=>'<div class="cf" data-i="'+i+'"><span class="sw2" style="background:'+f[1]+'"></span><span class="sw2" style="background:'+f[2]+';border:1px solid #4a5468"></span><span class="cn">'+f[0]+'</span>'+(S.farbe.u.toLowerCase()===f[1].toLowerCase()&&S.farbe.d.toLowerCase()===f[2].toLowerCase()?'<span class="plus">✓</span>':'')+'</div>').join("")+'</div>'+'<div class="abschn">Hinweis</div><div class="eins"><span>Demokonto, Spielgeld<small>Handy darf nur ansehen, Sell/Buy, Positionen schließen sowie SL/TP verschieben.</small></span></div>';
    $("langSel").onchange=e=>HLANG.set(e.target.value);
    document.querySelectorAll(".tonSw").forEach(e=>e.querySelectorAll("button").forEach(b=>b.onclick=()=>{const an=b.dataset.v==="1",a=e.dataset.a;if(a==="alle")S.ton.alle=an?1:0;else S.ton[a].an=an?1:0;save();seitenInhalt();if(an&&a!=="alle")au()}));
    document.querySelectorAll(".tonVol").forEach(e=>{e.oninput=()=>{S.ton[e.dataset.a].vol=+e.value;e.nextElementSibling.textContent=e.value+" %"};e.onchange=()=>{save()}});
    const td=$("tonDauer");if(td)td.onchange=()=>{S.ton.lang.dauer=+td.value;save()};
    document.querySelectorAll(".tonP").forEach(b=>b.onclick=()=>{const p=b.dataset.p;({k1:()=>tonKurz(true),k0:()=>tonKurz(false),l1:()=>tonGlocke(true),l0:()=>tonGlocke(false),w1:()=>tonWolke(true),w0:()=>tonWolke(false),z:()=>tonZu()})[p]()});
    const cfNeu=()=>{save();seitenInhalt()};
    document.querySelectorAll("[data-sz]").forEach(e=>e.onchange=()=>{const m=/^(\d\d):(\d\d)$/.exec(e.value);if(!m)return;const k=e.dataset.sz,s=SES.find(x=>x.k===k),cur=sesZeit(s).slice();cur[+e.dataset.i]=+m[1]*60+ +m[2];if(cur[0]===cur[1])return;S.sz=S.sz||{};S.sz[k]=cur;save();draw()});
    const szs=$("szStd");if(szs)szs.onclick=()=>{S.sz={};save();seitenInhalt();draw()};
    const cm=$("cfMehr");if(cm)cm.onclick=()=>{S.cfMehr=!S.cfMehr;save();seitenInhalt()};
    const tm=$("thMehr");if(tm)tm.onclick=()=>{S.thMehr=!S.thMehr;save();seitenInhalt()};
    document.querySelectorAll("#thListe .th").forEach(e=>e.onclick=()=>{S.th=e.dataset.t;save();themaAnw();seitenInhalt()});
    document.querySelectorAll(".sn button").forEach(b=>b.onclick=()=>{S.ruhig[S.th]=b.dataset.v==="1"?0:1;save();themaAnw();seitenInhalt();draw()});
    document.querySelectorAll(".nv").forEach(e=>e.querySelectorAll("button").forEach(b=>b.onclick=()=>{const an=b.dataset.v==="1",k=e.dataset.n;if(k==="aus")S.niv.aus=an?0:1;else S.niv[k]=an?1:0;save();seitenInhalt();nivKnopf()}));
    document.querySelectorAll(".dalW button").forEach(b=>b.onclick=()=>{S.an.dal=+b.dataset.v;save();seitenInhalt();draw()});
    document.querySelectorAll(".maW button").forEach(b=>b.onclick=()=>{if(S.ma===b.dataset.v)return;S.ma=b.dataset.v;save();CH=null;WS.sig=null;seitenInhalt();lade(true)});
    document.querySelectorAll(".an2").forEach(e=>e.querySelectorAll("button").forEach(b=>b.onclick=()=>{S.an[e.dataset.n]=b.dataset.v==="1"?1:0;save();seitenInhalt();draw();try{wolkeZeigen()}catch(x){}}));
    $("fsEin").onclick=()=>{zeige("chart");vollbild(true)};
    $("cfU").onchange=e=>{S.farbe={u:e.target.value,d:S.farbe.d};cfNeu()};$("cfD").onchange=e=>{S.farbe={u:S.farbe.u,d:e.target.value};cfNeu()};
    document.querySelectorAll(".cf:not(.th)").forEach(e=>e.onclick=()=>{const f=FARBEN[+e.dataset.i];S.farbe={u:f[1],d:f[2]};cfNeu()});
    document.querySelectorAll("#kontoSw2 button").forEach(b=>b.onclick=()=>{if(S.k===b.dataset.k)return;S.k=b.dataset.k;save();setKontoCookie(S.k);D=null;kopf();seitenInhalt();lade(true)});eGruppen()}}
/* Einstellungen in aufklappbare Gruppen: Ueberschrift antippen = auf/zu, der Zustand bleibt gespeichert (Standard: nur Konto offen) */
function eGruppen(){const body=$("eBody");if(!body)return;const kids=[...body.children];let n=-1,cur=null;S.eOpen=S.eOpen||[0];
  kids.forEach(c=>{if(c.classList.contains("abschn")){n++;const open=S.eOpen.includes(n);c.classList.add("abk");c.classList.toggle("offen",open);c.dataset.g=n;cur=document.createElement("div");cur.className="egr";cur.hidden=!open;body.insertBefore(cur,c.nextSibling)}else if(cur)cur.appendChild(c)});
  body.querySelectorAll(".abk").forEach(h=>h.onclick=()=>{const g=+h.dataset.g,i=S.eOpen.indexOf(g);if(i<0)S.eOpen.push(g);else S.eOpen.splice(i,1);save();h.classList.toggle("offen");h.nextElementSibling.hidden=!h.nextElementSibling.hidden})}

/* ---------- Kurse: Favoriten-Filter und Verschieben per langem Druck ---------- */
$("kFav").onclick=()=>{S.nurFav=!S.nurFav;save();seitenInhalt()};
{const L=$("kList");let tm=null,st=null,z=null;
  const ende=()=>{clearTimeout(tm);tm=null;st=null;if(z){z.row.classList.remove("zieh");z.row.style.transform="";L.querySelectorAll(".ob,.unt").forEach(e=>e.classList.remove("ob","unt"));z=null}KZ.aktiv=false};
  L.addEventListener("pointerdown",e=>{const row=e.target.closest(".kz");if(!row||e.target.closest("[data-fav]"))return;st={x:e.clientX,y:e.clientY,row:row,id:e.pointerId};
    KZ.aktiv=true;clearTimeout(KZ.sich);KZ.sich=setTimeout(()=>{if(!z)KZ.aktiv=false},6000);   // solange die Zeile gedrueckt ist, wird die Liste nicht neu gezeichnet (sonst verschwindet sie unter dem Finger)
    clearTimeout(tm);tm=setTimeout(()=>{if(!st)return;z={row:st.row,y0:st.y,ziel:null,vor:true};try{L.setPointerCapture(st.id)}catch(x){}KZ.aktiv=true;KZ.sperre=Date.now();z.row.classList.add("zieh");try{navigator.vibrate&&navigator.vibrate(18)}catch(x){}},450)});
  L.addEventListener("pointermove",e=>{if(z){const dy=e.clientY-z.y0;z.row.style.transform="translateY("+dy+"px)";
      const andere=[...L.querySelectorAll(".kz")].filter(r=>r!==z.row);L.querySelectorAll(".ob,.unt").forEach(x=>x.classList.remove("ob","unt"));z.ziel=null;
      for(const r of andere){const b=r.getBoundingClientRect();if(e.clientY<b.top+b.height/2){z.ziel=r;z.vor=true;r.classList.add("ob");break}}
      if(!z.ziel&&andere.length){z.ziel=andere[andere.length-1];z.vor=false;z.ziel.classList.add("unt")}
      KZ.sperre=Date.now();return}
    if(st&&Math.hypot(e.clientX-st.x,e.clientY-st.y)>8){clearTimeout(tm);st=null;KZ.aktiv=false}});
  L.addEventListener("touchmove",e=>{if(z)e.preventDefault()},{passive:false});
  L.addEventListener("pointerup",()=>{if(z){const reihe=[...L.querySelectorAll(".kz")].map(r=>r.dataset.sym).filter(x=>x!==z.row.dataset.sym),me=z.row.dataset.sym;
      if(z.ziel){const i=reihe.indexOf(z.ziel.dataset.sym);reihe.splice(z.vor?i:i+1,0,me)}else reihe.push(me);
      Object.keys(Q).forEach(x=>{if(!reihe.includes(x))reihe.push(x)});S.reihe=reihe;save();KZ.sperre=Date.now();ende();seitenInhalt();return}ende()});
  L.addEventListener("pointercancel",ende);L.addEventListener("contextmenu",e=>e.preventDefault())}

/* ---------- Wolken-Signal: Trades schliessen (Wolke 9/21 dreht gegen deine Position, in der angezeigten Zeitebene) ---------- */
const WS={gemeldet:new Set(),sig:null,zu:null};
const tfSek=tf=>{const m=/^(\d+)([smhdw])$/.exec(String(tf));return m?(+m[1])*({s:1,m:60,h:3600,d:86400,w:604800})[m[2]]:0};
const wEl=document.createElement("div");wEl.id="wSig";
wEl.innerHTML='<div class="o"><div><div class="k">Signal</div><div class="t" id="wT"></div></div><button class="z" id="wZ">✕</button></div><div class="x" id="wX"></div><button class="b" id="wB">Trades schließen</button>';
document.body.appendChild(wEl);
$("wZ").onclick=()=>{WS.zu=WS.sig&&WS.sig.key;wolkeZeigen()};
$("wB").onclick=async()=>{const s=WS.sig;if(!s)return;WS.zu=s.key;wolkeZeigen();const L=((D&&D.positionen)||[]).filter(p=>s.ids.includes(p.id));await serie("/konto-close",L,p=>({id:p.id}),n=>n+" Position(en) geschlossen.")};
function wolkeErkennen(){if(!S.an.wsig||!CH||!CH.bars||!CH.ind)return;const per=tfSek(S.tf),A=CH.bars,a=CH.ind.e9,b=CH.ind.e21;if(!per||!a||!b)return;
  for(const c of [A.length-2,A.length-3]){if(c<1||a[c]==null||b[c]==null||a[c-1]==null||b[c-1]==null)continue;
    const gruen=a[c]>b[c];if(gruen===(a[c-1]>b[c-1]))continue;
    if(Date.now()-(A[c][0]+per)*1000>150000)continue;
    const key=S.sym+"|"+S.tf+"|"+A[c][0];if(WS.gemeldet.has(key))continue;
    const gegen=((D&&D.positionen)||[]).filter(p=>p.sym===S.sym&&((p.seite==="buy")===!gruen)).map(p=>p.id);if(!gegen.length)continue;
    WS.gemeldet.add(key);WS.sig={key:key,sym:S.sym,tf:S.tf,gruen:gruen,ids:gegen,t:Date.now()};WS.ton=false;return}}
/* ---------- Toene (genau wie am PC): kurzer Piep, lange Glocke, Wolken-Wechsel, Warnton ---------- */
let AU=null;
function au(){try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;AU=AU||new AC();if(AU.state!=="running"&&AU.resume)AU.resume();return AU.state==="running"?AU:null}catch(x){return null}}
["pointerdown","touchend","keydown"].forEach(e=>document.addEventListener(e,()=>{au()},{passive:true}));
const tonV=a=>Math.max(0,Math.min(100,+S.ton[a].vol||0))/50;   // 50 % = Grundlautstaerke wie am PC
const tonAn=a=>!!S.ton.alle&&!!S.ton[a].an;
const KKLANG={lang:{auf:[523.25,783.99],ab:[392,261.63]},kurz:{auf:[523.25,659.25,783.99,1046.5],ab:[783.99,622.25,466.16,349.23]}};
let KURZ_BIS=0,GL_RUN=null,GL_T=0;
function tonKurz(buy){const c=au();if(!c)return false;const gk=Math.max(.0001,.08*tonV("kurz")),ab=Math.max(c.currentTime+.02,KURZ_BIS+.45);KURZ_BIS=ab+1;   // vier kurze Toene: gruen aufwaerts, rot abwaerts
  for(let n=0;n<4;n++){const t=ab+n*.28,o=c.createOscillator(),v=c.createGain();o.type="sine";o.frequency.value=KKLANG.kurz[buy?"auf":"ab"][n];
    v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(gk,t+.03);v.gain.setValueAtTime(gk,t+.08);v.gain.exponentialRampToValueAtTime(.0001,t+.16);o.connect(v);v.connect(c.destination);o.start(t);o.stop(t+.18)}
  return true}
function tonGlocke(buy){const c=au();if(!c)return false;const t=c.currentTime;   // weicher Glockenton: Sinus, langsamer Einsatz, langes Ausklingen
  KKLANG.lang[buy?"auf":"ab"].forEach((fr,i)=>{const t0=t+i*.38,gn=Math.max(.0001,.15*tonV("lang")),o=c.createOscillator(),v=c.createGain();o.type="sine";o.frequency.value=fr;
    v.gain.setValueAtTime(.0001,t0);v.gain.linearRampToValueAtTime(gn,t0+.06);v.gain.exponentialRampToValueAtTime(.0001,t0+.9);o.connect(v);v.connect(c.destination);o.start(t0);o.stop(t0+1)});
  return true}
function tonWolke(gruen){const c=au();if(!c)return false;const g=Math.max(.0001,.16*tonV("wolke")),f=gruen?[880,1318.5]:[440,293.66];   // Doppelschlag: gruen aufwaerts, rot abwaerts
  [0,1].forEach(w=>f.forEach((fr,i)=>{const t=c.currentTime+.02+w*.55+i*.16,o=c.createOscillator(),v=c.createGain();o.type="triangle";o.frequency.value=fr;
    v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(g,t+.01);v.gain.exponentialRampToValueAtTime(.0001,t+.3);o.connect(v);v.connect(c.destination);o.start(t);o.stop(t+.32)}));
  return true}
function tonZu(){const c=au();if(!c)return false;const g=Math.max(.0001,.22*tonV("zu"));
  for(let n=0;n<6;n++){const t=c.currentTime+.02+n*.28,o=c.createOscillator(),v=c.createGain();o.type="square";o.frequency.value=n%2?660:990;v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(g,t+.01);v.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(v);v.connect(c.destination);o.start(t);o.stop(t+.24)}
  return true}
const wolkeJetzt=buy=>{const a=CH&&CH.ind&&CH.ind.e9,b=CH&&CH.ind&&CH.ind.e21,L=CH&&CH.bars?CH.bars.length-1:-1;return !!(a&&b&&L>=0&&a[L]!=null&&b[L]!=null&&(a[L]>b[L])===buy)};
function tonFolge(buy,sym){if(!tonAn("lang"))return true;if(!tonGlocke(buy))return false;let n=1;GL_T=Date.now();clearInterval(GL_RUN);   // Glocke alle 2 s, bis die Dauer um ist; dreht die Wolke gegen das Signal oder der Markt wechselt, hoert sie auf
  GL_RUN=setInterval(()=>{if(n>=Math.max(1,Math.round(S.ton.lang.dauer/2))||!tonAn("lang")||S.sym!==sym||(S.an.dal===1&&!wolkeJetzt(buy))){clearInterval(GL_RUN);return}tonGlocke(buy);n++},2000);return true}
const TON_START=Date.now();
const tonLies=k=>{try{return JSON.parse(localStorage.getItem(k)||"{}")}catch(x){return{}}};
const tonSchr=(k,m)=>{try{const j=Date.now();Object.keys(m).forEach(q=>{if(j-m[q]>3600000)delete m[q]});localStorage.setItem(k,JSON.stringify(m))}catch(x){}};
function tonPruefen(){if(!S.ton.alle||!CH||!CH.bars||!CH.ind)return;const A=CH.bars,per=tfSek(S.tf);if(!per)return;const jetzt=Date.now(),e9=CH.ind.e9,e21=CH.ind.e21,dd=CH.dal;
  const passt=(i,b)=>S.an.dal!==1||!e9||!e21||e9[i]==null||e21[i]==null||(e9[i]>e21[i])===b;
  if(S.an.dal&&dd){
    if(S.ton.kurz.an){   // kurzer Piep: jedes neue Dreieck (klein oder gross), sobald seine Kerze abgeschlossen ist
      const neu=(dd.roh||[]).concat(dd.sig||[]).filter(s=>{if(!A[s[0]]||!passt(s[0],s[1]==="buy"))return false;const zu=(A[s[0]][0]+per)*1000;return zu<=jetzt&&jetzt-zu<120000&&zu>=TON_START-2000});
      if(neu.length){const m=tonLies("hKurzSeen"),offen=[...new Set(neu.map(s=>S.sym+"|"+per+"|"+A[s[0]][0]))].filter(k=>!m[k]);
        if(offen.length){const jg=neu.reduce((a,s)=>s[0]>=a[0]?s:a,neu[0]);if(jetzt-GL_T>10000&&!tonKurz(jg[1]==="buy"))return;offen.forEach(k=>m[k]=jetzt);tonSchr("hKurzSeen",m)}}}
    if(S.ton.lang.an){   // lange Glocke: neues grosses Dreieck mit kleinem Dreieck davor (ab 15 Min sofort)
      const m=tonLies("hLangSeen");let geaendert=false;
      (dd.sig||[]).forEach(s=>{const idx=s[0],buy=s[1]==="buy";if(!A[idx])return;const tB=A[idx][0],key=S.sym+"|"+per+"|"+tB,ende=(tB+per)*1000;
        if(m[key]||ende<TON_START-2000||jetzt-ende>300000)return;const gross=per>=900;if(!gross&&ende>jetzt)return;
        const kleinDavor=(dd.roh||[]).some(r=>r[1]===s[1]&&r[0]<=idx&&r[0]>=idx-20&&passt(r[0],buy));
        const ok=gross||(kleinDavor&&(S.an.dal!==1||(e9&&e21&&e9[idx]!=null&&e21[idx]!=null&&(e9[idx]>e21[idx])===buy&&wolkeJetzt(buy))));
        if(ok&&!tonFolge(buy,S.sym))return;m[key]=jetzt;geaendert=true});
      if(geaendert)tonSchr("hLangSeen",m)}}
  if(S.ton.wolke.an&&S.tf==="1m"&&per===60&&e9&&e21){   // Wolke 9/21 wechselt im 1-Min-Chart die Farbe
    const c=A.length-2;if(c<1||e9[c]==null||e21[c]==null||e9[c-1]==null||e21[c-1]==null)return;const gruen=e9[c]>e21[c];if(gruen===(e9[c-1]>e21[c-1]))return;
    const ende=(A[c][0]+60)*1000;if(jetzt-ende>90000||ende<TON_START-2000)return;const key=S.sym+"|"+A[c][0];
    let z="";try{z=localStorage.getItem("hWolkeTon")||""}catch(x){}if(z===key)return;if(tonWolke(gruen)){try{localStorage.setItem("hWolkeTon",key)}catch(x){}}}}
function toeneHtml(){const sw=(a,an)=>'<div class="sw tonSw" data-a="'+a+'"><button data-v="1" class="'+(an?"an":"")+'">An</button><button data-v="0" class="'+(an?"":"an")+'">Aus</button></div>',
  reg=a=>'<div class="eins tonR"><span>Lautstärke</span><input type="range" class="tonVol" data-a="'+a+'" min="0" max="100" step="5" value="'+S.ton[a].vol+'"><b>'+S.ton[a].vol+' %</b></div>',
  pr=l=>'<div class="tonPb">'+l.map(x=>'<button class="tonP" data-p="'+x[0]+'">'+x[1]+'</button>').join("")+'</div>',
  dauer='<div class="eins tonR"><span>Dauer</span><select class="kopf" id="tonDauer">'+[[10,"10 Sekunden"],[30,"30 Sekunden"],[60,"1 Minute"],[120,"2 Minuten"]].map(a=>'<option value="'+a[0]+'"'+(+S.ton.lang.dauer===a[0]?" selected":"")+'>'+a[1]+'</option>').join("")+'</select></div>',
  gr=(a,t,k,ex,p)=>'<div class="eins"><span>'+t+'<small>'+k+'</small></span>'+sw(a,S.ton[a].an)+'</div>'+reg(a)+ex+pr(p);
  return '<div class="abschn">Töne</div><div class="eins"><span>Alle Töne<small>Aus: es ist ganz still, auch bei Warnungen</small></span>'+sw("alle",S.ton.alle)+'</div>'+
   gr("kurz","Kurzer Piep bei jedem Dreieck","vier kurze Töne: grün aufwärts, rot abwärts","",[["k1","▲ Probe grün"],["k0","▼ Probe rot"]])+
   gr("lang","Lange Glocke bei Aktivierung","weiche Glocke bei einem neuen großen Dreieck",dauer,[["l1","▲ Probe grün"],["l0","▼ Probe rot"]])+
   gr("wolke","Wolke wechselt die Farbe (1 Min)","Doppelschlag: grün aufwärts, rot abwärts","",[["w1","▲ Probe grün"],["w0","▼ Probe rot"]])+
   gr("zu","Warnton „Trades schließen“","Wolke dreht gegen deinen Trade","",[["z","Probe Warnton"]])}
function wolkeZeigen(){const s=WS.sig,offen=s?((D&&D.positionen)||[]).filter(p=>s.ids.includes(p.id)):[];
  if(!S.an.wsig||!s||WS.zu===s.key||!offen.length||Date.now()-s.t>300000){wEl.style.display="none";return}
  const tfn=tfName(s.tf),lang=offen.every(p=>p.seite==="buy");
  $("wT").textContent="Wolke wurde "+(s.gruen?"grün":"rot")+" ("+tfn+")";
  $("wX").innerHTML="Du bist <b style=\"color:#f09595\">"+(lang?"Long":"Short")+"</b> im Trade ("+offen.length+" Position"+(offen.length>1?"en":"")+" offen). Die Wolke ist gegen dich gedreht.";
  wEl.style.display="block";if(!WS.ton){WS.ton=true;if(tonAn("zu"))tonZu();try{navigator.vibrate&&navigator.vibrate([200,100,200,100,200])}catch(x){}}}

/* ---------- Laden ---------- */
let busy=false;
async function lade(schnell){if(busy&&!schnell)return;busy=true;const sym=S.sym,tf=S.tf,k=S.k;
  try{const[a,c]=await Promise.all([j("/konto?symbol="+encodeURIComponent(sym)),j("/chart?symbol="+encodeURIComponent(sym)+"&tf="+tf+"&umschalten=0&ma="+S.ma)]);
    if(sym===S.sym&&tf===S.tf&&k===S.k){if(a&&a.ok)D=a;if(c&&c.ok)CH=c;kopf();posListe();ampLade(false);try{wolkeErkennen();wolkeZeigen()}catch(x){console.error(x)}try{tonPruefen()}catch(x){console.error(x)}if(S.seite==="chart")draw();else seitenInhalt()}}
  catch(e){}finally{busy=false}}
setInterval(()=>{if(!document.hidden){lade(false);if(S.seite==="kurse")kurseLaden()}},2500);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)lade(true)});
/* ---------- Trend-Ampel: Pille neben dem Zeitrahmen, Antippen zeigt alle Zeitrahmen (gleiche Zaehlung wie am PC) ---------- */
let AMP=null,AMPT=0,AMPBUSY=false;
const ampKurz=t=>({"1d":"1D","1w":"1W"})[t]||t;
function ampWerte(){const n=AMP.gesamt,L=AMP.long,Sh=AMP.short,k=L>Sh?"long":Sh>L?"short":"",c=k==="long"?L:k==="short"?Sh:Math.max(L,Sh),st=!k?0:c>=n?3:c>=Math.ceil(n*2/3)?2:c>=Math.ceil(n*4/9)?1:0;return{n,L,Sh,k,c,st,p:Math.round(c/n*100)}}
function ampZeig(){const b=$("ampBtn");if(!b)return;if(!S.an.amp||!AMP||AMP._s!==S.sym||!AMP.gesamt){b.hidden=true;ampPlatz();return}
  const w=ampWerte();b.hidden=false;b.className=(w.k==="long"?"l":w.k==="short"?"s":"n")+w.st;if(!w.k)b.className="n0";
  b.textContent=w.k?(w.k==="long"?"▲ ":"▼ ")+w.c+"/"+w.n:"▲"+w.L+" ▼"+w.Sh;ampPlatz()}
function ampPlatz(){const bt=$("posBtn"),tt=$("tTitel"),ti=$("titel");if(!bt||!tt||!ti)return;ti.classList.remove("eng");if(bt.hidden)return;   // Platz in der Kopfzeile knapp: Name und Zeitrahmen gehen vor. Erst "N · Ergebnis", dann nur das Ergebnis, zuletzt etwas schmalere Knoepfe
  const voll=()=>tt.scrollWidth>tt.clientWidth+1;let m=/^Trades (.*)$/.exec(bt.textContent);if(m&&voll())bt.textContent=m[1];
  m=/^\d+ · (.*)$/.exec(bt.textContent);if(m&&voll())bt.textContent=m[1];if(voll())ti.classList.add("eng")}
async function ampLade(f){const b=$("ampBtn");if(!b)return;if(!S.an.amp||S.seite!=="chart"||document.hidden){ampZeig();return}
  if(AMPBUSY)return;if(!f&&AMP&&AMP._s===S.sym&&Date.now()-AMPT<15000){ampZeig();return}
  AMPBUSY=true;const sym=S.sym;try{const x=await j("/ampel?symbol="+encodeURIComponent(sym));if(x&&x.ok){x._s=sym;AMP=x;AMPT=Date.now()}}catch(e){}AMPBUSY=false;ampZeig()}
function ampBlatt(){if(!AMP)return;const w=ampWerte(),kopf=w.k?HTPL(w.k==="long"?"ampKopfL":"ampKopfS",{c:w.c,n:w.n,p:w.p}):HTPL("ampNeutral",{l:w.L,s:w.Sh});
  blatt('<h3>'+HT("Trend-Ampel")+'</h3><div class="ampK '+(w.k==="long"?"l":w.k==="short"?"s":"")+'">'+kopf+'</div><div class="ampS">'+(w.k?HTPL("ampSt"+w.st):HTPL("ampKein"))+'</div>'+
    '<div class="ampG">'+AMP.zeitrahmen.map(r=>'<div><i class="'+(r.richtung||"")+'">'+ampKurz(r.tf)+'</i></div>').join("")+'</div>'+
    '<div class="ampE">'+HTPL("ampStand",{z:String(AMP.zeit||"").slice(0,5)})+'</div>')}
$("ampBtn").onclick=ampBlatt;setInterval(()=>ampLade(false),5000);addEventListener("hlang",()=>{ampZeig()});

kopf();nivKnopf();zeige(S.seite);lade(true);favHolen();ampLade(true);
})();
