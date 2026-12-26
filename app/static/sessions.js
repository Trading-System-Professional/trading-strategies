/* ---------- Handelssitzungen Asia / London / New York: Kasten vom Hoch bis zum Tief (Uhrzeit: deutsche Zeit) ----------
   Einstellungen in localStorage "kSess" (fuer beide Charts gemeinsam). */
const KSE_STD={on:true,s:[
  {n:"Asia",kurz:"ASIA",li:true,on:true,von:"01:00",bis:"09:00",f:"#9c27b0",d:12},
  {n:"London",kurz:"LNDN",li:true,on:true,von:"09:00",bis:"14:00",f:"#2962ff",d:12},
  {n:"New York",kurz:"NY",li:true,on:true,von:"14:00",bis:"23:00",f:"#ff9800",d:10}]};
// Zeiten, Farben, Deckkraft und Linien gelten fuer beide Charts (gemeinsamer Speicher), nur der Ein/Aus-Knopf gilt je Chart
const KSESP=()=>window.KLINKS?parent.localStorage:localStorage;
let KSE={on:true,s:KSE_STD.s.map(x=>Object.assign({},x))},KSE_ROH=null;
function kSessLaden(){let r="null";try{r=KSESP().getItem("kSess")||"null"}catch(e){}if(r===KSE_ROH)return false;KSE_ROH=r;let o=null;try{o=JSON.parse(r)}catch(e){}
  KSE.s=KSE_STD.s.map((x,i)=>Object.assign({},x,o&&o.s&&o.s[i]||{}));return true}
kSessLaden();(function(){let a=null;try{a=localStorage.getItem("kSessAn")}catch(e){}KSE.on=a===null?true:a==="1"})();
function kSessMerken(){try{KSE_ROH=JSON.stringify({s:KSE.s});KSESP().setItem("kSess",KSE_ROH);localStorage.setItem("kSessAn",KSE.on?"1":"0")}catch(e){}}
addEventListener("storage",e=>{if(e.key==="kSess"&&kSessLaden()){if(typeof CH!=="undefined"&&CH)chartZeichnen();const b=$("kSessBox");if(b&&b.style.display==="flex")kSessBoxBauen()}});
const KSE_TF=["30s","1m","2m","3m","5m","15m","30m","1h"];   // bei 4 Stunden und Tageskerzen ergeben Sitzungen keinen Sinn
const KSE_FMT=new Intl.DateTimeFormat("de-DE",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}),KSE_CACHE=new Map();
function kSessZeit(t){let z=KSE_CACHE.get(t);if(!z){const p={};KSE_FMT.formatToParts(new Date(t*1000)).forEach(q=>p[q.type]=q.value);z={tag:p.year+p.month+p.day,min:(+p.hour)*60+(+p.minute)};if(KSE_CACHE.size>20000)KSE_CACHE.clear();KSE_CACHE.set(t,z)}return z}
const kSessMin=s=>{const a=String(s||"0:0").split(":");return(+a[0])*60+(+a[1]||0)};
// Sitzungen aus den Kerzen bilden: {erste,letzte,hoch,tief} je Tag
function kSessBloecke(A,s){const v=kSessMin(s.von),b=kSessMin(s.bis),o=[];let c=null;
  for(let i=0;i<A.length;i++){const z=kSessZeit(A[i][0]),drin=v<b?z.min>=v&&z.min<b:z.min>=v||z.min<b;
    if(!drin){c=null;continue}
    if(!c||c.tag!==z.tag&&v<b){c={tag:z.tag,erste:i,letzte:i,hoch:A[i][2],tief:A[i][3]};o.push(c)}
    else{c.letzte=i;c.hoch=Math.max(c.hoch,A[i][2]);c.tief=Math.min(c.tief,A[i][3])}}
  return o}
