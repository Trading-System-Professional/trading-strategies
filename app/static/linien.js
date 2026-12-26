/* ---------- Linien-Werkzeuge: Trendlinie, Pfeil, Horizontale Linie (zwei Punkte), Horizontaler Strahl (ein Punkt, laeuft nach rechts) ----------
   Gespeichert je Markt in localStorage "kLin": {id,sym,form,t1,p1,t2,p2,rc,dk,lock}. Beide Charts benutzen denselben Speicher. */
const KLSP=()=>window.KLINKS?parent.localStorage:localStorage;
let KL={on:false,form:"",neu:null,drag:null,sel:null,klick:null,schluck:false,roh:null,liste:[]};
const KL_STD={rc:"#eab308",dk:2};
const KL_NAMEN={trend:"Trendlinie",pfeil:"Pfeil",hlinie:"Horizontale Linie",strahl:"Horizontaler Strahl",pfad:"Pfad",kanal:"Parallelkanal",fib:"Fibonacci"};
const KL_FORM={pfeil:{rc:"#f23645",dk:3}};   // Pfeil wie im Vorbild: rot, etwas kraeftiger
const kLinStdKey=f=>KL_FORM[f]?"kLinStd_"+f:"kLinStd";
function kLinStd(f){const b=Object.assign({},KL_STD,KL_FORM[f]||{});try{return Object.assign(b,JSON.parse(KLSP().getItem(kLinStdKey(f))||"{}"))}catch(e){return b}}
function kLinListe(){let r="[]";try{r=KLSP().getItem("kLin")||"[]"}catch(e){}
  if(r!==KL.roh){KL.roh=r;try{KL.liste=JSON.parse(r)}catch(e){KL.liste=[]}if(!Array.isArray(KL.liste))KL.liste=[]}return KL.liste}
function kLinMerken(){KL.roh=JSON.stringify(KL.liste);try{KLSP().setItem("kLin",KL.roh)}catch(e){}}
const kSymGl=(a,b)=>({"GC=F":"MGC=F","MGC=F":"GC=F","SI=F":"SIL=F","SIL=F":"SI=F"})[a]===b;   // Handy-Zeichnungen gelten fuer Gold Spot und Gold Mikro (Silber ebenso) gleichermassen
const kLinMeine=()=>{if(KSICHT)return[];const s=CH&&CH.sym,tf=String(CH&&CH.tf);return kLinListe().filter(l=>(l.sym===s||(l.hy&&kSymGl(l.sym,s)))&&(!l.tf||l.tf===tf||l.alle!==false))};   // Zeichnungen gelten auf allen Zeitebenen; nur wer das Auge ausschaltet (alle=false), sieht sie nur in der Zeitebene, in der sie gezeichnet wurden
const kLinGew=()=>KL.sel==null?null:kLinMeine().find(l=>l.id===KL.sel)||null;
function kLinAus(){KL.on=false;KL.neu=null;["trend","pfeil","hlinie","strahl","pfad","kanal","fib"].forEach(f=>{const b=$("kLin_"+f);if(b)b.classList.remove("an")})}
function kLinKlick(form){const an=!(KL.on&&KL.form===form);if(an){if(KM.on)kMessEnde();if(typeof kVierAus==="function")kVierAus()}kLinAus();KL.on=an;KL.form=form;KL.sel=null;const b=$("kLin_"+form);if(b)b.classList.toggle("an",an);chartZeichnen()}
// die anderen Werkzeuge schalten dieses ab
(function(){const m=window.kMessKlick,v=window.kVierKlick;
  if(m)window.kMessKlick=function(){kLinAus();return m.apply(this,arguments)};
  if(v)window.kVierKlick=function(){kLinAus();return v.apply(this,arguments)}})();
