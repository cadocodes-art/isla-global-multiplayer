const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),THREE=require('../public/three.min.js'),M=require('../public/maker-core.js');
const files=['world.js','islands.js','ramps.js','physics.js','garage.js','traffic.js','maps.js','peaks.js','player-rules.js','utility-cars.js','maker-core.js','maker-assets.js','maker-driving.js','custom-map.js'];
function object(type,id,x=0,z=0,extra={}){return {type,id,x,z,y:0,rotation:0,scale:1,...extra};}
async function world(map){const paint=new Proxy({measureText:s=>({width:s.length*38})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)}),ctx=vm.createContext({THREE,console,document:{createElement:()=>({getContext:()=>paint})},URLSearchParams,Map,Set});ctx.window=ctx;ctx.IslaCommunity={query:new URLSearchParams('?map=custom&draft=fixture'),init:async()=>{},draft:async()=>({id:'fixture',name:'V1.7 test',document:map}),installGarage:()=>{}};for(const f of files)vm.runInContext(fs.readFileSync(path.join(__dirname,'../public',f),'utf8'),ctx,{filename:f});const W=ctx.Isla;await W.prepareCommunity();W.initTerrain();const scene=new THREE.Scene();W.makeBuildings(scene);W.makeVegetation(scene);W.makeRamps(scene);W.makeTraffic(scene);W.buildCollisionIndex();W.resetVehicle(true);return {ctx,W,scene};}
const idle={gas:0,brake:0,steer:0,handbrake:false,boost:false};
test('slow loop approaches roll back or fall inside the loop without clipping or gaining energy',async()=>{
 const m=M.fresh();m.objects.push(object('loop','loop'));const {W}=await world(m);
 for(const speed of [4,12,20,30]){W.resetVehicle(true);Object.assign(W.vehicle,{x:0,y:4.28,z:0,vx:0,vy:0,vz:speed,yaw:0});const energy=speed*speed/2+9.81*W.vehicle.y;let peak=4,descended=false;
  for(let i=0;i<1500;i++){W.stepVehicle(1/120,idle,i/120);const c=W.vehicle;peak=Math.max(peak,c.y);descended||=c.y<peak-.2;if(c.y>4.6)assert(Math.hypot(c.y-28,c.z)<24.1,'Car crossed the loop at speed '+speed+' step '+i);assert(.5*(c.vx*c.vx+c.vy*c.vy+c.vz*c.vz)+9.81*c.y<energy+3,'Unpowered car gained energy at speed '+speed);}
  assert(peak>4.3);assert(descended,'Slow car must roll or fall back down at speed '+speed);
 }
});
test('a slow airborne car cannot tunnel outward through the loop side',async()=>{
 const m=M.fresh();m.objects.push(object('loop','loop'));const {W}=await world(m);Object.assign(W.vehicle,{x:0,y:28,z:23.2,vx:0,vy:-1,vz:12,yaw:0,grounded:false,roadMode:false,roadFrame:null});
 for(let i=0;i<180;i++){W.stepVehicle(1/120,idle,i/120);const c=W.vehicle;if(c.y>4.6)assert(Math.hypot(c.y-28,c.z)<24.1,'Airborne car tunneled through the road at step '+i);assert(Math.hypot(c.vx,c.vy,c.vz)<30,'Collision must not launch the car');}
});
test('scaled and turned loops stay solid at low speed with larger physics steps',async()=>{
 for(const scale of [.25,4]){const yaw=.8,r=24*scale,m=M.fresh();m.objects.push(object('loop','loop',0,0,{scale,rotation:yaw}));const {W}=await world(m);Object.assign(W.vehicle,{x:Math.sin(yaw)*(r-.5),y:4+r,z:Math.cos(yaw)*(r-.5),vx:Math.sin(yaw)*8,vy:-1,vz:Math.cos(yaw)*8,yaw,grounded:false,roadMode:false,roadFrame:null});
  for(let i=0;i<180;i++){W.stepVehicle(1/60,idle,i/60);const c=W.vehicle,z=c.x*Math.sin(yaw)+c.z*Math.cos(yaw);if(c.y>4.6)assert(Math.hypot(c.y-4-r,z)<r+.1,'Clipped at scale '+scale+' step '+i);}
 }
});
function onRoad(W,road,localZ,speed){
 const h=M.field(W.customMap),up=new THREE.Vector3(...Object.values(M.rotate(road,{x:0,y:1,z:0}))),forward=new THREE.Vector3(...Object.values(M.rotate(road,{x:0,y:0,z:1}))),p=M.point(road,{x:0,y:0,z:localZ},h);
 Object.assign(W.vehicle,{x:p.x+up.x*.28,y:p.y+up.y*.28,z:p.z+up.z*.28,vx:forward.x*speed,vy:forward.y*speed,vz:forward.z*speed,yaw:road.rotation,roadMode:false,roadFrame:null,grounded:true,waterMode:'dry'});
 return {up,forward};
}

