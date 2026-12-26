// 2 Charts: links ein zweites Fenster derselben Seite im Anzeige-Modus (nur auf sehr breiten Bildschirmen)
let KZWEI=false;try{KZWEI=localStorage.getItem("kZwei")==="1"}catch(e){}
function kZweiSetzen(){if(window.KLINKS)return;const c=document.querySelector("#mainK .kchart");if(!c)return;
  let d=$("kDoppel");if(!d){d=document.createElement("div");d.id="kDoppel";const l=document.createElement("div");l.id="kLinksBox";c.parentNode.insertBefore(d,c);d.appendChild(l);const t=document.createElement("div");t.id="kTrenner";t.title="Ziehen: linken Chart breiter oder schmaler machen. Doppelklick: wieder 40 % links und 60 % rechts.";d.appendChild(t);d.appendChild(c);kTrennerEin(d,t)}
  const an=KZWEI&&matchMedia("(min-aspect-ratio: 9/4)").matches,l=$("kLinksBox");d.classList.toggle("an",an);$("kZweiBtn").classList.toggle("an",an);$("kZweiBtn").textContent=an?"1 Chart":"2 Charts";
  if(an&&!l.firstChild){const fr=document.createElement("iframe");fr.src="/uebersicht?links=1";fr.title="Zweiter Chart";l.appendChild(fr)}else if(!an&&l.firstChild)l.innerHTML=""}   // aus: das linke Fenster wird ganz entfernt und kostet nichts
// Linker Chart: exakt dieselbe Schriftgroesse wie der rechte (Hauptfenster). Sonst richtet sie sich nach der Breite des linken Fensters und aendert sich beim Ziehen des Trennbalkens.
if(window.KLINKS){const fest=()=>{try{const f=parent.getComputedStyle(parent.document.documentElement).fontSize,r=document.documentElement;
    if(f&&r.style.fontSize!==f){r.style.fontSize=f;setTimeout(()=>{if(typeof chartZeichnen==="function")chartZeichnen()},0)}}catch(e){}};
  fest();addEventListener("resize",fest);addEventListener("load",fest);setInterval(fest,1000)}
// Breiten-Anteil dieses Charts in Prozent (nur bei 2 Charts), fuer das Wasserzeichen; zieht = der Trennbalken wird gerade gezogen
function kAnteil(){try{const w=window.KLINKS?parent:window;if(!window.KLINKS){const d=$("kDoppel");if(!d||!d.classList.contains("an"))return null}
  if(!w.KZA)return null;const l=Math.round(w.KZA*100);return{p:window.KLINKS?l:100-l,zieht:!!w.KZIEHT}}catch(e){return null}}
// Trennbalken zwischen den beiden Charts: Anteil des linken Charts (20 bis 80 %), wird gemerkt
function kTrennerEin(d,t){
  const setzen=a=>{a=Math.max(.2,Math.min(.8,a));d.style.setProperty("--zl",a.toFixed(3));window.KZA=a;return a};
  const links=()=>{try{const f=document.querySelector("#kLinksBox iframe");if(f&&f.contentWindow.chartZeichnen)f.contentWindow.chartZeichnen()}catch(x){}};
  let a=.4;try{a=parseFloat(localStorage.getItem("kZwei4060"))||.4}catch(e){}a=setzen(a);
  const merken=()=>{try{localStorage.setItem("kZwei4060",a.toFixed(3))}catch(e){}kChartHoehe();chartZeichnen();setTimeout(links,60)};
  const ende=()=>{if(!d.classList.contains("zieht"))return;d.classList.remove("zieht");window.KZIEHT=false;t.classList.remove("zieht");merken()};
  t.addEventListener("pointerdown",e=>{if(e.button!==0)return;e.preventDefault();t.setPointerCapture(e.pointerId);d.classList.add("zieht");t.classList.add("zieht");window.KZIEHT=true;chartZeichnen();links()});
  t.addEventListener("pointermove",e=>{if(!d.classList.contains("zieht"))return;const r=d.getBoundingClientRect();a=setzen((e.clientX-r.left)/r.width);chartZeichnen();links()});
  t.addEventListener("pointerup",ende);t.addEventListener("pointercancel",ende);t.addEventListener("lostpointercapture",ende);
  t.addEventListener("dblclick",()=>{a=setzen(.4);merken()})}