function kSessZeichnen(g,Y,X,i0,pw,T,ph){kSessLaden();if(!KSE.on||!CH||!(CH.bars||[]).length||!KSE_TF.includes(String(CH.tf)))return;const A=CH.bars,bw=Math.abs(X(1)-X(0));
  g.save();g.beginPath();g.rect(0,T,pw,ph);g.clip();g.setLineDash([]);g.font="bold 11px ui-sans-serif,system-ui,sans-serif";g.textBaseline="bottom";g.textAlign="left";
  KSE.s.forEach(s=>{if(!s.on)return;kSessBloecke(A,s).forEach(c=>{const x1=X(c.erste-i0)-bw/2,x2=X(c.letzte-i0)+bw/2;if(x2<0||x1>pw)return;const y1=Y(c.hoch),y2=Y(c.tief),al=Math.max(0,Math.min(100,s.d))/100;
    const pfz=(document.documentElement.getAttribute("data-theme")==="profi");g.fillStyle=s.f;g.globalAlpha=pfz?al*.3:al;g.fillRect(x1,y1,x2-x1,y2-y1);
    g.strokeStyle=s.f;g.globalAlpha=pfz?Math.min(.3,al*2):Math.min(1,al*4);g.lineWidth=1;g.strokeRect(x1,y1,x2-x1,y2-y1);
    g.globalAlpha=Math.min(1,al*7);g.fillText(s.n,Math.max(x1,0)+4,Math.max(y1-2,T+12))});
    if(s.li)kSessLinien(g,Y,X,i0,pw,T,ph,A,s)});
  g.restore()}
// High und Low der letzten beiden Sitzungen: Linie laeuft ab der Hoch-/Tief-Kerze weiter, bis der Kurs sie durchbricht (sonst bis zur letzten Kerze)
function kSessNiveaus(A,s){return kSessBloecke(A,s).slice(-2).flatMap(c=>["High","Low"].map(art=>{const oben=art==="High",k=oben?2:3,p=oben?c.hoch:c.tief;let von=c.erste;
  for(let i=c.erste;i<=c.letzte;i++)if(A[i][k]===p){von=i;break}
  let bis=A.length-1,weg=false;for(let i=c.letzte+1;i<A.length;i++)if(oben?A[i][2]>p:A[i][3]<p){bis=i;weg=true;break}
  return{art,p,von,bis,weg}}))}
function kSessLinien(g,Y,X,i0,pw,T,ph,A,s){g.lineWidth=1;g.strokeStyle=s.f;g.fillStyle=s.f;g.globalAlpha=.95;g.textBaseline="middle";
  kSessNiveaus(A,s).forEach(n=>{const x1=X(n.von-i0),x2=X(n.bis-i0),y=Y(n.p);if(x2<0||x1>pw||y<T||y>T+ph)return;g.beginPath();g.moveTo(x1,y);g.lineTo(x2,y);g.stroke();
    const t=s.kurz+" "+n.art,w=g.measureText(t).width;if(x2+6+w<pw)g.fillText(t,x2+6,y);else g.fillText(t,Math.min(x2,pw)-w-4,y-8)});
  g.globalAlpha=1;g.textBaseline="bottom"}