function kLinWeg(id){kLinListe();const i=KL.liste.findIndex(l=>l.id===id);if(i<0||KL.liste[i].lock)return;if(typeof kUndoMerken==="function")kUndoMerken({typ:"l",l:KL.liste[i],i});
  KL.liste=KL.liste.filter(l=>l.id!==id);kLinMerken();if(KL.sel===id)KL.sel=null;chartZeichnen()}
function kLinWert(k,w){const l=kLinGew();if(l){l[k]=w;kLinMerken()}kLinStdSetzen({[k]:w},l?l.form:KL.form);chartZeichnen()}
function kLinStdSetzen(o,f){try{KLSP().setItem(kLinStdKey(f),JSON.stringify(Object.assign(kLinStd(f),o)))}catch(e){}}
// Bildschirmlage (gleiche Umrechnung wie beim Viereck)
function kLinUm(){return{Xv:t=>CHV.pw-(CHV.cnt+(CHV.FUT||0)-(kIdxAt(t)-CHV.i0)-0.5)*CHV.BW,Yv:p=>CHY.T+(CHY.hi-p)/(CHY.hi-CHY.lo)*CHY.ph}}
function kLinSync(l){if(l.pts&&l.pts.length){l.t1=l.pts[0].t;l.p1=l.pts[0].p;const e=l.pts[l.pts.length-1];l.t2=e.t;l.p2=e.p}}
function kLinLage(l){const{Xv,Yv}=kLinUm(),x1=Xv(l.t1),y1=Yv(l.p1);
  if(l.form==="strahl")return{x1,y1,x2:Math.max(CHY.pw,x1),y2:y1};
  if(l.form==="hlinie")return{x1,y1,x2:Xv(l.t2),y2:y1};
  if(l.form==="kanal")return{x1,y1,x2:Xv(l.t2),y2:Yv(l.p2)};
  return{x1,y1,x2:Xv(l.t2),y2:Yv(l.p2)}}
// Linienstuecke (Bildschirm) und anfassbare Punkte
function kLinSegs(l){const{Xv,Yv}=kLinUm(),a=kLinLage(l);
  if(l.form==="pfad"){const q=l.pts.map(o=>[Xv(o.t),Yv(o.p)]),o=[];for(let i=0;i<q.length-1;i++)o.push([q[i],q[i+1]]);return o}
  if(l.form==="kanal"){const d=Yv(l.p1+l.off)-a.y1,d2=Yv(l.p2+l.off)-a.y2;return[[[a.x1,a.y1],[a.x2,a.y2]],[[a.x1,a.y1+d],[a.x2,a.y2+d2]]]}
  if(l.form==="fib"){const o=[[[a.x1,a.y1],[a.x2,a.y2]]];KL_FIB.forEach(r=>{const y=Yv(l.p2+r*(l.p1-l.p2));o.push([[Math.min(a.x1,a.x2),y],[Math.max(a.x1,a.x2),y]])});return o}
  return[[[a.x1,a.y1],[a.x2,a.y2]]]}
const KL_FIB=[0,0.5,0.618,0.786,1];
/* Parallelkanal: Teilungslinien bei 25, 50 und 75 % der Kanalbreite; je Linie Stil "" (durchgezogen), "g" (gestrichelt), "p" (gepunktet) oder "x" (aus) */
const KL_MI_STD={25:"x",50:"",75:"x"};
const kMi=(l,r)=>{const v=l.mi&&l.mi[r];return v==null?KL_MI_STD[r]:v};
function kLinPkt(l){const{Xv,Yv}=kLinUm(),a=kLinLage(l);
  if(l.form==="pfad")return l.pts.map((o,i)=>({k:"i"+i,x:Xv(o.t),y:Yv(o.p)}));
  if(l.form==="strahl")return[{k:"p1",x:a.x1,y:a.y1}];
  if(l.form==="kanal"){const sg=kLinSegs(l)[1];return[{k:"p1",x:a.x1,y:a.y1},{k:"p2",x:a.x2,y:a.y2},{k:"off",x:(sg[0][0]+sg[1][0])/2,y:(sg[0][1]+sg[1][1])/2}]}
  return[{k:"p1",x:a.x1,y:a.y1},{k:"p2",x:a.x2,y:a.y2}]}
