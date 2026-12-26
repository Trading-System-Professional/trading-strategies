/* ---------- Preislinien je Markt: Abstand und Dicke von fein / mittel / stark ---------- */
const KPLTF={"30s":{k:1,m:1,g:1},"1m":{k:1,m:1,g:1},"2m":{k:.9,m:1,g:1},"3m":{k:.75,m:1,g:1},"5m":{k:.55,m:.9,g:1},"15m":{k:.3,m:.75,g:.9},"30m":{k:0,m:.6,g:.85},"1h":{k:0,m:.45,g:.8},"4h":{k:0,m:0,g:.7},"1d":{k:0,m:0,g:.6},"1w":{k:0,m:0,g:.5}};   // je hoeher der Zeitrahmen, desto weniger Gewicht fuer die kleinen Linien (0 = nur noch normale Gitterlinie)
function kPLStd(p){const e=Math.floor(Math.log10(Math.max(p,1e-9))),g=Math.pow(10,e-1);return{k:{u:g/4,w:3},m:{u:g/2,w:3},g:{u:g,w:6}}}   // Gold (ca. 3500): 25 / 50 / 100; Bitcoin (ca. 90000): 250 / 500 / 1000
function kPLAlle(){try{const m=JSON.parse(localStorage.getItem("kPL")||"{}");return m&&typeof m==="object"?m:{}}catch(e){return {}}}
(function(){try{const m=kPLAlle();let neu=false;["GC=F","MGC=F"].forEach(sy=>{if(!m[sy]){m[sy]={k:{u:25,w:3},m:{u:50,w:3},g:{u:100,w:5}};neu=true}});
  if(localStorage.getItem("kPLw5")!=="1"){["GC=F","MGC=F"].forEach(sy=>{if(m[sy]&&m[sy].g){m[sy].g.w=5;neu=true}});localStorage.setItem("kPLw5","1")}   // einmalig: 100er-Linien bei Gold (Mikro-Gold und XAUUSD) auf Staerke 5, danach frei aenderbar
  if(neu)localStorage.setItem("kPL",JSON.stringify(m))}catch(e){}})();   // Gold: die bisherigen Werte fest gespeichert
const kPLKey=()=>{const s=(CH&&CH.sym)||"";return s==="GC=F"?"MGC=F":s};   // Gold Spot nutzt die Preislinien von Gold Mikro
function kPLHol(){const p=CH&&CH.bars&&CH.bars.length?CH.bars[CH.bars.length-1][4]:1000,std=kPLStd(p),me=kPLAlle()[kPLKey()]||{};
  const f=k=>Object.assign({},std[k],me[k]);return{k:f("k"),m:f("m"),g:f("g")}}
function kPLSpeichern(){const sym=kPLKey();if(!sym)return;const a=kPLAlle(),o={};
  [["k","plk"],["m","plm"],["g","plg"]].forEach(([key,id])=>{const u=parseFloat($(id+"u").value),w=parseFloat($(id+"w").value);o[key]={};if(u>0)o[key].u=u;if(w>0)o[key].w=Math.min(14,w)});
  a[sym]=o;try{localStorage.setItem("kPL",JSON.stringify(a))}catch(e){}chartZeichnen()}
function kPLZurueck(){const sym=kPLKey();const a=kPLAlle();delete a[sym];try{localStorage.setItem("kPL",JSON.stringify(a))}catch(e){}kPLFuellen();chartZeichnen()}
function kPLFuellen(){const b=$("kPLBox");if(!b||b.style.display!=="block")return;const L=kPLHol(),name=(KD&&KD.markt&&KD.markt.name)||(CH&&CH.sym)||"";
  const zeile=(t,k,id)=>`<div style="display:grid;grid-template-columns:5.2rem 1fr auto 1fr;gap:6px;align-items:center;margin:6px 0"><b>${t}</b><input id="${id}u" type="number" step="any" min="0" value="${+L[k].u.toPrecision(6)}" onchange="kPLSpeichern()" title="Linie bei jedem Vielfachen dieser Zahl"><span class="klein">Dicke</span><input id="${id}w" type="number" step="0.5" min="0.5" max="14" value="${L[k].w}" onchange="kPLSpeichern()"></div>`;
  b.innerHTML=`<div style="font-weight:700;margin-bottom:2px">Preislinien · ${esc(name)}</div><div class="klein">Gilt nur für diesen Markt und wird gemerkt. Eine Linie liegt bei jedem Vielfachen der Zahl; trifft mehrere zu, gilt die stärkste.</div>`+zeile("Fein alle","k","plk")+zeile("Mittel alle","m","plm")+zeile("Stark alle","g","plg")+`<div style="display:flex;gap:8px;margin-top:8px"><button class="knopf" onclick="kPLZurueck()" title="Automatische Werte für diesen Markt (nach der Preishöhe)">Standard</button><button class="knopf" onclick="$('kPLBox').style.display='none'">Schließen</button></div>`}
