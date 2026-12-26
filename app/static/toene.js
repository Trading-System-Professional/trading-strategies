try{KPIEP=localStorage.getItem("kPiep")!=="0"}catch(e){}
function kAudio(){try{KAU=KAU||new (window.AudioContext||window.webkitAudioContext)();if(KAU.state==="suspended")KAU.resume()}catch(e){}}
["pointerdown","keydown"].forEach(ev=>addEventListener(ev,kAudio,{passive:true}));
let KTON={kurz:{an:true,vol:50},lang:{an:true,vol:50,dauer:60},wolke:{an:true,vol:50},zu:{an:true,vol:50}};try{const t=JSON.parse(localStorage.getItem("kTon")||"{}");["kurz","lang","wolke","zu"].forEach(a=>Object.assign(KTON[a],t[a]||{}))}catch(e){}   // Einstellungen der Toene (50 % = bisherige Lautstaerke)
const kTonV=a=>Math.max(0,Math.min(100,+KTON[a].vol||0))/50;
function kTonSet(a,k,v){KTON[a][k]=v;try{localStorage.setItem("kTon",JSON.stringify(KTON))}catch(e){}}
function kTonZeigen(e){if(e)e.stopPropagation();let b=$("kTonBox");if(!b){b=document.createElement("div");b.id="kTonBox";document.body.appendChild(b);
    document.addEventListener("click",ev=>{const bx=$("kTonBox");if(bx&&bx.style.display==="block"&&!bx.contains(ev.target)&&ev.target.id!=="kTonSetBtn")bx.style.display="none"});
    document.addEventListener("keydown",ev=>{if(ev.key==="Escape"&&$("kTonBox"))$("kTonBox").style.display="none"})}
  if(b.style.display==="block"){b.style.display="none";return}
  const bt=$("kTonSetBtn").getBoundingClientRect();b.style.left=Math.max(8,Math.min(bt.left,innerWidth-318))+"px";b.style.top=(bt.bottom+6)+"px";b.style.display="block";kTonBauen()}
function kTonBauen(){const b=$("kTonBox");if(!b)return;const regler=(a,vorn)=>`<div class="ktr"><span>Lautstärke</span><input type="range" min="0" max="100" step="5" value="${KTON[a].vol}" oninput="kTonSet('${a}','vol',+this.value);this.nextElementSibling.textContent=this.value+' %'"><span>${KTON[a].vol} %</span></div>`;
  b.innerHTML='<div style="font-weight:700">Töne</div>'+
   `<div class="ktz"><label><input type="checkbox" ${KTON.kurz.an?"checked":""} onchange="kTonSet('kurz','an',this.checked)"> Kurzer Piep bei jedem Dreieck</label>${regler("kurz")}<div style="margin-top:6px"><button class="knopf" onclick="kAudio();kPiepKurzTon(true,true)">▲ Probe grün</button> <button class="knopf" onclick="kAudio();kPiepKurzTon(true,false)">▼ Probe rot</button></div></div>`+
   `<div class="ktz"><label><input type="checkbox" ${KTON.lang.an?"checked":""} onchange="kTonSet('lang','an',this.checked)"> Lange Glocke bei Aktivierung</label>${regler("lang")}
    <div class="ktr"><span>Dauer</span><select onchange="kTonSet('lang','dauer',+this.value)">${[[10,"10 Sekunden"],[30,"30 Sekunden"],[60,"1 Minute"],[120,"2 Minuten"]].map(([v,t])=>`<option value="${v}" ${+KTON.lang.dauer===v?"selected":""}>${t}</option>`).join("")}</select><span></span></div>
    <div style="margin-top:6px"><button class="knopf" onclick="kAudio();kPiepTon(1,true)">▲ Probe grün</button> <button class="knopf" onclick="kAudio();kPiepTon(1,false)">▼ Probe rot</button></div></div>`+
   `<div class="ktz"><label><input type="checkbox" ${KTON.wolke.an?"checked":""} onchange="kTonSet('wolke','an',this.checked)"> Wolke wechselt die Farbe (1 Min)</label>${regler("wolke")}<div style="margin-top:6px"><button class="knopf" onclick="kAudio();kWolkeTon(true)">▲ Probe grün</button> <button class="knopf" onclick="kAudio();kWolkeTon(false)">▼ Probe rot</button></div></div>`+
   `<div class="ktz"><label><input type="checkbox" ${KTON.zu.an?"checked":""} onchange="kTonSet('zu','an',this.checked)"> Warnton „Trades schließen“ (Wolke dreht gegen deinen Trade)</label>${regler("zu")}<div style="margin-top:6px"><button class="knopf" onclick="kAudio();kSigTon(true)">Probe Warnton</button></div></div>`+
   '<div class="klein" style="margin-top:8px">Der Knopf „Ton“ in der Leiste schaltet alle Töne ganz aus.</div>'}
