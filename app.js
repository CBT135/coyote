(() => {
  const $ = id => document.getElementById(id);
  const state = {watch:null, marker:null, circle:null, lastLatLng:null, max:0, lastAlert:0, audio:null};
  const map = L.map('map',{zoomControl:false}).setView([46.6,2.4],5);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(map);
  L.control.zoom({position:'bottomright'}).addTo(map);
  const markerIcon = L.divIcon({className:'gps-marker-wrap',html:'<div style="width:18px;height:18px;border:4px solid white;border-radius:50%;background:#f4a62a;box-shadow:0 0 0 7px #f4a62a44"></div>',iconSize:[18,18],iconAnchor:[9,9]});
  function message(text,warning=false){$('notice').textContent=text;$('notice').classList.toggle('warning',warning)}
  function setStatus(active){$('gpsStatus').classList.toggle('active',active);$('gpsStatus').innerHTML=active?'<i></i> GPS actif':'<i></i> GPS arrêté';$('startGps').disabled=active;$('stopGps').disabled=!active}
  function direction(deg){return ['N','NE','E','SE','S','SO','O','NO'][Math.round(deg/45)%8]}
  function beep(){try{if(!state.audio)state.audio=new (window.AudioContext||window.webkitAudioContext)();if(state.audio.state==='suspended')state.audio.resume();const o=state.audio.createOscillator(),g=state.audio.createGain();o.connect(g);g.connect(state.audio.destination);o.frequency.value=880;g.gain.setValueAtTime(.0001,state.audio.currentTime);g.gain.exponentialRampToValueAtTime(.12,state.audio.currentTime+.02);g.gain.exponentialRampToValueAtTime(.0001,state.audio.currentTime+.28);o.start();o.stop(state.audio.currentTime+.3)}catch(e){}}
  function updateSpeed(speed){
    const limit=Math.max(10,Number($('speedLimit').value)||50),kmh=Math.max(0,Math.round(speed||0)),over=kmh>limit;
    $('speed').textContent=kmh;$('speed').style.color=over?'#ff626b':'#f4f7fb';
    state.max=Math.max(state.max,kmh);$('maxSpeed').innerHTML=state.max+' <em>km/h</em>';
    $('limitProgress').style.width=Math.min(100,kmh/200*100)+'%';$('limitProgress').classList.toggle('over',over);
    $('limitCaption').textContent=over?'Dépassement de la limite choisie':`Alerte locale au-dessus de ${limit} km/h`;
    if(over && Date.now()-state.lastAlert>12000){beep();state.lastAlert=Date.now();message('Attention : tu dépasses la limite que tu as définie ('+limit+' km/h).',true)}
    else if(!over && state.watch!==null)message('GPS actif. La vitesse et la position sont calculées par le téléphone.');
  }
  function onPosition(pos){
    const c=pos.coords,latlng=[c.latitude,c.longitude],speed=c.speed==null?0:c.speed*3.6;
    state.lastLatLng=latlng;updateSpeed(speed);
    $('accuracy').textContent='Précision estimée : '+Math.round(c.accuracy)+' m';
    $('accuracyValue').innerHTML=Math.round(c.accuracy)+' <em>m</em>';
    $('altitude').textContent=c.altitude==null?'Altitude —':'Altitude '+Math.round(c.altitude)+' m';
    $('coordinates').textContent='Coordonnées : '+c.latitude.toFixed(5)+', '+c.longitude.toFixed(5);
    if(!state.marker){state.marker=L.marker(latlng,{icon:markerIcon}).addTo(map);state.circle=L.circle(latlng,{radius:c.accuracy,color:'#f4a62a',weight:1,fillOpacity:.08}).addTo(map);map.setView(latlng,16)}
    else{state.marker.setLatLng(latlng);state.circle.setLatLng(latlng).setRadius(c.accuracy)}
    if(c.heading!=null&&Number.isFinite(c.heading)){$('heading').innerHTML=Math.round(c.heading)+' <em>°</em>';$('direction').textContent=direction(c.heading)}
  }
  function onError(err){const msgs={1:'Localisation refusée. Autorise l’accès à la position dans les réglages du navigateur.',2:'Position GPS indisponible. Réessaie à l’extérieur.',3:'Délai GPS dépassé. Réessaie.'};message(msgs[err.code]||'Erreur de géolocalisation.',true);stop()}
  function start(){if(!('geolocation'in navigator)){message('La géolocalisation n’est pas prise en charge par ce navigateur.',true);return}if(state.watch!==null)return;message('Recherche de la position GPS…');setStatus(true);state.watch=navigator.geolocation.watchPosition(onPosition,onError,{enableHighAccuracy:true,maximumAge:1000,timeout:20000})}
  function stop(){if(state.watch!==null)navigator.geolocation.clearWatch(state.watch);state.watch=null;setStatus(false);$('accuracy').textContent='Suivi GPS arrêté';message('GPS arrêté. La géolocalisation ne fonctionne que lorsque cette page est active.')}
  $('startGps').addEventListener('click',start);$('stopGps').addEventListener('click',stop);
  $('recenter').addEventListener('click',()=>{if(state.lastLatLng)map.setView(state.lastLatLng,17);else message('Aucune position GPS disponible.',true)});
  $('speedLimit').addEventListener('change',()=>{const v=Math.max(10,Math.min(200,Number($('speedLimit').value)||50));$('speedLimit').value=v;updateSpeed(Number($('speed').textContent)||0)});
  if('DeviceOrientationEvent'in window){window.addEventListener('deviceorientation',e=>{if(e.webkitCompassHeading!=null){const h=e.webkitCompassHeading;$('heading').innerHTML=Math.round(h)+' <em>°</em>';$('direction').textContent=direction(h)}else if(e.alpha!=null){const h=(360-e.alpha)%360;$('heading').innerHTML=Math.round(h)+' <em>°</em>';$('direction').textContent=direction(h)}},true)}
  if('serviceWorker'in navigator && location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').catch(()=>{}));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)message('Application en arrière-plan : le suivi GPS peut être suspendu par iOS.')}
  );
})();