function kLinAbst(l,x,y){let m=1e9;kLinSegs(l).forEach(([A,B])=>{const dx=B[0]-A[0],dy=B[1]-A[1],n=dx*dx+dy*dy;let t=n?((x-A[0])*dx+(y-A[1])*dy)/n:0;t=Math.max(0,Math.min(1,t));m=Math.min(m,Math.hypot(x-(A[0]+t*dx),y-(A[1]+t*dy)))});return m}
function kLinTreffer(x,y){const L=kLinMeine(),s=kLinGew();
  if(s){const h=kLinPkt(s).find(q=>Math.hypot(x-q.x,y-q.y)<=9);if(h)return{l:s,teil:h.k}}
  for(let i=L.length-1;i>=0;i--)if(kLinAbst(L[i],x,y)<=6)return{l:L[i],teil:"mitte"};return null}
/* Parallelkanal: Winkel per Pfeil hoch/runter in 5-%-Schritten (Drehpunkt = Startpunkt, Endpunkt p2 wandert) */
function kLinPfeile(l){if(!l||l.form!=="kanal")return null;const a=kLinLage(l);return{hoch:{x:a.x2,y:a.y2-20},runter:{x:a.x2,y:a.y2+20},x2:a.x2,y2:a.y2}}
function kLinWinkel(l,r){if(!l||l.lock)return;const alt=JSON.parse(JSON.stringify(l)),a=kLinLage(l),dx=a.x2-a.x1,sg=dx<0?-1:1,ax=Math.abs(dx);if(ax<1)return;r*=sg;const w=Math.atan2(-(a.y2-a.y1)*sg,ax)*180/Math.PI;let n=r>0?Math.floor(w/5+1e-6)*5+5:Math.ceil(w/5-1e-6)*5-5;n=Math.max(-85,Math.min(85,n));const y2=a.y1-sg*Math.tan(n*Math.PI/180)*ax;l.p2=CHY.hi-(y2-CHY.T)/CHY.ph*(CHY.hi-CHY.lo);kLinMerken();if(typeof kLageMerken==="function")kLageMerken("l",l,alt);chartZeichnen()}
function kLinPfeilTreffer(x,y){const s=kLinGew(),P=kLinPfeile(s);if(!P)return 0;if(Math.hypot(x-P.hoch.x,y-P.hoch.y)<=11)return 1;if(Math.hypot(x-P.runter.x,y-P.runter.y)<=11)return -1;return 0}
const kLinXY=e=>{const r=$("kCv").getBoundingClientRect();return[(e.clientX-r.left)/KSC,(e.clientY-r.top)/KSC]};
function kLinAusNeu(){const n=KL.neu,f=KL.form,s=kLinStd(f);
  if(f==="pfad"){const q=n.pts.concat([n.cur]);return Object.assign({form:f,pts:q,t1:q[0].t,p1:q[0].p,t2:n.cur.t,p2:n.cur.p},s)}
  if(f==="kanal"){const A=n.pts[0];if(n.pts.length<2)return Object.assign({form:"trend",t1:A.t,p1:A.p,t2:n.cur.t,p2:n.cur.p},s);const B=n.pts[1];return Object.assign({form:f,t1:A.t,p1:A.p,t2:B.t,p2:B.p,off:n.cur.p-(A.p+B.p)/2},s)}
  if(f==="fib")return Object.assign({form:f,t1:n.a.t,p1:n.a.p,t2:n.b.t,p2:n.b.p},s,{rc:"#06b6d4"});
  return Object.assign({form:f,t1:n.a.t,p1:n.a.p,t2:f==="strahl"?n.a.t:n.b.t,p2:(f==="hlinie"||f==="strahl")?n.a.p:n.b.p},s)}
