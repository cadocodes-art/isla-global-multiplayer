
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),M=require(path.join(root,'public/maker-core.js')),V=require(path.join(root,'public/v24-shared.js'));
const obj=(id,type='cube',extra={})=>({id:String(id),type,x:0,z:0,rotation:0,scale:1,y:0,...extra});
test('legacy positions and new gravity use separate state, lock survives saving',()=>{
 const map=M.fresh();map.objects.push(obj(1,'cube',{y:25}),obj(2,'sphere',{x:55,y:20,locked:false}),obj(3,'cube',{x:85,locked:false,sy:2,sx:3}));
 const m=M.validate(map),d=M.dynamics(m,M.field(m));assert.equal(d.bodies[0].fixed,true);
 for(let i=0;i<160;i++)d.step(1/60,[]);
 assert.equal(d.bodies[0].y,29);assert.equal(d.bodies[1].y,4);assert.equal(m.objects[2].y,20);assert(d.bodies[2].mass>d.bodies[1].mass);
 d.step(1/60,[{state:{x:52,z:0,y:4,yaw:0,vx:45,vz:0},spec:{size:1}}]);d.step(1/60,[]);assert(d.bodies[1].x>55);
 const replica=M.dynamics(m,M.field(m));replica.apply(d.snapshot(true));assert.equal(replica.bodies[1].x,d.bodies[1].x)
});
test('water, lava, raising an island, paint and slope alignment survive round trip',()=>{
 let m=M.fresh('ocean'),brush={mode:'land',strength:6,radius:16,soft:.5};
 M.stamp(m,brush,0,0);M.stamp(m,{...brush,mode:'lava'},60,0);M.stamp(m,{...brush,mode:'paint',texture:'dirt'},0,0);
 m.objects.push(obj(5,'wall',{x:12,align:true}));m=M.validate(m);const h=M.field(m);assert.equal(h(0,0),6);assert.equal(h.material(0,0),'dirt');assert.equal(h.fluid(0,0),null);assert(h.lava(60,0));assert.equal(h.fluid(120,0),'water');assert(m.objects[1].roll!==0);
 M.stamp(m,{...brush,mode:'water'},60,0);assert.equal(M.field(m).fluid(60,0),'water');
});
test('the center of a loop and the inside of a cup are open',()=>{
 const map=M.fresh();map.objects.push(obj(1,'cup'),obj(2,'ring',{x:45}));const d=M.dynamics(map,M.field(map)),c={x:45,z:0,y:11,yaw:0,vx:0,vz:45};
 d.collide(c,{size:1},false);assert.equal(c.z,0);assert.equal(d.support({x:0,z:0,y:4.9,vy:0}).y,4.75)
});
test('unlocked cars must be on a road, old traffic can use a route, locked cars can float',()=>{
 const m=M.fresh();m.objects.push(obj(1,'car',{locked:false,y:8}));assert.throws(()=>M.validate(m),/road/);
 m.objects.push(obj(2,'straight',{y:8,locked:true}));assert(M.validate(m));m.objects[1].y=25;m.objects[1].locked=true;assert(M.validate(m));assert.equal(M.trafficPaths(m).length,0)
});
test('10,000 objects including the diamond and editable polygon faces',()=>{
 const m=M.fresh();for(let i=1;i<10000;i++)m.objects.push(obj(i,'polygon',{sides:8,rows:7,locked:false}));
 const v=M.validate(m);assert.equal(v.objects[1].rows,7);assert.equal(v.objects[1].sides,8);assert.equal(v.objects.length,10000);m.objects.push(obj(10000));assert.throws(()=>M.validate(m),/10,000/)
});
test('Inferno uses heat and leaves no trail across lava but forges on water',()=>{
 const s=V.stoneField(),car={x:0,y:0,z:0},spec={inferno:true,heatDuration:20,heatRecharge:10};
 for(let i=0;i<200;i++){car.x+=.5;s.forge(car,spec,.1,0,()=>-6,'hot',true,true)}
 assert.equal(s.patches.length,0);assert(Math.abs(s.drivers.get('hot').used-20)<.001);
 s.forge(car,spec,.1,0,()=>-6,'wet',true,false);assert(s.patches.length>0)
});