function kPiepKlick(){KPIEP=!KPIEP;try{localStorage.setItem("kPiep",KPIEP?1:0)}catch(e){}const b=$("kPiepBtn");if(b)b.classList.toggle("an",KPIEP);if(KPIEP){kAudio();kPiepTon(1)}}
setTimeout(()=>{const b=$("kPiepBtn");if(b)b.classList.toggle("an",KPIEP)},0);
// Klang je Richtung: gruenes Dreieck = Toene steigen (hell), rotes Dreieck = Toene fallen (tief)
const KKLANG={lang:{auf:[523.25,783.99],ab:[392,261.63]},kurz:{auf:[523.25,659.25,783.99,1046.5],ab:[783.99,622.25,466.16,349.23]}};
function kPiepTon(anz,buy){   // anz Pieptoene, alle 2 Sekunden einer (30 Stueck = ca. 1 Minute). Gibt false zurueck, wenn der Browser den Ton noch sperrt.
  kAudio();if(!KAU||KAU.state!=="running")return false;
  for(let n=0;n<anz;n++){const t=KAU.currentTime+n*2;   // weicher Glockenton: Sinus, langsamer Einsatz, langes sanftes Ausklingen
    const noten=buy===undefined||buy===null?[[523.25,.16,0],[784,.05,0]]:KKLANG.lang[buy?"auf":"ab"].map((fr,i)=>[fr,.15,i*.38]);
    noten.forEach(([fr,g0,spaeter])=>{const t0=t+spaeter,gn=Math.max(.0001,g0*kTonV("lang"));const o=KAU.createOscillator(),v=KAU.createGain();o.type="sine";o.frequency.value=fr;
      v.gain.setValueAtTime(0.0001,t0);v.gain.linearRampToValueAtTime(gn,t0+.06);v.gain.exponentialRampToValueAtTime(0.0001,t0+.9);o.connect(v);v.connect(KAU.destination);o.start(t0);o.stop(t0+1)})}
  return true}
let KPIEP_LAST="",KPIEP_START=0,KKURZ_BIS=0;
let KPIEP_RUN=null,KPIEP_LANG_T=0;
function kPiepKurzTon(probe,buy){   // vier kurze Toene, zusammen gut 1 Sekunde: gruen aufwaerts, rot abwaerts
  if(!probe&&!KTON.kurz.an)return true;kAudio();if(!KAU||KAU.state!=="running")return false;const gk=Math.max(.0001,.08*kTonV("kurz"));
  const ab=Math.max(KAU.currentTime+.02,KKURZ_BIS+.45);KKURZ_BIS=ab+1;
  for(let n=0;n<4;n++){const t=ab+n*.28,o=KAU.createOscillator(),v=KAU.createGain();o.type="sine";o.frequency.value=buy===undefined?784:KKLANG.kurz[buy?"auf":"ab"][n];
    v.gain.setValueAtTime(0.0001,t);v.gain.linearRampToValueAtTime(gk,t+.03);v.gain.setValueAtTime(gk,t+.08);v.gain.exponentialRampToValueAtTime(0.0001,t+.16);o.connect(v);v.connect(KAU.destination);o.start(t);o.stop(t+.18)}
  return true}
