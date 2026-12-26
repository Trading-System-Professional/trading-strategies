/* Take-Profit-Stufen am PC (wie am Handy): bis 5 Stufen je Position, Ticks + Prozent der Ausgangsmenge, dazu eine Regel nach Stufe 1 */
const KST_MAX=5;
let KST={n:3,t:[],p:[],voll:0,nach:{modus:"keine",ticks:100}};
try{Object.assign(KST,JSON.parse(localStorage.getItem("kStufen")||"{}"))}catch(e){}
let KST_TPVOR=false;
function kStSpeichern(){try{localStorage.setItem("kStufen",JSON.stringify(KST))}catch(e){}}
function kStFuell(st,basis){const n=Math.max(1,Math.min(KST_MAX,+st.n||1));st.n=n;st.t=Array.isArray(st.t)?st.t:[];st.p=Array.isArray(st.p)?st.p:[];st.nach=st.nach||{modus:"keine",ticks:100};
  const b=basis>0?basis:500,dp=Math.max(5,Math.floor(70/n/5)*5);for(let i=0;i<n;i++){if(!(st.t[i]>0)){st.t[i]=Math.max(1,Math.round(b*(i+1)/n));if(i>0&&st.t[i]<=st.t[i-1])st.t[i]=st.t[i-1]+Math.max(1,Math.round(b/n))}if(!(st.p[i]>0))st.p[i]=dp}return st}
function kStVoll(st,bisher){if(!st.voll)return;let z=bisher||0;for(let i=0;i<st.n-1;i++)z+=+st.p[i]||0;st.p[st.n-1]=Math.max(0,100-z)}   // "Alles aufteilen": die letzte Stufe bekommt automatisch den Rest
/* gemeinsamer Aufbau der Stufen-Zeilen; praefix trennt Order-Formular ("kSt") und Positions-Dialog ("kSp") */
function kStHtml(st,pre,fix,bisher){kStVoll(st,bisher);const sum=bisher+st.p.slice(0,st.n).reduce((a,v)=>a+(+v||0),0),rest=100-sum;
  let h='<div class="zeile"><span>Anzahl der Stufen</span><select id="'+pre+'N" onchange="kStAnz(\''+pre+'\')">'+[1,2,3,4,5].filter(n=>n<=KST_MAX-fix).map(n=>'<option value="'+n+'"'+(st.n===n?" selected":"")+'>'+n+'</option>').join("")+'</select></div>';
  for(let i=0;i<st.n;i++)h+='<div class="kstz"><b>TP '+(i+1)+'</b><span class="kstE"><input type="number" id="'+pre+'T'+i+'" min="1" step="1" value="'+st.t[i]+'" oninput="kStLies(\''+pre+'\')"><em>Ticks</em><input type="number" id="'+pre+'P'+i+'" min="1" max="100" step="5" value="'+st.p[i]+'" '+(st.voll&&i===st.n-1?"readonly ":"")+'oninput="kStLies(\''+pre+'\')"><em>%</em></span><small class="kstX" id="'+pre+'X'+i+'">&nbsp;</small></div>';
  h+='<div class="klein" id="'+pre+'Rest" style="margin:2px 0 6px;text-align:right"></div>';
  h+='<div class="zeile"><span>Rest der Position</span><select id="'+pre+'V" onchange="kStLies(\''+pre+'\');kStBau(\''+pre+'\')"><option value="0"'+(st.voll?"":" selected")+'>Läuft weiter</option><option value="1"'+(st.voll?" selected":"")+'>Alles aufteilen (100 %)</option></select></div>';
  h+='<div class="zeile"><span>Nach TP 1</span><select id="'+pre+'M" onchange="kStLies(\''+pre+'\');kStBau(\''+pre+'\')">'+[["keine","Nichts"],["be","Stop auf Break-Even"],["trail","Trailing-Stop"]].map(a=>'<option value="'+a[0]+'"'+(st.nach.modus===a[0]?" selected":"")+'>'+a[1]+'</option>').join("")+'</select></div>';
  if(st.nach.modus==="trail")h+='<div class="zeile"><span>Trailing-Abstand</span><span><input type="number" id="'+pre+'K" min="1" step="1" value="'+st.nach.ticks+'" style="width:5.5em" oninput="kStLies(\''+pre+'\')"> Ticks</span></div>';
  return h}
