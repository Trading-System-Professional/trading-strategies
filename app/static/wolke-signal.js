/* Wolken-Warnfenster: Du bist von Hand im Trade und die Wolke 9/21 (1 Min) dreht gegen deine Richtung.
   Mitten im Chart erscheint ein blinkendes Fenster "Trades schliessen" mit blinkendem X zum Wegklicken.
   Erkannt wird im Fenster mit dem 1-Min-Chart, angezeigt wird es in BEIDEN Charts (1 Min und 15 Min). Die Meldung liegt dazu im gemeinsamen localStorage des Hauptfensters. */
(function(){
const SIG="kWSig",ZU="kWSigZu";
let SL=localStorage;try{SL=parent.localStorage}catch(e){}
const lies=k=>{try{return JSON.parse(SL.getItem(k)||"null")}catch(e){return null}};
const st=document.createElement("style");
st.textContent="@keyframes kwPuls{0%,100%{background:#a32d2d;box-shadow:0 0 0 0 rgba(226,75,74,0)}50%{background:#e24b4a;box-shadow:0 0 0 8px rgba(226,75,74,.35)}}"+
"@keyframes kwX{0%,100%{background:transparent;color:#f7c1c1}50%{background:#e24b4a;color:#fff}}"+
"@keyframes kwRand{0%,100%{border-color:#e24b4a}50%{border-color:#f7c1c1}}"+
"#kWSig{position:fixed;z-index:9000;width:340px;max-width:92vw;background:#1a1f2b;border:2px solid #e24b4a;border-radius:14px;padding:18px 20px;box-sizing:border-box;display:none;animation:kwRand 1.1s ease-in-out infinite;font-family:inherit}"+
"#kWSig .kwk{color:#f7c1c1;font-size:13px}#kWSig .kwt{color:#fff;font-size:18px;font-weight:500}#kWSig .kwx{color:#c8d0e0;font-size:14px;margin:10px 0 16px}"+
"#kWSig .kwo{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}"+
"#kWSig .kwz{animation:kwX 1.1s ease-in-out infinite;border:1px solid #e24b4a;width:30px;height:30px;border-radius:6px;font-size:16px;cursor:pointer;padding:0;line-height:1}"+
"#kWSig .kwb{animation:kwPuls 1.1s ease-in-out infinite;color:#fff;border:none;font-size:20px;font-weight:500;padding:16px 0;width:100%;border-radius:10px;cursor:pointer}";
document.head.appendChild(st);
const el=document.createElement("div");el.id="kWSig";
el.innerHTML='<div class="kwo"><div><div class="kwk">Signal</div><div class="kwt" id="kwT"></div></div><button class="kwz" id="kwZ" title="Fenster ausblenden (bis zum nächsten Wolkenwechsel)">✕</button></div><div class="kwx" id="kwX"></div><button class="kwb" id="kwB">Trades schließen</button>';
document.body.appendChild(el);
function ids(){return(typeof KD!=="undefined"&&KD&&KD.positionen)?KD.positionen:[]}
function zu(){const s=lies(SIG);if(s)SL.setItem(ZU,JSON.stringify(s.key))}
$("kwZ").onclick=zu;
$("kwB").onclick=async()=>{const s=lies(SIG);if(!s)return;zu();el.style.display="none";
  try{if(window.KLINKS&&parent&&parent.kSigSchliessen)await parent.kSigSchliessen(s.sym);else await window.kSigSchliessen(s.sym)}catch(e){console.error(e)}};
window.kSigSchliessen=async function(sym){const x=await j("/konto-closeall",{symbol:sym});if(typeof kLade==="function")kLade();return x};
/* Erkennen: in der angezeigten Zeitebene, nur frische Wechsel (letzte abgeschlossene Kerze), nie alte beim Oeffnen */
const START=Date.now();
/* Erkannt wird in der Zeitebene, die im Fenster gerade angezeigt wird (1, 2, 3, 5, 15 Min ...): wer im 3-Min-Chart handelt, bekommt das Signal vom 3-Min-Chart */
const TFSEK=tf=>{const m=/^(\d+)([mhdw])$/.exec(String(tf));return m?(+m[1])*({m:60,h:3600,d:86400,w:604800})[m[2]]:0};
const GEMELDET=new Set();   // jedes Fenster meldet einen Wechsel nur einmal (sonst ueberschreiben sich linkes und rechtes Fenster dauernd)
const TFNAME=tf=>{const m=/^(\d+)([mhdw])$/.exec(String(tf));return m?m[1]+" "+({m:"Min",h:"Std",d:"Tag",w:"Woche"})[m[2]]:String(tf)};
function erkennen(){if(typeof CH==="undefined"||!CH||!CH.tf)return;
  const per=TFSEK(CH.tf);if(!per)return;
  const A=CH.bars,a=CH.ind&&CH.ind.e9,b=CH.ind&&CH.ind.e21;if(!A||!a||!b)return;
  for(const c of [A.length-2,A.length-3]){   // letzte ZWEI abgeschlossene Kerzen pruefen: ein verpasster Datenabruf (Team belegt TradingView) verschluckt den Wechsel nicht
    if(c<1||a[c]==null||b[c]==null||a[c-1]==null||b[c-1]==null)continue;
    const gruen=a[c]>b[c];if(gruen===(a[c-1]>b[c-1]))continue;
    const zuT=(A[c][0]+per)*1000,jetzt=Date.now();if(jetzt-zuT>150000||zuT<START-2000)continue;   // frisch: Kerze vor hoechstens 2,5 Minuten abgeschlossen
    const key=CH.sym+"|"+CH.tf+"|"+A[c][0],alt=lies(SIG);if(GEMELDET.has(key)||alt&&alt.key===key)continue;
    const gegen=ids().filter(p=>p.sym===CH.sym&&((p.seite==="buy")===!gruen)).map(p=>p.id);   // Long gegen rote Wolke bzw. Short gegen gruene Wolke
    if(!gegen.length)continue;
    GEMELDET.add(key);SL.setItem(SIG,JSON.stringify({key:key,sym:CH.sym,tf:CH.tf,gruen:gruen,ids:gegen,t:jetzt}));return}}
/* Warnton: drei schnelle Doppelpieptoene, hoch-tief im Wechsel (klingt anders als Piep, Glocke und Wolken-Ton) */
window.kSigTon=function(probe){if(typeof kAudio!=="function")return true;if(!probe&&(typeof KPIEP!=="undefined"&&!KPIEP||typeof KTON!=="undefined"&&!KTON.zu.an))return true;kAudio();if(typeof KAU==="undefined"||!KAU||KAU.state!=="running")return false;
  const g=Math.max(.0001,.22*(typeof kTonV==="function"?kTonV("zu"):.5));
  for(let n=0;n<6;n++){const t=KAU.currentTime+.02+n*.28,o=KAU.createOscillator(),v=KAU.createGain();o.type="square";o.frequency.value=n%2?660:990;
    v.gain.setValueAtTime(0.0001,t);v.gain.linearRampToValueAtTime(g,t+.01);v.gain.exponentialRampToValueAtTime(0.0001,t+.22);o.connect(v);v.connect(KAU.destination);o.start(t);o.stop(t+.24)}
  return true};
/* Anzeigen: solange mindestens eine der betroffenen Positionen noch offen ist und das Fenster nicht weggeklickt wurde */
function zeigen(){const s=lies(SIG),zuKey=lies(ZU);
  const offen=s?ids().filter(p=>s.ids.indexOf(p.id)>=0):[];
  if(!s||zuKey===s.key||!offen.length||Date.now()-s.t>60000){el.style.display="none";return}
  const lang=offen.every(p=>p.seite==="buy");
  $("kwT").textContent="Wolke wurde "+(s.gruen?"grün":"rot")+(s.tf?" ("+TFNAME(s.tf)+")":"");
  $("kwX").innerHTML="Du bist <b style=\"color:#f09595\">"+(lang?"Long":"Short")+"</b> im Trade ("+offen.length+" Position"+(offen.length>1?"en":"")+" offen). Die Wolke ist gegen dich gedreht.";
  el.style.display="block";
  if(lies("kWSigTon")!==s.key&&kSigTon())SL.setItem("kWSigTon",JSON.stringify(s.key));   // Warnton einmal pro Signal (beide Charts: nur ein Ton)
  const cv=document.getElementById("kCv"),r=cv?cv.getBoundingClientRect():null,x0=r?Math.max(0,r.left):0,x1=r?Math.min(innerWidth,r.right):innerWidth,y0=r?Math.max(0,r.top):0,y1=r?Math.min(innerHeight,r.bottom):innerHeight,
    cx=x1-x0>200?(x0+x1)/2:innerWidth/2,cy=y1-y0>200?(y0+y1)/2:innerHeight/2;   // Mitte des Charts in DIESEM Fenster (links und rechts je fuer sich, egal wie breit)
  el.style.left=Math.max(4,Math.min(innerWidth-el.offsetWidth-4,cx-el.offsetWidth/2))+"px";el.style.top=Math.max(4,Math.min(innerHeight-el.offsetHeight-4,cy-el.offsetHeight/2))+"px"}
setInterval(()=>{try{erkennen();zeigen()}catch(x){console.error(x)}},1000);
})();