function kPLZeigen(e){if(e)e.stopPropagation();let b=$("kPLBox");if(!b){b=document.createElement("div");b.id="kPLBox";document.body.appendChild(b);
    document.addEventListener("click",ev=>{const bx=$("kPLBox");if(bx&&bx.style.display==="block"&&!bx.contains(ev.target)&&ev.target.id!=="kPLBtn")bx.style.display="none"});
    document.addEventListener("keydown",ev=>{if(ev.key==="Escape"&&$("kPLBox"))$("kPLBox").style.display="none"})}
  if(b.style.display==="block"){b.style.display="none";return}
  const bt=$("kPLBtn").getBoundingClientRect();b.style.left=Math.max(8,Math.min(bt.right-330,innerWidth-340))+"px";b.style.top=(bt.bottom+6)+"px";b.style.display="block";kPLFuellen()}

/* ---------- Extrem breiter Monitor: "Trading Insights" unter "Leistung", "Konto einstellen" unter "Gewinn- und Verlustrechnung" (so musst du in der mittleren Karte nicht scrollen) ---------- */
const KUL={};
function kUltraLayout(){
  const ultra=!!(window.matchMedia&&matchMedia('(min-aspect-ratio: 9/4)').matches);
  const ins=$("kalIns"),set=document.querySelector("#kKontoKarte .ksSet")||document.querySelector("#kDalSet .ksSet")||document.querySelector("#kSetUnten .ksSet"),zi=$("kLeistungIns"),zs=$("kDalSet"),su=$("kSetUnten"),sk=$("kSetKarte");
  if(!ins||!set||!zi||!zs)return;
  if(!KUL.heim){KUL.heim={ins:{p:ins.parentNode,n:ins.nextSibling},set:{p:set.parentNode,n:set.nextSibling}}}
  if(ultra){if(ins.parentNode!==zi)zi.appendChild(ins)}
  else{const h=KUL.heim;if(ins.parentNode!==h.ins.p)h.ins.p.insertBefore(ins,h.ins.n&&h.ins.n.parentNode===h.ins.p?h.ins.n:null);}
  if(su&&set.parentNode!==su)su.appendChild(set);if(sk)sk.style.display="";   // "Konto einstellen" steht immer direkt unter der Gewinn- und Verlustrechnung
}
function kKalHoehe(){   // 49-Zoll: Die Kalender-Karte ist genau so hoch wie die Karte mit "Trading Insights" (endet an deren Unterkante), auch wenn rechts "Konto einstellen" aufgeklappt wird
  const k=$("kKontoKarte"),l=$("kLeistung"),dc=$("kRechts"),tw=document.querySelector("#kalIns .tiWrap");if(!k||!l)return;
  const ultra=!!(window.matchMedia&&matchMedia('(min-aspect-ratio: 9/4)').matches);
  if(ultra&&l.offsetHeight>0){k.style.alignSelf="start";const kt=k.getBoundingClientRect().top;k.style.height=Math.max(300,(tw?tw.getBoundingClientRect().bottom+10:l.getBoundingClientRect().bottom)-kt)+"px";k.style.overflow="hidden";if(dc){dc.style.alignSelf="start";dc.style.height=k.style.height;dc.style.overflowY="auto";dc.style.overflowX="hidden"}}else{k.style.alignSelf="";k.style.height="";k.style.overflow="";if(dc){dc.style.alignSelf="";dc.style.height="";dc.style.overflowY="";dc.style.overflowX=""}}
}
try{const l_=$("kLeistung"),i_=$("kalIns");if(window.ResizeObserver){const ro=new ResizeObserver(kKalHoehe);if(l_)ro.observe(l_);if(i_)ro.observe(i_)}if(i_&&window.MutationObserver)new MutationObserver(()=>setTimeout(kKalHoehe,50)).observe(i_,{childList:true});addEventListener("resize",kKalHoehe);if(window.matchMedia)matchMedia("(min-aspect-ratio: 9/4)").addEventListener("change",kKalHoehe);setTimeout(kKalHoehe,300)}catch(e){console.error(e)}
try{kUltraLayout();addEventListener("resize",kUltraLayout);if(window.matchMedia)matchMedia("(min-aspect-ratio: 9/4)").addEventListener("change",kUltraLayout)}catch(e){console.error(e)}
/* ---------- Kerzenfarben ---------- */
const KF_PRESETS=[
 {n:"01 · Classic Trading · Grün / Rot",u:["#26A69A","#26A69A"],d:["#EF5350","#EF5350"]},
 {n:"Schwarz / Blau · deine Idee",u:["#1d4ed8","#1d4ed8"],d:["#000000","#000000"]},
 {n:"02 · Monochrome · Weiß / Grau",u:["#FFFFFF","#FFFFFF"],d:["#707782","#707782"]},
 {n:"03 · Midnight Blue · Blau / Eisweiß",u:["#3399FF","#3399FF"],d:["#DCE6F1","#DCE6F1"]},
 {n:"04 · Blue & Black · Royalblau / Silber",u:["#1769FF","#1769FF"],d:["#AAB4C4","#AAB4C4"]},
 {n:"05 · Violet Haze · Violett / Pink",u:["#B56BFF","#B56BFF"],d:["#FF75C8","#FF75C8"]},
 {n:"06 · Vaporwave · Cyan / Magenta",u:["#00FFFF","#00FFFF"],d:["#FF00FF","#FF00FF"]},
 {n:"07 · Ocean · Türkis / Marineblau",u:["#20B2AA","#20B2AA"],d:["#1E3A5F","#1E3A5F"]},
 {n:"08 · Neon · Neongrün / Neonrot",u:["#39FF14","#39FF14"],d:["#FF073A","#FF073A"]},
 {n:"09 · Lavender · Lavendel / Rosé",u:["#C4A1FF","#C4A1FF"],d:["#D9A6C7","#D9A6C7"]},
 {n:"10 · Ice Blue · Eisblau / Tiefblau",u:["#B3E5FC","#B3E5FC"],d:["#0277BD","#0277BD"]},
 {n:"11 · Türkis / Dunkelrot",u:["#007F73","#007F73"],d:["#C0392B","#C0392B"]},
 {n:"12 · Blau / Orange",u:["#1D4ED8","#1D4ED8"],d:["#C2410C","#C2410C"]},
 {n:"13 · Waldgrün / Bordeaux",u:["#166534","#166534"],d:["#9F1239","#9F1239"]},
 {n:"14 · Weiß / Schwarz (mit Rand)",u:["#FFFFFF","--txt"],d:["#111827","--txt"]},
 {n:"15 · Violett / Ocker",u:["#6D28D9","#6D28D9"],d:["#B45309","#B45309"]},
 {n:"16 · Lila / Koralle",u:["#957FEF","#957FEF"],d:["#D99A86","#D99A86"]},
 {n:"17 · Himmelblau / Pink",u:["#6FD3F7","#6FD3F7"],d:["#FF6FA2","#FF6FA2"]},
 {n:"18 · Mintgrün / Dunkelrot",u:["#4DB089","#4DB089"],d:["#CC4F4F","#CC4F4F"]},
 {n:"19 · Smaragdgrün / Magenta",u:["#008F6B","#008F6B"],d:["#C02678","#C02678"]},
 {n:"20 · Goldgelb / Anthrazit",u:["#E5AE24","#E5AE24"],d:["#424B54","#424B54"]}];
