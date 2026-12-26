function kVwapMarke(g,Y,ind,lo,hi,pw){   // Marken an der Preisskala: aktueller VWAP (gruen = Kurs darueber, rot = darunter), EMA 100 (dunkelblau) und EMA 200 (hellblau), Farben wie die Linien im Chart
  const last=CH.bars[CH.bars.length-1][4],lt=a=>a&&a.length?a[a.length-1]:null,vw=lt(ind.vw),e1=lt(ind.e100),e2=lt(ind.e200),t=[],im=v=>v!=null&&v>=lo&&v<=hi;
  if(im(vw))t.push({v:vw,col:last>vw?"#16a34a":"#e11d48",fg:"#fff"});
  if(im(e1))t.push({v:e1,col:"#2962ff",fg:"#fff"});
  if(im(e2))t.push({v:e2,col:"#87CEFA",fg:"#0b1220"});
  if(!t.length)return;t.forEach(x=>{x.y=Y(x.v);x.ty=x.y});t.sort((p,q)=>p.y-q.y);for(let i=1;i<t.length;i++)if(t[i].ty-t[i-1].ty<19)t[i].ty=t[i-1].ty+19;   // liegen zwei Marken fast gleich, rutscht die untere ein Stueck nach unten
  g.save();g.font="bold 11px ui-sans-serif,system-ui,sans-serif";
  t.forEach(x=>{const txt=CH.sym==="BTC-USD"?kPx(x.v).replace(/,00$/,""):kPx(x.v),w=Math.max(58,g.measureText(txt).width+12);
    g.strokeStyle=x.col;g.lineWidth=1;g.setLineDash([2,3]);g.beginPath();g.moveTo(pw-8,x.y);g.lineTo(pw+2,x.ty);g.stroke();g.setLineDash([]);
    g.fillStyle=x.col;g.beginPath();if(g.roundRect)g.roundRect(pw+2,x.ty-9,w,18,4);else g.rect(pw+2,x.ty-9,w,18);g.fill();
    g.fillStyle=x.fg;g.textAlign="left";g.textBaseline="middle";g.fillText(txt,pw+8,x.ty+.5)});g.restore()
}
function kIndRange(ind,i0,i1,lo,hi){["e9","e21","e100","e200","vw"].forEach(k=>{const a=ind[k];for(let i=i0;i<i1;i++){const v=a[i];if(v==null)continue;if(v<lo)lo=v;if(v>hi)hi=v}});return[lo,hi]}
function kIndFill(g,Y,X,ind,i0,cnt){
  if(i0>0){const X0=X;X=i=>X0(i-1);i0--;cnt++}   // eine Kerze weiter links anfangen: Wolken und Linien reichen bis zum linken Rand (nicht erst ab der Mitte der ersten Kerze)
  const A=CH.bars,quad=(a,b,col)=>{for(let i=1;i<cnt;i++){const gi=i0+i,gp=gi-1,xa=X(i-1),xb=X(i);if(a[gi]==null||a[gp]==null||b[gi]==null||b[gp]==null)continue;g.fillStyle=col(gi);g.beginPath();g.moveTo(xa,Y(a[gp]));g.lineTo(xb,Y(a[gi]));g.lineTo(xb,Y(b[gi]));g.lineTo(xa,Y(b[gp]));g.closePath();g.fill()}};
  const al=ind.ma==="alma",cu=al?"rgba(76,175,80,.5)":"rgba(34,197,94,.34)",cd=al?"rgba(242,54,69,.5)":"rgba(239,68,68,.34)",zu=al?"rgba(76,175,80,.2)":"rgba(34,197,94,.22)",zd=al?"rgba(242,54,69,.2)":"rgba(239,68,68,.22)";
  quad(ind.e9,ind.e21,gi=>ind.e9[gi]>ind.e21[gi]?cu:cd);        // Wolke 9/21: gruen bei 9 ueber 21, sonst rot (ALMA: Deckkraft 50 %)
  quad(ind.e100,ind.e200,gi=>A[gi][4]>ind.vw[gi]?zu:zd);       // Band 100/200: gruen bei Kurs ueber VWAP, sonst rot (ALMA: Deckkraft 20 %)
}
function kIndLinien(g,C,Y,X,ind,i0,cnt){
  if(i0>0){const X0=X;X=i=>X0(i-1);i0--;cnt++}   // eine Kerze weiter links anfangen: Wolken und Linien reichen bis zum linken Rand (nicht erst ab der Mitte der ersten Kerze)
  const A=CH.bars,linie=(a,col,w,dash)=>{g.strokeStyle=col;g.lineWidth=w;g.setLineDash(dash||[]);g.beginPath();let st=false;for(let i=0;i<cnt;i++){const v=a[i0+i];if(v==null){st=false;continue}const y=Y(v),x=X(i);st?g.lineTo(x,y):g.moveTo(x,y);st=true}g.stroke();g.setLineDash([])};
  g.lineJoin="round";
  if(ind.ma==="alma"){   // deine Einstellungen aus "Golden ALMA Strategie V1.0": 200 hellblau und 100 blau (dick), 21 rot, 15 gestrichelt, 9 gruen
    linie(ind.e200,"#87CEFA",3.2);linie(ind.e100,"#2962ff",3.2);linie(ind.e21,"#F23645",1.2);linie(ind.e15,"#cbd5e1",1.2,[5,4]);linie(ind.e9,"#4CAF50",1.2)
  }else{linie(ind.e200,"#87CEFA",2.6);linie(ind.e100,"#2962ff",2.6);linie(ind.e21,"#ef4444",1.2);linie(ind.e15,C("--mut"),1.2,[5,4]);linie(ind.e9,"#22c55e",1.2)}
  g.lineWidth=3;for(let i=1;i<cnt;i++){const gi=i0+i;g.strokeStyle=A[gi][4]>ind.vw[gi]?"#16a34a":"#e11d48";g.beginPath();g.moveTo(X(i-1),Y(ind.vw[gi-1]));g.lineTo(X(i),Y(ind.vw[gi]));g.stroke()}   // VWAP: gruen/rot nach Kurs
  // Kreuz-Linien: senkrechte Linie, wenn 100 und 200 sich kreuzen (rot = 100 kreuzt nach unten, gruen = nach oben), Laenge = Mitte +/- 2 x ATR
  g.lineCap="butt";(ind.cross||[]).forEach(c=>{const i=c[0]-i0;if(i<0||i>=cnt)return;const x=Math.round(X(i))+.5;g.strokeStyle=c[1]==="dn"?"#F23645":"#4CAF50";g.lineWidth=3.2;g.beginPath();g.moveTo(x,Y(c[2]+2*c[3]));g.lineTo(x,Y(c[2]-2*c[3]));g.stroke()})
}
// Laege ein Signal-Schild unter Sell/Buy/SL/TP (links beim aktuellen Preis), rueckt es darunter (Kauf) bzw. darueber (Verkauf)
function kSigFrei(y0,links,h,buy,Y){const q=(CH.roh||CH.bars)[(CH.roh||CH.bars).length-1];if(KQAUS||!q||links>(window.KQB||260))return y0;
  const ly=Math.round(Y(q[4]));if(y0+h<ly-12||y0>ly+12)return y0;return buy?ly+16:ly-16-h}