test('open raised road ends release the car forwards and backwards instead of pinning it to an edge',async()=>{
 for(const [speed,pitch,yaw] of [[8,-.35,0],[60,-.35,.8],[-12,-.35,.8],[12,0,0]]){
  const map=M.fresh(),road=object('straight','open-road',0,0,{y:12,pitch,rotation:yaw});map.objects.push(road);const {W}=await world(map),direction=Math.sign(speed);onRoad(W,road,direction*8,speed);
  let airborne=false,travel=0;for(let i=0;i<240;i++){W.stepVehicle(1/120,{...idle,gas:speed>0?1:0,brake:speed<0?1:0},i/120);airborne||=!W.vehicle.grounded;travel=Math.max(travel,direction*(W.vehicle.x*Math.sin(yaw)+W.vehicle.z*Math.cos(yaw)));}
  assert(airborne,'Car must leave the open end at speed '+speed);assert(travel>10*Math.cos(pitch)+3,'Car must clear the road end; travel='+travel+' at speed '+speed);
 }
});

test('reversing down a tilted road transfers onto solid terrain before reaching its buried half',async()=>{
 for(const yaw of [0,.8]){const map=M.fresh(),road=object('straight','tilted',0,0,{pitch:-.5,rotation:yaw});map.objects.push(road);const {W}=await world(map);onRoad(W,road,5,-14);let lowest=Infinity;
  for(let i=0;i<240;i++){W.stepVehicle(1/120,{...idle,brake:1},i/120);const c=W.vehicle;lowest=Math.min(lowest,c.y-W.height(c.x,c.z));assert.equal(c.waterMode,'dry');}
  assert(lowest>=.03,'Car must stay above terrain, clearance='+lowest);assert(!W.vehicle.roadMode);assert(W.vehicle.grounded);
 }
});

