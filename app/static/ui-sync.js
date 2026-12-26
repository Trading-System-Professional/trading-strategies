/* Anzeige-Einstellungen (Design, Kerzenfarben, 2 Charts ...): Dein Rechner meldet sie dem Programm, die zweite Person uebernimmt sie.
   Was die zweite Person selbst aendert, bleibt bei ihr; unveraenderte Werte folgen weiter deinen. Laeuft vor dem Rest der Seite. */
(function(){
  var AUS=/^(kPlatz|_chef)/;
  function lesen(){try{var x=new XMLHttpRequest();x.open("GET","/ui-einstellungen",false);x.send();return x.status===200?JSON.parse(x.responseText):null}catch(e){return null}}
  var a=lesen();if(!a)return;
  if(a.lokal){
    var letzt="";
    var letztZ="";
    function senden(){try{var w={},z={};for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(AUS.test(k))continue;var v=localStorage.getItem(k);if(v&&v.length>60000)continue;w[k]=v}   // riesige Zwischenspeicher bleiben hier
      ["kLin","kVier"].forEach(function(k){var v=localStorage.getItem(k);if(v!==null)z[k]=v});
      // Zeichnungen immer extra und klein melden (werden in die Datei eingemischt), damit sie nie an den uebrigen Einstellungen scheitern
      var sz=JSON.stringify(z);if(sz!==letztZ){letztZ=sz;fetch("/ui-sichern",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({werte:z,einmischen:true}),keepalive:true}).then(function(r){if(!r.ok){letztZ="";console.warn("Zeichnungen konnten nicht gesichert werden",r.status)}}).catch(function(){letztZ=""})}
      var s=JSON.stringify(w);if(s===letzt)return;letzt=s;
      fetch("/ui-sichern",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({werte:w}),keepalive:true}).then(function(r){if(!r.ok){letzt="";console.warn("Einstellungen konnten nicht gesichert werden",r.status)}}).catch(function(){letzt=""})}catch(e){}}
    function lies(k){try{var v=JSON.parse(localStorage.getItem(k)||"[]");return Array.isArray(v)?v:[]}catch(e){return[]}}
    function ids_vorab(h,id){for(var i=0;i<h.length;i++)if(h[i]&&h[i].id===id)return true;return false}
    function handyHolen(){fetch("/zeichnungen").then(function(r){return r.json()}).then(function(d){
      var h=d.handy||[],ges={},lin=lies("kLin"),vier=lies("kVier"),ids={},ch=false;
      try{ges=JSON.parse(localStorage.getItem("kHandyGes")||"{}")}catch(e){}
      var gel={};(d.geloescht||[]).forEach(function(i){gel[i]=1});
      // auf dem Handy geloeschte Zeichnungen auch hier entfernen
      var vl=lin.length+vier.length;lin=lin.filter(function(q){return!gel[q.id]});vier=vier.filter(function(q){return!gel[q.id]});
      if(lin.length+vier.length!==vl)ch=true;
      Object.keys(ges).forEach(function(id){if(gel[id]){delete ges[id];ch=true}});
      // hier geloeschte Handy-Zeichnungen dem Programm melden (Handy loescht sie dann auch)
      var weg=[];Object.keys(ges).forEach(function(id){if(ids_vorab(h,id)&&!lin.some(function(q){return q.id===id})&&!vier.some(function(q){return q.id===id}))weg.push(id)});
      if(weg.length){weg.forEach(function(id){delete ges[id];gel[id]=1});ch=true;try{fetch("/zeichnungen-loeschen",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ids:weg})})}catch(e){}}
      h.forEach(function(x){if(!x||!x.id||gel[x.id])return;ids[x.id]=1;var s=JSON.stringify(x);if(ges[x.id]===s)return;ges[x.id]=s;ch=true;
        var v=x.form==="vier"||x.form==="kreis",z;
        if(v)z={id:x.id,sym:x.sym,t1:x.t1,t2:x.t2,hi:Math.max(x.p1,x.p2),lo:Math.min(x.p1,x.p2),ext:false,fc:x.fc||x.rc,deck:x.deck==null?20:x.deck,rc:x.rc,form:x.form==="kreis"?"kreis":"",tf:x.tf,hy:1};
        else{z={};Object.keys(x).forEach(function(k){if(k!=="ho")z[k]=x[k]});z.hy=1}
        var ziel=v?vier:lin,i=ziel.findIndex(function(q){return q.id===x.id});if(i<0)ziel.push(z);else ziel[i]=z});
      Object.keys(ges).forEach(function(id){if(!ids[id]){delete ges[id];ch=true;lin=lin.filter(function(q){return q.id!==id});vier=vier.filter(function(q){return q.id!==id})}});
      lin.concat(vier).forEach(function(q){if(ids[q.id]&&!q.hy){q.hy=1;ch=true}});   // schon uebernommene Handy-Zeichnungen nachtraeglich markieren
      if(!ch)return;
      localStorage.setItem("kHandyGes",JSON.stringify(ges));localStorage.setItem("kLin",JSON.stringify(lin));localStorage.setItem("kVier",JSON.stringify(vier));
      try{if(typeof CH!=="undefined"&&CH&&typeof chartZeichnen==="function")chartZeichnen()}catch(e){}
    }).catch(function(){})}
    setTimeout(handyHolen,2500);setInterval(handyHolen,7000);
    setTimeout(senden,3000);setInterval(senden,15000);addEventListener("pagehide",senden);
    return}
  try{
    var vorher={};try{vorher=JSON.parse(localStorage.getItem("_chefWerte")||"{}")}catch(e){}
    var neu={};
    Object.keys(a.werte||{}).forEach(function(k){
      if(AUS.test(k))return;var chef=a.werte[k],mein=localStorage.getItem(k);
      if(mein===null||(k in vorher&&mein===vorher[k])){localStorage.setItem(k,chef)}   // nichts Eigenes: dem Chef folgen
      neu[k]=chef});
    localStorage.setItem("_chefWerte",JSON.stringify(neu))}catch(e){}
})();
