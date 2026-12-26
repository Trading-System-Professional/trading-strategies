function kPassen(){
  if(innerWidth<1000){const c=document.querySelector(".tk .inhalt");if(c)c.style.zoom="";return}
  const k=document.querySelector(".tk"),c=k&&k.querySelector(".inhalt");if(!c||!k.offsetHeight)return;
  c.style.zoom="";let z=1;
  {const frei=c.clientHeight;if(c.scrollHeight<=frei+1)return;
   // Zoom per Intervallschachtelung: der groesste Wert, bei dem noch alles hineinpasst (die Hoehe schrumpft beim Verkleinern nicht linear, weil Texte weniger umbrechen)
   let lo=.55,hi=1;for(let i=0;i<9;i++){const m=(lo+hi)/2;c.style.zoom=m;if(c.scrollHeight<=c.clientHeight+1)lo=m;else hi=m}
   c.style.zoom=lo}
}
let KOV=true;try{KOV=localStorage.getItem("kOrdVoll")!=="0"}catch(e){}
function kOrdAndocken(an){const k=document.querySelector(".tk"),m=document.querySelector(".kmitte"),main=$("mainK");if(!k||!m||!main)return;
  if(an){if(k.parentElement!==m)m.appendChild(k);m.classList.add("mit-ord");m.classList.toggle("ord-aus",!KOV)}
  else{if(k.parentElement!==main)main.insertBefore(k,main.firstChild);m.classList.remove("mit-ord","ord-aus")}
  kOrdZeigen();kOrdPlatz()}
// Orderfeld ein/aus: im Vollbild als Leiste im Chart, sonst bekommt der Chart die ganze Breite
function kOrdZeigen(){const m=document.querySelector(".kmitte"),b=$("kOrdBtn");document.body.classList.toggle("kohne",!KOV&&!(m&&m.classList.contains("mit-ord")));if(b)b.classList.toggle("an",KOV)}
setTimeout(kOrdZeigen,0);
function kOrdPlatz(){const m=document.querySelector(".kmitte"),k=document.querySelector(".tk");if(!m||!k||!m.classList.contains("mit-ord"))return;
  const messen=()=>{const w=k.getBoundingClientRect().width,cw=$("kCW");if(w>50){m.style.setProperty("--ordb",Math.round(w)+"px");
      if(cw){const t=cw.getBoundingClientRect().top-m.getBoundingClientRect().top;const z=parseFloat(getComputedStyle(k).zoom)||1;if(t>0)m.style.setProperty("--ordtop",(Math.round(t/z*10)/10)+"px")}   // die Leiste ist leicht verkleinert (zoom), ihr Abstand von oben wird mitverkleinert: ausgleichen   // Oberkante der Orderleiste = Oberkante des Charts
      if(typeof chartZeichnen==="function")chartZeichnen();if(typeof kPassen==="function")kPassen()}};messen();setTimeout(messen,150);setTimeout(messen,500)}
