/* Indoor, car-scale laser arena. No offline Arena entry is supplied. */
(()=>{'use strict';const W=Isla,T=THREE,L=IslaLaser;if(W.mapId!=='arena')return;const arena=L.layout(),S=L.scale,H=y=>L.floor+(y-L.floor)*L.verticalScale;W.arena=arena;const ordinarySpec=W.getCarSpec;W.getCarSpec=()=>L.carSpec(ordinarySpec());W.auraDisabled=true;W.environmentColor='#192033';
 Object.assign(W,{span:840*S,depth:800*S,N:97,NZ:93,minX:-420*S,minZ:-400*S,mapBounds:{x:-420*S,z:-420*S,size:840*S},roadColor:'#303b58',customRoadMarkings:true});
 W.mapRawHeight=W.height=W.trafficHeight=()=>L.floor;W.groundType=()=> 'asphalt';W.mapGroundColor=(x,z,h,s,c)=>c.set('#121824');W.spawn=L.spawn('red',2);W.vehicle.lastSafe={...W.spawn};
 W.makeBridge=W.makeRuizDetails=W.makeRoadStrip=()=>{};W.extendRoads=null;W.bridgeSurface=W.approachSurface=()=>null;W.bridge={start:1e9,end:1e9+1,length:0,deckY:0};W.ramps=[];W.planRamps=()=>W.ramps;W.makeRamps=()=>{};
 W.makeMapRoads=()=>W.addRoad([[-340,-340],[340,-340],[340,340],[-340,340]].map(p=>p.map(n=>n*S)),18*S,true,'Arena perimeter');
 W.mapPreview=()=>({x:12*S,y:H(43),z:265*S,lookX:-75*S,lookY:H(15),lookZ:-120*S,fov:72});W.placeName=()=> 'THE ARENA · LASER TAG';W.initCityTraffic=()=>{W.traffic=[];W.trafficRoutes=[];};
 W.makeVegetation=scene=>{W.trees=[];W.rocks=[];W.grass=new T.Group();scene.add(W.grass);};
 // One bounded blacklight atlas. Each panel uses a whole illustration, never a
 // repeating circuit tile. Blank panels and sparse paint give the eyes a rest.
 let artMaterial;
 function neonMaterial(){if(artMaterial)return artMaterial;
  const texture=W.textureCanvas(2048,(c,n)=>{const tile=n/8;let seed=82197;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   for(let id=0;id<64;id++){const ox=id%8*tile,oy=Math.floor(id/8)*tile;c.save();c.translate(ox,oy);c.beginPath();c.rect(0,0,tile,tile);c.clip();c.fillStyle='#090c19';c.fillRect(0,0,tile,tile);
    const palette=[['#49c5ff','#a955ff'],['#f45d9e','#ff9838'],['#62dbb5','#5398ff'],['#9874ff','#52e4ef']][id%4],ink=palette[0],accent=palette[1],theme=id%8;
    const stroke=(color,width,points)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();};
    const circle=(x,y,r,color,width=2)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();};
    // Airbrushed UV clouds behind the mural, with subdued navy negative space.
    if(theme!==7)for(let k=0;k<4;k++){const x=rnd()*256,y=40+rnd()*180,r=35+rnd()*75,g=c.createRadialGradient(x,y,0,x,y,r);g?.addColorStop(0,palette[k%2]+'38');g?.addColorStop(1,'#090c1900');c.fillStyle=g||'#101525';c.fillRect(0,0,256,256);}
    if(theme===0){ // Deep space, planets and orbit trails.
     for(let k=0;k<35;k++){c.fillStyle=k%4?ink:'#e8e4ff';c.globalAlpha=.25+rnd()*.55;c.fillRect(14+rnd()*228,20+rnd()*214,1+rnd()*2,1+rnd()*2);}c.globalAlpha=1;
     const x=95+rnd()*70,y=95+rnd()*50,r=28+rnd()*26;circle(x,y,r,ink,3);c.save();c.translate(x,y);c.rotate(-.4);c.scale(1,.36);circle(0,0,r*1.7,accent,3);c.restore();
     stroke('#afc2ff',1.5,[[18,200],[47,180],[80,202],[133,178],[173,197],[230,165]]);
    }else if(theme===1){ // Hand-drawn ion lightning.
     for(let k=0;k<4;k++){let x=30+k*57,y=20,pts=[[x,y]];while(y<228){x+=rnd()*40-20;y+=12+rnd()*20;pts.push([x,y]);}stroke(accent+'40',12,pts);stroke(ink,3,pts);stroke('#cee9ff',.8,pts);}
    }else if(theme===2){ // Radar room: off-center rings, dotted sweeps.
     const x=70+rnd()*90,y=100+rnd()*55;for(const r of [22,45,73])circle(x,y,r,r===45?accent:ink,r===45?3:1.2);
     stroke(ink,1,[[x-90,y],[x+90,y]]);stroke(ink,1,[[x,y-88],[x,y+88]]);for(let k=0;k<8;k++){c.fillStyle=accent;c.fillRect(25+rnd()*200,30+rnd()*190,4,4);}
    }else if(theme===3){ // A glowing geologic contour map.
     for(let k=0;k<9;k++){const pts=[];for(let x=12;x<=244;x+=4)pts.push([x,30+k*23+Math.sin(x*.033+k*.5)*12+Math.cos(x*.014+k)*16]);stroke(k%3?ink+'90':accent,1.4,pts);}
    }else if(theme===4){ // Reactor warning artwork, not a repeated wall border.
     const x=128,y=125;circle(x,y,59,accent,2);circle(x,y,14,ink,4);for(let k=0;k<3;k++){const a=k*Math.PI*2/3+.2;c.fillStyle=ink;c.beginPath();c.arc(x,y,46,a,a+.75);c.arc(x,y,23,a+.75,a,true);c.closePath();c.fill();}c.font='600 12px Arial';c.textAlign='center';c.fillStyle=accent;c.fillText('REACTOR  /  '+String(id+1).padStart(2,'0'),128,212);
    }else if(theme===5){ // Angular crystal clusters.
     for(let k=0;k<4;k++){const x=32+k*57,y=155-rnd()*70,h=35+rnd()*55;stroke(k%2?accent:ink,2,[[x,y-h],[x+22,y-10],[x+13,y+48],[x-20,y+34],[x-28,y-12],[x,y-h],[x+1,y+20],[x+13,y+48]]);}
    }else if(theme===6){ // Comet streaks and splashes.
     for(let k=0;k<5;k++){const x=45+rnd()*160,y=85+rnd()*110;stroke(k%2?ink:accent,1.5+rnd()*2,[[x-40,y+46],[x,y],[x+5,y-4]]);circle(x,y,4+rnd()*9,ink,2);}
    }else{ // Quiet equipment bay: no busy artwork on every wall.
     c.fillStyle='#17203b';c.fillRect(22,90,212,70);c.font='700 32px Arial';c.textAlign='left';c.fillStyle=id%2?ink:accent;c.fillText(String(id+1).padStart(2,'0'),35,136);stroke(ink,2,[[104,120],[217,120]]);
    }
    c.globalAlpha=1;c.fillStyle='#060910';c.fillRect(0,232,256,24);c.fillRect(0,0,256,9);c.restore();
   }
  });texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.anisotropy=4;
  artMaterial=new T.MeshBasicMaterial({map:texture,toneMapped:false});artMaterial.userData.arenaMuralCount=64;return artMaterial;
 }
 W.makeBuildings=scene=>{W.buildings=[];W.colliders=[];const wall=W.mat('#0c101b'),trim=W.mat('#191d2b');
  for(const p of arena.blocks){const group=new T.Group();group.position.set(p.x,p.y,p.z);group.rotation.y=p.yaw;scene.add(group);const material=W.mat('#151928'),art=neonMaterial(),body=new T.Mesh(new T.BoxGeometry(p.w,p.h,p.d),[material,art]);body.geometry.clearGroups();body.geometry.addGroup(0,24,0);body.geometry.addGroup(24,12,1);const uv=body.geometry.attributes.uv;const tile=(p.id*23+Math.floor(p.x*.13)+2560)%64;for(let v=16;v<uv.count;v++){const face=v<20?0:19,index=(tile+face)%64,u=uv.getX(v),h=uv.getY(v);uv.setXY(v,(index%8+(u*.96+.02))/8,1-(Math.floor(index/8)+(1-h)*.96+.02)/8);}body.position.y=p.h/2;body.castShadow=body.receiveShadow=true;group.add(body);
   // Paint is on the wall's own faces: no overlapping neon planes to flicker.
   const b={...p,group,body,wall:material,color:'#263247',hp:100,maxHp:100,lastHit:-10,collapsed:false,cracks:[],windows:[],pieces:[]};group.userData.dynamic=true;W.buildings.push(b);W.colliders.push(b);
  }
  const shell=new T.Group();scene.add(shell);for(const p of arena.shell){W.box(shell,p.x,p.y+p.h/2,p.z,p.w,p.h,p.d,wall);W.colliders.push({...p,yaw:0,kind:'arenaShell',preciseHeight:true});}W.box(shell,0,L.roof+1,0,L.halfX*2+8,2,L.halfZ*2+8,wall);
  const purple=new T.MeshBasicMaterial({color:'#b77cff'}),cyan=new T.MeshBasicMaterial({color:'#39c5f1'}),pink=new T.MeshBasicMaterial({color:'#f13f82'});
  // Exposed black ceiling beams and short UV fixtures, rather than runway stripes.
  for(let z=-180;z<=180;z+=45){W.box(shell,0,L.roof-.3,z,L.halfX*2,.45,.65,trim);for(let x=-180;x<=180;x+=60){W.box(shell,x,L.roof-.75,z,8,.3,1.3,wall);W.box(shell,x,L.roof-.94,z,7.4,.09,.18,purple,false);}}
  const edge=new T.MeshBasicMaterial({color:'#9271e8',toneMapped:false}),postColors=[cyan,pink,new T.MeshBasicMaterial({color:'#bbe44e',toneMapped:false}),new T.MeshBasicMaterial({color:'#ee994b',toneMapped:false})];
  for(const b of arena.blocks){if(b.y>L.floor+.1||/lintel/.test(b.name))continue;const g=W.buildings[b.id].group,wallTrim=W.buildings[b.id].wall;W.box(g,0,b.h+.04,0,b.w+.05,.09,b.d+.04,wallTrim,false);for(const sign of [-1,1]){W.box(g,0,.22,sign*(b.d/2+.025),b.w,.44,.05,wallTrim,false);if(b.w>3&&/left|right/.test(b.name))W.box(g,sign*(b.w/2-.10),b.h*.50,sign*(b.d/2+.045),.12,b.h*.89,.075,postColors[b.id%4],false);}if(b.id%7===0)W.box(g,0,b.h-.13,b.d/2+.04,b.w*.78,.07,.06,edge,false);}
  const floorTexture=W.textureCanvas(256,(c,n)=>{c.fillStyle='#20212b';c.fillRect(0,0,n,n);let seed=44;for(let i=0;i<2400;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed%256;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=seed%256;c.fillStyle=i%2?'#252631':'#1c1d26';c.fillRect(x,y,1,1);}});floorTexture.wrapS=floorTexture.wrapT=T.RepeatWrapping;floorTexture.repeat.set(45,45);const floorMesh=new T.Mesh(new T.PlaneGeometry(L.halfX*2,L.halfZ*2),new T.MeshStandardMaterial({map:floorTexture,roughness:.94,metalness:.02}));floorMesh.rotation.x=-Math.PI/2;floorMesh.position.y=L.floor+.015;floorMesh.receiveShadow=true;scene.add(floorMesh);
  for(const [x,z,color]of [[-150,-145,0xb578ff],[125,-120,0x587aff],[-90,75,0x6e9dff],[155,145,0xe258a7]]){const lamp=new T.PointLight(color,.55,120,1.6);lamp.position.set(x,L.roof-2,z);scene.add(lamp);}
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
 W.applyMapLighting=()=>{if(!W.scene)return;W.sun.intensity=.35;W.hemi.intensity=.85;W.hemi.color.set('#c2c9ef');W.hemi.groundColor.set('#51566b');W.scene.fog=new T.FogExp2('#090e1c',.0035);W.sky.visible=false;W.water.visible=false;W.scene.background=new T.Color('#090d19');W.renderer.toneMappingExposure=1.12;};
 const step=W.stepVehicle;W.stepVehicle=(dt,input,time)=>{if(W.laser&&!W.laser.running){W.vehicle.vx=W.vehicle.vy=W.vehicle.vz=W.vehicle.speed=0;return;}const c=W.vehicle,from={x:c.x,y:c.y,z:c.z,vy:c.vy};if(!W.stepMakerRoad(dt,input,time))step(dt,input,time);W.sweepMakerRoad(from);const margin=2.45*W.getCarSpec().size,top=(L.fittings({id:W.garage.selected,upgradeLevel:W.getCarSpec().upgradeLevel}).gun.y+.3)*W.getCarSpec().size;c.x=W.clamp(c.x,-L.halfX+margin,L.halfX-margin);c.z=W.clamp(c.z,-L.halfZ+margin,L.halfZ-margin);if(c.y>L.roof-top){c.y=L.roof-top;c.vy=Math.min(c.vy,0);}c.lastSafe={...(W.laser?.spawn||W.spawn)};};
 W.adjustArenaCamera=(car,eye,target,mode)=>{eye.y=W.clamp(eye.y,L.floor+.7,L.roof-.65);if(mode===1)return;const anchor={x:car.x,y:Math.min(L.roof-1,car.y+1.25*(W.getCarSpec().size||2)),z:car.z},delta=new T.Vector3(eye.x-anchor.x,eye.y-anchor.y,eye.z-anchor.z),length=delta.length();if(length<.01)return;delta.divideScalar(length);let reach=length;for(const b of [...arena.shell,...W.buildings]){if(b.collapsed)continue;const hit=L.rayBox(anchor,delta,b,reach);if(hit!==null&&hit>.1)reach=Math.min(reach,Math.max(.7,hit-.75));}if(reach<length)eye.set(anchor.x+delta.x*reach,anchor.y+delta.y*reach,anchor.z+delta.z*reach);};
})();