// Anzeige nach Farbfamilie sortiert (die Nummern im Speicher bleiben gleich, damit deine gewaehlte Farbe erhalten bleibt)
const KF_GRUPPEN=[["Grün / Rot",[0,8,11,13,18]],["Grün / andere Gegenfarbe",[19,7]],["Blau",[1,4,3,12,10,17,6]],["Violett / Lila",[5,9,16,15]],["Hell, Dunkel und Gold",[2,14,20]]];
let KF={i:0,u:null,d:null};try{const v=JSON.parse(localStorage.getItem("kKf")||"null");if(v&&typeof v==="object")KF=Object.assign(KF,v)}catch(e){}
const kKfSave=(ohneSync)=>{try{localStorage.setItem("kKf",JSON.stringify(KF))}catch(e){}if(ohneSync!==true){try{const w=window.KLINKS?parent:(document.querySelector("#kLinksBox iframe")||{}).contentWindow;if(w&&w.kKfUebernehmen)w.kKfUebernehmen(JSON.stringify(KF))}catch(e){}}};   // Farbe im einen Chart geaendert: der andere (15 Min / 1 Min) uebernimmt sie sofort
function kKfUebernehmen(j){try{KF=Object.assign({i:0,u:null,d:null},JSON.parse(j));kKfSave(true);if($("kKfBox"))kKfBauen();chartZeichnen()}catch(e){}}
function kKfFarben(C){const r=v=>v&&String(v).startsWith("--")?C(v):v,p=KF.u&&KF.d?{u:KF.u,d:KF.d}:(KF_PRESETS[KF.i]||KF_PRESETS[0]);return{uf:r(p.u[0]),ub:r(p.u[1]),df:r(p.d[0]),db:r(p.d[1])}}
const kHex=c=>{try{const x=document.createElement("canvas").getContext("2d");x.fillStyle=c;const v=x.fillStyle;return v.startsWith("#")?v:"#000000"}catch(e){return"#000000"}};
function kKfMini(p,C){const r=v=>String(v).startsWith("--")?C(v):v,uf=r(p.u[0]),ub=r(p.u[1]),df=r(p.d[0]),db=r(p.d[1]);
  return `<svg width="50" height="26" viewBox="0 0 50 26" style="background:#0b1220;border-radius:6px"><g><line x1="14" y1="3" x2="14" y2="23" stroke="${ub}"/><rect x="9" y="8" width="10" height="11" fill="${uf==="transparent"?"none":uf}" stroke="${ub}"/></g><g><line x1="36" y1="3" x2="36" y2="23" stroke="${db}"/><rect x="31" y="6" width="10" height="13" fill="${df==="transparent"?"none":df}" stroke="${db}"/></g></svg>`}