addEventListener("resize",()=>setTimeout(kOrdPlatz,120));
function kOrdKlick(){KOV=!KOV;try{localStorage.setItem("kOrdVoll",KOV?1:0)}catch(e){}const m=document.querySelector(".kmitte");if(m&&m.classList.contains("mit-ord"))m.classList.toggle("ord-aus",!KOV);kOrdZeigen();setTimeout(()=>{dispatchEvent(new Event("resize"));if(typeof chartZeichnen==="function")chartZeichnen();kPassen()},80)}
function kVollZeigen(an){if(!an){const km=document.querySelector(".kmitte");if(km)km.classList.remove("unten-offen")}const b=$("kVollBtn");if(b)b.textContent=an?"Verkleinern":"Vollbild";kOrdAndocken(an);setTimeout(()=>{kHoehe()},80);setTimeout(()=>{if(typeof chartZeichnen==="function")chartZeichnen()},350)}
// Vollbild = die GANZE Seite im Vollbild: gleiche Optik und gleiches Design wie normal, nach unten scrollen zu Leistung und Kalender geht wie gewohnt
function kVollbild(){
  const de=document.documentElement;
  if(document.fullscreenElement){document.exitFullscreen();return}
  const rq=de.requestFullscreen||de.webkitRequestFullscreen;
  try{const pr=rq?rq.call(de):null;if(pr&&pr.catch)pr.catch(()=>{})}catch(e){}
}
document.addEventListener("fullscreenchange",()=>{const an=!!document.fullscreenElement;for(const d of [document,((document.querySelector("#kLinksBox iframe")||{}).contentDocument)]){const b=d&&d.getElementById("kVollBtn");if(b)b.textContent=an?"Verkleinern":"Vollbild"}setTimeout(kHoehe,80);setTimeout(kHoehe,400)});
let KPLIN=true;try{KPLIN=localStorage.getItem("kPLin")!=="0"}catch(e){}
function kPLinSetzen(){const b=$("kPLinBtn");if(b)b.classList.toggle("aus",!KPLIN)}
function kPLinWechsel(){KPLIN=!KPLIN;try{localStorage.setItem("kPLin",KPLIN?1:0)}catch(e){}kPLinSetzen();chartZeichnen()}   // waagerechte Preislinien ein/aus (Preise an der Skala bleiben)
setTimeout(kPLinSetzen,0);
let KZLIN=true;try{KZLIN=localStorage.getItem("kZLin")!=="0"}catch(e){}
function kZLinSetzen(){const b=$("kZLinBtn");if(b)b.classList.toggle("aus",!KZLIN)}
function kZLinWechsel(){KZLIN=!KZLIN;try{localStorage.setItem("kZLin",KZLIN?1:0)}catch(e){}kZLinSetzen();chartZeichnen()}   // Knopf unten neben Zeit + und -: senkrechte Zeitlinien ein/aus
kZLinSetzen();
function kZuPositionen(){const c=document.querySelector('#mainK .kmitte'),f=document.getElementById('kFalt');if(!c||!f)return;
  if(c.classList.contains('voll')){   // im Vollbild: Positionen und Verlauf als Fenster ueber dem unteren Teil des Charts, das Vollbild bleibt
    const u=document.getElementById('kUnten');if(u&&!u.querySelector('.kuzu')){const b=document.createElement('button');b.className='knopf kuzu';b.textContent='✕ Schließen';b.onclick=kZuPositionen;u.insertBefore(b,u.firstChild)}
    c.classList.toggle('unten-offen');return}
  c.classList.remove('zu');const k=document.getElementById('kFaltPfeil');if(k)k.textContent='▾';c.scrollTop=Math.round(c.scrollTop+f.getBoundingClientRect().top-c.getBoundingClientRect().top-6)}   // Knopf in der Chartleiste: zu "Positionen und Verlauf" springen
function kZumChart(){const c=document.querySelector('#mainK .kmitte');if(!c)return;
  if(c.classList.contains('voll')){c.classList.remove('unten-offen');return}   // Vollbild: das Fenster mit Positionen und Verlauf schliessen
  scrollTo(0,0);kChartHoehe(true)}
// Der Knopf "Zurueck zum Chart" bleibt fest unten im Bild, sobald man in Positionen und Verlauf gescrollt hat
function kZumChartZeigen(){const l=document.getElementById('kZumChartLeiste'),u=document.getElementById('kUnten'),c=document.querySelector('#mainK .kmitte');if(!l||!u||!c)return;
  const r=c.getBoundingClientRect(),q=u.getBoundingClientRect(),unten=Math.min(r.bottom,innerHeight),oben=Math.max(r.top,0);
  const da=q.height>0&&q.top<oben+(unten-oben)*.6&&q.bottom>oben+80;l.style.display=da?'block':'none';
  if(da){l.style.left=Math.round((Math.max(q.left,0)+Math.min(q.right,innerWidth))/2)+'px';l.style.bottom=Math.round(innerHeight-unten+10)+'px'}}
addEventListener('scroll',kZumChartZeigen,{capture:true,passive:true});addEventListener('resize',kZumChartZeigen);setInterval(kZumChartZeigen,400);
function kChartHoehe(zum){const c=document.querySelector('#mainK .kmitte');if(!c||c.classList.contains('voll'))return;const cs=getComputedStyle(c),sicht=innerHeight-(c.getBoundingClientRect().top+scrollY)-3;let h=Math.min(c.clientHeight,sicht)-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);const breit=!!(window.matchMedia&&(matchMedia('(min-aspect-ratio: 9/4)').matches||innerWidth>=1000));if(breit){const w0=document.getElementById('kCW');if(w0){const off=w0.getBoundingClientRect().top-c.getBoundingClientRect().top+c.scrollTop-parseFloat(cs.paddingTop)-(parseFloat(cs.borderTopWidth)||0);h=h-off}}   // breiter Monitor: Kopf, Zeitrahmen-Leiste UND Zeitachse unten gleichzeitig sichtbar
  if(h>150){document.documentElement.style.setProperty('--kcw',Math.round(h)+'px');if(VIEW==='konto'){chartZeichnen();kPassen()}if(zum)setTimeout(()=>{if(breit){c.scrollTop=0;return}const w=document.getElementById('kCW');if(w&&c.clientHeight>150)c.scrollTop=Math.max(0,Math.round(w.getBoundingClientRect().top-c.getBoundingClientRect().top+c.scrollTop-parseFloat(cs.paddingTop)))},60)}}   // zum=true: Karte so scrollen, dass der Chart die ganze Karte fuellt (Standard-Ansicht) // die Chartflaeche ist so hoch wie die ganze Karte: nach dem Runterscrollen sieht man nur noch den Chart
