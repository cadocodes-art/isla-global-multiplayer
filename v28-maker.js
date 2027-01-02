/* Shared, deterministic map format. No executable content is accepted from maps. */
(function(root){
 'use strict';
 const templateFloor={ocean:-18,lava:-6,void:-80};
 const templates=['grass','sand','ocean','snow','roads','stone','lava','void'],sizes=[1024,2048,4096],types={
  palm:{label:'Palm tree',w:5,d:5,h:9,group:'Nature'},pine:{label:'Pine tree',w:5,d:5,h:11,group:'Nature'},oak:{label:'Oak tree',w:8,d:8,h:9,group:'Nature'},rock:{label:'Rock',w:4,d:3,h:2.5,group:'Nature'},bush:{label:'Bush',w:3,d:3,h:1.5,group:'Nature'},
  building:{label:'Building',w:14,d:12,h:15,group:'Buildings'},tower:{label:'Skyscraper',w:20,d:20,h:70,group:'Buildings'},home1:{label:'One-story home',w:12,d:10,h:4,group:'Buildings'},home2:{label:'Two-story home',w:12,d:10,h:7.4,group:'Buildings'},apartments:{label:'Apartment complex',w:24,d:16,h:22,group:'Buildings'},
  straight:{label:'Straight road',w:8,d:20,h:.12,group:'Roads'},curve:{label:'Curved road',w:24,d:24,h:.12,group:'Roads'},cross:{label:'Intersection',w:20,d:20,h:.12,group:'Roads'},ramp:{label:'Ramp',w:9,d:24,h:6,group:'Stunts'},car:{label:'Traffic car',w:2,d:4.4,h:1.6,group:'Traffic'},spawn:{label:'Starting diamond',w:3,d:3,h:3,group:'Stunts'}
 };
 Object.assign(types,{endBox:{label:'End box',w:8,d:8,h:5,group:'Triggers'},killBox:{label:'Kill box',w:8,d:8,h:5,group:'Triggers'},roadRow:{label:'Road Mania strip',w:8,d:1024,h:.12,group:'Roads'},shop:{label:'Shop',w:16,d:12,h:5.5,group:'Buildings'},police:{label:'Police station',w:22,d:16,h:8,group:'Buildings'},clinic:{label:'Clinic',w:18,d:14,h:7,group:'Buildings'},cactus:{label:'Cactus',w:3.8,d:1.2,h:6,group:'Nature'},restaurant:{label:'Restaurant',w:20,d:14,h:6,group:'Buildings'},fence:{label:'Wooden fence',w:12,d:.3,h:2.2,group:'Fences'},lamp:{label:'Lamp post',w:2,d:3,h:8,group:'Lighting'},loop:{label:'Loop road',w:8,d:48,h:48,group:'Roads'},signSmall:{label:'Small sign',w:3,d:.5,h:3,group:'Signs'},signLarge:{label:'Large sign',w:8,d:.7,h:5,group:'Signs'},signOverpass:{label:'Overpass sign',w:18,d:1,h:14,group:'Signs'}});

 for(const [type,label] of [['bridgeConcrete','Concrete'],['bridgeWood','Wooden'],['bridgeSuspension','Suspension'],['bridgeTruss','Steel truss']])types[type]={label:label+' bridge',w:8,d:20,h:.2,group:'Roads',bridge:true};
 function isBridge(o){return types[o?.type]?.bridge===true}
 function bridgeFrom(o,a,b,h){
  const x=(a.x+b.x)/2,z=(a.z+b.z)/2,dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y,d=Math.hypot(dx,dz);
  if(d<3)throw Error('Choose points at least 3 meters apart.');
  return {...o,x,z,y:(a.y+b.y)/2-h(x,z),rotation:Math.atan2(dx,dz),pitch:-Math.atan2(dy,d),roll:0,align:false,locked:true,span:Math.hypot(d,dy)/(o.scale*(o.sz||1))};
 }
 // Outward-facing ends, in the same local frames as the road meshes.
 function ports(o,h){
  const r=[],add=(x,z,tx,tz)=>{
    const p=point(o,{x,y:0,z},h);
    if(!raised(o)&&o.type!=='fence')p.y=h(p.x,p.z)+(o.y||0);
    r.push({...p,out:rotate(o,{x:tx,y:0,z:tz}),up:rotate(o,{x:0,y:1,z:0}),tx,tz});
  };
  if(isBridge(o)){add(0,-o.span/2,0,-1);add(0,o.span/2,0,1)}
  if(o.type==='roadRow'){add(0,-o.span/2,0,-1);add(0,o.span/2,0,1)}
  if(o.type==='straight'||o.type==='cross'){add(0,-10,0,-1);add(0,10,0,1)}
  if(o.type==='cross'){add(-10,0,-1,0);add(10,0,1,0)}
  if(o.type==='curve'){add(-10,-10,-1,0);add(10,10,0,1)}
  if(o.type==='loop'){add(0,0,0,-1);add(0,0,0,1)}
  if(o.type==='fence'){add(-6,0,-1,0);add(6,0,1,0)}
  return r;
 }
 function nearbyEnd(map,o,h,from,flat=false){
  let best=null,cost=Infinity;
  for(const other of map.objects){
    if(other.id===o.id||(o.type==='fence'?other.type!=='fence':types[other.type].group!=='Roads'))continue;
    const reach=7+Math.max(types[other.type].w,other.span||types[other.type].d)*other.scale*Math.max(other.sx||1,other.sz||1);
    if(from.every(p=>Math.abs(p.x-other.x)>reach||Math.abs(p.z-other.z)>reach))continue;
    for(const to of ports(other,h))for(const [i,p] of from.entries()){
     const d=Math.hypot(p.x-to.x,p.z-to.z,flat?0:p.y-to.y),dot=p.out?p.out.x*to.out.x+p.out.y*to.out.y+p.out.z*to.out.z:-1;
     if(d>(o.type==='fence'?3.5:6)||d<.012&&p.out&&(dot<-.999||o.type==='fence'||isBridge(o)))continue;
     const score=d+(1+dot)*.75;
     if(score<cost){cost=score;best={to,i,other,d}}
    }
  }return best
 }
 function snapTo(map,o,h=field(map)){
  if(['wall','cube','flatPoly','pole','building','home1','home2'].includes(o.type)){const t=types[o.type],hx=t.w*o.scale*(o.sx||1)/2,hz=t.d*o.scale*(o.sz||1)/2;let best=null;for(const b of map.objects){if(b.id===o.id||b.type!==o.type||b.mg)continue;const dx=o.x-b.x,dz=o.z-b.z,c=Math.cos(b.rotation),s=Math.sin(b.rotation),x=dx*c-dz*s,z=dx*s+dz*c,lx=t.w*b.scale*(b.sx||1)/2+hx,lz=t.d*b.scale*(b.sz||1)/2+hz;for(const [u,v] of [[lx,0],[-lx,0],[0,lz],[0,-lz]]){const d=Math.hypot(u-x,v-z);if(d<.05||d>4||best&&best.d<=d)continue;const ox=b.x+u*c+v*s,oz=b.z-u*s+v*c;if(Math.max(Math.abs(ox),Math.abs(oz))<=map.size/2)best={d,o:{...o,x:ox,z:oz,rotation:b.rotation}};}}return best?.o||null;}
  const ends=ports(o,h);if(!ends.length)return null;
  const pair=nearbyEnd(map,o,h,ends);if(!pair)return null;
  const {to,i,other}=pair,from=ends[i];let v={...o};
  if(isBridge(o)){
   ends[i]=to;try{v=bridgeFrom(v,...ends,h)}catch{return null}
  }else{
   // Parallel fences straighten, corner pieces keep their chosen turn.
   const fence=o.type==='fence',dot=from.out.x*to.out.x+from.out.y*to.out.y+from.out.z*to.out.z;
   if(!fence||dot<-.94){
    const f=to.out,u=to.up,side={x:u.y*f.z-u.z*f.y,y:u.z*f.x-u.x*f.z,z:u.x*f.y-u.y*f.x};
    const x=k=>-from.tx*f[k]-from.tz*side[k],z=k=>-from.tz*f[k]+from.tx*side[k];
    v.rotation=Math.atan2(z('x'),z('z'));v.pitch=-Math.asin(clamp(z('y'),-1,1));v.roll=Math.atan2(x('y'),u.y);v.align=false;
   }
   const p=ports(v,h)[i];v.x+=to.x-p.x;v.z+=to.z-p.z;
   v.y=(v.y||0)+to.y-ports(v,h)[i].y;
   if(Math.abs(v.y)<.0001)v.y=0;
   if(Math.abs(v.y)>.2||isBridge(other))v.locked=true;
  }
  if(!finite(v.y,-200,650)||Math.max(Math.abs(v.x),Math.abs(v.z))>map.size/2)return null;
  return v
 }
 const defaults={bridgeWood:'#a57c55',bridgeConcrete:'#737e85',bridgeTruss:'#475966',bridgeSuspension:'#485460',cactus:'#657e48',restaurant:'#d9bf98',fence:'#9a7951',lamp:'#42505e',palm:'#426941',pine:'#426941',oak:'#426941',bush:'#527642',rock:'#8d8d83',ramp:'#d8923e',car:'#ba6846',spawn:'#c9fc8a',signSmall:'#23634e',signLarge:'#23634e',signOverpass:'#23634e'};
 const defaultColor=(type,surface='asphalt')=>defaults[type]||(types[type]?.group==='Roads'?(surface==='stone'?'#a4a395':'#555e64'):'#c5bfae');
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),finite=(n,a,b)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
 function fresh(template='grass',size=1024){const map={format:1,template,size,timeOfDay:14,dayCycle:false,objects:[{id:'spawn',type:'spawn',x:0,z:0,y:0,rotation:0,scale:1}],terrain:[],paint:{},options:{}};
  if(template==="void"||template==="lava")map.objects.push({id:"starter-platform",type:"cube",x:0,z:0,y:22,scale:1,sx:8,sz:8,sy:.25,rotation:0,locked:true,color:"#899198"});
  if(template==="void"||template==="lava"){const y=map.template==="void"?84:10;map.objects.at(-1).y=y;map.objects[0].y=y+1.25;}
  if(template==="roads"){const half=size/2;map.options.editableRoads=true;for(let a=-Math.floor(half/80)*80;a<=half;a+=80)for(const axis of [0,1])map.objects.push({id:"template-"+a+"-"+axis,type:"roadRow",x:axis?0:a,z:axis?a:0,rotation:axis*Math.PI/2,y:0,scale:1,span:size,locked:true,align:true});}
  return map;
 }

 // The dot-separated group path goes from the whole assembly to its innermost unit.
 // Parts still own their transforms and count towards the same map budget.
 const limit=10000,slots=40;
 const fixedPart=o=>isBridge(o)||['car','foam','basketball','soccerball','bowlingball'].includes(o.type);
 const within=(o,path)=>!path||o.mg===path||o.mg?.startsWith(path+'.');
 function unit(o,scope=''){
  if(!within(o,scope))return null;
  const sub=(o.mg||'').slice(scope?scope.length+1:0).split('.')[0];
  return sub?'g:'+(scope?scope+'.':'')+sub:'o:'+o.id
 }
 function nextGroup(objects){
  const used=new Set();for(const o of objects)if(o.mg)for(const id of o.mg.split('.'))used.add(id);
  let i=1;return ()=>{while(used.has(i.toString(36)))i++;return (i++).toString(36)}
 }
 function members(objects,ids,scope=''){
  const set=new Set(ids),units=new Set();
  for(const o of objects)if(set.has(o.id)&&within(o,scope))units.add(unit(o,scope));
  return objects.filter(o=>units.has(unit(o,scope))).map(o=>o.id)
 }
 function tidy(objects){
  const branches=new Map(),fixed=new Set();
  for(const o of objects)if(o.mg){
   const list=o.mg.split('.');let key='';
   for(let i=0;i<list.length;i++){key+=(i?'.':'')+list[i];const child=list[i+1]||':'+o.id;
    if(!branches.has(key))branches.set(key,child);else if(branches.get(key)!==child)branches.set(key,true)}
   if(fixedPart(o)||o.locked!==false)fixed.add(list[0])
  }
  for(const o of objects)if(o.mg){
   const list=o.mg.split('.');let key='';const path=list.filter((id,i)=>{key+=(i?'.':'')+id;return branches.get(key)===true});
   if(path.length){o.mg=path.join('.');if(fixed.has(list[0]))o.locked=true}
   else delete o.mg;
  }
  return objects
 }
 function mergeUnits(objects,ids,scope=''){
  const chosen=new Set(members(objects,ids,scope)),parts=objects.filter(o=>chosen.has(o.id)),units=new Set(parts.map(o=>unit(o,scope)));
  if(parts.some(o=>o.type==='spawn'))throw Error('The start diamond stays separate.');
  if(units.size<2)throw Error('Select at least two objects or groups.');
  const token=nextGroup(objects)(),path=(scope?scope+'.':'')+token;
  const changes=parts.map(o=>{const old=(o.mg||'').slice(scope?scope.length+1:0),mg=path+(old?'.'+old:'');if(mg.length>240)throw Error('This group is nested too deeply.');return mg});
  parts.forEach((o,i)=>{o.mg=changes[i];delete o.align});tidy(objects);return path
 }
 function splitUnit(objects,path){
  const a=path.split('.');a.pop();const parent=a.join('.');
  for(const o of objects)if(within(o,path)){
   const inner=o.mg.slice(path.length+1),mg=[parent,inner].filter(Boolean).join('.');
   if(mg)o.mg=mg;else delete o.mg;
  }
  tidy(objects)
 }
 function checkSpace(used,adding){
  if(adding>limit-used)throw Error('Object limit exceeded. This needs '+adding.toLocaleString('en-US')+' objects. Space left: '+(limit-used).toLocaleString('en-US')+' of 10,000.');
 }
 function validMerge(data){
  if(!data||data.version!==1||!Array.isArray(data.objects)||data.objects.length<2||data.objects.some(o=>!o||o.type==='spawn'))throw Error('Choose one complete merge.');
  checkSpace(1,data.objects.length);
  const m=validate({...fresh(data.template,data.size),objects:[{...fresh().objects[0],id:'@marker'},...data.objects],terrain:data.terrain||[]});
  const objects=m.objects.slice(1);if(!objects[0].mg||objects.some(o=>unit(o)!==unit(objects[0])))throw Error('Save one merge at a time.');
  return {version:1,size:m.size,template:m.template,objects,terrain:m.terrain}
 }
 function validate(input){
  if(!input||input.format!==1||!templates.includes(input.template)||!sizes.includes(input.size))throw Error('Choose a valid template and map size.');
  if(!Array.isArray(input.objects)||input.objects.length>limit||!Array.isArray(input.terrain)||input.terrain.length>6000)throw Error('Map limit: 10,000 objects and 6,000 terrain edits.');
  if(!finite(input.timeOfDay??14,0,24))throw Error('Choose a time between 12 AM and 12 AM.');
  if(input.objects.filter(o=>['seesaw','basketball','soccerball','bowlingball','foam','cannon'].includes(o.type)).length>128)throw Error('Map limit: 128 moving Playplace objects.');
  let bridgeLength=0;const half=input.size/2,ids=new Set();let spawns=0,cars=0;
  const objects=input.objects.map(o=>{if(!o||!Object.hasOwn(types,o.type)||typeof o.id!=='string'||o.id.length>64||ids.has(o.id)||!finite(o.x,-half,half)||!finite(o.z,-half,half)||!finite(o.y??0,-200,650)||!finite(o.pitch??0,-Math.PI*20,Math.PI*20)||!finite(o.roll??0,-Math.PI*20,Math.PI*20)||!finite(o.scale,(1/15),15)||!finite(o.rotation,-Math.PI*20,Math.PI*20))throw Error('An object has invalid placement or scale.');if(o.text!==undefined&&(typeof o.text!=='string'||o.text.length>75||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(o.text)))throw Error('Sign text can contain up to 75 characters.');if(isBridge(o)){if(!finite(o.span,.04,50000)||!finite(o.span*o.scale*(o.sz||1),.3,input.size*1.5))throw Error('Check the bridge length.');bridgeLength+=o.span*o.scale*(o.sz||1);if(bridgeLength>40000)throw Error('This map has reached 40 km of bridges.');}ids.add(o.id);if(o.type==='spawn')spawns++;if(o.type==='car')cars++;return {id:o.id,type:o.type,x:o.x,z:o.z,y:o.y||0,rotation:o.rotation,pitch:o.pitch||0,roll:o.roll||0,scale:o.scale,...options(o),text:o.type==='text'||types[o.type].group==='Signs'?(o.text??'Your text'):undefined,customColor:!!o.customColor,surface:o.surface==='stone'?'stone':'asphalt',color:/^#[0-9a-f]{6}$/i.test(o.color||'')?o.color:defaultColor(o.type,o.surface)};});
  if(spawns!==1)throw Error('Place exactly one starting diamond.');if(cars>64)throw Error('A map can have up to 64 traffic cars.');
  const terrain=input.terrain.map(s=>{if(!s||!finite(s.x,-half,half)||!finite(s.z,-half,half)||!finite(s.radius,.5,160)||!finite(s.height,-80,600))throw Error('Invalid terrain elevation.');return {x:Math.round(s.x),z:Math.round(s.z),radius:s.radius,height:s.height,...(finite(s.soft,.05,1)?{soft:s.soft}:{}),...(Object.hasOwn(textures,s.material)?{material:s.material}:{}),...(['water','lava'].includes(s.fluid)?{fluid:s.fluid}:{})};});
  if(!input.paint||typeof input.paint!=='object'||Array.isArray(input.paint)||Object.keys(input.paint).length>12000)throw Error('Map limit: 12,000 painted squares.');
  const paint={};for(const [k,v]of Object.entries(input.paint)){if(!/^-?\d+,-?\d+$/.test(k)||!Object.hasOwn(textures,v))throw Error('Invalid ground paint.');const [x,z]=k.split(',').map(Number);if(Math.abs(x)>half||Math.abs(z)>half)throw Error('Ground paint is outside the map.');paint[k]=v;}
  tidy(objects);const result={format:1,template:input.template,size:input.size,timeOfDay:input.timeOfDay??14,dayCycle:input.dayCycle===true,objects,terrain,paint,options:{editableRoads:input.options?.editableRoads===true,bannedCars:[...new Set((Array.isArray(input.options?.bannedCars)?input.options.bannedCars:[]).filter(id=>typeof id==="string"&&/^[a-z][a-z0-9]{0,28}$/.test(id)&&!["classic","truck"].includes(id)))].slice(0,40),music:["new-dawn","second-chance","contact","sleepless","ophelia","miami-sky","sin-city"].includes(input.options?.music)?input.options.music:""}};align(result);const carsToCheck=objects.filter(o=>o.type==="car"&&o.locked===false);if(carsToCheck.length){const rs=roads(result),h=field(result);for(const o of carsToCheck){const p=trafficSupport(result,o,rs,h);if(!p||Math.abs(o.y+h(o.x,o.z)-p.y-h(p.x,p.z))>1)throw Error("Place traffic on a road or lock its position.");}}return result;
 }

 const textures={grass:'#79a45a',sand:'#d9bd82',snow:'#e5f2fa',stone:'#899198',dirt:'#966445',basalt:'#493f43',gravel:'#ab9d90'};
 for(const [id,label,w,d,h]of [['cube','Cube',5,5,5],['pole','Pole',1,1,9],['sphere','Sphere',5,5,5],['ring','Loop',16,2,16],['wall','Wall',12,.65,6],['cup','Cup',12,12,6],['flatPoly','Flat polygon',7,7,.35],['polygon','Polygon',7,7,7],['text','Text',10,.3,3]])types[id]={label,w,d,h,group:'Basics'};
 function options(o){
  const extra={};const isTrigger=o.type==='killBox'||o.type==='endBox';if(finite(o.opacity,isTrigger?0:.05,1))extra.opacity=o.opacity;if(isTrigger&&o.visibleInPlay===true)extra.visibleInPlay=true;if(o.type==="roadRow")extra.span=finite(o.span,3,4096)?o.span:1024;if(o.mg!==undefined){if(o.type==='spawn'||typeof o.mg!=='string'||o.mg.length>240||!/^[0-9a-z]+(?:[.][0-9a-z]+)*$/.test(o.mg))throw Error('Invalid merge path.');extra.mg=o.mg}
  if(isBridge(o)){extra.span=o.span;extra.rails=o.rails!==false;extra.locked=true;}else if(o.locked===false&&o.type!=='spawn')extra.locked=false;
  if(o.type==='car'&&o.locked===true)extra.locked=true;
  if(!isBridge(o)&&o.align===true)extra.align=true;
  for(let k of ['sx','sy','sz'])if(o[k]!=null&&o[k]!==1){const total=o[k]*o.scale,legacy=finite(o.scale,.25,4)&&finite(o[k],.25,4);if(!finite(o[k],(1/15),15)||(!legacy&&!finite(total,(1/15),15)))throw Error('Choose a dimension between 1/15 and 15.');extra[k]=o[k]}
  if(['flatPoly','polygon'].includes(o.type)){extra.sides=clamp(Math.floor(Number(o.sides)||6),3,32);if(o.type==='polygon')extra.rows=clamp(Math.floor(Number(o.rows)||5),2,24)}
  return extra
 }
 function align(map,h=field(map)){
  for(let o of map.objects)if(o.align&&!o.mg&&!isBridge(o)){
   const t=types[o.type],s=Math.sin(o.rotation),c=Math.cos(o.rotation),dx=Math.max(.5,t.w*o.scale*(o.sx||1)*.45),dz=Math.max(.5,t.d*o.scale*(o.sz||1)*.45);
   const rise=(a,b)=>h(o.x+a,o.z+b)-h(o.x-a,o.z-b);
   o.pitch=-Math.atan2(rise(s*dz,c*dz),2*dz);o.roll=Math.atan2(rise(c*dx,-s*dx)*Math.cos(o.pitch),2*dx);
  }return map
 }
 function field(map){
  const base=templateFloor[map.template]??4,cells=new Map(),index=(x,z)=>Math.floor(x/32)*1024+Math.floor(z/32);
  for(const s of map.terrain)for(let x=Math.floor((s.x-s.radius)/32);x<=Math.floor((s.x+s.radius)/32);x++)for(let z=Math.floor((s.z-s.radius)/32);z<=Math.floor((s.z+s.radius)/32);z++){const k=x*1024+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s)}
  const sample=(x,z,mode=0)=>{
   let h=base,surface=null,fluid=map.template==='lava'?'lava':'water';
   for(let s of cells.get(index(x,z))||[]){
    const d=Math.hypot(x-s.x,z-s.z)/s.radius;if(d>=1)continue;
    if(s.material){if(mode===1)surface=s.material;continue}
    const t=Math.min(1,(1-d)/(s.soft??1));h+=(s.height-h)*t*t*(3-2*t);
    if(s.fluid)fluid=s.fluid;
   }
   return mode===1?surface:mode===2?(h<0?fluid:null):clamp(h,-80,650)
  };
  const h=(x,z)=>sample(x,z);h.material=(x,z)=>sample(x,z,1);h.fluid=(x,z)=>sample(x,z,2);h.lava=(x,z)=>sample(x,z,2)==='lava';return h;
 }
 function stamp(map,brush,x,z,level){
  if(map.template==="void")return false;
  const cell=brush.mode==='paint'&&brush.radius===.5,round=cell?Math.floor:Math.round;
  x=round(x);z=round(z);const radius=brush.radius,strength=brush.strength,s={x,z,radius,soft:brush.soft},k=brush.mode;
  if(Math.abs(x)>map.size/2||Math.abs(z)>map.size/2)return;
  if(k==='paint'&&radius===.5){const id=x+','+z;
   if(map.paint[id]===brush.texture)return false;
   if(!Object.hasOwn(map.paint,id)&&Object.keys(map.paint).length>=12000)throw Error('12,000 painted squares. Repaint existing cells or use a larger brush.');
   map.paint[id]=brush.texture;return true}
  if(k==='paint'&&map.terrain.length>=6000)throw Error('Terrain edit limit reached.');
  if(k==='paint'){
   s.material=brush.texture;s.height=0;
   for(const key in map.paint){const [a,b]=key.split(',').map(Number);if(Math.hypot(x-a-.5,z-b-.5)<radius)delete map.paint[key]}
  }else{
   const h=field(map),a=h(x,z),d=radius*.6;
   if(k==='water'||k==='lava'){s.fluid=k;s.height=-Math.max(strength,3)}
   else if(k==='land')s.height=Math.max(2,strength);
   else if(k==='flatten')s.height=level;
   else if(k==='smooth'){s.height=(h(x-d,z)+h(x+d,z)+h(x,z-d)+h(x,z+d)+a)/5;s.soft=1}
   else s.height=a+(k==='raise'?strength:-strength);
   s.height=clamp(s.height,-80,600);
   // Uniform height edits cannot change an untouched, flat brush footprint.
   if(!s.fluid&&a===s.height&&!map.terrain.some(v=>!v.material&&v.height!==a&&Math.hypot(v.x-x,v.z-z)<radius+v.radius))return false;
   if(map.terrain.length>=6000)throw Error('Terrain edit limit reached.')
  }
  map.terrain.push(s);return true
 }
 function trafficSupport(map,o,rs=roads(map),h=field(map)){
   let best=null,dist=Infinity;
   for(const road of rs)if(!road.object||isBridge(road.object)||!raised(road.object)||road.object.align)for(const p of road.samples){
    const d=Math.hypot(o.x-p.x,o.z-p.z);if(d>road.width*.5+1||d>=dist||p.y<-.2)continue;
    best=p;dist=d
   }return best?{x:best.x,z:best.z,y:best.y-h(best.x,best.z)}:null;
 }

 function rotate(o,p){let c=Math.cos(o.roll||0),s=Math.sin(o.roll||0),x=p.x*c-p.y*s,y=p.x*s+p.y*c,z=p.z;c=Math.cos(o.pitch||0);s=Math.sin(o.pitch||0);[y,z]=[y*c-z*s,y*s+z*c];c=Math.cos(o.rotation);s=Math.sin(o.rotation);return {x:x*c+z*s,y,z:-x*s+z*c};}
 function point(o,p,height=()=>0){const v=rotate(o,{x:p.x*(o.sx||1),y:p.y*(o.sy||1),z:p.z*(o.sz||1)});return {x:o.x+v.x*o.scale,y:height(o.x,o.z)+(o.y||0)+v.y*o.scale,z:o.z+v.z*o.scale};}
 const raised=o=>isBridge(o)||Math.abs(o.pitch||0)>1e-6||Math.abs(o.roll||0)>1e-6||o.type==='loop';
 function paths(o,height=()=>0){let local=[];
  if(isBridge(o)||o.type==='roadRow'){const n=clamp(Math.ceil(o.span*o.scale*(o.sz||1)/2),2,1024);local.push(Array.from({length:n+1},(_,i)=>({x:0,y:0,z:o.span*(i/n-.5),tx:0,ty:0,tz:1})));}
  if(o.type==='straight'||o.type==='cross')local.push(Array.from({length:11},(_,i)=>({x:0,y:0,z:-10+i*2,tx:0,ty:0,tz:1})));
  if(o.type==='cross')local.push(Array.from({length:11},(_,i)=>({x:-10+i*2,y:0,z:0,tx:1,ty:0,tz:0})));
  if(o.type==='curve')local.push(Array.from({length:25},(_,i)=>{const a=i/24*Math.PI/2;return {x:-10+20*Math.sin(a),y:0,z:10-20*Math.cos(a),tx:Math.cos(a),ty:0,tz:Math.sin(a)};}));
  if(o.type==='loop')local.push(Array.from({length:129},(_,i)=>{const a=i/128*Math.PI*2;return {x:0,y:24*(1-Math.cos(a)),z:24*Math.sin(a),tx:0,ty:Math.sin(a),tz:Math.cos(a),ny:Math.cos(a),nz:-Math.sin(a)};}));
  if(o.type==='ramp')local.push(Array.from({length:25},(_,i)=>{const slope=i/48;return {x:0,y:6*(i/24)**2,z:i-12,tx:0,ty:slope,tz:1,ny:1/Math.hypot(1,slope),nz:-slope/Math.hypot(1,slope)};}));
  return local.map((list,i)=>list.map(p=>{const v=point(o,p,height),t=rotate(o,{x:p.tx,y:p.ty,z:p.tz}),right=rotate(o,o.type==='loop'||o.type==='ramp'?{x:1,y:0,z:0}:{x:p.tz,y:0,z:-p.tx}),up=rotate(o,{x:0,y:p.ny??1,z:p.nz||0});if(!raised(o)&&o.type!=='ramp')v.y=height(v.x,v.z)+(o.y||0);return {...v,right,up,tangent:t,width:(o.type==='ramp'?9:8)*o.scale*(o.type==='cross'&&i===1?o.sz||1:o.sx||1)};}));
 }
 function roadObjects(map){return map.objects.filter(o=>types[o.type].group==='Roads');}
 function objectRoads(o,height){return paths(o,height).map((samples,i)=>({name:'Road '+o.id+'-'+i,objectId:o.id,object:o,width:(o.type==='ramp'?9:8)*o.scale*(o.type==='cross'&&i===1?o.sz||1:o.sx||1),surface:o.surface,color:o.customColor||o.color&&o.color!=='#c5bfae'?o.color:defaultColor(o.type,o.surface),closed:o.type==='loop',graded:!raised(o),conform:!raised(o)&&o.type!=='ramp',offset:o.y||0,samples}));}
 function roads(map){const h=field(map),result=roadObjects(map).flatMap(o=>objectRoads(o,h));if(map.template==='roads'&&!map.options?.editableRoads){const half=map.size/2;for(let a=-Math.floor(half/80)*80;a<=half;a+=80)for(const axis of [0,1]){const samples=[];for(let b=-half;b<=half;b+=2){const x=axis?b:a,z=axis?a:b;samples.push({x,z,y:h(x,z),width:8,right:{x:axis?0:1,y:0,z:axis?-1:0},up:{x:0,y:1,z:0}});}result.push({name:'Template road',width:8,surface:'asphalt',conform:true,offset:0,closed:false,graded:true,samples});}}return result;}
 function roadCorners(r,height){return r.samples.map((p,i)=>{const next=r.samples[Math.min(i+1,r.samples.length-1)],prev=r.samples[Math.max(0,i-1)],len=Math.hypot(next.x-prev.x,next.z-prev.z)||1,right=p.right||{x:(next.z-prev.z)/len,y:0,z:-(next.x-prev.x)/len},up=p.up||{x:0,y:1,z:0};return [-1,1].map(side=>{const q={x:p.x+right.x*side*r.width/2,y:p.y+right.y*side*r.width/2,z:p.z+right.z*side*r.width/2};q.y=r.conform?height(q.x,q.z)+(r.offset||0)+.16:q.y+up.y*.16;q.x+=r.conform?0:up.x*.16;q.z+=r.conform?0:up.z*.16;return q;});});}
 function roadSupports(r,height){const sides=roadCorners(r,height),supports=[];if(isBridge(r.object)){const n=Math.ceil(r.object.span*r.object.scale*(r.object.sz||1)/18);for(let i=1;i<n;i++)for(const side of [-1,1]){const p=point(r.object,{x:side*2.95,y:0,z:r.object.span*(i/n-.5)},height),base=height(p.x,p.z);if(p.y>base+.45)supports.push({x:p.x,y:base,z:p.z,h:p.y-base,w:clamp(r.width*.1,.32,1.8)});}return supports;}for(let i=0;i<sides.length;i+=Math.max(2,Math.round(8/(r.object?.scale||1))))for(const p of sides[i]){const base=height(p.x,p.z),top=p.y-.24;if(top-base>1.2)supports.push({x:p.x,z:p.z,y:base,h:top-base,w:.28*(r.object?.scale||1)});}return supports;}
 function objectBounds(o,height){const t=types[o.type],points=[];for(const x of [-t.w/2,t.w/2])for(const y of [0,t.h])for(const z of [-(o.span||t.d)/2,(o.span||t.d)/2])points.push(point(o,{x,y,z},height));const min={},max={};for(const k of ['x','y','z']){min[k]=Math.min(...points.map(p=>p[k]));max[k]=Math.max(...points.map(p=>p[k]));}return {min,max};}
 function bridgeY(map,x,z,h){
  let result=-Infinity;
  for(const o of map.objects)if(isBridge(o)){
   const right=rotate(o,{x:1,y:0,z:0}),f=rotate(o,{x:0,y:0,z:1}),det=right.x*f.z-f.x*right.z;
   if(Math.abs(det)<.01)continue;
   const a=((x-o.x)*f.z-(z-o.z)*f.x)/det,b=((z-o.z)*right.x-(x-o.x)*right.z)/det;
   if(Math.abs(a)<=4*o.scale*(o.sx||1)&&Math.abs(b)<=o.span/2*o.scale*(o.sz||1))result=Math.max(result,h(o.x,o.z)+o.y+a*right.y+b*f.y+.16);
  }return result
 }
 function spawnPoint(map){const o=map.objects.find(o=>o.type==='spawn'),h=field(map);return {x:o.x,y:Math.max(h(o.x,o.z)+(o.y||0),bridgeY(map,o.x,o.z,h)),z:o.z,yaw:o.rotation};}
 function network(map){const all=roads(map).filter(r=>!r.object||isBridge(r.object)||r.object.align||!raised(r.object)),nodes=[],lookup=new Map(),edges=[];function node(p){const k=Math.round(p.x*2)+','+Math.round(p.z*2)+','+Math.round(p.y*2);if(lookup.has(k))return lookup.get(k);const i=nodes.length;lookup.set(k,i);nodes.push(p);edges.push(new Set());return i;}for(const r of all){let last=null;for(const p of r.samples){const i=node(p);if(last!==null&&i!==last){edges[i].add(last);edges[last].add(i);}last=i;}}return {nodes,edges,roads:all};}
 function trafficPaths(map){const graph=network(map),height=field(map);if(!graph.nodes.length)return [];return map.objects.filter(o=>o.type==='car'&&o.locked!==true).map((o,id)=>{const y=height(o.x,o.z)+(o.y||0);let at=0;for(let i=1;i<graph.nodes.length;i++)if(Math.hypot(graph.nodes[i].x-o.x,graph.nodes[i].z-o.z,graph.nodes[i].y-y)<Math.hypot(graph.nodes[at].x-o.x,graph.nodes[at].z-o.z,graph.nodes[at].y-y))at=i;const walk=[graph.nodes[at]];let prev=-1;for(let step=0;step<180;step++){let options=[...graph.edges[at]].filter(n=>n!==prev);if(!options.length)options=[...graph.edges[at]];if(!options.length)break;const next=options[(step*7+id*13)%options.length];prev=at;at=next;walk.push(graph.nodes[at]);}return walk.length>1?{object:o,lane:Math.min(2,...walk.map(p=>(p.width||8)*.25)),points:[...walk,...walk.slice(1,-1).reverse()]}:null;}).filter(Boolean);}
 function buildingPlans(map){const height=field(map);return map.objects.filter(o=>types[o.type].group==='Buildings').map((o,id)=>{const t=types[o.type],b={id,x:o.x,z:o.z,y:height(o.x,o.z)+(o.y||0),yaw:o.rotation,w:t.w*o.scale*(o.sx||1),d:t.d*o.scale*(o.sz||1),h:t.h*o.scale*(o.sy||1),name:t.label,object:o};if(raised(o)){const box=objectBounds(o,height);Object.assign(b,{x:(box.min.x+box.max.x)/2,z:(box.min.z+box.max.z)/2,y:box.min.y,w:box.max.x-box.min.x,d:box.max.z-box.min.z,h:box.max.y-box.min.y,yaw:0,obb:{origin:point(o,{x:0,y:0,z:0},height),axes:[rotate(o,{x:1,y:0,z:0}),rotate(o,{x:0,y:1,z:0}),rotate(o,{x:0,y:0,z:1})],w:t.w*o.scale*(o.sx||1),h:t.h*o.scale*(o.sy||1),d:t.d*o.scale*(o.sz||1)}});}return b;});}
 function worldData(map,coinVisit=''){const height=field(map),spawn=map.objects.find(o=>o.type==='spawn'),routes=[],traffic=[];for(const {object:o,points:p,lane}of trafficPaths(map)){const lengths=[0];for(let i=1;i<=p.length;i++)lengths.push(lengths.at(-1)+Math.hypot(p[i%p.length].x-p[i-1].x,p[i%p.length].z-p[i-1].z));if(lengths.at(-1)<1)continue;const lanes=[-1,1].map(dir=>p.map((v,i)=>{const next=p[(i+1)%p.length],yaw=Math.atan2(next.x-v.x,next.z-v.z)+(dir<0?Math.PI:0),x=v.x+Math.cos(yaw)*lane,z=v.z-Math.sin(yaw)*lane;return [x,(v.y??height(x,z))+.28,z,yaw];}));const ri=routes.length;routes.push({p:p.map(v=>[v.x,v.z]),lengths,length:lengths.at(-1),lanes});traffic.push({id:traffic.length,route:ri,distance:0,direction:1,cruise:11,speed:11,lane,size:o.scale,offsetX:0,offsetZ:0,driftX:0,driftZ:0,stun:0,w:1.9*o.scale,d:4.4*o.scale,color:o.color});}
  const step=16,nx=Math.ceil(map.size/step)+1,nz=nx,ground={x:-map.size/2,z:-map.size/2,step,nx,nz,h:[]};for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)ground.h.push(height(ground.x+i*step,ground.z+j*step));
  return {ground,coins:root.IslaV22?root.IslaV22.coins('custom',roads(map),buildingPlans(map),height,{minX:-map.size/2,maxX:map.size/2,minZ:-map.size/2,maxZ:map.size/2},coinVisit,{launches:map.objects.filter(o=>o.type==='ramp').map(o=>{
 const path=paths(o,height)[0],p=path[path.length-1],a=path[path.length-2],len=Math.hypot(p.x-a.x,p.z-a.z)||1;
 return {x:p.x,y:p.y,z:p.z,dx:(p.x-a.x)/len,dz:(p.z-a.z)/len,grade:clamp((p.y-a.y)/len,0,1.4)}
})}):[],rocks:map.objects.filter(o=>o.type==='rock').map((o,rockId)=>({rockId,x:o.x,z:o.z,y:height(o.x,o.z)+(o.y||0),r:2*o.scale})),buildings:buildingPlans(map).map(({object,...b})=>({...b,rewardKey:'object:'+object.id})),trees:map.objects.filter(o=>['palm','pine','oak'].includes(o.type)).map((o,treeId)=>({treeId,x:o.x,z:o.z,y:height(o.x,o.z)+(o.y||0),h:types[o.type].h*o.scale,r:.55*o.scale})),bridge:{start:1e9,end:1e9+1,length:0},spawns:Array.from({length:32},(_,i)=>{const x=spawn.x,z=spawn.z;return {x,z,y:Math.max(height(x,z)+(spawn.y||0),bridgeY(map,x,z,height))+.12,yaw:spawn.rotation};}),routes,traffic};}
 function signature(map){const m=validate(map);return JSON.stringify({template:m.template,size:m.size,objects:m.objects.map(({id,mg,...o})=>o).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))),terrain:m.terrain,paint:Object.fromEntries(Object.entries(m.paint).sort())});}
 
 function dynamics(map,h){
  const bodies=[],active=new Set(),changed=new Set(),bins=new Map();
  const key=(x,z)=>Math.floor(x/32)*10000+Math.floor(z/32);
  const index=(b,remove=false)=>{
   for(let a=Math.floor((b.x-b.r)/32);a<=Math.floor((b.x+b.r)/32);a++)for(let d=Math.floor((b.z-b.r)/32);d<=Math.floor((b.z+b.r)/32);d++){
    const k=a*10000+d;if(!bins.has(k))bins.set(k,new Set());let q=bins.get(k);if(remove)q.delete(b);else q.add(b)
   }
  };
  for(const o of map.objects){
    const t=types[o.type],fixed=o.locked!==false;
    if(o.type==='spawn'||t.group==='Triggers'||o.type==='car'&&!o.locked||!o.locked&&['foam','basketball','soccerball','bowlingball'].includes(o.type))continue;
    const w=t.w*o.scale*(o.sx||1),d=t.d*o.scale*(o.sz||1),y=t.h*o.scale*(o.sy||1);
    const p={x:o.x,y:h(o.x,o.z)+(o.y||0),z:o.z};
    const b={...p,p,o,w,d,h:y,i:bodies.length,r:Math.hypot(w,d,raised(o)?y*2:0)/2+4,vx:0,vy:0,vz:0,fixed,mass:clamp(Math.pow(w*d*y,.66)*.21,.25,75),building:t.group==='Buildings',road:t.group==='Roads'||o.type==='ramp',special:['tunnel','hoop','cannon','seesaw'].includes(o.type),axes:[{x:1,y:0,z:0},{x:0,y:1,z:0},{x:0,y:0,z:1}].map(a=>rotate(o,a))};
    b.faces=faces(b);bodies.push(b);index(b);if(!fixed)active.add(b)
  }

  // One translation per moving assembly. The constituent shapes still handle
  // contacts so gaps in an arch or spaces between houses remain open.
  const assemblies=new Map();
  for(const b of bodies)if(b.o.mg&&!b.fixed){
    const k=unit(b.o);if(!assemblies.has(k))assemblies.set(k,{items:[],mass:0});
    const g=assemblies.get(k);g.items.push(b);b.assembly=g;g.mass+=b.mass;active.delete(b);
  }
  for(const g of assemblies.values()){
    g.head=g.items[0];active.add(g.head);
    for(const b of g.items)b.mass=Math.min(120,g.mass)
  }
  function syncAssembly(g,x,y,z,vx,vy,vz,publish){
   for(const b of g.items){
    index(b,true);Object.assign(b,{x:b.p.x+x,y:b.p.y+y,z:b.p.z+z,vx,vy,vz});index(b);
    if(!b.dead)b.sync?.()
   }
   if(publish)changed.add(g.head)
  }
  function stepAssembly(g,dt){
    const a=g.head;let dx=a.vx*dt,dz=a.vz*dt,vy=a.vy-24*dt,dy=vy*dt,low=-Infinity;
    for(const b of g.items){dx=clamp(dx,-map.size/2-b.x,map.size/2-b.x);dz=clamp(dz,-map.size/2-b.z,map.size/2-b.z)}
    for(const b of g.items){
     if(b.dead)continue;
     const x=b.x+dx,z=b.z+dz;
     low=Math.max(low,h(x,z)-b.y);
     for(const other of bins.get(key(x,z))||[]){
      if(other.assembly===g||other.dead)continue;
      const top=surface(other,x,z);if(top<=b.y+.1)low=Math.max(low,top-b.y)
     }
    }
    if(low===-Infinity){active.delete(a);return}
    let vx=a.vx,vz=a.vz;
    if(dy<=low){dy=low;vy=0;let fr=Math.exp(-dt*4);vx*=fr;vz*=fr;if(Math.hypot(vx,vz)<.03){vx=vz=0;active.delete(a)}}
    syncAssembly(g,a.x-a.p.x+dx,a.y-a.p.y+dy,a.z-a.p.z+dz,vx,vy,vz,true)
  }
  function local(b,x,y,z){return b.axes.map(a=>(x-b.x)*a.x+(y-b.y)*a.y+(z-b.z)*a.z)}
  function surface(b,x,z){
    if(b.faces)return deck(b,x,z)?.y??-Infinity;
    if(b.dead||b.special||b.o.type==='text'||b.axes[1].y<.2)return -Infinity;
    const n=b.axes[1],dy=(b.h-(x-b.x)*n.x-(z-b.z)*n.z)/n.y,[u,,v]=local(b,x,b.y+dy,z),a=u*2/b.w,d=v*2/b.d,r=Math.hypot(a,d);
    if(Math.abs(a)>1||Math.abs(d)>1)return -Infinity;
    const type=b.o.type;
    if(['cup','pole','polygon','sphere','flatPoly'].includes(type)&&r>1)return -Infinity;
    if(type==='cup'&&r<.85)return b.y+dy-b.h*.875/n.y;
    if(type==='sphere'||type==='polygon')return b.y+dy-b.h*.5*(1-Math.sqrt(1-r*r))/n.y;
    if(type==='ring'||b.road)return -Infinity;
    return b.y+dy
  }
  // Flat faces on builder solids can serve as roads, even when a wall is laid on its side.
  // Use the same local axes as the mesh and reserve the side response for tall edges.
  function faces(b){
    const round=b.o.type==='flatPoly'||b.o.type==='pole';
    if(!round&&!['cube','wall','foam'].includes(b.o.type)&&!(b.building&&raised(b.o)))return null;
    const low=[-b.w/2,0,-b.d/2],high=[b.w/2,b.h,b.d/2],result=[];
    for(let i=0;i<3;i++){
      const n=b.axes[i];if(round&&i!==1||Math.abs(n.y)<.50)continue;
      result.push({i,n,plane:n.y>0?high[i]:low[i],low,high,round,slope:{x:-n.x/n.y,z:-n.z/n.y}});
    }
    return result;
  }
  function deck(b,x,z,reach=0){
    if(!b.faces||b.dead||b.buildingRef?.collapsed)return null;
    let best=null;
    for(const f of b.faces){
      const n=f.n;
      let y=b.y+(f.plane-(x-b.x)*n.x-(z-b.z)*n.z)/n.y;
      const pos=local(b,x,y,z);
      let dx=0,dz=0,inside=true;
      for(let i=0;i<3;i++)if(i!==f.i){
        const delta=clamp(pos[i],f.low[i],f.high[i])-pos[i];
        if(Math.abs(delta)<1e-6)continue;
        if(!reach){inside=false;break}
        dx+=b.axes[i].x*delta;dz+=b.axes[i].z*delta;y+=b.axes[i].y*delta;
      }
      if(!inside||dx*dx+dz*dz>reach*reach)continue;
      if(f.round){
        const u=2*pos[0]/b.w,v=2*pos[2]/b.d,count=b.o.type==='pole'?16:b.o.sides||6;
        const half=Math.PI/count,angle=Math.atan2(u,v);
        const radial=Math.hypot(u,v)*Math.cos(angle-(2*Math.floor(angle/(2*half))+1)*half);
        if(radial>Math.cos(half)+1e-6+2*reach/Math.min(b.w,b.d))continue;
      }
      if(!best||y>best.y)best={y,slope:f.slope,slab:true};
    }
    return best;
  }
  function support(c){
    let best=null;
    for(const b of bins.get(key(c.x,c.z))||[]){
      if(b.building&&!b.faces||b.road||b.dead)continue;
      const hit=b.faces?deck(b,c.x,c.z):{y:surface(b,c.x,c.z)};
      if(!hit||!Number.isFinite(hit.y)||best&&hit.y<=best.y)continue;
      if(hit.slope){
        const rise=hit.slope.x*(c.vx||0)+hit.slope.z*(c.vz||0);
        const gap=c.y-hit.y-.12;
        // Compare vertical speed with the rising surface. A fast ascent isn't a jump.
        if(gap<-.56||((c.vy||0)>Math.max(0,rise)+4&&gap>.12))continue;
      }else if(c.y<hit.y-.75||c.vy>4)continue;
      best=hit;
    }
    return best;
  }
  function contact(b,c,s){
    const size=s?.size||1,r=.89*size;
    if(b.dead||b.fixed&&b.special||b.o.type==='text'||(b.fixed&&b.o.type!=='car'&&types[b.o.type].group!=='Basics'&&!root.IslaV24?.kinds[b.o.type]))return;
    if(b.faces){
      const top=deck(b,c.x,c.z)||deck(b,c.x,c.z,2.5*size);
      if(top&&c.y+.44>=top.y)return;
    }
    for(const t of [1.32,0,-1.32]){
     const x=c.x+Math.sin(c.yaw)*t*size,z=c.z+Math.cos(c.yaw)*t*size,[u,v,w]=local(b,x,c.y+r,z);
     if(v< -r||v>b.h+r||Math.abs(u)>b.w/2+r||Math.abs(w)>b.d/2+r)continue;
     let px=b.w/2+r-Math.abs(u),pz=b.d/2+r-Math.abs(w),a=px<pz?Math.sign(u)||1:0,d=px<pz?0:Math.sign(w)||1,depth=Math.min(px,pz);
     const type=b.o.type;
     if(type==='tunnel'&&Math.hypot(u*2/b.w,v/b.h)<1-r*2/b.w)continue;if(type==='hoop'&&Math.abs(w+b.d*.47)>2)continue;if(type==='cannon'&&Math.abs(u)<b.w*.4)continue;if(type==='ring'){
      let inner=Math.hypot((Math.abs(u)+r)*2/b.w,(Math.abs(v-b.h*.5)+r)*2/b.h);if(inner<.75||Math.hypot(u*2/b.w,v*2/b.h-1)>1+r*2/Math.min(b.w,b.h))continue
     }
     if(['pole','cup','sphere','flatPoly','polygon'].includes(type)){
      const rad=Math.hypot(u*2/b.w,w*2/b.d),f=r*2/Math.min(b.d,b.w);
      if(rad>1+f||type==='cup'&&rad<.85-f&&v>b.h*.12)continue;
      const direction=type==='cup'&&rad<.92?-1:1;a=direction*u/(Math.hypot(u,w)||1);d=direction*w/(Math.hypot(u,w)||1);
      depth=Math.min(depth,Math.abs(rad-(direction===1?1:.85))*Math.min(b.d,b.w)*.5+r)
     }
     const nx=a*b.axes[0].x+d*b.axes[2].x,nz=a*b.axes[0].z+d*b.axes[2].z;
     // Resolve a blocking edge along its horizontal unit normal. A tilted
     // solid otherwise retains part of the speed into a wall every step.
     const len=b.faces?Math.hypot(nx,nz):1;
     if(len<.01)continue;
     return {nx:nx/len,nz:nz/len,depth:depth/Math.max(.5,len)}
    }
  }
  function collide(c,s,move){const kicked=new Set();
   for(const b of bins.get(key(c.x,c.z))||[]){
    const hit=contact(b,c,s);if(!hit)continue;
    const {nx,nz,depth}=hit,dot=(c.vx-b.vx)*nx+(c.vz-b.vz)*nz;
    if(move){
     if(b.fixed||dot>=-.35)continue;
     const kick=Math.min(60,-dot*1.35/(1+b.mass/Math.max(1,s?.mass||1)));
     const a=b.assembly?.head||b;if(kicked.has(a))continue;kicked.add(a);a.vx-=nx*kick;a.vz-=nz*kick;a.vy=Math.max(a.vy,kick*.22);if(!a.assembly&&!a.building&&!a.road&&!a.special){a.spinX=(a.spinX||0)+nz*kick/(Math.max(1,a.h)*4);a.spinZ=(a.spinZ||0)-nx*kick/(Math.max(1,a.h)*4);}active.add(a)
    }else if(!b.building&&!b.road&&!b.special){
     const f=b.fixed?1:b.mass/(b.mass+1);c.x+=nx*depth*f;c.z+=nz*depth*f;
     if(dot<0){c.vx-=nx*dot*f;c.vz-=nz*dot*f}
    }
   }
  }
  function step(dt,drivers){
   for(const b of active){if(b.assembly){stepAssembly(b.assembly,dt);continue}
    if(b.dead){active.delete(b);continue}
    index(b,true);b.vy-=24*dt;
    b.x=clamp(b.x+b.vx*dt,-map.size/2,map.size/2);b.z=clamp(b.z+b.vz*dt,-map.size/2,map.size/2);
    let y=h(b.x,b.z);
    if(b.spinX||b.spinZ){
     b.tipX=(b.tipX||0)+b.spinX*dt;b.tipZ=(b.tipZ||0)+b.spinZ*dt;
     const damping=Math.exp(-dt*(b.y<=y+.2?7:1));b.spinX*=damping;b.spinZ*=damping;
     const rot={...b.o,pitch:(b.o.pitch||0)+b.tipX,roll:(b.o.roll||0)+b.tipZ};
     b.axes=[{x:1,y:0,z:0},{x:0,y:1,z:0},{x:0,y:0,z:1}].map(a=>rotate(rot,a));
     y+=Math.abs(b.axes[0].y)*b.w/2+Math.abs(b.axes[2].y)*b.d/2+Math.max(0,-b.axes[1].y*b.h);
    }
    for(const other of bins.get(key(b.x,b.z))||[]){const top=surface(other,b.x,b.z);if(top<=b.y+.1)y=Math.max(y,top)}
    b.y+=b.vy*dt;
    if(b.y<=y){b.y=y;b.vy=0;let fr=Math.exp(-dt*4);b.vx*=fr;b.vz*=fr;if(Math.hypot(b.vx,b.vz)<.03)active.delete(b)}
    index(b);changed.add(b);b.sync?.()
   }
   for(let p of drivers)if(!p.state.parked)collide(p.state,p.spec,true)
  }
  function snapshot(full){let rows=[];for(let b of full?bodies:changed)if((!b.assembly||b.assembly.head===b)&&!b.fixed&&(b.y!==b.p.y||b.x!==b.p.x||b.z!==b.p.z||!full))rows.push([b.i,b.x,b.y,b.z,b.vx,b.vy,b.vz,b.tipX||0,b.tipZ||0]);if(!full)changed.clear();return rows}
  function apply(rows){for(const [i,x,y,z,vx,vy,vz,tipX=0,tipZ=0]of rows||[]){let b=bodies[i];if(!b||b.fixed)continue;if(b.assembly){syncAssembly(b.assembly,x-b.p.x,y-b.p.y,z-b.p.z,vx,vy,vz,false);continue}index(b,true);Object.assign(b,{x,y,z,vx,vy,vz,tipX,tipZ});if(tipX||tipZ){const o={...b.o,pitch:(b.o.pitch||0)+tipX,roll:(b.o.roll||0)+tipZ};b.axes=[{x:1,y:0,z:0},{x:0,y:1,z:0},{x:0,y:0,z:1}].map(a=>rotate(o,a));}index(b);b.sync?.();active.add(b)}}
  function bindProps(props){if(!props)return;const items=[...props.list,...props.tunnels,...props.frames];
  for(const b of bodies)if(b.special&&!b.fixed){const group=items.filter(k=>k.id===b.o.id),pos={...b.p},prior=b.sync;
    b.sync=()=>{for(const g of group){g.x+=b.x-pos.x;g.y+=b.y-pos.y;g.z+=b.z-pos.z}Object.assign(pos,{x:b.x,y:b.y,z:b.z});prior?.()}
  }}
  const roofs=new Map(bodies.filter(b=>b.building&&b.faces).map(b=>[b.o.id,b]));
  function onRoof(id,c,size){
    const b=roofs.get(id);if(!b)return false;
    const face=deck(b,c.x,c.z)||deck(b,c.x,c.z,2.5*size);
    return !!face&&c.y+.44>=face.y;
  }
  function restoreDamage(){for(const b of bodies)if(b.dead){b.dead=false;b.sync?.();if(!b.fixed)active.add(b.assembly?.head||b);}}
  return {bodies,snapshot,step,apply,support,collide,bindProps,onRoof,restoreDamage}
 }

 function compact(m){
  if(m.objects.length<1200)return JSON.stringify(m);
  const objects=m.objects.map(o=>{const v={...o};if(!o.pitch)delete v.pitch;if(!o.roll)delete v.roll;if(!o.customColor){delete v.customColor;if(o.color===defaultColor(o.type,o.surface))delete v.color}if(o.surface==='asphalt')delete v.surface;return v});
  return JSON.stringify({...m,objects});
 }
 const api={unit,within,members,tidy,mergeUnits,splitUnit,nextGroup,checkSpace,limit,slots,validMerge,fixedPart,isBridge,bridgeFrom,ports,nearbyEnd,snapTo,compact,dynamics,textures,stamp,align,trafficSupport,rotate,point,raised,defaultColor,objectRoads,roadCorners,roadSupports,objectBounds,spawnPoint,templates,sizes,types,clamp,fresh,validate,field,paths,roadObjects,roads,network,trafficPaths,buildingPlans,worldData,signature};root.IslaMaker28=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
