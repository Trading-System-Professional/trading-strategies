/* ---------- Viereck-Werkzeug (wie das Rechteck bei TradingView): Zone markieren, ohne Zahlen ---------- */
// Gespeichert je Markt als {id,sym,t1,t2,hi,lo,ext,fc,deck,rc}. ext = laeuft automatisch nach rechts weiter.
// Beide Charts (links und rechts) benutzen denselben Speicher, damit jedes Viereck in beiden erscheint.
// Kreis-Werkzeug: derselbe Eintrag mit form:"kreis" (Kreis/Oval in den Rahmen eingepasst, laeuft nie nach rechts weiter).
const KVSP=()=>window.KLINKS?parent.localStorage:localStorage;
let KV={on:false,form:"",neu:null,drag:null,sel:null,hov:null,klick:null,schluck:false,roh:null,liste:[]};
const KV_STD={ext:true,fc:"#3b82f6",deck:20,rc:"#3b82f6"};
const KV_FARBEN=["#3b82f6","#22c55e","#ef4444","#eab308","#f97316","#a855f7","#06b6d4","#cbd5e1"];
const kVierSym=()=>CH&&CH.sym;   // jeder Markt hat seine eigenen Vierecke und Kreise (Gold Spot und Gold Mikro getrennt)
function kVierStd(){try{return Object.assign({},KV_STD,JSON.parse(KVSP().getItem("kVierStd")||"{}"))}catch(e){return Object.assign({},KV_STD)}}
function kVierStdSetzen(o){try{KVSP().setItem("kVierStd",JSON.stringify(Object.assign(kVierStd(),o)))}catch(e){}}
function kVierListe(){let r="[]";try{r=KVSP().getItem("kVier")||"[]"}catch(e){}
  if(r!==KV.roh){KV.roh=r;try{KV.liste=JSON.parse(r)}catch(e){KV.liste=[]}if(!Array.isArray(KV.liste))KV.liste=[]}return KV.liste}
function kVierMerken(){KV.roh=JSON.stringify(KV.liste);try{KVSP().setItem("kVier",KV.roh)}catch(e){}}
const kVierTf=()=>String(CH&&CH.tf);   // Kreise gibt es nur in der Zeitebene, in der sie gezeichnet wurden; Vierecke ueberall
const kVierMeine=()=>{if(KSICHT)return[];const s=kVierSym(),tf=kVierTf();return kVierListe().filter(v=>(v.sym===s||(v.hy&&kSymGl(v.sym,s)))&&(!v.tf||v.tf===tf||v.alle!==false))};   // wie bei den Linien: ueberall sichtbar, ausser das Auge ist aus (alle=false)
const kVierGew=()=>KV.sel==null?null:kVierMeine().find(v=>v.id===KV.sel)||null;
const kVierName=v=>v&&v.form==="kreis"?"Kreis":"Viereck";
function kVierAus(){KV.on=false;KV.neu=null;["kVierBtn","kKreisBtn"].forEach(i=>{const b=$(i);if(b)b.classList.remove("an")})}
function kVierKlick(form){form=form||"";const an=!(KV.on&&KV.form===form);if(an&&KM.on)kMessEnde();kVierAus();KV.on=an;KV.form=form;KV.sel=null;const b=$(form==="kreis"?"kKreisBtn":"kVierBtn");if(b)b.classList.toggle("an",an);chartZeichnen()}
function kVierWeg(id){kVierListe();{const vv=KV.liste.find(v=>v.id===id);if(vv&&vv.lock)return}{const i=KV.liste.findIndex(v=>v.id===id);if(i>=0&&typeof kUndoMerken==="function")kUndoMerken({typ:"v",v:KV.liste[i],i})}KV.liste=KV.liste.filter(v=>v.id!==id);kVierMerken();if(KV.sel===id)KV.sel=null;kVierBoxZu();chartZeichnen()}
// Bildschirmlage eines Vierecks (X/Y aus dem zuletzt gezeichneten Chart)
function kVierLage(v){const Xv=t=>CHV.pw-(CHV.cnt+(CHV.FUT||0)-(kIdxAt(t)-CHV.i0)-0.5)*CHV.BW,Yv=p=>CHY.T+(CHY.hi-p)/(CHY.hi-CHY.lo)*CHY.ph;
  const x1=Xv(v.t1),x2=v.ext?Math.max(CHY.pw,x1):Xv(v.t2),gx=v.ext?Math.max(x1+12,CHY.pw-7):x2;return{x1,x2,gx,y1:Yv(v.hi),y2:Yv(v.lo)}}