const edit=require('../public/maker-selection.js');
const props=(id,x,props={})=>({id,type:'cube',x,y:0,z:0,scale:1,rotation:0,align:true,...props});
const axes={scale:[1,1,1],angles:[0,0,0]};
const close=(v,w)=>assert(Math.abs(v-w)<1e-6,v+' should equal '+w);
test('V2.63 scales and turns a selection about its shared center without editing the originals',()=>{
 const m=M.fresh(),items=[props('a',-4),props('b',4,{sy:1.5})],h=M.field(m);
 const adjusted=edit.adjust(items,h,m.size,{scale:[2,2,.6],angles:[0,90,0]});
 close(adjusted[0].x,0);close(adjusted[0].z,8);close(adjusted[1].z,-8);
 close(adjusted[1].sy,3);close(adjusted[0].sz,.6);
 assert.equal(items[0].x,-4);assert.equal(items[1].sy,1.5);
 const saved=M.validate({...m,objects:[...m.objects,...adjusted]});
 close(saved.objects[1].rotation,Math.PI/2);close(saved.objects[2].sy,3);
});
test('V2.63 automatic tilt follows edits to a hill, manual tilt takes priority and reset restores it',()=>{
 const m=M.fresh();m.terrain.push({x:0,z:0,height:20,radius:40});const h=M.field(m);
 const [auto]=edit.adjust([props('hill',17)],h,m.size,axes);
 assert(auto.roll<-.1);
 const [manual]=edit.adjust([auto],h,m.size,{...axes,angles:[25,60,12],manual:true});
 const saved=M.validate({...m,objects:[...m.objects,manual]}).objects.at(-1);
 close(saved.pitch,25*Math.PI/180);close(saved.roll,12*Math.PI/180);assert(!saved.align);
 const [restored]=edit.adjust([manual],h,m.size,{...axes,reset:true});close(restored.roll,auto.roll);
});
test('V2.63 X and Z turns move elevated group members without changing their relative distance',()=>{
 const h=()=>4,items=[props('a',0),props('b',0,{y:12})];
 for(const angles of [[90,0,0],[0,0,90]]){
 const [a,b]=edit.adjust(items,h,1024,{...axes,angles});close(a.y,6);close(b.y,6);close(Math.hypot(a.x-b.x,a.z-b.z),12);assert(!a.align&&!b.align)
 }
});
test('V2.63 bounds reject the whole selection before anything can be saved',()=>{
 const h=()=>4;
 assert.throws(()=>edit.adjust([props('a',-450),props('b',450)],h,1024,{...axes,scale:[2,1,1]}),/inside the map/);
 assert.throws(()=>edit.adjust([props('a',-4,{sx:5}),props('b',4)],h,1024,{...axes,scale:[2,1,1]}),/dimension/);
});
test('V2.63 online and offline use one inspector and keep the new selection toolbox',()=>{
 const off=JSON.parse(fs.readFileSync(path.join(root,'offline/v24-source.json'),'utf8'));
 for(const js of [fs.readFileSync(path.join(root,'public/map-editor.js'),'utf8'),off.modules['map-editor.js']]){
 assert.match(js,/edToolbox/);assert.match(js,/Box Multiselect/);assert.match(js,/Tap Multiselect/);assert.doesNotMatch(js,/edBox|multi\|\|e.shiftKey/);assert.match(js,/edUniform/);assert.match(js,/S\.adjust\(/);
 assert.doesNotMatch(js,/Move step|data-nudge|edSlope|data-group-nudge|Rotate group|Scale group/);
 }
 for(const html of [fs.readFileSync(path.join(root,'public/index.html'),'utf8'),off.template]){
 assert.match(html,/V2\.66/);assert.doesNotMatch(html,/MAKE IT YOURS|first island run to maximum aura/);assert.match(html,/DRIVE WITHOUT LIMITS/);
 }
});

test('V2.63 both editions keep swipe panning, reverse only horizontal orbit and allow underside views while taps, drags, pinch and cancellation remain distinct',()=>{
 const vm=require('node:vm'),off=JSON.parse(fs.readFileSync(path.join(root,'offline/v24-source.json'),'utf8'));
 for(const js of [fs.readFileSync(path.join(root,'public/map-editor.js'),'utf8'),off.modules['map-editor.js']]){
  let placed=0;
  const canvas={setPointerCapture(){}},ctx={C:{toast(e){throw Error(e)}},M,canvas,op:null,beginOp:()=>false,endOp:()=>false,hit:()=>null,refreshGrid(){},hideBox(){},testActive:false,pendingPaste:null,pasteGhost:null,mode:'build',nav:'pan',drag:null,target:{x:0,y:35,z:0},radius:110,map:{size:1024},theta:0,phi:.8,place(){placed++}};
  vm.runInNewContext(js.slice(js.indexOf('C.panEditorView='),js.indexOf('C.openEditor='))+js.slice(js.indexOf('const pointers=new Map()'),js.indexOf("canvas.addEventListener('wheel'")),ctx);
  const ev=(x,y,id=1)=>({pointerId:id,clientX:x,clientY:y,button:0});
  for(const mode of ['pan','orbit']){
   ctx.nav=mode;canvas.onpointerdown(ev(20,20));canvas.onpointerup(ev(20,20));
   canvas.onpointerdown(ev(20,20));canvas.onpointermove(ev(40,30));
   if(mode==='pan'){assert(ctx.target.x<0&&ctx.target.z<0);close(ctx.target.y,35)}
   else {close(ctx.theta,-.12);close(ctx.phi,.74)}
   canvas.onpointermove(ev(20,20));canvas.onpointerup(ev(20,20));
   canvas.onpointerdown(ev(20,20));canvas.onpointercancel(ev(20,20));canvas.onpointerup(ev(20,20));
  }
  assert.equal(placed,2);
  ctx.nav='orbit';
  canvas.onpointerdown(ev(10,350));canvas.onpointermove(ev(10,50));canvas.onpointerup(ev(10,50));
  close(ctx.phi,2.6);assert(Math.cos(ctx.phi)<0);
  canvas.onpointerdown(ev(10,650));canvas.onpointermove(ev(10,10));canvas.onpointerup(ev(10,10));
  close(ctx.phi,Math.PI-.08);
  canvas.onpointerdown(ev(10,10));canvas.onpointermove(ev(10,650));canvas.onpointerup(ev(10,650));
  close(ctx.phi,.08);
  assert(js.includes('M.clamp(resume.phi,.08,Math.PI-.08)'));
  canvas.onpointerdown(ev(20,20));canvas.onpointerdown(ev(80,20,2));canvas.onpointermove(ev(140,20,2));
  close(ctx.radius,55);assert(ctx.target.x<0);
  canvas.onpointerup(ev(140,20,2));canvas.onpointerup(ev(20,20));assert.equal(placed,2);
 }
});

function refFixture(){
 const T=require(path.join(root,'public/three.min.js'));
 require(path.join(root,'public/reference-car.js'));
 const k=globalThis.IslaReferenceKit(T),rig=new T.Group(),up=new T.Vector3(0,1,0);
 function box(w,h,d,y=0){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial());m.position.y=y+h/2;return m}
 function part(m){m.updateMatrixWorld(true);return {id:'preview',group:m,bounds:new T.Box3().setFromObject(m)}}
 return {T,k,rig,up,box,part};
}
test('reference dimensions use full scale, visible parts and exclude the shadow',()=>{
 const {T,k,box}=refFixture(),root=new T.Group(),contact=box(10,1,10),hidden=box(30,30,30);
 hidden.visible=false;root.add(box(2,1,5,.23),hidden,contact);root.scale.setScalar(.4);
 const {dim,bounds}=k.measure({root,contact});
 assert.ok(dim.distanceTo(new T.Vector3(.8,.4,2))<1e-5);assert.equal(bounds.min.y,0);
});
test('reference distinguishes open tunnels, solid interiors and raised platforms',()=>{
 const {T,k,rig,up,box,part}=refFixture(),tunnel=new T.Group();
 const a=box(.4,4,12),b=a.clone();a.position.x=-1.5;b.position.x=1.5;tunnel.add(a,b,box(3.4,.3,12,2.3));
 const car=k.measure({root:box(2,1.5,5)}),p=new T.Vector3();
 k.pose(rig,p,up,0);assert.equal(k.blocked(rig,car,[part(tunnel)]),null);
 k.pose(rig,p,up,Math.PI/2);assert.ok(k.blocked(rig,car,[part(tunnel)]));
 const platform=part(box(15,7,15));
 assert.ok(k.blocked(rig,car,[platform]));k.pose(rig,p.set(0,7,0),up,0);
 assert.equal(k.blocked(rig,car,[platform],'preview'),null);
});
test('reference follows the terrain angle when yaw changes',()=>{
 const {k,T,rig,up}=refFixture(),n=k.normalAt((x,z)=>.3*x-.4*z,0,0);
 assert.ok(n.distanceTo(new T.Vector3(-.3,1,.4).normalize())<1e-5);
 for(const angle of [0,.5,2,4]){k.pose(rig,new T.Vector3(),n,angle);assert.ok(up.clone().applyQuaternion(rig.quaternion).distanceTo(n)<1e-5)}
});

