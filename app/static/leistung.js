/* ---------- Leistung: Kennzahlen, Kompass-Score und Gewinn-/Verlustkurve aus dem Verlauf des Demo-Kontos ---------- */
let KLM="kum";function klModus(m){KLM=m;$("klKum").classList.toggle("an",m==="kum");$("klTag").classList.toggle("an",m==="tag");kLeistungZeichnen()}
const klTeam=t=>kTeam(t.quelle)||String(t.quelle||"").indexOf("Golden DAL")>=0;
function kLeistungRechne(nur){const v=((KD&&KD.verlauf)||[]).filter(t=>typeof t.pnl==="number"&&(!nur||nur(t))).slice().sort((a,b)=>a.zeit-b.zeit),n=v.length,start=(KD&&KD.konto&&KD.konto.start)||0;if(!n)return null;
  const gew=v.filter(t=>t.pnl>0),verl=v.filter(t=>t.pnl<0),gw=gew.reduce((a,t)=>a+t.pnl,0),gl=-verl.reduce((a,t)=>a+t.pnl,0),netto=gw-gl,
  wr=gew.length+verl.length?gew.length/(gew.length+verl.length)*100:0,pf=gl>0?gw/gl:(gw>0?Infinity:0),aw=gew.length?gw/gew.length:0,al=verl.length?gl/verl.length:0,ratio=al>0?aw/al:(aw>0?Infinity:0);
  let eq=start,peak=start,dd=0,ddp=0;const kum=[];v.forEach(t=>{eq+=t.pnl;peak=Math.max(peak,eq);const d=peak-eq;if(d>dd)dd=d;if(peak>0&&d/peak*100>ddp)ddp=d/peak*100;kum.push({z:t.zeit,v:eq-start,t:t})});
  const tage={};v.forEach(t=>{const d=t.datum||new Date(t.zeit*1000).toISOString().slice(0,10);tage[d]=(tage[d]||0)+t.pnl});const tl=Object.keys(tage).sort().map(d=>({d:d,v:tage[d]})),gt=tl.filter(x=>x.v>0).length;
  const rf=dd>0?netto/dd:(netto>0?Infinity:0),cl=x=>Math.max(0,Math.min(100,x)),fin=x=>isFinite(x)?x:999;
  const sc=[["Gewinnrate",cl(wr)],["Max. Drawdown",cl(100-ddp*5)],["Konstanz",cl(tl.length?gt/tl.length*100:0)],["Profitfaktor",cl((fin(pf)-0.5)/2.5*100)],["Ø Gewinn/Verlust",cl(fin(ratio)/3*100)],["Erholung",cl(fin(rf)/3*100)]];
  return{n,netto,wr,pf,ratio,gw,gl,gew:gew.length,verl:verl.length,aw,al,dd,ddp,rf,kum,tl,sc,score:Math.round(sc.reduce((a,x)=>a+x[1],0)/sc.length)}}
