let agT=null,agT0=0;
async function agRegelKontoLade(){try{const d=await j("/dal-auswertung?bereich=alles"),k=d&&d.konto;if(!k)return;const e=$("agRegelKonto");if(!e)return;const g=v=>Math.round(v).toLocaleString("de-DE"),pl=k.equity-k.start;e.innerHTML="12er-Team KI: <b>"+g(k.equity)+" "+k.waehrung+"</b> (Start "+g(k.start)+", Ergebnis <b class=\""+(pl>=0?"pos":"neg")+"\">"+(pl>0?"+":"")+g(pl)+"</b>, offen "+g(k.offen)+")"}catch(x){}}
setInterval(()=>{const f=$("agPopF");if(f&&f.style.display!=="none")agRegelKontoLade()},4000);
function agPop(e){if(e)e.stopPropagation();const f=$("agPopF");if(f.style.display==="none"){f.style.display="block";const r=$("agZ").getBoundingClientRect();f.style.top=Math.min(r.bottom+6,innerHeight-80)+"px";f.style.left=Math.max(8,Math.min(r.right-f.offsetWidth,innerWidth-f.offsetWidth-8))+"px";agFelder(true);agRegelKontoLade()}else f.style.display="none"}
addEventListener("click",e=>{const f=$("agPopF");if(f&&f.style.display!=="none"&&!f.contains(e.target))f.style.display="none"});
addEventListener("keydown",e=>{if(e.key==="Escape"){$("agPopF").style.display="none";chPin=null;if(KM.a||KM.on)kMessEnde();else chartZeichnen()}});
function agFelder(erzwingen){const t=agT;if(!t)return;const f=$("agPopF"),ae=document.activeElement;if(!erzwingen&&ae&&f.contains(ae))return;
  $("agH").value=t.haupt;$("agI").value=t.intervall;$("agM").value=t.mode;$("agMax").value=t.max_tag;$("agZiel").value=t.tag_ziel;$("agVer").value=t.tag_verlust;$("agZu").checked=!!t.tag_zu;["vwap","wolke","band","scalp","dal"].forEach(k=>{$("agSg_"+k).checked=!!(t.signale&&t.signale[k])});setTimeout(agDalText,0);{const dd=t.dal||{};$("agDal_an").checked=!!dd.an;$("agDal_wolke").checked=dd.wolke!==false;$("agDal_gold").checked=dd.nur_gold!==false;$("agDal_ses").checked=dd.sessions!==false;$("agDal_mehr").checked=dd.mehrere!==false;$("agDal_nur").checked=!!dd.nur;$("agDal_b").checked=!!dd.b_an;$("agDal_bk").value=dd.b_k==null?45:dd.b_k;$("agDal_zonen").value=dd.zonen||"aus";$("agDal_zk").value=dd.zonen_k==null?0:dd.zonen_k;$("agDal_tf").value=dd.tf||"1m";$("agDal_seiten").value=dd.seiten||"beide";$("agDal_stop").value=dd.stop;$("agDal_t1").value=dd.t1;$("agDal_pct1").value=dd.pct1;$("agDal_t2").value=dd.t2;$("agDal_be").value=dd.be;$("agDal_regel").value=dd.regel==="wolken"?"wolken":"dal"}
  const s=KD&&KD.settings;if(s){$("agE").value=s.agent_einheiten;$("agO").value=s.max_open;$("agRp").value=s.risk_pct;$("agSm").value=s.size_mode==="fest"?"fest":"risk";agSmWahl()}
  $("agEh").textContent=KD&&KD.markt?"("+KD.markt.einheit+")":"";document.querySelectorAll(".agW").forEach(x=>x.textContent=KD&&KD.konto?"("+KD.konto.waehrung+")":"");
  $("agLog").innerHTML=(t.verlauf||[]).map(v=>`<div><b>${esc(v.t)}</b> ${esc(v.haupt)} · ${esc(v.text)}</div>`).join("")||"Noch kein Lauf."}
