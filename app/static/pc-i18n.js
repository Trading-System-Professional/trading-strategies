/* Sprachen am PC (Quelltexte sind Deutsch). Nur ganze Textstuecke werden uebersetzt; Zahlen stehen im Schluessel als {}.
   Die Zeilen stehen in pc-i18n-1.js, pc-i18n-2.js ... Werte, mit denen das Programm rechnet, bleiben unveraendert. */
(function(){"use strict";
const LANGS=[["de","Deutsch"],["en","English"],["ru","Русский"],["es","Español"],["zh","中文"],["ar","العربية"],["fr","Français"],["tr","Türkçe"],["it","Italiano"],["pt","Português"],["ro","Română"],["pl","Polski"]];
const IX=LANGS.map(x=>x[0]),ROWS=window.PC_ROWS=window.PC_ROWS||[],ATTR=["title","placeholder","aria-label"];
let L="de";try{L=localStorage.getItem("pcLang")||"de"}catch(e){}if(!IX.includes(L))L="de";
const NUM=/\d+(?:[.,:]\d+)*/g,norm=s=>s.replace(/\s+/g," ").trim();
let MAP=null,PRE=[],MAPl="";
function bauen(){const i=IX.indexOf(L);MAP=new Map();PRE=[];ROWS.forEach(r=>{if(!r[i])return;if(r[0].endsWith("…")&&r[0].length>14)PRE.push([r[0].slice(0,-1),r[i]]);else MAP.set(r[0],r[i])});MAPl=L}
function tr(s){if(L==="de"||typeof s!=="string"||!s)return s;if(MAPl!==L)bauen();const t=norm(s);if(!t)return s;
  let v=MAP.get(t);
  if(v===undefined){const z=[];const k=t.replace(NUM,m=>{z.push(m);return"{}"});v=MAP.get(k);if(v===undefined){const p=PRE.find(x=>k.startsWith(x[0]));if(p)v=p[1]}
    if(v===undefined){if(!t.includes(" · "))return s;const teile=t.split(" · "),neu=teile.map(tr);return neu.some((x,i)=>x!==teile[i])?s.match(/^\s*/)[0]+neu.join(" · ")+s.match(/\s*$/)[0]:s}let n=0;v=v.replace(/\{\}/g,()=>z[n++]??"")}
  return s.match(/^\s*/)[0]+v+s.match(/\s*$/)[0]}
const REC=new WeakMap();
function text(n){const p=n.parentNode;if(!p||p.nodeName==="SCRIPT"||p.nodeName==="STYLE"||p.nodeName==="TEXTAREA")return;
  let r=REC.get(n);if(!r||n.nodeValue!==r.t)r={o:n.nodeValue};
  /* Auswahlfelder ohne value: der deutsche Text IST der Wert und muss es bleiben */
  if(p.nodeName==="OPTION"&&!p.hasAttribute("value"))p.setAttribute("value",norm(r.o));
  r.t=tr(r.o);REC.set(n,r);if(n.nodeValue!==r.t)n.nodeValue=r.t}
function attr(el,a){if(!el.hasAttribute(a))return;const k="__o_"+a,cur=el.getAttribute(a);let r=el[k];if(!r||cur!==r.t)r={o:cur};r.t=tr(r.o);el[k]=r;if(cur!==r.t)el.setAttribute(a,r.t)}
function alles(n){if(n.nodeType===3)text(n);else if(n.nodeType===1&&n.nodeName!=="SCRIPT"&&n.nodeName!=="STYLE"){ATTR.forEach(a=>attr(n,a));n.childNodes.forEach(alles)}}
const mo=new MutationObserver(ms=>{ms.forEach(m=>{if(m.type==="characterData")text(m.target);else if(m.type==="attributes")attr(m.target,m.attributeName);else m.addedNodes.forEach(alles)});mo.takeRecords()});
function anw(){document.documentElement.lang=L}
function wahl(){const s=document.getElementById("sSprache");if(!s)return;s.innerHTML=LANGS.map(x=>'<option value="'+x[0]+'">'+x[1]+"</option>").join("");s.value=L}
function start(){wahl();anw();if(L!=="de")alles(document.body);mo.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR})}
const oc=window.confirm.bind(window),oa=window.alert.bind(window);window.confirm=m=>oc(tr(m));window.alert=m=>oa(tr(m));
/* Beschriftungen, die direkt in den Chart gezeichnet werden */
const CV=window.CanvasRenderingContext2D&&CanvasRenderingContext2D.prototype;
if(CV)["fillText","strokeText","measureText"].forEach(m=>{const o=CV[m];CV[m]=function(s,...a){return o.call(this,L==="de"?s:tr(String(s)),...a)}});
window.PCT=tr;
window.PCORIG=el=>{let s="";const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){const r=REC.get(n);s+=r&&r.t===n.nodeValue?r.o:n.nodeValue}return s};
window.PCLANG={list:LANGS,get:()=>L,set(c){if(!IX.includes(c))return;L=c;try{localStorage.setItem("pcLang",c)}catch(e){}anw();alles(document.body);mo.takeRecords();window.dispatchEvent(new Event("pclang"))}};
if(document.body)start();else document.addEventListener("DOMContentLoaded",start);
})();
