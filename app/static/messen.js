/* ---------- Mess-Werkzeug: Ticks, Kerzen und Zeit zwischen zwei Punkten ---------- */
let KM={on:false,a:null,b:null,drag:false,liste:[],kreuze:[]};   // liste: fertige Messungen, bleiben im Chart; a/b: die Messung, die gerade gezogen wird
const K_PER={"30s":30,"1m":60,"2m":120,"3m":180,"5m":300,"15m":900,"30m":1800,"1h":3600,"4h":14400,"1d":86400,"1w":604800};
const kPerSek=()=>K_PER[CH&&CH.tf]||(CH&&CH.bars&&CH.bars.length>2?CH.bars[CH.bars.length-1][0]-CH.bars[CH.bars.length-2][0]:60);
function kTimeAt(gi){const A=CH.bars,n=A.length,per=kPerSek();if(gi<=0)return A[0][0]+gi*per;if(gi>=n-1)return A[n-1][0]+(gi-(n-1))*per;const i=Math.floor(gi),f=gi-i;return A[i][0]+f*(A[i+1][0]-A[i][0])}
function kIdxAt(t){const A=CH.bars,n=A.length,per=kPerSek();if(t>=A[n-1][0])return n-1+(t-A[n-1][0])/per;if(t<=A[0][0])return(t-A[0][0])/per;let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(A[m][0]<=t)lo=m;else hi=m}return lo+(t-A[lo][0])/(A[lo+1][0]-A[lo][0])}
function kMessPunkt(e){const r=$("kCv").getBoundingClientRect(),x=Math.min((e.clientX-r.left)/KSC,CHY.pw),y=Math.min(Math.max((e.clientY-r.top)/KSC,CHY.T),CHY.hh-CHY.B);
  const gi=CHV.i0+Math.round(CHV.cnt+(CHV.FUT||0)-0.5-(CHV.pw-x)/CHV.BW);let pr=CHY.hi-(y-CHY.T)/CHY.ph*(CHY.hi-CHY.lo);const tk=KD&&KD.markt&&KD.markt.tick;if(tk)pr=Math.round(pr/tk)*tk;return{t:kTimeAt(gi),p:pr}}
function kMessKlick(){KM.on=!KM.on;if(KM.on&&typeof kVierAus==="function")kVierAus();if(!KM.on){KM.a=KM.b=null;KM.drag=false}   // Messen aus: fertige Messungen bleiben stehen, jede hat ihr eigenes X
  const b=$("kMesBtn");if(b)b.classList.toggle("an",KM.on);chartZeichnen()}
