/* Zeit-Kerzen unten rechts im Chart: die laufende 4-Stunden-, 1-Stunden-, 30-Minuten- und 15-Minuten-Kerze als kleine, lebendige Kerze
   (Koerper und Dochte bewegen sich mit dem Kurs) mit Restzeit bis zum Schluss. Jede einzeln ein- und ausschaltbar (Knopf "Zeit-Kerzen" neben "Kerzen").
   Die Kerzen kommen vom Server (/chart mit umschalten=0: der TradingView-Chart wird dafuer nie umgestellt). */
(function(){
const TFS=[["4h","4H","4 Stunden"],["1h","1H","1 Stunde"],["30m","30M","30 Minuten"],["15m","15M","15 Minuten"]];
const KEY=window.KLINKS?"kHtfL":"kHtf";   // jedes Chart-Fenster hat seine eigene Auswahl: links (15 Min) und rechts (1 Min) getrennt
let an={};try{an=JSON.parse(localStorage.getItem(KEY)||"{}")||{}}catch(e){}
const speichern=()=>{try{localStorage.setItem(KEY,JSON.stringify(an))}catch(e){}};
let FM="chart";try{FM=localStorage.getItem(KEY+"F")==="rg"?"rg":"chart"}catch(e){}   // Farben: "chart" = wie die eingestellten Kerzenfarben, "rg" = Gruen und Rot
const DAT={},HOLT={};let SYM=null;
const st=document.createElement("style");
st.textContent="#kHtfBox{position:fixed;z-index:70;display:none;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px;box-shadow:0 12px 30px rgba(0,0,0,.4);width:250px}"+
"#kHtfBox label{display:flex;gap:8px;align-items:center;font-weight:600;font-size:.86rem;margin-top:8px;cursor:pointer}#kHtfBox .klein{margin-top:8px;font-size:.74rem;opacity:.7}";
document.head.appendChild(st);
const cw=$("kCW");if(!cw)return;
const fmt=s=>{s=Math.max(0,Math.floor(s));return"("+String(Math.floor(s/3600)).padStart(2,"0")+":"+String(Math.floor(s%3600/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")+")"};
const farbe=(n,f)=>(getComputedStyle(document.documentElement).getPropertyValue(n)||"").trim()||f;
const aktiv=()=>TFS.filter(([tf])=>an[tf]);
// Die hoeheren Kerzen werden aus den 1-Min-Kerzen gebaut, ausgerichtet wie in TradingView (Capital.com): 15 Min, 30 Min und 1 Std an der vollen Stunde,
// 4 Std an der BERLINER Mitternacht (00, 04, 08, 12, 16, 20 Uhr). Yahoo setzt die 4-Std-Kerze anders (UTC) und ginge um eine Stunde falsch.
const berlinOff=t=>{const d=new Date(t*1000);return Math.round((new Date(d.toLocaleString("en-US",{timeZone:"Europe/Berlin"}))-new Date(d.toLocaleString("en-US",{timeZone:"UTC"})))/1000)};
const startVon=(t,tf)=>{const per=KSEK[tf]||60;if(tf==="4h"){const o=berlinOff(t);return Math.floor((t+o)/per)*per-o}return Math.floor(t/per)*per};
let EIN={sym:"",t:0,bars:null,laeuft:false};
function holen(tf){if(!CH||!CH.sym)return;const sym=CH.sym,jetzt=Date.now();
  const aus=()=>{const B=EIN.bars;if(!B||!B.length||EIN.sym!==sym)return;const last=B[B.length-1],bs=startVon(last[0],tf);let o=null,h=-Infinity,l=Infinity,c=null;
    for(let i=B.length-1;i>=0&&B[i][0]>=bs;i--){const b=B[i];o=b[1];h=Math.max(h,b[2]);l=Math.min(l,b[3]);if(c===null)c=b[4]}
    if(o!==null)DAT[tf]={t:bs,o:o,h:h,l:l,c:c,sym:sym}};
  if(EIN.sym===sym&&EIN.bars&&jetzt-EIN.t<2500){aus();return}
  if(EIN.laeuft)return;EIN.laeuft=true;
  j("/chart?symbol="+encodeURIComponent(sym)+"&tf=1m&umschalten=0").then(d=>{if(d&&d.ok&&d.bars&&d.bars.length&&CH&&CH.sym===sym){EIN={sym:sym,t:Date.now(),bars:d.bars,laeuft:false};TFS.forEach(([x])=>{if(an[x])holen(x)})}else EIN.laeuft=false}).catch(()=>{EIN.laeuft=false})}
function zeichne(c,d,ks){const dpr=window.devicePixelRatio||1,w=Math.round(40*ks),h=Math.round(86*ks);if(c.width!==w*dpr||c.height!==h*dpr){c.width=w*dpr;c.height=h*dpr;c.style.width=w+"px";c.style.height=h+"px"}
  const g=c.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);if(!d)return;
  const hi=d.h,lo=d.l,sp=(hi-lo)||Math.max(Math.abs(hi)*1e-5,1e-9),pad=4,Y=v=>pad+(hi-v)/sp*(h-2*pad),gr=d.c>=d.o,col=gr?farbe("--ok","#22c55e"):farbe("--rot","#ef4444"),cx=w/2,bw=Math.round(w*.52);
  g.strokeStyle=col;g.fillStyle=col;g.lineWidth=Math.max(1.5,ks*1.6);g.beginPath();g.moveTo(cx,Y(hi));g.lineTo(cx,Y(lo));g.stroke();
  const y1=Y(Math.max(d.o,d.c)),y2=Y(Math.min(d.o,d.c)),bh=Math.max(2,y2-y1);g.fillRect(cx-bw/2,y1,bw,bh);g.strokeStyle="rgba(0,0,0,.45)";g.lineWidth=1;g.strokeRect(cx-bw/2+.5,y1+.5,bw-1,bh-1)}
// Zeichnung direkt im Chart (wie im Video): jede Kerze steht auf Kurshoehe rechts neben der letzten Kerze, die Eroeffnung als gepunktete Linie,
// ueber dem Hoch Zeitrahmen und Restzeit, unter dem Tief Restzeit und Zeitrahmen. Der Chart laesst dafuer rechts Platz frei.
const SLOT=50,KW=16,FEST=1.3;   // FESTE Groesse in Bildschirm-Pixeln (x FEST): waechst und schrumpft NICHT mit Fenster oder Chart, Restzeit bleibt lesbar
function zeichneKerzen(){const a=aktiv();if(!a.length||!CH||!CH.sym||!CHY||!CHV)return;
  if(SYM!==CH.sym){SYM=CH.sym;Object.keys(DAT).forEach(k=>delete DAT[k]);Object.keys(HOLT).forEach(k=>delete HOLT[k])}
  const cv=$("kCv");if(!cv)return;const dpr=window.devicePixelRatio||1,ks=KSC||1,g=cv.getContext("2d"),{lo,hi,T,ph,pw,hh,B}=CHY,Y=v=>T+(hi-v)/(hi-lo)*ph,jetzt=Date.now()/1000;
  g.save();g.setTransform(dpr*ks,0,0,dpr*ks,0,0);g.beginPath();g.rect(0,T,pw,ph);g.clip();const u=FEST/ks;g.font="bold "+(10*u)+"px ui-sans-serif,system-ui,sans-serif";g.textBaseline="middle";g.textAlign="center";
  const cs=getComputedStyle(document.documentElement),kf=(FM!=="rg"&&typeof kKfFarben==="function")?kKfFarben(n=>cs.getPropertyValue(n).trim()):{uf:farbe("--ok","#22c55e"),ub:farbe("--ok","#22c55e"),df:farbe("--rot","#ef4444"),db:farbe("--rot","#ef4444")},mut=farbe("--mut","#8b93a7"),txt=farbe("--txt","#e5e7eb");
  const maxR=Math.max(1e-9,...a.map(([t])=>DAT[t]?DAT[t].h-DAT[t].l:0));   // groesste Kerze = 50 % der Chart-Hoehe, die anderen im gleichen Verhaeltnis: unabhaengig vom Preismassstab
  a.forEach(([tf,kurz],idx)=>{holen(tf);const d=DAT[tf];const cx=pw-(SLOT/2+(a.length-1-idx)*SLOT)*u-2;   // 2 px Rand, wie die Werkzeugleiste links
    if(!d)return;
    const up=d.c>=d.o,col=up?kf.ub:kf.db,fuell=up?kf.uf:kf.df,rH=Math.max(1,Y(d.l)-Y(d.h)),zH=Math.max(40,.5*ph*(d.h-d.l)/maxR),f=zH/rH,m0=(Y(d.h)+Y(d.l))/2,Z=v=>T+ph/2+(Y(v)-m0)*f,yH=Z(d.h),yL=Z(d.l),yO=Z(d.o),yC=Z(d.c),rest=fmt(d.t+(KSEK[tf]||0)-jetzt);
    // ganz rechts außen und senkrecht mittig im Chart; groesste Kerze 50 % der Chart-Hoehe (feste Groesse, egal wie die Preisskala steht), Form wie die echte Kerze
g.globalAlpha=1;g.strokeStyle=col;g.fillStyle=col;g.lineWidth=1.6*u;g.beginPath();g.moveTo(cx,yH);g.lineTo(cx,yL);g.stroke();
    const y1=Math.min(yO,yC),bh=Math.max(2,Math.abs(yC-yO));if(fuell!=="transparent"){g.fillStyle=fuell;g.fillRect(cx-KW*u/2,y1,KW*u,bh)}else{g.fillStyle=col}g.strokeStyle=col;g.lineWidth=1.2*u;g.strokeRect(cx-KW*u/2+.5,y1+.5,KW*u-1,bh-1);   // Farben wie die eingestellten Kerzenfarben (Knopf "Kerzen")
    g.globalAlpha=.9;g.fillStyle=txt;const oben=Math.max(T+19*u,yH-15*u),unten=Math.min(T+ph-8*u-6*u,yL+15*u);   // Beschriftung bleibt im sichtbaren Bereich
    g.fillText(kurz,cx,oben-8*u);g.fillText(rest,cx,oben+3*u);g.fillText(rest,cx,unten-3*u);g.fillText(kurz,cx,unten+8*u);g.globalAlpha=1});
  g.restore()}
const _cz=chartZeichnen;chartZeichnen=function(){const r=_cz.apply(this,arguments);try{zeichneKerzen()}catch(e){console.error(e)}return r};
addEventListener("load",()=>{const _fk=kFreiKerzen;kFreiKerzen=function(){let n=_fk.apply(this,arguments);const m=aktiv().length;if(m)n=Math.max(n,Math.ceil((m*SLOT*FEST/(KSC||1)+14)/(KBW||8)));return n};try{chartZeichnen()}catch(e){}});   // chart-bedienung.js laedt erst nach diesem Skript
setInterval(()=>{try{if(aktiv().length&&typeof VIEW!=="undefined"&&VIEW==="konto"&&!document.hidden)chartZeichnen()}catch(x){console.error(x)}},1000);
addEventListener("storage",e=>{if(e.key===KEY){try{an=JSON.parse(e.newValue||"{}")||{}}catch(x){an={}}const b=$("kHtfBox");if(b&&b.style.display==="block")bauen();chartZeichnen()}});
// Knopf neben "Kerzen" und Auswahlfenster
function bauen(){const b=$("kHtfBox");if(!b)return;b.innerHTML='<div style="font-weight:700">Zeit-Kerzen rechts im Chart</div>'+TFS.map(([tf,k,n])=>`<label><input type="checkbox" data-tf="${tf}" ${an[tf]?"checked":""}> ${k} · ${n}</label>`).join("")+'<div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--line);font-weight:700;font-size:.84rem">Farben</div>'+[["chart","Wie die Chart-Kerzen"],["rg","Grün und Rot"]].map(([v,n])=>`<label><input type="radio" name="kHtfF" value="${v}" ${FM===v?"checked":""}> ${n}</label>`).join("")+'<div class="klein">Zeigt die laufende Kerze dieses Zeitrahmens rechts neben der letzten Kerze, live und mit Restzeit. Jede lässt sich einzeln ein- und ausschalten, getrennt für jeden Chart (links und rechts).</div>';
  b.querySelectorAll("input[data-tf]").forEach(i=>i.onchange=()=>{an[i.dataset.tf]=i.checked;speichern();chartZeichnen();knopf()});b.querySelectorAll("input[name=kHtfF]").forEach(i=>i.onchange=()=>{FM=i.value;try{localStorage.setItem(KEY+"F",FM)}catch(e){}chartZeichnen()})}
function knopf(){const bt=$("kHtfBtn");if(bt)bt.classList.toggle("an",TFS.some(([tf])=>an[tf]))}
window.kHtfMenue=function(ev){if(ev)ev.stopPropagation();let b=$("kHtfBox");if(!b){b=document.createElement("div");b.id="kHtfBox";document.body.appendChild(b);
    document.addEventListener("click",e=>{const x=$("kHtfBox");if(x&&x.style.display==="block"&&!x.contains(e.target)&&e.target.id!=="kHtfBtn")x.style.display="none"});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("kHtfBox"))$("kHtfBox").style.display="none"})}
  if(b.style.display==="block"){b.style.display="none";return}
  const r=$("kHtfBtn").getBoundingClientRect();b.style.left=Math.max(8,Math.min(r.left,innerWidth-262))+"px";b.style.top=(r.bottom+6)+"px";b.style.display="block";bauen()};
const kf=$("kKfBtn");if(kf&&!$("kHtfBtn")){const bt=document.createElement("button");bt.className="knopf";bt.id="kHtfBtn";bt.style.cssText=kf.style.cssText;bt.textContent="Zeit-Kerzen";bt.title="Laufende 4-Stunden-, 1-Stunden-, 30-Minuten- und 15-Minuten-Kerze unten rechts im Chart anzeigen (einzeln ein- und ausschaltbar).";bt.onclick=window.kHtfMenue;kf.after(bt);knopf()}
})();