const kVierGriffe=l=>[["tl",l.x1,l.y1],["bl",l.x1,l.y2],["tr",l.gx,l.y1],["br",l.gx,l.y2]];
// Kreis: Abstand zur Rundung in Bildpunkten (negativ = innerhalb)
function kKreisAb(l,x,y){const a=Math.max(1,(l.x2-l.x1)/2),b=Math.max(1,(l.y2-l.y1)/2);return(Math.hypot((x-(l.x1+a))/a,(y-(l.y1+b))/b)-1)*Math.min(a,b)}
const kVierDrin=(v,l,x,y)=>v.form==="kreis"&&v.id!==KV.sel?kKreisAb(l,x,y)<=0:x>=l.x1&&x<=l.x2&&y>=l.y1&&y<=l.y2;   // gewaehlter Kreis: ganzer Rahmen, damit man die Eckpunkte erreicht
function kVierTreffer(x,y){const L=kVierMeine(),s=kVierGew();
  if(s){const g=kVierGriffe(kVierLage(s)).find(g=>Math.hypot(x-g[1],y-g[2])<=9);if(g)return{v:s,teil:g[0]}}
  for(let i=L.length-1;i>=0;i--){const l=kVierLage(L[i]);if(L[i].form==="kreis"){if(Math.abs(kKreisAb(l,x,y))<=8)return{v:L[i],teil:"rand"};continue}const inX=x>=l.x1-8&&x<=l.x2+8,inY=y>=l.y1-8&&y<=l.y2+8;
    if(inX&&inY&&(Math.abs(y-l.y1)<=8||Math.abs(y-l.y2)<=8||Math.abs(x-l.x1)<=8||(!L[i].ext&&Math.abs(x-l.x2)<=8)))return{v:L[i],teil:"rand"}}
  let best=null,bh=1e9;L.forEach(v=>{const l=kVierLage(v);if(kVierDrin(v,l,x,y)&&l.y2-l.y1<=bh){best=v;bh=l.y2-l.y1}});
  return best?{v:best,teil:"innen"}:null}
// Flaeche und Rahmen: werden VOR den Kerzen gezeichnet, damit die Kerzen gut sichtbar bleiben
function kVierEins(g,Y,X,i0,pw,v,gew){const x1=X(kIdxAt(v.t1)-i0),x2=v.ext?Math.max(pw,x1):X(kIdxAt(v.t2)-i0),y1=Y(v.hi),y2=Y(v.lo);if(x1>pw||x2<0)return;
  if(v.form==="kreis"){g.beginPath();g.ellipse((x1+x2)/2,(y1+y2)/2,Math.max(1,(x2-x1)/2),Math.max(1,(y2-y1)/2),0,0,2*Math.PI);
    g.globalAlpha=Math.max(0,Math.min(100,v.deck))/100;g.fillStyle=v.fc;g.fill();g.globalAlpha=1;g.globalAlpha=(v.ro==null?100:v.ro)/100;g.strokeStyle=v.rc;g.lineWidth=(v.dk||2.5)+(gew?1:0);g.stroke();g.globalAlpha=1;return}
  const a=Math.max(-5,x1),b=Math.min(pw,x2);g.globalAlpha=Math.max(0,Math.min(100,v.deck))/100;g.fillStyle=v.fc;g.fillRect(a,y1,Math.max(1,b-a),Math.max(1,y2-y1));g.globalAlpha=1;
  g.globalAlpha=(v.ro==null?100:v.ro)/100;g.strokeStyle=v.rc;g.lineWidth=(v.dk||1.5)+(gew?1:0);g.beginPath();g.moveTo(a,y1);g.lineTo(b,y1);g.moveTo(a,y2);g.lineTo(b,y2);
  if(x1>=0){g.moveTo(x1,y1);g.lineTo(x1,y2)}if(!v.ext&&x2<=pw){g.moveTo(x2,y1);g.lineTo(x2,y2)}g.stroke();g.globalAlpha=1}