// Platz links frei fuer ein kleines Video-Fenster: Charts rutschen nach rechts (Breite 15 % des Fensters), Knopf "Platz"
let KPLATZ=false;try{KPLATZ=localStorage.getItem("kPlatz")==="1"}catch(e){}
let KPLATZP=13;try{const v=parseInt(localStorage.getItem("kPlatzP"),10);if(v>=5&&v<=40)KPLATZP=v}catch(e){}   // Breite des freien Platzes in Prozent, mit - und + einstellbar
function kPlatzSpiegeln(an,p){const b=$("kPlatzBtn");if(b)b.classList.toggle("an",an);const t=$("kPlatzProzT");if(t)t.textContent=p+" %"}
function kPlatzSetzen(){if(window.KLINKS){try{kPlatzSpiegeln(parent.eval("KPLATZ"),parent.eval("KPLATZP"))}catch(e){}return}try{const f=document.querySelector("#kLinksBox iframe");if(f&&f.contentWindow.kPlatzSpiegeln)f.contentWindow.kPlatzSpiegeln(KPLATZ,KPLATZP)}catch(e){}document.documentElement.classList.toggle("platz",KPLATZ);document.documentElement.style.setProperty("--platzbr",KPLATZP+"vw");const b=$("kPlatzBtn");if(b)b.classList.toggle("an",KPLATZ);const t=$("kPlatzProzT");if(t)t.textContent=KPLATZP+" %"}
function kPlatzMenue(e){if(e)e.stopPropagation();let b=$("kPlatzBox");if(!b){b=document.createElement("div");b.id="kPlatzBox";b.innerHTML='<div style="font-weight:700;margin-bottom:8px">Platz links</div><div class="agmod"><button onclick="kPlatzProz(-1)">−</button><button id="kPlatzProzT" style="cursor:default;min-width:3.6em">'+KPLATZP+' %</button><button onclick="kPlatzProz(1)">+</button></div><div style="margin-top:6px;font-size:.74rem;opacity:.7">der Fensterbreite (nur 49-Zoll-Monitor)</div>';document.body.appendChild(b);document.addEventListener("click",ev=>{const x=$("kPlatzBox");if(x&&x.style.display==="block"&&!x.contains(ev.target))x.style.display="none"});document.addEventListener("keydown",ev=>{if(ev.key==="Escape"&&$("kPlatzBox"))$("kPlatzBox").style.display="none"})}
  if(b.style.display==="block"){b.style.display="none";return}
  const bt=$("kPlatzReg").getBoundingClientRect();b.style.left=Math.max(8,Math.min(bt.left,innerWidth-200))+"px";b.style.top=(bt.bottom+6)+"px";b.style.display="block";kPlatzSetzen()}
