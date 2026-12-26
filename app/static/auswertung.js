const kZt=ep=>{if(!ep)return"–";const d=new Date(ep*1000);return d.toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"})+" "+d.toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"})};
const kDauer=(a,b)=>{if(!a||!b)return"–";const s=Math.max(0,Math.round(b-a)),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),x=s%60;return d?d+" T "+h+" Std":h?h+" Std "+m+" Min":m?m+" Min "+x+" Sek":x+" Sek"};
const kOT=o=>o==="limit"?"Limit":o==="stop"?"Stop":o==="markt"?"Markt":"";
const kOTb=o=>kOT(o)?`<span class="hk-du" title="So wurde die Position eröffnet: ${kOT(o)}-Order">${kOT(o)}</span>`:"–";
const kTeam=q=>String(q||"").indexOf("Agent")===0;
const kSignal=q=>{const m=/^Agent \((.*)\)$/.exec(String(q||""));return m?m[1]:""};   // welches Signal des 12er-Teams: "VWAP 3 Min", "Golden DAL" ...
const kHerkunft=q=>kTeam(q)||String(q||"").indexOf("Golden DAL")>=0?'<span class="hk-team" title="Diesen Trade hat die 12er-Team KI gemacht">12er-Team KI</span>'+(kSignal(q)?'<span class="hk-signal">'+esc(kSignal(q))+'</span>':""):'<span class="hk-du" title="Diesen Trade hast du selbst gemacht">Du</span>'
function kSumZeichnen(k,gesamt,heute,tag){
  const kZ=v=>v==null?"–":Math.round(Number(v)).toLocaleString("de-DE"),w=k.waehrung,t=tag||{},hv=!!t.verlust_erreicht,hz=!hv&&!!t.ziel_erreicht;   // Tagesverlust bzw. Tagesziel erreicht: Box blinkt den ganzen Tag
  const h=[["Kontostand",Number(k.balance).toLocaleString("de-DE",{maximumFractionDigits:0})+" "+w,""],["Offenes G/V",kZ(k.offen),gn(k.offen)]].map(a=>`<div><small>${a[0]}</small><b class="${a[2]}">${a[1]}</b></div>`).join("")
    +`<div class="heute${hv?" blinkv":hz?" blinkz":""}" style="animation-delay:-@VERSATZ@ms" title="Ergebnis aller heute geschlossenen Trades (ohne offene Positionen). Blinkt rot, wenn der Tagesverlust erreicht wurde, grün, wenn das Tagesziel erreicht wurde. Beträge: ✎ neben dem Tageslimit-Knopf."><small>${hv?"Tagesverlust "+kZ(t.limit)+" erreicht":hz?"🎯 Tagesziel "+kZ(t.ziel)+" erreicht":"Heute "+(heute<0?"Verlust":heute>0?"Gewinn":"G/V")}</small><b class="${gn(heute||0)}">${heute>0?"+":""}${kZ(heute||0)} ${w}</b></div>`;
  const el=$("kSum");if(el.kStand!==h){el.kStand=h;el.innerHTML=h.replace("@VERSATZ@",Date.now()%2400)}   // nur bei neuen Werten neu aufbauen, sonst springt das Feld unter der Maus
}
async function hKontoLaden(){
  if(typeof VIEW!=="undefined"&&VIEW==="konto")return;
  try{const d=await j("/konto?symbol=GC=F");kNeuPruefen(d);if(d&&d.konto&&d.statistik)kSumZeichnen(d.konto,d.statistik.gesamt,d.statistik.heute,d.tag)}catch(e){}
}
setInterval(hKontoLaden,5000);hKontoLaden();
const zKurz=l=>(l||"").replace(" Minuten"," Min").replace(" Minute"," Min").replace(" Stunden"," Std").replace(" Stunde"," Std");
const HS={busy:false,d:null};
async function hStrLaden(){
  if(HS.busy)return;HS.busy=true;
  try{const d=await j("/zeitebenen?symbol=auto&h=10&umschalten=0");if(d&&d.ok!==false&&d.zeitebenen)HS.d=d}catch(e){}
  HS.busy=false;hStrZeichnen()
}
function hStrZeichnen(){
  const el=$("hStr");if(!el)return;const d=(VIEW==="zeit"&&ZD&&ZD.zeitebenen)?ZD:HS.d;
  if(!d||!d.zeitebenen){return}
  el.innerHTML=`<span class="hn" title="${esc(d.name||"")}">${esc((d.name||"").replace(/ \(.*\)/,""))}</span><div class="hk">`+d.zeitebenen.map(e=>{
    const f=e.farbe||e.richtung,w=e.fehler?"–":f==="long"?"Kaufen":f==="short"?"Verkaufen":"Neutral",p=e.prognose,t=zKurz(e.label)+": "+w;
    return `<div class="${esc(f||"")}" title="${esc(t)}">${esc(zKurz(e.label))}<b>${w}</b></div>`}).join("")+"</div>"
}
setInterval(hStrLaden,20000);hStrLaden();
const KK={b:"heute",t:0,d:null,busy:false,sig:"",s:null};
let KAL={y:null,m:null,t:"kal"};
(function(){const d=new Date();KAL.y=d.getFullYear();KAL.m=d.getMonth();try{if(localStorage.getItem("kalT")==="han")KAL.t="han"}catch(e){}})();
function kalMonat(d){KAL.m+=d;if(KAL.m<0){KAL.m=11;KAL.y--}if(KAL.m>11){KAL.m=0;KAL.y++}kKalZeichnen()}
function kalHeute(){const d=new Date();KAL.y=d.getFullYear();KAL.m=d.getMonth();kKalZeichnen()}
function kalTab(t){KAL.t=t;try{localStorage.setItem("kalT",t)}catch(e){}kKalZeichnen();if(t==="han")setTimeout(()=>{try{kKurveZeichnen()}catch(e){}},0)}
function kFeiertag(dt){const y=dt.getFullYear(),m=dt.getMonth(),d=dt.getDate(),ost=(()=>{const a=y%19,b=Math.floor(y/100),c=y%100,dd=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),gg=Math.floor((b-f+1)/3),h=(19*a+b-dd-gg+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,mm=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*mm+114)/31),ta=(h+l-7*mm+114)%31+1;return new Date(y,mo-1,ta)})(),
  rel=n=>{const x=new Date(ost.getFullYear(),ost.getMonth(),ost.getDate()+n);return x.getMonth()===m&&x.getDate()===d},
  nteMo=(wt,n)=>{const e=new Date(y,m,1),off=(wt-e.getDay()+7)%7;return d===1+off+(n-1)*7},letzterMo=()=>{const l=new Date(y,m+1,0),off=(l.getDay()-1+7)%7;return d===l.getDate()-off};
  if(m===0&&d===1)return"Neujahr";if(rel(-2))return"Karfreitag";if(rel(0))return"Ostersonntag";if(rel(1))return"Ostermontag";if(m===4&&d===1)return"Tag der Arbeit";if(rel(39))return"Himmelfahrt";if(rel(49))return"Pfingstsonntag";if(rel(50))return"Pfingstmontag";
  if(m===9&&d===3)return"Tag der Einheit";if(m===11&&d===25)return"1. Weihnachtstag";if(m===11&&d===26)return"2. Weihnachtstag";
  if(m===0&&nteMo(1,3))return"US: MLK Day";if(m===1&&nteMo(1,3))return"US: Presidents Day";if(m===4&&letzterMo())return"US: Memorial Day";if(m===5&&d===19)return"US: Juneteenth";if(m===6&&d===4)return"US: Unabhängigkeitstag";if(m===8&&nteMo(1,1))return"US: Labor Day";if(m===10&&nteMo(4,4))return"US: Thanksgiving";
  return""}   // Feiertage fuer den Kalender: Deutschland und die wichtigsten US-Boersenfeiertage (Gold handelt dann kurz oder gar nicht)