// ---- Rueckgaengig: geloeschte Messungen, Vierecke und Kreise (Knopf ↶ neben Kreis, oder Strg+Z) ----
const KUNDO=[];
function kUndoMerken(e){KUNDO.push(e);if(KUNDO.length>30)KUNDO.shift();kRueckStatus()}
function kRueckStatus(){const b=$("kRueckBtn");if(b){b.disabled=!KUNDO.length;b.style.opacity=KUNDO.length?"1":".4"}}
// Verschieben und Groesse aendern merken: nur die Lage (nicht Farbe oder Dicke) und nur, wenn sich wirklich etwas bewegt hat
const KLAGE={m:["a","b"],v:["t1","t2","hi","lo"],l:["t1","t2","p1","p2","pts","off"]};
function kLageMerken(art,obj,alt){const lage=o=>JSON.stringify(KLAGE[art].map(k=>o[k]));if(obj&&alt&&lage(obj)!==lage(alt))kUndoMerken({typ:"bew",art,m:obj,id:obj.id,alt:JSON.parse(JSON.stringify(alt))})}
function kRueck(){let e;
  // zuletzt Gezeichnetes wieder entfernen (Eintrag "n..."), sonst zuletzt Geloeschtes zurueckholen; Eintraege, die es nicht mehr gibt, ueberspringen
  while((e=KUNDO.pop())){
    if(e.typ==="bew"){let o=null;if(e.art==="m")o=KM.liste.includes(e.m)?e.m:KM.liste.find(x=>e.id&&x.id===e.id);else if(e.art==="v")o=kVierListe().find(v=>v.id===e.id);else o=kLinListe().find(v=>v.id===e.id);
      if(!o||o.lock)continue;KLAGE[e.art].forEach(k=>{if(e.alt[k]!==undefined)o[k]=e.alt[k]});if(e.art==="v")kVierMerken();if(e.art==="l")kLinMerken();break}
    if(e.typ==="nm"){if(KM.liste.includes(e.m)){KM.liste=KM.liste.filter(x=>x!==e.m);if(KM.sel===e.m)KM.sel=null;break}continue}
    if(e.typ==="nv"){kVierListe();if(KV.liste.some(v=>v.id===e.id)){KV.liste=KV.liste.filter(v=>v.id!==e.id);kVierMerken();if(KV.sel===e.id)KV.sel=null;break}continue}
    if(e.typ==="nl"){kLinListe();if(KL.liste.some(v=>v.id===e.id)){KL.liste=KL.liste.filter(v=>v.id!==e.id);kLinMerken();if(KL.sel===e.id)KL.sel=null;break}continue}
    break}
  kRueckStatus();if(!e){chartZeichnen();return}
  if(e.typ==="bew"||e.typ==="nm"||e.typ==="nv"||e.typ==="nl"){chartZeichnen();return}
  if(e.typ==="m"){if(e.m.id){KM.weg.delete(e.m.id);e.m.sig=null}KM.liste.splice(Math.min(e.i,KM.liste.length),0,e.m)}
  else if(e.typ==="v"){kVierListe();KV.liste.splice(Math.min(e.i,KV.liste.length),0,e.v);kVierMerken();KV.sel=e.v.id}
  else if(e.typ==="l"){kLinListe();KL.liste.splice(Math.min(e.i,KL.liste.length),0,e.l);kLinMerken();KL.sel=e.l.id}
  else if(e.typ==="vs"){kVierListe();KV.liste=KV.liste.concat(e.liste);kVierMerken()}
  chartZeichnen()}
window.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&(e.key==="z"||e.key==="Z")){const t=e.target&&e.target.tagName;if(t==="INPUT"||t==="TEXTAREA"||t==="SELECT"||(e.target&&e.target.isContentEditable))return;if(KUNDO.length){e.preventDefault();kRueck()}}});
setTimeout(kRueckStatus,0);
// ---- Messungen mit Auge: werden zwischen den Charts geteilt (der linke Chart ist eine eigene Seite) ----
const KMSP=()=>window.KLINKS?parent.localStorage:localStorage;
KM.weg=new Set();
// ein Abgleich in beide Richtungen: m.sig = letzter gemeinsamer Stand
const kMessPack=m=>JSON.stringify({id:m.id,sym:m.sym,tf:m.tf,a:m.a,b:m.b,rc:m.rc||"",ro:m.ro==null?100:m.ro,lock:!!m.lock});
function kMessSync(){let r="[]";try{r=KMSP().getItem("kMessGeteilt")||"[]"}catch(e){}let L=[];try{L=JSON.parse(r)}catch(e){}if(!Array.isArray(L))L=[];
  const map=new Map();L.forEach(x=>{if(!KM.weg.has(x.id))map.set(x.id,x)});const weg=[];
  KM.liste.forEach(m=>{if(!m.id||!m.geteilt)return;const cur=kMessPack(m),x=map.get(m.id);
    if(!m.sig){map.set(m.id,JSON.parse(cur));m.sig=cur}
    else if(!x){if(m.ausSp)weg.push(m);else{m.geteilt=false;m.alle=false;m.sig=null}}
    else if(cur!==m.sig){map.set(m.id,JSON.parse(cur));m.sig=cur}
    else if(JSON.stringify(x)!==m.sig){Object.assign(m,x);m.sig=kMessPack(m)}});
  if(weg.length)KM.liste=KM.liste.filter(m=>!weg.includes(m));
  map.forEach(x=>{if(!KM.liste.some(m=>m.id===x.id)){const m=Object.assign({},x,{alle:true,geteilt:true,ausSp:true});m.sig=kMessPack(m);KM.liste.push(m)}});
  KM.weg.clear();const neu=JSON.stringify([...map.values()]);if(neu!==r)try{KMSP().setItem("kMessGeteilt",neu)}catch(e){}}
