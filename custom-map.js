(()=>{'use strict';const W=Isla,C=IslaCommunity,M=IslaMaker,A=IslaMakerAssets,T=THREE;
 W.prepareCommunity=async()=>{await C.init();const view=C.query.get('view');if(view){await C.openView(view);return true;}if(C.query.get('map')==='custom'){
   let document,info;if(C.query.has('draft')){const draft=await C.draft(C.query.get('draft'));if(!draft||draft.deleted)throw Error('This draft could not be found. Open it from Map Maker.');document=draft.document;info={name:draft.name||'Untitled map',approved:false,id:null,draft:draft.id};}else{const data=await C.api('maps/document?id='+encodeURIComponent(C.query.get('level')||''));document=data.document;info=data.map;}C.custom={document:M.validate(document),info};configure(C.custom.document,info);
  }C.installGarage();return false;};
 W.afterCommunityStart=()=>{C.menu();if(W.auraDisabled)document.querySelector('.aura-heading').textContent='PRACTICE · NO AURA';const pause=document.querySelector('#pause .menu-actions'),back=document.createElement('button');back.textContent=C.custom?.info.draft?'Back to editor':C.custom?'Map details':'Main menu';back.onclick=async()=>{if(!C.custom?.info.draft)await C.flush();C.go(C.custom?.info.draft?{view:'editor',id:C.custom.info.draft,resume:1}:C.custom?{view:'map',id:C.custom.info.id}:{menu:1,map:W.mapId});};back.id='communityBackBtn';pause.before(back);
  if(C.custom?.info.draft){document.body.classList.add('test-driving');
   const home=document.createElement('button');home.id='makerHomeBtn';home.textContent='Map Maker home';
   home.onclick=()=>C.go({view:'maker'});
   const links=document.createElement('div');links.className='maker-return';back.before(links);links.append(back,home);
   const quick=home.cloneNode(false);quick.id='makerHomeQuick';quick.title='Map Maker home';quick.setAttribute('aria-label',quick.title);
   quick.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9"/></svg><span>Map Maker</span>';
   quick.onclick=home.onclick;
   const direct=back.cloneNode(true);direct.id='backToEditorBtn';direct.textContent='← Back to editor';direct.setAttribute('aria-label','Back to editor');direct.onclick=back.onclick;document.getElementById('header').prepend(direct);const retry=document.createElement('button');retry.id='retryTestBtn';retry.textContent='↻ Retry test';retry.onclick=()=>W.resetVehicle(true);direct.after(retry,quick);}
  if(C.custom?.info.draft){for(const id of ['friendsBtn','roomBtn']){const b=document.getElementById(id);b.disabled=true;b.title='Share this map before opening its global room.';}document.getElementById('startBtn').click();}else if(C.query.has('join'))document.getElementById('friendsBtn').click();
 };
 function configure(map,info){const height=M.field(map),half=map.size/2,roads=M.roads(map),bins=new Map();W.auraDisabled=!info.approved;W.customMap=map;const testStart=info.draft&&C.query.get('test')==='1'?C.readWorkshop?.(info.draft,map)?.start:null;W.placeName=()=>info.name;W.mapId='custom:'+ (info.id||info.draft);W.mapInfo={name:info.name,short:info.name,index:0};W.mapBounds={x:-half,z:-half,size:map.size};Object.assign(W,{span:map.size,depth:map.size,minX:-half,minZ:-half,N:129,NZ:129});const sp=map.objects.find(o=>o.type==='spawn');W.spawn=M.spawnPoint(map);W.vehicle.lastSafe={...W.spawn};W.bridge={start:1e9,end:1e9+1,length:0};W.bridgeSurface=W.approachSurface=()=>null;W.mapGroundColor=(x,z,h,slope,color)=>A.groundColor(map,h,color);
  for(const r of roads)r.samples.forEach((p,index)=>{p.road=r;p.index=index;const key=Math.floor(p.x/32)+','+Math.floor(p.z/32);if(!bins.has(key))bins.set(key,[]);bins.get(key).push(p);});
  W.nearestRoad=(x,z,range=1)=>{let p=null,d=Infinity;const cx=Math.floor(x/32),cz=Math.floor(z/32);for(let a=-range;a<=range;a++)for(let b=-range;b<=range;b++)for(const q of bins.get((cx+a)+','+(cz+b))||[]){const v=Math.hypot(q.x-x,q.z-z);if(v<d){d=v;p=q;}}return {p,d};};W.height=height;W.driveHeight=(x,z)=>{const n=W.nearestRoad(x,z);return height(x,z)+(n.p&&!M.raised(n.p.road.object||{rotation:0})&&!n.p.road.offset&&n.d<n.p.width/2?.16:0);};W.trafficHeight=(x,z)=>Math.max(W.driveHeight(x,z),W.makerRoadHeight?.(x,z)??-Infinity);W.installMakerDriving?.([...roads.filter(r=>r.object&&(M.raised(r.object)||r.offset)),...map.objects.filter(o=>o.type==='ramp'&&(M.raised(o)||o.locked===false)).flatMap(o=>M.objectRoads(o,height))],height);W.groundType=(x,z)=>map.paint[Math.floor(x)+','+Math.floor(z)]||height.material?.(x,z)||map.template;
  W.initTerrain=()=>{W.roads=roads;W.step=map.size/(W.N-1);W.heights=new Float32Array(W.N*W.NZ);for(let z=0;z<W.NZ;z++)for(let x=0;x<W.N;x++)W.heights[z*W.N+x]=height(x*W.step-half,z*W.step-half);};
  W.makeBridge=W.makeRuizDetails=W.makeRoadDetails=W.makeRoadStrip=()=>{};W.customRoadMarkings=true;
  W.makeBuildings=scene=>{W.buildings=[];W.colliders=[];for(const plan of M.buildingPlans(map)){const group=A.object(plan.object,height),b={...plan,hp:100,maxHp:100,group,wall:group.userData.wall,collapsed:false,lastHit:-10,cracks:[],color:plan.object.color};W.buildings.push(b);W.colliders.push(b);scene.add(group);}};
  W.makeVegetation=scene=>{W.trees=[];W.grass=new T.Group();scene.add(W.grass);for(const o of map.objects.filter(o=>M.types[o.type].group==='Nature')){const group=A.object(o,height);group.userData.dynamic=true;scene.add(group);if(['palm','pine','oak'].includes(o.type)){const tree={kind:'tree',x:o.x,z:o.z,y:height(o.x,o.z)+o.y,r:.55*o.scale,h:M.types[o.type].h*o.scale,treeId:W.trees.length,customGroup:group,parts:[],rotation:o.rotation,pitch:o.pitch||0,roll:o.roll||0};W.trees.push(tree);W.colliders.push(tree);}else if(o.type==='cactus')W.colliders.push({...A.collider(o,height),owner26:o.id});else if(o.type==='rock')W.colliders.push(W.registerRock({kind:'rock',x:o.x,z:o.z,y:height(o.x,o.z)+o.y,r:2*o.scale,customGroup:group}));}};
  const fall=W.fellTree,restore=W.restoreTrees;W.fellTree=(tree,dx,dz,remote)=>{if(tree?.customGroup&&!tree.collapsed){const dir=new T.Vector3(dx||1,0,dz||0).normalize();tree.customGroup.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);}fall(tree,dx,dz,remote);};W.restoreTrees=()=>{restore();for(const t of W.trees)if(t.customGroup)t.customGroup.rotation.set(t.pitch,t.rotation,t.roll,'YXZ');};
  W.planRamps=()=>{W.ramps=map.objects.filter(o=>o.type==='ramp'&&!M.raised(o)&&o.locked!==false).map((o,i)=>({id:i+1,color:o.color||M.defaultColor('ramp'),kind:'ramp',x:o.x,z:o.z,y:height(o.x,o.z)+o.y-.5,h:6*o.scale+2,baseY:height(o.x,o.z)+o.y,yaw:o.rotation,co:Math.cos(o.rotation),si:Math.sin(o.rotation),w:9*o.scale*(o.sx||1),d:24*o.scale*(o.sz||1),rise:6*o.scale*(o.sy||1),openFrame:true,deckThickness:.28*o.scale,supportAlong:[12*o.scale,22*o.scale],supportGround:true}));return W.ramps;};
  const paths=M.trafficPaths(map);W.initCityTraffic=(route,place)=>{W.traffic=[];W.trafficRoutes=[];for(const {object:o,points,lane}of paths){const r=route(points);if(r.length<1)continue;W.trafficRoutes.push(r);const t={id:W.traffic.length,route:r,distance:0,direction:1,cruise:11,speed:11,lane,size:o.scale,offsetX:0,offsetZ:0,driftX:0,driftZ:0,stun:0,w:1.9*o.scale,d:4.4*o.scale,color:o.color||'#c5bfae',x:0,y:0,z:0,yaw:0,vx:0,vz:0};W.traffic.push(t);place(t);}};
  
 W.lavaAt=(x,z)=>height.lava(x,z)?{y:.065}:null;
 const sim=W.makerDynamics=M.dynamics(map,height),bindings=new Map(),unlocked=map.objects.filter(o=>o.locked===false);
 function link(scene){
  scene.traverse(g=>{if(g.userData?.objectId)bindings.set(g.userData.objectId,g)});
  let dirty=false,roadDirty=false;
  const byId=new Map(W.buildings.map(b=>[b.object?.id,b]));
  for(const b of sim.bodies){
   const o=b.o;
   if(b.building)b.buildingRef=byId.get(o.id);
   if(b.fixed)continue;
   const building=byId.get(o.id),g=building?.group||bindings.get(o.id),collider=building||W.colliders.find(c=>c.customGroup===g&&g||c.owner26===o.id);
   if(g)g.userData.dynamic=true;
   const rr=b.road?roads.filter(r=>r.objectId===o.id):[],meshes=rr.map(r=>r.visual26);
   let last={...b.p};
   b.sync=()=>{
    if(building?.collapsed||collider?.collapsed){b.dead=true;return}
    let x=b.x-last.x,y=b.y-last.y,z=b.z-last.z;
    if(Math.abs(x)+Math.abs(y)+Math.abs(z)<.0001)return;
    last={x:b.x,y:b.y,z:b.z};
    const move=p=>{p.x+=x;p.y+=y;p.z+=z};
    if(g)move(g.position);
    if(collider){move(collider);if(collider.obb)move(collider.obb.origin);dirty=true}
    if(o.type==="ramp"){o.x+=x;o.z+=z;o.y+=y+height(o.x-x,o.z-z)-height(o.x,o.z);roadDirty=true}if(rr.length){for(let r of rr){r.offset+=y;r.conform=false;for(let p of r.samples)move(p)}for(const m of meshes)if(m)move(m.position);roadDirty=true}
   }
  }
  sim.bindProps(W.v24Props);const advance=W.stepVehicle;
  W.stepVehicle=(dt,input,time)=>{
   const c=W.vehicle,s=W.getCarSpec();
   if(!W.net?.active&&(!W.split?.active||W.split.index===0))sim.step(dt,W.split?.active?W.split.players.map(p=>({state:p.vehicle,spec:p.spec})):[{state:c,spec:s}]);
   if(dirty){W.buildCollisionIndex?.();dirty=false}
   if(roadDirty){W.installMakerDriving?.([...roads.filter(r=>r.object&&(M.raised(r.object)||r.offset)),...map.objects.filter(o=>o.type==="ramp"&&(M.raised(o)||o.locked===false)).flatMap(o=>M.objectRoads(o,height))],height);roadDirty=false}
   advance(dt,input,time);sim.collide(c,s,false);
   if(lavaMesh.material?.uniforms)lavaMesh.material.uniforms.uTime.value=time;
  };
 }
 let lavaMesh;

 const baseWorld=W.makeWorld;W.makeWorld=(scene,renderer)=>{baseWorld(scene,renderer);if(W.terrain){scene.remove(W.terrain);A.dispose(W.terrain);}scene.add(A.terrain(map,height),A.paint(map,height),lavaMesh=A.hotSurface(map,height));for(let o of map.objects)if(M.types[o.type].group==="Basics"||o.type==="car"&&o.locked||o.locked&&["foam","basketball","soccerball","bowlingball"].includes(o.type))scene.add(A.object(o,height,true));for(const r of roads){scene.add(r.visual26=A.roadMesh(r,height));if(r.object?.locked===false){r.visual26.userData.dynamic=true;continue}for(const p of M.roadSupports(r,height))W.colliders.push({kind:'iron',x:p.x,z:p.z,y:p.y,w:p.w,d:p.w,h:p.h,yaw:0});}for(const o of map.objects.filter(o=>M.types[o.type].group==='Signs'||o.type==='fence'||o.type==='lamp'||o.type==='ramp'&&(M.raised(o)||o.locked===false)))scene.add(A.object(o,height));scene.add(A.horizon(map));for(const o of map.objects.filter(o=>o.type==='fence'))W.colliders.push({...A.collider(o,height),owner26:o.id});for(const o of map.objects.filter(o=>o.type==='lamp')){const bounds=M.objectBounds(o,height);W.colliders.push({kind:'lamp',owner26:o.id,x:(bounds.min.x+bounds.max.x)/2,z:(bounds.min.z+bounds.max.z)/2,y:bounds.min.y,w:bounds.max.x-bounds.min.x,d:bounds.max.z-bounds.min.z,h:bounds.max.y-bounds.min.y,yaw:0,obb:{origin:M.point(o,{x:0,y:0,z:0},height),axes:[M.rotate(o,{x:1,y:0,z:0}),M.rotate(o,{x:0,y:1,z:0}),M.rotate(o,{x:0,y:0,z:1})],w:.35*o.scale,h:7.7*o.scale,d:.35*o.scale}});}W.mapLamps=IslaDaylight.lamps(scene);W.mapLamps.scan(scene);link(scene);W.installLava();};
  // Only retain stable, dry recovery positions. Roads can be lowered underwater too.
  const deckAt=(x,z)=>{const a=W.nearestRoad(x,z);return M.isBridge(a.p?.road?.object)?W.makerRoadHeight?.(x,z,.1)??-Infinity:-Infinity;};
  const isSafe=p=>{if(!p||Math.abs(p.x)>half-4||Math.abs(p.z)>half-4)return false;if(deckAt(p.x,p.z)>0)return true;const h=height(p.x,p.z);return h>=.3&&[[3,0],[-3,0],[0,3],[0,-3]].every(([dx,dz])=>{const v=height(p.x+dx,p.z+dz);return v>=.3&&Math.abs(v-h)<=1.5;});};
  let lastDry=isSafe(W.spawn)?{...W.spawn}:null;
  W.safeRecoveryPoint=p=>{if(isSafe(p))return {...p};if(lastDry&&isSafe(lastDry))return {...lastDry};
   for(let radius=4;radius<=map.size;radius+=8)for(let i=0;i<24;i++){const a=i*Math.PI/12,q={x:W.spawn.x+Math.sin(a)*radius,z:W.spawn.z+Math.cos(a)*radius,yaw:W.spawn.yaw};if(isSafe(q)){lastDry=q;return {...q};}}
   return {...W.spawn};
  };
  let resetSerial=0;const reset=W.resetVehicle;W.resetVehicle=atStart=>{resetSerial++;reset(atStart);if(atStart){if(testStart)C.applyTestStart(W,testStart);else if(sp.y)W.vehicle.y=M.spawnPoint(map).y+.12;}if(!(atStart&&testStart)){const c=W.vehicle,deck=deckAt(c.x,c.z);if(deck>height(c.x,c.z))c.y=Math.max(deck+.12,c.y);}};
  const step=W.stepVehicle;W.stepVehicle=(dt,input,time)=>{const serial=resetSerial,from={x:W.vehicle.x,y:W.vehicle.y,z:W.vehicle.z};if(!W.stepMakerRoad?.(dt,input,time)){step(dt,input,time);if(!W.vehicle.wall&&serial===resetSerial)W.sweepMakerRoad?.(from);}const c=W.vehicle,limit=half-2;if(Math.abs(c.x)>limit){c.x=W.clamp(c.x,-limit,limit);c.vx=0;}if(Math.abs(c.z)>limit){c.z=W.clamp(c.z,-limit,limit);c.vz=0;}if(c.grounded&&c.waterMode==='dry'&&!c.ramp&&isSafe(c)){lastDry={x:c.x,z:c.z,yaw:c.yaw};c.lastSafe={...lastDry};}else if(lastDry)c.lastSafe={...lastDry};};
  W.bindMapMenu=()=>{const $=id=>document.getElementById(id);for(const id of ['mapName','place','mapCaption','roomMapName'])$(id).textContent=info.name;$('mapNumber').textContent='COMMUNITY';$('introTitle').textContent=info.name;$('introDescription').textContent=info.draft?(testStart?'Test from your chosen spot. Return to the editor whenever you like.':'Your creation. Ready for a test drive.'):info.description||'A world made by the community.';$('introSpecs').textContent=(info.approved?'★ Approved · Earn aura':'Practice · No aura')+' · Your garage · '+W.units.length(map.size);$('mapScale').textContent=W.units.distance(map.size);$('roomIntro').textContent='The global room for '+info.name+'.';$('mapNext').textContent='↗';$('mapNext').setAttribute('aria-label','Back to community maps');$('mapNext').onclick=()=>C.go({view:'search'});$('mapMenuBtn').onclick=()=>C.go(info.draft?{view:'editor',id:info.draft}:{view:'map',id:info.id});};
 }
})();