function kPlatzProz(d){if(window.KLINKS){parent.kPlatzProz(d);return}KPLATZP=Math.max(5,Math.min(40,KPLATZP+d));try{localStorage.setItem("kPlatzP",KPLATZP)}catch(e){}kPlatzSetzen();setTimeout(()=>{if(typeof kChartHoehe==="function")kChartHoehe();chartZeichnen();window.dispatchEvent(new Event("resize"))},60)}
function kPlatzKlick(){if(window.KLINKS){parent.kPlatzKlick();return}KPLATZ=!KPLATZ;try{localStorage.setItem("kPlatz",KPLATZ?1:0)}catch(e){}kPlatzSetzen();setTimeout(()=>{if(typeof kChartHoehe==="function")kChartHoehe();chartZeichnen();window.dispatchEvent(new Event("resize"))},80)}
kPlatzSetzen();
function kZweiKlick(){KZWEI=!KZWEI;try{localStorage.setItem("kZwei",KZWEI?1:0)}catch(e){}kZweiSetzen();setTimeout(()=>{kChartHoehe();chartZeichnen()},80)}
if(!window.KLINKS){kZweiSetzen();matchMedia("(min-aspect-ratio: 9/4)").addEventListener("change",()=>{kZweiSetzen();setTimeout(()=>chartZeichnen(),80)})}
else{   // linkes Fenster: Linien nicht anfassbar, Markt und Hell/Dunkel folgen dem rechten Chart
  // Handeln im linken Chart: jede Aktion wird an das rechte Fenster weitergegeben und DORT ausgefuehrt (Orderfeld, Rueckfragen,
  // Stop-Loss-Pflicht wie rechts). Das linke Fenster selbst sendet weiterhin nie etwas, auch keine Automatik.
  const rechts=code=>parent.eval(code),gleicherMarkt=()=>!!(CH&&rechts("KD&&KD.markt&&KD.markt.sym")===CH.sym);
  const nachher=()=>{[500,1500,3000].forEach(ms=>setTimeout(()=>{kLade()},ms))};
  const weiter=(name,args)=>{if(!gleicherMarkt())return;rechts("window.KTF="+JSON.stringify(chTf));setTimeout(()=>{try{rechts("window.KTF=null")}catch(e){}},5000);rechts(name+"("+args.map(a=>JSON.stringify(a===undefined?null:a)).join(",")+")");setTimeout(kSpiegeln,30);nachher()};
  kSchnell=seite=>weiter("kSchnell",[seite]);kZu=id=>weiter("kZu",[id]);kAb=id=>weiter("kAb",[id]);kOrdAlleWeg=()=>weiter("kOrdAlleWeg",[]);kSltpSetzen=(id,art)=>weiter("kSltpSetzen",[id,art]);
  kTyp=t=>weiter("kTyp",[t]);kSlWarnung=t=>weiter("kSlWarnung",[t]);kTpWechsel=()=>weiter("kTpWechsel",[]);kVorschauAus=()=>weiter("kVorschauAus",[]);
  kDragEnde=async()=>{const d=DR;DR=null;if(!d||d.price==null||!gleicherMarkt()){chartZeichnen();return}KDRG=true;setTimeout(()=>{KDRG=false},400);
    rechts("DR="+JSON.stringify(d)+";kDragEnde()");setTimeout(kSpiegeln,150);nachher()};
  const wahl0=kWahlKlick;kWahlKlick=e=>{const vor=KWAHL;wahl0(e);if(KWAHL!==vor&&gleicherMarkt())rechts("KWAHL="+JSON.stringify(KWAHL)+";kWahlKnopf();chartZeichnen()")};
  // Werte aus dem Orderfeld rechts uebernehmen, damit links dieselbe Vorschau (Menge, SL, TP, Limit-Preis) und dieselbe Auswahl zu sehen ist
  function kSpiegeln(){try{const p=parent.document;
    const stand=rechts("JSON.stringify([KS.seite,KS.typ,KQAUS,KLAUS,KWAHL])");const[seite,typ,qa,la,wa]=JSON.parse(stand);
    let neu=false;if(KS.seite!==seite){KS.seite=seite;neu=true}if(KS.typ!==typ){KS.typ=typ;neu=true}if(KQAUS!==qa){KQAUS=qa;neu=true}if(KLAUS!==la){KLAUS=la;neu=true}if(KWAHL!==wa){KWAHL=wa;neu=true}
    ["kUnits","kSlT","kTpT","kPreis"].forEach(i=>{const q=p.getElementById(i),m=$(i);if(q&&m&&m.value!==q.value){m.value=q.value;neu=true}});
    ["kSlOn","kTpOn"].forEach(i=>{const q=p.getElementById(i),m=$(i);if(q&&m&&m.checked!==q.checked){m.checked=q.checked;neu=true}});
    if(neu)chartZeichnen()}catch(e){}}
  // Ton: das linke Fenster kann selbst nicht piepen, die lange Glocke (1 Minute) spielt das rechte Fenster. Zeigt das rechte Fenster dasselbe, spielt es selbst (kein doppelter Ton).
  kPiepTon=(anz,buy)=>{try{if(rechts("chTf")===chTf&&gleicherMarkt())return true;return !!rechts("kPiepTon("+(+anz||1)+(buy===undefined?"":","+!!buy)+")")}catch(e){return false}};
  kPiepKurzTon=(probe,buy)=>{try{if(rechts("chTf")===chTf&&gleicherMarkt())return true;return !!rechts("kPiepKurzTon("+!!probe+(buy===undefined?"":","+!!buy)+")")}catch(e){return false}};
  let kThemaVs="";
  setInterval(kSpiegeln,300);
  setInterval(()=>{try{KPIEP=!!rechts("KPIEP");const t=JSON.parse(rechts("JSON.stringify(KTON)"));["kurz","lang"].forEach(a=>Object.assign(KTON[a],t[a]||{}))}catch(e){}},1000);
  // Anzeige-Einstellungen vom rechten Chart uebernehmen: aendert sich dort eine, verliert links seinen eigenen Wert und laedt neu
  let kGleichT=null;addEventListener("storage",e=>{if(!["kDal","kInd","kMa","kNurBand","kPL","kPLin","kZLin","kZon"].includes(e.key))return;localStorage.removeItem(e.key);clearTimeout(kGleichT);kGleichT=setTimeout(()=>location.reload(),600)});
  setInterval(()=>{try{const p=parent.document,q=p.getElementById("kMarkt"),m=$("kMarkt");if(q&&m&&q.value&&m.value!==q.value&&[...m.options].some(o=>o.value===q.value)){m.value=q.value;kMarktWechsel()}
    const t=p.documentElement.getAttribute("data-theme"),vs=THEMA_VARS.map(k=>p.documentElement.style.getPropertyValue("--"+k)).join("|");const ru=p.documentElement.getAttribute("data-ruhig");if(ru!==document.documentElement.getAttribute("data-ruhig")){ru?document.documentElement.setAttribute("data-ruhig",ru):document.documentElement.removeAttribute("data-ruhig")}if(t!==document.documentElement.getAttribute("data-theme")||vs!==kThemaVs){kThemaVs=vs;t?document.documentElement.setAttribute("data-theme",t):document.documentElement.removeAttribute("data-theme");THEMA_VARS.forEach(k=>{const v=p.documentElement.style.getPropertyValue("--"+k);v?document.documentElement.style.setProperty("--"+k,v):document.documentElement.style.removeProperty("--"+k)});chartZeichnen()}
    if(VIEW!=="konto")zeigeView("konto")}catch(e){}},400)}
