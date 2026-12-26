/* ---------- Design "Profi" (nur PC-Oberflaeche): fasst Knoepfe der Werkzeugleiste in zwei Menues zusammen.
   Die Knoepfe werden nur umgehaengt (gleiche Elemente, gleiche Funktion) und beim Wechsel des Designs zurueckgestellt. ---------- */
/* Vorlagen (Standard / Option 2 / Option 3) im Orderfeld: in "Profi" erst nach einem Klick sichtbar */
(function(){
const box=document.getElementById("kPre");if(!box)return;
const k=document.createElement("button");k.type="button";k.className="knopf pfVor";k.textContent="Vorlagen \u25be";k.setAttribute("aria-expanded","false");
k.onclick=()=>{const auf=box.classList.toggle("auf");k.textContent="Vorlagen "+(auf?"\u25b4":"\u25be");k.setAttribute("aria-expanded",String(auf))};
box.before(k);
})();
(function(){
const TB=document.querySelector(".kctb");if(!TB)return;
const GRUPPEN=[["Anzeige",["kSessBtn","kWolkBtn","kPiepBtn","kTonSetBtn","kZonBtn","kZ4Btn","kKfBtn","kLvBtn","kFrBtn"]],
  ["Strategie",["kIndBtn","kAlmaBtn","kDalBtn"]]];
let offen=[];   // gebaute Menues: {knopf, menue, umgehaengt:[{el,marke}]}
const zu=ausser=>offen.forEach(g=>{if(g!==ausser){g.menue.style.display="none";g.knopf.setAttribute("aria-expanded","false")}});
function bauen(){
  if(offen.length)return;
  GRUPPEN.forEach(([name,ids])=>{
    const els=[];ids.forEach(id=>{let e=document.getElementById(id);if(!e)return;const p=e.parentElement;if(p&&p.classList.contains("kgrp")&&p!==TB)e=p;if(!els.includes(e)&&TB.contains(e))els.push(e)});
    if(!els.length)return;
    const knopf=document.createElement("button");knopf.type="button";knopf.className="knopf pfKnopf";knopf.style.cssText="padding:2px 10px;font-size:.8rem";knopf.textContent=name+" \u25be";knopf.setAttribute("aria-expanded","false");
    els[0].before(knopf);
    const menue=document.createElement("div");menue.className="pfMenu";menue.style.display="none";document.body.appendChild(menue);
    const g={knopf,menue,umgehaengt:els.map(el=>{const marke=document.createComment("profi");el.before(marke);menue.appendChild(el);return{el,marke}})};
    knopf.onclick=ev=>{ev.stopPropagation();const auf=menue.style.display==="none";zu(g);menue.style.display=auf?"grid":"none";knopf.setAttribute("aria-expanded",String(auf));
      if(auf){const r=knopf.getBoundingClientRect();menue.style.left=Math.max(8,Math.min(r.left,innerWidth-menue.offsetWidth-8))+"px";menue.style.top=(r.bottom+6)+"px";menue.style.maxHeight=Math.max(160,innerHeight-r.bottom-14)+"px"}};
    offen.push(g)});
}
function abbauen(){offen.forEach(g=>{g.umgehaengt.forEach(({el,marke})=>marke.replaceWith(el));g.knopf.remove();g.menue.remove()});offen=[]}
const pruefen=()=>document.documentElement.getAttribute("data-theme")==="profi"?bauen():abbauen();
document.addEventListener("click",ev=>{if(!offen.some(g=>g.menue.contains(ev.target)))zu()});
document.addEventListener("keydown",ev=>{if(ev.key==="Escape")zu()});
new MutationObserver(pruefen).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
pruefen();
})();
/* Profi: Kopfzeile aufgeraeumt. Zeitebenen-Kacheln, Design, Neustart und Beenden erst nach Klick auf "Mehr" */
(()=>{const chips=document.querySelector("header .chips");if(!chips)return;
  [document.getElementById("themeBtn"),...chips.querySelectorAll('button[onclick^="buero("]')].forEach(e=>e&&e.classList.add("pfKopf"));
  const h=document.getElementById("hStr");if(h)h.classList.add("pfKopf");
  const b=document.createElement("button");b.type="button";b.id="pfMehrBtn";b.className="knopf";b.textContent="Mehr ▾";b.title="Zeitebenen, Design, Neustart und Beenden ein- oder ausblenden";chips.appendChild(b);
  b.onclick=()=>{const auf=document.documentElement.classList.toggle("pfMehr");b.textContent=auf?"Mehr ▴":"Mehr ▾";setTimeout(()=>window.dispatchEvent(new Event("resize")),60)}})();