function kLinFertig(){if(!KL.neu)return;const l=kLinAusNeu();
  if(KL.form==="pfad"){l.pts=KL.neu.pts.slice();if(l.pts.length<2){KL.neu=null;return}kLinSync(l)}
  else if(KL.form==="kanal"){if(KL.neu.pts.length<2)return}
  else if(KL.form!=="strahl"&&l.t1===l.t2&&l.p1===l.p2){KL.neu=null;return}
  l.id=Date.now()+"-"+Math.floor(Math.random()*1000);l.sym=CH.sym;l.tf=String(CH.tf);kLinListe();KL.liste.push(l);kLinMerken();if(typeof kUndoMerken==="function")kUndoMerken({typ:"nl",id:l.id});kLinAus();KL.sel=l.id;if(typeof KV!=="undefined")KV.sel=null;chartZeichnen()}
// ---- Zeichnen (ueber den Kerzen) ----
function kLinFib(g,l,gew){const{Yv}=kLinUm(),a=kLinLage(l),xs=Math.min(a.x1,a.x2),xe=Math.max(a.x1,a.x2),pr=r=>l.p2+r*(l.p1-l.p2),fm=v=>v.toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2});
  const bd=[[0,0.5,"#9ca3af"],[0.5,0.618,"#e91e63"],[0.618,0.786,"#06b6d4"],[0.786,1,"#9ca3af"]];g.globalAlpha=.2;bd.forEach(([r1,r2,c])=>{g.fillStyle=c;const y1=Yv(pr(r1)),y2=Yv(pr(r2));g.fillRect(xs,Math.min(y1,y2),xe-xs,Math.abs(y2-y1))});g.globalAlpha=1;
  const fa={0:"#787b86",0.5:getComputedStyle(document.documentElement).getPropertyValue("--txt").trim()||"#fff",0.618:"#e91e63",0.786:"#06b6d4",1:"#787b86"};g.lineWidth=(l.dk||2)*.6+(gew?.5:0);g.font="bold 11px ui-sans-serif,system-ui,sans-serif";g.textAlign="right";g.textBaseline="middle";
  KL_FIB.forEach(r=>{const y=Yv(pr(r));g.strokeStyle=fa[r];g.fillStyle=fa[r];g.beginPath();g.moveTo(xs,y);g.lineTo(xe,y);g.stroke();g.fillText((r===0||r===1?r:String(r).replace(".",","))+" ("+fm(pr(r))+")",xs-6,y)});
  g.textAlign="left";g.textBaseline="alphabetic";g.globalAlpha=(l.ro==null?100:l.ro)/100;g.strokeStyle=l.rc;g.lineWidth=(l.dk||2)*.6;g.setLineDash([6,5]);g.beginPath();g.moveTo(a.x1,a.y1);g.lineTo(a.x2,a.y2);g.stroke();g.setLineDash([]);g.globalAlpha=1}