function kKfZeigen(e){if(e)e.stopPropagation();let b=$("kKfBox");if(!b){b=document.createElement("div");b.id="kKfBox";document.body.appendChild(b);
    document.addEventListener("click",ev=>{const bx=$("kKfBox");if(bx&&bx.style.display==="block"&&!bx.contains(ev.target)&&ev.target.id!=="kKfBtn")bx.style.display="none"});
    document.addEventListener("keydown",ev=>{if(ev.key==="Escape"&&$("kKfBox"))$("kKfBox").style.display="none"})}
  if(b.style.display==="block"){b.style.display="none";return}
  const bt=$("kKfBtn").getBoundingClientRect();b.style.left=Math.max(8,Math.min(bt.left,innerWidth-318))+"px";b.style.top=(bt.bottom+6)+"px";b.style.display="block";kKfBauen()}
function kKfBauen(){const b=$("kKfBox");if(!b)return;const cs=getComputedStyle(document.documentElement),C=n=>cs.getPropertyValue(n).trim(),f=kKfFarben(C),eigen=!!(KF.u&&KF.d);
  const fm=KF.f||"n";
  b.innerHTML='<div style="font-weight:700;margin-bottom:6px">Kerzenform</div><div style="display:flex;gap:6px;margin-bottom:8px">'+[["n","Normal"],["ha","Heikin Ashi"],["re","Renko"]].map(([k,t])=>`<button class="knopf ${fm===k?"an":""}" onclick="kFormWahl('${k}')">${t}</button>`).join("")+'</div>'+(fm==="re"?'<div class="klein" style="margin-bottom:6px">Ziegelgröße (Vielfaches der durchschnittlichen Kerzenspanne):</div><div style="display:flex;gap:6px;margin-bottom:6px">'+[[.25,"Klein"],[.5,"Mittel"],[1,"Groß"]].map(([k,t])=>`<button class="knopf ${(KF.rg||.5)===k?"an":""}" onclick="kRenkoG(${k})">${t}</button>`).join("")+'</div><div class="klein" style="margin-bottom:6px">Wolke, Dreiecke und Signaltöne sind hier aus – dafür auf „Normal“ stellen.</div>':"")+'<div style="font-weight:700;margin-bottom:6px">Kerzenfarben</div>'+KF_GRUPPEN.map(([t,ids])=>`<div class="kfgr">${t}</div>`+ids.map(i=>{const p=KF_PRESETS[i];return `<button class="kfp ${!eigen&&KF.i===i?"an":""}" onclick="kKfWahl(${i})">${kKfMini(p,C)}<span>${esc(p.n)}</span></button>`}).join("")).join("")+
   `<div class="kfcol"><span>Long: Füllung</span><input type="color" id="kfUf" value="${kHex(f.uf)}" oninput="kKfEigen()"><span>Long: Rand und Docht</span><input type="color" id="kfUb" value="${kHex(f.ub)}" oninput="kKfEigen()"><span>Short: Füllung</span><input type="color" id="kfDf" value="${kHex(f.df)}" oninput="kKfEigen()"><span>Short: Rand und Docht</span><input type="color" id="kfDb" value="${kHex(f.db)}" oninput="kKfEigen()"></div>`+
   `<div class="klein" style="margin-top:6px">${eigen?"Eigene Farben aktiv.":"Wähle eine Vorlage oder stelle eigene Farben ein."}</div>`}