try{const kk=document.querySelector('#mainK .kkopf');if(kk&&window.ResizeObserver)new ResizeObserver(()=>kChartHoehe()).observe(kk)}catch(e){}
// Breiter Monitor: die Uhrzeit unten muss immer ganz im Bild sein. Wird ueber dem Chart nachtraeglich etwas hoeher (Leiste bricht um, Hinweis erscheint),
// rechnet diese Pruefung die Chart-Hoehe sofort neu.
function kUhrzeitSichtbar(){
  if(window.KLINKS||VIEW!=="konto"||!(matchMedia("(min-aspect-ratio: 9/4)").matches||innerWidth>=1000))return;
  const c=document.querySelector("#mainK .kmitte"),w=$("kCW");if(!c||!w||c.classList.contains("voll")||c.scrollTop>2)return;
  const cs=getComputedStyle(c),innen=c.getBoundingClientRect().top+c.clientTop+c.clientHeight-parseFloat(cs.paddingBottom),r=w.getBoundingClientRect();
  const ziel=Math.min(innen,innerHeight-scrollY-6);if(r.height>150&&(r.bottom>ziel+1||r.bottom<ziel-24))kChartHoehe()}
setInterval(kUhrzeitSichtbar,700);
function kHoehe(){const hd=(window.matchMedia&&matchMedia('(min-aspect-ratio: 9/4)').matches)?0:document.querySelector('header').offsetHeight,pad=6;document.documentElement.style.setProperty('--kh',Math.max(460,innerHeight-hd-pad)+'px');kChartHoehe(true);if(VIEW==='konto'){chartZeichnen();kPassen()}}
addEventListener('resize',kHoehe);kHoehe();setTimeout(kHoehe,1500);setTimeout(kHoehe,5000);try{if(window.ResizeObserver){let _hh=document.querySelector('header').offsetHeight;new ResizeObserver(()=>{const n=document.querySelector('header').offsetHeight;if(n!==_hh){_hh=n;kHoehe()}}).observe(document.querySelector('header'))}}catch(e){}   // Kopfzeile aendert sich beim Nachladen: Hoehe neu rechnen, damit die Zeitleiste unten sichtbar bleibt
setInterval(()=>{if(VIEW==="konto")chartLade()},1500);
async function kTeil(id,pz){const x=await j("/konto-partial",{id:id,symbol:"",prozent:pz});kMsg(x);kLade()}
async function kTeilEig(id){const v=parseFloat(($("tm"+id).value||"").replace(",","."));if(!(v>0)){kMsg({ok:false,message:"Bitte eine Prozentzahl eingeben (1 bis 100)."});return}
  if(v>100){kMsg({ok:false,message:"Höchstens 100 %."});return}
  const x=await j("/konto-partial",{id:id,symbol:"",prozent:v,einheiten:null});kMsg(x);$("tm"+id).value="";kLade()}
function kTagZeigen(){const t=KD&&KD.tag,btn=$("kTagBtn"),b=$("kGo");if(!btn||!t)return;
  const w=t.waehrung,an=t.an,lim=t.limit>0;let txt,farbe="",fw="";b.disabled=false;b.style.opacity="";
  if(!lim){txt="🔓 Tageslimit"}
  else if(!an){txt="🔓 Tageslimit aus"}
  else if(t.frei){txt="🔓 Heute entsperrt";farbe="var(--warn,#f59e0b)";fw="800"}
  else if(t.gesperrt){txt="🔒 Gesperrt · hier entsperren";farbe="var(--rot,#ef4444)";fw="800";b.disabled=true;b.style.opacity=".45"}
  else{const v=Math.max(0,-t.ergebnis),q=v/t.limit;txt="🔒 "+kMoney(v)+" / "+kMoney(t.limit)+" "+w;farbe=q>=.75?"var(--rot,#ef4444)":q>=.5?"var(--warn,#f59e0b)":""}
  btn.textContent=txt;btn.style.color=farbe;btn.style.fontWeight=fw;btn.style.borderColor=t.gesperrt?"var(--rot,#ef4444)":"";
  btn.title=t.frei?"Du hast die Sperre für heute von Hand aufgehoben. Klick schaltet das Tageslimit wieder ein.":lim?("Tagesverlust heute: "+kMoney(Math.max(0,-t.ergebnis))+" von "+kMoney(t.limit)+" "+w+". Schloss zu = aktiv, offen = aus. Klick schaltet um."+(t.gesperrt?" Heute gesperrt. Klick = nach Rückfrage entsperren.":"")):"Noch kein Limit gesetzt. Mit ✎ daneben den maximalen Tagesverlust eintragen."}
