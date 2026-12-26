/* Fester Meldungsplatz (oben in der Mitte des Charts): alle Warnungen und alle Rueckmeldungen zu Orders erscheinen hier. Rote Warnung bleibt, solange das Problem besteht;
   Rueckmeldungen verschwinden nach einigen Sekunden oder per Klick. */
let KMP_WARN="",KMP_MSG=[],KMP_ID=0;
function kMeldPlatzZeichnen(){const el=$("kMeldPlatz");if(!el)return;const jetzt=Date.now();KMP_MSG=KMP_MSG.filter(m=>jetzt-m.t<m.dauer);
  let h=KMP_WARN?`<div class="kmp warn">⚠ ${esc(KMP_WARN)}</div>`:"";KMP_MSG.slice(-2).forEach(m=>{h+=`<div class="kmp ${m.cls}" onclick="kMeldWeg(${m.id})" title="Klicken: ausblenden">${esc(m.text)}</div>`});if(el.innerHTML!==h)el.innerHTML=h}
function kMeldWeg(id){KMP_MSG=KMP_MSG.filter(m=>m.id!==id);kMeldPlatzZeichnen()}
function kMeldNeu(text,ok){text=String(text||"").trim();if(!text)return;KMP_MSG=KMP_MSG.filter(m=>m.text!==text);const dauer=ok?6000:14000;KMP_MSG.push({id:++KMP_ID,text:text,cls:ok?"gut":"fehl",t:Date.now(),dauer:dauer});kMeldPlatzZeichnen();setTimeout(kMeldPlatzZeichnen,dauer+60)}
setInterval(kMeldPlatzZeichnen,1000);
setTimeout(()=>{const k=$("kMeld");if(k)new MutationObserver(()=>kMeldNeu(k.textContent,k.classList.contains("gut"))).observe(k,{childList:true,characterData:true,subtree:true})},0);   // jede Meldung im Orderfeld erscheint zusaetzlich am festen Platz
function kWarnPruefen(){let t="";   // rote Warnleiste: Programm antwortet nicht oder fuer offene Positionen/Orders fehlt der Kurs
  if(typeof VIEW==="undefined"||VIEW!=="konto"){KMP_WARN="";kMeldPlatzZeichnen();return}
  if(Date.now()-KOKT>8000)t="Keine Verbindung zum Programm seit "+Math.round((Date.now()-KOKT)/1000)+" Sekunden. Stop-Loss und Orders werden gerade nicht überwacht. Bitte Agentenübersicht neu starten (Startdatei), die offenen Positionen bleiben gespeichert.";
  else if(typeof CH!=="undefined"&&CH&&CH.ok!==false&&!CH.live&&["GC=F","SI=F"].includes(CH.sym)){const n=CH.sym==="GC=F"?"XAUUSD":"XAGUSD";t="Achtung: Das ist nicht der "+n+"-Kurs, sondern der verzögerte Future (Mikro). Stelle TradingView auf "+n+". Orders für "+n+" sind bis dahin gesperrt."}
  else if(KD&&KD.ohne_kurs&&KD.ohne_kurs.length)t="Kein aktueller Kurs für "+KD.ohne_kurs.join(", ")+": Stop-Loss und Orders dieses Marktes werden gerade nicht überwacht.";
  else if(KD&&KD.ok===false&&KD.message)t=KD.message;
  else if(KD&&KD.warnung)t="Kein TradingView-Kurs für "+KD.warnung.markt+": Stop-Loss, Take-Profit, Orders und Tageslimit werden gerade nicht geprüft. Der offene Gewinn/Verlust zeigt den letzten echten Stand. Bitte den Markt in TradingView anzeigen.";
  KMP_WARN=t;kMeldPlatzZeichnen()}
setInterval(kWarnPruefen,3000);
/* Kerzen-Erinnerung (unter dem Charttitel oben links): kurz vor einer neuen Kerze erscheint ein kleines Feld mit Countdown und verschwindet von selbst.
   Vorlauf je Zeitrahmen: 15 Min = 30 s, 30 Min = 1 Min, 1 Std = 3 Min, 4 Std = 5 Min. */
const KERINN=[[14400,300,"4-Stunden"],[3600,180,"1-Stunden"],[1800,60,"30-Minuten"],[900,30,"15-Minuten"]];   // [Kerzenlaenge s, Vorlauf s, Name]; unabhaengig vom Zeitrahmen des Charts, nach der Uhr (volle 4 Std = 0/4/8/12/16/20 Uhr)
function kKerzeFenster(n){const s=n.getHours()*3600+n.getMinutes()*60+n.getSeconds()+n.getMilliseconds()/1000;   // es zeigt nur die groesste passende Kerze, damit nicht drei Zeilen untereinander stehen
  for(const[p,v,name]of KERINN){const r=p-(s%p);if(r>0&&r<=v)return{text:"Neue "+name+"-Kerze in ",rest:r}}return null}
