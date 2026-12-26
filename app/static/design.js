/* ---------- Designs: Hell, Schwarz, Dunkelblau und eigene Farben (Knopf "Design" in der linken Spalte) ---------- */
const THEMA_NAMEN={light:"Hell",dark:"Dunkelgrau",blau:"Dunkelblau",gruen:"Smaragd Space",sterne:"Blau Space",saphir:"Saphirblau",lila:"Dunkellila Space",violett:"Violett Space",profi:"Profi-Modus",eigen:"Eigene Farben"};
const THEMA_VARS=["bg","card","txt","mut","line","soft","akz","ok","rot","grau","warn","zahl","gt","rt","we","fe","font","kbg","kr","kglow"];
const THEMA_FELDER=[["bg","Hintergrund"],["card","Karten und Leisten"],["txt","Schrift"],["mut","Schrift gedämpft"],["line","Linien und Rahmen"],["akz","Akzent"],["ok","Grün (Kaufen, Gewinn)"],["rot","Rot (Verkaufen, Verlust)"]];
const themaHex=c=>{try{const x=document.createElement("canvas").getContext("2d");x.fillStyle="#000000";x.fillStyle=c;const v=x.fillStyle;return v.startsWith("#")?v:"#000000"}catch(e){return"#000000"}};
function themaArt(){const t=document.documentElement.getAttribute("data-theme");if(t)return t;return window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}
function themaIst(){   // fuer den Chart: hell oder dunkel (eigene Farben: nach der Helligkeit des Hintergrunds)
  const t=themaArt();if(t==="light")return"light";
  if(t==="eigen"){const h=themaHex(getComputedStyle(document.documentElement).getPropertyValue("--bg").trim()),r=parseInt(h.slice(1,3),16),g=parseInt(h.slice(3,5),16),b=parseInt(h.slice(5,7),16);return(.299*r+.587*g+.114*b)>140?"light":"dark"}
  return"dark"}
const THEMA_MIT_STERNEN=["sterne","gruen","lila","violett"];   // Designs mit Umschalter "Sterne im Chart"
function themaRuhigListe(){try{const o=JSON.parse(localStorage.getItem("themaRuhig")||"{}");return o&&typeof o==="object"?o:{}}catch(e){return {}}}
function themaSterneAus(t){const o=themaRuhigListe();return t in o?!!o[t]:t==="sterne"}   // Blau Space: Sterne im Chart sind ab Werk AUS, bei den anderen AN
function themaSterneAnwenden(){const t=themaArt(),r=document.documentElement;if(THEMA_MIT_STERNEN.includes(t)&&themaSterneAus(t))r.setAttribute("data-ruhig","1");else r.removeAttribute("data-ruhig")}
function themaSterne(an){const t=themaArt(),o=themaRuhigListe();o[t]=an?0:1;try{localStorage.setItem("themaRuhig",JSON.stringify(o))}catch(e){}themaSterneAnwenden();themaNeuZeichnen();themaBauen()}
function themaKnopf(){themaSterneAnwenden();const b=document.getElementById("themeBtn");if(b)b.textContent=THEMA_NAMEN[themaArt()]||"Design"}
function themaEigenLesen(){try{const o=JSON.parse(localStorage.getItem("themaEigen")||"null");return o&&typeof o==="object"?o:null}catch(e){return null}}
function themaEigenSpeichern(o){try{localStorage.setItem("themaEigen",JSON.stringify(o))}catch(e){}}
function themaEigenAnwenden(o){const r=document.documentElement.style;THEMA_VARS.forEach(k=>{if(o[k]!=null)r.setProperty("--"+k,o[k])})}
function themaEigenWeg(){const r=document.documentElement.style;THEMA_VARS.forEach(k=>r.removeProperty("--"+k))}
function themaEigenAusAktuell(){   // Startwerte der eigenen Farben = die Farben des gerade gewaehlten Designs
  const cs=getComputedStyle(document.documentElement),o={};THEMA_VARS.forEach(k=>o[k]=cs.getPropertyValue("--"+k).trim());
  ["bg","card","txt","mut","line","soft","akz","ok","rot","grau","warn","zahl","gt","rt","we","fe"].forEach(k=>o[k]=themaHex(o[k]));
  o.gt=o.ok;o.rt=o.rot;o.zahl=o.txt;o.kbg=/gradient/.test(o.kbg)?"linear-gradient(160deg,var(--soft),var(--bg))":"var(--card)";
  try{localStorage.setItem("themaBasis",themaArt())}catch(e){}
  return o}