function agSmWahl(){const r=$("agSm").value==="risk";$("agRpZ").style.display=r?"":"none";$("agEZ").style.display=r?"none":"";
  const b=KD&&KD.konto?KD.konto.balance:null,p=parseFloat($("agRp").value);
  $("agSmH").textContent=r?"Aus dem Stop des Teams wird die Menge berechnet: Verlust am Stop ≈ "+(b&&p?kMoney(b*p/100)+" "+KD.konto.waehrung+" ("+p+" % vom Konto)":"Risiko-Betrag")+". Enger Stop = mehr Menge, weiter Stop = weniger.":"Das Team geht immer mit genau dieser Menge hinein, egal wie weit der Stop ist (nur wenn die Margin nicht reicht, weniger)."}
function agText(){const t=agT;if(!t)return;$("agAn").checked=!!t.an;let x;
  if(!t.an)x="aus";else if(t.tag_gestoppt)x="pausiert bis morgen";else if(t.arbeitet)x="arbeitet …";
  else{let r=t.naechster_in;if(r!=null)r=Math.max(0,r-Math.round((Date.now()-agT0)/1000));x=(r!=null?"nächster Lauf in "+Math.floor(r/60)+":"+String(r%60).padStart(2,"0"):"wartet")+" · "+t.laeufe+"/"+t.max_tag+" Läufe"}
  document.querySelectorAll("#agMod button").forEach(b=>b.classList.toggle("an",b.dataset.m===t.mode));
  document.querySelectorAll("#agPb button").forEach(b=>b.classList.toggle("an",b.dataset.p===(t.playbook?"an":"aus")));
  {const c=$("cPbT");if(c)c.textContent=t.playbook?"Playbook an: Das Team kennt deine Regeln":"Playbook aus: Die Agenten urteilen selbst"}
$("agTxt").textContent=x;$("agBar").title=(t.status||"")+(t.an?" · Heute: "+kMoney(t.tag_ergebnis)+" "+(KD&&KD.konto?KD.konto.waehrung:""):"")}
setInterval(agText,1000);
function agWarnZeigen(){
  const el=$("agWarn");if(!el||!KD)return;const w=KD.warnung;
  if(!w){el.style.display="none";el.innerHTML="";return}
  el.style.display="";
  el.innerHTML="⚠ Achtung: Stop-Loss und Take-Profit von "+w.anzahl+" offenen Trade"+(w.anzahl>1?"s/Orders":"")+" ("+esc(w.markt)+") werden gerade <u>nicht geprüft</u>. "+(w.tv?"TradingView zeigt "+esc(w.tv)+". ":"")+"Zeige in TradingView wieder "+esc(w.markt)+" (am besten in einem eigenen zweiten Chart), dann wird alles weiter überwacht."+(w.grund?"<small>"+esc(w.grund)+"</small>":"")}
const kDalTexte={"kein neues Signal":"wartet auf die nächste Aktivierung","gegen die Zone":"letzte Aktivierung nicht gehandelt: Sie passte nicht zur Zone","gegen die Wolke":"letzte Aktivierung nicht gehandelt: Sie passte nicht zur Wolke","keine Wolke":"Wolke nicht lesbar","Position offen":"eine Golden-DAL-Position ist offen, neue Aktivierungen warten","eröffnet":"hat gerade einen Trade eröffnet","Signal zu alt":"letzte Aktivierung war schon zu alt","nur Gold":"pausiert: Der Markt ist nicht Gold","Richtung aus":"letzte Aktivierung hatte eine ausgeschaltete Richtung","keine Daten":"keine Kerzen","kein Kurs":"kein Kurs","kein Markt":"kein Markt","keine Order":"Order nicht möglich (siehe Protokoll)"};
function kDalZeile(){const t=KD&&KD.team,d=t&&t.dal;if(!d||!d.an)return"";const st=!t.an?"eingeschaltet, aber der <b>Team-Schalter ist aus</b>":(kDalTexte[t.dal_status]||(t.dal_status?esc(t.dal_status):"wartet auf die nächste Aktivierung"));
  const z=(d.zonen==="nur"?"nur an Zonen":d.zonen==="sperren"?"Richtung nach Zone":"ohne Zonen")+(d.b_an&&d.zonen!=="aus"?" + Strich/Blase-Signal":"");
  return `<div class="agrow"><span class="agpt" style="background:#d97706">Golden DAL</span><span>${d.nur?"allein aktiv":"zusätzlich zu den Agenten"} · ${z}${d.wolke?" · mit Wolke":" · ohne Wolke"} · ${st}</span></div>`}
