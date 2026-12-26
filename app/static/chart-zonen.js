/* ---------- Hoch und Tief von Vortag, Vorwoche und Vormonat (Farben aus deinem Skript) ---------- */
let KLV=true;try{KLV=localStorage.getItem("kLv")!=="0"}catch(e){}
function kLvKlick(){KLV=!KLV;try{localStorage.setItem("kLv",KLV?1:0)}catch(e){}const b=$("kLvBtn");if(b)b.classList.toggle("an",KLV);chartZeichnen()}
let KFR=false;try{KFR=localStorage.getItem("kFr")==="1"}catch(e){}   // Niveaus des Schwestermarktes (Spot <-> Future) zusaetzlich zeigen
function kFrKlick(){KFR=!KFR;try{localStorage.setItem("kFr",KFR?1:0)}catch(e){}chartZeichnen()}
function kFrKnopf(){const b=$("kFrBtn");if(!b)return;const f=CH&&CH.niveaus_fremd;b.style.display=f&&f.niveaus&&f.niveaus.length?"":"none";if(f){b.textContent=f.von+"-Niveaus";b.title="Zeigt zusätzlich Vortag-, Vorwoche- und Vormonat-Hoch/Tief vom "+f.von+" (gestrichelt, mit Herkunft beschriftet)"}b.classList.toggle("an",KFR)}
setTimeout(()=>{const b=$("kLvBtn");if(b)b.classList.toggle("an",KLV)},0);
/* Beschriftung klar lesbar: im hellen Design heller Rand und etwas dunklere Schrift, im dunklen Design dunkler Rand (vorher: dunkler Schatten, im Hellen wirkte der Text verschwommen) */
function kHellDesign(){try{const c=kHex(getComputedStyle(document.documentElement).getPropertyValue("--card").trim()),v=parseInt(c.slice(1),16);return ((v>>16&255)*299+(v>>8&255)*587+(v&255)*114)/1000>150}catch(e){return false}}
function kDunkler(c,f){try{const h=kHex(c),v=parseInt(h.slice(1),16),r=Math.round((v>>16&255)*f),g=Math.round((v>>8&255)*f),b=Math.round((v&255)*f);return "rgb("+r+","+g+","+b+")"}catch(e){return c}}
function kBeschrift(g,txt,x,y,farbe,a){const hell=kHellDesign();g.lineJoin="round";g.lineWidth=hell?4:3.5;g.strokeStyle=hell?"rgba(255,255,255,"+(.95*a)+")":"rgba(0,0,0,"+(.6*a)+")";g.strokeText(txt,x,y);g.fillStyle=hell?kDunkler(farbe,.62):farbe;g.fillText(txt,x,y)}
let KNHOV=null;const kNKey=n=>n.titel+"|"+n.vor+"|"+n.preis;   // Maus auf einer Hoch-/Tief-Linie: Linie dicker, Schrift groesser
// "Tageshoch (Vortag)" bzw. bei gleichem Preis "Tages- und Wochenhoch"
function kNText(l){if(l.length<2)return l[0].titel+" ("+l[0].vor+")";const end=l[0].art==="hoch"?"hoch":"tief",st=l.map(m=>m.titel.slice(0,-end.length)+"-");
  return st.slice(0,-1).join(", ")+" und "+l[l.length-1].titel}