function kVierFlaeche(g,Y,X,i0,pw,T,ph){if(!CH||!(CH.bars||[]).length)return;g.save();g.beginPath();g.rect(0,T,pw,ph);g.clip();g.setLineDash([]);
  kVierMeine().forEach(v=>kVierEins(g,Y,X,i0,pw,v,v.id===KV.sel&&kVierAktiv(v)));if(KV.neu)kVierEins(g,Y,X,i0,pw,kVierAusNeu(),true);g.restore()}
// Eckpunkte am gewaehlten Viereck: ueber den Kerzen. Loeschen und Einstellen ueber die kleine Leiste (zeichenleiste.js).
const kVierAktiv=v=>KV.drag?KV.drag.id===v.id:KV.hov===v.id;   // Maus drauf (oder gerade am Ziehen): nur dann Eckpunkte und dicker Rand
function kVierGriffZeichnen(g,C,chip,pw,T,ph){const w=kVierGew(),s=w&&kVierAktiv(w)?w:null;
  if(s){const l=kVierLage(s);g.save();g.beginPath();g.rect(0,T,pw,ph);g.clip();if(s.form==="kreis"){g.setLineDash([4,4]);g.lineWidth=1;g.strokeStyle=s.rc;g.strokeRect(l.x1,l.y1,l.x2-l.x1,l.y2-l.y1);g.setLineDash([])}kVierGriffe(l).forEach(([,x,y])=>{if(x<-6||x>pw+1||y<T-6||y>T+ph+6)return;g.beginPath();g.arc(x,y,5,0,7);g.fillStyle="#fff";g.fill();g.lineWidth=2;g.strokeStyle=s.rc;g.stroke()});g.restore()}
  g.textAlign="left";g.lineWidth=1}
const kVierAusNeu=()=>{const n=KV.neu,s=kVierStd();return Object.assign({t1:Math.min(n.a.t,n.b.t),t2:Math.max(n.a.t,n.b.t),hi:Math.max(n.a.p,n.b.p),lo:Math.min(n.a.p,n.b.p)},s,KV.form==="kreis"?{form:"kreis",ext:false}:{})};
function kVierFertig(){if(!KV.neu)return;const v=kVierAusNeu();if(v.hi===v.lo)return;if(v.t2<=v.t1)v.t2=v.t1+kPerSek();v.id=Date.now()+"-"+Math.floor(Math.random()*1000);v.sym=kVierSym();v.tf=kVierTf();
  kVierListe();KV.liste.push(v);kVierMerken();if(typeof kUndoMerken==="function")kUndoMerken({typ:"nv",id:v.id});kVierAus();KV.sel=v.id;chartZeichnen()}
// ---- Maus ----
const kVierXY=e=>{const r=$("kCv").getBoundingClientRect();return[(e.clientX-r.left)/KSC,(e.clientY-r.top)/KSC]};
function kVierSchlucken(e){e.preventDefault();e.stopImmediatePropagation();KV.schluck=true}
$("kCv").addEventListener("mousedown",e=>{KV.schluck=false;KV.klick=null;if(e.button!==0||!CHY||!CHV||!CH||!(CH.bars||[]).length||kHit(e))return;   // Knoepfe im Chart haben Vorrang
  const[x,y]=kVierXY(e);if(x>CHY.pw||y>=CHY.hh-CHY.B)return;
  if(KV.on){kVierSchlucken(e);if(KV.neu&&KV.neu.warten){KV.neu.b=kMessPunkt(e);kVierFertig()}else{const p=kMessPunkt(e);KV.neu={a:p,b:p,x,y,warten:false}}chartZeichnen();return}
  if(KM.on||e.shiftKey||(KD&&KD.markt&&kNaheLinie(e)))return;   // Messen sowie Order-, SL- und TP-Linien haben Vorrang
  const h=kVierTreffer(x,y);
  if(h&&(h.teil!=="innen"||h.v.id===KV.sel)){kVierSchlucken(e);KV.sel=h.v.id;KV.drag=h.v.lock?null:{id:h.v.id,teil:h.teil==="rand"?"innen":h.teil,start:kMessPunkt(e),alt:Object.assign({},h.v),bewegt:false};chartZeichnen();return}
  if(h){KV.klick={id:h.v.id,x,y};return}   // innen in ein nicht gewaehltes Viereck: Chart laesst sich normal ziehen, ein Klick ohne Ziehen waehlt es aus
  if(KV.sel!=null){KV.sel=null;kVierBoxZu();chartZeichnen()}},true);