const KROT_VOR=180;   // rote 14:30-Linie: 3 Minuten vorher erinnern
function kRotRest(h,m){const n=new Date(),d=n.getDay();if(d===0||d===6)return null;const z=new Date(n.getFullYear(),n.getMonth(),n.getDate(),h==null?14:h,m==null?30:m,0);return(z-n)/1000}
function kErinnZeichnen(){const el=$("kErinn");if(!el)return;const z=[];
  const mmss=r=>{const s=Math.ceil(r);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
  try{[[14,30,"Rote Linie 14:30"],[18,30,"18:30 Uhr"]].forEach(([h,m,t])=>{const rr=kRotRest(h,m);if(rr!=null&&rr>0&&rr<=KROT_VOR)z.push(t+" in "+mmss(rr))})}catch(x){}
  try{const k=kKerzeFenster(new Date());if(k)z.push(k.text+mmss(k.rest))}catch(x){}
  const h=z.join("\n");
  if(el.textContent!==h){el.textContent=h;el.style.display=h?"block":"none"}}   // geblinkt wird im Takt der Chart-Linien (chart-kern.js)
setInterval(kErinnZeichnen,500);
/* Gold-Marken (oben links im Chart, 1 Minute): 25er-, 50er-, 75er- und 100er-Marke ab 3 Punkten Abstand (100er hervorgehoben) (die Meldung bleibt, solange der Kurs so nah ist). Nur mit Live-Kurs aus TradingView. */
const KMK={liste:[],stand:null},KMK_DAUER=60000,KMK_NAH=3,KMK_TIPP=.3,KMK_NEU=8;   // KMK_NEU: erst wenn der Kurs so weit weg war, meldet dieselbe Marke wieder
/* Dazu Hoch und Tief von Vortag, Vorwoche, Vormonat (Linien im Chart) sowie laufender Woche und laufendem Monat (CH.laufend): Meldung ab 3 Punkten Abstand. */
const kKomma=v=>v.toFixed(1).replace(".",",");
function kNivMarken(){return((CH&&CH.niveaus)||[]).concat((CH&&CH.laufend)||[]).map(n=>{
  const vor={Vortag:n.art==="hoch"?"Vortageshoch":"Vortagestief",Vorwoche:"Vor"+n.titel.toLowerCase(),Vormonat:"Vor"+n.titel.toLowerCase()}[n.vor];
  return{key:n.titel+"|"+n.vor,name:vor||n.titel+" ("+n.vor+")",preis:n.preis}})}
function kNivGruppen(l,d){const g=[];l.slice().sort((a,b)=>a.preis-b.preis).forEach(n=>{const x=g[g.length-1];   // fast gleicher Preis (z. B. Vortageshoch = Wochenhoch): eine gemeinsame Meldung
    if(x&&n.preis-x.preis<=(d||.5)){x.keys.push(n.key);x.n.push(n.name)}else g.push({preis:n.preis,keys:[n.key],n:[n.name]})});
  g.forEach(x=>{x.namen=x.n.length<3?x.n.join(" und "):x.n.slice(0,-1).join(", ")+" und "+x.n[x.n.length-1];x.L="N"+x.keys.join("+")});return g}
// Je Markt eigene Werte. Gold: Marken alle 25, Meldung ab 3 Punkten. Bitcoin: alle 250 (1000er hervorgehoben), ab 30 Punkten, dazu die Support-/Resistance-Zonen.
const KMK_GOLD={name:"Gold",marke:"100er-Marke ",einh:"Punkte",komma:kKomma,step:25,gross:100,nah:KMK_NAH,tipp:KMK_TIPP,neu:KMK_NEU,gleich:.5,zonen:false,fmt:v=>String(v)};
const KMK_BTC={name:"BTC",marke:"1000er-Marke ",einh:"Punkte",komma:kKomma,step:250,gross:1000,nah:30,tipp:3,neu:80,gleich:5,zonen:true,fmt:v=>Math.round(v).toLocaleString("de-DE")};
// Silber: Spot und Mikro (Future) haben verschiedene Kurse; jede Meldung nennt, welcher gemeint ist, und rechnet nur mit den Kursen dieses Charts
const kZwei=v=>v.toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:3});
const KMK_SPOT={name:"Silber Spot",marke:"Dollar-Marke ",einh:"USD",komma:kZwei,step:.25,gross:1,nah:.05,tipp:.005,neu:.12,gleich:.01,zonen:true,fmt:kZwei};
const KMK_MIKRO=Object.assign({},KMK_SPOT,{name:"Silber Mikro"});
const kMkCfg=()=>typeof CH==="undefined"||!CH||!CH.live?null:["GC=F","MGC=F"].includes(CH.sym)?KMK_GOLD:CH.sym==="BTC-USD"?KMK_BTC:CH.sym==="SI=F"?KMK_SPOT:CH.sym==="SIL=F"?KMK_MIKRO:null;
const kZonName=(c,z)=>(z.dir==="support"?"Support":"Resistance")+"-Zone "+c.fmt(z.unten)+"–"+c.fmt(z.oben);
const kZonAbst=(z,lo,hi)=>hi<z.unten?z.unten-hi:lo>z.oben?lo-z.oben:0;
const kZonText=(c,z,abst,p)=>c.name+": "+(abst<=c.tipp?(p>=z.unten&&p<=z.oben?"in der ":"an der ")+kZonName(c,z):"Nahe an "+kZonName(c,z)+" (noch "+c.komma(abst)+" "+c.einh+")");
function kMarkenPruefen(){
  const c=kMkCfg();if(!c)return;
  const R=CH.roh||CH.bars;if(!R||!R.length)return;const b=R[R.length-1],p=b[4],alt=KMK.stand,gleich=!!(alt&&alt.sym===CH.sym);
  const st={sym:CH.sym,tf:CH.tf,t:b[0],p:p,h:b[2],l:b[3],gemeldet:gleich?alt.gemeldet:{},niv:gleich?alt.niv:{},zon:gleich?alt.zon:{}};KMK.stand=st;
  if(!gleich||alt.tf!==CH.tf)return;   // erster Stand nach Markt-/Zeitrahmenwechsel: nur merken
  let lo=Math.min(alt.p,p),hi=Math.max(alt.p,p);const neu=b[0]!==alt.t;if(neu||b[3]<alt.l)lo=Math.min(lo,b[3]);if(neu||b[2]>alt.h)hi=Math.max(hi,b[2]);
  const melde=(L,extra)=>{KMK.liste=KMK.liste.filter(m=>!(m.L===L&&m.sym===CH.sym));KMK.liste.push(Object.assign({sym:CH.sym,L:L,hundert:false,bis:Date.now()+KMK_DAUER},extra))};
  for(let L=Math.ceil((lo-c.nah)/c.step)*c.step;L<=hi+c.nah;L+=c.step){const abst=L<lo?lo-L:L>hi?L-hi:0,h=L%c.gross===0;
    if(abst>c.nah||st.gemeldet[L])continue;st.gemeldet[L]=1;
    const name=(h?c.marke:"Marke ")+c.fmt(L);
    melde(L,{hundert:h,text:c.name+": "+(abst<=c.tipp?name+(h?" berührt":" erreicht"):"Nahe an "+(h?name:c.fmt(L))+" (noch "+c.komma(abst)+" "+c.einh+")")})}
  const N=kNivMarken(),neue=N.filter(n=>!st.niv[n.key]&&(n.preis<lo?lo-n.preis:n.preis>hi?n.preis-hi:0)<=c.nah);
  kNivGruppen(neue,c.gleich).forEach(gr=>{gr.keys.forEach(k=>st.niv[k]=1);const abst=gr.preis<lo?lo-gr.preis:gr.preis>hi?gr.preis-hi:0;
    melde(gr.L,{keys:gr.keys,text:c.name+": "+(abst<=c.tipp?gr.namen+" "+c.komma(gr.preis)+" erreicht":"Nahe an "+gr.namen+" "+c.komma(gr.preis)+" (noch "+c.komma(abst)+" "+c.einh+")")})});
  if(c.zonen)(CH.zonen||[]).forEach(z=>{const k="Z"+z.dir+z.oben,abst=kZonAbst(z,lo,hi);
    if(abst<=c.nah&&!st.zon[k]){st.zon[k]=1;melde(k,{text:kZonText(c,z,abst,p)})}else if(st.zon[k]&&kZonAbst(z,p,p)>c.neu)delete st.zon[k]});
  N.forEach(n=>{if(Math.abs(p-n.preis)>c.neu)delete st.niv[n.key]});
  for(const L in st.gemeldet)if(Math.abs(p-L)>c.neu)delete st.gemeldet[L]}   // erst NACH der Pruefung wieder scharf, sonst meldet das Wegbewegen noch einmal