function agPosZeigen(){
  agWarnZeigen();
  const el=$("agPosBar");if(!el||!KD)return;
  const ps=(KD.positionen||[]).filter(p=>p.quelle&&String(p.quelle).indexOf("Agent")===0);
  const an=!!(KD.team&&KD.team.an);
  if(!ps.length){
    const lt=(KD.verlauf||[]).find(t=>kTeam(t.quelle));
    const dt=lt&&lt.datum&&lt.datum!==new Date().toLocaleDateString("sv-SE")?lt.datum.slice(8,10)+"."+lt.datum.slice(5,7)+". ":"";
    const last=lt?` · Letzter Trade des Teams: <b class="${lt.seite==="buy"?"pos":"neg"}">${lt.seite==="buy"?"Kauf":"Verkauf"} ${lt.einheiten} × ${esc(lt.name)}</b>, geschlossen ${dt}${esc(lt.uhr)} (${esc(lt.grund)}) <b class="${gn(lt.pnl)}">${lt.pnl>0?"+":""}${kMoney(lt.pnl)} ${KD.konto.waehrung}</b>`:"";
    const dz=kDalZeile();el.className="agpos leer";el.style.display=(an||lt||dz)?"":"none";
    el.innerHTML=(an||lt)?`<div class="agrow"><span class="agpt">12er-Team</span><span>${an?(KD.team.dal&&KD.team.dal.nur?"Die Agenten pausieren (nur Golden DAL)":"hat gerade keinen Trade offen und beobachtet den Markt"):"ist ausgeschaltet"}${last}</span></div>`+dz:dz;return}
  const w=KD.konto.waehrung;el.className="agpos";el.style.display="";
  el.innerHTML=ps.map(p=>{const d=p.seite==="buy"?1:-1,risk=p.sl?d*(p.sl-p.einstieg)*p.einheiten*p.mult:null,gew=p.tp?d*(p.tp-p.einstieg)*p.einheiten*p.mult:null;
    return `<div class="agrow" title="${esc(p.notiz||"")}"><span class="agpt">12er-Team: Trade offen</span><b class="${d>0?"pos":"neg"}">${d>0?"Kauf":"Verkauf"} ${p.einheiten} × ${esc(p.name)}</b><span>Einstieg ${kPx(p.einstieg)}</span><span>Aktuell ${kPx(p.aktuell)}</span><span>Stop ${p.sl?kPx(p.sl)+' <span class="neg">('+kMoney(risk)+' '+w+')</span>':"–"}</span><span>Ziel ${p.tp?kPx(p.tp)+' <span class="pos">(+'+kMoney(gew)+' '+w+')</span>':"–"}</span><b class="${gn(p.pnl)}">G/V ${p.pnl>0?"+":""}${kMoney(p.pnl)} ${w}</b></div>`}).join("")}
function agZeichnen(){if(!KD||!KD.team)return;agT=KD.team;agT0=Date.now();agText();agFelder(false);agPosZeigen()}
async function agSenden(o){const x=await j("/auto-set",o);if(x.team){KD.team=x.team;agZeichnen()}return x}
async function agModus(m){$("agM").value=m;await agSpeichern()}
async function agSchalten(){const an=$("agAn").checked;
  if(an&&agT&&agT.mode==="real"&&!confirm("Echt-Modus: Jeder Lauf kostet Geld (12 Agenten). Höchstens "+agT.max_tag+" Läufe pro Tag, alle "+agT.intervall+" Minuten. Team einschalten?")){$("agAn").checked=false;return}
  const x=await agSenden({an});if(!x.ok){$("agAn").checked=!an;kMsg(x)}kLade()}