test('V2.63 exact sizing endpoints, clipboard and uniform scaling',()=>{
 const m=M.fresh();m.objects.push(obj(31,'cube',{sx:.125,sy:8,sz:1}));
 const saved=M.validate(m),clip=edit.copy(saved,['31']);
 assert.equal(clip.objects[0].sx,.125);assert.equal(clip.objects[0].sy,8);
 for(const n of [.124,8.01]){m.objects[1].sx=n;assert.throws(()=>M.validate(m),/dimension/)}
 const full=edit.adjust([obj(32,'wall',{scale:2})],()=>4,1024,{scale:[.125,1,8],angles:[0,0,0]})[0];
 close(full.scale*full.sz,8);close(full.scale*full.sx,.125);
});
function driveSlab(angle,velocity,yaw=0,verticalSide=false,roof=false){
 const vm=require("node:vm"),terrain=()=>10,m=M.fresh(),cs=Math.cos(angle),sn=Math.sin(angle);
 const y=.12+15*sn-.625*cs;
 m.objects.push({id:"slab",type:roof?'home1':'cube',x:0,z:0,y,scale:1,pitch:-angle,rotation:yaw,sx:2,sy:roof?.15625:.125,sz:roof?3:6});
 const sim=M.dynamics(m,terrain),spec={size:1,grip:1,engine:1,mass:1};
 const W={clamp:M.clamp,mix:(a,b,t)=>a+(b-a)*t,colliders:[],customMap:m,makerDynamics:sim,debris:[],height:terrain,slope:()=>({x:0,z:0}),getCarSpec:()=>spec,nearestRoad:()=>({p:null,d:100}),vehicleGroundSupport:sim.support,driveHeight:(x,z)=>Math.max(10,sim.support({...W.vehicle,x,z})?.y??-Infinity)};
 vm.runInNewContext(fs.readFileSync(path.join(root,'public/physics.js'),'utf8'),{Isla:W});
 const c=W.vehicle,dir=verticalSide?-1:1,z=-19*dir,cos=Math.cos(yaw),sin=Math.sin(yaw);
 Object.assign(c,{x:z*sin,z:z*cos,y:10.12,yaw:verticalSide?yaw+Math.PI:yaw,vx:velocity*dir*sin,vz:velocity*dir*cos});
 const samples=[];
 for(let i=0;i<900;i++){
  sim.step(1/120,[{state:c,spec}]);
  W.stepVehicle(1/120,{gas:1,steer:0,brake:0},i/120);sim.collide(c,spec,false);
  const at=c.z*cos+c.x*sin;
  samples.push({at,y:c.y,vy:c.vy,speed:c.vz*cos+c.vx*sin,pitch:c.pitch,supported:c.grounded,expected:10.24+(at+15*cs+.625*sn)*sn/cs});
  if(at>15.5&&dir===1||verticalSide&&i>185)break;
 }
 return samples;
}