function kBeCfg(){const sym=(KD&&KD.markt&&KD.markt.sym)||KS.slMarkt||"",c=Object.assign({an:false,modus:"r",wert:1,puffer:2},((KD&&KD.settings&&KD.settings.be_auto)||{})[sym]||{});return{sym,c}}
function kBeText(c){return (c.modus==="r"?kZahlK(c.wert)+" R":c.modus==="ticks"?kZahlK(c.wert)+" Ticks":kZahlK(c.wert)+" "+((KD&&KD.konto&&KD.konto.waehrung)||"$"))+" + "+c.puffer+" Tick"+(c.puffer===1?"":"s")}
function kZahlK(v){return Number(v).toLocaleString("de-DE",{maximumFractionDigits:2})}
function kBeZeigen(){const b=$("kBeBtn");if(!b||!KD||!KD.markt)return;const{c}=kBeCfg();b.textContent=c.an?"BE-Auto an · "+kBeText(c):"BE-Auto aus";b.classList.toggle("an",!!c.an);
  b.title="Break-even-Automatik dieses Marktes ("+KD.markt.name+"): "+(c.an?"AN. Bei "+kBeText(c)+" im Plus wandert der Stop auf den Einstieg plus Puffer. ":"AUS. ")+"Klick schaltet um, ✎ stellt den Betrag ein."}
async function kBeSchalter(){const{sym,c}=kBeCfg();if(!sym)return;const x=await j("/konto-settings",{symbol:"",be_auto_sym:{[sym]:Object.assign({},c,{an:!c.an})}});kMsg(x);kLade()}
function kBeEditor(){let e=$("kBePop");if(e){e.remove();kPopMark();return}const{sym,c}=kBeCfg();if(!sym)return;const r=$("kBeSet").getBoundingClientRect();e=document.createElement("div");e.id="kBePop";
  e.style.cssText="position:fixed;z-index:9000;left:"+Math.max(8,Math.min(innerWidth-320,r.left-140))+"px;top:"+(r.bottom+6)+"px;background:var(--card);color:var(--txt);border:1px solid var(--line);border-radius:10px;padding:10px 12px;box-shadow:0 8px 24px rgba(0,0,0,.4);display:flex;gap:8px;align-items:center;flex-wrap:wrap;max-width:310px";
  e.innerHTML='<b style="flex-basis:100%">Break-even-Automatik · '+esc(KD.markt.name)+'</b><label style="flex-basis:100%"><input type="checkbox" id="kBeAn"'+(c.an?" checked":"")+'> Einschalten</label><span>Ab</span>'+kStpBox("kBeWert",c.wert,5.5)+'<select id="kBeModus"><option value="r"'+(c.modus==="r"?" selected":"")+'>R (Risiko)</option><option value="ticks"'+(c.modus==="ticks"?" selected":"")+'>Ticks</option><option value="usd"'+(c.modus==="usd"?" selected":"")+'>'+esc((KD.konto&&KD.konto.waehrung)||"USD")+'</option></select><span style="flex-basis:100%">im Plus: Stop auf Einstieg plus Puffer</span>'+kStpBox("kBePuf",c.puffer,4.5)+' <span>Ticks Puffer</span><button onclick="kBeSpeichern()" style="padding:3px 12px;border-radius:8px;border:0;background:var(--akz);color:#fff;cursor:pointer">Speichern</button><span class="klein" style="flex-basis:100%">1 R = Abstand vom Einstieg zum ersten Stop. Gilt nur für diesen Markt und nur einmal je Position. Der Stop wird nie zurückgesetzt.</span>';
  document.body.appendChild(e);kPopMark();$("kBeWert").focus()}
function kPopMark(){[["kTagPop","kTagSet"],["kBePop","kBeSet"]].forEach(([p,b])=>{const e=$(b);if(e)e.classList.toggle("pfOffen",!!$(p))})}   // Stift hervorheben, solange sein Fenster offen ist
function kStp(id,dir){const e=$(id);if(!e)return;let st=1,min=0;
  if(id==="kBeWert"){const m=$("kBeModus").value;st=m==="r"?0.5:m==="ticks"?10:5;min=m==="r"?0.1:1}
  else if(id==="kTagIn"||id==="kTagZiel"){st=50;min=0}
  const v=parseFloat(String(e.value).replace(",","."))||0;e.value=Math.max(min,Math.round((v+dir*st)*100)/100)}
