(() => {
  const destinations = [
    ['Ayuntamiento · Plaza de España', () => $('plaza').click()],
    ['Parque de los Pueblos de América', () => $('lago7').click()],
    ['Puerto · Paseo del Puerto', () => enter(164,3610,Math.PI)],
    ['Cerro del Toro · Camino', () => enter(1720,-679,0)],
    ['Salobreña', () => enter(-5350,1450,0)],
    ['Playa Granada', () => enter(-2742,4335,Math.PI)],
    ['Santuario de la Virgen de la Cabeza', () => $('templo7').click()],
    ['Mirador del santuario', () => $('vista7').click()],
    ['Skatepark', () => $('skate7').click()],
    ['Playa de Poniente', () => enter(-629,3694,Math.PI)]
  ];
  destinations.push(['Hospital Santa Ana', () => $('santaPie').click()])
  for (const button of document.querySelectorAll('#hcMenu button:not(#hcA)')) {
    destinations.push(['Huerta Carrasco · ' + button.textContent, () => button.click()]);
  }
  destinations.push(
    ['Estadio Escribano Castilla',()=>{enter(1245,284,.49);pitch=.12}],
    ['Cementerio Municipal',()=>{enter(1351,338,.345);pitch=.27}],
    ['Parque Mateo Alemán',()=>{enter(1197,178,0);pitch=.08}],
    ['080 Formación',()=>{enter(-850,3475,.51);pitch=.31}],
    ['Auditorio Juan Carlos Garvayo',()=>{enter(-793,3441,.85);pitch=.17}],
    ['Naves · Mar Mediterráneo',()=>{enter(-982,3321,2.4);pitch=.17}],
    ['Fuente de la Policía Nacional',()=>{enter(424,1441,-2.52);pitch=.16}],
    ['Mercado Municipal · La Tenería',()=>{enter(454,1417,.10);pitch=.15}],
    ['Los Agustinos · Iglesia de la Victoria',()=>{enter(516,1364,3.14);pitch=.33}],
    ['Plaza de la Aurora',()=>{enter(897,1266,.66);pitch=.16}],
    ['Calle Nueva · Santander',()=>{enter(857,1244,1.42);pitch=.2}],
    ['Calle Cuevas · Centro Auditivo',()=>{enter(916,1310,1.12);pitch=.16}],
    ['Lagos · Iglesia',()=> $('lagosPie').click()],
    ['Lagos · Plaza',()=>{enter(8007,-4131,-2.02);pitch=.12}],
    ['Barranco de Lagos · Cortijo',()=>{enter(7416,-3891,-2.94);pitch=.1}],
    ['Lagos · Molinos',()=>enter(8946,-3668,-.81)]
  )
  destinations.push(["McDonald’s · Terraza",()=>{enter(-22,1479,.31);pitch=.14}],["ALDI · Aparcamiento",()=>enter(-29,1477,3.54)],["La Puchilla · Motril",()=>enter(-51,1478,1.98)],["Avenida de Salobreña · Pilar Grau",()=>enter(-8,1393,-2.14)])
  if(location.hash==='#mcdonalds')window.addEventListener('motril-ready',()=>teleport(destinations.length-4),{once:true});
  const vehicles = window.motrilVehicles;
  const maxHealth=1000000,profileKey='motril.profile.v1';
  const items={
    trumpet:{name:'Trompeta',slot:'object',icon:'🎺'},
    fan:{name:'Abanico',slot:'object',icon:'◒'},
    water:{name:'Vaso de agua',slot:'object',icon:'🥛'},
    helmet:{name:'Casco de bicicleta',slot:'clothing',icon:'⛑️'},
    jersey:{name:'Camiseta CF Motril',slot:'clothing',icon:'👕'}
  };
  const numberFormat=new Intl.NumberFormat('es-ES');
  const euros=new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR',maximumFractionDigits:0});
  const skateBoards={classic:{name:'Clásica',xp:0},street:{name:'Street',xp:500},pro:{name:'Pro Motril',xp:1800}};
  const skateChallenges={first:'Primer truco',park:'Combo de 1.200 puntos en el skatepark',street:'Recorrer 500 m',balance:'Manual de 4 segundos',rail:'Primer grind',plaza:'Aterrizar un truco en la Plaza de España',puerto:'Aterrizar un truco en el paseo del Puerto',poniente:'Aterrizar un truco en la playa de Poniente'};
  const bmxBikes={classic:{name:'BMX clásica',xp:0},street:{name:'BMX Street',xp:500},pro:{name:'BMX Pro Motril',xp:1800}};
  const bmxChallenges={first:'Primer truco BMX',park:'Combo BMX de 1.200 puntos en el skatepark',street:'Recorrer 500 m en bicicleta',wheelie:'Caballito o manual de 4 segundos',drift:'Derrape de 2 segundos',rail:'Primer grind BMX',plaza:'Aterrizar un truco BMX en la Plaza de España',puerto:'Aterrizar un truco BMX en el Puerto',poniente:'Aterrizar un truco BMX en Poniente'};
  const motocrossBikes={classic:{name:'Motocross clásica',xp:0},enduro:{name:'Enduro',xp:750},pro:{name:'Motocross Pro',xp:2200}};
  const motocrossChallenges={first:'Primer truco motocross',park:'Combo de 1.500 puntos en el skatepark',street:'Recorrer 500 m en moto',wheelie:'Caballito de 4 segundos',stoppie:'Invertido de 1 segundo',drift:'Derrape de 2 segundos',flip:'Aterrizar un flip',plaza:'Aterrizar un truco en la Plaza de España',puerto:'Aterrizar un truco en el Puerto',poniente:'Aterrizar un truco en Poniente'};
  function newSkate(){return {xp:0,points:0,bestCombo:0,distance:0,falls:0,tricks:{},challenges:[],boards:['classic'],board:'classic'};}
  function normaliseSkate(saved){
    const data=newSkate();if(!saved)return data;
    for(const key of ['xp','points','bestCombo','distance','falls'])if(Number.isFinite(saved[key]))data[key]=Math.max(0,saved[key]);
    if(saved.tricks&&typeof saved.tricks==='object')for(const [name,count] of Object.entries(saved.tricks))if(Number.isSafeInteger(count)&&count>0)data.tricks[name]=count;
    data.challenges=Object.keys(skateChallenges).filter(id=>Array.isArray(saved.challenges)&&saved.challenges.includes(id));
    data.boards=Object.keys(skateBoards).filter(id=>data.xp>=skateBoards[id].xp||(Array.isArray(saved.boards)&&saved.boards.includes(id)));
    data.board=data.boards.includes(saved.board)?saved.board:'classic';return data;
  }
  function newBmx(){const {boards,board,...stats}=newSkate();return {...stats,bikes:['classic'],bike:'classic'};}
  function normaliseBmx(saved){
    const data=newBmx();if(!saved)return data;
    for(const key of ['xp','points','bestCombo','distance','falls'])if(Number.isFinite(saved[key]))data[key]=Math.max(0,saved[key]);
    if(saved.tricks&&typeof saved.tricks==='object')for(const [name,count] of Object.entries(saved.tricks))if(Number.isSafeInteger(count)&&count>0)data.tricks[name]=count;
    data.challenges=Object.keys(bmxChallenges).filter(id=>Array.isArray(saved.challenges)&&saved.challenges.includes(id));
    data.bikes=Object.keys(bmxBikes).filter(id=>data.xp>=bmxBikes[id].xp||(Array.isArray(saved.bikes)&&saved.bikes.includes(id)));
    data.bike=data.bikes.includes(saved.bike)?saved.bike:'classic';return data;
  }
  function newMotocross(){const {boards,board,...stats}=newSkate();return {...stats,motos:['classic'],moto:'classic'};}
  function normaliseMotocross(saved){
    const data=newMotocross();if(!saved)return data;
    for(const key of ['xp','points','bestCombo','distance','falls'])if(Number.isFinite(saved[key]))data[key]=Math.max(0,saved[key]);
    if(saved.tricks&&typeof saved.tricks==='object')for(const [name,count] of Object.entries(saved.tricks))if(Number.isSafeInteger(count)&&count>0)data.tricks[name]=count;
    data.challenges=Object.keys(motocrossChallenges).filter(id=>Array.isArray(saved.challenges)&&saved.challenges.includes(id));
    data.motos=Object.keys(motocrossBikes).filter(id=>data.xp>=motocrossBikes[id].xp||(Array.isArray(saved.motos)&&saved.motos.includes(id)));
    data.moto=data.motos.includes(saved.moto)?saved.moto:'classic';return data;
  }
  function newProfile(){return {version:1,health:maxHealth,money:10000,inventory:{trumpet:1,fan:1,water:1,helmet:1,jersey:1},equipped:{object:'trumpet',clothing:'jersey'},skate:newSkate(),bmx:newBmx(),motocross:newMotocross()};}
  function readProfile(){
    const defaults=newProfile();
    try{
      const saved=JSON.parse(localStorage.getItem(profileKey));
      if(!saved||saved.version!==1)return defaults;
      const inventory=Object.fromEntries(Object.keys(items).map(id=>[id,Number.isSafeInteger(saved.inventory?.[id])?Math.max(0,saved.inventory[id]):defaults.inventory[id]]));
      const equipped={};
      for(const slot of ['object','clothing']){
        const id=saved.equipped?.[slot]===undefined?defaults.equipped[slot]:saved.equipped[slot];
        equipped[slot]=items[id]?.slot===slot&&inventory[id]>0?id:null;
      }
      if(!Object.prototype.hasOwnProperty.call(saved.inventory||{},'trumpet'))equipped.object='trumpet';
      return {version:1,health:Number.isFinite(saved.health)?Math.max(0,Math.min(maxHealth,Math.round(saved.health))):maxHealth,money:Number.isFinite(saved.money)?Math.max(0,Math.round(saved.money)):10000,inventory,equipped,skate:normaliseSkate(saved.skate),bmx:normaliseBmx(saved.bmx),motocross:normaliseMotocross(saved.motocross)};
    }catch{return defaults;}
  }
  let profile=readProfile(),savedLocally=true;
  function persistProfile(){
    try{localStorage.setItem(profileKey,JSON.stringify(profile));savedLocally=true;}catch{savedLocally=false;}
    refreshProfileUI();dirty=true;
  }
  function recordActivity(activity,catalogue,available,challengeList,{points=0,combo=0,distance=0,fall=false,tricks=[],challenges=[]}={}){
    activity.distance+=Math.max(0,distance);activity.points+=Math.max(0,points);activity.xp+=Math.max(0,Math.round(points*.15))+tricks.length*10;activity.bestCombo=Math.max(activity.bestCombo,combo);if(fall)activity.falls++;
    for(const name of tricks)activity.tricks[name]=(activity.tricks[name]||0)+1;
    if(tricks.length)challenges.push('first');if(activity.distance>=500)challenges.push('street');
    for(const id of challenges)if(challengeList[id]&&!activity.challenges.includes(id)){activity.challenges.push(id);activity.xp+=50;}
    for(const [id,model] of Object.entries(catalogue))if(activity.xp>=model.xp&&!available.includes(id))available.push(id);
    persistProfile();
  }
  window.motrilProfile={
    get equipped(){return {...profile.equipped};},
    get health(){return profile.health;},
    get state(){return structuredClone(profile);},
    get skate(){return structuredClone(profile.skate);},
    get bmx(){return structuredClone(profile.bmx);},
    get motocross(){return structuredClone(profile.motocross);},
    skateProgress(event){recordActivity(profile.skate,skateBoards,profile.skate.boards,skateChallenges,event);},
    bmxProgress(event){recordActivity(profile.bmx,bmxBikes,profile.bmx.bikes,bmxChallenges,event);},
    motocrossProgress(event){recordActivity(profile.motocross,motocrossBikes,profile.motocross.motos,motocrossChallenges,event);},
    selectSkateBoard(id){if(profile.skate.boards.includes(id)){profile.skate.board=id;persistProfile();vehicles.updateSkateBoard();}},
    selectBmxBike(id){if(profile.bmx.bikes.includes(id)){profile.bmx.bike=id;persistProfile();vehicles.updateBmxBike();}},
    selectMotocrossBike(id){if(profile.motocross.motos.includes(id)){profile.motocross.moto=id;persistProfile();vehicles.updateMotocrossBike();}},
    damage(amount){if(!Number.isFinite(amount)||amount<=0)return;profile.health=Math.max(0,profile.health-Math.round(amount));persistProfile();},
    recover(){if(profile.health===0){profile.health=maxHealth;persistProfile();}},
    equip(id){const item=items[id];if(!item||!profile.inventory[id])return;profile.equipped[item.slot]=profile.equipped[item.slot]===id?null:id;persistProfile();}
  };
  const vehicleMenu=document.createElement('dialog');
  vehicleMenu.id='vehicleMenu';vehicleMenu.setAttribute('aria-labelledby','vehicleMenuTitle');
  vehicleMenu.innerHTML=`<button type="button" class="vehicleClose" aria-label="Cerrar">×</button>
    <h2 id="vehicleMenuTitle">Menú general</h2>
    <div class="profileStats"><div><small>Vida</small><strong id="menuHealth"></strong><progress id="healthProgress" max="1000000" value="1000000" aria-label="Vida"></progress></div><div><small>Dinero</small><strong id="menuMoney"></strong><span>Saldo disponible</span></div></div>
    <div id="modalEquipSummary" hidden><span id="menuObject"></span><span id="menuClothing"></span></div>
    <div class="profileTabs" role="group" aria-label="Secciones del menú"><button type="button" data-tab="status" aria-pressed="true">Estatus</button><button type="button" data-tab="inventory" aria-pressed="false">Inventario</button><button type="button" data-tab="vehicles" aria-pressed="false">Vehículos</button><button type="button" data-tab="skate" aria-pressed="false">Skate</button><button type="button" data-tab="bmx" aria-pressed="false">BMX</button><button type="button" data-tab="motocross" aria-pressed="false">Moto</button></div>
    <section data-panel="status"><h3>Equipamiento actual</h3><div class="equipmentSlots"><div><small>Objeto en mano</small><strong id="equippedObject"></strong></div><div><small>Ropa</small><strong id="equippedClothing"></strong></div></div><p class="profileSave" id="profileSave" role="status"></p></section>
    <section data-panel="inventory" hidden><h3>Objetos</h3><div id="objectInventory" class="inventoryList"></div><h3>Ropa</h3><div id="clothingInventory" class="inventoryList"></div></section>
    <section data-panel="vehicles" hidden><h3>Aparecer vehículo</h3><p>Elige tu vehículo. Aparecerá cerca, en un espacio libre.</p>
    <button type="button" data-vehicle="car"><span aria-hidden="true">🚗</span><strong>Coche</strong><small>100 km/h</small></button>
    <button type="button" data-vehicle="moto"><span aria-hidden="true">🏍️</span><strong>Moto motocross</strong><small>Saltos y trucos</small></button>
    <button type="button" data-vehicle="bike"><span aria-hidden="true">🚲</span><strong>Bicicleta BMX</strong><small>Trucos y caballitos</small></button>
    <button type="button" data-vehicle="skate"><span aria-hidden="true">🛹</span><strong>Skate</strong><small>Trucos y grinds</small></button>
    <output id="vehicleMenuMessage" aria-live="polite"></output></section>
    <section data-panel="skate" hidden><h3>Progresión de skate</h3><div id="skateStats" class="equipmentSlots"></div><h3>Tablas</h3><div id="skateBoards" class="inventoryList"></div><h3>Desafíos</h3><div id="skateChallenges"></div><h3>Trucos registrados</h3><div id="skateTricks"></div></section><section data-panel="bmx" hidden><h3>Progresión BMX</h3><div id="bmxStats" class="equipmentSlots"></div><h3>Bicicletas</h3><div id="bmxBikes" class="inventoryList"></div><h3>Desafíos</h3><div id="bmxChallenges"></div><h3>Trucos registrados</h3><div id="bmxTricks"></div></section><section data-panel="motocross" hidden><h3>Progresión motocross</h3><div id="motocrossStats" class="equipmentSlots"></div><h3>Motos</h3><div id="motocrossBikes" class="inventoryList"></div><h3>Desafíos</h3><div id="motocrossChallenges"></div><h3>Trucos registrados</h3><div id="motocrossTricks"></div></section>`;
  const garage=vehicleMenu.querySelector('[data-panel="vehicles"]');
  const picker=document.createElement('select');
  picker.id='modeloFlota';picker.setAttribute('aria-label','Modelo del vehículo');
  picker.style.cssText='width:100%;padding:10px;border-radius:8px;background:#172534;color:white;margin:10px 0';
  for(const [title,filter] of [
    ['Deportivos',m=>m.sport&&m.type==='car'],['Motos y bicicletas',m=>m.type!=='car'],
    ['Ciudad',m=>!m.sport&&!m.long&&!m.toy&&m.type==='car'],['Vehículos grandes',m=>m.long],
    ['Colección Kenney',m=>m.toy&&!m.long]]){
    const group=document.createElement('optgroup');group.label=title;
    for(const m of window.flotaMotril.catalog.filter(filter))group.append(new Option(m.label,m.index));
    picker.append(group);
  }
  const summon=document.createElement('button');summon.type='button';summon.dataset.vehicle='catalog';
  summon.style.gridTemplateColumns="1fr";summon.innerHTML='<strong>Traer modelo elegido</strong>';
  const credit=document.createElement('details');credit.style.cssText='margin-top:12px;white-space:pre-line;overflow-wrap:anywhere;font-size:12px';
  credit.innerHTML='<summary>Créditos de los modelos 3D</summary>';credit.append(document.createTextNode(window.motrilCreditos));
  garage.append(picker,summon,credit);
  document.body.append(vehicleMenu);
  // Keep the title, close button and category switcher outside long lists.
  for(const menu of [pick,vehicleMenu]){
    const content=document.createElement('div');
    content.className='menuContent';
    content.tabIndex=0;
    const fixed=menu===pick?'#cancel,small,h2':'.vehicleClose,h2,.profileTabs';
    for(const child of [...menu.children])if(!child.matches(fixed))content.append(child);
    menu.append(content);
    menu.addEventListener('close',()=>content.scrollTop=0);
  }
  const mapFooter=document.querySelector('footer');
  const info=document.createElement('button');
  info.id='mapInfo';info.textContent='Información';info.setAttribute('aria-expanded','false');
  info.onclick=()=>info.setAttribute('aria-expanded',mapFooter.classList.toggle('expanded'));
  mapFooter.prepend(info);
  const profileHud=document.createElement('div');profileHud.id='profileHud';profileHud.innerHTML='<div class="hudVitals"><span id="hudHealth" aria-label="Vida"></span><span id="hudMoney" aria-label="Dinero"></span></div><div class="hudEquipment"><span id="hudObject" title="Objeto equipado"></span><span id="hudClothing" title="Ropa equipada"></span></div>';
  $('light').append(profileHud);
  for(const [id,item] of Object.entries(items)){
    const button=document.createElement('button');button.type='button';button.dataset.item=id;
    button.innerHTML=`<span aria-hidden="true">${item.icon}</span><div><strong>${item.name}</strong><small></small></div><span class="equipAction"></span>`;
    $(item.slot==='object'?'objectInventory':'clothingInventory').append(button);
  }
  function refreshProfileUI(){
    $('menuHealth').textContent=numberFormat.format(profile.health)+' / '+numberFormat.format(maxHealth);
    $('healthProgress').value=profile.health;$('menuMoney').textContent=euros.format(profile.money);
    $('hudHealth').textContent='♥ '+numberFormat.format(profile.health);$('hudMoney').textContent=euros.format(profile.money);
    for(const [slot,id] of [['object','hudObject'],['clothing','hudClothing']]){
      const item=items[profile.equipped[slot]];
      $(id).textContent=item?`${item.icon} ${item.name}`:slot==='object'?'Objeto: vacío':'Ropa: vacía';
      $(id).title=item?.name||'Sin equipar';
    }
    $('equippedObject').textContent=items[profile.equipped.object]?.name||'Sin equipar';
    $('equippedClothing').textContent=items[profile.equipped.clothing]?.name||'Sin equipar';
    $('menuObject').textContent=$('hudObject').textContent;$('menuClothing').textContent=$('hudClothing').textContent;
    $('profileSave').textContent=savedLocally?'Partida guardada en el navegador':'El navegador no permite guardar esta partida.';
    const skate=profile.skate;
    $('skateStats').innerHTML=[['Experiencia',`${numberFormat.format(skate.xp)} XP`],['Puntuación',numberFormat.format(skate.points)],['Mejor combo',numberFormat.format(skate.bestCombo)],['Distancia',`${numberFormat.format(Math.round(skate.distance))} m`],['Caídas',numberFormat.format(skate.falls)],['Trucos',numberFormat.format(Object.values(skate.tricks).reduce((a,b)=>a+b,0))]].map(([label,value])=>`<div><small>${label}</small><strong>${value}</strong></div>`).join('');
    $('skateBoards').innerHTML=Object.entries(skateBoards).map(([id,board])=>`<button type="button" data-board="${id}" ${skate.boards.includes(id)?'':'disabled'} aria-pressed="${skate.board===id}"><span aria-hidden="true">🛹</span><div><strong>${board.name}</strong><small>${board.xp} XP</small></div><span class="equipAction">${skate.board===id?'Equipada':skate.boards.includes(id)?'Elegir':'Bloqueada'}</span></button>`).join('');
    $('skateChallenges').replaceChildren(...Object.entries(skateChallenges).map(([id,label])=>{const row=document.createElement('p');row.textContent=`${skate.challenges.includes(id)?'✓':'○'} ${label}`;return row;}));
    $('skateTricks').replaceChildren(...(Object.keys(skate.tricks).length?Object.entries(skate.tricks).map(([name,count])=>{const row=document.createElement('p');row.textContent=`${name} · ${count}`;return row;}):[document.createTextNode('Todavía no hay trucos registrados.')]));
    const bmx=profile.bmx;
    $('bmxStats').innerHTML=[['Experiencia',`${numberFormat.format(bmx.xp)} XP`],['Puntuación',numberFormat.format(bmx.points)],['Mejor combo',numberFormat.format(bmx.bestCombo)],['Distancia',`${numberFormat.format(Math.round(bmx.distance))} m`],['Caídas',numberFormat.format(bmx.falls)],['Trucos',numberFormat.format(Object.values(bmx.tricks).reduce((a,b)=>a+b,0))]].map(([label,value])=>`<div><small>${label}</small><strong>${value}</strong></div>`).join('');
    $('bmxBikes').innerHTML=Object.entries(bmxBikes).map(([id,bike])=>`<button type="button" data-bike="${id}" ${bmx.bikes.includes(id)?'':'disabled'} aria-pressed="${bmx.bike===id}"><span aria-hidden="true">🚲</span><div><strong>${bike.name}</strong><small>${bike.xp} XP</small></div><span class="equipAction">${bmx.bike===id?'Equipada':bmx.bikes.includes(id)?'Elegir':'Bloqueada'}</span></button>`).join('');
    $('bmxChallenges').replaceChildren(...Object.entries(bmxChallenges).map(([id,label])=>{const row=document.createElement('p');row.textContent=`${bmx.challenges.includes(id)?'✓':'○'} ${label}`;return row;}));
    $('bmxTricks').replaceChildren(...(Object.keys(bmx.tricks).length?Object.entries(bmx.tricks).map(([name,count])=>{const row=document.createElement('p');row.textContent=`${name} · ${count}`;return row;}):[document.createTextNode('Todavía no hay trucos registrados.')]));
    const moto=profile.motocross;
    $('motocrossStats').innerHTML=[['Experiencia',`${numberFormat.format(moto.xp)} XP`],['Puntuación',numberFormat.format(moto.points)],['Mejor combo',numberFormat.format(moto.bestCombo)],['Distancia',`${numberFormat.format(Math.round(moto.distance))} m`],['Caídas',numberFormat.format(moto.falls)],['Trucos',numberFormat.format(Object.values(moto.tricks).reduce((a,b)=>a+b,0))]].map(([label,value])=>`<div><small>${label}</small><strong>${value}</strong></div>`).join('');
    $('motocrossBikes').innerHTML=Object.entries(motocrossBikes).map(([id,bike])=>`<button type="button" data-moto="${id}" ${moto.motos.includes(id)?'':'disabled'} aria-pressed="${moto.moto===id}"><span aria-hidden="true">🏍️</span><div><strong>${bike.name}</strong><small>${bike.xp} XP</small></div><span class="equipAction">${moto.moto===id?'Equipada':moto.motos.includes(id)?'Elegir':'Bloqueada'}</span></button>`).join('');
    $('motocrossChallenges').replaceChildren(...Object.entries(motocrossChallenges).map(([id,label])=>{const row=document.createElement('p');row.textContent=`${moto.challenges.includes(id)?'✓':'○'} ${label}`;return row;}));
    $('motocrossTricks').replaceChildren(...(Object.keys(moto.tricks).length?Object.entries(moto.tricks).map(([name,count])=>{const row=document.createElement('p');row.textContent=`${name} · ${count}`;return row;}):[document.createTextNode('Todavía no hay trucos registrados.')]));
    for(const button of vehicleMenu.querySelectorAll('[data-item]')){
      const id=button.dataset.item,item=items[id],equipped=profile.equipped[item.slot]===id;
      button.disabled=!profile.inventory[id];button.setAttribute('aria-pressed',String(equipped));
      button.querySelector('small').textContent=`Cantidad: ${profile.inventory[id]}`;
      button.querySelector('.equipAction').textContent=equipped?'Quitar':'Equipar';
    }
  }
  function showMenuTab(tab){
    vehicleMenu.querySelector('.menuContent').scrollTop=0;
    $('modalEquipSummary').hidden=tab==='status';
    for(const button of vehicleMenu.querySelectorAll('[data-tab]'))button.setAttribute('aria-pressed',String(button.dataset.tab===tab));
    for(const panel of vehicleMenu.querySelectorAll('[data-panel]'))panel.hidden=panel.dataset.panel!==tab;
  }
  function openVehicleMenu(){
    resetTouch();
    if(flight||vehicleMenu.open||pick.open)return;
    if(document.pointerLockElement)document.exitPointerLock();
    vehicles.stopItemUse();vehicles.cancelSkateCharge();vehicles.cancelBmxCharge();keys.clear();drag=null;$('vehicleMenuMessage').textContent='';showMenuTab('status');refreshProfileUI();vehicleMenu.showModal();
  }
  for(const [parent,id] of [[$('hudServices'),'spawnTransport'],[document.querySelector('nav'),'spawnTransportMap']]){
    const button=document.createElement('button');button.id=id;button.type='button';button.className='hudSurface spawnTransport';
    button.textContent='Menú';button.title=id==='spawnTransport'?'Menú general (botón derecho en tercera persona)':'Menú general';button.setAttribute('aria-haspopup','dialog');button.onclick=openVehicleMenu;
    parent.prepend(button);
  }
  vehicleMenu.querySelector('.vehicleClose').onclick=()=>vehicleMenu.close();
  vehicleMenu.addEventListener('close',()=>{keys.clear();drag=null;if(walking&&!flight)r.domElement.focus({preventScroll:true});});
  vehicleMenu.addEventListener('click',event=>{
    if(event.target===vehicleMenu){vehicleMenu.close();return;}
    const tab=event.target.closest('[data-tab]');if(tab){showMenuTab(tab.dataset.tab);return;}
    const item=event.target.closest('[data-item]');if(item){window.motrilProfile.equip(item.dataset.item);return;}
    const board=event.target.closest('[data-board]');if(board){window.motrilProfile.selectSkateBoard(board.dataset.board);return;}
    const bike=event.target.closest('[data-bike]');if(bike){window.motrilProfile.selectBmxBike(bike.dataset.bike);return;}
    const moto=event.target.closest('[data-moto]');if(moto){window.motrilProfile.selectMotocrossBike(moto.dataset.moto);return;}
    const option=event.target.closest('[data-vehicle]');if(!option)return;
    if(!walking){const location=target.clone();enter(location.x,location.z,ctrl.getAzimuthalAngle());}
    const result=vehicles.spawnVehicle(option.dataset.vehicle,Number(picker.value));
    $('vehicleMenuMessage').textContent=result.message;
    if(result.ok){vehicleMenu.close();$('vehicleStatus').textContent=result.message;}
  });
  if(profile.health===0)profile.health=maxHealth;
  persistProfile();
  const select = $('teleport');
  destinations.forEach(([name], i) => select.add(new Option(name,i)));
  const current = new Option('Ubicación del mapa', '');
  current.disabled = true;
  select.add(current);
  let destination = null;
  function teleport(index) {
    resetTouch();
    destination = index;
    vehicles.stopItemUse();
    vehicles.park(); vehicles.resetMotion();vehicles.resetLife();
    keys.clear(); drag = null; pitch = 0;
    destinations[index][1]();
    if (!walking) {
      $('msg').textContent = 'Destino no transitable. Regresando al Ayuntamiento.';
      destinations[0][1](); select.value = '0'; index=0;
    }
    destination = null;
    if(walking)vehicles.placeCar(index,cam.position);
  }
  select.onchange = () => { teleport(Number(select.value)); select.blur(); };
  if(location.hash==='#juego')window.addEventListener('motril-ready',()=>teleport(0),{once:true});
  $('backMap').onclick=()=>zoom(1.4);
  window.motrilStreetMode = active => {
    if(document.body.classList.contains('game')===active)return;
    resetTouch();document.body.classList.remove('showLight','showTricks');
    lightToggle.setAttribute('aria-expanded','false');tricks.setAttribute('aria-expanded','false');
    document.body.classList.toggle('game',active);
    keys.clear(); drag=null;
    if(active){
      $('teleport').after(profileHud);
      $('photoSlot').append($('district'));
      if(destination===null){
        select.value='';
        vehicles.placeCar(destinations.length,cam.position,true);
      }
    }else{
      vehicles.stopItemUse();
      $('light').append(profileHud);
      $('pos').before($('district'));
      $('soundMenu').open=false;
      if(document.pointerLockElement)document.exitPointerLock();
      vehicles.park();vehicles.resetLife();vehicles.resetMotion();
      document.body.classList.remove('driving');
      window.motrilGameAudio.pause();
      window.motrilOnline?.leave();
    }
  };
  const movement = new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','Space']);
  const skateKeys=new Set(['KeyQ','KeyZ','KeyX','KeyF','KeyM','KeyR']);
  const bmxKeys=new Set(['KeyQ','KeyZ','KeyX','KeyC','KeyH','KeyF','KeyM','KeyN','KeyG']);
  function action(code) {
    if(code==='KeyE'&&vehicles.telemetry.type==='skate'&&vehicles.driving&&vehicles.telemetry.airborne)vehicles.skateAction(code);
    else if(code==='KeyE'&&['bike','moto'].includes(vehicles.telemetry.type)&&vehicles.driving&&vehicles.telemetry.airborne)vehicles.bmxAction(code);
    else if(code==='KeyE')vehicles.toggle();
    if(bmxKeys.has(code)&&vehicles.driving&&['bike','moto'].includes(vehicles.telemetry.type))vehicles.bmxAction(code);
    else if(skateKeys.has(code))vehicles.skateAction(code);
    if(code==='KeyP')vehicles.parkingBrake();
    if(code==='KeyV')vehicles.viewChange();
    if(code==='Space')vehicles.jumpOrBrake();
  }
  $('cameraToggle').onclick=()=>{vehicles.viewChange(); $('cameraToggle').blur();};
  $('vehicleAction').onclick=()=>{resetTouch();vehicles.toggle(); $('vehicleAction').blur();};

  document.addEventListener('keydown', e => {
    if(!walking||flight||vehicleMenu.open)return;
    if(e.target.closest?.('select,input,textarea,[contenteditable=true]'))return;
    if(e.code==='Space'&&e.target.closest?.('button,a,summary'))return;
    const skateControl=skateKeys.has(e.code)&&(e.code==='KeyR'||vehicles.driving&&vehicles.telemetry.type==='skate');
    const bmxControl=bmxKeys.has(e.code)&&vehicles.driving&&['bike','moto'].includes(vehicles.telemetry.type);
    if(movement.has(e.code)||e.code==='KeyE'||e.code==='KeyP'||e.code==='KeyV'||skateControl||bmxControl) {
      e.preventDefault();if(!e.repeat)action(e.code);
      if(movement.has(e.code)||skateControl||bmxControl)keys.add(e.code==='ShiftRight'?'ShiftLeft':e.code);
    }
  },true);
  document.addEventListener('keyup', e=>{if(e.code==='Space'){vehicles.releaseSkateJump();vehicles.releaseBmxJump();}keys.delete(e.code==='ShiftRight'?'ShiftLeft':e.code);},true);
  const canvas = r.domElement; canvas.tabIndex = 0;
  let leftPointer=null;
  function thirdPersonMode(){return walking&&!flight&&(!vehicles.driving||vehicles.telemetry.thirdPerson);}
  canvas.addEventListener('pointerdown',event=>{
    if(event.button===0)leftPointer={x:event.clientX,y:event.clientY};
    if(event.button===2&&thirdPersonMode()){
      event.preventDefault();event.stopImmediatePropagation();openVehicleMenu();
    }
  },true);
  document.addEventListener('contextmenu',event=>{
    event.preventDefault();
    if(event.target===canvas&&thirdPersonMode())openVehicleMenu();
  },true);
  canvas.addEventListener('click', event => {
    if(!walking||flight||vehicleMenu.open||event.button!==0)return;
    if(!vehicles.driving&&(document.pointerLockElement===canvas||!leftPointer||Math.hypot(event.clientX-leftPointer.x,event.clientY-leftPointer.y)<6))vehicles.useEquippedItem();
    leftPointer=null;
    canvas.focus({preventScroll:true});
    if (!matchMedia('(pointer:coarse)').matches && !document.pointerLockElement) {
      try { canvas.requestPointerLock()?.catch(() => {}); } catch {}
    }
  });
  document.addEventListener('pointerlockchange', () => { drag = null; keys.clear(); });
  document.addEventListener('mousemove', e => {
    if (!walking||flight||document.pointerLockElement !== canvas) return;
    yaw -= e.movementX * .0025;
    pitch = T.MathUtils.clamp(pitch-e.movementY*.0025,-1.45,1.45);
    dirty = true;
  });
  const skateTouch=document.createElement('div');skateTouch.id='skateTouch';skateTouch.innerHTML='<button data-key="KeyQ">180 ↶</button><button data-key="KeyE">180 ↷</button><button data-key="KeyZ">Kickflip</button><button data-key="KeyX">Heelflip</button><button data-key="KeyF">Grind</button><button data-key="KeyM">Manual</button><button data-key="KeyR">Recoger</button>';document.body.append(skateTouch);
  const bmxTouch=document.createElement('div');bmxTouch.id='bmxTouch';bmxTouch.innerHTML='<button data-key="KeyM">Caballito</button><button data-key="KeyN">Stoppie</button><button data-key="KeyQ">180 ↶</button><button data-key="KeyE">180 ↷</button><button data-key="KeyZ">Barspin</button><button data-key="KeyX">Tailwhip</button><button data-key="KeyC">Backflip</button><button data-key="KeyH">No-hander</button><button data-key="KeyF">Grind</button>';document.body.append(bmxTouch);
  const motoTouch=document.createElement('div');motoTouch.id='motoTouch';motoTouch.innerHTML='<button data-key="KeyM">Caballito</button><button data-key="KeyN">Invertido</button><button data-key="KeyQ">Whip ↶</button><button data-key="KeyE">Whip ↷</button><button data-key="KeyZ">Tabletop</button><button data-key="KeyX">Frontflip</button><button data-key="KeyC">Backflip</button><button data-key="KeyH">No-hander</button><button data-key="KeyF">Superman</button><button data-key="KeyG">Nac-nac</button>';document.body.append(motoTouch);
  // Each finger owns its control until release, even outside the hit area.
  const pad=$('touchPad');
  pad.querySelectorAll('span,[data-key^="Key"]:not([data-key="KeyP"])').forEach(el=>el.remove());
  pad.insertAdjacentHTML('afterbegin','<div id="moveStick" aria-label="Movimiento"><i></i></div><button id="tricks" aria-expanded="false">Trucos</button>');
  const stick=$('moveStick'), knob=stick.firstChild;
  const directions=['KeyW','KeyS','KeyA','KeyD'];
  // A second hit area lets the thumb start away from the visible joystick.
  const zone=document.createElement('div');
  zone.id='walkZone';zone.setAttribute('aria-hidden','true');document.body.append(zone);
  const axis=window.motrilWalkAxis={forward:0,right:0};
  let stickId=null,originX=0,originY=0,radius=0;
  function steer(e){
    if(e.pointerId!==stickId)return;
    const dx=e.clientX-originX,dy=e.clientY-originY;
    const length=Math.hypot(dx,dy),scale=Math.max(radius,length);
    knob.style.transform=`translate(${dx*radius/scale}px,${dy*radius/scale}px)`;
    const strength=Math.min(1,Math.max(0,(length-4)/(radius-4)));
    axis.forward=-dy*strength/(length||1);
    axis.right=dx*strength/(length||1);
    // Vehicles use discrete throttle and steering.
    [-dy,dy,-dx,dx].forEach((value,i)=>{
      const key=directions[i];
      if(vehicles.driving&&value/scale>(keys.has(key)?.24:.36))keys.add(key);
      else keys.delete(key);
    });
  }
  function stopStick(e){
    if(stickId===null||(e&&stickId!==e.pointerId))return;
    stickId=null;axis.forward=axis.right=0;
    knob.style.transform=stick.style.transform='';
    directions.forEach(key=>keys.delete(key));
  }
  function startStick(e){
    if(stickId!==null||!walking||flight)return;
    e.preventDefault();
    const rect=stick.getBoundingClientRect();
    if(!rect.width)return;
    stickId=e.pointerId;radius=Math.min(36,rect.width*.31);
    originX=rect.left+rect.width/2;originY=rect.top+rect.height/2;
    if(e.currentTarget===zone){
      const x=Math.max(rect.width/2,Math.min(e.clientX,innerWidth/2-rect.width/2));
      const y=Math.min(e.clientY,innerHeight-rect.height/2);
      stick.style.transform=`translate(${x-originX}px,${y-originY}px)`;
      originX=e.clientX;originY=e.clientY;
    }
    try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}
    steer(e);
  }
  for(const control of [stick,zone]){
    control.onpointerdown=startStick;
    control.onlostpointercapture=stopStick;
    control.oncontextmenu=e=>{e.preventDefault();e.stopPropagation()};
  }
  window.addEventListener('pointermove',steer,true);
  window.addEventListener('pointerup',stopStick,true);
  window.addEventListener('pointercancel',stopStick,true);
  const held=new Map();
  function releaseButton(e){
    const button=held.get(e.pointerId);
    if(!button)return;
    held.delete(e.pointerId);button.classList.remove('pressed');
    const key=button.dataset.key;
    if(key==='Space'){vehicles.releaseSkateJump();vehicles.releaseBmxJump();}
    keys.delete(key);
  }
  document.querySelectorAll('#touchPad [data-key],#skateTouch button,#bmxTouch button,#motoTouch button').forEach(button=>{
    button.onpointerdown=e=>{
      e.preventDefault();
      if(button.classList.contains('pressed'))return;
      button.setPointerCapture(e.pointerId);held.set(e.pointerId,button);button.classList.add('pressed');
      const key=button.dataset.key;
      if(key!=='KeyE'||vehicles.telemetry.airborne)action(key);
      keys.add(key);
    };
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=releaseButton;
  });
  function resetTouch(){
    stopStick();drag=null;
    for(const pointerId of held.keys())releaseButton({pointerId});
  }
  window.addEventListener('blur',resetTouch);
  window.addEventListener('orientationchange',resetTouch);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)resetTouch();});
  $('tricks').onclick=()=>$('tricks').setAttribute('aria-expanded',document.body.classList.toggle('showTricks'));
  $('light').insertAdjacentHTML('beforebegin','<button id="lightToggle" aria-controls="light" aria-expanded="false">☀ Hora</button>');
  $('lightToggle').onclick=()=>$('lightToggle').setAttribute('aria-expanded',document.body.classList.toggle('showLight'));
  $('dashCluster').insertAdjacentHTML('afterbegin','<output id="compactSpeed"></output>');
  const flushProgress=()=>{vehicles.flushSkateProgress();vehicles.flushBmxProgress();};window.addEventListener('pagehide',flushProgress);document.addEventListener('visibilitychange',()=>{if(document.hidden)flushProgress();});
  window.motrilGameFrame=(now,dt)=>{if(!walking||flight)return;vehicles.frame();window.motrilOnline?.frame(now,dt);};
})();