function kIndSignale(g,Y,X,ind,i0,cnt){
  const A=CH.bars,F={gruen:"#16a34a",rot:"#e11d48",blau:"#1E88E5",grau:"#6b7280"},vis=ind.sig.filter(s=>s[0]>=i0&&s[0]<i0+cnt).slice(-20);
  g.font="bold 10px ui-sans-serif,system-ui,sans-serif";g.textBaseline="middle";g.textAlign="center";
  vis.forEach(s=>{const i=s[0]-i0,x=X(i),buy=s[1]==="buy",txt=buy?"KAUF (Scalp)":"VERKAUF (Scalp)",tw=g.measureText(txt).width+12,h=16,y0=kSigFrei(buy?Y(A[s[0]][3])+8:Y(A[s[0]][2])-8-h,x-tw/2,h,buy,Y);
    g.fillStyle=F[s[2]]||F.gruen;g.beginPath();if(g.roundRect)g.roundRect(x-tw/2,y0,tw,h,4);else g.rect(x-tw/2,y0,tw,h);g.fill();
    g.beginPath();if(buy){g.moveTo(x-4,y0);g.lineTo(x+4,y0);g.lineTo(x,y0-4)}else{g.moveTo(x-4,y0+h);g.lineTo(x+4,y0+h);g.lineTo(x,y0+h+4)}g.closePath();g.fill();
    g.fillStyle="#fff";g.fillText(txt,x,y0+h/2+.5);KTRI.push({x:x,y:y0+h/2,i:i,r:Math.max(14,tw/2),buy:buy,txt:txt+(ind.ma==="alma"?" (Golden ALMA)":" (Golden EMA)")})});
  g.textAlign="start";g.font="11px ui-sans-serif,system-ui,sans-serif"
}
function kHoeheSetzen(c,r){const lc=CHV&&CHV.bars.length?CHV.bars[CHV.bars.length-1][4]:0;AUTOH=r;FOL={lo:c-r/2,hi:c+r/2};if(lc>0){KHP=r/lc;try{localStorage.setItem('kHP',KHP)}catch(e){}}}   // Hoehe von Hand aendern, A bleibt an
// "A" an: freier Platz rechts neben der letzten Kerze, je Zeitrahmen (Kerzenlaenge in Sekunden -> Platz in Sekunden)
const KFREI=[[60,900],[180,900],[300,1800],[900,5400],[1800,10800],[3600,21600],[14400,86400]];
function kFreiKerzen(){const per=kPerSek()||60,r=KFREI.find(x=>per<=x[0]);return Math.max(1,r?Math.ceil(r[1]/per):6)}
// Abstand in Punkten und Ticks, z. B. "+12,5 Pkt · 125 Ticks" (Punkte auf Tick-Schritte gerundet, max. 2 Nachkommastellen)
function kPT(d,tick){tick=tick>0?tick:0.01;const n=Math.round(Math.abs(d)/tick),pt=(Math.round(n*tick*1e6)/1e6).toLocaleString("de-DE",{maximumFractionDigits:2});return (n===0?"":d>=0?"+":"−")+pt+" Pkt · "+n.toLocaleString("de-DE")+" Ticks"}
function kAutoSet(on){AUTOY=!!on;if(on){AUTOH=null;FOL=null}try{localStorage.setItem("kAutoY",on?1:0)}catch(e){}const b=$("kAutoBtn");if(b)b.classList.toggle("an",AUTOY)}
setTimeout(()=>kAutoSet(AUTOY),0);
function kAutoKlick(){if(AUTOY){if(AUTOH&&FOL)PRm={lo:FOL.lo,hi:FOL.hi};if(OFF===0&&CHV&&CHV.FUT>0)OFF=-CHV.FUT;kAutoSet(false)}else{const h=PRm?PRm.hi-PRm.lo:null;PRm=null;kAutoSet(true);AUTOH=h>0?h:null;FOL=null}chartZeichnen()}   // A an: aktuelle Kerzengroesse (Preisbereich) behalten
const kDez=t=>t<0.01?3:2;
function kYPreis(y){return CHY.hi-(y-CHY.T)/CHY.ph*(CHY.hi-CHY.lo)}
let KNL=null;   // zuletzt gegriffene Linie unter mehreren uebereinanderliegenden
function kNaheLinie(e,greifen){const r=$("kCv").getBoundingClientRect(),y=(e.clientY-r.top)/KSC,c=CHDRG.filter(d=>Math.abs(d.y-y)<=6);if(!c.length){if(greifen)KNL=null;return}
  const m=Math.min(...c.map(d=>Math.abs(d.y-y))),n=c.filter(d=>Math.abs(d.y-y)<=m+1.5);
  if(n.length<2){if(greifen)KNL=null;return n[0]}if(!greifen)return n[0];   // nur beim Anfassen (Mausklick) reihum wechseln, beim blossen Darueberfahren nicht
  const i=n.findIndex(d=>d.kind+"|"+d.id===KNL),w=n[(i+1)%n.length];KNL=w.kind+"|"+w.id;return w}   // liegen mehrere Orders auf gleichem Preis, greift jeder Klick die naechste (reihum)