function kStpBox(id,val,w){return '<span class="kstp"><input type="number" id="'+id+'" min="0" step="any" value="'+val+'" style="width:'+(w||5.5)+'em"><span class="kst"><button type="button" data-i="'+id+'" data-d="1" onclick="kStp(this.dataset.i,1)" title="Hoch">▲</button><button type="button" data-i="'+id+'" data-d="-1" onclick="kStp(this.dataset.i,-1)" title="Runter">▼</button></span></span>'}
async function kBeSpeichern(){const{sym}=kBeCfg();const x=await j("/konto-settings",{symbol:"",be_auto_sym:{[sym]:{an:$("kBeAn").checked,modus:$("kBeModus").value,wert:$("kBeWert").value,puffer:$("kBePuf").value}}});kMsg(x);if(x.ok){const e=$("kBePop");if(e)e.remove();kPopMark()}kLade()}
async function kTagSchloss(){const t=KD&&KD.tag;if(!t)return;if(!(t.limit>0)){kTagEditor();return}
  if(t.gesperrt){if(!confirm("Dein Tageslimit von "+kMoney(t.limit)+" "+t.waehrung+" wurde heute erreicht (aktueller Stand heute: "+(t.ergebnis>0?"+":"")+kMoney(t.ergebnis)+" "+t.waehrung+").\n\nKonto trotzdem für heute entsperren? Bis morgen greift dann keine Verlustgrenze mehr."))return;const x=await j("/konto-settings",{symbol:"",tag_entsperren:true});kMsg(x);kLade();return}
  if(t.frei){const x=await j("/konto-settings",{symbol:"",tag_entsperren:false});kMsg(x);kLade();return}const x=await j("/konto-settings",{symbol:"",tag_an:!t.an});kMsg(x);kLade()}
function kTagEditor(){let e=$("kTagPop");if(e){e.remove();kPopMark();return}
  const t=KD&&KD.tag;if(!t)return;const r=$("kTagSet").getBoundingClientRect();e=document.createElement("div");e.id="kTagPop";
  e.style.cssText="position:fixed;z-index:9000;left:"+Math.max(8,Math.min(innerWidth-300,r.left-120))+"px;top:"+(r.bottom+6)+"px;background:var(--card);color:var(--txt);border:1px solid var(--line);border-radius:10px;padding:10px 12px;box-shadow:0 8px 24px rgba(0,0,0,.4);display:flex;gap:8px;align-items:center;flex-wrap:wrap;max-width:290px";
  e.innerHTML='<b style="flex-basis:100%">Maximaler Tagesverlust</b>'+kStpBox("kTagIn",(t.limit>0?t.limit:""),6.5)+' <span>'+t.waehrung+'</span><b style="flex-basis:100%">Tagesziel Gewinn</b>'+kStpBox("kTagZiel",(t.ziel>0?t.ziel:""),6.5)+' <span>'+t.waehrung+'</span><button onclick="kTagSpeichern()" style="padding:3px 12px;border-radius:8px;border:0;background:var(--akz);color:#fff;cursor:pointer">Speichern</button><span class="klein" style="flex-basis:100%">Bei Erreichen sind neue Orders bis morgen gesperrt. Entsperren kannst du nach Rückfrage über den Schloss-Knopf. Wird das Tagesziel erreicht, blinkt oben die Box „Heute“ grün (0 = aus).</span>';
  document.body.appendChild(e);kPopMark();$("kTagIn").focus()}
async function kTagSpeichern(){const zahl=id=>parseFloat(String($(id).value).replace(",","."))||0,v=zahl("kTagIn"),z=zahl("kTagZiel"),alt=(KD&&KD.tag&&KD.tag.limit)||0;if(v<0||z<0||(!(v>0)&&(alt>0||!(z>0)))){kMsg({ok:false,message:"Bitte einen Betrag größer als 0 eintragen."});return}
  const d_={symbol:"",tag_ziel:z};if(v>0&&Math.abs(v-alt)>1e-9){d_.tag_limit=v;d_.tag_an=true}   // Limit nur mitschicken, wenn es geändert wurde
  const x=await j("/konto-settings",d_);kMsg(x);if(x.ok){const e=$("kTagPop");if(e)e.remove();kPopMark()}kLade()}