function kLinEins(g,l,gew){if(l.form==="fib"){kLinFib(g,l,gew);return}const dk=l.dk||2,al=(l.ro==null?100:l.ro)/100;g.globalAlpha=al;g.strokeStyle=l.rc;g.fillStyle=l.rc;g.lineWidth=dk+(gew?.5:0);g.lineCap="round";g.lineJoin="round";g.setLineDash(l.stil==="g"?[9,6]:l.stil==="p"?[2,6]:[]);
  const sg=kLinSegs(l),a=kLinLage(l);
  if(l.form==="kanal"&&sg.length===2){g.globalAlpha=.12*al;g.beginPath();g.moveTo(sg[0][0][0],sg[0][0][1]);g.lineTo(sg[0][1][0],sg[0][1][1]);g.lineTo(sg[1][1][0],sg[1][1][1]);g.lineTo(sg[1][0][0],sg[1][0][1]);g.closePath();g.fill();g.globalAlpha=al}
  g.beginPath();sg.forEach(([A,B])=>{g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1])});g.stroke();
  if(l.form==="kanal"&&sg.length===2){[25,50,75].forEach(r=>{const s=kMi(l,r);if(s==="x")return;const f=r/100,A=sg[0],B=sg[1],x1=A[0][0]+f*(B[0][0]-A[0][0]),y1=A[0][1]+f*(B[0][1]-A[0][1]),x2=A[1][0]+f*(B[1][0]-A[1][0]),y2=A[1][1]+f*(B[1][1]-A[1][1]);
    g.lineWidth=Math.max(1,dk*.6+(gew?.3:0));g.setLineDash(s==="g"?[9,6]:s==="p"?[2,6]:[]);g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.setLineDash([]);
    g.font="bold 10px ui-sans-serif,system-ui,sans-serif";g.textAlign="right";g.textBaseline="bottom";g.fillText(r+" %",x2-4,y2-2);g.textAlign="left";g.textBaseline="alphabetic"});g.lineWidth=dk+(gew?.5:0);g.setLineDash(l.stil==="g"?[9,6]:l.stil==="p"?[2,6]:[])}
  if(l.form==="pfeil"){const an=Math.atan2(a.y2-a.y1,a.x2-a.x1),k=14+dk*2.5;g.setLineDash([]);g.beginPath();g.moveTo(a.x2-k*Math.cos(an-.75),a.y2-k*Math.sin(an-.75));g.lineTo(a.x2,a.y2);g.lineTo(a.x2-k*Math.cos(an+.75),a.y2-k*Math.sin(an+.75));g.stroke()}
  else if(l.form==="strahl"||l.form==="hlinie"){g.beginPath();g.arc(a.x1,a.y1,2+dk,0,7);g.fill();if(l.form==="hlinie"){g.beginPath();g.arc(a.x2,a.y2,2+dk,0,7);g.fill()}}g.setLineDash([]);g.globalAlpha=1}
function kLinZeichnen(g,C,pw,T,ph){if(!CH||!(CH.bars||[]).length||!CHV||!CHY)return;g.save();g.beginPath();g.rect(0,T,pw,ph);g.clip();g.setLineDash([]);
  kLinMeine().forEach(l=>kLinEins(g,l,l.id===KL.sel));if(KL.neu)kLinEins(g,kLinAusNeu(),true);
  const s=kLinGew(),h=KL.hov!=null&&KL.hov!==KL.sel?kLinMeine().find(l=>l.id===KL.hov):null,bg=getComputedStyle(document.documentElement).getPropertyValue("--card").trim()||"#111";
  [s,h].forEach(l=>{if(l)kLinPkt(l).forEach(q=>{g.beginPath();g.arc(q.x,q.y,6,0,7);g.fillStyle=bg;g.fill();g.lineWidth=2;g.strokeStyle="#2962ff";g.stroke()})});
  if(s&&s.form==="kanal"&&s.p1){const P=kLinPfeile(s),pz=(s.p2-s.p1)/s.p1*100,wk=-Math.atan2(P.y2-kLinLage(s).y1,P.x2-kLinLage(s).x1)*180/Math.PI,tx=wk.toLocaleString("de-DE",{minimumFractionDigits:1,maximumFractionDigits:1})+"°  ("+(pz>0?"+":"")+pz.toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2})+" %)";g.font="bold 11px ui-sans-serif,system-ui,sans-serif";g.textAlign="right";g.textBaseline="middle";const w=g.measureText(tx).width;g.fillStyle=bg;g.globalAlpha=.85;g.fillRect(P.x2-16-w-4,P.y2-9,w+8,18);g.globalAlpha=1;g.fillStyle="#2962ff";g.fillText(tx,P.x2-16,P.y2);g.textAlign="left";g.textBaseline="alphabetic"}
  if(KL.pf&&s){const P=kLinPfeile(s);if(P&&!s.lock){[[P.hoch,1],[P.runter,-1]].forEach(([q,r])=>{g.beginPath();g.arc(q.x,q.y,10,0,7);g.fillStyle="#2962ff";g.globalAlpha=.92;g.fill();g.globalAlpha=1;g.fillStyle="#fff";g.beginPath();g.moveTo(q.x,q.y-r*5);g.lineTo(q.x-5,q.y+r*3);g.lineTo(q.x+5,q.y+r*3);g.closePath();g.fill()})}}
  g.restore()}