$("kCv").addEventListener("mousedown",e=>{if(!CHY||!CHV)return;{const h_=kHit(e);if(h_){if(h_.drag){DR={kind:h_.drag.kind,id:h_.drag.id,price:null};e.preventDefault()}return}}const r=$("kCv").getBoundingClientRect(),x=(e.clientX-r.left)/KSC,y=(e.clientY-r.top)/KSC;
  if(chTri&&!KM.on&&!e.shiftKey&&CHV.bars[chTri.i])chPin={t:CHV.bars[chTri.i][0],txt:chTri.txt};else chPin=null;   // Klick auf ein Dreieck: Zeit bleibt unten stehen, Klick woanders raeumt auf
  if((KM.on||e.shiftKey)&&x<=CHY.pw&&y<CHY.hh-CHY.B){KM.a=kMessPunkt(e);KM.b=KM.a;KM.drag=true;e.preventDefault();chartZeichnen();return}
  if(x>CHY.pw&&y<CHY.hh-CHY.B){AX={kind:"p",y0:y,lo0:CHY.lo,hi0:CHY.hi};e.preventDefault();return}
  if(y>=CHY.hh-CHY.B){AX={kind:"t",x0:x,bw0:CHV.BW};e.preventDefault();return}
  const d=KD&&KD.markt?kNaheLinie(e,true):null;if(d){DR={kind:d.kind,id:d.id,price:null};e.preventDefault();return}
  AX={kind:"pan",x0:x,y0:y,off0:AUTOY&&OFF<=0&&CHV.FUT>0?-CHV.FUT:OFF,lo0:CHY.lo,hi0:CHY.hi,bw0:CHV.BW};e.preventDefault()});