function kNiveausZeichnen(g,Y,pw,hh,B,T){
  // Hoch und Tief der LAUFENDEN Woche / des laufenden Monats: gleiche Farbe wie Vorwoche bzw. Vormonat, gepunktet
  const fest=(CH&&CH.niveaus)||[],farbe=(vor,sonst)=>(fest.find(n=>n.vor===vor)||{}).farbe||sonst;
  const lauf=((CH&&CH.laufend)||[]).map(n=>Object.assign({},n,{farbe:n.vor==="diese Woche"?farbe("Vorwoche","#ff9800"):farbe("Vormonat","#9c27b0"),breite:2,stil:"gepunktet"}));
  kFrKnopf();const fr=KFR&&CH&&CH.niveaus_fremd&&CH.niveaus_fremd.niveaus?CH.niveaus_fremd.niveaus.map(n=>Object.assign({},n,{preis:n.preis+((n.art==="hoch"?CH.niveaus_fremd.offset_hoch:CH.niveaus_fremd.offset_tief)??CH.niveaus_fremd.offset??0),vor:n.vor+" · "+CH.niveaus_fremd.von+" "+kPx(n.preis)+(n.preis_eigen!=null?"":" ≈"),stil:"gestrichelt",breite:2})).filter(f=>!fest.some(e=>e.art===f.art&&Math.abs(e.preis-f.preis)<2)):[];   // liegt die fremde Linie auf einer eigenen, wuerde sie nur doppelt zeichnen
  const N=fest.concat(lauf,fr),schilder=[];if(!KLV||!N.length)return;const pf=document.documentElement.getAttribute("data-theme")==="profi",nf=pf?"500 10.5px ui-sans-serif,system-ui,sans-serif":"bold 12px ui-sans-serif,system-ui,sans-serif";g.save();g.font=nf;g.textBaseline="middle";g.textAlign="right";g.lineJoin="round";
  const gr={};N.forEach(n=>{const k=Math.round(n.preis*100);(gr[k]=gr[k]||[]).push(n)});
  Object.values(gr).forEach(grp=>grp.forEach((n,gi)=>{const y=Y(n.preis);if(y<T||y>hh-B){n.__y=null;return}const yy=y+gi*3,hv=(KNHOV||KNFERN)===kNKey(n);n.__y=yy;
    g.strokeStyle=n.farbe;g.lineWidth=hv?Math.max(4,(n.breite*.6+.8)*2.4):n.breite*.6+.8;g.setLineDash(n.stil==="gestrichelt"?[9,6]:n.stil==="gepunktet"?[2,4]:[]);g.beginPath();g.moveTo(0,yy);g.lineTo(pw,yy);g.stroke();g.setLineDash([]);
    const gleich=grp.filter(m=>m.art===n.art),txt=kNText(gleich)+" · "+kPx(n.preis),ty=n.art==="hoch"?y-10:y+11;n.__ty=ty;
    if(gleich[gleich.length-1]!==n)return;const hvT=gleich.some(m=>(KNHOV||KNFERN)===kNKey(m));   // Schrift nur einmal, nach allen Linien dieses Preises
    if(hvT){g.font="bold 15px ui-sans-serif,system-ui,sans-serif"}kBeschrift(g,txt,pw-8,ty,n.farbe,1);if(hvT)g.font=nf}));
  // Preisschild an der Skala: je Preis eines
  g.textAlign="left";g.font=pf?"600 10px ui-sans-serif,system-ui,sans-serif":"bold 11px ui-sans-serif,system-ui,sans-serif";const oben=typeof kSkalaOben==="function"?kSkalaOben():0;
  N.forEach(n=>{const y=Y(n.preis);if(y<T||y>hh-B||y<oben||schilder.some(q=>Math.abs(q-y)<17))return;schilder.push(y);g.fillStyle=n.farbe;g.fillRect(pw,y-8,64,16);g.fillStyle="#fff";g.fillText(kPx(n.preis),pw+6,y)});
  g.restore()
}
/* ---------- Support- und Resistance-Zonen (HTF) aus deinem TradingView ---------- */
let KZON=true;try{KZON=localStorage.getItem("kZon")!=="0"}catch(e){}
function kZonKlick(){KZON=!KZON;try{localStorage.setItem("kZon",KZON?1:0)}catch(e){}const b=$("kZonBtn");if(b)b.classList.toggle("an",KZON);chartZeichnen()}
setTimeout(()=>{const b=$("kZonBtn");if(b)b.classList.toggle("an",KZON)},0);
let KZ4=true;try{KZ4=localStorage.getItem("kZ4")!=="0"}catch(e){}   // 4-Stunden-Zonen haben einen eigenen Schalter
function kZ4Klick(){KZ4=!KZ4;try{localStorage.setItem("kZ4",KZ4?1:0)}catch(e){}const b=$("kZ4Btn");if(b)b.classList.toggle("an",KZ4);chartZeichnen()}
setTimeout(()=>{const b=$("kZ4Btn");if(b)b.classList.toggle("an",KZ4)},0);
const kZonSicht=()=>((CH&&CH.zonen)||[]).filter(z=>String(z.tf)==="240"?KZ4:KZON);
let KZHOV=null;const kZKey=z=>z.dir+"|"+z.tf+"|"+z.oben+"|"+z.unten;
function kZonenZeichnen(g,Y,X,i0,pw,hh,B,T,nur){   // nur = Zone unter der Maus: wird noch einmal ueber den Kerzen gezeichnet
  const Z=nur?[nur]:kZonSicht();if(!Z.length)return;g.save();g.font="bold 14px ui-sans-serif,system-ui,sans-serif";g.textBaseline="middle";g.textAlign="right";g.lineJoin="round";
  if(!nur){const sicht=Z.map(z=>({z,y:(Y(z.oben)+Y(z.unten))/2})).filter(o=>Y(o.z.unten)>=T&&Y(o.z.oben)<=hh-B).sort((a,b)=>a.y-b.y);   // Beschriftungen, die sich ueberlappen wuerden (30 und 60 Min in einer Zone), untereinander setzen
    for(let a=0;a<sicht.length;){let e=a+1;while(e<sicht.length&&sicht[e].y-sicht[e-1].y<19)e++;const n=e-a,mitte=sicht.slice(a,e).reduce((q,o)=>q+o.y,0)/n;for(let k=0;k<n;k++)sicht[a+k].z.__ly=mitte+(k-(n-1)/2)*19;a=e}}
  Z.forEach(z=>{const y1=Y(z.oben),y2=Y(z.unten);if(y2<T||y1>hh-B)return;const sup=z.dir==="support",h60=String(z.tf)==="60",h4=String(z.tf)==="240",rgb=h4?(sup?"132,204,22":"234,179,8"):h60?(sup?"59,130,246":"217,70,239"):(sup?"26,216,194":"216,76,26");   // 1-Stunden-Zonen blau (Support) und pink (Resistance), 30-Minuten-Zonen tuerkis und orange
    let x0=0;if(z.von){x0=Math.max(0,X(kIdxAt(z.von)-i0))}if(x0>=pw-4)return;const h=Math.max(2,y2-y1);
    const dz_=nur?1:.8;   // ohne Maus: Zone deutlich sichtbar, aber noch etwas schwächer als unter der Maus, damit Kerzen, Wolke und Dreiecke klar zu sehen bleiben
    const pfz=(document.documentElement.getAttribute("data-theme")==="profi");g.fillStyle="rgba("+rgb+","+(pfz?".04":nur?".14":".1")+")";g.fillRect(x0,y1,pw-x0,h);g.strokeStyle="rgba("+rgb+","+((pfz?.35:.8)*dz_)+")";g.lineWidth=pfz?1:h4?2.5:h60?2:1;g.strokeRect(x0+.5,y1+.5,pw-x0-1,h-1);
    const dz=z.von?new Date(z.von*1000):null,zeit=dz?(new Date().toLocaleDateString("sv-SE")===dz.toLocaleDateString("sv-SE")?"":dz.toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"})+" ")+dz.toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}):"";
    const txt="HTF "+(sup?"Support":"Resistance")+(h4?" (4 Std) · ":" ("+z.tf+" Min) · ")+kPx(z.unten)+" – "+kPx(z.oben)+(zeit&&x0<=2?" · seit "+zeit:"");   // beginnt die Zone links ausserhalb des Bildes, steht der Beginn im Text
    const ly=z.__ly!=null?z.__ly:y1+h/2;kBeschrift(g,txt,pw-8,ly,"rgb("+rgb+")",dz_);
    if(z.von&&x0>2){   // Beginn der Zone: kraeftige Linie am linken Rand mit der Uhrzeit
      const zt="ab "+zeit;
      g.strokeStyle="rgba("+rgb+","+dz_+")";g.lineWidth=nur?3:2;g.beginPath();g.moveTo(x0,y1);g.lineTo(x0,y1+h);g.stroke();g.textAlign="left";g.font="bold 12px ui-sans-serif,system-ui,sans-serif";
      g.lineWidth=3.5;g.strokeStyle="rgba(0,0,0,"+(.6*dz_)+")";g.strokeText(zt,x0+5,y1-8);g.fillStyle="rgba("+rgb+","+dz_+")";g.fillText(zt,x0+5,y1-8);g.textAlign="right";g.font="bold 14px ui-sans-serif,system-ui,sans-serif"}});
  if(nur){g.restore();return}
  // naechste Zone ueber und unter dem Kurs, wenn sie gerade ausserhalb des Bildes liegt: Hinweis am Rand
  const kurs=CH.bars[CH.bars.length-1][4],drueber=Z.filter(z=>z.unten>=kurs).sort((a,b)=>a.unten-b.unten)[0],darunter=Z.filter(z=>z.oben<=kurs).sort((a,b)=>b.oben-a.oben)[0];
  const kzEl=document.querySelector("#kCW .kzp"),cvR=$("kCv").getBoundingClientRect(),kzU=kzEl?(kzEl.getBoundingClientRect().bottom-cvR.top)/KSC:0,kzL=kzEl?(Math.min(...[...kzEl.querySelectorAll("button")].map(b=>b.getBoundingClientRect().left))-cvR.left)/KSC:pw,kzM=kzEl?((kzEl.firstElementChild.getBoundingClientRect().top+kzEl.firstElementChild.getBoundingClientRect().bottom)/2-cvR.top)/KSC:T+14,ttl=$("kChov"),ttlR=ttl&&ttl.offsetWidth?(ttl.getBoundingClientRect().right-cvR.left)/KSC:0,ttlY=ttl&&ttl.offsetWidth?((ttl.getBoundingClientRect().top+ttl.getBoundingClientRect().bottom)/2-cvR.top)/KSC:kzM;   // Unterkante der Bedienung "Preis A + -" oben rechts: die Rand-Marke bleibt darunter und ueberlappt sie nicht
  const marke=(z,oben)=>{if(!z)return;const y1=Y(z.oben),y2=Y(z.unten);if(oben?y2>=T:y1<=hh-B)return;const sup=z.dir==="support",rgb=String(z.tf)==="240"?(sup?"132,204,22":"234,179,8"):sup?"26,216,194":"216,76,26",ab=oben?z.unten-kurs:kurs-z.oben;
    const tx=(oben?"▲ ":"▼ ")+(sup?"Support ":"Resistance ")+kPx(z.unten)+" – "+kPx(z.oben)+" · "+kMoney(ab)+" Punkte "+(oben?"darüber":"darunter"),w=(g.font="bold 11px ui-sans-serif,system-ui,sans-serif",g.measureText(tx).width)+14,y=oben?(kzEl&&ttl&&ttl.offsetWidth&&(Math.min(pw-8,kzL-3)-w)>ttlR+12?ttlY:Math.max(T+14,kzU+12)):hh-B-(($("kUhr")&&$("kUhr").offsetHeight?$("kUhr").offsetHeight/KSC:24)+30);
    const inZeile=oben&&kzEl&&ttl&&ttl.offsetWidth&&Math.abs(y-ttlY)<1,xr=inZeile?Math.min(pw-8,kzL-3):pw-8;   // oben: auf gleicher Hoehe wie der Titel (Bitcoin 1 Minute +x %), direkt links neben der Bedienung; passt es nicht, rechtsbuendig darunter
    g.font="bold 11px ui-sans-serif,system-ui,sans-serif";g.fillStyle="rgba("+rgb+",.85)";g.beginPath();if(g.roundRect)g.roundRect(xr-w,y-9,w,18,5);else g.rect(xr-w,y-9,w,18);g.fill();g.fillStyle="#fff";g.fillText(tx,xr-7,y+.5)};   // Rand-Marke (Zone nicht im Bild): klein und dezent
  marke(drueber,true);marke(darunter,false);
  g.restore()
}
