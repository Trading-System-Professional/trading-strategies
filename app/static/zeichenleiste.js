/* ---------- Zeichenleiste: Messen, Viereck, Kreis und Rueckgaengig in einer Leiste, die man im Chart verschieben kann.
   Dazu eine kleine Leiste ueber der gewaehlten Zeichnung: Rahmenfarbe, Fuellfarbe, Dicke, Schloss, Loeschen. ---------- */
(function(){
const CW=document.getElementById("kCW");if(!CW)return;
const css=document.createElement("style");css.textContent=`
#kZL{flex-direction:column;padding:3px!important}
#kZL,#kZS{position:absolute;z-index:40;display:flex;align-items:center;gap:2px;padding:4px 6px;border-radius:10px;background:var(--card);border:1px solid var(--line);box-shadow:0 6px 20px rgba(0,0,0,.45);user-select:none}
#kZL .grip{cursor:grab;color:var(--mut);padding:0 4px 2px;font-size:13.5px;line-height:1;letter-spacing:1px}
#kZL .grip:active{cursor:grabbing}
#kZL button.knopf,#kZS button{padding:5px 8px!important;display:inline-flex;align-items:center;justify-content:center;line-height:0;min-width:32px;min-height:30px}
#kZL button.knopf svg,#kZS button svg{width:18px;height:18px;pointer-events:none}
#kZL button.knopf{padding:4px 7px!important;min-width:29px;min-height:27px}#kZL button.knopf svg{width:20px;height:20px}
#kZL button.knopf:disabled{cursor:default}
#kAugeMenu{position:absolute;z-index:41;display:none;flex-direction:column;gap:2px;padding:5px;border-radius:10px;background:var(--card);border:1px solid var(--line);box-shadow:0 6px 20px rgba(0,0,0,.45);white-space:nowrap}
#kAugeMenu button{background:transparent;border:0;border-radius:7px;color:var(--txt);cursor:pointer;font:inherit;font-size:.85rem;text-align:left;padding:6px 10px}
#kAugeMenu button:hover{background:color-mix(in srgb,var(--akz) 25%,transparent)}
#kAugeMenu button.an{background:var(--akz);color:#fff;font-weight:700}
/* Maus drauf: Knopf wird groesser. Werkzeug aktiv: Knopf blinkt, bis man fertig ist oder es abschaltet */
#kZL button.knopf,#kZS button{position:relative;transition:transform .12s ease}
#kZL button.knopf:hover:not(:disabled),#kZS button:hover:not(:disabled){transform:scale(1.35);z-index:2}
#kZL button.knopf.an{animation:kblink .9s ease-in-out infinite;background:var(--akz);color:#fff;border-color:var(--akz)}
#kZS{display:none}
#kZS button{background:transparent;border:1px solid transparent;border-radius:7px;color:var(--txt);cursor:pointer;font-size:.8rem;font-weight:700}
#kZS button:hover{background:color-mix(in srgb,var(--akz) 25%,transparent)}
#kZS button:disabled{opacity:.35;cursor:default}
#kZS .trenn{width:1px;align-self:stretch;background:var(--line);margin:2px 4px}
#kZS .dik{min-width:46px;text-align:center;font-weight:700;font-size:.82rem}
#kZS .strich{display:block;width:18px;height:3px;border-radius:2px;margin-top:3px}
#kZP{position:absolute;z-index:41;display:none;padding:8px;border-radius:10px;background:var(--card);border:1px solid var(--line);box-shadow:0 6px 20px rgba(0,0,0,.45);gap:5px;flex-wrap:wrap;width:150px}
#kZP.pal{width:252px;max-height:calc(100% - 8px);overflow:auto;flex-direction:column;flex-wrap:nowrap;gap:3px;padding:10px}
#kZP.pal .lin{margin:5px 0 2px}#kZP.pal .dk{margin-top:5px}
#kZP .gr{display:grid;grid-template-columns:repeat(10,1fr);gap:3px;flex:none;margin:0}
#kZP .gr button{width:100%;height:20px;border-radius:4px;border:1px solid rgba(255,255,255,.12)}
#kZP .gr button.an{border:2px solid #fff;box-shadow:0 0 0 1px #000 inset}
#kZP .plus{width:28px;height:26px;background:transparent;color:var(--txt);font-size:20px;line-height:1;border:0}
#kZP .lin{height:1px;background:var(--line)}
#kZP .dk{display:flex;align-items:center;gap:8px}
#kZP .dk input[type=range]{flex:1;height:10px;margin:0;cursor:pointer;-webkit-appearance:none;appearance:none;border-radius:6px;border:1px solid var(--line)}
#kZP .dk input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:15px;height:15px;border-radius:50%;background:#111;border:3px solid #fff}
#kZP .dk span{min-width:44px;text-align:center;border:1px solid var(--line);border-radius:6px;padding:3px 4px;font-size:.78rem}
#kZP button{width:24px;height:24px;border-radius:6px;border:2px solid transparent;cursor:pointer;padding:0}
#kZP button.an{border-color:#fff}
`;document.head.appendChild(css);
const ico=p=>`<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const IC={
 mess:ico('<path d="M3 15L15 3"/><path d="M6 12l1.6 1.6M8.6 9.4L10.2 11M11.2 6.8L12.8 8.4"/>'),
 vier:ico('<rect x="3" y="4" width="12" height="10" rx="1"/>'),
 kreis:ico('<circle cx="9" cy="9" r="6"/>'),
 rueck:ico('<path d="M6 4L3 7l3 3"/><path d="M3 7h7a4 4 0 010 8H7"/>'),
 stift:ico('<path d="M3 15l.8-3.2L12 3.6a1.5 1.5 0 012.1 0l.3.3a1.5 1.5 0 010 2.1L6.2 14.2z"/>'),
 fuell:ico('<path d="M4 12l5-8 5 8a5 5 0 01-10 0z"/>'),
 zu:ico('<rect x="4" y="8" width="10" height="7" rx="1.5"/><path d="M6 8V6a3 3 0 016 0v2"/>'),
 auf:ico('<rect x="4" y="8" width="10" height="7" rx="1.5"/><path d="M6 8V6a3 3 0 015.6-1.5"/>'),
 trend:ico('<path d="M3 15L15 3"/><circle cx="3" cy="15" r="1.6"/><circle cx="15" cy="3" r="1.6"/>'),
 pfeil:ico('<path d="M3 15L14 4"/><path d="M8 4h6v6"/>'),
 hlinie:ico('<path d="M3 9h12"/><circle cx="3" cy="9" r="1.6"/><circle cx="15" cy="9" r="1.6"/>'),
 strahl:ico('<path d="M4 9h11"/><circle cx="4" cy="9" r="1.6"/><path d="M12 6l3 3-3 3"/>'),
 pfad:ico('<path d="M3 14l4-6 3 3 5-7"/><circle cx="3" cy="14" r="1.4"/><circle cx="7" cy="8" r="1.4"/><circle cx="10" cy="11" r="1.4"/><circle cx="15" cy="4" r="1.4"/>'),
 kanal:ico('<path d="M2 11L13 4M5 15L16 8"/><path d="M2 11l3 4M13 4l3 4" stroke-dasharray="1 2"/>'),
 auge:ico('<path d="M1.5 9S4.5 4 9 4s7.5 5 7.5 5-3 5-7.5 5S1.5 9 1.5 9z"/><circle cx="9" cy="9" r="2.2"/>'),
 fib:ico('<path d="M3 4h12M3 8h12M3 12h12M3 15h12"/><path d="M3 15L15 4" stroke-dasharray="2 2"/>'),
 zahn:ico('<path d="M5.5 2.8h7L16 9l-3.5 6.2h-7L2 9z"/><circle cx="9" cy="9" r="2.6"/>'),
 korb:ico('<path d="M4 5h10M7 5V3.5h4V5M5.5 5l.7 10h5.6l.7-10"/>')
};
// Symbole der Werkzeugleiste: groesseres Raster, Ankerpunkte als Ringe, leichte Flaechenfuellung
const sym=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ring=(...pp)=>pp.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.1"/>`).join("");
const flaeche='fill="currentColor" fill-opacity=".18" stroke="none"';
Object.assign(IC,{
 mess:sym(`<g transform="rotate(-45 12 12)"><rect x="1.5" y="8" width="21" height="8" rx="1.5" fill="currentColor" fill-opacity=".18"/><path d="M5 8v3M8.5 8v4.5M12 8v3M15.5 8v4.5M19 8v3"/></g>`),
 vier:sym(`<rect x="4.5" y="6" width="15" height="12" ${flaeche}/><path d="M6.6 6h10.8M19.5 8.1v7.8M17.4 18H6.6M4.5 15.9V8.1"/>${ring([4.5,6],[19.5,6],[19.5,18],[4.5,18])}`),
 kreis:sym(`<circle cx="12" cy="12" r="8.5" ${flaeche}/><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/><path d="M13.5 12h4.9" stroke-dasharray="1.5 2"/><circle cx="20.5" cy="12" r="2.1" fill="var(--card)"/>`),
 rueck:sym(`<path d="M9 4L4 9l5 5" stroke-width="1.9"/><path d="M4 9h10.5a5.5 5.5 0 010 11H9" stroke-width="1.9"/>`),
 trend:sym(`<path d="M6.5 17.5l11-11"/>${ring([5,19],[19,5])}`),
 pfeil:sym(`<path d="M6.5 17.5L15 9"/><path d="M20.5 3.5l-3 9.2-2.4-3.8-3.8-2.4z" fill="currentColor"/>${ring([5,19])}`),
 hlinie:sym(`<path d="M2 12h1.4M7.6 12h8.8M20.6 12H22"/><path d="M5.5 4.5v3.5M5.5 16v3.5M18.5 4.5v3.5M18.5 16v3.5" opacity=".5"/>${ring([5.5,12],[18.5,12])}`),
 strahl:sym(`<path d="M7.1 12H20"/><path d="M17 8l4.5 4-4.5 4"/>${ring([5,12])}`),
 pfad:sym(`<path d="M4.9 17.3l3.2-6.6M10.5 10.5l2.8 2.8M15.6 12.6l3-6.6"/>${ring([4,19],[9,9],[14.8,14.8],[19.5,4.3])}`),
 kanal:sym(`<path d="M3 13.5L13.5 3l7.5 7.5L10.5 21z" ${flaeche}/><path d="M5 11.5l6.5-6.5M12.5 19L19 12.500"/><path d="M7 17L17 7" stroke-dasharray="1.6 2.4"/>${ring([3.5,13],[13,3.5],[11,20.5],[20.5,11])}`),
 auge0:sym(`<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3.2" fill="currentColor" fill-opacity=".25"/><circle cx="12" cy="12" r="1" fill="currentColor"/>`),
 auge1:sym(`<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3.2"/><path d="M4 20L20 4" stroke-width="2"/>`),
 fib:sym(`<rect x="3" y="9" width="18" height="6" ${flaeche}/><path d="M3 4h18M3 9h18M3 12h18M3 15h18M3 20h2M9 20h12"/><path d="M8.3 18.7L17.5 5.5" stroke-dasharray="2 2.2"/>${ring([7,20],[19,4])}`)
});
// ---- Leiste 1: die vier Knoepfe hineinsetzen ----
const L=document.createElement("div");L.id="kZL";
L.innerHTML='<span class="grip" title="Ziehen: Leiste im Chart verschieben">⋯</span>';
[["kMesBtn",IC.mess],["kVierBtn",IC.vier],["kKreisBtn",IC.kreis],["kRueckBtn",IC.rueck]].forEach(([id,svg])=>{const b=document.getElementById(id);if(!b)return;
  b.innerHTML=svg;b.style.fontSize="";const t=b.getAttribute("title")||"";b.setAttribute("title",({kMesBtn:"Messen",kVierBtn:"Viereck",kKreisBtn:"Kreis",kRueckBtn:"Rückgängig"})[id]+": "+t);L.appendChild(b)});
[["trend","Trendlinie: von einem Punkt zum anderen ziehen"],["pfeil","Pfeil: von A nach B ziehen"],["hlinie","Horizontale Linie: waagerecht zwischen zwei Zeitpunkten ziehen"],["strahl","Horizontaler Strahl: einmal klicken, die Linie läuft nach rechts weiter"],["pfad","Pfad: Punkt für Punkt anklicken, zum Beenden den letzten Punkt doppelt klicken oder Enter drücken"],["kanal","Parallelkanal: zwei Punkte für die Linie klicken, ein dritter Klick legt die parallele Linie fest"],["fib","Fibonacci-Retracement: von A nach B ziehen, Stufen 0, 0,5, 0,618, 0,786 und 1"]].forEach(([f,t])=>{const b=document.createElement("button");b.className="knopf";b.id="kLin_"+f;b.title=t;b.innerHTML=IC[f];b.onclick=()=>kLinKlick(f);L.insertBefore(b,document.getElementById("kRueckBtn"))});
CW.appendChild(L);
const grp=document.querySelector(".kctb .kgrp");if(grp&&!grp.children.length)grp.style.display="none";
const SK="kZLeiste3";
// Grundeinstellung: im Chart mittig am linken Rand. Solange sie dort liegt, ruecken Positionszeile, SL/TP und ihre X nach rechts (kZLinks).
window.kZLinks=()=>L.dataset.x===undefined&&L.offsetWidth?(L.offsetWidth+2)/(typeof KSC==="number"&&KSC||1):0;
function lagePruefen(){const w=CW.clientWidth,h=CW.clientHeight;let x=parseFloat(L.dataset.x),y=parseFloat(L.dataset.y);
  if(!isFinite(x)||!isFinite(y)){L.style.left="2px";L.style.top=Math.max(0,(h-24-L.offsetHeight)/2)+"px";return}
  x=Math.max(0,Math.min(x,Math.max(0,w-L.offsetWidth)));y=Math.max(0,Math.min(y,Math.max(0,h-L.offsetHeight-24)));L.style.left=x+"px";L.style.top=y+"px";L.dataset.x=x;L.dataset.y=y}
try{const o=JSON.parse(localStorage.getItem(SK)||"null");if(o&&o.x>=24){L.dataset.x=o.x;L.dataset.y=o.y}}catch(e){}
lagePruefen();addEventListener("resize",lagePruefen);setInterval(lagePruefen,1500);
L.querySelector(".grip").addEventListener("mousedown",e=>{e.preventDefault();const sx=e.clientX,sy=e.clientY,x0=L.offsetLeft,y0=L.offsetTop;
  const mv=ev=>{L.dataset.x=x0+(ev.clientX-sx);L.dataset.y=y0+(ev.clientY-sy);lagePruefen()};
  const up=()=>{removeEventListener("mousemove",mv);removeEventListener("mouseup",up);try{if(+L.dataset.x<24){delete L.dataset.x;delete L.dataset.y;localStorage.removeItem(SK);lagePruefen()}else localStorage.setItem(SK,JSON.stringify({x:+L.dataset.x,y:+L.dataset.y}))}catch(e){}};
  addEventListener("mousemove",mv);addEventListener("mouseup",up)});
["mousedown","click"].forEach(t=>L.addEventListener(t,e=>e.stopPropagation()));
// ---- Auge: Zeichnungen ausblenden oder Chart komplett clean ----
const AB=document.createElement("button");AB.id="kAugeBtn";AB.className="knopf";L.appendChild(AB);
{const rb=document.getElementById("kRueckBtn");if(rb)L.insertBefore(rb,AB)}   // Rueckgaengig-Pfeil sitzt ganz unten, direkt ueber dem Auge
const AM=document.createElement("div");AM.id="kAugeMenu";CW.appendChild(AM);
["mousedown","click"].forEach(t=>AM.addEventListener(t,e=>e.stopPropagation()));
const SICHT=["Alles anzeigen","Zeichnungen ausblenden","Chart komplett clean"];
function augeZeigen(){AB.innerHTML=KSICHT?IC.auge1:IC.auge0;AB.classList.toggle("an",!!KSICHT);AB.title="Ansicht: "+SICHT[KSICHT]+" (Kerzen, Positionen, Orders und SL/TP bleiben immer sichtbar)";
  AM.innerHTML=SICHT.map((t,i)=>`<button class="${i===KSICHT?"an":""}" onclick="kSichtSetzen(${i})">${t}</button>`).join("")}
window.kSichtSetzen=n=>{KSICHT=n;try{localStorage.setItem("kSicht",n)}catch(e){}
  if(n){if(typeof KV!=="undefined")KV.sel=null;if(typeof KL!=="undefined")KL.sel=KL.hov=null;if(typeof KM!=="undefined")KM.sel=null;if(typeof kMessEnde==="function"&&KM.on)kMessEnde();if(typeof kVierAus==="function")kVierAus();if(typeof kLinAus==="function")kLinAus()}
  AM.style.display="none";augeZeigen();chartZeichnen();if(typeof kWolkeZeichnen==="function")kWolkeZeichnen()};
AB.onclick=()=>{if(AM.style.display==="flex"){AM.style.display="none";return}AM.style.display="flex";
  AM.style.left=Math.min(L.offsetLeft+L.offsetWidth+6,CW.clientWidth-AM.offsetWidth-4)+"px";AM.style.top=Math.max(2,Math.min(L.offsetTop+AB.offsetTop-AM.offsetHeight/2+AB.offsetHeight/2,CW.clientHeight-AM.offsetHeight-26))+"px"};
addEventListener("mousedown",()=>{AM.style.display="none"});
// wer ein Werkzeug anklickt, will seine Zeichnungen sehen
L.addEventListener("click",e=>{const b=e.target.closest("button");if(b&&b!==AB&&KSICHT)kSichtSetzen(0)},true);
augeZeigen();
// ---- Knopf oben rechts neben Vollbild: die ganze Zeichenleiste ein- oder ausschalten (gilt auch fuer den zweiten Chart) ----
{const css2=document.createElement("style");css2.textContent="html.kzaus #kZL,html.kzaus #kAugeMenu{display:none!important}#kZAusBtn.an{background:var(--akz);color:#fff;border-color:var(--akz)}";document.head.appendChild(css2);
const nach=document.getElementById("kVollBtn");
let knopf=null;if(nach){knopf=document.createElement("button");knopf.type="button";knopf.id="kZAusBtn";knopf.className="knopf";knopf.style.cssText="padding:2px 10px;font-size:.8rem";knopf.textContent="Werkzeuge";nach.after(knopf)}
const lesen=()=>{try{return localStorage.getItem("kZAus")==="1"}catch(e){return false}};
function anwenden(aus){
  if(aus){if(typeof kMessEnde==="function"&&typeof KM!=="undefined"&&KM.on)kMessEnde();if(typeof kVierAus==="function")kVierAus();if(typeof kLinAus==="function")kLinAus();AM.style.display="none"}
  document.documentElement.classList.toggle("kzaus",aus);
  if(knopf){knopf.classList.toggle("an",!aus);knopf.setAttribute("aria-pressed",String(!aus));knopf.title=aus?"Zeichenleiste im Chart einblenden":"Zeichenleiste im Chart ausblenden (deine Zeichnungen bleiben sichtbar)"}
  if(!aus)lagePruefen();if(typeof chartZeichnen==="function")try{chartZeichnen()}catch(e){}}
if(knopf)knopf.onclick=()=>{const aus=!lesen();try{localStorage.setItem("kZAus",aus?"1":"0")}catch(e){}anwenden(aus)};
addEventListener("storage",e=>{if(e.key==="kZAus")anwenden(lesen())});
anwenden(lesen())}
// ---- Leiste 2: ueber der gewaehlten Zeichnung ----
const S=document.createElement("div");S.id="kZS";CW.appendChild(S);
const P=document.createElement("div");P.id="kZP";CW.appendChild(P);
["mousedown","click"].forEach(t=>{S.addEventListener(t,e=>e.stopPropagation());P.addEventListener(t,e=>e.stopPropagation())});
const DIK=[1,2,3,4,6];
// Farbfeld wie bei TradingView: Graustufen, kraeftige Farben, darunter Stufen von hell nach dunkel
const GRAU=["#ffffff","#d9d9d9","#b8b8b8","#9c9c9c","#808080","#666666","#4a4a4a","#2e2e2e","#141414","#000000"];
const BUNT=["#f23645","#ff9800","#ffeb3b","#4caf50","#089981","#00bcd4","#2962ff","#673ab7","#9c27b0","#e91e63"];
const misch=(c,z,a)=>"#"+[1,3,5].map(i=>Math.round(parseInt(c.substr(i,2),16)*(1-a)+z*a).toString(16).padStart(2,"0")).join("");
const STUFEN=[[255,.75],[255,.6],[255,.4],[255,.2],[0,.15],[0,.35],[0,.55]].map(([z,a])=>BUNT.map(c=>misch(c,z,a)));
let popFeld=null,popWer="",stand="";
const aktuell=()=>{if(typeof kVierGew==="function"){const v=kVierGew();if(v)return{typ:"v",v}}
  if(typeof kLinGew==="function"){const l=kLinGew();if(l)return{typ:"l",l}}
  if(typeof KM!=="undefined"&&KM.sel&&KM.liste.includes(KM.sel)&&CH&&KM.sel.sym===CH.sym)return{typ:"m",m:KM.sel};return null};
window.kZFarbe=(feld)=>{popFeld=popFeld===feld?null:feld;stand="";kZSZeichnen()};
window.kZWert=(feld,wert)=>{const a=aktuell();if(!a||(a.v||a.l||a.m).lock)return;if(a.typ==="l")kLinWert(feld,wert);else if(a.typ==="v")kVierWert(feld,wert);else{a.m[feld]=wert;chartZeichnen()}};
window.kZSetze=(feld,wert)=>{kZWert(feld,wert);stand="";kZSZeichnen()};
window.kZDeck=(feld,wert)=>{kZWert(feld,wert);const t=P.querySelector(".dk span");if(t)t.textContent=wert+"%"};
window.kZDicke=(d)=>{const a0=aktuell(),v=a0&&(a0.v||a0.l);if(!v||v.lock)return;const std=a0.typ==="l"?2:v.form==="kreis"?2.5:1.5,aktuellD=v.dk||std,i=DIK.indexOf(aktuellD);let n;
  if(i<0)n=d>0?DIK.find(x=>x>aktuellD)||DIK[DIK.length-1]:[...DIK].reverse().find(x=>x<aktuellD)||DIK[0];else n=DIK[Math.max(0,Math.min(DIK.length-1,i+d))];
  kZWert("dk",n);stand="";kZSZeichnen()};
window.kZEinst=()=>{const a=aktuell();if(!a||a.typ==="m")return;if(a.typ==="v"){const r=S.getBoundingClientRect();popFeld=null;stand="";kVierBox_(r.left,r.bottom+4);return}popFeld=popFeld==="set"?null:"set";stand="";kZSZeichnen()};
window.kZStil=s=>{kLinWert("stil",s);stand="";kZSZeichnen()};
window.kZMitte=(r,s)=>{const a=aktuell();if(!a||a.typ!=="l")return;const l=a.l;l.mi=Object.assign({25:kMi(l,25),50:kMi(l,50),75:kMi(l,75)},l.mi||{});l.mi[r]=s;kLinMerken();stand="";chartZeichnen();kZSZeichnen()};
window.kZAlle=()=>{const a=aktuell();if(!a)return;const o=a.v||a.l||a.m;o.alle=a.typ==="m"?!o.alle:o.alle===false;if(a.typ==="m"){o.geteilt=o.alle;o.sig=null;if(!o.id)o.id="m"+Date.now()+"-"+Math.floor(Math.random()*1000);if(o.alle)KM.weg.delete(o.id);else KM.weg.add(o.id);kMessSchreiben()}if(a.typ==="v")kVierMerken();else if(a.typ==="l")kLinMerken();stand="";chartZeichnen();kZSZeichnen()};
window.kZSchloss=()=>{const a=aktuell();if(!a)return;if(a.typ==="v"){a.v.lock=!a.v.lock;kVierMerken()}else if(a.typ==="l"){a.l.lock=!a.l.lock;kLinMerken()}else a.m.lock=!a.m.lock;stand="";chartZeichnen();kZSZeichnen()};
window.kZLoeschen=()=>{const a=aktuell();if(!a)return;if(a.typ==="v")kVierWeg(a.v.id);else if(a.typ==="l")kLinWeg(a.l.id);else{kMessWeg(a.m);KM.sel=null}stand="";kZSZeichnen()};
function kZSZeichnen(){const a=aktuell();
  if(!a||!CHY||!CHV||(typeof KV!=="undefined"&&(KV.on||KV.neu))||(typeof KL!=="undefined"&&(KL.on||KL.neu))){S.style.display="none";P.style.display="none";stand="";return}
  let l;if(a.typ==="v"){if(typeof kVierLage!=="function")return;l=kVierLage(a.v)}else if(a.typ==="l")l=kLinLage(a.l);else l=a.m.lage;if(!l){S.style.display="none";P.style.display="none";return}
  const o=a.v||a.l||a.m,lock=!!o.lock,wer=a.typ+(o.id||"");if(wer!==popWer){popWer=wer;popFeld=null}
  const dk=a.typ==="v"?(a.v.dk||(a.v.form==="kreis"?2.5:1.5)):a.typ==="l"?(a.l.dk||2):0,rc=a.typ!=="m"?o.rc:(o.rc||(o.b.p>=o.a.p?"#22c55e":"#ef4444")),fc=a.typ==="v"?a.v.fc:"";
  const ueberall=a.typ==="m"?!!o.alle:o.alle!==false,neu=[a.typ,a.typ!=="m"?o.id:"m",ueberall,o.stil||"",lock,dk,rc,fc,popFeld].join("|");
  if(neu!==stand){stand=neu;let h="";
    if(a.typ==="m")h+=`<button title="Farbe" ${lock?"disabled":""} onclick="kZFarbe('rc')">${IC.stift}<span class="strich" style="background:${rc}"></span></button><span class="trenn"></span>`;
    if(a.typ!=="m"){
      h+=`<button title="${a.typ==="l"?"Linienfarbe":"Rahmenfarbe"}" ${lock?"disabled":""} onclick="kZFarbe('rc')">${IC.stift}<span class="strich" style="background:${rc}"></span></button>`;
      if(a.typ==="v")h+=`<button title="Füllfarbe" ${lock?"disabled":""} onclick="kZFarbe('fc')">${IC.fuell}<span class="strich" style="background:${fc}"></span></button>`;h+=`<span class="trenn"></span>`;
      h+=`<button title="Dünner" ${lock?"disabled":""} onclick="kZDicke(-1)">−</button><span class="dik">${dk} px</span><button title="Dicker" ${lock?"disabled":""} onclick="kZDicke(1)">+</button><span class="trenn"></span>`}
    if(a.typ!=="m")h+=`<button title="Einstellungen" onclick="kZEinst()">${IC.zahn}</button>`;
    h+=`<button title="${ueberall?"Wird auch in den anderen Zeitebenen angezeigt. Klicken: nur noch hier zeigen":"Nur in dieser Zeitebene sichtbar. Klicken: auch in den anderen Zeitebenen anzeigen"}" style="${ueberall?"background:color-mix(in srgb,var(--akz) 35%,transparent)":"opacity:.6"}" onclick="kZAlle()">${IC.auge}</button><span class="trenn"></span>`;
    h+=`<button title="${lock?"Entsperren: Zeichnung wieder verschiebbar und löschbar":"Sperren: Zeichnung kann nicht verschoben oder gelöscht werden"}" onclick="kZSchloss()">${lock?IC.zu:IC.auf}</button>`;
    h+=`<button title="Löschen (mit ↶ zurückholen)" ${lock?"disabled":""} onclick="kZLoeschen()">${IC.korb}</button>`;
    S.innerHTML=h}
  S.style.display="flex";
  const k=KSC||1,cv=document.getElementById("kCv"),ox=cv.offsetLeft,oy=cv.offsetTop;
  let x=ox+Math.max(0,l.x1)*k,y=oy+l.y1*k-S.offsetHeight-8;if(a.typ==="m"&&l.by!=null)y=Math.min(y,oy+l.by*k-S.offsetHeight-6);
  if(y<oy+2)y=oy+Math.max(l.y2,l.y1)*k+8;
  x=Math.max(4,Math.min(x,CW.clientWidth-S.offsetWidth-4));y=Math.max(2,Math.min(y,CW.clientHeight-S.offsetHeight-26));
  S.style.left=x+"px";S.style.top=y+"px";
  if(popFeld==="set"&&a.typ==="l"){const key="set|"+o.id+"|"+(o.stil||"")+"|"+(o.form==="kanal"?[25,50,75].map(r=>kMi(o,r)).join(""):"");if(P.dataset.key!==key){P.dataset.key=key;P.className="";P.innerHTML=[["","Durchgezogen"],["g","Gestrichelt"],["p","Gepunktet"]].map(([k,t])=>`<button style="width:100%;height:auto;padding:5px 8px;text-align:left;border-radius:6px;font-size:.8rem;background:${(o.stil||"")===k?"color-mix(in srgb,var(--akz) 30%,transparent)":"transparent"};color:var(--txt)" onclick="kZStil('${k}')">${t}${(o.stil||"")===k?" ✓":""}</button>`).join("")+(o.form==="kanal"?`<div style="font-size:.72rem;opacity:.7;margin:6px 4px 2px">Teilungslinien im Kanal</div>`+[25,50,75].map(r=>`<div style="display:flex;align-items:center;gap:3px;padding:2px 4px"><span style="width:34px;font-size:.78rem">${r} %</span>`+[["x","Aus"],["","—"],["g","- -"],["p","···"]].map(([k,t])=>`<button style="width:auto;height:auto;padding:3px 7px;border-radius:5px;font-size:.78rem;background:${kMi(o,r)===k?"color-mix(in srgb,var(--akz) 35%,transparent)":"transparent"};color:var(--txt)" onclick="kZMitte(${r},'${k}')">${t}</button>`).join("")+`</div>`).join(""):"")}
    P.style.display="flex";popLage(x+40,y)}
  else if((popFeld==="rc"||(popFeld==="fc"&&a.typ==="v"))&&!lock){const cur=popFeld==="fc"?fc:rc,dfeld=popFeld==="fc"?"deck":"ro",deck=o[dfeld]==null?100:o[dfeld],key=popFeld+"|"+a.typ+"|"+(o.id||"m");
    if(P.dataset.key!==key){P.dataset.key=key;P.className="pal";
      const reihe=(L,k)=>`<div class="gr${k||""}">${L.map(f=>`<button data-f="${f}" title="${f}" style="background:${f}" onclick="kZSetze('${popFeld}','${f}')"></button>`).join("")}</div>`;
      P.innerHTML=reihe(GRAU)+reihe(BUNT," erst")+STUFEN.map(r=>reihe(r)).join("")+`<div class="lin"></div><div><button class="plus" title="Eigene Farbe" onclick="this.nextElementSibling.click()">+</button><input type="color" style="position:absolute;width:0;height:0;opacity:0" value="${/^#[0-9a-f]{6}$/i.test(cur)?cur:"#2962ff"}" oninput="kZWert('${popFeld}',this.value)"></div><div style="font-size:.78rem;color:var(--mut)">Deckkraft</div><div class="dk"><input type="range" min="0" max="100" step="5" value="${deck}" oninput="kZDeck('${dfeld}',+this.value)"><span>${deck}%</span></div>`}
    if(P.dataset.cur!==cur||!P.querySelector(".gr button.an")){P.dataset.cur=cur;P.querySelectorAll(".gr button").forEach(b=>b.classList.toggle("an",b.dataset.f===cur));const r=P.querySelector(".dk input");if(r)r.style.background=`linear-gradient(to right,transparent,${cur})`}
    P.style.display="flex";popLage(x,y)}
  else{P.style.display="none";P.dataset.key=""}}
// Farbfeld unter die Leiste, bei wenig Platz darueber, immer ganz im Chart
function popLage(x,y){const h=P.offsetHeight,w=P.offsetWidth;let t=y+S.offsetHeight+4;if(t+h>CW.clientHeight-4)t=y-h-4;if(t<2)t=Math.max(2,CW.clientHeight-h-4);
  P.style.left=Math.max(4,Math.min(x,CW.clientWidth-w-4))+"px";P.style.top=t+"px"}
setInterval(()=>{try{kZSZeichnen()}catch(e){}},150);
addEventListener("keydown",e=>{if(e.key==="Escape"){popFeld=null;if(typeof KM!=="undefined")KM.sel=null}});
})();