$("kCv").addEventListener("dblclick",e=>{if(!CHY)return;const r=$("kCv").getBoundingClientRect(),x=(e.clientX-r.left)/KSC,y=(e.clientY-r.top)/KSC;if(x>CHY.pw){PRm=null;kAutoSet(true)}else if(y>=CHY.hh-CHY.B){BWm=null;OFF=0}
  else if((!AUTOY||OFF!==0)&&!KM.on&&!KV.on&&!KL.on&&!kHit(e)){kZurueckLive();return}   // Doppelklick in den Chart: zurueck zur aktuellen Kerze und A an (Kerzengroesse bleibt)
  chartZeichnen()});
$("kCv").addEventListener("wheel",e=>{if(!CHV)return;e.preventDefault();BWm=Math.min(60,Math.max(1.5,(BWm||CHV.BW)*Math.exp(-e.deltaY/500)));chartZeichnen()},{passive:false});
window.addEventListener("mousemove",e=>{if(KM.drag&&CHY&&CHV){KM.b=kMessPunkt(e);chartZeichnen()}});
window.addEventListener("mouseup",()=>{if(KM.drag){KM.drag=false;if(KM.a&&KM.b&&!(KM.a.t===KM.b.t&&KM.a.p===KM.b.p)&&CH){const nm={sym:CH.sym,tf:CH.tf,a:KM.a,b:KM.b};KM.liste.push(nm);kUndoMerken({typ:"nm",m:nm})}KM.a=KM.b=null;if(KM.on)kMessEnde();chartZeichnen()}});   // nach einer Messung schaltet sich der Knopf Messen von selbst aus (wie Viereck und Kreis)
function kZoom(k,dir){if(!CHY||!CHV)return;if(k==="p"){const c=(CHY.lo+CHY.hi)/2,r=(CHY.hi-CHY.lo)*(dir>0?0.8:1.25);if(AUTOY)kHoeheSetzen(c,r);else{PRm={lo:c-r/2,hi:c+r/2};kAutoSet(false)}}else BWm=Math.min(60,Math.max(1.5,CHV.BW*(dir>0?1.25:0.8)));chartZeichnen()}
function kZurueckLive(){OFF=0;PRm=null;kAutoSet(true);AUTOH=null;FOL=null;chartZeichnen()}   // wie ein Klick auf "A": zurueck zur aktuellen Kerze und die Preisachse wieder ganz automatisch
function kFalten(){const z=$("kFalt").parentElement.classList.toggle("zu");$("kFaltPfeil").textContent=z?"▸":"▾";try{localStorage.setItem("kZu",z?1:0)}catch(e){}}
try{if(localStorage.getItem("kZu")==="1"){$("kFalt").parentElement.classList.add("zu");$("kFaltPfeil").textContent="▸"}}catch(e){}
window.addEventListener("mousemove",e=>{if(AX&&CHY){const r=$("kCv").getBoundingClientRect(),x=(e.clientX-r.left)/KSC,y=(e.clientY-r.top)/KSC;
    if(AX.kind==="p"){const c=(AX.lo0+AX.hi0)/2,rg=(AX.hi0-AX.lo0)*Math.exp((y-AX.y0)/160);if(AUTOY)kHoeheSetzen(c,rg);else{PRm={lo:c-rg/2,hi:c+rg/2};kAutoSet(false)}}
    else if(AX.kind==="t"){BWm=Math.min(60,Math.max(1.5,AX.bw0*Math.exp((x-AX.x0)/160)))}
    else{OFF=Math.max(-(Math.floor(CHV.pw/CHV.BW)-3),AX.off0+Math.round((x-AX.x0)/AX.bw0));if(AUTOY&&(Math.abs(x-AX.x0)>3||Math.abs(y-AX.y0)>3)){PRm={lo:AX.lo0,hi:AX.hi0};kAutoSet(false)}   // Chart mit der Maus ziehen schaltet "A" aus (Preisbereich bleibt, wie er war); beim Start ist A immer an
      const sh=(y-AX.y0)/CHY.ph*(AX.hi0-AX.lo0);if(!AUTOY&&(Math.abs(y-AX.y0)>3||PRm)){PRm={lo:AX.lo0+sh,hi:AX.hi0+sh};kAutoSet(false)}}
    chartZeichnen();return}
  if(!DR||!CHY)return;const r=$("kCv").getBoundingClientRect(),t=KD.markt.tick;let pz=Math.round(kYPreis((e.clientY-r.top)/KSC)/t)*t;
  if(DR.kind==="tsl"||DR.kind==="ttp"){   // noch nicht eroeffneter Trade: Risiko darf nicht ins Plus (hoechstens 1 Tick vom Einstieg), Ziel nicht ins Minus
    const m=KD.markt,ref=KS.typ==="market"?(KS.seite==="buy"?m.ask:m.bid):parseFloat($("kPreis").value),dd=KS.seite==="buy"?1:-1;
    if(isFinite(ref)){if(DR.kind==="tsl")pz=dd>0?Math.min(pz,ref-t):Math.max(pz,ref+t);else pz=dd>0?Math.max(pz,ref+t):Math.min(pz,ref-t)}}
  if(DR.kind==="pst"){const [pid,si]=DR.id.split("#"),p=KD.positionen.find(x=>x.id==pid),i=+si;if(p&&p.stufen){const d=p.seite==="buy"?1:-1,st=p.stufen,lo=i>0?st[i-1].preis:p.einstieg,hi=i<st.length-1?st[i+1].preis:null;   // Stufe bleibt zwischen Vorgaenger und Nachfolger
      pz=d>0?Math.max(pz,lo+t):Math.min(pz,lo-t);if(hi!=null)pz=d>0?Math.min(pz,hi-t):Math.max(pz,hi+t)}}
  DR.price=pz;chartZeichnen()});