function kPiepJedes(d,tfS){   // jedes neue Dreieck (klein oder gross), sobald seine Kerze abgeschlossen ist: einmal kurz piepen
  if(!KPIEP||!(KD&&KD.markt&&CH.sym===KD.markt.sym&&CH.tf===chTf&&K_PER[chTf]===tfS))return;
  const A=CH.bars,jetzt=Date.now(),neu=(d.roh||[]).concat(d.sig||[]).filter(s=>{if(!A[s[0]]||(KNURBAND&&!kBandPasst(s[0],s[1]==="buy")))return false;const zu=(A[s[0]][0]+tfS)*1000;return zu<=jetzt&&jetzt-zu<120000&&zu>=KPIEP_START-2000});
  if(!neu.length)return;let m={};try{m=JSON.parse(localStorage.getItem("kKurzSeen")||"{}")}catch(e){}
  const offen=[...new Set(neu.map(s=>CH.sym+"|"+tfS+"|"+A[s[0]][0]))].filter(k=>!m[k]);if(!offen.length)return;
  const juengst=neu.reduce((a,s)=>s[0]>=a[0]?s:a,neu[0]);if(jetzt-KPIEP_LANG_T>10000&&!kPiepKurzTon(false,juengst[1]==="buy"))return;   // laeuft gerade die lange Tonfolge, bleibt es bei dieser
  offen.forEach(k=>m[k]=jetzt);try{Object.keys(m).forEach(k=>{if(jetzt-m[k]>3600000)delete m[k]});localStorage.setItem("kKurzSeen",JSON.stringify(m))}catch(e){}}
function kWolkeJetzt(buy,sym){const a=CH&&CH.ind&&CH.ind.e9,b=CH&&CH.ind&&CH.ind.e21,L=CH&&CH.bars?CH.bars.length-1:-1;   // Farbe der Wolke 9/21 an der aktuellen Kerze: gruen = EMA 9 ueber 21
  if(!a||!b||L<0||a[L]==null||b[L]==null||(sym&&CH.sym!==sym))return false;return (a[L]>b[L])===buy}
function kPiepFolge(buy,sym){   // 1 Minute lang: 30 Pieptoene im Abstand von 2 s; Glocke aus stoppt sofort; dreht die Wolke dazwischen auf die falsche Farbe (oder der Markt wechselt), hoeren die restlichen auf
  if(!KTON.lang.an)return true;if(!kPiepTon(1,buy))return false;let n=1;KPIEP_LANG_T=Date.now();clearInterval(KPIEP_RUN);
  KPIEP_RUN=setInterval(()=>{if(n>=Math.max(1,Math.round(KTON.lang.dauer/2))||!KPIEP||(KNURBAND?!kWolkeJetzt(buy,sym):!CH||CH.sym!==sym)){clearInterval(KPIEP_RUN);return}kPiepTon(1,buy);n++},2000);return true}