test('connected tilted road pieces keep contact across their shared edge',async()=>{
 const map=M.fresh(),road=object('straight','first',0,0,{y:12,pitch:-.35,rotation:.8}),offset=M.rotate(road,{x:0,y:0,z:20});map.objects.push(road,object('straight','second',offset.x,offset.z,{y:12+offset.y,pitch:road.pitch,rotation:road.rotation}));const {W}=await world(map);onRoad(W,road,8,14);
 for(let i=0;i<100;i++){W.stepVehicle(1/120,{...idle,gas:1},i/120);assert(W.vehicle.roadMode,'Connected seam must not launch the car at step '+i);}
 assert(W.vehicle.x*Math.sin(road.rotation)+W.vehicle.z*Math.cos(road.rotation)>12);
});
test('V1.7 transforms, signs and colors round-trip while old maps still load',()=>{const m=M.fresh();m.objects.push(object('signOverpass','sign',10,20,{y:1.524,pitch:.4,roll:-.6,rotation:1.7,text:'<b>Literal text</b>\nEnjoy the loop!',color:'#fa2244',customColor:true}));const saved=M.validate(JSON.parse(JSON.stringify(m))),o=saved.objects[1];assert.equal(o.y,1.524);assert.equal(o.pitch,.4);assert.equal(o.roll,-.6);assert.equal(o.text,m.objects[1].text);assert.equal(o.color,'#fa2244');assert(saved.objects[1].customColor);assert.equal(saved.objects[0].pitch,0);for(const change of [{text:'x'.repeat(76)},{pitch:NaN},{y:651},{roll:Infinity}])assert.throws(()=>M.validate({...m,objects:[m.objects[0],{...m.objects[1],...change}]}));assert.doesNotThrow(()=>M.validate({...m,objects:[m.objects[0],{...m.objects[1],text:'x'.repeat(75)}]}));});
test('road geometry and automatic iron supports match elevation and all three axes',async()=>{const m=M.fresh();m.objects.push(object('straight','road',0,0,{y:20,pitch:.35,roll:.2,rotation:.7}));const {ctx,W}=await world(m),road=M.roads(M.validate(m))[0],corners=M.roadCorners(road,M.field(m)),supports=M.roadSupports(road,M.field(m));assert(supports.length>=2);assert(supports.every(p=>p.h>1));assert(corners[0][0].y!==corners[0][1].y);const mesh=ctx.IslaMakerAssets.roadMesh(road,M.field(m));let positions;mesh.traverse(o=>{if(o.geometry?.attributes.color)positions=o.geometry.attributes.position;});assert.equal(positions.getX(0),Math.fround(corners[0][0].x));assert.equal(positions.getY(0),Math.fround(corners[0][0].y));assert(W.makerRoadTriangles.length>0);});
test('cars can drive below an elevated road without snapping up, then drive on its deck',async()=>{const m=M.fresh();m.objects.push(object('straight','bridge',0,0,{y:20,scale:4}));const {W}=await world(m);Object.assign(W.vehicle,{x:0,z:0,y:4.12,vz:10});for(let i=0;i<30;i++)W.stepVehicle(1/120,idle,i/120);assert(W.vehicle.y<5);Object.assign(W.vehicle,{x:0,z:0,y:24.28,vx:0,vy:0,vz:10});for(let i=0;i<60;i++)W.stepVehicle(1/120,{...idle,gas:1},i/120);assert(W.vehicle.roadMode);assert(Math.abs(W.vehicle.y-24.28)<.01);assert(W.vehicle.z>4);});
test('a fast car completes a vertical loop with its wheels following the road; a slow inverted car falls',async()=>{const m=M.fresh();m.objects.push(object('loop','loop'));const {W}=await world(m);Object.assign(W.vehicle,{x:0,z:0,y:4.28,vx:0,vy:0,vz:60,yaw:0});let peak=0,inverted=false,returned=false;for(let i=0;i<600;i++){W.stepVehicle(1/120,{...idle,gas:1},i/120);peak=Math.max(peak,W.vehicle.y);if(W.vehicle.roadFrame?.up.y<-.9)inverted=true;if(inverted&&W.vehicle.y<6&&W.vehicle.roadMode)returned=true;}assert(peak>50,'Peak reached: '+peak);assert(inverted,'Car must follow the underside at the top');assert(returned,'Car must return to the bottom after the loop');Object.assign(W.vehicle,{x:0,y:52.04,z:0,vx:0,vy:0,vz:-2,roadFrame:null,roadMode:false});W.stepVehicle(1/120,idle,10);assert(!W.vehicle.roadMode);assert(W.vehicle.vy<0);});
test('raised trees and rotated buildings use the same locations as their saved server plans',async()=>{const m=M.fresh();m.objects.push(object('pine','tree',20,20,{y:8,color:'#e02580',customColor:true}),object('home1','house',40,40,{y:10,pitch:.5,roll:.4}),object('signSmall','sign',0,0,{text:'Road closed',color:'#1122ff',customColor:true}));const {W,ctx,scene}=await world(m),data=M.worldData(M.validate(m));assert.equal(W.trees[0].y,12);assert.equal(data.trees[0].y,12);assert(W.buildings[0].obb);assert.equal(W.buildings[0].y,data.buildings[0].y);const sign=ctx.IslaMakerAssets.object(M.validate(m).objects[3],M.field(m),true);assert(sign.children.some(c=>c.material?.map));const tree=scene.children.find(c=>c.userData.objectId==='tree');assert.equal(tree.position.y,12);const expected=new THREE.Color('#e02580').convertSRGBToLinear();assert(tree.children.some(c=>c.material?.color?.getHex()===expected.getHex()));});
test('traffic stays on raised horizontal roads and does not join a road below at an overpass',()=>{const m=M.fresh();for(const y of [0,20])for(const z of [-20,0,20])m.objects.push(object('straight','r'+y+z,0,z,{y}));m.objects.push(object('car','car',0,0,{y:20}));const graph=M.network(m);const at0=graph.nodes.findIndex(p=>p.x===0&&p.z===0&&p.y===4),at20=graph.nodes.findIndex(p=>p.x===0&&p.z===0&&p.y===24);assert(at0>=0&&at20>=0);assert(!graph.edges[at0].has(at20));const data=M.worldData(m);assert.equal(data.traffic.length,1);assert(data.routes[0].lanes[0].every(p=>p[1]>=24));});

test('ramp paint is retained in the driving map',async()=>{const m=M.fresh();m.objects.push(object('ramp','ramp',20,20,{color:'#ed24aa',customColor:true}));const {W}=await world(m),expected=new THREE.Color('#ed24aa').convertSRGBToLinear();assert(W.ramps[0].group.children.some(c=>c.material?.color?.getHex()===expected.getHex()));});