test('V2.63 cars climb rotated solids at low and high speed and keep momentum at the lip',()=>{
 for(const args of [[.30,4,0],[.40,26,.8],[.30,65,0],[.52,12,0],[.42,35,-.9,false,true]]){
  const path=driveSlab(...args),mid=path.filter(t=>Math.abs(t.at)<9);
  assert(mid.length>20);assert(mid.every(t=>t.supported&&Math.abs(t.y-t.expected)<.02&&t.speed>0));
  assert(path.at(-1).at>15&&path.at(-1).vy>1);
 }
});
test('V2.63 the underside stays open and a tall side blocks a car',()=>{
 const path=driveSlab(.45,26,0,true);
 assert(path.some(t=>t.at<10&&t.at>8&&t.y<11));
 const map=M.fresh();map.objects.push(obj(4,'cube',{pitch:-.2}));
 const sim=M.dynamics(map,()=>4),c={x:0,y:4.12,z:-4.4,vx:0,vy:0,vz:16,yaw:0};
 sim.collide(c,{size:1},false);assert(c.z< -4.4&&c.vz<.1);
});
test('V2.63 a turned wall supports a car on its broad side and collapsed roofs disappear',()=>{
 const map=M.fresh();map.objects.push(obj(9,'wall',{pitch:Math.PI/2}),obj(8,'home1',{x:30,pitch:.2}));
 const sim=M.dynamics(map,()=>4),c={x:0,z:3,y:4.45,vy:0};
 close(sim.support(c).y,4.325);
 c.x=30;c.z=0;c.y=8.2;assert(sim.support(c).slope);
 sim.bodies[1].buildingRef={collapsed:true};assert.equal(sim.support(c),null);
});