async function agPlaybook(v){await agSenden({playbook:v});kLade()}
let KDA={b:"alles",busy:false};
function kDalBereich(b){KDA.b=b;document.querySelectorAll("#kDalBtns button").forEach(x=>x.classList.toggle("an",x.dataset.b===b));kDalLade()}
async function kDalLade(){if(KDA.busy)return;KDA.busy=true;try{const d=await j("/dal-auswertung?bereich="+KDA.b);if(d&&d.ok)kDalMalen(d)}catch(e){}KDA.busy=false}
function kDalMalen(d){
  const w=d.waehrung||"USD",M=v=>(v>0?"+":"")+kMoney(v)+" "+w,u=d.urteil||{},fb={gut:"var(--ok)",knapp:"#eab308",schlecht:"var(--rot)",wenig:"#60a5fa",leer:"#94a3b8"}[u.stufe]||"#94a3b8";
  $("kDalSub").textContent=d.n?"· "+d.n+" Trade"+(d.n>1?"s":""):"";
  const titel={gut:"Lohnt sich bisher: ",knapp:"Noch unklar: ",schlecht:"Lohnt sich bisher nicht: ",wenig:"Noch zu früh für ein Urteil. ",leer:""}[u.stufe]||"";
  $("kDalUrteil").style.borderColor=fb;$("kDalUrteil").innerHTML=(titel?"<b>"+titel+"</b>":"")+esc(u.text||"")+(d.offen&&d.offen.n?` <span class="klein">Gerade offen: ${d.offen.n} Trade${d.offen.n>1?"s":""}, <b class="${gn(d.offen.pnl)}">${M(d.offen.pnl)}</b>.</span>`:"");
  if(!d.n){$("kDalTiles").innerHTML="";$("kDalKurve").innerHTML="";$("kDalTage").textContent="";$("kDalTab").innerHTML='<div class="klein">Sobald die Regel Trades gemacht hat, erscheinen hier die Kennzahlen, die Kurve und die letzten Trades.</div>';return}
  const t=(k,wert,n,cls,tip)=>`<div class="dtile" title="${esc(tip||"")}"><div class="dk">${k}</div><div class="dw ${cls||""}">${wert}</div>${n?`<div class="dn">${n}</div>`:""}</div>`,sd=d.seiten||{};
  const quoteOk=d.noetige_quote!=null?(d.trefferquote>=d.noetige_quote):null;
  $("kDalTiles").innerHTML=[
    t("Trades",d.n,d.gewinner+" Gewinner, "+d.verlierer+" Verlierer"),
    t("Gesamtergebnis",M(d.gesamtergebnis),"",gn(d.gesamtergebnis)),
    t("Ø pro Trade",M(d.pro_trade),"",gn(d.pro_trade),"Erwartungswert: Was ein Trade im Durchschnitt bringt."),
    t("Trefferquote",d.trefferquote.toLocaleString("de-DE")+" %",d.noetige_quote!=null?"nötig: "+d.noetige_quote.toLocaleString("de-DE")+" % "+(quoteOk?"✓":"✗"):"",quoteOk===false?"neg":"","Die Trefferquote, die bei deinem Verhältnis von Gewinn zu Verlust mindestens nötig ist, damit sich die Strategie lohnt."),
    t("Profit-Faktor",d.profitfaktor!=null?d.profitfaktor.toLocaleString("de-DE"):"–","Gewinne geteilt durch Verluste (über 1 = Plus)",d.profitfaktor!=null&&d.profitfaktor<1?"neg":""),
    t("Ø Gewinn / Ø Verlust",kMoney(d.durchschnitt_gewinn)+" / "+kMoney(d.durchschnitt_verlust),w),
    t("Ø Dauer",d.dauer_s!=null?kDauerK(d.dauer_s):"–","von Einstieg bis Ausstieg"),
    t("Größter Rückgang",kMoney(-d.max_rueckgang)+" "+w,"vom höchsten Stand der Kurve","neg"),
    t("Bester / Schlechtester",kMoney(d.bester)+" / "+kMoney(d.schlechtester),w),
    t("Längste Verlustserie",d.verlustserie+" in Folge","Trades hintereinander im Minus"),
    t("Long",(sd.long?sd.long.n:0)+" Trades",sd.long&&sd.long.n?M(sd.long.pnl)+" · "+sd.long.quote+" % Treffer":"",sd.long?gn(sd.long.pnl):""),
    t("Short",(sd.short?sd.short.n:0)+" Trades",sd.short&&sd.short.n?M(sd.short.pnl)+" · "+sd.short.quote+" % Treffer":"",sd.short?gn(sd.short.pnl):""),
    t("Ziel 1 erreicht",d.teilziel+" %","der Trades (dann 75 % geschlossen)")].join("");
  // Kurve
  const K=d.kurve||[],W=600,H=190,pad=16,svg=$("kDalKurve");
  if(K.length){const ys=[0].concat(K.map(p=>p[1])),lo=Math.min(...ys),hi=Math.max(...ys),sp=(hi-lo)||1,x=i=>pad+(K.length>1?i/(K.length-1):.5)*(W-2*pad),y=v=>H-pad-(v-lo)/sp*(H-2*pad),z=y(0);
    const pts=[[x(0),z]].concat(K.map((p,i)=>[x(i),y(p[1])])),pf=pts.map(q=>q[0].toFixed(1)+","+q[1].toFixed(1)).join(" "),col=K[K.length-1][1]>=0?"#22c55e":"#ef4444";
    svg.innerHTML=`<line x1="0" x2="${W}" y1="${z}" y2="${z}" stroke="rgba(148,163,184,.5)" stroke-dasharray="4 4"/><polygon points="${pf} ${x(K.length-1)},${z} ${x(0)},${z}" fill="${col}" fill-opacity=".16"/><polyline points="${pf}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linejoin="round"/>`+
      K.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p[1])}" r="${K.length>40?0:2.6}" fill="${col}"/>`).join("")+
      `<text x="${W-pad}" y="${Math.max(12,Math.min(H-4,y(K[K.length-1][1])-6))}" text-anchor="end" fill="${col}" font-size="13" font-weight="700">${M(K[K.length-1][1])}</text><text x="${pad}" y="12" fill="#94a3b8" font-size="11">0 = Start, jeder Punkt = ein abgeschlossener Trade</text>`}
  $("kDalTage").innerHTML=(d.tage||[]).map(x=>`<span style="display:inline-block;margin:0 10px 2px 0">${x.datum.slice(8,10)+"."+x.datum.slice(5,7)+"."}: ${x.n} Trade${x.n>1?"s":""} <b class="${gn(x.pnl)}">${(x.pnl>0?"+":"")+kMoney(x.pnl)}</b></span>`).join("");
  // Tabelle
  $("kDalTab").innerHTML='<table class="kt"><tr><th>Eröffnet / Geschlossen</th><th>Dauer</th><th>Seite</th><th>Einstieg</th><th>Ausstieg</th><th>Grund</th><th>Ergebnis</th></tr>'+(d.trades||[]).map(r=>`<tr><td style="white-space:nowrap;line-height:1.35"><span class="klein">auf</span> ${kZt(r.zeit_auf)}<br><span class="klein">zu</span> ${kZt(r.zeit)}</td><td style="white-space:nowrap">${kDauer(r.zeit_auf,r.zeit)}</td><td>${r.seite==="buy"?'<b class="pos">Long</b>':'<b class="neg">Short</b>'}</td><td>${kPx(r.einstieg)}</td><td>${r.ausstieg!=null?kPx(r.ausstieg):"–"}</td><td>${esc(r.grund)}${r.teil?'<br><span class="klein">'+(r.hand?"Manueller Teilverkauf":"Ziel 1 erreicht")+'</span>':""}</td><td class="${gn(r.pnl)}">${(r.pnl>0?"+":"")+kMoney(r.pnl)}</td></tr>`).join("")+"</table>"
}
setInterval(()=>{const c=$("kDalCard");if(typeof VIEW!=="undefined"&&VIEW==="konto"&&c&&c.offsetParent)kDalLade()},10000);setTimeout(kDalLade,1500);
function agDalText(){
  const g=id=>$(id),an=g("agDal_an").checked,nur=g("agDal_nur").checked,wolke=g("agDal_wolke").checked,z=g("agDal_zonen").value,k=g("agDal_zk").value,gold=g("agDal_gold").checked,seiten=g("agDal_seiten").value,tf=g("agDal_tf").selectedOptions[0].text;
  const L=[],lang=seiten!=="short",kurz=seiten!=="long",teamAn=!!(agT&&agT.an);
  if(!an){L.push("<b>Golden DAL ist AUS.</b> Das Team handelt keine Dreiecke.")}
  else if(g("agDal_regel").value==="wolken"){
    L.push("<b>Wolken-Regel:</b> "+(gold?"Nur Gold. ":"Jeder Markt. ")+"Ein großes Dreieck im 1-Minuten-Chart wird gehandelt, wenn die Wolke im 15-Minuten- <b>und</b> im 1-Minuten-Chart in dieselbe Richtung zeigt (rot = Short, grün = Long). Stop "+g("agDal_stop").value+" Ticks, kein festes Ziel. Der Trade endet, sobald die 1-Minuten-Wolke die Farbe wechselt. Höchstens ein Trade gleichzeitig.");
  }
  else{
    L.push(nur?"<b>Das Team handelt NUR nach deiner Golden-DAL-Regel.</b> Die zwölf Agenten treffen keine eigenen Trades.":"Das Team handelt nach deiner Golden-DAL-Regel <b>und</b> die zwölf Agenten treffen zusätzlich eigene Entscheidungen.");
    L.push((gold?"Nur Gold":"Jeder Markt")+", "+tf+"-Chart, nur große Aktivierungs-Dreiecke, "+(g("agDal_ses").checked?"nur in den Sessions (2 bis 22 Uhr Berliner Zeit).":"zu jeder Tageszeit, auch nachts."));
    if(z==="aus")L.push("Zonen spielen keine Rolle.");
    else{L.push((lang?'<b class="pos">Long</b> bei einem grünen Dreieck, nachdem der Kurs eine 30-Minuten-<b>Support-Zone</b> berührt hat. ':"")+(kurz?'<b class="neg">Short</b> bei einem roten Dreieck, nachdem der Kurs eine 30-Minuten-<b>Resistance-Zone</b> berührt hat. ':"")+(+k>0?"Die Berührung gilt höchstens "+k+" Kerzen.":"Die Berührung (Docht oder Kerzenkörper reicht) gilt, bis das nächste passende Dreieck gehandelt wurde. Danach braucht es eine neue Berührung."));
      L.push(z==="nur"?"Ohne Zonenberührung gibt es <b>keinen</b> Trade"+(g("agDal_b").checked?", außer das zweite Signal ist erfüllt.":"."):"Ohne Zonenberührung sind beide Richtungen frei.")}
    if(g("agDal_b").checked&&z!=="aus")L.push("<b>Zweites Signal (ohne Zone):</b> Das große Dreieck wird auch gehandelt, wenn in den "+g("agDal_bk").value+" Kerzen davor in der gleichen Richtung ein <b>Strich</b> (100 kreuzt 200), eine <b>Scalp-Blase</b> (grün oder blau) und ein <b>kleines Dreieck</b> da waren.");
    else if(g("agDal_b").checked)L.push("Das zweite Signal ändert hier nichts, weil bei Zonen: Aus ohnehin jede Aktivierung gehandelt wird.")
    L.push(wolke?"EMA-Wolke: zusätzlich nur in Wolkenrichtung (grün = Long, rot = Short).":"Die EMA-Wolke spielt <b>keine</b> Rolle.");
    L.push("Stop "+g("agDal_stop").value+", Ziel 1 "+g("agDal_t1").value+" ("+g("agDal_pct1").value+" % schließen), Ziel 2 "+g("agDal_t2").value+" Ticks, danach Stop auf Einstieg + "+g("agDal_be").value+".");
    L.push(teamAn?"Team-Schalter: <b>an</b>.":'<b class="neg">Team-Schalter ist AUS:</b> so lange wird noch nichts gehandelt.')}
  $("agDalSum").innerHTML=L.map(x=>"<div>"+x+"</div>").join("");
  {const w=g("agDal_regel").value==="wolken",b=$("agRegelBox");if(b){b.classList.toggle("wolken",w);$("agRegelKopf").textContent=w?"★ AKTIVE REGEL: Wolken-Regel":"Aktive Regel: Standard (Golden DAL)"}}
}
async function agSpeichern(){const m=$("agMeld");agDalText();
  const x=await agSenden({haupt:$("agH").value,intervall:$("agI").value,mode:$("agM").value,max_tag:$("agMax").value,agent_einheiten:$("agE").value,size_mode:$("agSm").value,risk_pct:$("agRp").value,max_open:$("agO").value,tag_ziel:$("agZiel").value||0,tag_verlust:$("agVer").value||0,tag_zu:$("agZu").checked,signale:Object.fromEntries(["vwap","wolke","band","scalp","dal"].map(k=>[k,$("agSg_"+k).checked])),dal:{regel:$("agDal_regel").value,an:$("agDal_an").checked,wolke:$("agDal_wolke").checked,nur_gold:$("agDal_gold").checked,sessions:$("agDal_ses").checked,mehrere:$("agDal_mehr").checked,nur:$("agDal_nur").checked,b_an:$("agDal_b").checked,b_k:$("agDal_bk").value,zonen:$("agDal_zonen").value,zonen_k:$("agDal_zk").value,tf:$("agDal_tf").value,seiten:$("agDal_seiten").value,stop:$("agDal_stop").value,t1:$("agDal_t1").value,pct1:$("agDal_pct1").value,t2:$("agDal_t2").value,be:$("agDal_be").value}});
  m.textContent=x.message;m.className="kmeld "+(x.ok?"gut":"fehl");kLade()}