let kPreStr="",kStdDone=false;
function kBrStand(){return{sl:$("kSlT").value,tp:$("kTpT").value,slOn:$("kSlOn").checked,tpOn:$("kTpOn").checked,trail:($("kTrailT")||{}).value||"50"}}
function kBrMap(){try{const m=JSON.parse(localStorage.getItem("kBrM")||"{}");return m&&typeof m==="object"?m:{}}catch(e){return {}}}
function kBrMerkenFuer(sym){if(!sym||!kStdDone)return;try{const m=kBrMap();m[sym]=kBrStand();localStorage.setItem("kBrM",JSON.stringify(m))}catch(e){}}
function kBrMerken(){   // Stop-/Ziel-Werte, Ein/Aus und Trailing-Abstand JE MARKT merken (auch nach F5 und nach neuen Trades); Gold und Bitcoin behalten ihre eigenen Werte
  if(!kStdDone)return;try{localStorage.setItem("kBr",JSON.stringify(kBrStand()))}catch(e){}kBrMerkenFuer(KS.slMarkt||(KD&&KD.markt&&KD.markt.sym))}
function kBrAnwenden(b){$("kSlT").value=b.sl;$("kTpT").value=b.tp;$("kSlOn").checked=true;$("kTpOn").checked=!!b.tpOn;if(b.trail&&$("kTrailT")){$("kTrailT").value=b.trail;try{localStorage.setItem("kTrailT",b.trail)}catch(e){}}}
function kBrGueltig(b,p0){   // gespeicherte Werte nur nehmen, wenn sie zum Markt passen: Zahlen eines anderen Marktes (z. B. Bitcoin beim Mikro-Gold) sind viel zu gross oder zu klein
  if(!b||!(parseInt(b.sl)>0&&parseInt(b.tp)>0))return false;
  if(p0&&(parseInt(b.sl)>20*p0.sl||parseInt(b.tp)>20*p0.tp||parseInt(b.sl)*20<p0.sl||parseInt(b.tp)*20<p0.tp))return false;return true}
function kBrHolen(){try{const sym=KS.slMarkt||(KD&&KD.markt&&KD.markt.sym),b=kBrMap()[sym];   // beim Start: die Werte DIESES Marktes, nicht der zuletzt benutzte Markt
  if(kBrGueltig(b,kPresetsFuer()[0])){$("kSlT").value=b.sl;$("kTpT").value=b.tp;$("kSlOn").checked=true;$("kTpOn").checked=!!b.tpOn;kRechne();chartZeichnen();return true}}catch(e){}return false}
function kPresetsFuer(){const st=(KD&&KD.settings)||{},ps=st.presets_sym||{};return ps[KS.slMarkt]||st.presets||[]}   // Voreinstellungen des gewaehlten Marktes (sonst die allgemeinen)
// Bitcoin: die Pfeile bei Stop-Loss und Take-Profit zaehlen ueberall in 100er-Schritten ab dem jetzigen Wert (das value-Attribut ist der Zaehlbeginn)
function kBtcSchritt(e,btc,sonst){if(!e)return;if(btc){e.step="100";e.removeAttribute("min");if(e.value!=="")e.setAttribute("value",e.value)}else{e.step=sonst;if(sonst!=="any")e.min="1"}}
function kSchritteSetzen(){const b=KS.slMarkt==="BTC-USD";["kSlT","kTpT"].forEach(i=>kBtcSchritt($(i),b,"1"));const t=$("kTrailT");if(t){t.step=b?"100":"10";t.min=b?"100":"10"}}
function kPresetsZeichnen(){
  kSchritteSetzen();
  const pr=kPresetsFuer();if(!pr.length)return;
  if(!kStdDone){if(!kBrHolen())kPresetNutzen(0);kStdDone=true}
  const str=KS.slMarkt+JSON.stringify(pr);const ae=document.activeElement;
  if(str!==kPreStr&&!(ae&&$("kPre").contains(ae))){kPreStr=str;
    const schritt=KS.slMarkt==="BTC-USD"?100:10;const unten=schritt===100?"":'min="0"';   // ohne min zaehlen die Pfeile ab dem jetzigen Wert: 15740 -> 15840   // Pfeile hoch/runter: bei Bitcoin in 100er-Schritten
    $("kPre").innerHTML='<div class="prow kopf"><span>Name</span><span style="text-align:center">SL</span><span style="text-align:center">TP</span><span style="text-align:center">CRV</span></div>'+
      pr.map((x,i)=>`<div class="prow" id="pr${i}" onclick="kPresetNutzen(${i})" title="Klick auf die Zeile: diese Werte einstellen"><input type="text" maxlength="16" value="${esc(x.name)}" onclick="event.stopPropagation();kPresetNutzen(${i})" onchange="kPresetAendern()"><input type="number" ${unten} step="${schritt}" value="${x.sl}" onclick="event.stopPropagation();kPresetNutzen(${i})" oninput="kPresetTippt(${i})" onchange="kPresetAendern()" title="Stop-Loss in Ticks – Pfeile hoch/runter oder tippen"><input type="number" ${unten} step="${schritt}" value="${x.tp}" onclick="event.stopPropagation();kPresetNutzen(${i})" oninput="kPresetTippt(${i})" onchange="kPresetAendern()" title="Take-Profit in Ticks – Pfeile hoch/runter oder tippen"><span class="crv"></span></div>`).join("")}
  kPresetsMarkieren()
}
function kPresetsMarkieren(){
  const sl=parseInt($("kSlT").value),tp=parseInt($("kTpT").value),on=$("kSlOn").checked&&$("kTpOn").checked;
  document.querySelectorAll("#kPre .prow:not(.kopf)").forEach(r=>{const i=r.querySelectorAll("input"),a=parseInt(i[1].value),b=parseInt(i[2].value);
    r.classList.toggle("an",on&&a===sl&&b===tp);const c=r.querySelector(".crv");if(a>0&&b>0){const v=b/a;c.textContent="1:"+v.toFixed(1).replace(".",",");c.className="crv"+(v>=2?" pos":"")}})
}
let kPreT=0;
function kPresetTippt(i){
  const r=$("pr"+i),inp=r.querySelectorAll("input"),sl=parseInt(inp[1].value),tp=parseInt(inp[2].value);
  if(r.classList.contains("an")&&sl>0&&tp>0){$("kSlT").value=sl;$("kTpT").value=tp;kRechne();chartZeichnen()}
  kPresetsMarkieren();clearTimeout(kPreT);kPreT=setTimeout(kPresetAendern,700)
}
function kPresetNutzen(i){let x=kPresetsFuer()[i];const rz=$("pr"+i);if(rz){const q=rz.querySelectorAll("input"),a=parseInt(q[1].value),b=parseInt(q[2].value);if(a>0&&b>0)x={sl:a,tp:b}}   // Werte aus der Zeile (auch frisch getippte)
  if(!x)return;$("kSlT").value=x.sl;$("kTpT").value=x.tp;$("kSlOn").checked=true;$("kTpOn").checked=true;kSchritteSetzen();kRechne();kPresetsMarkieren();chartZeichnen()}