const kMessSchreiben=kMessSync;
addEventListener("storage",e=>{if(e.key==="kMessGeteilt"&&typeof CH!=="undefined"&&CH)chartZeichnen()});
function kMessWeg(m){if(m.lock)return;if(m.geteilt&&m.id)KM.weg.add(m.id);const i=KM.liste.indexOf(m);if(i>=0)kUndoMerken({typ:"m",m,i});KM.liste=KM.liste.filter(x=>x!==m);chartZeichnen()}
function kMessEnde(){KM.on=false;KM.a=KM.b=null;KM.drag=false;const b=$("kMesBtn");if(b)b.classList.remove("an");chartZeichnen()}
const kDauerK=sek=>{sek=Math.round(Math.abs(sek));const d=Math.floor(sek/86400),h=Math.floor(sek%86400/3600),m=Math.floor(sek%3600/60),x=sek%60;return d?d+" T"+(h?" "+h+" Std":""):h?h+" Std"+(m?" "+m+" Min":""):m?m+" Min"+(x?" "+x+" Sek":""):x+" Sek"};
function kMessZeichnen(g,C,Y,X,i0,pw,hh,B,T){
  kMessSync();
  KM.kreuze=[];if(KSICHT||!CH||!CH.bars||!CH.bars.length)return;
  g.save();g.beginPath();g.rect(0,T,pw,hh-B-T);g.clip();   // Messungen bleiben in der Chartflaeche, nie in Preisskala oder Zeitleiste
  KM.liste.forEach(m=>{if(m.sym===CH.sym&&(!m.tf||m.tf===CH.tf||m.alle))kMessEin(g,C,Y,X,i0,pw,hh,B,T,m.a,m.b,m)});
  if(KM.a&&KM.b)kMessEin(g,C,Y,X,i0,pw,hh,B,T,KM.a,KM.b,null);
  g.restore()}