function kMarkenNah(){   // alle Marken, in deren Naehe der Kurs JETZT ist (mit aktuellem Abstand): runde Marken, Hochs/Tiefs und bei Bitcoin die Zonen
  const aus=[],c=kMkCfg();if(!c)return aus;
  const R=CH.roh||CH.bars;if(!R||!R.length)return aus;const p=R[R.length-1][4],L=Math.round(p/c.step)*c.step,abst=Math.abs(p-L);
  const h=L%c.gross===0,name=(h?c.marke:"Marke ")+c.fmt(L);if(abst<=c.nah)aus.push({L:L,hundert:h,text:c.name+": "+(abst<=c.tipp?"an "+name:"Nahe an "+(h?name:c.fmt(L))+" (noch "+c.komma(abst)+" "+c.einh+")")});
  kNivGruppen(kNivMarken().filter(n=>Math.abs(p-n.preis)<=c.nah),c.gleich).forEach(g=>{const a=Math.abs(p-g.preis);
    aus.push({L:g.L,keys:g.keys,hundert:false,text:c.name+": "+(a<=c.tipp?"an "+g.namen+" "+c.komma(g.preis):"Nahe an "+g.namen+" "+c.komma(g.preis)+" (noch "+c.komma(a)+" "+c.einh+")")})});
  if(c.zonen)(CH.zonen||[]).forEach(z=>{const a=kZonAbst(z,p,p);if(a<=c.nah)aus.push({L:"Z"+z.dir+z.oben,hundert:false,text:kZonText(c,z,a,p)})});
  return aus}