async function kPresetAendern(){
  const rows=[...document.querySelectorAll("#kPre .prow:not(.kopf)")].map(r=>{const i=r.querySelectorAll("input");return{name:i[0].value,sl:parseInt(i[1].value),tp:parseInt(i[2].value)}});
  if(rows.some(r=>!(r.sl>0&&r.tp>0))){kMsg({ok:false,message:"Stop-Loss und Take-Profit müssen Zahlen über 0 sein."});return}
  const x=await j("/konto-settings",{symbol:"",presets_sym:{[KS.slMarkt]:rows}});kMsg(x.ok?{ok:true,message:"Einstellungen gespeichert (für diesen Markt)."}:x);kPreStr="";kLade()
}
async function kPresetsAlle(){   // gleiche Abstaende in Prozent vom Kurs auf alle Maerkte: das CRV bleibt gleich
  const rows=[...document.querySelectorAll("#kPre .prow:not(.kopf)")].map(r=>{const i=r.querySelectorAll("input");return{name:i[0].value,sl:parseInt(i[1].value),tp:parseInt(i[2].value)}});
  if(rows.some(r=>!(r.sl>0&&r.tp>0))){kMsg({ok:false,message:"Stop-Loss und Take-Profit müssen Zahlen über 0 sein."});return}
  kMsg({ok:true,message:"Übertrage auf alle Märkte … (Kurse werden abgefragt)"});
  const x=await j("/konto-presets-alle",{symbol:KS.slMarkt,presets:rows});kMsg(x);kPreStr="";kLade()
}
let kModId=0;
function kMod(id){const p=KD.positions?0:KD.positionen.find(x=>x.id===id);if(!p)return;kModId=id;$("kDlgT").textContent=p.name+" – Stop-Loss und Take-Profit ändern";$("dSl").value=p.sl||"";$("dTp").value=p.tp||"";["dSl","dTp"].forEach(i=>kBtcSchritt($(i),p.sym==="BTC-USD"&&!!$(i).value,"any"));$("kDlg").showModal()}
async function kModSpeichern(ev){ev.preventDefault();const x=await j("/konto-modify",{id:kModId,symbol:"",sl:$("dSl").value,tp:$("dTp").value});$("kDlg").close();const e=$("kMeld");e.textContent=x.message;e.className="kmeld "+(x.ok?"gut":"fehl");kLade()}
function kMarginZeichnen(){const el=$("kMarginTab");if(!el||!KD||!KD.margin_maerkte)return;const ae=document.activeElement;if(ae&&el.contains(ae))return;
  el.innerHTML=KD.margin_maerkte.map(m=>`<div class="zeile"><span>${esc(m.name)}</span><span style="display:flex;gap:4px;align-items:center"><select data-mt="${esc(m.sym)}" style="width:7.5em"><option value="hebel"${m.typ==="hebel"?" selected":""}>Hebel 1:</option><option value="fest"${m.typ==="fest"?" selected":""}>Fest je ${esc(String(m.einheit||"Einheit").replace(/n$/,"").replace(/e$/,"")||"Einheit")}</option></select><input type="number" data-mw="${esc(m.sym)}" step="any" min="0" value="${m.wert}" style="width:6em"></span></div>${m.std&&(m.std.typ!==m.typ||m.std.wert!==m.wert)?`<div class="klein" style="margin:-2px 0 4px;text-align:right;color:var(--warn,#f59e0b)">geändert · Vorbelegung: ${m.std.typ==="hebel"?"Hebel 1:"+m.std.wert:"fest "+m.std.wert} <a href="#" onclick="kMarginZurueck('${esc(m.sym)}');return false">zurücksetzen</a></div>`:""}`).join("")}