function kKalZeichnen(){const g=$("kalGrid");if(!g)return;const han=KAL.t==="han";$("kalBox").style.display=han?"none":"";$("kkBox").style.display=han?"":"none";$("kalTitel").textContent=han?"Kontoentwicklung":"Kalender";
  document.querySelectorAll("#kalTabs button").forEach(b=>b.classList.toggle("an",b.dataset.t===KAL.t));if(han||!KD||!KD.verlauf)return;
  const MON=["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];$("kalMon").textContent=MON[KAL.m]+" "+KAL.y;
  const sym={USD:"$",EUR:"€",GBP:"£",CHF:"CHF",JPY:"¥"}[(KD.konto&&KD.konto.waehrung)||"USD"]||"";
  const tag={};KD.verlauf.forEach(v=>{if(!v.datum)return;const t=tag[v.datum]||(tag[v.datum]={p:0,n:0});t.p+=Number(v.pnl)||0;t.n++});
  const fmt=v=>(v>=0?"+":"−")+Math.abs(v).toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2})+" "+sym;
  const first=new Date(KAL.y,KAL.m,1),start=new Date(KAL.y,KAL.m,1-((first.getDay()+6)%7));const heute=new Date(),hk=heute.getFullYear()+"-"+String(heute.getMonth()+1).padStart(2,"0")+"-"+String(heute.getDate()).padStart(2,"0");
  const kw=d=>{const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));t.setUTCDate(t.getUTCDate()+4-(t.getUTCDay()||7));const y0=new Date(Date.UTC(t.getUTCFullYear(),0,1));return Math.ceil(((t-y0)/864e5+1)/7)};   // ISO-Kalenderwoche
  let h=["Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag","Sonntag"].map(x=>`<div class="kalH">${x}</div>`).join("")+'<div class="kalH">Kalenderwoche</div>';
  for(let w=0;w<6;w++){let sum=0,tage=0;
    for(let d=0;d<7;d++){const dt=new Date(start.getFullYear(),start.getMonth(),start.getDate()+w*7+d),ink=dt.getMonth()===KAL.m,key=dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0")+"-"+String(dt.getDate()).padStart(2,"0"),t=ink?tag[key]:null;
      if(t){sum+=t.p;tage++}
      const fe=kFeiertag(dt),we=dt.getDay()===0||dt.getDay()===6;h+=`<div class="kalD${ink?"":" aus"}${fe?" fe":we?" we":""}${t?(t.p>=0?" gew":" verl"):""}${key===hk?" heute":""}"${fe?` title="${fe}"`:we?` title="${dt.getDay()===0?"Sonntag":"Samstag"}"`:""}><span>${dt.getDate()}</span>${t?`<b class="${t.p>=0?"g":"r"}">${fmt(t.p)}</b><small>${t.n} Trade${t.n>1?"s":""}</small>`:(fe?`<span class="kalFe">${fe}</span>`:"<span></span>")}</div>`}
    h+=`<div class="kalW"><span>KW ${kw(new Date(start.getFullYear(),start.getMonth(),start.getDate()+w*7))}</span><b class="${sum>0?"g":sum<0?"r":""}">${tage?fmt(sum):"0,00 "+sym}</b><span>${tage} Tage</span></div>`}
  if(g.kalStand!==h){g.kalStand=h;g.innerHTML=h}kInsZeichnen()}   // nur neu aufbauen, wenn sich etwas geaendert hat: sonst blinkt die vergroesserte Zahl unter der Maus