$("kCv").addEventListener("click",e=>{if(KV.schluck){KV.schluck=false;e.stopImmediatePropagation()}},true);
window.addEventListener("mousemove",e=>{if(!CHY||!CHV||!CH)return;
  if(KV.neu){KV.neu.b=kMessPunkt(e);chartZeichnen()}
  else if(KV.drag){const d=KV.drag,v=kVierMeine().find(x=>x.id===d.id);if(!v)return;const p=kMessPunkt(e),a=d.alt;d.bewegt=true;
    if(d.teil==="innen"){const di=kIdxAt(p.t)-kIdxAt(d.start.t),dp=p.p-d.start.p;v.t1=kTimeAt(kIdxAt(a.t1)+di);v.t2=kTimeAt(kIdxAt(a.t2)+di);v.hi=a.hi+dp;v.lo=a.lo+dp}
    else{const oben=d.teil[0]==="t",links=d.teil[1]==="l",fp=oben?a.lo:a.hi;v.hi=Math.max(fp,p.p);v.lo=Math.min(fp,p.p);
      if(links){const ft=v.ext?null:a.t2;if(ft===null){v.t1=p.t;v.t2=Math.max(a.t2,p.t+kPerSek())}else{v.t1=Math.min(ft,p.t);v.t2=Math.max(ft,p.t)}}
      else if(!v.ext){v.t1=Math.min(a.t1,p.t);v.t2=Math.max(a.t1,p.t)}}   // verlaengert: die rechten Griffe aendern nur den Preis
    chartZeichnen()}
  if(e.target===$("kCv")){const[x,y]=kVierXY(e);if(x<=CHY.pw&&y<CHY.hh-CHY.B){if(KV.on)$("kCv").style.cursor="crosshair";else if(!AX&&!DR&&!kHit(e)){const h=kVierTreffer(x,y);
      if(h&&h.teil.length===2)$("kCv").style.cursor=h.teil==="tl"||h.teil==="br"?"nwse-resize":"nesw-resize";else if(h&&(h.teil==="rand"||h.v.id===KV.sel))$("kCv").style.cursor="move"}}}});
$("kCv").addEventListener("mousemove",e=>{if(!CHY||!CHV||!CH||!(CH.bars||[]).length)return;const[x,y]=kVierXY(e),h=kHit(e);if(h&&(h.hoverId==="v|x"||h.hoverId==="v|z"))return;   // Maus auf dem X: es bleibt stehen
  const t=x<=CHY.pw&&y<CHY.hh-CHY.B?kVierTreffer(x,y):null,id=t?t.v.id:null;if(id!==KV.hov){KV.hov=id;chartZeichnen()}});
$("kCv").addEventListener("mouseleave",()=>{if(KV.hov!=null){KV.hov=null;chartZeichnen()}});
window.addEventListener("mouseup",e=>{
  if(KV.neu&&!KV.neu.warten){const[x,y]=kVierXY(e);if(Math.hypot(x-KV.neu.x,y-KV.neu.y)>6){KV.neu.b=kMessPunkt(e);kVierFertig()}else KV.neu.warten=true}   // ziehen ODER zweimal klicken
  if(KV.drag){if(KV.drag.bewegt){kVierMerken();kLageMerken("v",kVierListe().find(v=>v.id===KV.drag.id),KV.drag.alt)}KV.drag=null;chartZeichnen()}
  if(KV.klick){const k=KV.klick;KV.klick=null;const[x,y]=kVierXY(e);if(Math.hypot(x-k.x,y-k.y)<4){KV.sel=k.id;chartZeichnen()}}});