function kKfWahl(i){KF={i:i,u:null,d:null,f:KF.f||"n"};kKfSave();kKfBauen();chartZeichnen()}
function kKfEigen(){KF.u=[$("kfUf").value,$("kfUb").value];KF.d=[$("kfDf").value,$("kfDb").value];kKfSave();chartZeichnen()}
/* ---------- Kerzenform: Normal / Heikin Ashi / Renko (nur Ansicht; Renko blendet Wolke, Dreiecke und Signaltöne aus, weil sie an die normalen Kerzen gebunden sind) ---------- */
function kRenkoG(g){KF.rg=g;kKfSave();kKfBauen();chartZeichnen()}
function kFormWahl(f){KF.f=f;kKfSave();kKfBauen();chartZeichnen()}
function kFormAnw(){if(!CH||!CH.bars||CH.ok===false)return;if(!CH.roh){CH.roh=CH.bars;CH.ind0=CH.ind;CH.dal0=CH.dal}
  const f=KF.f||"n",rg=KF.rg||.5,R=CH.roh,n=R.length,sig=f+"|"+rg+"|"+n+"|"+(n?R[0][0]+"|"+R[n-1][4]+"|"+R[n-1][2]+"|"+R[n-1][3]:"");if(CH.fsig===sig)return;CH.fsig=sig;
  if(f==="ha"){const o=[];let po=null,pc=null;R.forEach(b=>{const c=(b[1]+b[2]+b[3]+b[4])/4,op=po==null?(b[1]+b[4])/2:(po+pc)/2;o.push([b[0],op,Math.max(b[2],op,c),Math.min(b[3],op,c),c].concat(b.slice(5)));po=op;pc=c});CH.bars=o;CH.ind=CH.ind0;CH.dal=CH.dal0}
  else if(f==="re"&&n>1){let tr=0;for(let i=0;i<n;i++){const b=R[i],p=i?R[i-1][4]:b[1];tr+=Math.max(b[2]-b[3],Math.abs(b[2]-p),Math.abs(b[3]-p))}
    const s=Math.max(tr/n*rg,(CH.tick||0)||1e-9),o=[];let top=R[0][4],bot=top,lt=0;
    for(let i=0;i<n;i++){const c=R[i][4];let t=R[i][0];for(let g=0;g<500;g++){let a,z;if(c>=top+s){a=top;z=top+s;bot=top;top=z}else if(c<=bot-s){a=bot;z=bot-s;top=bot;bot=z}else break;
      if(t<=lt)t=lt+1;lt=t;o.push([t,a,Math.max(a,z),Math.min(a,z),z,0])}}
    CH.bars=o.length?o:R;CH.ind=null;CH.dal=null}
  else{CH.bars=R;CH.ind=CH.ind0;CH.dal=CH.dal0}}