function kPiepPruefen(key,idx,buy){   // Piepton NUR wenn: neues grosses Dreieck, Kerze abgeschlossen, davor ein kleines Dreieck derselben Richtung in passender Wolkenfarbe, Wolke am Signal UND jetzt in der Farbe des Dreiecks (gruen/gruen, rot/rot), Markt und Zeitrahmen gerade offen
  const tl=key.split("|"),tS=parseFloat(tl[tl.length-2]),tB=parseFloat(tl[tl.length-1]),sym=tl.slice(0,tl.length-2).join("|"),
    angezeigt=!!(KD&&KD.markt&&KD.markt.sym&&sym===KD.markt.sym&&CH&&CH.sym===sym&&CH.tf===chTf&&K_PER[chTf]===tS),neu=(tB+tS)*1000>=KPIEP_START-2000,
    zu=(tB+tS)*1000<=Date.now();   // Kerze mit dem grossen Dreieck ist abgeschlossen (laufende Kerzen koennen ihr Signal wieder verlieren)
  let m={};try{m=JSON.parse(localStorage.getItem("kPiepSeen")||"{}")}catch(e){}
  if(m[key])return;
  const gross=tS>=900;   // 15 Minuten und groesser: sobald das Dreieck im Chart steht (blinkt 5 Minuten), kommt der sanfte Ton (1 Minute), ohne weitere Bedingungen
  if(KPIEP&&angezeigt&&neu&&!zu&&!gross)return;   // 1 Min: noch nicht entschieden, erst nach Kerzenschluss
  let ok=false,fertig=true;
  if(KPIEP&&angezeigt&&neu){
    const e9=CH.ind&&CH.ind.e9,e21=CH.ind&&CH.ind.e21,datenDa=!!(e9&&e21&&e9[idx]!=null&&e21[idx]!=null),
      seite=buy?"buy":"sell",
      klein=r=>r[1]===seite&&r[0]<=idx&&r[0]>=idx-20,
      kleinDavor=!!(CH.dal&&(CH.dal.roh||[]).some(r=>klein(r)&&(!KNURBAND||(e9&&e21&&e9[r[0]]!=null&&e21[r[0]]!=null&&(e9[r[0]]>e21[r[0]])===buy))));
    // "Nur mit Wolke" AN: Wolkenfarbe muss passen (gruen/gruen, rot/rot), am Signal und jetzt. AUS: Farbe der Wolke egal, es zaehlt kleines Dreieck davor + grosses Dreieck.
    ok=gross||(kleinDavor&&(!KNURBAND||(datenDa&&(e9[idx]>e21[idx])===buy&&kWolkeJetzt(buy,sym))))}
  if(ok){fertig=kPiepFolge(buy,sym)}
  if(fertig){m[key]=Date.now();try{Object.keys(m).forEach(k=>{if(Date.now()-m[k]>3600000)delete m[k]});localStorage.setItem("kPiepSeen",JSON.stringify(m))}catch(e){}}}
/* Eigener Ton, wenn die Wolke 9/21 im 1-Minuten-Chart die Farbe wechselt: Doppelschlag, gruen aufwaerts, rot abwaerts (klingt anders als Piep und Glocke) */
function kWolkeTon(gruen){kAudio();if(!KAU||KAU.state!=="running")return false;const g=Math.max(.0001,.16*kTonV("wolke")),f=gruen?[880,1318.5]:[440,293.66];
  [0,1].forEach(w=>f.forEach((fr,i)=>{const t=KAU.currentTime+.02+w*.55+i*.16,o=KAU.createOscillator(),v=KAU.createGain();o.type="triangle";o.frequency.value=fr;
    v.gain.setValueAtTime(0.0001,t);v.gain.linearRampToValueAtTime(g,t+.01);v.gain.exponentialRampToValueAtTime(0.0001,t+.3);o.connect(v);v.connect(KAU.destination);o.start(t);o.stop(t+.32)}));
  return true}
const KWT_START=Date.now();
function kWolkeWechsel(){if(!KPIEP||!KTON.wolke.an||typeof CH==="undefined"||!CH||!CH.live||CH.tf!=="1m"||chTf!=="1m")return;
  const A=CH.bars,a=CH.ind&&CH.ind.e9,b=CH.ind&&CH.ind.e21,c=A?A.length-2:-1;   // vorletzte Kerze: die letzte abgeschlossene, ihre Farbe steht fest
  if(!a||!b||c<1||a[c]==null||b[c]==null||a[c-1]==null||b[c-1]==null)return;const gruen=a[c]>b[c];if(gruen===(a[c-1]>b[c-1]))return;
  const zu=(A[c][0]+60)*1000,jetzt=Date.now();if(jetzt-zu>90000||zu<KWT_START-2000)return;   // nur frische Wechsel, nie alte beim Oeffnen
  let L=localStorage;try{L=parent.localStorage}catch(e){}const key=CH.sym+"|"+A[c][0];if(L.getItem("kWolkeTonZuletzt")===key)return;   // beide Charts auf 1 Min: nur ein Ton
  if(kWolkeTon(gruen))L.setItem("kWolkeTonZuletzt",key)}
setInterval(()=>{try{kWolkeWechsel()}catch(x){console.error(x)}},1000);