let KI={dm:"pct",pl:"inst"};
function kInsDauerWahl(m){KI.dm=m;kInsZeichnen()}
function kInsPlWahl(t){KI.pl=t;kInsZeichnen()}
function kInsNice(x){if(!(x>0))return 1;const e=Math.pow(10,Math.floor(Math.log10(x))),f=x/e;return(f<=1?1:f<=2?2:f<=5?5:10)*e}
function kInsZeichnen(){const el=$("kalIns");if(!el)return;
  const sy={USD:"$",EUR:"€",GBP:"£",CHF:"CHF",JPY:"¥"}[(KD&&KD.konto&&KD.konto.waehrung)||"USD"]||"";
  const T=((KD&&KD.verlauf)||[]).filter(v=>v&&isFinite(Number(v.pnl))).map(v=>({p:Number(v.pnl),n:v.name||v.sym||"?",s:v.seite,t:Number(v.zeit)||0,a:Number(v.zeit_auf)||0,d:v.datum||""}));
  if(!T.length){el.innerHTML='<div class="klein" style="padding:12px 4px">Noch keine abgeschlossenen Trades für die Trading Insights.</div>';return}
  const eur=v=>(v<0?"−":"")+Math.abs(v).toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2})+" "+sy;
  const usd=v=>(v<0?"-":"")+sy+Math.abs(v).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  const WT=["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"];
  /* --- Wochentage --- */
  const wd=WT.map(()=>({n:0,p:0,days:new Set()}));
  T.forEach(t=>{const dt=t.d?new Date(t.d+"T12:00:00"):new Date(t.t*1000),k=dt.getDay();wd[k].n++;wd[k].p+=t.p;wd[k].days.add(t.d||dt.toDateString())});
  const act=wd.map((w,i)=>[i,w]).filter(x=>x[1].n>0);
  const best=f=>act.reduce((a,b)=>f(b[1])>f(a[1])?b:a),worst=f=>act.reduce((a,b)=>f(b[1])<f(a[1])?b:a);
  const aktiv=best(w=>w.n),prof=best(w=>w.p),wenig=worst(w=>w.p);
  const durchTrades=Math.round(aktiv[1].n/aktiv[1].days.size*10)/10;
  const lg=T.filter(t=>t.s==="buy").length,sh=T.filter(t=>t.s==="sell").length,richt=lg>sh?"Long":sh>lg?"Short":"Long / Short";
  const info=t=>'<i title="'+t+'">i</i>';
  /* --- Drawdown --- */
  const S=[...T].sort((a,b)=>a.t-b.t);let c=0,pk=0;const pts=[[S[0].a||S[0].t,0]];S.forEach(t=>{c+=t.p;pk=Math.max(pk,c);pts.push([t.t,c-pk])});
  const x0=pts[0][0],x1=Math.max(pts[pts.length-1][0],x0+1),mn=Math.min(...pts.map(q=>q[1])),ymin=mn<0?mn*1.08:-1;
  const W=560,H=300,L=70,R=14,Tp=16,Bt=40,X=v=>L+(v-x0)/(x1-x0)*(W-L-R),Y=v=>Tp+(0-v)/(0-ymin)*(H-Tp-Bt);
  const stp=kInsNice(-ymin/4);let g="";for(let v=0;v>=ymin;v-=stp){g+=`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#ffffff14"/><text x="${L-6}" y="${Y(v)+3}" text-anchor="end" font-size="13" fill="#9ca3af">${usd(v).replace(/[.]00$/,"")}</text>`}
  const poly=pts.map(q=>X(q[0]).toFixed(1)+","+Y(q[1]).toFixed(1)).join(" "),area=poly+" "+X(pts[pts.length-1][0]).toFixed(1)+","+Y(0)+" "+X(x0).toFixed(1)+","+Y(0);
  const dl=v=>new Date(v*1000).toLocaleDateString("en-US",{month:"short",day:"numeric"});
  const dd=`<svg viewBox="0 0 ${W} ${H}">${g}<polygon points="${area}" fill="#7f1d1d55"/><polyline points="${poly}" fill="none" style="stroke:var(--rot)" stroke-width="2"/><text x="${L}" y="${H-10}" font-size="13" fill="#9ca3af">${dl(x0)}</text><text x="${W-R}" y="${H-10}" text-anchor="end" font-size="13" fill="#9ca3af">${dl(x1)}</text></svg>`;
  /* --- Daueranalyse --- */
  const B=[[0,15,"under 15s"],[15,45,"15 to 45s"],[45,60,"45s to 1 min"],[60,120,"1min to 2min"],[120,300,"2min to 5min"],[300,600,"5min to 10min"],[600,1800,"10min to 30min"],[1800,3600,"30min to 1hr"],[3600,14400,"1hr to 4hr"],[14400,1e12,"more than 4 hr"]].map(b=>({l:b[2],lo:b[0],hi:b[1],w:0,v:0}));
  const TD=T.filter(t=>t.a&&t.t>=t.a);TD.forEach(t=>{const d=t.t-t.a,b=B.find(b=>d>=b.lo&&d<b.hi);if(t.p>0)b.w++;else if(t.p<0)b.v++});
  const gew=T.filter(t=>t.p>0),ver=T.filter(t=>t.p<0),mean=a=>a.length?a.reduce((x,y)=>x+y.p,0)/a.length:0;
  const dm=TD.length?TD.reduce((x,t)=>x+(t.t-t.a),0)/TD.length:0,fd=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60,z=n=>String(n).padStart(2,"0");return h?h+":"+z(m)+":"+z(r):z(m)+":"+z(r)};
  const N=TD.length||1,pc=KI.dm==="pct";
  const val=b=>pc?[b.w/N*100,b.v/N*100]:(b.w+b.v?[b.w/(b.w+b.v)*100,b.v/(b.w+b.v)*100]:[0,0]);
  const mx=pc?Math.max(50,Math.ceil(Math.max(...B.map(b=>Math.max(...val(b))))/10)*10):100,tk=mx<=50?10:20;
  const U49=!!(window.matchMedia&&matchMedia("(min-aspect-ratio: 9/4)").matches),FS=U49?19:13,DW=560,rh=U49?36:30,DT=10,DL=U49?172:118,DR=14,DH=B.length*rh+DT+(U49?52:42),DX=v=>DL+v/mx*(DW-DL-DR);let dg="";
  for(let v=0;v<=mx;v+=tk)dg+=`<line x1="${DX(v)}" x2="${DX(v)}" y1="${DT}" y2="${DT+B.length*rh}" stroke="#ffffff14"/><text x="${DX(v)}" y="${DT+B.length*rh+(U49?26:18)}" text-anchor="middle" font-size="${FS}" fill="#9ca3af">${v}</text>`;
  B.forEach((b,i)=>{const cy=DT+i*rh+rh/2,[gw,rv]=val(b),both=gw>0&&rv>0;dg+=`<text x="${DL-8}" y="${cy+(U49?6:4)}" text-anchor="end" font-size="${FS}" fill="#d1d5db">${b.l}</text>`;
    if(rv>0)dg+=`<rect x="${DL}" y="${both?cy+1:cy-4}" width="${Math.max(2,DX(rv)-DL)}" height="${both?6:8}" rx="2" fill="#ef4444"/>`;
    if(gw>0)dg+=`<rect x="${DL}" y="${both?cy-7:cy-4}" width="${Math.max(2,DX(gw)-DL)}" height="${both?6:8}" rx="2" fill="#0d9488"/>`});
  const dau=`<svg viewBox="0 0 ${DW} ${DH}">${dg}</svg>`;
  /* --- Gewinn- und Verlustrechnung --- */
  let items=[],neben=KI.pl==="neben";
  if(KI.pl==="tag"){const m={};T.forEach(t=>{const k=t.d||new Date(t.t*1000).toISOString().slice(0,10);m[k]=(m[k]||0)+t.p});items=Object.keys(m).sort().map(k=>({l:k.slice(8,10)+"."+k.slice(5,7)+".",p:m[k]}))}
  else{const m={};T.forEach(t=>{const o=m[t.n]||(m[t.n]={g:0,v:0,p:0});o.p+=t.p;if(t.p>0)o.g+=t.p;else o.v+=t.p});items=Object.keys(m).map(k=>({l:k,p:m[k].p,g:m[k].g,v:m[k].v})).sort((a,b)=>b.p-a.p)}
  const am=Math.max(1,...items.map(o=>neben?Math.max(o.g,-o.v):Math.abs(o.p))),PW=1200,FSP=(()=>{const cw=(document.querySelector("#kInsPl .tiPl")||{}).clientWidth||PW;return window.matchMedia&&matchMedia("(min-aspect-ratio: 9/4)").matches?16:Math.max(6,Math.min(22,12*PW/Math.max(300,cw)))})(),PL=100,PR=40,rowH=items.length<=3?78:46,PH=items.length*rowH+62,PX=v=>PL+(v+am)/(2*am)*(PW-PL-PR),ps=kInsNice(am/3);let pg="";
  const tks=new Set([-am,am,0]);for(let v=ps;v<am-am*0.12;v+=ps){tks.add(v);tks.add(-v)}
  [...tks].sort((a,b)=>a-b).forEach(v=>{pg+=`<line x1="${PX(v)}" x2="${PX(v)}" y1="8" y2="${PH-34}" stroke="#ffffff14"/><text x="${PX(v)}" y="${PH-10}" text-anchor="middle" font-size="${FSP.toFixed(1)}" fill="#9ca3af">${usd(v)}</text>`});
  items.forEach((o,i)=>{const cy=10+i*rowH+rowH/2,bh=Math.min(46,rowH*0.5);pg+=`<text x="${PL-12}" y="${cy+5}" text-anchor="end" font-size="${FSP.toFixed(1)}" fill="#d1d5db">${o.l}</text>`;
    if(neben){if(o.g>0)pg+=`<rect x="${PX(0)}" y="${cy-bh/2}" width="${PX(o.g)-PX(0)}" height="${bh}" fill="#0d9488"/>`;if(o.v<0)pg+=`<rect x="${PX(o.v)}" y="${cy-bh/2}" width="${PX(0)-PX(o.v)}" height="${bh}" fill="#ef4444"/>`}
    else pg+=`<rect x="${Math.min(PX(0),PX(o.p))}" y="${cy-bh/2}" width="${Math.max(2,Math.abs(PX(o.p)-PX(0)))}" height="${bh}" fill="${o.p>=0?"#0d9488":"#ef4444"}"/>`});
  const pl=`<svg viewBox="0 0 ${PW} ${PH}">${pg}</svg>`;
  const tab=(cur,fn,list)=>'<span class="agmod">'+list.map(([k,t])=>`<button class="${k===cur?"an":""}" onclick="${fn}('${k}')">${t}</button>`).join("")+"</span>";
  el.innerHTML=`<div class="tiWrap"><div class="tiSide">Trading Insights</div>
  <div class="tiCards">
   <div class="tiCard"><div class="tiT">Am aktivsten ${info("Wochentag mit den meisten abgeschlossenen Trades. Darunter: durchschnittliche Zahl der Trades an einem solchen Tag.")}</div><div class="tiBig">${WT[aktiv[0]]}</div><div class="tiSub"><b>${String(durchTrades).replace(".",",")}</b><br>Durchschnittliche Transaktionen</div></div>
   <div class="tiCard"><div class="tiT">Am profitabelsten ${info("Wochentag mit dem höchsten Gesamtergebnis (nach Provision).")}</div><div class="tiBig">${WT[prof[0]]}</div><div class="tiBig ${prof[1].p>=0?"g":"r"}" style="margin-top:8px">${eur(prof[1].p)}</div></div>
   <div class="tiCard"><div class="tiT">Am wenigsten profitabel ${info("Wochentag mit dem niedrigsten Gesamtergebnis (nach Provision).")}</div><div class="tiBig">${WT[wenig[0]]}</div><div class="tiBig ${wenig[1].p>=0?"g":"r"}" style="margin-top:8px">${eur(wenig[1].p)}</div></div>
   <div class="tiCard"><div class="tiT">Handelsrichtung ${info("Richtung, in der du häufiger gehandelt hast: Long (Kauf) oder Short (Verkauf). Long: "+lg+" Trades, Short: "+sh+" Trades.")}</div><div class="tiBig">${richt}</div></div>
  </div>
  <div class="tiCard"><div class="tiH">Drawdown-Kurve ${info("Abstand des Ergebnisses zum bisher höchsten Stand nach jedem abgeschlossenen Trade. 0 = neuer Höchststand.")}</div>${dd}</div>
  <div class="tiCard"><div class="tiH">Daueranalyse ${info("Haltedauer jedes Trades von der Eröffnung bis zum Schließen. Balken: Anteil der Trades je Dauer-Gruppe, grün = Gewinn, rot = Verlust.")}</div>
   <div class="tiRow"><span>Durchschnittlicher Gewinn <b class="g">${eur(mean(gew))}</b></span><span>Durchschnittlicher Verlust <b class="r">${eur(mean(ver))}</b></span></div>
   <div class="tiRow"><span>Durchschnittliche Handelsdauer <b>${fd(dm)}</b></span></div>${dau}
   <div class="tiLeg"><span style="--c:#0d9488">Positiver durchschnittlicher Nettogewinn</span><span style="--c:var(--rot)">Negativer durchschnittlicher Nettogewinn</span></div>
   <div class="tiTabs">${tab(KI.dm,"kInsDauerWahl",[["pct","Nach Prozentsatz der Transaktionen"],["rate","Nach Gewinnrate"]])}</div></div>
  </div>`;
  {const p=$("kInsPl");if(p)p.innerHTML=`<div class="tiCard tiPl"><div class="tiTop"><div class="tiH">Gewinn- und Verlustrechnung ${info("Ergebnis nach Provision: je Instrument, je Tag, oder Gewinne (grün) und Verluste (rot) getrennt nebeneinander je Instrument.")}</div>${tab(KI.pl,"kInsPlWahl",[["inst","Von Instrument"],["tag","Nach Tags"],["neben","Neben"]])}</div>${pl}</div>`}}