window.addEventListener("mouseup",()=>{AX=null;if(DR)kDragEnde()});
function kMsg(x){const e=$("kMeld");e.textContent=x.message;e.className="kmeld "+(x.ok?"gut":"fehl");if(typeof kPassen==="function")kPassen()}
async function kDragEnde(){
  const d=DR;DR=null;if(!d||d.price==null||!KD||!KD.markt){chartZeichnen();return}KDRG=true;setTimeout(()=>{KDRG=false},400);
  const m=KD.markt,pr=d.price;
  if(d.kind==="psl"||d.kind==="ptp"){const p=KD.positionen.find(x=>x.id===d.id);if(p){const old={sl:p.sl,tp:p.tp};if(d.kind==="psl")p.sl=pr;else p.tp=pr;
    const x=await j("/konto-modify",{id:d.id,symbol:"",sl:p.sl,tp:p.tp});kMsg(x);if(!x.ok){p.sl=old.sl;p.tp=old.tp}}}
  else if(d.kind==="pst"){const [pid,si]=d.id.split("#"),p=KD.positionen.find(x=>x.id==pid),i=+si;if(p&&p.stufen){const alt=p.stufen[i].preis;p.stufen[i].preis=pr;
    const x=await j("/konto-stufen",{id:p.id,symbol:"",stufen:p.stufen.filter(q=>!q.ok).map(q=>({preis:q.preis,pz:q.pz})),nach:p.nach||{modus:"keine",ticks:100}});kMsg(x);if(!x.ok)p.stufen[i].preis=alt;if(typeof kLade==="function")kLade()}}
  else if(d.kind==="osl"||d.kind==="otp"){const o=(KD.orders||[]).find(x=>x.id===d.id);if(o){const old={sl:o.sl,tp:o.tp};if(d.kind==="osl")o.sl=pr;else o.tp=pr;
    const x=await j("/konto-order-sltp",{id:d.id,symbol:"",sl:o.sl,tp:o.tp});kMsg(x);if(!x.ok){o.sl=old.sl;o.tp=old.tp}}}
  else if(d.kind==="opr"){const o=KD.orders.find(x=>x.id===d.id);const old=o&&o.preis;if(o)o.preis=pr;const x=await j("/konto-orderpreis",{id:d.id,symbol:"",preis:pr});kMsg(x);if(!x.ok&&o)o.preis=old}
  else if(d.kind==="tpr"){$("kPreis").value=pr.toFixed(kDez(m.tick))}
  else{const ref=KS.typ==="market"?(KS.seite==="buy"?m.ask:m.bid):parseFloat($("kPreis").value),dd=KS.seite==="buy"?1:-1;
    const ticks=Math.max(1,Math.round((d.kind==="ttp"?(pr-ref)*dd:(ref-pr)*dd)/m.tick));$(d.kind==="ttp"?"kTpT":"kSlT").value=ticks}
  kRechne();chartZeichnen();kLade()
}
let TTMOVE=true;let CHITS=[],KHZ=[],KMX=0,KMY=0;
function kHit(e){const r=$("kCv").getBoundingClientRect(),x=(e.clientX-r.left)/KSC,y=(e.clientY-r.top)/KSC;return [...CHITS].reverse().find(c=>x>=c.x&&x<=c.x+c.w&&y>=c.y&&y<=c.y+c.h)}
let KXHOV=null;$("kCv").addEventListener("mousemove",e=>{if(!CHITS)return;const r_=$("kCv").getBoundingClientRect(),mx=(e.clientX-r_.left)/KSC,my=(e.clientY-r_.top)/KSC;KMX=mx;KMY=my;const h=kHit(e);let id=h&&h.hoverId!=null?h.hoverId:null;if(id===null&&!h&&CHY&&mx>=0&&mx<=CHY.pw){const z=KHZ.find(z=>Math.abs(z.y-my)<=5);if(z)id=z.id}   // auch direkt auf der SL-/TP-Linie
  if(id!==KXHOV){KXHOV=id;chartZeichnen()}else if(id!==null&&/\|(s|t|l)/.test(String(id))&&TTMOVE){chartZeichnen()}});$("kCv").addEventListener("mouseleave",()=>{if(KXHOV!==null){KXHOV=null;chartZeichnen()}});