async function kMarginZurueck(sym){const m=(KD.margin_maerkte||[]).find(x=>x.sym===sym);if(!m||!m.std)return;const r=await j("/konto-settings",{symbol:"",margin_sym:{[sym]:m.std}});const e=$("sMeld");e.textContent=r.ok?m.name+": Vorbelegung wiederhergestellt.":r.message;e.className="kmeld "+(r.ok?"gut":"fehl");$("kMarginTab").innerHTML="";kLade()}
function kMarginLesen(){const o={};document.querySelectorAll("#kMarginTab select[data-mt]").forEach(s=>{const w=document.querySelector('#kMarginTab input[data-mw="'+s.dataset.mt+'"]');o[s.dataset.mt]={typ:s.value,wert:w?w.value:0}});return o}
async function kMarginStandard(){const r=await j("/konto-settings",{symbol:"",margin_standard:true});const e=$("sMeld");e.textContent=r.ok?"Margin-Werte auf die Vorbelegung zurückgesetzt.":r.message;e.className="kmeld "+(r.ok?"gut":"fehl");$("kMarginTab").innerHTML="";kLade()}
async function kSpeichern(){
  const e=$("sMeld");const k=KD.konto;const kap=parseFloat(String($("sKap").value).replace(",","."));
  if(kap!==k.start||$("sWaeh").value!==k.waehrung){
    if(!confirm("Anfangskapital oder Währung geändert. Das Konto wird neu gestartet (offene Positionen und Verlauf werden gelöscht). Weiter?"))return;
    const r=await j("/konto-reset",{kapital:kap,waehrung:$("sWaeh").value,symbol:""});if(!r.ok){e.textContent=r.message;e.className="kmeld fehl";return}
  }
  const r=await j("/konto-settings",{symbol:"",menge_sym:{"GC=F":$("sMengeG").value||0},ordergroesse:$("sMenge").value,ordergroesse_typ:"menge",provision:$("sProv").value,provision_typ:"kontrakt",slippage:$("sSlip").value,tag_limit:$("sTag").value||0,margin_sym:kMarginLesen()});
  e.textContent=r.message;e.className="kmeld "+(r.ok?"gut":"fehl");kDirty=false;if(r.ok){try{localStorage.removeItem("kUnM")}catch(x){}}$("kUnits").dataset.gesetzt="";kLade()
}
async function kTvLive(m){if(window.KLINKS){parent.kTvLive(m);return}
  if(CH&&(CH.sym==="SI=F"||CH.sym==="SIL=F"))m=m==="GC=F"?"SI=F":"SIL=F";   // bei Silber: Spot = SI=F, Micro Futures = SIL=F   // linker Chart: das Hauptfenster schaltet TradingView und beide Charts
  const bs=[...document.querySelectorAll("#kTvLive button")];bs.forEach(b=>b.disabled=true);
  const x=await j("/tv-symbol",{symbol:m});bs.forEach(b=>b.disabled=false);kMsg(x);
  const s=$("kMarkt");if(x.ok&&s&&s.value!==m&&[...s.options].some(o=>o.value===m)){s.value=m;kMarktWechsel();return}
  CH=null;chartLade()}
async function kTvStellen(){const b=$("kTvBtn");b.disabled=true;b.textContent="Stelle um …";
  const x=await j("/tv-symbol",{symbol:CH&&CH.sym||$("kMarkt").value});b.disabled=false;kMsg(x);CH=null;chartLade();kLade()}
