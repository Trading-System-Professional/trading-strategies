const KBLINK_MS=300000,KBLINK_KLEIN_MS=60000;   // so lange blinkt ein neues grosses Dreieck: 5 Minuten
function kBlinkStart(key,barT,tfS,ms){ms=ms||KBLINK_MS;   // Wann hat das Blinken begonnen? Merkt sich den Start (auch nach F5). Alte Signale blinken nicht.
  let m={};try{m=JSON.parse(localStorage.getItem("kBlinkSeen")||"{}")}catch(e){}
  const jetzt=Date.now();if(m[key]!=null)return m[key];
  const zu=(barT+tfS)*1000,start=zu<=jetzt?zu:jetzt;
  if(jetzt-start>=ms)return null;
  m[key]=start;try{Object.keys(m).forEach(k=>{if(jetzt-m[k]>3600000)delete m[k]});localStorage.setItem("kBlinkSeen",JSON.stringify(m))}catch(e){}
  return start}
function kDalZeichnen(g,Y,X,d,i0,cnt,BWpx){
  const A=CH.bars,tfS=A.length>1?Math.max(1,A[1][0]-A[0][0]):60;KBLINK_AKTIV=false;{const kk=(CH.sym||"")+"|"+tfS;if(kk!==KPIEP_LAST){KPIEP_LAST=kk;KPIEP_START=Date.now()}}   // ab wann wird dieser Markt/Zeitrahmen angezeigt? Aeltere Signale piepen nicht
  const dreieck=(i,idx,buy,w,h,gross,blink)=>{const x=X(i),off=h>11?6:3,y=buy?Y(A[idx][3])+off:Y(A[idx][2])-off,sg=buy?1:-1;
    const an=blink?(Math.floor(Date.now()/450)%2===0):true;   // abwechselnd hell mit Rand und gedimmt
    if(blink){w*=an?1.3:1;h*=an?1.3:1}
    g.save();if(blink&&!an)g.globalAlpha=.3;
    g.fillStyle=buy?"#4CAF50":"#FF5252";g.strokeStyle=blink&&an?"#fff":"rgba(0,0,0,.55)";g.lineWidth=blink&&an?2.5:1;g.beginPath();g.moveTo(x,y);g.lineTo(x-w,y+sg*h);g.lineTo(x+w,y+sg*h);g.closePath();g.fill();if(gross)g.stroke();g.restore();
    KTRI.push({x:x,y:y+sg*h/2,i:i,r:Math.max(11,w+6),buy:buy,txt:"Golden DAL "+(gross?"Aktivierung ":"Kerze ohne Docht ")+(buy?"Long":"Short")})};
  (d.roh||[]).filter(s=>s[0]>=i0&&s[0]<i0+cnt&&(!KNURBAND||kBandPasst(s[0],s[1]==="buy"))).forEach(s=>{   // kleines Dreieck: blinkt 1 Minute, wenn es zur Farbe der Wolke passt
    let bl=false;const t=A[s[0]]&&A[s[0]][0],e9=CH.ind&&CH.ind.e9,e21=CH.ind&&CH.ind.e21;
    if(t&&e9&&e21&&e9[s[0]]!=null&&e21[s[0]]!=null&&(e9[s[0]]>e21[s[0]])===(s[1]==="buy")){const st=kBlinkStart("k|"+(CH.sym||"")+"|"+tfS+"|"+t,t,tfS,KBLINK_KLEIN_MS);if(st!=null&&Date.now()-st<KBLINK_KLEIN_MS){bl=true;KBLINK_AKTIV=true}}
    dreieck(s[0]-i0,s[0],s[1]==="buy",Math.min(6,Math.max(3.5,BWpx/1.7)),9,false,bl)});     // kleine Dreiecke: jede Kerze ohne Docht
  d.sig.filter(s=>s[0]>=i0&&s[0]<i0+cnt&&(!KNURBAND||kBandPasst(s[0],s[1]==="buy"))).forEach(s=>{   // grosses Aktivierungs-Dreieck; ein neues blinkt 5 Minuten lang
    const t=A[s[0]]&&A[s[0]][0];let bl=false;
    if(t){const st=kBlinkStart((CH.sym||"")+"|"+tfS+"|"+t,t,tfS);if(st!=null&&Date.now()-st<KBLINK_MS){bl=true;KBLINK_AKTIV=true;kPiepPruefen((CH.sym||"")+"|"+tfS+"|"+t,s[0],s[1]==="buy")}}
    dreieck(s[0]-i0,s[0],s[1]==="buy",10.5,16,true,bl)});
  kPiepJedes(d,tfS)
}
setInterval(()=>{if(KBLINK_AKTIV&&!document.hidden)chartZeichnen()},450);
/* ---------- Zeitmarke unten an der Zeitachse (beim Anfahren und Anklicken eines Dreiecks) ---------- */
function kZeitMarke(g,C,X,bars,hh,B,pw,T,cw){
  const zt=t=>{const d=new Date(t*1000);return d.toLocaleDateString("de-DE",{weekday:"short"}).replace(".","")+" "+d.toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"})+" · "+d.toLocaleTimeString("de-DE",kPerSek()<60?{hour:"2-digit",minute:"2-digit",second:"2-digit"}:{hour:"2-digit",minute:"2-digit"})+" Uhr"};
  const zeichne=(i,tri,fest)=>{const n=bars.length;if(i<0||!n||i>=n+((CHV&&CHV.FUT)||0))return;const per=n>1?Math.min(...bars.slice(-20).map((b,k,a)=>k?b[0]-a[k-1][0]:1e9)):60,x=X(i),t=i<n?bars[i][0]:bars[n-1][0]+(i-n+1)*per,col=C("--akz");g.save();   // rechts neben der letzten Kerze: Uhrzeit der noch kommenden Kerze
    g.strokeStyle=fest?"rgba(255,255,255,.6)":"rgba(148,163,184,.6)";g.lineWidth=1;g.setLineDash([3,3]);g.beginPath();g.moveTo(Math.round(x)+.5,T);g.lineTo(Math.round(x)+.5,hh-B);g.stroke();g.setLineDash([]);
    g.font="bold 12px ui-sans-serif,system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";const txt=zt(t),w=g.measureText(txt).width+16,bx=Math.min(Math.max(x-w/2,2),cw-w-2),by=hh-B+1,bh=B-3;
    g.fillStyle=col;g.beginPath();if(g.roundRect)g.roundRect(bx,by,w,bh,4);else g.rect(bx,by,w,bh);g.fill();g.fillStyle="#fff";g.fillText(txt,bx+w/2,by+bh/2+.5);
    if(tri){g.strokeStyle="#fff";g.lineWidth=2;g.beginPath();g.arc(tri.x,tri.y,tri.r*.8,0,Math.PI*2);g.stroke();
      const l1=(tri.buy?"▲ ":"▼ ")+tri.txt,l2=txt,w2=Math.max(g.measureText(l1).width,g.measureText(l2).width)+18,h2=40;let tx=Math.min(Math.max(tri.x-w2/2,4),cw-w2-4),ty=tri.buy?tri.y+tri.r+6:tri.y-tri.r-6-h2;ty=Math.min(Math.max(ty,T+2),hh-B-h2-2);
      g.fillStyle="rgba(15,23,42,.95)";g.strokeStyle=tri.buy?"#4CAF50":"#FF5252";g.lineWidth=1.5;g.beginPath();if(g.roundRect)g.roundRect(tx,ty,w2,h2,6);else g.rect(tx,ty,w2,h2);g.fill();g.stroke();
      g.fillStyle="#fff";g.fillText(l1,tx+w2/2,ty+12);g.fillStyle="#cbd5e1";g.fillText(l2,tx+w2/2,ty+29)}
    g.restore()};
  if(chPin){const ip=bars.findIndex(b=>b[0]===chPin.t);if(ip>=0)zeichne(ip,KTRI.find(t=>t.i===ip&&t.txt===chPin.txt)||KTRI.find(t=>t.i===ip),true)}
  if(chHover!=null&&!(chPin&&bars[chHover]&&bars[chHover][0]===chPin.t))zeichne(chHover,chTri,false);
  const tk=Number(CH.tick)>0?Number(CH.tick):0.01,rund=p=>Math.round(Math.round(p/tk)*tk*1e6)/1e6;
  const waage=(yy,preis)=>{const y=Math.round(yy)+.5;g.save();   // Fadenkreuz: waagerechte Linie wie die senkrechte, rechts der Preis
    g.strokeStyle="rgba(148,163,184,.6)";g.lineWidth=1;g.setLineDash([3,3]);g.beginPath();g.moveTo(0,y);g.lineTo(pw,y);g.stroke();g.setLineDash([]);
    g.fillStyle=C("--akz");g.fillRect(pw,y-10,cw-pw,20);g.fillStyle="#fff";g.font="bold 12px ui-sans-serif,system-ui,sans-serif";g.textAlign="left";g.textBaseline="middle";g.fillText(kPx(rund(preis)),pw+6,y);g.restore()};
  if(chMaus&&!AX&&!DR&&CHY&&chMaus.y>=T&&chMaus.y<=hh-B)waage(chMaus.y,kYPreis(chMaus.y));
  if(KFERN&&!chMaus&&chHover==null&&!AX&&!DR&&CHY&&KFERN.sym===CH.sym){   // Maus steht im anderen Chart
    const n=bars.length,t=KFERN.t;let x=null,y=null,seite=0,hoehe=0;
    if(t!=null&&n){const per=K_PER[CH.tf]||60;let i=-1;
      if(t>=bars[n-1][0]+per){if(!(OFF>0))i=n-1+Math.floor((t-bars[n-1][0])/per);else seite=1}else if(t>=bars[0][0]){i=n-1;while(i>0&&bars[i][0]>t)i--}else seite=-1;   // die Kerze, in der diese Uhrzeit liegt
      if(i>=n+((CHV&&CHV.FUT)||0))seite=1;
      if(seite)x=seite<0?12:pw-12;else{zeichne(i,null,false);x=X(i)}}
    if(KFERN.p!=null){const yy=T+(CHY.hi-KFERN.p)/(CHY.hi-CHY.lo)*CHY.ph;hoehe=yy<T?-1:yy>hh-B?1:0;y=Math.max(T+12,Math.min(hh-B-12,yy));
      if(!hoehe)waage(yy,KFERN.p)}
    if(x!=null&&y!=null){g.save();g.lineCap="round";   // das kleine Fadenkreuz wie der Mauszeiger; am Rand, wenn Uhrzeit oder Preis ausserhalb des Ausschnitts liegen
      [["rgba(0,0,0,.75)",4],["#fff",1.8]].forEach(([farbe,dick])=>{g.strokeStyle=farbe;g.lineWidth=dick;g.beginPath();g.moveTo(x-11,y);g.lineTo(x+11,y);g.moveTo(x,y-11);g.lineTo(x,y+11);g.stroke()});
      if(seite||hoehe){const txt=(seite<0?"◀ ":"")+(hoehe<0?"▲ ":hoehe>0?"▼ ":"")+kPx(rund(KFERN.p))+" · "+zt(t)+(seite>0?" ▶":"");g.font="bold 12px ui-sans-serif,system-ui,sans-serif";g.textBaseline="middle";g.textAlign="center";
        const w=g.measureText(txt).width+14,bx=Math.max(2,Math.min(pw-w-2,x-w/2)),by=hoehe>0?y-34:y+14;g.fillStyle=C("--akz");g.fillRect(bx,by,w,20);g.fillStyle="#fff";g.fillText(txt,bx+w/2,by+10.5)}
      g.restore()}}
}