test('V2.66 merges nest and split one level, with scoped member editing and independent pastes',()=>{
 const map=M.fresh(),p=map.objects;
 for(let i=1;i<=4;i++)p.push(obj(i,'cube',{x:10*i,locked:false}));
 assert.throws(()=>M.mergeUnits(p,[p[0].id,'1']),/diamond/);
 assert.throws(()=>M.mergeUnits(p,['1']),/two/);
 const sub=M.mergeUnits(p,['1','2']),pair=M.mergeUnits(p,['3','4']),outer=M.mergeUnits(p,['1','4']);
 assert.deepEqual(M.members(p,['3']),['1','2','3','4']);
 assert.deepEqual(M.members(p,['3'],outer),['3','4']);
 assert.deepEqual(M.members(p,['1'],outer+'.'+sub),['1']);
 const clip=M.validMerge(edit.copy(map,['1','2','3','4']));
 let n=0;const inserted=edit.paste(map,clip,{x:-30,z:40,y:4},()=> 'copy'+(++n));
 const result=M.validate(JSON.parse(M.compact(edit.append(map,inserted))));
 assert.notEqual(M.unit(inserted[0]),M.unit(p[1]));
 assert.deepEqual(M.members(result.objects,['copy3']),['copy1','copy2','copy3','copy4']);
 M.splitUnit(p,outer);assert.equal(p[1].mg,sub);assert.equal(p[4].mg,pair);
 M.splitUnit(p,sub);assert.equal(p[1].mg,undefined);assert.equal(p[3].mg,pair);
 assert.throws(()=>M.validMerge(edit.copy(map,['1','2'])),/one merge/);
 p[1].x=-10;assert.equal(clip.objects[0].x,10);
 M.tidy(p.slice(0,-1));assert.equal(p[3].mg,undefined);
});
test('V2.66 grouped objects fall, take a hit and replicate together',()=>{
 const map=M.fresh();
 map.objects.push(obj(1,'sphere',{x:55,y:12,locked:false}),obj(2,'cube',{x:62,y:15,locked:false}));
 M.mergeUnits(map.objects,['1','2']);
 const m=M.validate(map),d=M.dynamics(m,M.field(m));
 for(let i=0;i<140;i++)d.step(1/60,[]);
 const [a,b]=d.bodies;assert.equal(a.y,4);assert.equal(b.y,7);
 d.step(1/60,[{state:{x:52,z:0,y:4,yaw:0,vx:45,vz:0},spec:{size:1}}]);d.step(1/60,[]);
 assert(a.x>55);close(b.x-a.x,7);close(b.y-a.y,3);
 const replica=M.dynamics(m,M.field(m)),rows=d.snapshot(true);assert.equal(rows.length,1);replica.apply(rows);
 close(replica.bodies[1].x,b.x);close(replica.bodies[1].y,b.y);
});
test('V2.66 full map counts individual members, not groups, and rejects overflow before pasting',()=>{
 const map=M.fresh();for(let i=1;i<=9999;i++)map.objects.push(obj(i,'cube',{x:i%100,z:Math.floor(i/100)}));
 M.mergeUnits(map.objects,['1','2']);
 const m=M.validate(JSON.parse(M.compact(map)));assert.equal(m.objects.length,10000);
 assert.deepEqual(M.members(m.objects,['1']),['1','2']);
 assert.throws(()=>edit.paste(m,edit.copy(m,['1','2']),{x:20,y:4,z:20},()=>{throw Error('should never allocate')}),/Space left: 0 of 10,000/);
 assert.equal(M.slots,40);
});