// Linker Chart (15 Min): gleiche Knoepfe wie rechts (ausser 30 Sek); 1 Chart, Positionen und Vollbild werden an das Hauptfenster weitergereicht
if(window.KLINKS){const P=()=>window.parent,hole=i=>document.getElementById(i);
  const z=hole("kZweiBtn");if(z){z.textContent="1 Chart";z.classList.add("an");z.onclick=()=>P().kZweiKlick()}
  const p=hole("kPosBtn");if(p)p.onclick=()=>{const b=P().document.getElementById("kPosBtn");if(b)b.click()};
  const v=hole("kVollBtn");if(v)v.onclick=()=>P().kVollbild()}
// Laptop (schmaler als 9:4): Kopfzeile "Konto/Spielgeld" und alle Knopfzeilen ausser der ersten (Zeitrahmen) lassen sich einklappen -> mehr Chart. Pfeil rechts oben, Zustand wird gemerkt.
let KTBZU=false;try{KTBZU=localStorage.getItem("kTbZu")==="1"}catch(e){}
function kTbLaptop(){return !!window.KLINKS||innerWidth>=1000}   // jetzt auch auf dem 49-Zoll-Monitor
function kTbSetzen(){const c=document.querySelector("#mainK .kmitte"),tb=c&&c.querySelector(".kctb");if(!tb)return;
  let b=$("kTbTog");if(!b){b=document.createElement("button");b.id="kTbTog";b.className="knopf";b.onclick=()=>{KTBZU=!KTBZU;try{localStorage.setItem("kTbZu",KTBZU?1:0)}catch(e){}kTbSetzen();setTimeout(()=>{if(!window.KLINKS)kChartHoehe();chartZeichnen()},60)};tb.appendChild(b)}
  const lap=kTbLaptop();c.classList.toggle("tbZu",lap&&KTBZU);b.style.display=lap?"":"none";b.textContent=KTBZU?"▾":"▴";b.title=KTBZU?"Alle Knopfzeilen einblenden":"Nur die Zeitrahmen-Zeile zeigen (mehr Chart)";
  tb.style.maxHeight="";if(lap&&KTBZU){const t0=tb.firstElementChild.getBoundingClientRect().top;let h=0;[...tb.children].forEach(e=>{if(e===b||e.offsetParent===null)return;const r=e.getBoundingClientRect();if(Math.abs(r.top-t0)<6)h=Math.max(h,r.bottom-t0)});tb.style.maxHeight=Math.ceil(h+2+10)+"px"}}
kTbSetzen();addEventListener("resize",()=>setTimeout(kTbSetzen,100));setTimeout(kTbSetzen,1500);