function themaNeuZeichnen(){try{if(typeof chartZeichnen==="function")chartZeichnen();if(typeof kKurveZeichnen==="function")kKurveZeichnen();if(typeof kKfBauen==="function")kKfBauen()}catch(e){}}
function themaSetzen(n){
  const r=document.documentElement;let o=null;
  if(n==="eigen"){o=themaEigenLesen();if(!o){o=themaEigenAusAktuell();themaEigenSpeichern(o)}}
  if(n!=="eigen")themaEigenWeg();
  r.setAttribute("data-theme",n);if(o)themaEigenAnwenden(o);
  try{localStorage.setItem("thema",n)}catch(e){}
  themaKnopf();themaNeuZeichnen();if($("kThemeBox")&&$("kThemeBox").style.display==="block")themaBauen()}
function themaFarbe(k,wert){
  if(themaArt()!=="eigen")themaSetzen("eigen");
  const o=themaEigenLesen()||themaEigenAusAktuell();o[k]=wert;
  if(k==="ok")o.gt=wert;if(k==="rot")o.rt=wert;if(k==="txt")o.zahl=wert;   // Zahlen, Gewinn und Verlust folgen automatisch
  themaEigenSpeichern(o);themaEigenAnwenden(o);themaKnopf();
  cancelAnimationFrame(themaFarbe.t);themaFarbe.t=requestAnimationFrame(themaNeuZeichnen)}
function themaZurueck(){   // eigene Farben verwerfen: zurueck zum Design, aus dem sie entstanden sind
  let b="dark";try{b=localStorage.getItem("themaBasis")||"dark"}catch(e){}if(b==="cosmic")b="sterne";if(b==="eigen"||!THEMA_NAMEN[b])b="dark";
  try{localStorage.removeItem("themaEigen")}catch(e){}themaSetzen(b)}
let THEMA_FARBEN_OFFEN=false;
function themaBauen(){const b=$("kThemeBox");if(!b)return;const akt=themaArt(),o=akt==="eigen"?(themaEigenLesen()||{}):{},cs=getComputedStyle(document.documentElement);
  const knopf=n=>`<button class="tbtn ${akt===n?"an":""}" onclick="themaSetzen('${n}')">${THEMA_NAMEN[n]}${akt===n?" ✓":""}</button>`;
  const feld=([k,t])=>`<label class="tf"><span>${t}</span><input type="color" value="${themaHex(o[k]||cs.getPropertyValue("--"+k).trim())}" oninput="themaFarbe('${k}',this.value)"></label>`;
  b.innerHTML=`<div style="font-weight:700;margin-bottom:6px">Design</div><div class="tliste">${["profi","light","dark","blau","saphir","sterne","gruen","lila","violett","eigen"].map(knopf).join("")}</div>`+
    ``+(THEMA_MIT_STERNEN.includes(akt)?`<div style="margin:8px 0 2px;font-weight:700">Sterne im Chart</div><div style="display:flex;gap:6px;margin-bottom:6px">${[[true,"An"],[false,"Aus"]].map(([an,t])=>{const gew=!themaSterneAus(akt)===an;return `<button class="tbtn ${gew?"an":""}" style="flex:1" onclick="event.stopPropagation();themaSterne(${an})">${t}${gew?" ✓":""}</button>`}).join("")}</div>`:"")+`<button class="tbtn tzahn" onclick="THEMA_FARBEN_OFFEN=!THEMA_FARBEN_OFFEN;themaBauen()">⚙ Farben anpassen ${THEMA_FARBEN_OFFEN?"▴":"▾"}</button>`+
    (THEMA_FARBEN_OFFEN?`<div class="tfeld">${THEMA_FELDER.map(feld).join("")}</div><div class="klein" style="margin:6px 0">Eine Änderung schaltet automatisch auf „Eigene Farben“. Rot und Grün gelten überall im Programm.</div><button class="tbtn" onclick="themaZurueck()">Eigene Farben verwerfen</button>`:"")}
function themaMenue(e){if(e)e.stopPropagation();let b=$("kThemeBox");
  if(!b){b=document.createElement("div");b.id="kThemeBox";document.body.appendChild(b);
    document.addEventListener("click",ev=>{const bx=$("kThemeBox");if(bx&&bx.style.display==="block"&&!bx.contains(ev.target)&&ev.target.id!=="themeBtn")bx.style.display="none"});
    document.addEventListener("keydown",ev=>{if(ev.key==="Escape"&&$("kThemeBox"))$("kThemeBox").style.display="none"})}
  if(b.style.display==="block"){b.style.display="none";return}
  const bt=$("themeBtn").getBoundingClientRect(),kopf=document.querySelector("header"),hr=kopf?kopf.getBoundingClientRect():null,spalte=!!hr&&hr.height>hr.width*1.5&&hr.width>=150;
  b.style.width=spalte?Math.round(bt.width)+"px":"";b.style.display="block";themaBauen();
  const w=b.offsetWidth,h=b.offsetHeight;b.style.left=Math.max(8,Math.min(bt.left,innerWidth-w-8))+"px";b.style.top=Math.max(8,Math.min(bt.bottom+6,innerHeight-h-8))+"px"}
themaKnopf();