function kMarkenZeichnen(){const vor=$("kErinn");if(!vor)return;let el=$("kMarken");if(!el){el=document.createElement("div");el.id="kMarken";vor.parentNode.appendChild(el)}
  KMK.liste=KMK.liste.filter(m=>m.bis>Date.now());const zeig=kMkCfg()?KMK.liste.filter(m=>m.sym===CH.sym).slice(-3):[];   // nur Meldungen des Marktes, den du gerade siehst (Spot und Mikro nie vermischen)
  const nah=kMarkenNah(),nahK=nah.reduce((q,m)=>q.concat(m.keys||[]),[]),alle=zeig.filter(m=>!nah.some(n=>n.L===m.L)&&!(m.keys&&m.keys.every(k=>nahK.includes(k)))).slice(nah.length>1?-1:-2).concat(nah);
  el.style.top=(vor.style.display==="block"?vor.offsetTop+vor.offsetHeight+6:kWolkeUnten())+"px";
  const h=alle.map(m=>`<div class="kmk${m.hundert?" h":""}">${m.text}</div>`).join("");if(el.innerHTML!==h)el.innerHTML=h}
setInterval(()=>{try{kMarkenPruefen();kMarkenZeichnen()}catch(x){console.error(x)}},700);
/* Wolken-Feld oben links unter dem Charttitel: in welcher Wolke steht der Chart gerade (letzte Kerze)?
   Wolke 9/21: gruen bei 9 ueber 21. Band 100/200: gruen bei Kurs ueber VWAP (genau wie im Chart gefaerbt). */
function kWolkeStand(){if(typeof CH==="undefined"||!CH||typeof kIndOK!=="function"||!kIndOK())return null;
  const d=CH.ind,L=CH.bars.length-1;if(L<0||d.e9[L]==null||d.e21[L]==null)return null;
  return{wolke:d.e9[L]>d.e21[L],band:d.vw&&d.vw[L]!=null&&d.e100&&d.e100[L]!=null?CH.bars[L][4]>d.vw[L]:null}}
function kWolkeZeichnen(){const vor=$("kErinn");if(!vor)return;let el=$("kWolke");if(!el){el=document.createElement("div");el.id="kWolke";el.title="Farbe der Wolken an der letzten Kerze";vor.parentNode.appendChild(el)}
  const w=kWolkeStand(),chip=(name,gruen)=>`<span class="${gruen?"g":"r"}">${gruen?"▲":"▼"} ${name} ${gruen?"grün":"rot"}</span>`;
  const h=w?chip("Wolke 9/21",w.wolke):"";   /* Band 100/200 (= Kurs über/unter VWAP) bewusst nicht mehr angezeigt */
  if(el.kStand!==h){el.kStand=h;el.innerHTML=h}
  vor.style.top=kWolkeUnten()+"px"}
function kWolkeUnten(){const el=$("kWolke");return el&&el.offsetHeight?el.offsetTop+el.offsetHeight+6:34}
setInterval(()=>{try{kWolkeZeichnen()}catch(x){console.error(x)}},500);