function svg_w(e){return e.clientWidth||e.getBoundingClientRect().width||700}
let KLR=0;addEventListener("resize",()=>{clearTimeout(KLR);KLR=setTimeout(()=>{try{kLeistungZeichnen()}catch(e){}},250)});
function kLeistungZeichnen(){const el=$("klTiles");if(!el||!KD)return;const m=kLeistungRechne(),w=(KD.konto&&KD.konto.waehrung)||"USD";
  if(!m){el.innerHTML='<div class="klein" style="grid-column:1/-1;padding:6px 0">Noch keine abgeschlossenen Trades. Sobald du Trades schließt, erscheinen hier Kennzahlen und der Kompass-Score.</div>';$("klBars").innerHTML="";$("klLab").innerHTML="";$("klScore").textContent="–";$("klChart").innerHTML="";$("klSub").textContent="";return}
  $("klSub").textContent="· "+m.n+" Trade"+(m.n>1?"s":"")+" · "+m.gew+" Gewinner, "+m.verl+" Verlierer";
  /* jede Kennzahl dreimal: deine Trades, das 12er-Team und beides zusammen */
  const zahl=x=>isFinite(x)?x.toFixed(2).replace(".",","):"∞",G=[["Deine Trades",kLeistungRechne(t=>!klTeam(t))],["12er-Team KI",kLeistungRechne(klTeam)],["Gesamt",m]],
  kachel=(titel,wert,unter,farbe)=>`<div class="kl-t"><small>${titel}</small>`+G.map(([nm,x],i)=>`<div class="kl-z${i===2?" ges":""}"><span>${nm}</span><b${x&&farbe?` style="color:${farbe(x)}"`:""}>${x?wert(x):"–"}</b><span class="kl-s">${x?unter(x):"keine Trades"}</span></div>`).join("")+"</div>";
  el.innerHTML=kachel("Nettogewinn und Verlust",x=>(x.netto>=0?"+":"")+kMoney(x.netto)+" "+w,x=>"Gewinne "+kMoney(x.gw)+" · Verluste −"+kMoney(x.gl),x=>x.netto>=0?"var(--ok)":"var(--rot)")+
    kachel("Gewinnrate",x=>Math.round(x.wr)+" %",x=>x.gew+" von "+(x.gew+x.verl)+" Trades im Plus (ohne Break-Even)")+
    kachel("Profitfaktor",x=>zahl(x.pf),()=>"Gewinne geteilt durch Verluste")+
    kachel("Ø Gewinn zu Verlust",x=>zahl(x.ratio),x=>"Ø Gewinn "+kMoney(x.aw)+" · Ø Verlust "+kMoney(x.al));
  $("klScore").textContent=m.score;
  $("klBars").innerHTML=m.sc.map(x=>`<div class="kl-bar" title="${x[0]}: ${Math.round(x[1])} von 100"><b>${Math.round(x[1])}</b><i style="height:${Math.max(2,x[1]*.78)}%"></i></div>`).join("");
  $("klLab").innerHTML=m.sc.map(x=>`<span>${x[0]}</span>`).join("");
  const svg=$("klChart"),W=Math.max(300,Math.round(svg_w($("klChart")))),H=Math.max(160,Math.round($("klChart").clientHeight||230)),L=58,R=12,T=12,B=26,pts=KLM==="kum"?m.kum.map(k=>({x:k.z,v:k.v,l:new Date(k.z*1000).toLocaleString("de-DE",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})})):m.tl.map(d=>({x:d.d,v:d.v,l:d.d}));
  if(KLM==="kum")pts.unshift({x:pts[0].x-1,v:0,l:"Start"});
  let lo=Math.min(0,...pts.map(p=>p.v)),hi=Math.max(0,...pts.map(p=>p.v));if(hi-lo<1){hi+=1;lo-=1}const pad=(hi-lo)*.08;lo-=pad;hi+=pad;
  const nice=(hi-lo)/4,mag=Math.pow(10,Math.floor(Math.log10(nice))),f=nice/mag,st=(f<1.5?1:f<3?2:f<7?5:10)*mag,Y=v=>T+(hi-v)/(hi-lo)*(H-T-B),k=pts.length;
  const X=i=>KLM==="kum"?L+(k<2?0:i/(k-1))*(W-L-R):L+(i+.5)/k*(W-L-R);
  let g="";for(let v=Math.ceil(lo/st)*st;v<=hi;v+=st){g+=`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" ${Math.abs(v)<st/1e3?'stroke-width="2"':""}/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end" font-size="12" font-family="inherit" fill="var(--mut)">${(Math.round(v)||0).toLocaleString("de-DE")}</text>`}
  let d="";if(KLM==="kum"){const lin=pts.map((p,i)=>`${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join(" "),c=m.netto>=0?"var(--ok)":"var(--rot)";d=`<polygon points="${X(0)},${Y(0)} ${lin} ${X(k-1)},${Y(0)}" fill="${c}" opacity=".16"/><polyline points="${lin}" fill="none" stroke="${c}" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`+pts.map((p,i)=>`<circle cx="${X(i)}" cy="${Y(p.v)}" r="3.2" fill="${c}"><title>${p.l}: ${p.v>=0?"+":""}${kMoney(p.v)} ${w}</title></circle>`).join("")}
  else{const bw=Math.min(40,(W-L-R)/k*.6);d=pts.map((p,i)=>`<rect x="${X(i)-bw/2}" y="${Math.min(Y(0),Y(p.v))}" width="${bw}" height="${Math.max(1.5,Math.abs(Y(p.v)-Y(0)))}" rx="3" fill="${p.v>=0?"var(--ok)":"var(--rot)"}"><title>${p.l}: ${p.v>=0?"+":""}${kMoney(p.v)} ${w}</title></rect>`).join("")}
  let xl="";const step=Math.max(1,Math.ceil(k/7)),eintag=m.tl.length<=1;   // alle Trades am selben Tag: Uhrzeit statt Datum an der Achse
pts.forEach((p,i)=>{if(i%step===0&&p.l!=="Start")xl+=`<text x="${X(i)}" y="${H-8}" text-anchor="middle" font-size="12" font-family="inherit" fill="var(--mut)">${KLM==="kum"?(eintag?new Date(p.x*1000).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}):p.l.slice(0,5)):p.l.slice(5).split("-").reverse().join(".")}</text>`});
  svg.setAttribute("viewBox","0 0 "+W+" "+H);svg.setAttribute("preserveAspectRatio","xMidYMid meet");svg.innerHTML=g+d+xl}