test('two fingers pinch and pan without placing an object, and cancellation releases the gesture',()=>{const source=fs.readFileSync(path.join(__dirname,'../public/map-editor.js'),'utf8'),snippet=source.slice(source.indexOf('  const pointers=new Map()'),source.indexOf("  canvas.addEventListener('wheel'")),canvas={setPointerCapture(){}},context=vm.createContext({Map,Math,M,canvas,op:null,beginOp:()=>false,endOp:()=>false,radius:100,theta:0,map:{size:1024},target:{x:0,z:0},drag:null,pendingPaste:null,pasteGhost:null,selectionMode:'object',hideBox(){},testActive:false,nav:'select',mode:'build',C:{panEditorView:(t,x,y,theta,r)=>{t.x+=x*r*.0017;t.z+=y*r*.0017;}},refreshGrid(){},hit:()=>null,placed:0,place(){context.placed++;},select(){},$:()=>({})});vm.runInContext(snippet,context);const event=(pointerId,clientX,clientY)=>({pointerId,clientX,clientY,button:0});canvas.onpointerdown(event(1,0,0));canvas.onpointerdown(event(2,100,0));canvas.onpointermove(event(2,200,0));assert.equal(context.radius,50);assert(context.target.x>0);canvas.onpointerup(event(1,0,0));canvas.onpointerup(event(2,200,0));assert.equal(context.placed,0);canvas.onpointerdown(event(3,40,40));canvas.onpointercancel(event(3,40,40));canvas.onpointerup(event(3,40,40));assert.equal(context.placed,0);canvas.onpointerdown(event(4,40,40));canvas.onpointerup(event(4,40,40));assert.equal(context.placed,1);});

test('V2.65 four bridge styles have driveable, solid decks, railings and underwater supports',async()=>{
 for(const type of ['bridgeConcrete','bridgeTruss','bridgeWood','bridgeSuspension']){
  const m=M.fresh('ocean'),h=M.field(m);
  const v=M.bridgeFrom(object(type,'crossing'),{x:0,y:1,z:-45},{x:0,y:1,z:45},h);m.objects.push(v);
  const checked=M.validate(m);const r=M.roads(checked)[0];assert.equal(r.object.locked,true);assert(M.roadSupports(r,h).some(p=>p.h>18));
  const {W}=await world(checked);const c=W.vehicle;assert(c.y>1);
  Object.assign(c,{vz:12,grounded:true});for(let i=0;i<240;i++)W.stepVehicle(1/120,idle,i/120);
  assert(c.z>19&&c.roadMode&&c.y>1&&c.waterMode==='dry');
  Object.assign(c,{x:2.9,vx:15,vz:0,yaw:Math.PI/2,roadFrame:null});for(let i=0;i<55;i++)W.stepVehicle(1/120,idle,i/120);assert(c.x<3.5&&c.roadMode);
 }
});
test('V2.65 road end frames connect in three dimensions. Fence corners retain angle.',()=>{
 const m=M.fresh(),h=M.field(m),base=object('straight','base',0,0,{pitch:-.2,roll:.1}),point=M.ports(base,h)[1];m.objects.push(base);
 for(const type of ['curve','straight','cross','loop','bridgeWood']){
  const o=object(type,'target',type==='curve'?10:0,type==='loop'?10:20,{span:20}),v=M.snapTo(m,o,h);assert(v,type);
  assert(M.ports(v,h).some(t=>Math.hypot(t.x-point.x,t.y-point.y,t.z-point.z)<1e-5));
  if(!M.isBridge(o)){const a=M.ports(v,h).find(t=>Math.abs(t.z-point.z)<1e-4);assert(a.out.x*point.out.x+a.out.y*point.out.y+a.out.z*point.out.z<-.9999)}
 }
 const f=object('fence','fixed'),o=object('fence','loose',6,7,{rotation:Math.PI/2});m.objects.push(f);const v=M.snapTo(m,o,h);assert(v);assert.equal(v.rotation,o.rotation);assert(Math.abs(v.z-6)<1e-6);
});

test('V2.65 approach from land onto a level crossing or a sloping pier, both directions',async()=>{
 for(const end of [0,40])for(const sign of [-1,1]){
 const map=M.fresh('grass');map.objects[0].z=-48*sign;M.stamp(map,{mode:'water',soft:.35,strength:10,radius:30},0,0);
 const h=M.field(map);map.objects.push(M.bridgeFrom(object('bridgeConcrete','crossing'),{x:0,y:4,z:-40*sign},{x:0,y:Math.max(1,h(0,end)),z:end*sign},h));const {W}=await world(M.validate(map));const c=W.vehicle;c.vz=18*sign;c.yaw=sign<0?Math.PI:0;let road=false,minY=100;
 const goal=end?end+8:-2;
 for(let i=0;i<800&&c.z*sign<goal;i++){W.stepVehicle(1/120,{...idle,gas:1},i/120);road||=c.roadMode;minY=Math.min(minY,c.y)}
 assert(road&&minY>0&&c.z*sign>=goal&&c.waterMode==='dry');
 }
});