function kStZust(pre){return pre==="kSt"?KST:KSP}
function kStLies(pre){const st=kStZust(pre);if(!st)return;for(let i=0;i<st.n;i++){const t=parseFloat($(pre+"T"+i)&&$(pre+"T"+i).value),p=parseFloat($(pre+"P"+i)&&$(pre+"P"+i).value);if(t>0)st.t[i]=t;if(p>0)st.p[i]=p}
  const v=$(pre+"V");if(v&&v.value!=="")st.voll=+v.value;kStVoll(st,pre==="kSp"?KSP.bisher:0);{const l=$(pre+"P"+(st.n-1));if(l&&st.voll)l.value=st.p[st.n-1]}const m=$(pre+"M");if(m&&m.value)st.nach.modus=m.value;const k=$(pre+"K");if(k&&parseFloat(k.value)>0)st.nach.ticks=parseFloat(k.value);if(pre==="kSt")kStSpeichern();kStPreise(pre)}
function kStAnz(pre){const st=kStZust(pre);st.n=+$(pre+"N").value;kStFuell(st,pre==="kSt"?parseFloat($("kTpT").value):500);kStBau(pre)}
function kStBau(pre){const box=$(pre==="kSt"?"kStBox":"kSpBox");if(!box)return;const st=kStZust(pre);
  if(pre==="kSt")kStFuell(st,parseFloat($("kTpT").value)||500);box.innerHTML=kStHtml(st,pre,pre==="kSp"?KSP.fix:0,pre==="kSp"?KSP.bisher:0);kStPreise(pre);kStAusr(pre);
  if(!box.kstRO&&window.ResizeObserver){box.kstRO=new ResizeObserver(()=>kStAusr(pre));box.kstRO.observe(box)}}
/* "Anzahl der Stufen" steht genau ueber den Prozent-Feldern von TP 1, 2, 3 */
function kStAusr(pre){const n=$(pre+"N"),p=$(pre+"P0");if(!n||!p||!p.offsetWidth)return;
  n.parentElement.style.justifyContent="flex-start";n.style.marginLeft="0px";n.style.width=p.offsetWidth+"px";
  const z=p.getBoundingClientRect().width/p.offsetWidth||1;   // das Orderfeld ist oft verkleinert (zoom), darum umrechnen
  n.style.marginLeft=Math.max(0,(p.getBoundingClientRect().left-n.getBoundingClientRect().left)/z)+"px"}
function kStPreise(pre){const st=kStZust(pre);if(!st)return;const m=KD&&KD.markt;if(!m)return;
  const ref=pre==="kSt"?kRef():(KSP&&KSP.einstieg),d=pre==="kSt"?(KS.seite==="buy"?1:-1):(KSP&&KSP.d||1),u=pre==="kSt"?(parseFloat($("kUnits").value)||0):(KSP&&KSP.einheiten0||0),mult=m.mult||1,tick=pre==="kSp"?KSP.tick:m.tick,w=KD.konto&&KD.konto.waehrung||"";
  for(let i=0;i<st.n;i++){const e=$(pre+"X"+i);if(!e)continue;const gew=tick*mult*u*st.t[i]*(st.p[i]/100);e.textContent=(ref?kPx(ref+d*st.t[i]*tick)+" · ":"")+"+"+kMoney(gew)+" "+w}
  const sum=(pre==="kSp"?KSP.bisher:0)+st.p.slice(0,st.n).reduce((a,v)=>a+(+v||0),0),rest=100-sum,r=$(pre+"Rest");if(r){const leer=st.voll&&st.p[st.n-1]<=0;r.textContent=rest<0?"Zusammen mehr als 100 % – bitte kürzen.":st.voll?(leer?"Die anderen Stufen ergeben schon 100 % – die letzte Stufe bekommt nichts.":"Alle 100 % werden verteilt, die letzte Stufe schließt den Rest."):"Rest "+rest+" % läuft ohne Ziel weiter";r.style.color=rest<0||leer?"var(--rot,#ef4444)":""}}
/* Schalter im Order-Formular */
function kStUm(){const an=$("kStOn").checked,zeile=$("kTpOn").closest(".zeile"),box=$("kStBox");
  if(an){KST_TPVOR=$("kTpOn").checked;$("kTpOn").checked=false;zeile.style.display="none";$("kTpG").style.display="none";box.style.display="block";kStBau("kSt")}
  else{zeile.style.display="";$("kTpOn").checked=KST_TPVOR;box.style.display="none"}
  document.body.classList.toggle("kstufen",an);   // Stufen an: Verkaufen/Kaufen-Knoepfe werden flacher, mehr Platz fuer die Stufen
  if(!KST_AUTO)try{if(kStProfi())localStorage.setItem("kStProfiAus",an?0:1);else localStorage.setItem("kStAn",an?1:0)}catch(e){}if(typeof kPassen==="function")setTimeout(kPassen,50);if(typeof kRechne==="function")kRechne()}