// ---- Maus ----
function kLinSchlucken(e){e.preventDefault();e.stopImmediatePropagation();KL.schluck=true}
$("kCv").addEventListener("mousedown",e=>{KL.schluck=false;KL.klick=null;if(e.button!==0||!CHY||!CHV||!CH||!(CH.bars||[]).length||kHit(e))return;
  const[x,y]=kLinXY(e);if(x>CHY.pw||y>=CHY.hh-CHY.B)return;
  if(KL.on){kLinSchlucken(e);const p=kMessPunkt(e);
    if(KL.form==="strahl"){KL.neu={a:p,b:p};kLinFertig();return}
    if(KL.form==="pfad"){if(!KL.neu)KL.neu={pts:[p],cur:p};else{const q=KL.neu.pts[KL.neu.pts.length-1],{Xv,Yv}=kLinUm();if(Math.hypot(Xv(q.t)-Xv(p.t),Yv(q.p)-Yv(p.p))<6){kLinFertig();return}KL.neu.pts.push(p)}chartZeichnen();return}
    if(KL.form==="kanal"){if(!KL.neu)KL.neu={pts:[p],cur:p};else if(KL.neu.pts.length<2){if(p.t===KL.neu.pts[0].t&&p.p===KL.neu.pts[0].p)return;KL.neu.pts.push(p)}else{KL.neu.cur=p;kLinFertig();return}chartZeichnen();return}
    if(KL.neu&&KL.neu.warten){KL.neu.b=p;kLinFertig()}else KL.neu={a:p,b:p,x,y,warten:false};chartZeichnen();return}
  if(KM.on||e.shiftKey||(typeof KV!=="undefined"&&KV.on))return;
  const pr=kLinPfeilTreffer(x,y);if(pr&&KL.pf){kLinSchlucken(e);kLinWinkel(kLinGew(),pr);return}
  const h=kLinTreffer(x,y);
  if(h){kLinSchlucken(e);KL.sel=h.l.id;if(typeof KV!=="undefined")KV.sel=null;if(typeof KM!=="undefined")KM.sel=null;
    KL.drag=h.l.lock?null:{id:h.l.id,teil:h.teil,start:kMessPunkt(e),alt:JSON.parse(JSON.stringify(h.l)),bewegt:false};chartZeichnen();return}
  if(KL.sel!=null){KL.sel=null;chartZeichnen()}},true);
