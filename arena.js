/* Indoor, car-scale laser arena. No offline Arena entry is supplied. */
(()=>{'use strict';const W=Isla,T=THREE,L=IslaLaser;if(W.mapId!=='arena')return;const arena=L.layout(),S=L.scale,H=y=>L.floor+(y-L.floor)*L.verticalScale;W.arena=arena;W.auraDisabled=true;W.environmentColor='#192033';
 Object.assign(W,{span:840*S,depth:800*S,N:97,NZ:93,minX:-420*S,minZ:-400*S,mapBounds:{x:-420*S,z:-420*S,size:840*S},roadColor:'#303b58',customRoadMarkings:true});
 W.mapRawHeight=W.height=W.trafficHeight=()=>L.floor;W.groundType=()=> 'asphalt';W.mapGroundColor=(x,z,h,s,c)=>c.set('#121824');W.spawn=L.spawn('red',2);W.vehicle.lastSafe={...W.spawn};
 W.makeBridge=W.makeRuizDetails=W.makeRoadStrip=()=>{};W.extendRoads=null;W.bridgeSurface=W.approachSurface=()=>null;W.bridge={start:1e9,end:1e9+1,length:0,deckY:0};W.ramps=[];W.planRamps=()=>W.ramps;W.makeRamps=()=>{};
 W.makeMapRoads=()=>W.addRoad([[-340,-340],[340,-340],[340,340],[-340,340]].map(p=>p.map(n=>n*S)),18*S,true,'Arena perimeter');
 W.mapPreview=()=>({x:12*S,y:H(43),z:265*S,lookX:-75*S,lookY:H(15),lookZ:-120*S,fov:72});W.placeName=()=> 'THE ARENA · LASER TAG';W.initCityTraffic=()=>{W.traffic=[];W.trafficRoutes=[];};
 W.makeVegetation=scene=>{W.trees=[];W.rocks=[];W.grass=new T.Group();scene.add(W.grass);};
 // Shared neon circuit art uses a few cached materials, with no point-light flood.
 const neonMaterials=new Map();
 function neonMaterial(team){if(neonMaterials.has(team))return neonMaterials.get(team);const color=team==='red'?'#ff397a':team==='blue'?'#32d6ff':'#b57aff';
  const texture=W.textureCanvas(512,(c,n)=>{c.fillStyle='#111723';c.fillRect(0,0,n,n);c.fillStyle='#1a2536';for(let x=0;x<n;x+=64)c.fillRect(x+2,12,59,n-24);c.strokeStyle=color;c.lineWidth=5;c.beginPath();c.moveTo(0,54);c.lineTo(160,54);c.lineTo(220,114);c.lineTo(512,114);c.moveTo(0,443);c.lineTo(270,443);c.lineTo(330,383);c.lineTo(512,383);c.stroke();c.lineWidth=3;for(let k=0;k<3;k++){const x=110+k*125;c.beginPath();c.moveTo(x,195);c.lineTo(x+50,256);c.lineTo(x,317);c.stroke();}c.fillStyle=color;for(const x of [60,450]){c.fillRect(x,150,7,35);c.fillRect(x,325,7,35);}c.strokeStyle='#34465e';c.lineWidth=2;c.strokeRect(10,10,492,492);});
  texture.wrapS=texture.wrapT=T.RepeatWrapping;const material=new T.MeshBasicMaterial({map:texture,toneMapped:false});neonMaterials.set(team,material);return material;
 }
 W.makeBuildings=scene=>{W.buildings=[];W.colliders=[];const wall=W.mat('#141b29'),trim=W.mat('#27364d');
  for(const p of arena.blocks){const group=new T.Group();group.position.set(p.x,p.y,p.z);group.rotation.y=p.yaw;scene.add(group);const material=W.mat('#263247'),art=neonMaterial(p.team),body=new T.Mesh(new T.BoxGeometry(p.w,p.h,p.d),[material,art]);body.geometry.clearGroups();body.geometry.addGroup(0,24,0);body.geometry.addGroup(24,12,1);const uv=body.geometry.attributes.uv;for(let v=16;v<uv.count;v++){uv.setXY(v,uv.getX(v)*Math.max(1,p.w/14),uv.getY(v)*Math.max(.7,p.h/6));}body.position.y=p.h/2;body.castShadow=body.receiveShadow=true;group.add(body);
   // Paint is on the wall's own faces: no overlapping neon planes to flicker.
   const b={...p,group,body,wall:material,color:'#263247',hp:100,maxHp:100,lastHit:-10,collapsed:false,cracks:[],windows:[],pieces:[]};group.userData.dynamic=true;W.buildings.push(b);W.colliders.push(b);
  }
  const shell=new T.Group();scene.add(shell);for(const p of arena.shell){W.box(shell,p.x,p.y+p.h/2,p.z,p.w,p.h,p.d,wall);W.colliders.push({...p,yaw:0,kind:'arenaShell',preciseHeight:true});}W.box(shell,0,L.roof+1,0,L.halfX*2+8,2,L.halfZ*2+8,wall);
  const purple=new T.MeshBasicMaterial({color:'#b77cff'}),cyan=new T.MeshBasicMaterial({color:'#39c5f1'}),pink=new T.MeshBasicMaterial({color:'#f13f82'});
  for(let z=-350;z<=350;z+=70){W.box(shell,0,L.roof-1,z*S,790*S,.4,.5,trim);W.box(shell,0,L.roof-1.5,z*S,760*S,.12,.24,z<0?pink:cyan,false);}
  for(const x of [-365,0,365]){W.box(shell,x*S,L.floor+.08,0,.18,.035,560*S,purple,false);}
  for(const sign of [-1,1]){const glow=sign<0?pink:cyan;for(const x of (sign<0?[-300,-100,100,300]:[-270,0,270]))W.box(shell,x*S,L.floor+.09,sign*310*S,.7,.04,65*S,glow,false);const text=W.textureCanvas(256,(c,s)=>{c.fillStyle=sign<0?'#ff5a87':'#58d7ff';c.font='bold 38px Arial';c.textAlign='center';c.fillText(sign<0?'RED BASE':'BLUE BASE',s/2,145);});const panel=new T.Mesh(new T.PlaneGeometry(28,8),new T.MeshBasicMaterial({map:text,transparent:true,side:T.DoubleSide}));panel.position.set(0,H(32),sign*375*S);scene.add(panel);}
 };
 for(const r of arena.routes)r.samples.forEach((p,i)=>{p.road=r;p.index=i;});W.installMakerDriving(arena.routes,W.height);
 W.makeRoadDetails=scene=>{const group=new T.Group();group.userData.dynamic=true;scene.add(group);const material=W.mat('#56607b'),light=new T.MeshBasicMaterial({color:'#b092ff'});
  for(const r of arena.routes){const corners=IslaMaker.roadCorners(r,W.height),positions=[],indices=[];for(const pair of corners)for(const p of pair)positions.push(p.x,p.y,p.z);for(let i=1;i<corners.length;i++){const n=i*2;indices.push(n-2,n,n-1,n-1,n,n+1);}const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();const mesh=new T.Mesh(geometry,material);mesh.receiveShadow=true;group.add(mesh);const under=mesh.clone();under.position.y=-r.thickness;under.material=new T.MeshStandardMaterial({color:'#303950',side:T.DoubleSide});group.add(under);
   for(let i=0;i<r.samples.length-1;i++){const a=r.samples[i],b=r.samples[i+1],len=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z),yaw=Math.atan2(b.x-a.x,b.z-a.z);for(const sign of [-1,1]){const x=(a.x+b.x)/2+Math.cos(yaw)*sign*r.width/2,z=(a.z+b.z)/2-Math.sin(yaw)*sign*r.width/2;const strip=W.box(group,x,(a.y+b.y)/2+.18,z,.16,.18,len+.1,light,false);strip.rotation.set(-Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z)),yaw,0,'YXZ');}}
   // Thin transverse tread strips keep the staircases readable while retaining a continuous drive surface.
   if(r.name.includes('staircase'))for(let i=1;i<r.samples.length;i+=2){const p=r.samples[i],tread=W.box(group,p.x+p.up.x*.205,p.y+p.up.y*.205,p.z+p.up.z*.205,r.width,.025,.18,W.mat('#8c96af'),false);tread.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(p.right.x,p.right.y,p.right.z),new T.Vector3(p.up.x,p.up.y,p.up.z),new T.Vector3(p.tangent.x,p.tangent.y,p.tangent.z)));}
  }
 };
 W.applyMapLighting=()=>{if(!W.scene)return;W.sun.intensity=.12;W.hemi.intensity=.42;W.hemi.color.set('#b1bcff');W.hemi.groundColor.set('#28334d');W.scene.fog=new T.FogExp2('#090e1c',.0035);W.sky.visible=false;W.water.visible=false;W.renderer.toneMappingExposure=1.05;};
 const step=W.stepVehicle;W.stepVehicle=(dt,input,time)=>{if(W.laser&&!W.laser.running){W.vehicle.vx=W.vehicle.vy=W.vehicle.vz=W.vehicle.speed=0;return;}const c=W.vehicle,from={x:c.x,y:c.y,z:c.z,vy:c.vy};if(!W.stepMakerRoad(dt,input,time))step(dt,input,time);W.sweepMakerRoad(from);c.x=W.clamp(c.x,-L.halfX+3,L.halfX-3);c.z=W.clamp(c.z,-L.halfZ+3,L.halfZ-3);if(c.y>L.roof-3){c.y=L.roof-3;c.vy=Math.min(c.vy,0);}c.lastSafe={...(W.laser?.spawn||W.spawn)};};
})();