/* Daten fuer die Order: gibt {stufen,nach} oder {fehler} zurueck */
function kStDaten(ref,d,tick){const st=KST;kStFuell(st,parseFloat($("kTpT").value)||500);kStLies("kSt");const sum=st.p.slice(0,st.n).reduce((a,v)=>a+(+v||0),0);kStVoll(st,0);if(sum>100||(st.voll&&st.p[st.n-1]<=0))return{fehler:"Die Prozent der Stufen ergeben mehr als 100 %."};
  return{stufen:st.t.slice(0,st.n).map((t,i)=>({preis:+(ref+d*t*tick).toFixed(6),pz:st.p[i]})),nach:st.nach}}
/* Stufen einer offenen Position aendern (Dialog) */
let KSP=null;
function kStPos(id){const p=KD.positionen.find(x=>x.id===id);if(!p)return;const tick=p.tick||(KD.markt&&KD.markt.tick)||0.01,erl=(p.stufen||[]).filter(x=>x.ok),offen=(p.stufen||[]).filter(x=>!x.ok);
  KSP={id:id,fix:erl.length,bisher:erl.reduce((a,x)=>a+x.pz,0),einstieg:p.einstieg,d:p.seite==="buy"?1:-1,tick:tick,einheiten0:p.einheiten0||p.einheiten,n:Math.max(1,Math.min(KST_MAX-erl.length,offen.length||1)),t:offen.map(x=>Math.max(1,Math.round(Math.abs(x.preis-p.einstieg)/tick))),p:offen.map(x=>x.pz),nach:Object.assign({modus:"keine",ticks:100},p.nach||{})};
  if(!KSP.nach.ticks)KSP.nach.ticks=100;kStFuell(KSP,500);
  let dl=$("kStDlg");if(!dl){dl=document.createElement("dialog");dl.id="kStDlg";dl.style.cssText="border:1px solid var(--line);border-radius:12px;padding:16px 18px;min-width:26rem;background:var(--card);color:var(--txt)";document.body.appendChild(dl)}
  dl.innerHTML='<div style="font-weight:700;margin-bottom:8px">'+esc(p.name)+' – Take-Profit-Stufen</div>'+(erl.length?'<div class="klein" style="margin-bottom:6px">'+erl.map((x,i)=>"TP "+(i+1)+" ✓ "+x.pz+" % erreicht").join(" · ")+"</div>":"")+'<div id="kSpBox"></div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px"><button class="knopf" onclick="$(\'kStDlg\').close()">Abbrechen</button><button class="knopf gross" onclick="kStPosSpeichern()">Speichern</button></div>';
  kStBau("kSp");try{$("kDlg").close()}catch(e){}dl.showModal()}
async function kStPosSpeichern(){kStLies("kSp");const s=KSP,sum=s.bisher+s.p.slice(0,s.n).reduce((a,v)=>a+(+v||0),0);if(sum>100||(s.voll&&s.p[s.n-1]<=0)){kMsg({ok:false,message:"Die Prozent der Stufen ergeben mehr als 100 %."});return}
  const b={id:s.id,symbol:"",stufen:s.t.slice(0,s.n).map((t,i)=>({preis:+(s.einstieg+s.d*t*s.tick).toFixed(6),pz:s.p[i]})),nach:s.nach};$("kStDlg").close();const x=await j("/konto-stufen",b);kMsg(x);kLade()}
/* Profi: Stufen sind immer an, ausser du schaltest sie selbst ab. In den anderen Designs gilt weiter dein Haken wie zuvor. */
let KST_AUTO=false;
function kStProfi(){return document.documentElement.getAttribute("data-theme")==="profi"}
function kStStand(){try{const e=$("kStOn");if(!e)return;const soll=kStProfi()?localStorage.getItem("kStProfiAus")!=="1":localStorage.getItem("kStAn")==="1";
  if(e.checked!==soll){KST_AUTO=true;try{e.checked=soll;kStUm()}finally{KST_AUTO=false}}}catch(x){console.error(x)}}
setTimeout(()=>{kStStand();new MutationObserver(kStStand).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]})},1500);
