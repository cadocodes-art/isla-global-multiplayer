/* ISLA Map Maker reference car. Editor-only geometry. */
'use strict';
globalThis.IslaReferenceKit=function referenceKit(T){
 const V=T.Vector3,B=T.Box3;
 const createV=()=>new V();
 function measure(car,W){
  // Bake the level-one rig into one mesh. Effects, contact shadows and hidden parts have no size.
  const vertices=[],colors=[],parts=[],bounds=new B(),v=createV(),normal=createV();
  const light=new V(.42,.86,.31).normalize();
  car.root.updateMatrixWorld(true);
  car.root.traverseVisible(m=>{
   if(!m.isMesh||m===car.contact||m.isInstancedMesh||m.userData.v24Dynamic||m.material?.visible===false)return;
   const geo=m.geometry,p=geo.attributes.position,n=geo.attributes.normal;
   if(!p)return;
   const material=Array.isArray(m.material)?m.material[0]:m.material;
   if(material.isShaderMaterial||material.opacity<.08)return;
   const tint=material.color||new T.Color(.55,.55,.55);
   const tone=Math.min(1,Math.sqrt(tint.r*.3+tint.g*.5+tint.b*.2));
   const normals=new T.Matrix3().getNormalMatrix(m.matrixWorld);
   const part=new B();
   for(let j=0;j<(geo.index?.count||p.count);j++){
    const i=geo.index?geo.index.getX(j):j;
    v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
    vertices.push(v.x,v.y,v.z);part.expandByPoint(v);
    const d=n?normal.fromBufferAttribute(n,i).applyMatrix3(normals).normalize().dot(light):.6;
    const k=(.28+.72*tone)*(.69+.31*d);
    colors.push(k,k,k);
   }
   if(!part.isEmpty()){bounds.union(part);parts.push(part)}
  });
  if(bounds.isEmpty())throw Error('This model could not be measured.');
  const center=bounds.getCenter(createV()),dim=bounds.getSize(createV());
  const shift=new V(-center.x,-bounds.min.y,-center.z);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.translate(shift.x,shift.y,shift.z);
  // Each part has an oriented envelope. Avoid duplicate wheel trim and entirely enclosed parts.
  const hull=[];
  for(const part of parts.sort((a,b)=>b.getSize(createV()).lengthSq()-a.getSize(createV()).lengthSq())){
   part.translate(shift);
   if(!hull.some(other=>other.containsBox(part)))hull.push(part);
  }
  bounds.translate(shift);
  return {bounds,hull,dim,geo};
 }
 function bake(W,base){
  const spec=IslaV22.spec(base,1);
  const car=W.makeCar({...spec,editorReference:true},true);
  try{return measure(car,W)}
  finally{
   car.root.parent?.remove(car.root);
   const geo=new Set(),mat=new Set();
   car.root.traverse(o=>{if(o.geometry&&o.geometry!==W.unitBox)geo.add(o.geometry);if(o.material)for(const m of [].concat(o.material))mat.add(m)});
   for(const g of geo)g.dispose();for(const m of mat)m.dispose();
  }
 }
 function pose(group,p,n,yaw){
  const up=n.clone().normalize();if(up.y<0)up.negate();
  const forward=new V(Math.sin(yaw),0,Math.cos(yaw)).projectOnPlane(up).normalize();
  const side=new V().crossVectors(up,forward).normalize();
  group.position.copy(p).addScaledVector(up,.018);
  group.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side,up,forward));
  group.updateMatrixWorld(true);
 }
 function normalAt(h,x,z){
  const d=.25;
  return new V(h(x-d,z)-h(x+d,z),2*d,h(x,z-d)-h(x,z+d)).normalize();
 }
 // Test nearby visible triangles in the car's coordinate system. Holes, arches, and tunnels stay open.
 function overlaps(mesh,inv,model,support){
  const g=mesh.geometry,a=g.attributes.position;
  if(!a)return false;
  const local=new T.Matrix4().multiplyMatrices(inv,mesh.matrixWorld);
  if(!g.boundingBox)g.computeBoundingBox();
  if(!g.boundingBox.clone().applyMatrix4(local).intersectsBox(model.bounds))return false;
  const tri=new T.Triangle(),count=g.index?g.index.count:a.count;
  function point(v,i){v.fromBufferAttribute(a,g.index?g.index.getX(i):i).applyMatrix4(local)}
  const localCenter=model.bounds.getCenter(createV()).applyMatrix4(local.clone().invert());
  // A car wholly inside a solid can miss every boundary triangle.
  if(!support&&g.boundingBox.containsPoint(localCenter)){
   const type=g.type;
   if(type.includes('Box'))return true;
   if(type.includes('Sphere')&&localCenter.length()<g.parameters.radius)return true;
   if(type.includes('Cylinder')&&!g.parameters.openEnded&&Math.hypot(localCenter.x,localCenter.z)<Math.min(g.parameters.radiusTop,g.parameters.radiusBottom))return true;
  }
  for(let i=0;i+2<count;i+=3){
   point(tri.a,i);point(tri.b,i+1);point(tri.c,i+2);
   if(Math.max(tri.a.y,tri.b.y,tri.c.y)<.014)continue;
   if(support&&mesh.userData.testSurface&&Math.max(tri.a.y,tri.b.y,tri.c.y)<.22)continue;
   if(!model.bounds.intersectsTriangle(tri))continue;
   if(model.hull.some(b=>b.intersectsTriangle(tri)))return true;
  }
  return false;
 }
 function blocked(root,model,candidates,support){
  const inv=root.matrixWorld.clone().invert(),bounds=model.bounds.clone().applyMatrix4(root.matrixWorld);
  for(const item of candidates){
   if(!item.bounds.intersectsBox(bounds))continue;
   let hit=false;
   item.group.traverseVisible(m=>{if(!hit&&m.isMesh&&m.material?.visible!==false&&m.material?.opacity!==0)hit=overlaps(m,inv,model,item.id===support)});
   if(hit)return item;
  }
  return null;
 }
 return {bake,measure,pose,normalAt,overlaps,blocked};
};
globalThis.installIslaReference=function installReference({viewport,header,worldState,camera,renderer,aim,focus,canvas,usable,toast,buildHandles,layoutHandles,pickHandle,moveDistance}){
 const T=THREE,W=Isla,M=IslaMaker,U=W.units,K=globalThis.IslaReferenceKit(T),V=T.Vector3;
 const wrap=document.createElement('div');
 wrap.innerHTML=`<button type="button" id="edReference" title="Reference car" aria-label="Reference car" aria-expanded="false" aria-controls="refPanel"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l2.8-6h12.4l2.8 6M3 10h18l1 3v5H2v-5zM4 18v2m16-2v2M5 14h2m10 0h2M2 8l2 1m18-1-2 1"/></svg><span>Reference car</span><b aria-hidden="true" hidden>+</b></button>
 <aside id="refPanel" aria-label="Reference car settings" hidden>
 <div class="refTop"><strong>Reference car</strong><span id="refStatus" role="status">Clear</span><button type="button" id="refClose" aria-label="Collapse reference car menu" title="Collapse menu">−</button></div>
 <select id="refModel" aria-label="Reference model"></select>
 <div class="refSize">${['Length','Width','Height'].map(name=>`<div>${name}<b id="ref${name}"></b></div>`).join('')}</div>
 <div class="refRanges"><label>Rotation<input id="refYaw" type="range" min="0" max="360" step="1" value="0"><output id="refDegrees">0°</output></label><label>Opacity<input id="refAlpha" type="range" min="15" max="90" value="64"><output id="refPercent">64%</output></label></div>
 <div class="refActions"><button id="refPick" aria-pressed="false">Place</button><button id="refArrows" aria-pressed="false" title="Move the car along X, Y or Z">Arrows</button><button id="refFocus">Focus</button><button id="refLock" aria-pressed="false">Lock</button><button id="refShow">Hide</button></div>
 </aside>`;
 const button=wrap.firstElementChild,panel=wrap.lastElementChild;
 header.insertBefore(button,header.querySelector('#edUndo'));viewport.append(panel);
 const $=id=>panel.querySelector('#ref'+id),models=$('Model');
 for(const base of W.carModels)models.add(new Option(base.name,base.id));
 models.value='classic';
 const scene=new T.Scene(),rig=new T.Group(),ray=new T.Raycaster(),down=new T.Raycaster(),ndc=new T.Vector2();
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.64,depthWrite:false,depthFunc:T.EqualDepth,toneMapped:false});
 const mask=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
 const origin=new V(),up=new V(0,1,0),normal=up.clone();
 let shown=false,locked=false,placing=false,model=null,body=null,yaw=0,support=null,collision=null,dirty=true,drag=null;
 let cache=null,compute=true,relevel=false,first=true;
 scene.add(rig);
 const handles=buildHandles(scene),bounds=new T.Box3();
 let arrows=false,free=false;
 function positionHandles(){
  handles.visible=shown&&arrows&&!placing&&!locked&&usable();
  if(handles.visible)layoutHandles(handles,bounds.copy(model.bounds).applyMatrix4(rig.matrixWorld),.89);
 }
 function index(){
  if(!dirty)return;
  const {map,groups}=worldState();cache=[];
  for(const o of map.objects){
   const group=groups.get(o.id);if(!group||o.type==='spawn')continue;
   group.updateMatrixWorld(true);
   cache.push({id:o.id,type:o.type,group,bounds:new T.Box3().setFromObject(group)});
  }
  dirty=false;
 }
 function invalidate(level=false){dirty=compute=true;relevel=relevel||level}
 function ground(x,z){
  const {height}=worldState(),y=height(x,z);
  return {p:new V(x,Math.max(.02,y),z),n:y<.02?up:K.normalAt(height,x,z),id:null};
 }
 function supportHit(cast,only=null){
  index();
  let result=null;
  const normalMatrix=new T.Matrix3();
  for(const item of cache){
   if(only&&item.id!==only||!cast.ray.intersectsBox(item.bounds))continue;
   const platform=['cube','wall','flatPoly','polygon','foam','seesaw'].includes(item.type)||M.types[item.type].group==='Buildings';
   if(!platform&&item.type!=='ramp'&&M.types[item.type].group!=='Roads')continue;
   for(const h of cast.intersectObject(item.group,true)){
    if(result&&h.distance>=result.d)break;
    if(!h.face||(!platform&&!h.object.userData.testSurface))continue;
    const n=h.face.normal.clone().applyMatrix3(normalMatrix.getNormalMatrix(h.object.matrixWorld)).normalize();
    if(h.object.userData.testSurface&&n.y<0)n.negate();
    if(n.y<(platform ? .56 : .07))continue;
    result={p:h.point,n,id:item.id,d:h.distance};break;
   }
  }
  return result;
 }
 function at(x,z,only){
  const floor=ground(x,z);
  down.set(new V(x,Math.max(1500,origin.y+30),z),new V(0,-1,0));
  const hit=supportHit(down,only);
  return hit&&hit.p.y>=floor.p.y-.08?hit:floor;
 }
 function commit(hit){
  free=false;origin.copy(hit.p);normal.copy(hit.n);support=hit.id;relevel=false;compute=true;
 }
 function setRay(x,y){
  const r=canvas.getBoundingClientRect();
  ndc.set((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height);ray.setFromCamera(ndc,camera);
 }
 function moveTo(x,y){
  const {map,terrain,water,height}=worldState();
  setRay(x,y);
  const road=supportHit(ray);
  const base=ray.intersectObjects([terrain,water],false).find(({object,point:p})=>object===water?height(p.x,p.z)<=.02:p.y>=.019);
  const hit=road&&(!base||road.d<=base.distance+.07)?road:base&&ground(base.point.x,base.point.z);
  if(!hit||Math.max(Math.abs(hit.p.x),Math.abs(hit.p.z))>map.size/2)return;
  commit(hit);sync();
 }
 function refresh(){
  button.setAttribute('aria-expanded',String(!panel.hidden));button.classList.toggle('live',shown);
  viewport.classList.toggle('ref-open',!panel.hidden);
  button.querySelector('b').hidden=first||!panel.hidden;
  button.classList.toggle('ref-warning',!!collision&&shown);
  const active=shown&&placing&&!locked;
  viewport.classList.toggle('ref-picking',active);
  $('Show').textContent=shown?'Hide car':'Show car';
  $('Lock').textContent=locked?'Unlock':'Lock';$('Lock').setAttribute('aria-pressed',String(locked));
  $('Pick').textContent=active?'Cancel':'Place';$('Pick').setAttribute('aria-pressed',String(active));
  $('Arrows').disabled=!shown||locked;
  $('Arrows').setAttribute('aria-pressed',String(arrows));
  $('Pick').disabled=$('Yaw').disabled=locked||!shown;
  $('Lock').disabled=$('Focus').disabled=$('Alpha').disabled=!shown;
  const label=!shown?'Hidden':active?'Tap map':collision?'Overlap':'Clear';
  button.title=first?'Reference car':(panel.hidden?'Expand':'Collapse')+' reference car menu · '+models.selectedOptions[0].text+' · '+label;
  button.setAttribute('aria-label',button.title);
  if($('Status').textContent!==label)$('Status').textContent=label;
  $('Status').title=collision?'Overlaps '+M.types[collision.type].label:'';
  panel.classList.toggle('ref-blocked',!!collision&&shown);
 }
 function sync(){
  if(!shown||!model||!compute)return;
  index();
  if(relevel){if(!locked&&!free)commit(support?at(origin.x,origin.z,support):ground(origin.x,origin.z));relevel=false}
  K.pose(rig,origin,normal,yaw);
  collision=K.blocked(rig,model,cache,support);
  mat.color.set(collision?0xff372b:0x24e5fe).convertSRGBToLinear();
  compute=false;refresh();
 }
 function change(){
  const base=W.carModels.find(m=>m.id===models.value);
  const fresh=K.bake(W,base);
  rig.clear();model?.geo.dispose();model=fresh;
  body=new T.Mesh(model.geo,mat);const depth=new T.Mesh(model.geo,mask);rig.add(depth,body);
  for(const [title,axis] of [['Length','z'],['Width','x'],['Height','y']])$(title).textContent=U.length(model.dim[axis],2);
  compute=true;
 }
 function show(){
  if(!model)change();
  if(first){
   const {center,radius,theta}=aim(),half=worldState().map.size/2,side=Math.min(9,radius*.115);
   commit(at(M.clamp(center.x+side*Math.cos(theta),-half,half),M.clamp(center.z-side*Math.sin(theta),-half,half)));
   first=false;
  }
  shown=true;compute=true;sync();refresh();
 }
 function open(){if(panel.hidden&&viewport.clientWidth<620&&viewport.querySelector('#edFold[aria-expanded=true]'))viewport.querySelector('#edFold').click();
  try{if(first)show();panel.hidden=!panel.hidden;placing=false;refresh();if(panel.hidden)button.focus({preventScroll:true})}
  catch(error){toast(error.message,true)}
 }
 button.onclick=$('Close').onclick=open;
 models.onchange=()=>{try{change();show()}catch(e){toast(e.message,true)}};
 $('Show').onclick=()=>{if(!shown)return show();shown=placing=false;refresh()};
 $('Alpha').oninput=e=>{mat.opacity=e.target.valueAsNumber/100;$('Percent').textContent=e.target.value+'%'};
 $('Yaw').oninput=e=>{if(locked)return;yaw=e.target.valueAsNumber*Math.PI/180;$('Degrees').textContent=e.target.value+'°';compute=true;sync()};
 $('Focus').onclick=()=>{placing=false;focus(origin.clone().addScaledVector(normal,model.dim.y/2),Math.max(12,model.dim.length()*2.5));refresh()};
 $('Lock').onclick=()=>{locked=!locked;placing=false;drag=null;refresh()};
 $('Arrows').onclick=()=>{arrows=!arrows;refresh()};
 $('Pick').onclick=()=>{if(!locked){placing=!placing;refresh()}};
 function begin(e){
  if(!shown||locked||e.button!==0||!usable())return false;
  sync();
  positionHandles();
  if(handles.visible){
   const grip=pickHandle(handles,e);
   if(grip){
    drag={...grip,pt:new T.Vector2(e.clientX,e.clientY),start:origin.clone(),normal:normal.clone()};
    return true;
   }
  }
  const base=origin.clone().project(camera),r=canvas.getBoundingClientRect(),x=r.left+(1+base.x)*r.width/2,y=r.top+(1-base.y)*r.height/2;
  setRay(e.clientX,e.clientY);
  if(!placing&&!ray.intersectObject(body,false).length&&(base.z>1||base.z< -1||Math.hypot(e.clientX-x,e.clientY-y)>(e.pointerType==='touch'?19:9)))return false;
  drag={dx:placing?0:x-e.clientX,dy:placing?0:y-e.clientY};
  if(placing){placing=false;moveTo(e.clientX,e.clientY);refresh()}
  return true;
 }
 function move(e){
  if(!drag||locked)return;
  if(!drag.axis)return moveTo(e.clientX+drag.dx,e.clientY+drag.dy);
  const k=drag.axis,half=worldState().map.size/2,p=drag.start.clone();
  p[k]=M.clamp(p[k]+moveDistance(e,drag),k==='y'?-200:-half,k==='y'?1250:half);
  const floor=ground(p.x,p.z);
  if(p.y<=floor.p.y+.001)commit(floor);
  else{
   free=true;support=null;origin.copy(p);normal.copy(drag.normal);compute=true;
  }
  sync();
 }
 function end(){drag=null}
 function cancel(){if(!placing)return false;placing=false;refresh();return true}
 function draw(){
  if(!shown||!usable(true))return;
  sync();positionHandles();const auto=renderer.autoClear;
  try{
   renderer.autoClear=false;
   if(collision)renderer.clearDepth();
   renderer.render(scene,camera);
  }finally{renderer.autoClear=auto}
 }
 return {draw,invalidate,begin,move,end,cancel};
};
