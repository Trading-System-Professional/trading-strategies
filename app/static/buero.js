const TEAMS=[["Analysten","Analysten-Team"],["Forschung","Forschungs-Team (Bulle gegen Bär)"],["Handel","Handels-Team"],["Risiko","Risiko-Management"],["Entscheidung","Portfolio-Management"]];
const AG={
"Market Analyst":["Markt-Analyst","Liest Kurse und Indikatoren: Ist der Trend aufwärts, abwärts oder seitwärts?","Wählt passende Indikatoren (Trend, Schwung, Schwankung) und fasst zusammen, wohin der Kurs tendiert."],
"Sentiment Analyst":["Stimmungs-Analyst","Wertet die Stimmung im Netz aus.","Ordnet die Stimmung von sehr negativ bis sehr positiv ein. Extreme Stimmung gilt als Warnzeichen."],
"News Analyst":["News-Analyst","Liest aktuelle Nachrichten und Makro-Meldungen.","Bewertet, ob Meldungen den Kurs eher stützen oder belasten."],
"Fundamentals Analyst":["Fundamental-Analyst","Prüft Bilanzen, Gewinne und Bewertung.","Beurteilt, ob der Preis wirtschaftlich gerechtfertigt ist. Bei Futures und Krypto gibt es dafür kaum Zahlen."],
"Bull Researcher":["Bulle (pro Kauf)","Sammelt alle Argumente FÜR einen Kauf.","Baut den stärksten Fall für steigende Kurse und kontert den Bären."],
"Bear Researcher":["Bär (pro Verkauf)","Sammelt alle Argumente GEGEN einen Kauf.","Zeigt, was schiefgehen kann, und kontert den Bullen."],
"Research Manager":["Forschungs-Leiter","Hört Bulle und Bär an und urteilt.","Wählt eine von fünf Stufen: Kaufen, Eher kaufen, Halten, Eher verkaufen, Verkaufen. Bei unklarer Lage: Halten."],
"Trader":["Trader","Macht aus dem Urteil einen konkreten Vorschlag.","Nennt Richtung, Einstiegspreis, Stop-Loss (Ausstieg bei Verlust) und Größe."],
"Aggressive Analyst":["Risiko: mutig","Prüft den Vorschlag mit hoher Risikobereitschaft.","Zeigt, was man durch zu viel Vorsicht verpasst."],
"Neutral Analyst":["Risiko: neutral","Wägt Chancen und Risiken ausgewogen ab.","Sucht den vernünftigen Mittelweg."],
"Conservative Analyst":["Risiko: vorsichtig","Prüft den Vorschlag aus Sicht des Kapitalschutzes.","Rechnet vor, was im schlimmsten Fall verloren geht."],
"Portfolio Manager":["Portfolio-Manager","Trifft die endgültige Entscheidung.","Entscheidet in fünf Stufen und nennt Zusammenfassung, Kursziel (Ausstieg bei Gewinn) und Zeithorizont."]};
const ORDER=Object.keys(AG),DE={buy:"Kaufen",overweight:"Eher kaufen",hold:"Halten",underweight:"Eher verkaufen",sell:"Verkaufen"};
let SC=null,ST=null,sel="live",selAg=null,offen={};
function fld(t,l){const m=(t||"").match(new RegExp("\\*\\*"+l+"\\*\\*:\\s*(.+)"));return m?m[1].trim():""}
function stimme(n,rep){const v=n==="Research Manager"?fld(rep,"Recommendation"):n==="Trader"?fld(rep,"Action"):n==="Portfolio Manager"?fld(rep,"Rating"):"";return v?(DE[v.toLowerCase()]||v):""}
function klasse(t){t=(t||"").toLowerCase();return /^(kaufen|eher kaufen|buy|overweight)/.test(t)?"buy":/^(verkaufen|eher verkaufen|sell|underweight)/.test(t)?"sell":""}
const zahl=(x,d=2)=>x==null||x===""?"–":Number(x).toLocaleString("de-DE",{maximumFractionDigits:d});
function gruppenZeichnen(){
  if($("gruppen").dataset.fertig||!SC||!SC.gruppen)return;$("gruppen").dataset.fertig="1";
  $("gruppen").innerHTML=Object.keys(SC.gruppen).map(g=>`<label class="haken"><input type="checkbox" class="g" value="${esc(g)}" ${g==="Gold/Silber"?"checked":""}>${esc(g)}</label>`).join("")
}
async function starten(){
  const modus=document.querySelector("input[name=modus]:checked").value;
  const gr=[...document.querySelectorAll(".g:checked")].map(x=>x.value);
  if(!gr.length){$("mS").textContent="Bitte mindestens einen Markt wählen.";$("mS").className="meld fehl";return}
  if(modus==="real"&&!confirm("Echt-Modus: Jeder Kandidat nutzt dein Google-Modell und kostet etwas (meist wenige Cent). Starten?"))return;
  $("mS").textContent="";$("mS").className="meld";sel="live";selAg=null;
  const r=await j("/scan-start",{mode:modus,top:+$("top").value,groups:gr});
  if(!r.ok){$("mS").textContent=r.message;$("mS").className="meld fehl"}poll()
}
async function stoppen(){await j("/scan-stop",{});poll()}
async function poll(){try{SC=await j("/scan")}catch(e){}try{ST=await j("/state")}catch(e){}zeichnen()}
function phase(){
  const p=SC.phase;const s=["Vorfilter","Analyse","Fertig"];
  const a=p==="vorfilter"?0:p==="analyse"?1:p==="fertig"?3:-1;
  $("phase").innerHTML=s.map((x,i)=>`<span class="p ${i<a?"ok":i===a?"an":""}">${x}${i===1&&p==="analyse"&&SC.current?": "+esc(SC.current):""}</span>`).join("→")
}
function zeichnen(){
  if(!SC)return;gruppenZeichnen();zMarktFuellen();const rn=SC.running;
  $("bGo").style.display=rn?"none":"";$("bStopp").style.display=rn?"":"none";
  const c=$("cSt");c.className="chip "+(rn?"warn":"ok");c.lastChild.textContent=rn?(SC.phase==="vorfilter"?"Vorfilter läuft …":"Agenten arbeiten …"):(SC.phase==="fertig"?"Scan fertig":SC.phase==="fehler"?"Fehler":"bereit");
  if(SC.error){$("mS").textContent=SC.error;$("mS").className="meld fehl"}
  phase();tabelle();entZeichnen();rangZeichnen();
  $("log").innerHTML=(SC.log||[]).slice().reverse().map(l=>`<div><span>${esc(l.t)}</span>${esc(l.text)}</div>`).join("")
}
function aktuelleAgenten(){
  const R=SC.results||[];
  if(ST&&ST.running)sel="live";
  else if(sel==="live"&&R.length&&!(SC&&SC.running))sel=R[R.length-1].symbol;
  if(sel!=="live"&&!R.find(r=>r.symbol===sel))sel="live";
  if(sel==="live"&&ST&&ST.agents){return{titel:(ST.running?"Läuft: ":"Letzter Durchgang: ")+(ST.ticker||"–"),list:ORDER.filter(n=>ST.agents[n]&&ST.agents[n].enabled!==false).map(n=>({...ST.agents[n],name:n}))}}
  const r=R.find(x=>x.symbol===sel);
  if(r)return{titel:r.name,list:ORDER.filter(n=>r.agenten[n]).map(n=>({...r.agenten[n],name:n}))};
  return{titel:"",list:[]}
}
function tabelle(){
  const R=SC.results||[],tabs=[];
  if(ST&&ST.agents&&ST.ticker&&(ST.running||!R.length))tabs.push(["live",(ST.running?"Live: ":"Zuletzt: ")+ST.ticker]);R.forEach(r=>tabs.push([r.symbol,r.name]));
  const A=aktuelleAgenten();
  $("tabs").innerHTML=tabs.map(t=>`<button class="tab ${sel===t[0]?"an":""}" onclick="sel='${esc(t[0])}';selAg=null;zeichnen()">${esc(t[1])}</button>`).join("");
  if(!A.list.length){$("tab").innerHTML='<div class="leer">Noch kein Durchgang.</div>';berichtZeichnen(null,A);return}
  const stl={pending:"wartet",in_progress:"arbeitet …",completed:"fertig"};
  const work=A.list.find(a=>a.status==="in_progress");
  const show=(selAg&&A.list.find(a=>a.name===selAg))||work||A.list.find(a=>a.name==="Portfolio Manager"&&a.report)||A.list[A.list.length-1];
  let h="<table>";
  TEAMS.forEach(([t,tn])=>{const L=A.list.filter(a=>a.team===t);if(!L.length)return;
    h+=`<tr class="team"><td colspan="2">${esc(tn)}</td></tr>`;
    L.forEach(a=>{const v=stimme(a.name,a.report),info=AG[a.name]||[a.label];
      h+=`<tr class="ag ${show&&show.name===a.name?"sel":""}" onclick="selAg='${esc(a.name)}';zeichnen()"><td><span class="pt ${esc(a.status)}"></span>${esc(info[0])}${v?`<span class="vote ${klasse(v)}">${esc(v)}</span>`:""}</td><td class="st ${esc(a.status)}">${stl[a.status]||esc(a.status)}</td></tr>`})});
  $("tab").innerHTML=h+"</table>";
  berichtZeichnen(show,A)
}
function berichtZeichnen(a,A){
  if(!a){$("bSub").textContent="";$("bericht").innerHTML='<div class="leer">Noch kein Bericht.</div>';return}
  const info=AG[a.name]||[a.label,"",""];
  $("bSub").textContent=A.titel;
  $("bericht").innerHTML=`<h3>${esc(info[0])}</h3><dl><dt>Aufgabe</dt><dd>${esc(info[1])}</dd><dt>So entscheidet er</dt><dd>${esc(info[2])}</dd>${a.status==="in_progress"&&a.task?`<dt>Gerade</dt><dd>${esc(a.task)}</dd>`:""}</dl>${a.report?`<pre>${fett(a.report)}</pre>`:'<div class="leer">Noch kein Bericht: '+(a.status==="pending"?"er ist noch nicht dran.":"er arbeitet noch.")+"</div>"}`
}
function entZeichnen(){
  const R=SC.results||[];
  if(!R.length){$("ent").innerHTML=SC.running&&SC.phase==="analyse"?'<div class="leer">Die Agenten arbeiten noch am ersten Kandidaten …</div>':'<div class="leer">Noch keine Entscheidung. Starte oben den Scan.</div>';return}
  $("ent").innerHTML=R.map(r=>{
    const e=r.einstieg,s=r.stop,z=r.ziel;let rr="";
    if(e!=null&&s!=null&&z!=null&&e!==s)rr=" · Chance/Risiko "+zahl(Math.abs(z-e)/Math.abs(e-s),1)+" : 1";
    return `<div class="ent ${sel===r.symbol?"aktiv":""}"><div class="kopf"><h3>${esc(r.name)}</h3><span class="badge ${klasse(r.entscheidung)}">${esc(r.entscheidung||"–")}</span><span class="klein">${r.mode==="demo"?"Demo":"Echt"} · ${esc(r.zeit)}${r.kosten&&r.kosten.usd?" · ca. "+zahl(r.kosten.usd,3)+" $":""}</span></div>
    <div class="ebenen"><div class="eb"><small>Einstieg</small><b>${zahl(e,4)}</b></div><div class="eb stop"><small>Aussteigen bei Verlust (Stop)</small><b>${zahl(s,4)}</b></div><div class="eb ziel"><small>Aussteigen bei Gewinn (Ziel)</small><b>${zahl(z,4)}</b></div></div>
    <div class="klein">${r.zeithorizont?"Zeithorizont: "+esc(r.zeithorizont):""}${esc(rr)}${r.groesse?" · Größe: "+esc(r.groesse):""}</div>
    <p class="text">${esc(r.zusammenfassung||r.fehler||"")}</p>
    <button class="knopf" onclick="sel='${esc(r.symbol)}';selAg=null;zeichnen()">Team dazu ansehen</button></div>`}).join("")
}
function rangZeichnen(){
  const L=SC.candidates||[];if(!L.length)return;
  $("rang").innerHTML=L.map(c=>{
    if(c.score<0)return `<div class="rz"><div class="k"><span class="n">${esc(c.name)}</span><span class="klein">keine Daten</span></div></div>`;
    const pick=(SC.picks||[]).includes(c.symbol),r=c.richtung==="long"?"▲ Long":c.richtung==="short"?"▼ Short":"– neutral";
    return `<div class="rz ${pick?"pick":""} ${offen[c.symbol]?"offen":""}" onclick="offen['${esc(c.symbol)}']=!offen['${esc(c.symbol)}'];zeichnen()"><div class="k"><span>${pick?"★":""}</span><span class="n">${esc(c.name)}</span><span class="pf ${c.richtung}">${r}</span><b>${c.score}</b></div><div class="bar"><i style="width:${c.score}%"></i></div><div class="klein">${esc(c.group)} · Kurs ${zahl(c.preis)}</div><ul class="gr">${(c.gruende||[]).map(g=>"<li>"+esc(g)+"</li>").join("")}</ul></div>`}).join("")
}
try{if(localStorage.getItem("zUm")==="0")document.addEventListener("DOMContentLoaded",()=>{$("zUm").checked=false})}catch(e){}
let VIEW="scan",ZD=null,zLaden=false;const VIEW_MS=4000;
function zeigeView(v){VIEW=v;document.body.classList.toggle("zv",v==="zeit");document.body.classList.toggle("kk",v==="konto");$("vA").className=v==="scan"?"an":"";$("vZ").className=v==="zeit"?"an":"";$("vK").className=v==="konto"?"an":"";$("menueText").textContent=({scan:"Agenten-Scan",zeit:"Zeitebenen",konto:"Demo-Konto"})[v];if(v==="zeit"){ladeZ();teamPoll()}if(v==="konto"){kHoehe();kLade();chartLade()}}
function zMarktFuellen(){
  if(!SC||!SC.maerkte||$("zMarkt").dataset.fertig)return;$("zMarkt").dataset.fertig="1";
  $("zMarkt").innerHTML='<option value="auto" selected>Mein TradingView-Chart (automatisch)</option>'+Object.keys(SC.maerkte).map(g=>`<optgroup label="${esc(g)}">`+SC.maerkte[g].map(m=>`<option value="${esc(m.symbol)}">${esc(m.name)}</option>`).join("")+"</optgroup>").join("")
}
async function ladeZ(){
  if(zLaden)return;zMarktFuellen();const sym=$("zMarkt").value||"auto";zLaden=true;
  try{ZD=await j("/zeitebenen?symbol="+encodeURIComponent(sym)+"&h="+$("zH").value+"&umschalten="+($("zUm").checked?1:0))}catch(e){ZD={ok:false,message:"Keine Antwort vom Server."}}
  zLaden=false;zZeichnen()
}
const pk=(x)=>x==null?"–":zahl(x,x>=1000?1:x>=10?2:4);
function zZeichnen(){
  if(!ZD)return;
  if(ZD.ok===false){$("zTab").innerHTML='<div class="leer">'+esc(ZD.message||"Fehler")+"</div>";$("zGes").innerHTML="";return}
  $("zZeit").textContent="Stand "+ZD.zeit+(ZD.tv?"  ·  TradingView verbunden":"  ·  TradingView liefert hier nichts: alles von Yahoo (evtl. 10 Min verzögert)")+(ZD.tvx?"  ·  "+ZD.tvx:"");
  const kurs=(ZD.zeitebenen.find(e=>e.preis)||{}).preis;
  $("zMk").innerHTML=`<b>${esc(ZD.name)}</b>${ZD.auto?` <span class="klein">(aus deinem TradingView-Chart: ${esc(ZD.tv_symbol||"Standard Gold")})</span>`:""} · Kurs ${pk(kurs)}`;
  let h='<table class="ztab"><tr class="team"><td>Zeitebene</td><td>Signal</td><td>Wahrscheinlichkeit</td><td>Typisch bis (selten weiter)</td><td>Stop / Ziel</td></tr>';
  ZD.zeitebenen.slice().reverse().forEach((e,i)=>{
    if(e.fehler){h+=`<tr><td>${esc(e.label)}</td><td colspan="4" class="klein">keine Daten: ${esc(e.fehler)}</td></tr>`;return}
    const p=e.prognose;
    const wk=p?`<div class="wk"><i class="u" style="width:${p.p_hoch}%"></i><i class="d" style="width:${p.p_runter}%"></i></div><span class="klein">▲ <b style="color:var(--ok)">${p.p_hoch} %</b> hoch · ▼ <b style="color:var(--rot)">${p.p_runter} %</b> runter<br>nächste ${p.kerzen} Kerzen (≈ ${esc(p.dauer)})</span>`:'<span class="klein">zu wenig Daten</span>';
    const bis=p?`<span style="color:var(--ok)">▲ ${pk(p.typ_hoch)}</span> <span class="klein">(${pk(p.weit_hoch)})</span><br><span style="color:var(--rot)">▼ ${pk(p.typ_runter)}</span> <span class="klein">(${pk(p.weit_runter)})</span>`:"–";
    h+=`<tr class="${i===4?"gr1":""}"><td><b>${esc(e.label)}</b><span class="zw">${e.gross?"gibt die Richtung vor":"zeigt das Timing"}<br><span style="color:${e.quelle&&e.quelle.indexOf('Trading')===0?'var(--ok)':'var(--warn)'}">${esc(e.quelle||"")}</span></span></td><td><span class="sig ${esc(e.richtung)}">${esc(e.signal)}</span><br><span class="zb"><i style="width:${e.score}%"></i></span> <span class="klein">${e.score}</span></td><td>${wk}</td><td>${bis}</td><td><span style="color:var(--rot)">${pk(e.stop)}</span><br><span style="color:var(--ok)">${pk(e.ziel)}</span></td></tr><tr><td colspan="5" class="klein" style="border-top:0;padding-top:0">${esc((e.gruende||[]).join(" · "))}${p?` · Basis: ${p.stichprobe} ${p.aehnlich?"ähnliche Lagen (gleicher Trend-Zustand)":"Kerzen (zu wenig ähnliche Lagen)"}`:""}</td></tr>`});
  $("zTab").innerHTML=h+"</table>";hStrZeichnen();
  const g=ZD.gesamt;
  const kurz=l=>(l||"").replace(" Minuten"," Min").replace(" Minute"," Min").replace(" Stunden"," Std").replace(" Stunde"," Std");
  $("zGes").innerHTML=`<div class="streifen">${ZD.zeitebenen.map(e=>`<div class="${esc(e.farbe||e.richtung||"")}">${esc(kurz(e.label))}<b>${e.fehler?"–":(e.farbe||e.richtung)==="long"?"Kaufen":(e.farbe||e.richtung)==="short"?"Verkaufen":"Neutral"}</b>${e.prognose?`<small>▲${e.prognose.p_hoch}% ▼${e.prognose.p_runter}%</small>`:""}</div>`).join("")}</div>
  <div class="fazit ${esc(g.plan)}">${esc(g.fazit)}</div>
  <div class="kv"><span>Große Ebenen</span><b>${esc(g.gross_text)}${g.p_hoch_gross!=null?` · ▲ ${g.p_hoch_gross} % / ▼ ${100-g.p_hoch_gross} % (Durchschnitt)`:""}</b><span>Kleine Ebenen</span><b>${esc(g.klein_text)}${g.p_hoch_klein!=null?` · ▲ ${g.p_hoch_klein} % / ▼ ${100-g.p_hoch_klein} % (Durchschnitt)`:""}</b><span>Der Tag (1 Std, 4 Std, 1 Tag)</span><b>${esc(g.tag_text)}</b><span>Zählung</span><b>${g.zaehlung.kaufen} Kaufen · ${g.zaehlung.verkaufen} Verkaufen · ${g.zaehlung.neutral} Neutral</b></div>
  <p class="klein" style="margin-top:14px"><b>So liest du es:</b> "Wahrscheinlichkeit" heißt: In der Vergangenheit ging der Kurs in ähnlicher Lage in den nächsten ${ZD.h} Kerzen so oft hoch oder runter. "Typisch bis" ist die Mitte der Verläufe, in Klammern der Wert, den er nur selten überschritt (in 8 von 10 Fällen nicht weiter).</p>
  <p class="klein">${esc(ZD.hinweis)}</p>`
}
async function teamStart(){
  const mode=document.querySelector("input[name=tm]:checked").value;
  if(mode==="real"&&!confirm("Echt-Modus: Das 12er-Team nutzt dein Google-Modell und kostet etwas (meist wenige Cent). Starten?"))return;
  $("tSt").className="meld";$("tSt").textContent="";
  const r=await j("/team-start",{mode:mode,haupt:$("tHaupt").value});
  if(!r.ok){$("tSt").textContent=r.message;$("tSt").className="meld fehl"}teamPoll()
}
async function teamPoll(){
  let T;try{T=await j("/team")}catch(e){return}
  $("tGo").disabled=!!T.running;
  const ph={daten:"Kerzen werden geholt …",team:"Das Team arbeitet (siehe Reiter Agenten-Scan, Fortschritt) …",fertig:"Fertig.",fehler:"Fehler"};
  if(T.running||T.phase==="fertig"||T.phase==="fehler"){$("tSt").className="meld"+(T.phase==="fehler"?" fehl":"");$("tSt").textContent=(T.phase==="fehler"?T.error:(ph[T.phase]||""))}
  const r=T.result;
  if(!r){$("tRes").innerHTML=T.running?'<div class="leer"><a href="#" onclick="zeigeView(\'scan\');return false">Team bei der Arbeit ansehen</a></div>':"";return}
  const e=r.einstieg,s=r.stop,z=r.ziel;
  $("tRes").innerHTML=`<div class="ent"><div class="kopf"><h3>${esc(r.name)} · ${esc(r.haupt_label)}-Chart</h3><span class="badge ${klasse(r.entscheidung)}">${esc(r.entscheidung||"–")}</span><span class="klein">${r.mode==="demo"?"Demo":"Echt"} · ${esc(r.zeit)}${r.kosten&&r.kosten.usd?" · ca. "+zahl(r.kosten.usd,3)+" $":""}</span></div>
  <div class="ebenen"><div class="eb"><small>Einstieg</small><b>${pk(e)}</b></div><div class="eb stop"><small>Aussteigen bei Verlust (Stop)</small><b>${pk(s)}</b></div><div class="eb ziel"><small>Aussteigen bei Gewinn (Ziel)</small><b>${pk(z)}</b></div></div>
  <div class="klein">${r.zeithorizont?"Zeithorizont: "+esc(r.zeithorizont):""}${r.groesse?" · Größe: "+esc(r.groesse):""}</div><p class="text">${esc(r.zusammenfassung||r.fehler||"")}</p>
  <button class="knopf" onclick="zeigeView('scan')">Berichte der Agenten lesen</button></div>`
}
setInterval(()=>{if(VIEW==="zeit"){ladeZ();teamPoll()}},VIEW_MS);