function kMessEin(g,C,Y,X,i0,pw,hh,B,T,A,Bp,m){
  xa=X(kIdxAt(A.t)-i0),xb=X(kIdxAt(Bp.t)-i0),ya=Y(A.p),yb=Y(Bp.p);
  // Liegt das Eingezeichnete nicht mehr im sichtbaren Chart (weggeschoben), verschwinden auch die Werte - kein Schild am Rand
  if(Math.max(xa,xb)<8||Math.min(xa,xb)>pw-8||Math.max(ya,yb)<T+8||Math.min(ya,yb)>hh-B-8){if(m)m.lage=null;return}
  const hoch=Bp.p>=A.p,col=(m&&m.rc)||(hoch?"#22c55e":"#ef4444"),al=m&&m.ro!=null?m.ro/100:1,tk=(KD&&KD.markt&&KD.markt.tick)||0.01,dp=Bp.p-A.p,ticks=Math.round(Math.abs(dp)/tk),dt=Bp.t-A.t;
  const kerzen=Math.round(Math.abs(kIdxAt(Bp.t)-kIdxAt(A.t))),pz=A.p?Math.abs(dp)/A.p*100:0,units=parseFloat($("kUnits")&&$("kUnits").value)||0,mult=(KD&&KD.markt&&KD.markt.mult)||1;
  g.save();g.fillStyle=col;g.globalAlpha=.14*al;g.fillRect(Math.min(xa,xb),Math.min(ya,yb),Math.abs(xb-xa),Math.abs(yb-ya));g.globalAlpha=al;
  g.strokeStyle=col;g.fillStyle=col;g.lineWidth=1.5;g.setLineDash([]);g.strokeRect(Math.min(xa,xb),Math.min(ya,yb),Math.abs(xb-xa),Math.abs(yb-ya));
  const pfeil=(x1,y1,x2,y2)=>{g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();const w=Math.atan2(y2-y1,x2-x1);g.beginPath();g.moveTo(x2,y2);g.lineTo(x2-8*Math.cos(w-.4),y2-8*Math.sin(w-.4));g.lineTo(x2-8*Math.cos(w+.4),y2-8*Math.sin(w+.4));g.closePath();g.fill()};
  if(Math.abs(yb-ya)>6)pfeil(xb,ya,xb,yb);if(Math.abs(xb-xa)>6)pfeil(xa,yb,xb,yb);
  const zeilen=[(hoch?"▲ ":"▼ ")+ticks+" Ticks · "+kPx(Math.abs(dp))+" ("+pz.toFixed(2).replace(".",",")+" %)",(dt>=0?"→ ":"← ")+kerzen+" Kerzen · "+kDauerK(dt)];
  if(units>0&&KD&&KD.konto)zeilen.push((hoch?"Long ":"Short ")+"mit "+units+": "+(ticks*tk*mult*units).toLocaleString("de-DE",{maximumFractionDigits:2})+" "+KD.konto.waehrung);
  g.font="bold 11px ui-sans-serif,system-ui,sans-serif";const tw=Math.max(...zeilen.map(z=>g.measureText(z).width))+16,th=zeilen.length*16+8;
  let bx=Math.min(Math.max(xb-tw/2,6),pw-tw-6),by=hoch?yb-th-10:yb+10;by=Math.min(Math.max(by,T+4),hh-B-th-4);
  if(m)m.lage={x1:Math.min(xa,xb),x2:Math.max(xa,xb),y1:Math.min(ya,yb),y2:Math.max(ya,yb),xa,xb,ya,yb,bx,by,tw,th};   // zum Anfassen und Verschieben
  g.fillStyle=col;g.beginPath();if(g.roundRect)g.roundRect(bx,by,tw,th,6);else g.rect(bx,by,tw,th);g.fill();
  g.fillStyle=/^#(f{2}|e|d)/i.test(col)&&/^#[fed].[fed]/i.test(col)?"#111":"#fff";g.textAlign="left";g.textBaseline="middle";zeilen.forEach((z,i)=>g.fillText(z,bx+8,by+12+i*16));g.restore();
}
// ---- Fertige Messung: Rand oder Ecke anfassen = Groesse aendern; farbiges Schild oder Flaeche anfassen = verschieben ----
function kMessGriff(e){if(KSICHT||!CH||!CHY)return null;const r=$("kCv").getBoundingClientRect(),x=(e.clientX-r.left)/KSC,y=(e.clientY-r.top)/KSC;if(x>CHY.pw||y>=CHY.hh-CHY.B)return null;const G=7;
  for(let i=KM.liste.length-1;i>=0;i--){const m=KM.liste[i],l=m.lage;if(m.sym!==CH.sym||(m.tf&&m.tf!==CH.tf&&!m.alle)||!l)continue;if(x>=l.bx&&x<=l.bx+l.tw&&y>=l.by&&y<=l.by+l.th)return null;   // Schild: verschieben
    const inY=y>=l.y1-G&&y<=l.y2+G,inX=x>=l.x1-G&&x<=l.x2+G;let ex=null,ey=null;
    if(inY&&Math.abs(x-l.x1)<=G)ex=l.xa<=l.xb?"a":"b";else if(inY&&Math.abs(x-l.x2)<=G)ex=l.xa<=l.xb?"b":"a";
    if(inX&&Math.abs(y-l.y1)<=G)ey=l.ya<=l.yb?"a":"b";else if(inX&&Math.abs(y-l.y2)<=G)ey=l.ya<=l.yb?"b":"a";
    if(ex||ey)return{m,ex,ey}}
  return null}
