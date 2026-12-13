/* Private online Laser Tag lobby, team scoreboard, aiming and touch controls. */
(()=>{'use strict';const W=Isla,T=THREE,L=IslaLaser,C=IslaCommunity;const $=id=>document.getElementById(id),E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

 const mapNames={islands:'Santa Luz + Santa Ruiz',city:'Costa Metro',peaks:'Islayan Peak',playplace:'The Playplace',fern:'Fern Valley',harbor:'Ironhaven Harbor',inferno:'Mount Inferno'};
 const url=new URLSearchParams(location.search),key26=url.get('match')||'',mode=url.get('mode')==='tag'?'tag':'laser',isTag=mode==='tag';
 if(!/^[A-Z0-9]{8}$/.test(key26)||!Object.hasOwn(mapNames,W.mapId)||url.get('map')==='custom'){
  const menu=C.menu;
  C.menu=()=>{
   menu();if(W.customMap||$('games26')||!$('makerBtn'))return;
   const b=document.createElement('button');b.id='games26';b.innerHTML='Game <span>↗</span>';b.onclick=()=>picker();
   const nav=$('makerBtn').parentNode;nav.classList.add('has-games');nav.prepend(b)
  };
  function picker(kind){
   if(W.ensureStarter?.())return;
   let pane=$('matchPicker');
   if(!pane){pane=document.createElement('section');pane.id='matchPicker';pane.className='laser-modal';pane.setAttribute('role','dialog');pane.setAttribute('aria-modal','true');document.body.append(pane)}
   const tag=kind==='tag',label=tag?'Tag':'Laser Tag';
   pane.innerHTML=`<div class="laser-panel match26"><header><div><small>ISLA · ONLINE</small><h2>${kind?label:'Game'}</h2></div><button id="matchClose" aria-label="Close">×</button></header>`+
    (!kind?`<div class="mode-cards"><button data-mode="tag"><b>Tag</b><span>Touch or chase · Free for all</span></button><button data-mode="laser"><b>Laser Tag</b><span>Red vs. blue · Teams</span></button></div>`:
    !C.account?`<p>Sign in to host or join a match.</p><button class="laser-primary" id="matchLogin">Sign in</button>`:
    `<p>${tag?'Spend the least time as IT. The host can choose contact or a tag radius.':'Each team needs at least one driver. Tag the other team’s glowing pads.'}</p>
    <label>Host on<select id="matchMap">${Object.entries(mapNames).map(([k,v])=>`<option value="${k}" ${k===W.mapId?'selected':''}>${v}</option>`).join('')}</select></label>
    <button id="matchHost" class="laser-primary">Host ${label}</button>
    <form id="laserJoinForm"><label>Room code<input id="laserCode" maxlength="8" autocomplete="off" autocapitalize="characters" placeholder="8-character code" required></label><button class="laser-primary">Join room</button></form>
    <p>2–30 drivers · Bring your equipped garage car.</p><div id="matchError" role="alert"></div>`) + (kind?'<button id="matchBack">← Games</button>':'')+'</div>';
   $('matchClose').onclick=()=>pane.remove();
   if(!kind){pane.querySelectorAll('[data-mode]').forEach(el=>el.onclick=()=>picker(el.dataset.mode));return}
   $('matchBack').onclick=()=>picker();if(!C.account){$('matchLogin').onclick=()=>C.go({view:'auth'});return}
   async function enter(create){
    const error=$('matchError'),buttons=pane.querySelectorAll('button');buttons.forEach(b=>b.disabled=true);
    try{
     const d=await C.api(create?'laser/create':'laser/check',create?{mode:kind,mapId:$('matchMap').value}:{code:$('laserCode').value.trim().toUpperCase()});
     if(d.mode!==kind)throw Error('That code is for '+(d.mode==='tag'?'Tag':'Laser Tag')+'. Choose that game to join.');
     C.go({map:d.mapId,match:d.code,mode:d.mode,menu:1})
    }catch(e){error.textContent=e.message;buttons.forEach(b=>b.disabled=false)}
   }
   $('matchHost').onclick=()=>enter(true);$('laserJoinForm').onsubmit=e=>{e.preventDefault();enter(false)}
  }
  return
 }
 const label=isTag?'Tag':'Laser Tag',home=()=>C.go({map:W.mapId,menu:1});
 W.auraDisabled=true;const spec26=W.getCarSpec;W.getCarSpec=(...args)=>{
  const m=spec26(...args);if(!isTag||!room?.it||W.net?.id!==room.it||room.phase!=='running'||!m)return m;
  const boosted={...m,speedScale:(m.speedScale||1)*1.1};for(const k of ['boostMax','boostLimit','maxSpeed','thrust'])if(m[k])boosted[k]=m[k]*1.1;return boosted
 };
 const step26=W.stepVehicle;W.stepVehicle=(...args)=>{if(!A.running){W.vehicle.vx=W.vehicle.vy=W.vehicle.vz=W.vehicle.speed=0;return}return step26(...args)};
 function tagRoster(people,host){
  return `<div class="tag-roster">${people.map(p=>`<div class="laser-player"><span>${E(p.name)}${p.id===W.net.id?' · YOU':''}${p.id===room.host?' · HOST':''}${!p.connected?' · disconnected':''}</span>${host&&p.id!==W.net.id&&!A.locked?`<button data-kick="${E(p.id)}">Remove</button>`:''}</div>`).join('')}</div>`
 }
 function tagControls(){
  return `<label>Tag by<select id="tagRange">${[0,5,10,20,30].map(n=>`<option value="${n}" ${room.range===n?'selected':''}>${n?W.units.length(n,0)+' radius':'Car contact'}</option>`).join('')}</select></label><label>After passing IT<select id="tagGrace"><option value="1" ${room.immunity?'selected':''}>5 s immunity</option><option value="0" ${!room.immunity?'selected':''}>No immunity</option></select></label>`
 }
 function tagResults(){
  return `<div class="laser-panel"><header><div><small>TAG · ROUND OVER</small><h2>${E(room.results.find(r=>r.id===room.winner)?.name||'Round over')}${room.winner?' wins':''}</h2></div><button id="laserResultClose" aria-label="Return home">×</button></header><p>Ranked by least time as IT</p>${room.results.map((r,i)=>`<div class="laser-player"><b>${i+1}. ${E(r.name)}${r.connected?'':' · left'}</b><span>${(r.ms/1000).toFixed(1)}s · ${r.percent.toFixed(1)}%</span><span>+${r.aura.toLocaleString()} Aura</span></div>`).join('')}<button id="laserResultHome" class="laser-primary">Home</button></div>`
 }
 function itGlow(car,on){
   if(!car)return;
   if(!car.it26&&on){
    const group=new T.Group(),m=new T.MeshBasicMaterial({color:0xff1c39,transparent:true,opacity:.93,depthWrite:false});
    const ring=new T.Mesh(new T.RingGeometry(2.45,2.68,48),m);ring.rotation.x=-Math.PI/2;ring.position.y=.14;group.add(ring);
    const arrow=new T.Mesh(new T.ConeGeometry(.42,.8,5),m);arrow.rotation.z=Math.PI;arrow.position.y=3.5;group.add(arrow);const light=new T.PointLight(0xff1336,2,7);light.position.y=2;group.add(light);(car.body||car.root).add(group);car.it26=group
   }
   if(car.it26)car.it26.visible=on
 }

 let transport,modal=null,board=null,control=null,room=null,code=key26,opened=false,aimYaw=0,aimPitch=0,lastAim=0,lastFire=0,swap=false,heldFire=false,stick={x:0,y:0,id:null,moved:false},clockOffset=0,shotSerial=0,roundNotice=null,boardKey='',message='',lastPhase='',chosen=null,results=null,resultsVisible=false,arenaChoice='small';
 try{swap=localStorage.getItem('isla-laser-swap')==='true';}catch{}
 const clock=()=>Date.now()+clockOffset;
 const A=W.laser={get code(){return code;},set code(v){code=v;},get opened(){return opened||resultsVisible;},get running(){return room?.phase==='running'&&clock()>=room.startAt&&clock()<room.endAt;},get locked(){return room&&['running','countdown'].includes(room.phase);},get gameAllowed(){return A.locked;},get spawn(){return W.spawn},isTag,get it(){return room?.it},get mine(){return !!room?.it&&room.it===W.net.id}};
 const me=()=>room?.players?.find(p=>p.id===W.net.id),send=data=>transport?.send(data),status=text=>{message=text;const e=$('laserStatus');if(e)e.textContent=text;};
 
 function showModal(){if(room?.phase==='ended'){showResults();return;}if(!modal){modal=document.createElement('section');modal.id='laserModal';modal.className='laser-modal';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Laser Tag room');document.body.append(modal);}opened=true;modal.hidden=false;if(transport?.ui.started())transport.ui.pause(true);$('pause')?.classList.add('hidden');render();}

 function roster(people,host){return '<div class="laser-teams">'+L.teams.map(team=>'<section class="'+team+'"><h3>'+team.toUpperCase()+' TEAM</h3>'+(people.filter(p=>p.team===team).map(p=>'<div class="laser-player"><span>'+E(p.name)+(p.id===W.net.id?' · YOU':'')+(p.id===room.host?' · HOST':'')+(!p.connected?' · disconnected':'')+'</span>'+(host&&!A.locked?'<select data-team="'+p.id+'" aria-label="Team for '+E(p.name)+'"><option value="red" '+(p.team==='red'?'selected':'')+'>Red</option><option value="blue" '+(p.team==='blue'?'selected':'')+'>Blue</option></select>':'')+(host&&p.id!==W.net.id&&!A.locked?'<button data-kick="'+p.id+'" aria-label="Remove '+E(p.name)+'">Remove</button>':'')+'</div>').join('')||'<p>No drivers yet</p>')+'</section>').join('')+'</div>';}
 function showResults(){if(!results){results=document.createElement('section');results.id='laserResultsScreen';results.className='laser-modal laser-result-screen';results.setAttribute('role','dialog');results.setAttribute('aria-modal','true');results.setAttribute('aria-label','Laser Tag results');document.body.append(results);}resultsVisible=true;opened=false;if(modal)modal.hidden=true;if(board)board.hidden=true;if(control)control.hidden=true;if(roundNotice)roundNotice.hidden=true;transport.ui.pause(true);$('pause')?.classList.add('hidden');results.hidden=false;
  results.innerHTML=isTag?tagResults():'<div class="laser-panel"><header><div><small>LASER TAG · ROUND OVER</small><h2>'+(room.winner?room.winner.toUpperCase()+' TEAM WINS':'DRAW')+'</h2></div><button id="laserResultClose" aria-label="Close results and return home">×</button></header><div class="laser-result-score"><span class="red">RED '+room.score.red+'</span><span class="blue">BLUE '+room.score.blue+'</span></div><div class="laser-results"><table><thead><tr><th>Driver</th><th>Tags</th><th>Tagged</th><th>Shots</th><th>Aura</th></tr></thead><tbody>'+(room.results||[]).map(p=>'<tr class="'+p.team+'"><td>'+E(p.name)+(p.id===W.net.id?' (you)':'')+'</td><td>'+p.tags+'</td><td>'+p.tagged+'</td><td>'+p.shots+'</td><td>'+p.aura.toLocaleString()+'</td></tr>').join('')+'</tbody></table></div><button id="laserResultHome" class="laser-primary">Close · Home</button></div>';
  $('laserResultClose').onclick=$('laserResultHome').onclick=()=>W.net.leave();$('laserResultHome').focus();
 }
 function render(){if(!modal||!opened)return;if(room?.phase==='ended'){showResults();return;}const host=room?.host===W.net.id,people=room?.players||[],self=me(),guest=W.net.active&&room&&!host;let html='<div class="laser-panel '+(guest?'laser-joined':'')+'"><header><div><small>'+label.toUpperCase()+' · '+E(mapNames[W.mapId])+'</small><h2>'+(guest?'Joined!':W.net.active&&room?'Host your match':label)+'</h2></div><button id="laserClose" aria-label="'+(W.net.active&&!A.locked?'Leave room and return home':'Close room')+'">×</button></header>';
  if(!C.account){html+='<p>Sign in to host or join a Laser Tag match.</p><button id="laserSignIn" class="laser-primary">Sign in / Create account</button>';}
  else if(!W.net.active)html+='<p>Joining '+E(code)+'…</p>';
  else if(room){html+='<div class="laser-code"><span>ROOM CODE <strong>'+E(code)+'</strong></span>'+(host?'<button id="laserCopy">Copy code</button>':'')+'<span>'+people.filter(p=>p.connected).length+' / 30 drivers</span></div>';
   if(A.locked)html+='<p>This round is in progress.</p><button id="laserResume" class="laser-primary">Return to match</button>';
   else if(host){html+='<p class="laser-room-note">Choose your car and round settings.</p>';const cars=W.carModels.filter(c=>W.garage.owned.includes(c.id)),id=self?.car||W.garage.selected,level=self?.upgradeLevel||1;html+='<div class="laser-settings">'+(isTag?tagControls():'')+'<label>Your car<select id="laserCar">'+cars.map(c=>'<option value="'+c.id+'" '+(c.id===id?'selected':'')+'>'+E(c.name)+'</option>').join('')+'</select></label><label>Upgrade<select id="laserLevel">'+Array.from({length:W.garage.upgrades?.[id]||1},(_,i)=>'<option '+(i+1===level?'selected':'')+' value="'+(i+1)+'">Level '+(i+1)+'</option>').join('')+'</select></label><label>Round length<select id="laserDuration">'+Array.from({length:30},(_,i)=>'<option value="'+(i+1)+'" '+(room.duration===i+1?'selected':'')+'>'+(i+1)+' minute'+(i?'s':'')+'</option>').join('')+'</select></label></div>';const model=cars.find(c=>c.id===id);if(model)html+='<div class="laser-car-preview">'+W.carPreview(model)+'</div>';}
   else html+='<p class="laser-room-note">You’ve joined. Waiting for the host to start.</p><p>'+(isTag?(room.range?W.units.length(room.range,0)+' radius':'Car contact'):'Teams')+' · '+room.duration+' minute'+(room.duration===1?'':'s')+' · '+E(W.carModels.find(c=>c.id===self?.car)?.name||self?.car||'Your car')+'</p>';
   html+=isTag?tagRoster(people,host):roster(people,host);
   if(host&&!A.locked)html+='<div class="laser-actions">'+(isTag?'':'<button id="laserRandom">Randomize teams</button>')+'<button id="laserStart" class="laser-primary" '+(people.filter(p=>p.connected).length<L.min?'disabled':'')+'>'+(people.filter(p=>p.connected).length<L.min?'Waiting for 2 players':'Start round')+'</button></div>';html+='<button id="laserLeave">Leave room · Home</button>';
  }else html+='<p>Connecting to your room…</p>';
  html+='<p id="laserStatus" role="status">'+E(message)+'</p>';
  if(!guest&&!isTag)html+='<details><summary>Controls</summary><p>WASD: drive · Arrows: aim · Space: fire · Shift: nitro · H: handbrake. Keep using your normal car ability buttons. On touchscreens, steer with the driving joystick and aim with the smaller joystick. Tap its center or FIRE to shoot.</p><label><input id="laserSwap" type="checkbox" '+(swap?'checked':'')+'> Swap WASD and arrow keys</label></details>';modal.innerHTML=html+'</div>';
  $('laserClose').onclick=A.close;if($('laserSignIn'))$('laserSignIn').onclick=()=>C.go({view:'auth'});



  if($('laserCopy'))$('laserCopy').onclick=async()=>{try{await navigator.clipboard.writeText(code);status('Room code copied.');}catch{status('Share this code: '+code);}};
  if($('laserCar'))$('laserCar').onchange=e=>send({type:'laserCar',car:e.target.value,level:Math.min(W.garage.levels?.[e.target.value]||1,W.garage.upgrades?.[e.target.value]||1)});if($('laserLevel'))$('laserLevel').onchange=e=>send({type:'laserCar',car:$('laserCar').value,level:Number(e.target.value)});
if($('tagRange'))$('tagRange').onchange=e=>send({type:'laserSettings',range:Number(e.target.value)});if($('tagGrace'))$('tagGrace').onchange=e=>send({type:'laserSettings',immunity:e.target.value==='1'});  if($('laserDuration'))$('laserDuration').onchange=e=>send({type:'laserSettings',duration:Number(e.target.value)});if($('laserSize'))$('laserSize').onchange=e=>send({type:'laserSettings',arenaSize:e.target.value});if($('laserRandom'))$('laserRandom').onclick=()=>send({type:'laserSettings',randomize:true});if($('laserStart'))$('laserStart').onclick=()=>send({type:'laserStart'});if($('laserLeave'))$('laserLeave').onclick=()=>W.net.leave();if($('laserResume'))$('laserResume').onclick=A.close;
  modal.querySelectorAll('[data-team]').forEach(e=>e.onchange=()=>send({type:'laserSettings',player:e.dataset.team,team:e.value}));modal.querySelectorAll('[data-kick]').forEach(e=>e.onclick=async()=>{if(await C.confirm('Remove this player from the room?'))send({type:'laserKick',player:e.dataset.kick});});if($('laserSwap'))$('laserSwap').onchange=e=>setSwap(e.target.checked);
 }
 function setSwap(value){swap=value;try{localStorage.setItem('isla-laser-swap',String(value));}catch{}if($('laserPauseSwap'))$('laserPauseSwap').checked=value;}
 A.open=showModal;A.close=()=>{if(!W.net.active)return home();if(resultsVisible){W.net.leave();return;}if(W.net.active&&!A.gameAllowed){W.net.leave();return;}opened=false;if(modal)modal.hidden=true;if(A.gameAllowed)transport.ui.pause(false);else if(transport?.ui.started())home();};A.error=status;A.connected=()=>{message='';showModal();};
 A.left=()=>{room=null;clockOffset=0;resultsVisible=false;if(results)results.hidden=true;if(roundNotice)roundNotice.hidden=true;lastPhase='';chosen=null;if(board)board.hidden=true;if(control)control.hidden=true;opened=false;if(modal)modal.hidden=true;home();};
 A.input=(keys,touch,touchHeld)=>{const up=swap?'ArrowUp':'KeyW',down=swap?'ArrowDown':'KeyS',left=swap?'ArrowLeft':'KeyA',right=swap?'ArrowRight':'KeyD',keyboard=keys.has(left)||keys.has(right);return {gas:keys.has(up)?1:touch.gas,brake:keys.has(down)?1:touch.brake,steer:keyboard?Number(keys.has(left))-Number(keys.has(right)):touch.steer,handbrake:keys.has('KeyH')||touchHeld('Space'),boost:keys.has('ShiftLeft')||keys.has('ShiftRight')||touchHeld('ShiftLeft')};};
 A.keyDown=(e,keys,paused)=>{if(isTag)return false;if(resultsVisible&&e.code==='Escape'){e.preventDefault();W.net.leave();return true;}if(e.code==='KeyG'&&!e.target.matches('input,select,textarea')){e.preventDefault();return true;}if(!A.gameAllowed||e.target.matches('input,select,textarea,button'))return false;const aimKeys=swap?['KeyA','KeyD','KeyW','KeyS']:['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];if([...aimKeys,'Space','KeyH'].includes(e.code)){e.preventDefault();if(paused)return true;keys.add(e.code);if(e.code==='Space'&&!e.repeat)fire();return true;}return false;};
 function fire(){if(!A.running||opened||transport.ui.paused()||clock()<(me()?.protectedUntil||0)||performance.now()-lastFire<L.fireCooldown)return;lastFire=performance.now();send({type:'state',state:transport.pose()});shotSerial=shotSerial%1000000000+1;playShot(W.carMesh,L.range,shotSerial);send({type:'laserFire',yaw:aimYaw,pitch:aimPitch,relative:true,shotId:shotSerial});}
 function makeControls(){control=document.createElement('div');control.className='laser-controls';control.hidden=true;control.innerHTML='<div class="laser-aim" id="laserAim" role="application" aria-label="Aim laser. Drag to aim; tap center to fire."><span>AIM</span><i id="laserKnob"></i></div><button id="laserFire" aria-label="Fire laser">FIRE</button>';document.body.append(control);const stickEl=$('laserAim'),knob=$('laserKnob');const move=e=>{const r=stickEl.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.33),y=(e.clientY-r.top-r.height/2)/(r.height*.33),n=Math.max(1,Math.hypot(x,y));stick.x=x/n;stick.y=y/n;if(Math.hypot(stick.x,stick.y)>.2)stick.moved=true;knob.style.transform='translate('+stick.x*29+'px,'+stick.y*29+'px)';};stickEl.onpointerdown=e=>{if(stick.id!==null)return;e.preventDefault();stick.id=e.pointerId;stick.moved=false;stickEl.setPointerCapture(e.pointerId);move(e);};stickEl.onpointermove=e=>{if(stick.id===e.pointerId){e.preventDefault();move(e);}};const release=e=>{if(stick.id!==e.pointerId)return;e.preventDefault();const tap=!stick.moved;stick.id=null;stick.x=stick.y=0;knob.style.transform='';if(tap&&e.type!=='pointercancel')fire();};stickEl.onpointerup=release;stickEl.onpointercancel=release;stickEl.onlostpointercapture=()=>{stick.id=null;stick.x=stick.y=0;knob.style.transform='';};$('laserFire').onpointerdown=e=>{e.preventDefault();heldFire=true;e.currentTarget.setPointerCapture(e.pointerId);fire();};for(const event of ['pointerup','pointercancel','lostpointercapture'])$('laserFire').addEventListener(event,()=>heldFire=false);window.addEventListener('blur',()=>{heldFire=false;stick.id=null;stick.x=stick.y=0;});}
 function rig(car){if(car.laserRig)return car.laserRig;const root=new T.Group(),gun=new T.Group(),barrel=new T.Group(),material=new T.MeshBasicMaterial({color:'#46b7ff',toneMapped:false});
  const fit=L.fittings(car.model||{car:W.garage.selected,upgradeLevel:W.getCarSpec?.().upgradeLevel||1});root.userData.dynamic=true;(car.body||car.root).add(root);gun.position.set(fit.gun.x,fit.gun.y,fit.gun.z);root.add(gun);gun.add(barrel);
  const housing=W.mat('#11151d',.45,.25),rim=W.mat('#626879',.4,.5);W.box(root,fit.gun.x,fit.gun.y-.12,fit.gun.z,.4,.25,.46,housing);const body=W.box(barrel,0,0,.27,.28,.22,1.12,housing);W.box(barrel,0,.12,.15,.13,.035,.38,rim);
  const lens=new T.Mesh(new T.CylinderGeometry(.105,.105,.08,12),material);lens.rotation.x=Math.PI/2;lens.position.z=L.muzzleLength;barrel.add(lens);
  const sensors=[];for(const p of fit.pads){const mount=new T.Group();mount.position.set(p.x,p.y,p.z);mount.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(p.axes.x.x,p.axes.x.y,p.axes.x.z),new T.Vector3(p.axes.y.x,p.axes.y.y,p.axes.y.z),new T.Vector3(p.axes.z.x,p.axes.z.y,p.axes.z.z)));root.add(mount);
   W.box(mount,0,0,-.018,p.w+.09,p.h+.085,.085,housing);const sensor=W.box(mount,0,0,0,p.w,p.h,p.d,material);sensor.userData.laserSensor=true;sensors.push(sensor);
   // Dark recessed center and tiny status lens leave a luminous rectangular frame.
   W.box(mount,0,0,.029,p.w*.65,p.h*.52,.014,housing);W.box(mount,p.w*.36,-p.h*.30,.031,.035,.035,.018,material);
  }
  const glowMat=new T.MeshBasicMaterial({color:'#65cfff',transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}),coreMat=new T.MeshBasicMaterial({color:'#f4fdff',transparent:true,opacity:1,depthWrite:false,toneMapped:false});
  const glow=W.box(barrel,0,0,2,.13,.13,1,glowMat),core=W.box(barrel,0,0,2,.045,.045,1,coreMat),pulse=W.box(barrel,0,0,2,.2,.2,1,glowMat),flash=new T.Mesh(new T.SphereGeometry(.20,8,6),glowMat);barrel.add(flash);for(const o of [glow,core,pulse,flash])o.visible=false;
  return car.laserRig={root,gun,barrel,body,lens,sensors,material,glowMat,coreMat,glow,core,pulse,flash,shotAt:-1000,shotUntil:0,shotLength:0,shotId:0,lastClip:-1000};
 }
 function playShot(car,length,id=0){if(!car)return;const r=rig(car),now=performance.now();r.shotAt=now;r.shotUntil=now+150;r.shotLength=length;r.shotId=id;r.lastClip=-1000;}
 function displayRig(car,state,p,own){if(!car||!p)return;const r=rig(car),now=performance.now();r.root.visible=A.gameAllowed;const color=p.team==='red'?'#ff315f':'#20bcff';r.material.color.set(color);r.glowMat.color.set(color);r.material.opacity=clock()<(p.protectedUntil||0)?.3+.35*Math.sin(now*.013)**2:1;r.material.transparent=r.material.opacity<1;
  const aim=own?{yaw:aimYaw,pitch:aimPitch,relative:true}:p.aim||{yaw:0,pitch:0,relative:true};r.gun.rotation.y=aim.relative?aim.yaw:aim.yaw-state.yaw;r.barrel.rotation.x=-aim.pitch;
  const active=A.running&&now<r.shotUntil,age=now-r.shotAt,fade=W.clamp((r.shotUntil-now)/150,0,1),kick=active?Math.sin(Math.min(1,age/90)*Math.PI)*.09:0;r.body.position.z=.27-kick;r.lens.position.z=L.muzzleLength-kick;
  for(const o of [r.glow,r.core,r.pulse,r.flash])o.visible=active;
  if(!active)return;const size=car.size||1;
  if(now-r.lastClip>=35){r.lens.updateWorldMatrix(true,false);const origin=r.lens.getWorldPosition(new T.Vector3()),dir=r.barrel.getWorldDirection(new T.Vector3());let distance=Math.min(L.range,r.shotLength);for(const b of (W.buildings||[])){if(b.collapsed)continue;const hit=L.rayBox(origin,dir,b,distance);if(hit!==null)distance=hit;}r.length=Math.max(.1,distance/size);r.lastClip=now;}
  const length=r.length||1,z=r.lens.position.z;for(const o of [r.core,r.glow]){o.scale.z=length;o.position.z=z+length/2;}r.pulse.scale.z=Math.min(4,length);r.pulse.position.z=z+Math.min(length-r.pulse.scale.z/2,age*1.6/size);r.flash.position.z=z;r.flash.scale.setScalar(.6+fade*1.5);r.flash.visible=age<85;r.glowMat.opacity=fade*.48;r.coreMat.opacity=fade;
 }
 function beam(data){if(!data.origin||!data.end||!['x','y','z'].every(k=>Number.isFinite(data.origin[k])&&Number.isFinite(data.end[k])))return;const own=data.actor===W.net.id,car=own?W.carMesh:W.net.remotes.get(data.actor)?.mesh,length=Math.hypot(data.end.x-data.origin.x,data.end.y-data.origin.y,data.end.z-data.origin.z);if(own&&data.shotId){if(car?.laserRig?.shotId===data.shotId)car.laserRig.shotLength=length;}else playShot(car,length,data.shotId);const p=room?.players.find(p=>p.id===data.actor);if(p&&data.aim)p.aim=data.aim;
  if(data.target===W.net.id)transport.ui.toast('TAGGED · 5 seconds to reposition',2);else if(own&&data.target)transport.ui.toast('LASER TAG!',1.2);
 }
 A.render=()=>{if(isTag){itGlow(W.carMesh,A.locked&&A.mine);for(const [id,r]of W.net.remotes)itGlow(r.mesh,A.locked&&A.it===id);return}displayRig(W.carMesh,W.vehicle,me(),true);for(const [id,r]of W.net.remotes)displayRig(r.mesh,r.current,room?.players.find(p=>p.id===id),false);};
 A.receive=data=>{if(data.type==='laserState'){if(Number.isFinite(data.now))clockOffset=data.now-Date.now();if(data.mode!==mode||data.mapId!==W.mapId){C.go({map:data.mapId,match:data.code,mode:data.mode,menu:1});return;}room=data;code=data.code;boardKey='';if(roundNotice)roundNotice.hidden=data.phase!=='ended';if(A.gameAllowed){W.spawn={...A.spawn};if(lastPhase!==data.phase){if(opened)A.close();transport.ui.start();transport.ui.pause(false);}}else if(data.phase==='ended')showResults();lastPhase=data.phase;if(opened)render();if(board)board.hidden=!A.gameAllowed;if(control)control.hidden=!A.gameAllowed;}
  else if(data.type==='laserAimFrame'){for(const p of data.players||[]){const entry=room?.players.find(q=>q.id===p.id);if(entry)entry.aim=p.aim;}}
  else if(data.type==='laserSelected'){chosen={id:data.car,level:data.level};W.garage.selected=data.car;W.garage.levels??={};W.garage.levels[data.car]=data.level;W.changeCar(data.car).catch(e=>status(e.message));}
  else if(data.type==='laserSpawn'){const p=data.state;W.spawn={x:p.x,z:p.z,yaw:p.yaw};transport.ui.restore();transport.ui.buildings(data.hp);transport.applySpawn(p);aimYaw=0;aimPitch=0;}
  else if(data.type==='laserBeam')beam(data);else if(data.type==='laserError')status(data.message);else if(data.type==='laserKicked'){W.net.leave();}else if(data.type==='laserReward'){if(data.garage)C.applyGarage(data.garage);W.refreshIscoinDisplay?.();transport.ui.toast(label.toUpperCase()+' · +'+data.amount.toLocaleString()+' Aura',5);}};
 A.tick=(dt,keys,paused)=>{const now=performance.now();if(room&&A.locked&&clock()>=room.startAt&&room.phase==='countdown')room.phase='running';if(!isTag&&A.gameAllowed&&!paused&&!opened){const left=swap?'KeyA':'ArrowLeft',right=swap?'KeyD':'ArrowRight',up=swap?'KeyW':'ArrowUp',down=swap?'KeyS':'ArrowDown';aimYaw+=(Number(keys.has(left))-Number(keys.has(right))-stick.x)*2.1*dt;aimPitch=W.clamp(aimPitch+(Number(keys.has(up))-Number(keys.has(down))-stick.y)*1.25*dt,-1.2,1.2);if(now-lastAim>100){send({type:'laserAim',yaw:aimYaw,pitch:aimPitch,relative:true});lastAim=now;}if(heldFire||keys.has('Space'))fire();}
  if(board&&room&&A.gameAllowed&&!resultsVisible){const protectedFor=Math.max(0,((me()?.protectedUntil||0)-clock())/1000),remaining=Math.max(0,Math.ceil((room.endAt-clock())/1000)),countdown=Math.ceil((room.startAt-clock())/1000),ended=room.phase==='ended'||remaining===0,key=[countdown>0?countdown:remaining,room.score.red,room.score.blue,Math.ceil(protectedFor*10),me()?.tags,ended].join(':');board.hidden=false;

  if(isTag){
   const it=room.players.find(q=>q.id===room.it),mine=room.it===W.net.id,k=key+room.it;
   if(boardKey!==k){boardKey=k;board.innerHTML=`<b class="red">${mine?'YOU’RE IT':E(it?.name||'…')+' IS IT'}</b><div><small>${ended?'ROUND OVER':countdown>0?'STARTING IN':'TIME LEFT'}</small><strong role="timer">${countdown>0?countdown:Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0')}</strong></div><b>${mine?'+10%':protectedFor>0?'SAFE '+Math.ceil(protectedFor)+'s':'EVADE'}</b><small class="laser-personal">${room.range?W.units.length(room.range,0)+' radius':'Car contact'} · ${me()?.tags||0} passes</small>`}
   if(roundNotice){roundNotice.hidden=!ended&&(!mine||clock()-room.since>2200||countdown>0);roundNotice.textContent=ended?'ROUND OVER':'YOU’RE IT!'}
   return
  }

   if(key!==boardKey){boardKey=key;board.innerHTML='<b class="red">RED '+room.score.red+'</b><div><small>'+(ended?'ROUND OVER':countdown>0?'STARTING IN':'TIME LEFT')+'</small><strong role="timer" aria-live="off">'+(countdown>0?countdown:Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0'))+'</strong></div><b class="blue">BLUE '+room.score.blue+'</b><small class="laser-personal">'+(protectedFor>0?'TAGGED · '+protectedFor.toFixed(1)+'s':me()?.team?.toUpperCase()+' TEAM · '+(me()?.tags||0)+' TAGS')+'</small>';}
   if(roundNotice){roundNotice.hidden=!ended;if(ended)roundNotice.textContent=room.phase==='ended'?'ROUND OVER · '+(room.winner?room.winner.toUpperCase()+' TEAM WINS':'DRAW'):'ROUND OVER · Waiting for results…';}
  }};
 A.init=value=>{transport=value;document.body.classList.add('laser-mode');for(const id of ['garageBtn','garageMenuBtn'])if($(id)){$(id).hidden=true;$(id).style.display='none';}roundNotice=document.createElement('div');roundNotice.id='laserRoundNotice';roundNotice.hidden=true;roundNotice.setAttribute('role','status');roundNotice.setAttribute('aria-live','assertive');document.body.append(roundNotice);board=document.createElement('div');board.id='laserScoreboard';board.className='laser-scoreboard';board.hidden=true;board.setAttribute('aria-label','Laser Tag scores and round timer');document.body.append(board);if(!isTag){makeControls();const settings=document.createElement('label');settings.className='laser-pause-settings';settings.innerHTML='<input id="laserPauseSwap" type="checkbox" '+(swap?'checked':'')+'> Laser Tag: arrows drive, WASD aims';$('daylight')?.parentElement?.insertAdjacentElement('afterend',settings);$('laserPauseSwap').onchange=e=>setSwap(e.target.checked);} $('roomBtn').textContent='LASER TAG ROOM';$('friendsBtn').textContent=label.toUpperCase()+' ROOM';$('startBtn').hidden=true;$('startBtn').style.display='none';$('friendsBtn').classList.add('laser-main-entry');const oldDraw=W.net.renderChat;W.net.renderChat=camera=>{oldDraw?.(camera);$('roomBtn').textContent=W.net.active?'ROOM · '+code:label;};showModal();if(C.account)transport.connect(code);};
})();
