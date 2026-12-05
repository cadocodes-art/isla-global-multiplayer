/* Ironhaven Harbor: authored quays, ship decks and a tidal industrial playground. */
(()=>{'use strict';const W=Isla,T=THREE,M=IslaMaker;if(W.mapId!=='harbor')return;
 const H=W.harbor={roads:[],ships:[],bridges:[],lamps:[],clock:0},floor=8,TAU=Math.PI*2;
 Object.assign(W,{span:3600,depth:3600,N:301,NZ:301,minX:-1800,minZ:-1800,mapBounds:{x:-1800,z:-1800,size:3600},environmentColor:'#c4ac9c',roadColor:'#636c72',customRoadMarkings:true});
 const piers=[-1050,-350,350,1050],landRects=[{x:0,z:775,w:3100,d:1350},...piers.map(x=>({x,z:-230,w:180,d:660})),{x:-1410,z:-510,w:240,d:1200}];
 const boxDistance=(x,z,b)=>Math.max(Math.abs(x-b.x)-b.w/2,Math.abs(z-b.z)-b.d/2);
 H.landDistance=(x,z)=>Math.min(...landRects.map(b=>boxDistance(x,z,b)));
 W.mapRawHeight=(x,z)=>{const d=H.landDistance(x,z);return d<=-2?floor:d<3?W.mix(floor,-7,W.smooth(-2,3,d)):-7-Math.min(33,(d-3)*.11);};
 W.mapGroundColor=(x,z,h,slope,c)=>c.set(h>5?'#9b9b91':h>0?'#736f65':'#5c7372').multiplyScalar(.92+W.noise(x*.032,z*.032)*.1);
 W.groundType=()=> 'asphalt';W.extendRoads=W.makeRuizBuildings=W.makeRuizDetails=null;W.makeBridge=()=>{};W.bridgeSurface=W.approachSurface=()=>null;W.bridge={start:1e9,end:1e9+1,length:0,deckY:0};
 W.spawn={x:-1230,z:1140,yaw:Math.PI/2};W.vehicle.lastSafe={...W.spawn};W.mapPreview=()=>({x:1170,y:410,z:970,lookX:-280,lookY:20,lookZ:-230,fov:60});
 W.placeName=(x,z)=>x<-1190&&z<30?'IRONHAVEN · DRY DOCK':z<20?'IRONHAVEN · CARGO QUAYS':z>950?'IRONHAVEN · SEAWALL HIGHWAY':x>800?'IRONHAVEN · OLD SHIPYARD':'IRONHAVEN · CONTAINER DISTRICT';
 W.makeMapRoads=()=>{
  for(const [pts,width,closed,name]of [
   [[[-1340,1170],[0,1190],[1320,1170],[1400,950],[1400,240],[1200,160],[0,160],[-1320,160],[-1400,350],[-1400,980]],26,true,'Seawall Highway'],
   [[[-1280,650],[0,650],[1280,650]],20,false,'Freight Boulevard'],
   [[[-1050,160],[-1050,-180],[-1050,-490]],18,false,'West Terminal'],
   [[[-350,160],[-350,-180],[-350,-490]],18,false,'Crane Quay'],
   [[[350,160],[350,-180],[350,-490]],18,false,'Container Pier'],
   [[[1050,160],[1050,-180],[1050,-490]],18,false,'East Cargo Quay'],
   [[[-1400,650],[-1400,-110],[-1410,-710],[-1410,-1010]],18,false,'Dry Dock Access'],
   [[[-800,160],[-800,650],[-800,1170]],16,false,'Foundry Street'],
   [[[0,160],[0,650],[0,1190]],16,false,'Harbor Central'],
   [[[800,160],[800,650],[800,1170]],16,false,'Shipwright Avenue']]){const r=W.addRoad(pts,width,closed,name);if(name==='Dry Dock Access'){r.elevated=true;r.samples.forEach(p=>p.y=floor+.08);}}
 };
 const line=(a,b,step=5)=>Array.from({length:Math.ceil(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)/step)+1},(_,i,arr)=>{const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)/step);return {x:W.mix(a.x,b.x,i/n),y:W.mix(a.y,b.y,i/n),z:W.mix(a.z,b.z,i/n)};});
 function surface(name,points,width,color='#7c8990',thickness=.8){const samples=points.map((p,i)=>{const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],t=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z).normalize(),r=new T.Vector3(t.z,0,-t.x).normalize(),u=new T.Vector3().crossVectors(t,r).normalize();return {...p,width,right:p.right||{x:r.x,y:r.y,z:r.z},up:p.up||{x:u.x,y:u.y,z:u.z}};}),road={name,samples,width,color,thickness,conform:false,elevated:true,surface:'asphalt'};samples.forEach((p,index)=>{p.road=road;p.index=index;});H.roads.push(road);return road;}
 const straight=(name,a,b,width,color,depth)=>surface(name,line(a,b),width,color,depth);
 // Three reachable working ships, with open driving decks and a superstructure.
 for(const [i,x]of [-810,-110,590].entries()){const s={x,z:-265,w:78,d:310,y:13,name:['MV SANTA LUZ','MV NORTH STAR','MV RUIZ'][i]};H.ships.push(s);straight(s.name+' deck',{x,z:-410,y:13},{x,z:-120,y:13},72,'#627f80',1.6);straight('Boarding ramp '+i,{x:x-160,z:-190,y:8},{x:x-28,z:-190,y:13},17,'#9aa4a6',.6);}
 // The tilted wreck is a hollow, traversable hull. Its interior rolls by 18°.
 const wreck={x:1145,z:795,w:126,d:330,angle:.31,name:'THE LEANING MERIDIAN'};H.wreck=wreck;
 for(let j=0;j<12;j++){const z0=wreck.z-wreck.d/2+j*wreck.d/12,z1=z0+wreck.d/12;const right={x:Math.cos(wreck.angle),y:Math.sin(wreck.angle),z:0},up={x:-Math.sin(wreck.angle),y:Math.cos(wreck.angle),z:0};surface('Tilted ship interior',[{x:wreck.x,y:29,z:z0,right,up},{x:wreck.x,y:29,z:z1,right,up}],wreck.w,'#a98667',1);}
 straight('Wreck entry',{x:1145,z:1060,y:8},{x:1145,z:940,y:29},26,'#a8a496',1);
 // Curved drydock bowl: drive up either hull side, then launch off the lip.
 for(let i=0;i<20;i++){const x0=-1515+i*10,x1=x0+10,y=x=>9+Math.pow((x+1415)/100,2)*28;straight('Curved drydock hull',{x:x0,y:y(x0),z:-720},{x:x1,y:y(x1),z:-720},220,'#a3a5a0',1.1);}
 straight('Drydock entry',{x:-1415,y:8,z:-950},{x:-1415,y:9,z:-820},24,'#aaa68e',.9);
 // Elevated container route, with an open tunnel beneath its central bridge.
 straight('Container climb',{x:-1160,y:8,z:470},{x:-1160,y:29,z:330},16,'#daaa58',.8);
 straight('Container rooftop run',{x:-1160,y:29,z:330},{x:-930,y:29,z:330},25,'#68899b',1);
 straight('Freight skybridge',{x:-930,y:29,z:330},{x:-620,y:29,z:330},18,'#c7b16e',1.1);
 straight('Rooftop descent',{x:-620,y:29,z:330},{x:-620,y:8,z:530},20,'#9ba4a2',.8);
 // Stunt jumps are deliberately placed beside working roads, never in traffic.
 const planRamps=()=>{if(W.ramps.length)return W.ramps;for(const [x,z,yaw,d,rise]of [[-500,1030,Math.PI/2,42,9],[520,1030,-Math.PI/2,42,10],[-1080,900,0,35,7],[360,820,Math.PI,38,8],[1260,510,Math.PI,30,8],[-300,-430,Math.PI,35,8],[400,-430,Math.PI,35,8]]){const r={id:W.ramps.length+1,kind:'ramp',x,z,yaw,co:Math.cos(yaw),si:Math.sin(yaw),w:13,d,rise,baseY:floor,y:floor-.5,h:rise+2,openFrame:true,deckThickness:.6,supportAlong:[d*.65,d*.9],supportGround:true};W.ramps.push(r);}return W.ramps;};W.planRamps=planRamps;
 function material(c,metal=0){return W.mat(c,.76,metal);}
 function collider(x,y,z,w,h,d,yaw=0){const b={kind:'harborStructure',x,y,z,w,h,d,yaw,preciseHeight:true};W.colliders.push(b);return b;}
 function structuralBox(scene,x,y,z,w,h,d,mat,yaw=0){const m=W.box(scene,x,y+h/2,z,w,h,d,mat);m.rotation.y=yaw;collider(x,y,z,w,h,d,yaw);return m;}
 const colors=['#8f4236','#4b717c','#c5a35d','#56796b','#7d8194','#be7950'];
 H.buildingPlans=[];
 for(let row=0;row<5;row++)for(let col=0;col<12;col++){const x=-1090+col*60,z=245+row*58;if(Math.abs(x+800)<48||Math.abs(x)<48||Math.abs(x+620)<32||x<-900&&z<400)continue;const h=8+(row+col)%3*8;H.buildingPlans.push({x,z,w:42,d:18,h,y:8,name:'Freight stack',color:colors[(row*3+col)%colors.length]});}
 for(const [x,z,w,d,h,name]of [[-480,860,150,110,34,'Customs House'],[300,430,220,170,45,'Ironhaven Warehouse'],[550,870,130,100,26,'Engine Works'],[-100,860,80,80,68,'Harbor Control'],[1080,400,180,130,40,'Shipwright Hall']])H.buildingPlans.push({x,z,w,d,h,y:8,name,color:'#a6a49b'});
 for(const district of [{x:-1190,z:740,cols:6,rows:5},{x:90,z:230,cols:8,rows:6}])for(let row=0;row<district.rows;row++)for(let col=0;col<district.cols;col++){const x=district.x+col*56,z=district.z+row*45,w=42,d=19,h=8+(row*3+col)%4*8;if(H.buildingPlans.some(b=>Math.abs(b.x-x)<(b.w+w)/2+8&&Math.abs(b.z-z)<(b.d+d)/2+8)||Math.abs(x+800)<35||Math.abs(x)<35)continue;H.buildingPlans.push({x,z,y:8,w,d,h,name:'Export container stack',color:colors[(row+col*2)%colors.length]});}
 for(const s of H.ships)H.buildingPlans.push({x:s.x,z:s.z-100,y:13,w:60,d:45,h:28,name:s.name+' bridge',color:'#c6c9c2'});
 for(const [i,s]of H.ships.entries())for(let row=0;row<3;row++)H.buildingPlans.push({x:s.x+17,z:s.z+row*48-30,y:13,w:24,d:38,h:8+(i+row)%2*8,name:'Ship cargo',color:colors[(i+row)%colors.length]});
 // Reserve the full ramp footprint, 65 m to approach and 100 m to land.
 planRamps();
 H.rampClearance=(b)=>W.ramps.some(r=>{const p=W.rampLocal(r,b.x,b.z),cross=Math.abs(r.co)*b.w/2+Math.abs(r.si)*b.d/2,along=Math.abs(r.si)*b.w/2+Math.abs(r.co)*b.d/2;return Math.abs(p.across)<r.w/2+8+cross&&p.along+along>-65&&p.along-along<r.d+100;});
 // Keep elevated container routes clear as well: the ascent and descent used
 // to intersect stacks that were taller than the deck itself.
 H.routeClearance=b=>H.roads.some(r=>r.name.startsWith('Container ')||r.name==='Freight skybridge'||r.name==='Rooftop descent'?r.samples.some(p=>{const dx=b.x-p.x,dz=b.z-p.z,across=dx*p.right.x+dz*p.right.z,forward=-dx*p.right.z+dz*p.right.x,ex=Math.abs(p.right.x)*b.w/2+Math.abs(p.right.z)*b.d/2,ez=Math.abs(p.right.z)*b.w/2+Math.abs(p.right.x)*b.d/2;return Math.abs(across)<r.width/2+5+ex&&Math.abs(forward)<4+ez&&b.y+b.h>p.y-1&&b.y<p.y+6;}):false);
 H.buildingPlans=H.buildingPlans.filter(b=>!H.rampClearance(b)&&!H.routeClearance(b));
 for(const b of H.buildingPlans)b.noAutoFacade=true;
 W.makeBuildings=scene=>{W.buildings=[];W.colliders=[];for(const [id,p]of H.buildingPlans.entries()){const group=new T.Group();group.position.set(p.x,p.y,p.z);scene.add(group);const wall=material(p.color,.25),trim=material('#38484d',.4),b={...p,id,yaw:0,hp:100,maxHp:100,group,wall,collapsed:false,lastHit:-10,cracks:[],windows:[],pieces:[]};b.body=W.box(group,0,p.h/2,0,p.w,p.h,p.d,wall);b.body.userData.v237Wall=true;for(let y=0;y<p.h;y+=8){W.box(group,0,y+.22,p.d/2+.1,p.w,.4,.25,trim);for(let x=-p.w/2+2;x<p.w/2;x+=4)W.box(group,x,y+4,p.d/2+.18,.2,7.4,.18,trim);}W.box(group,0,p.h+.1,0,p.w+.2,.2,p.d+.2,trim);W.buildings.push(b);W.colliders.push(b);}};
 W.makeVegetation=scene=>{W.trees=[];W.grass=new T.Group();scene.add(W.grass);};
 function slab(scene,r){const corners=M.roadCorners(r,W.height),top=[],sides=[],quad=(v,a,b,c,d)=>{for(const p of [a,c,b,b,c,d])v.push(p.x,p.y,p.z);};for(let i=1;i<corners.length;i++){const [a,b]=corners[i-1],[c,d]=corners[i],down=p=>({...p,y:p.y-r.thickness}),aa=down(a),bb=down(b),cc=down(c),dd=down(d);quad(top,a,b,c,d);quad(sides,aa,a,cc,c);quad(sides,b,bb,d,dd);quad(sides,bb,aa,dd,cc);if(i===1)quad(sides,a,aa,b,bb);if(i===corners.length-1)quad(sides,cc,c,dd,d);}const g=new T.Group();for(const [v,c]of [[top,r.color],[sides,'#465761']]){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.computeVertexNormals();const m=new T.Mesh(geo,material(c,.25));m.castShadow=m.receiveShadow=true;g.add(m);}scene.add(g);return g;}
 function label(scene,text,x,y,z,width=34){const texture=W.textureCanvas(512,(c,n)=>{c.fillStyle='#20383e';c.fillRect(0,0,n,n/4);c.fillStyle='#e9d6a4';c.font='bold 44px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,n/2,n/8,n-30);}),m=new T.Mesh(new T.PlaneGeometry(width,width/4),new T.MeshBasicMaterial({map:texture,transparent:true,side:T.DoubleSide}));m.position.set(x,y,z);scene.add(m);return m;}
 W.makeRoadDetails=scene=>{
  const metal=material('#52616c',.65),rust=material('#7d4d39',.25),concrete=material('#9c9e96'),yellow=material('#d6b363'),white=material('#dddac9');
  for(const r of H.roads)slab(scene,r);
  for(const b of W.buildings)if(/Warehouse|House|Works|Control|Hall/.test(b.name))label(b.group,b.name.toUpperCase(),0,Math.min(b.h-2,10),b.d/2+.3,Math.min(60,b.w-6));
  for(const r of W.roads){for(const side of [-1,1])W.makeRoadStrip(scene,r.samples,.15,white,side*(r.width/2-.65),.17);for(let i=1;i<r.samples.length-4;i+=8)W.makeRoadStrip(scene,r.samples.slice(i,i+4),.15,yellow,0,.18);}
  // Quay faces continue below water; bollards leave broad open boarding entrances.
  for(const x of piers){for(const sign of [-1,1]){W.box(scene,x+sign*90,-.5,-230,1,17,660,concrete);for(let z=-500;z<70;z+=65)if(Math.abs(z+190)>26)structuralBox(scene,x+sign*84,8,z,2.2,1.6,2.2,metal);}W.box(scene,x,-.5,-560,180,17,1,concrete);}
  for(const s of H.ships){const hull=new T.Group();scene.add(hull);for(const sign of [-1,1]){W.box(hull,s.x+sign*(s.w/2-2),4,s.z,4,18,s.d,rust);for(const [a,b]of [[s.z-145,s.z+60],[s.z+90,s.z+145]])structuralBox(hull,s.x+sign*36,13,(a+b)/2,1,1.1,b-a,metal);}const bow=new T.Mesh(new T.CylinderGeometry(39,30,15,3),rust);bow.rotation.y=Math.PI;bow.position.set(s.x,4,s.z+145);hull.add(bow);W.box(hull,s.x,4,s.z-150,s.w,18,3,rust);label(scene,s.name,s.x,24,s.z+100,48);}
  for(const s of H.ships){const mast=new T.Group();scene.add(mast);W.box(mast,s.x,49,s.z-110,.7,20,.7,metal);W.box(mast,s.x,54,s.z-110,18,.5,.5,white);const stack=W.box(mast,s.x+17,45,s.z-110,9,10,8,rust);W.box(mast,s.x+17,50.3,s.z-110,9,.6,8,metal);for(const side of [-1,1])W.box(mast,s.x+side*29,35,s.z-76,1.2,9,1.2,white);}
  // Cranes have open legs, cross bracing and traversable catwalks overhead.
  for(const [i,x]of [-1050,-350,350,1050].entries()){const z=-330,group=new T.Group();scene.add(group);for(const a of [-1,1])for(const b of [-1,1]){structuralBox(group,x+a*57,8,z+b*25,3.5,76,3.5,yellow);const beam=W.box(group,x+a*57,46,z,2.1,2.1,88,metal);beam.rotation.x=b*.82;}W.box(group,x,86,z,128,6,12,yellow);W.box(group,x+60,91,z,240,3.5,5,metal);W.box(group,x+140,65,z,.3,50,.3,metal);W.box(group,x+140,40,z,8,3,8,metal);W.box(group,x-15,78,z,12,8,11,material('#8ca7aa'));label(scene,'TERMINAL '+(i+1),x,88,z+7,45);}
  // Hidden container room: wall sections and a roof leave an actual doorway.
  for(const sign of [-1,1])structuralBox(scene,-520+sign*20,8,560,1,8,44,metal);structuralBox(scene,-520,8,538,40,8,1,metal);for(const sign of [-1,1])structuralBox(scene,-520+sign*14,8,582,12,8,1,metal);straight('Hidden container roof',{x:-520,y:16,z:538},{x:-520,y:16,z:582},40,'#678d7c',.6);slab(scene,H.roads.at(-1));label(scene,'THE QUIET HOLD',-520,12,539,20);
  // Micro gaps are physically narrow, with routes open on both ends.
  for(let i=0;i<4;i++){const x=-150+i*20,z=550;structuralBox(scene,x-3.2,8,z,5,5,24,metal);structuralBox(scene,x+3.2,8,z,5,5,24,metal);W.box(scene,x,12,z,12,.6,24,yellow);}label(scene,'MICRO EXPRESS',-120,15,563,35);
  // Wreck ribs follow the same roll as the driving floor; both ends remain open.
  const wr=new T.Group();wr.position.set(wreck.x,29,wreck.z);wr.rotation.z=wreck.angle;scene.add(wr);for(const side of [-1,1])W.box(wr,side*64,12,0,2,24,330,rust);for(let z=-145;z<=145;z+=29){const rib=new T.Mesh(new T.TorusGeometry(66,.9,5,32,Math.PI),metal);rib.rotation.z=0;rib.position.z=z;wr.add(rib);}label(scene,'THE LEANING MERIDIAN',1145,58,960,100);
  // Static side faces of the wreck match its rolled geometry and never cover its interior.
  const ca=Math.cos(wreck.angle),sa=Math.sin(wreck.angle);for(const side of [-1,1]){const p={x:wreck.x+ca*side*64,y:29+sa*side*64,z:wreck.z};W.colliders.push({kind:'harborStructure',x:p.x-sa*12,y:p.y,z:p.z,w:20,h:30,d:330,yaw:0,obb:{origin:p,axes:[{x:ca,y:sa,z:0},{x:-sa,y:ca,z:0},{x:0,y:0,z:1}],w:2,h:24,d:330}});}
  for(let x=-1350;x<=1350;x+=180){const z=1110,post=new T.Group();scene.add(post);W.box(post,x,21,z,.55,26,.55,metal);W.box(post,x+3,34,z,6,.4,.6,metal);const glow=new T.MeshStandardMaterial({color:'#fff2cb',emissive:'#ffe2a0',emissiveIntensity:.8});const head=W.box(post,x+6,33.6,z,2,.3,1.2,glow);post.userData.lamp={head,material:glow};H.lamps.push(post);collider(x,8,z,.6,26,.6);}
  for(const x of [-1525,-1305])for(let z=-820;z<=-620;z+=40){structuralBox(scene,x,8,z,1.2,41,1.2,metal);W.box(scene,x,49,z,8,.6,40,yellow);}for(const z of [-820,-620])W.box(scene,-1415,52,z,230,3,4,yellow);
  label(scene,'IRONHAVEN HARBOR',-220,56,1120,240);label(scene,'SEAWALL HIGHWAY',-1150,21,1130,80);label(scene,'DRY DOCK',-1415,52,-830,100);label(scene,'ROOFTOP RUN',-1160,39,330,60);
  H.makeDrawbridge(scene,metal,yellow);
  W.installMakerDriving(H.roads,W.height);
 };
 // Two opposing bascule leaves cross a 140-m shipping channel between quays.
 H.bridgePhase=seconds=>{const p=((seconds%80)+80)%80;return p<25?0:p<40?W.smooth(25,40,p)*.73:p<53?.73:(1-W.smooth(53,75,p))*.73;};
 H.makeDrawbridge=(scene,steel,stripe)=>{for(const center of [0,-300])for(const side of [-1,1]){const pivot={x:-1400,z:center+side*70},group=new T.Group();group.position.set(pivot.x,8.04,pivot.z);group.userData.dynamic=true;scene.add(group);W.box(group,0,-.5,-side*35,19,1,70,steel);for(const edge of [-1,1])W.box(group,edge*8.8,.12,-side*35,.5,.25,70,stripe);const r={id:100+H.bridges.length,kind:'ramp',harborBridge:true,pivot,side,x:pivot.x,z:center+side*35,yaw:side>0?Math.PI:0,co:side>0?-1:1,si:0,w:19,d:70,span:70,baseY:8,y:7,h:55,rise:0,group};H.bridges.push(r);W.ramps.push(r);}
  // The route spans a channel cut through the long western quay.
  label(scene,'DRAWBRIDGE · KEEP MOVING',-1400,22,-205,90);
 };
 const baseHeight=W.mapRawHeight;W.mapRawHeight=(x,z)=>Math.abs(x+1400)<130&&(Math.abs(z+300)<70||Math.abs(z)<70)?-12:baseHeight(x,z);
 const roadStrip=W.makeRoadStrip;W.makeRoadStrip=(scene,samples,...args)=>{if(samples[0]?.road.name!=='Dry Dock Access')return roadStrip(scene,samples,...args);let run=[];for(const p of samples){if(Math.abs(p.z+300)<70||Math.abs(p.z)<70){if(run.length>1)roadStrip(scene,run,...args);run=[];}else run.push(p);}if(run.length>1)return roadStrip(scene,run,...args);};
 const rampHeight=W.rampHeight,rampGradient=W.rampGradient;W.rampHeight=(r,x,z)=>r.harborBridge?r.baseY+.04+r.rise*W.clamp(W.rampLocal(r,x,z).along/r.d,0,1):rampHeight(r,x,z);W.rampGradient=(r,x,z)=>r.harborBridge?{x:r.si*r.rise/r.d,z:r.co*r.rise/r.d}:rampGradient(r,x,z);
 H.updateBridges=(time,c)=>{const angle=H.bridgePhase(time);for(const r of H.bridges){const oldHeight=c&&c.ramp===r?W.rampHeight(r,c.x,c.z):null;r.d=r.span*Math.cos(angle);r.rise=r.span*Math.sin(angle);r.x=r.pivot.x;r.z=r.pivot.z-r.side*r.d/2;r.group.rotation.x=r.side*angle;if(oldHeight!==null){const p=W.rampLocal(r,c.x,c.z);if(p.along>=0&&p.along<=r.d){c.y+=W.rampHeight(r,c.x,c.z)-oldHeight;}else c.ramp=null;}}};
 const driveHeight=W.driveHeight;W.driveHeight=(x,z,below)=>{let h=driveHeight(x,z,below);if(below)return h;const c=W.vehicle,y=c?.y??h;if(Math.abs(x+1400)<9&&Math.abs(z)>=70&&Math.abs(z+300)>=70&&H.landDistance(x,z)<0)h=Math.max(h,8.16);for(const r of H.bridges){const p=W.rampLocal(r,x,z);if(Math.abs(p.across)<=r.w/2&&p.along>=0&&p.along<=r.d){const deck=W.rampHeight(r,x,z);if(y>=deck-.65)h=Math.max(h,deck);}}return Math.max(h,W.makerRoadHeight?.(x,z,-Infinity,y+.55)??-Infinity);};
 W.trafficHeight=(x,z)=>driveHeight(x,z,true);W.initCityTraffic=(route,place)=>{W.traffic=[];W.trafficRoutes=[];const r=route(W.roads[0].samples);W.trafficRoutes.push(r);for(let i=0;i<18;i++){const cruise=18+i%4*2,t={id:i,route:r,distance:(i+.25)*r.length/18,direction:i%2?1:-1,cruise,speed:cruise,lane:2.35,offsetX:0,offsetZ:0,driftX:0,driftZ:0,stun:0,w:1.9,d:4.4,color:colors[i%colors.length]};W.traffic.push(t);place(t);}};
 const step=W.stepVehicle;W.stepVehicle=(dt,input,time)=>{const c=W.vehicle,from={x:c.x,y:c.y,z:c.z};H.clock=time;H.updateBridges(W.net?.active?Date.now()/1000:time,c);if(!W.stepMakerRoad?.(dt,input,time))step(dt,input,time);W.sweepMakerRoad?.(from);if(c.roadMode)c.waterMode='dry';const limit=1740;for(const a of ['x','z'])if(Math.abs(c[a])>limit){c[a]=W.clamp(c[a],-limit,limit);c['v'+a]=0;}};
 W.animateMap=(dt,time)=>H.updateBridges(W.net?.active?Date.now()/1000:time);
 W.applyMapLighting=()=>{W.scene.fog.density=.00042;};
 const world=W.makeWorld;W.makeWorld=(scene,renderer)=>{world(scene,renderer);W.mapLamps=IslaDaylight.lamps(scene);W.mapLamps.scan(scene);W.applyMapLighting();};
})();