function kkBereich(b){KK.b=b;KK.t=0;KK.sig="";document.querySelectorAll("#kkBtns button").forEach(x=>x.classList.toggle("an",x.dataset.b===b));kKurveZeichnen()}
async function kKurveZeichnen(){
  if(!$("kKurve2"))return;
  if(!KK.busy&&Date.now()-KK.t>8000){KK.busy=true;KK.t=Date.now();try{const d=await j("/kurve?bereich="+KK.b);if(d&&d.ok)KK.d=d}catch(e){}KK.busy=false}
  kkMalen()
}
const kkZahl=(v,span)=>span>200?Math.round(v).toLocaleString("de-DE"):kMoney(v);
function kkZeit(t,lang){const d=new Date(t*1000);return lang?d.toLocaleDateString("de-DE",{weekday:"short",day:"2-digit",month:"2-digit"})+" "+d.toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}):d.toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"})}
function kkMalen(){
  const d=KK.d,box=$("kkChart"),svg=$("kKurve2");if(!d||!box)return;
  const W=Math.max(240,box.clientWidth),H=Math.max(150,box.clientHeight),P=d.punkte||[],w=d.waehrung||"USD";
  const sig=[KK.b,W,H,P.length,P.length?P[P.length-1].join(","):"",Math.round((d.bis||0)/30)].join("|");
  if(sig===KK.sig)return;KK.sig=sig;
  svg.setAttribute("viewBox","0 0 "+W+" "+H);
  const kopf=(end)=>{const dl=end-d.bezug,pz=d.bezug?dl/d.bezug*100:0,cl=dl>=0?"pos":"neg";
    $("kkWert").textContent=kMoney(end)+" "+w;
    $("kkDelta").className="kk-delta "+cl;$("kkDelta").textContent=(dl>=0?"+":"−")+kMoney(Math.abs(dl))+" ("+(dl>=0?"+":"−")+Math.abs(pz).toFixed(2).replace(".",",")+" %)";
    $("kkSub").textContent=({heute:"seit heute 0 Uhr",woche:"in den letzten 7 Tagen",monat:"in den letzten 30 Tagen",alles:"seit Beginn der Aufzeichnung"})[KK.b]+(d.hoch!=null?" · Hoch "+kMoney(d.hoch)+" · Tief "+kMoney(d.tief):"")};
  if(P.length<2){
    const end=P.length?P[P.length-1][1]:(KD&&KD.konto?KD.konto.balance:d.start||0);
    d.bezug=d.bezug==null?end:d.bezug;kopf(end);
    svg.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle" class="kt" style="font-size:13px">Für diesen Zeitraum gibt es noch zu wenige Punkte. Die Kurve füllt sich, solange das Büro läuft.</text>`;KK.s=null;return}
  const M={l:8,r:66,t:12,b:24},t0=P[0][0],t1=Math.max(P[P.length-1][0],t0+60);
  const vals=P.map(p=>p[1]).concat([d.bezug]);let lo=Math.min(...vals),hi=Math.max(...vals);const pad=(hi-lo)*.14||Math.max(1,hi*.001);lo-=pad;hi+=pad;
  const X=t=>M.l+(t-t0)/(t1-t0)*(W-M.l-M.r),Y=v=>M.t+(1-(v-lo)/(hi-lo))*(H-M.t-M.b);
  const end=P[P.length-1][1],up=end>=d.bezug,col=up?"var(--ok)":"var(--rot)";kopf(end);
  let g="";for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4,y=Y(v);g+=`<line x1="${M.l}" x2="${W-M.r}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" class="kg"/><text x="${W-M.r+6}" y="${(y+4).toFixed(1)}" class="kt">${kkZahl(v,hi-lo)}</text>`}
  const span=t1-t0,steps=[600,1800,3600,7200,10800,21600,43200,86400,172800,604800],st=steps.find(x=>span/x<=6)||604800,off=-new Date().getTimezoneOffset()*60,lang=st>=86400;
  for(let t=Math.ceil((t0+off)/st)*st-off;t<=t1;t+=st){const x=X(t);if(x<M.l+14||x>W-M.r-14)continue;
    g+=`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${M.t}" y2="${H-M.b}" class="kg" style="opacity:.45"/><text x="${x.toFixed(1)}" y="${H-7}" text-anchor="middle" class="kt">${lang?new Date(t*1000).toLocaleDateString("de-DE",{weekday:"short",day:"2-digit",month:"2-digit"}):kkZeit(t,false)}</text>`}
  const pts=P.map(p=>X(p[0]).toFixed(1)+","+Y(p[1]).toFixed(1)),by=Y(d.bezug);
  const id="kkg"+(up?"u":"d");
  svg.innerHTML=`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(${up?"--ok":"--rot"})" stop-opacity=".30"/><stop offset="1" style="stop-color:var(${up?"--ok":"--rot"})" stop-opacity="0"/></linearGradient></defs>`+g+
   `<line x1="${M.l}" x2="${W-M.r}" y1="${by.toFixed(1)}" y2="${by.toFixed(1)}" class="kb"/>`+
   `<path d="M${X(t0).toFixed(1)},${H-M.b} L${pts.join(" L")} L${X(P[P.length-1][0]).toFixed(1)},${H-M.b} Z" fill="url(#${id})"/>`+
   `<polyline points="${pts.join(" ")}" fill="none" style="stroke:${col}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`+
   `<rect x="${W-M.r+1}" y="${(Y(end)-9).toFixed(1)}" width="${M.r-3}" height="18" rx="4" style="fill:${col}"/><text x="${W-M.r+5}" y="${(Y(end)+4).toFixed(1)}" style="fill:#fff;font-size:11px;font-weight:700">${kkZahl(end,hi-lo)}</text>`+
   `<line id="kkHl" y1="${M.t}" y2="${H-M.b}" class="kb" style="display:none;opacity:1"/><circle id="kkHd" r="4.5" style="display:none;fill:${col};stroke:var(--card);stroke-width:2"/>`;
  KK.s={X,Y,P,M,W,H,w}
}
(function(){const box=$("kkChart");if(!box)return;
  box.addEventListener("mousemove",e=>{const s=KK.s;if(!s)return;const r=box.getBoundingClientRect(),mx=(e.clientX-r.left)/r.width*s.W;let bi=0,bd=1e9;
    s.P.forEach((p,i)=>{const dd=Math.abs(s.X(p[0])-mx);if(dd<bd){bd=dd;bi=i}});const p=s.P[bi],x=s.X(p[0]),y=s.Y(p[1]);
    const hl=$("kkHl"),hd=$("kkHd"),tip=$("kkTip");if(!hl)return;hl.setAttribute("x1",x);hl.setAttribute("x2",x);hl.style.display="";hd.setAttribute("cx",x);hd.setAttribute("cy",y);hd.style.display="";
    tip.innerHTML="<b>"+kMoney(p[1])+" "+s.w+"</b><br>"+kkZeit(p[0],true);tip.style.display="block";
    const tw=tip.offsetWidth,lx=Math.min(Math.max(4,x/s.W*r.width-tw/2),r.width-tw-4);tip.style.left=lx+"px";tip.style.top=Math.max(2,y/s.H*r.height-48)+"px"});
  box.addEventListener("mouseleave",()=>{const hl=$("kkHl"),hd=$("kkHd");if(hl)hl.style.display="none";if(hd)hd.style.display="none";$("kkTip").style.display="none"});
  addEventListener("resize",()=>{KK.sig="";kkMalen()})})();
/* Dauer der offenen Positionen laeuft jede Sekunde mit */
setInterval(()=>document.querySelectorAll("#kPos td.kdauer[data-seit]").forEach(td=>{const t=kDauer(+td.dataset.seit,Date.now()/1000);if(td.textContent!==t)td.textContent=t}),1000);