// ---- Knopf und Einstellungen ----
function kSessStatus(){const b=$("kSessBtn");if(b)b.classList.toggle("an",KSE.on)}
function kSessKlick(){KSE.on=!KSE.on;try{localStorage.setItem("kSessAn",KSE.on?"1":"0")}catch(e){}kSessStatus();chartZeichnen()}
function kSessWert(i,k,w){kSessLaden();KSE.s[i][k]=w;kSessMerken();chartZeichnen()}
const KSE_FARBEN=["#f23645","#ff9800","#ffeb3b","#4caf50","#089981","#00bcd4","#2962ff","#673ab7","#9c27b0","#9c9c9c"];
// Uhrzeit mit Pfeil hoch/runter in Stunden-Schritten (nach 23 Uhr kommt wieder 0 Uhr)
function kSessSchritt(i,k,d){const m=(kSessMin(KSE.s[i][k])+d*60+1440)%1440;kSessWert(i,k,String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0"));kSessBoxBauen()}
function kSessStepper(i,k,w){const b=(d,z,t)=>`<button title="${t}" style="width:24px;height:14px;line-height:1;font-size:9px;padding:0;cursor:pointer;background:transparent;border:1px solid var(--line);border-radius:4px;color:var(--txt)" onclick="kSessSchritt(${i},'${k}',${d})">${z}</button>`;
  return`<span style="display:inline-flex;align-items:center;gap:4px"><span style="min-width:52px;text-align:center;padding:4px 6px;border:1px solid var(--line);border-radius:6px;font-weight:700">${w}</span><span style="display:inline-flex;flex-direction:column;gap:2px">${b(1,"▲","Eine Stunde später")}${b(-1,"▼","Eine Stunde früher")}</span></span>`}
function kSessBoxZu(){const b=$("kSessBox");if(b)b.style.display="none"}
function kSessBoxBauen(){const b=$("kSessBox");if(!b)return;
  b.innerHTML=`<div style="font-weight:700">Sitzungen (deutsche Zeit)</div>`+KSE.s.map((s,i)=>`<div style="border-top:1px solid var(--line);padding-top:8px;display:flex;flex-direction:column;gap:6px">
    <label style="display:flex;gap:6px;align-items:center;font-weight:700"><input type="checkbox" ${s.on?"checked":""} onchange="kSessWert(${i},'on',this.checked)">${s.n}</label>
    <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" ${s.li?"checked":""} onchange="kSessWert(${i},'li',this.checked)">High/Low-Linien</label>
    <div style="display:flex;gap:6px;align-items:center">von ${kSessStepper(i,"von",s.von)} bis ${kSessStepper(i,"bis",s.bis)}</div>
    <div style="display:flex;gap:4px;align-items:center">${KSE_FARBEN.map(f=>`<button title="${f}" style="width:19px;height:19px;border-radius:4px;cursor:pointer;background:${f};border:2px solid ${s.f===f?"#fff":"transparent"}" onclick="kSessWert(${i},'f','${f}');kSessBoxBauen()"></button>`).join("")}<input type="color" value="${s.f}" title="Eigene Farbe" style="width:26px;height:22px;border:0;background:none;padding:0" oninput="kSessWert(${i},'f',this.value)"></div>
    <div style="display:flex;gap:8px;align-items:center">Deckkraft <input type="range" min="0" max="60" step="2" value="${s.d}" style="flex:1" oninput="kSessWert(${i},'d',+this.value);this.nextElementSibling.textContent=this.value+' %'"><span style="min-width:36px">${s.d} %</span></div></div>`).join("")}
function kSessEinst(ev){ev.stopPropagation();let b=$("kSessBox");
  if(b&&b.style.display==="flex"){kSessBoxZu();return}
  if(!b){b=document.createElement("div");b.id="kSessBox";b.style.cssText="position:fixed;z-index:80;flex-direction:column;gap:10px;width:290px;max-height:85vh;overflow:auto;padding:12px;border-radius:10px;background:var(--card);border:1px solid var(--line);box-shadow:0 8px 28px rgba(0,0,0,.5);font-size:.82rem";
    (document.fullscreenElement||document.body).appendChild(b);b.addEventListener("click",e=>e.stopPropagation());document.addEventListener("click",kSessBoxZu)}
  (document.fullscreenElement||document.body).appendChild(b);b.style.display="flex";kSessBoxBauen();const r=ev.target.getBoundingClientRect();
  b.style.left=Math.max(8,Math.min(r.left,innerWidth-b.offsetWidth-8))+"px";b.style.top=Math.max(8,Math.min(r.bottom+6,innerHeight-b.offsetHeight-8))+"px"}
addEventListener("keydown",e=>{if(e.key==="Escape")kSessBoxZu()});
setTimeout(kSessStatus,0);