addEventListener("keydown",e=>{const t=e.target&&e.target.tagName;
  if(e.key==="Escape"){if(KV.on||KV.neu||KV.sel!=null){kVierAus();KV.sel=null;chartZeichnen()}kVierBoxZu()}
  else if((e.key==="Delete"||e.key==="Backspace")&&KV.sel!=null&&t!=="INPUT"&&t!=="TEXTAREA"&&t!=="SELECT"){e.preventDefault();kVierWeg(KV.sel)}});
addEventListener("storage",e=>{if(e.key==="kVier"&&CH)chartZeichnen()});
// ---- Einstellungen: gelten fuer das gewaehlte Viereck, sonst fuer neue ----
function kVierBoxZu(){const b=$("kVierBox");if(b)b.style.display="none"}
function kVierBox_(x,y){let b=$("kVierBox");
  if(!b){b=document.createElement("div");b.id="kVierBox";document.body.appendChild(b);
    b.addEventListener("click",ev=>ev.stopPropagation());
    document.addEventListener("click",ev=>{if(ev.target.id!=="kCv")kVierBoxZu()})}
  b.style.display="block";kVierBoxBauen();b.style.left=Math.max(8,Math.min(x,innerWidth-b.offsetWidth-8))+"px";b.style.top=Math.max(8,Math.min(y,innerHeight-b.offsetHeight-8))+"px"}
function kVierWert(k,wert){const v=kVierGew();if(v){v[k]=wert;kVierMerken()}if(k!=="ext"||!v)kVierStdSetzen({[k]:wert});chartZeichnen()}   // Farben werden auch fuer neue gemerkt; "verlaengern" eines einzelnen Vierecks nicht
function kVierBoxBauen(){const b=$("kVierBox");if(!b||b.style.display!=="block")return;const v=kVierGew(),w=v||kVierStd();
  const reihe=(k,titel)=>`<div class="kvz"><b>${titel}</b><div class="kvf">${KV_FARBEN.map(f=>`<button class="${w[k]===f?"an":""}" style="background:${f}" onclick="kVierWert('${k}','${f}');kVierBoxBauen()"></button>`).join("")}<input type="color" value="${w[k]}" title="Eigene Farbe" oninput="kVierWert('${k}',this.value)"></div></div>`;
  b.innerHTML=`<div style="font-weight:700">${v?(v.form==="kreis"?"Dieser Kreis":"Dieses Viereck"):"Neue Zeichnungen"}</div>
    <div class="kvz" style="${v&&v.form==="kreis"?"display:none":""}"><b>Nach rechts</b><div class="kvw">${[[true,"Automatisch verlängern"],[false,"Nur bis wo gezeichnet"]].map(([x,t])=>`<button class="knopf ${!!w.ext===x?"an":""}" onclick="kVierWert('ext',${x});kVierBoxBauen()">${t}${!!w.ext===x?" ✓":""}</button>`).join("")}</div></div>
    ${reihe("fc","Füllfarbe")}
    <div class="kvz"><b>Deckkraft</b><div class="kvd"><input type="range" min="0" max="100" step="5" value="${w.deck}" oninput="kVierWert('deck',+this.value);this.nextElementSibling.textContent=this.value+' %'"><span>${w.deck} %</span></div></div>
    ${reihe("rc","Rahmenfarbe")}
    ${v?`<div class="kvz"><button class="knopf" onclick="kVierWeg('${v.id}')">${kVierName(v)==="Kreis"?"Diesen Kreis":"Dieses Viereck"} löschen</button></div>`:""}
    <div class="kvz"><button class="knopf" onclick="kVierAlle(this)">Alle Vierecke und Kreise in diesem Markt löschen (${kVierMeine().length})</button></div>`}
function kVierAlle(btn){if(!btn.dataset.sicher){btn.dataset.sicher="1";btn.textContent="Wirklich alle löschen? Noch einmal klicken";return}
  const weg=new Set(kVierMeine().filter(v=>!v.lock).map(v=>v.id));if(typeof kUndoMerken==="function"&&weg.size)kUndoMerken({typ:"vs",liste:KV.liste.filter(v=>weg.has(v.id))});KV.liste=KV.liste.filter(v=>!weg.has(v.id));kVierMerken();KV.sel=null;kVierBoxZu();chartZeichnen()}