setInterval(()=>{if(VIEW==="konto"&&!document.hidden&&KXHOV!=null&&/^o?\d+(\||$)/.test(String(KXHOV)))chartZeichnen()},100);   // Einstiegslinie pulsiert, solange die Maus auf einem Trade steht
let KDRG=false;$("kCv").addEventListener("click",e=>{if(KDRG){KDRG=false;return}const c=kHit(e);if(c&&c.fn){c.fn();return}kWahlKlick(e)});
$("kCv").addEventListener("mousemove",e=>{if(!CHY||!CHV){return}const r=$("kCv").getBoundingClientRect(),x=(e.clientX-r.left)/KSC,y=(e.clientY-r.top)/KSC;
  {let nk=null;if(KSICHT<2&&!AX&&!DR&&x>=0&&x<CHY.pw){const Yv=v=>CHY.T+(CHY.hi-v)/(CHY.hi-CHY.lo)*CHY.ph,Xv=i=>CHV.pw-(CHV.cnt+(CHV.FUT||0)-i-0.5)*CHV.BW;let best=1e9;
    kZonSicht().forEach(z=>{const y1=Yv(z.oben),y2=Yv(z.unten),x0=z.von?Math.max(0,Xv(kIdxAt(z.von)-CHV.i0)):0;const imText=z.__ly!=null&&Math.abs(y-z.__ly)<10&&x>CHY.pw*.45;
      if((y>=y1&&y<=y2&&x>=x0)||imText){const hz=Math.abs(y2-y1);if(hz<best){best=hz;nk=kZKey(z)}}});
    if(nk!==KZHOV){KZHOV=nk;chartZeichnen();kHovSenden()}}else if(KZHOV){KZHOV=null;chartZeichnen();kHovSenden()}}
  {let nl=null;if(KLV&&!AX&&!DR&&x>=0&&x<CHY.pw){((CH&&CH.niveaus)||[]).forEach(n=>{if(n.__y==null)return;const imText=n.__ty!=null&&Math.abs(y-n.__ty)<8&&x>CHY.pw*.55;if(Math.abs(y-n.__y)<5||imText)nl=kNKey(n)})}   // Maus auf Tageshoch/-tief, Vortageshoch/-tief usw.
    if(nl!==KNHOV){KNHOV=nl;chartZeichnen();kHovSenden()}}
  {let lh=null;if(KNHOV==null&&!AX&&!DR&&x>=0&&x<CHY.pw){let best=6;KLVL.forEach(l=>{const d=Math.abs(y-l.y);if(d<best){best=d;lh=l.v}})}   // Maus auf einer Level-Linie (25/50/75/100): Linie wird dicker
    if(lh!==KLHOV){KLHOV=lh;chartZeichnen()}}
  $("kCv").style.cursor=AX?(AX.kind==="p"?"ns-resize":AX.kind==="t"?"ew-resize":"grabbing"):DR?"ns-resize":kHit(e)?"pointer":chTri?"pointer":x>CHY.pw?"ns-resize":y>=CHY.hh-CHY.B?"ew-resize":kNaheLinie(e)?"ns-resize":"crosshair"});
async function kSchnell(seite){if(KS.typ==="market")KS.seite=seite;await kOrder();kRechne()}
setInterval(()=>{if(VIEW==="konto")chartZeichnen()},1000);
$("kCv").addEventListener("mouseleave",()=>{chMaus=null;KLHOV=null;chHover=null;chTri=null;KZHOV=null;KNHOV=null;chartZeichnen();kFernSenden(null);kHovSenden()});
new ResizeObserver(()=>{if(VIEW==="konto")chartZeichnen()}).observe($("kCW"));
kTfsBauen();