setInterval(()=>{if(VIEW==="konto")kLade()},1000);
poll();setInterval(poll,1500);

/* Meldung + Ton, wenn die Wolken-Regel einen Trade eroeffnet oder beendet (nur im Hauptfenster, nicht im linken Chart) */
let KREG={n:null,o:null};
function kRegelMeld(t){let e=$("kRegelMeld");if(!e){e=document.createElement("div");e.id="kRegelMeld";document.body.appendChild(e)}e.textContent=t;e.style.display="block";clearTimeout(kRegelMeld.t);kRegelMeld.t=setTimeout(()=>{e.style.display="none"},9000);try{if(typeof KPIEP!=="undefined"&&KPIEP&&typeof kPiepKurzTon==="function")kPiepKurzTon(true)}catch(x){}}
async function kRegelWacht(){if(window.KLINKS)return;try{const d=await j("/dal-auswertung?bereich=alles");if(!d||!d.ok)return;const n=d.n||0,o=(d.offen&&d.offen.n)||0;
  if(KREG.n!==null){if(o>KREG.o)kRegelMeld("🔔 Wolken-Regel: neuer Trade eröffnet");else if(n>KREG.n)kRegelMeld("🔔 Wolken-Regel: Trade beendet")}KREG.n=n;KREG.o=o}catch(e){}}
setInterval(kRegelWacht,5000);setTimeout(kRegelWacht,3000);