$("kCv").addEventListener("mousemove",e=>{if(!CHY||!CHV||!CH||KL.on||KL.drag)return;const[x,y]=kLinXY(e),h=x<=CHY.pw&&y<CHY.hh-CHY.B?kLinTreffer(x,y):null,id=h?h.l.id:null;{const P=kLinPfeile(kLinGew()),nah=!!P&&Math.hypot(x-P.x2,y-P.y2)<=34;if(nah!==!!KL.pf){KL.pf=nah;chartZeichnen()}if(nah&&kLinPfeilTreffer(x,y))$("kCv").style.cursor="pointer"}if(id!==(KL.hov==null?null:KL.hov)){KL.hov=id;chartZeichnen()}});
$("kCv").addEventListener("mouseleave",()=>{if(KL.pf){KL.pf=false;chartZeichnen()}if(KL.hov!=null){KL.hov=null;chartZeichnen()}});
$("kCv").addEventListener("click",e=>{if(KL.schluck){KL.schluck=false;e.stopImmediatePropagation()}},true);
window.addEventListener("mousemove",e=>{if(!CHY||!CHV||!CH)return;
  if(KL.neu&&(KL.form==="pfad"||KL.form==="kanal")){KL.neu.cur=kMessPunkt(e);chartZeichnen()}
  else if(KL.neu&&!(KL.form==="strahl")){KL.neu.b=kMessPunkt(e);chartZeichnen()}
  else if(KL.drag){const d=KL.drag,l=kLinMeine().find(v=>v.id===d.id);if(!l)return;const p=kMessPunkt(e),a=d.alt;d.bewegt=true;
    if(d.teil==="mitte"){const di=kIdxAt(p.t)-kIdxAt(d.start.t),dp=p.p-d.start.p,vt=t=>kTimeAt(kIdxAt(t)+di);
      if(a.pts){l.pts=a.pts.map(q=>({t:vt(q.t),p:q.p+dp}));kLinSync(l)}else{l.t1=vt(a.t1);l.t2=vt(a.t2);l.p1=a.p1+dp;l.p2=a.p2+dp}}
    else if(d.teil==="p1"){l.t1=p.t;l.p1=p.p;if(l.form==="hlinie"||l.form==="strahl")l.p2=p.p}
    else if(d.teil==="p2"){l.t2=p.t;l.p2=p.p;if(l.form==="hlinie")l.p1=p.p}
    else if(d.teil==="off"){l.off=p.p-(l.p1+l.p2)/2}
    else if(d.teil[0]==="i"){l.pts[+d.teil.slice(1)]={t:p.t,p:p.p};kLinSync(l)}
    chartZeichnen()}
  if(e.target===$("kCv")&&!KL.on&&!KL.drag&&!AX&&!DR&&!kHit(e)){const[x,y]=kLinXY(e);if(x<=CHY.pw&&y<CHY.hh-CHY.B){const h=kLinTreffer(x,y);if(h)$("kCv").style.cursor=h.teil==="mitte"?"move":"pointer";else if(KL.on)$("kCv").style.cursor="crosshair"}}
  if(KL.on&&e.target===$("kCv"))$("kCv").style.cursor="crosshair"});
window.addEventListener("mouseup",e=>{
  if(KL.neu&&!KL.neu.warten&&KL.form!=="strahl"&&KL.form!=="pfad"&&KL.form!=="kanal"){const[x,y]=kLinXY(e);if(Math.hypot(x-KL.neu.x,y-KL.neu.y)>6){KL.neu.b=kMessPunkt(e);kLinFertig()}else KL.neu.warten=true}
  if(KL.drag){if(KL.drag.bewegt){kLinMerken();kLageMerken("l",kLinListe().find(v=>v.id===KL.drag.id),KL.drag.alt)}KL.drag=null;chartZeichnen()}});
addEventListener("keydown",e=>{const t=e.target&&e.target.tagName;
  if(e.key==="Enter"&&KL.neu&&KL.form==="pfad"){kLinFertig();return}
  if(e.key==="Escape"){if(KL.on||KL.neu||KL.sel!=null){kLinAus();KL.sel=null;chartZeichnen()}}
  else if((e.key==="ArrowUp"||e.key==="ArrowDown")&&KL.sel!=null&&kLinGew()&&kLinGew().form==="kanal"&&t!=="INPUT"&&t!=="TEXTAREA"&&t!=="SELECT"){e.preventDefault();kLinWinkel(kLinGew(),e.key==="ArrowUp"?1:-1)}
  else if((e.key==="Delete"||e.key==="Backspace")&&KL.sel!=null&&t!=="INPUT"&&t!=="TEXTAREA"&&t!=="SELECT"){e.preventDefault();kLinWeg(KL.sel)}});
addEventListener("storage",e=>{if(e.key==="kLin"&&CH)chartZeichnen()});