let KMV=null,KMSCHLUCK=false;
function kMessTreffer(e){if(KSICHT||!CH||!CHY)return null;const r=$("kCv").getBoundingClientRect(),x=(e.clientX-r.left)/KSC,y=(e.clientY-r.top)/KSC;
  for(let i=KM.liste.length-1;i>=0;i--){const m=KM.liste[i],l=m.lage;if(m.sym!==CH.sym||(m.tf&&m.tf!==CH.tf&&!m.alle)||!l)continue;
    if(x>=l.bx&&x<=l.bx+l.tw&&y>=l.by&&y<=l.by+l.th)return m;
    if(x<=CHY.pw&&y<CHY.hh-CHY.B&&x>=l.x1-5&&x<=l.x2+5&&y>=l.y1-5&&y<=l.y2+5)return m}
  return null}
$("kCv").addEventListener("mousedown",e=>{KMSCHLUCK=false;if(e.button!==0||e.shiftKey||!CHY||!CHV||KV.on||kHit(e)||(KD&&KD.markt&&kNaheLinie(e)))return;   // X-Knoepfe, Order-/SL-/TP-Linien und das Viereck-Zeichnen haben Vorrang; Shift = neue Messung
  const gr=kMessGriff(e);if(gr&&gr.m.lock){KM.sel=gr.m;e.preventDefault();e.stopImmediatePropagation();KMSCHLUCK=true;return}if(gr){KM.sel=gr.m;e.preventDefault();e.stopImmediatePropagation();KMSCHLUCK=true;KMV={m:gr.m,gr:gr,vor:JSON.parse(JSON.stringify({a:gr.m.a,b:gr.m.b}))};return}   // Rand/Ecke: Groesse aendern
  const m=kMessTreffer(e);if(!m){KM.sel=null;return}KM.sel=m;e.preventDefault();e.stopImmediatePropagation();KMSCHLUCK=true;if(m.lock)return;KMV={m,start:kMessPunkt(e),a:Object.assign({},m.a),b:Object.assign({},m.b),vor:JSON.parse(JSON.stringify({a:m.a,b:m.b}))}},true);
$("kCv").addEventListener("click",e=>{if(KMSCHLUCK){KMSCHLUCK=false;e.stopImmediatePropagation()}},true);
window.addEventListener("mousemove",e=>{if(KMV&&KMV.gr&&CHY&&CHV){const p=kMessPunkt(e),g=KMV.gr,m=KMV.m;if(g.ex)m[g.ex]={t:p.t,p:m[g.ex].p};if(g.ey)m[g.ey]={t:m[g.ey].t,p:p.p};chartZeichnen()}
  else if(KMV&&CHY&&CHV){const p=kMessPunkt(e),di=kIdxAt(p.t)-kIdxAt(KMV.start.t),dp=p.p-KMV.start.p;
    ["a","b"].forEach(k=>{KMV.m[k]={t:kTimeAt(kIdxAt(KMV[k].t)+di),p:KMV[k].p+dp}});chartZeichnen()}
  if(e.target===$("kCv")&&!KV.on&&!KMV){const gr=!AX&&!DR&&!kHit(e)&&kMessGriff(e);if(gr)setTimeout(()=>{$("kCv").style.cursor=gr.ex&&gr.ey?"nwse-resize":gr.ex?"ew-resize":"ns-resize"},0)}
  if(e.target===$("kCv")&&!KV.on&&KMV&&KMV.gr)setTimeout(()=>{$("kCv").style.cursor=KMV&&KMV.gr?(KMV.gr.ex&&KMV.gr.ey?"nwse-resize":KMV.gr.ex?"ew-resize":"ns-resize"):""},0);
  if(e.target===$("kCv")&&!KV.on&&!(KMV&&KMV.gr)&&!(!KMV&&kMessGriff(e))&&(KMV||(!AX&&!DR&&!kHit(e)&&kMessTreffer(e))))setTimeout(()=>{$("kCv").style.cursor="move"},0)});
window.addEventListener("mouseup",()=>{if(KMV)kLageMerken("m",KMV.m,KMV.vor);KMV=null;if(KM.drag)KMSCHLUCK=true});   // der Klick nach dem Aufziehen darf nicht gleich das X der neuen Messung treffen
