/* V2.6: Mount Inferno. Coordinates follow the creator's north-up drawing. */
(()=>{'use strict';const W=Isla,T=THREE;if(W.mapId!=='inferno')return;
 const TAU=Math.PI*2,limit=1850,clamp=W.clamp,smooth=W.smooth,mix=W.mix;
 const I=W.inferno={volcano:{x:810,z:-180},ruins:[],lava:[],smoke:[],landmarks:[['Mount Inferno',810,-180],['Haly Hill',1490,-1390],['Riptide Valley',-750,-1420],['Galapo Village Ruins',-960,570],['Inferno Lake',990,1240],['South Pond',-1020,1650]]};
 Object.assign(W,{span:4200,depth:4200,N:257,NZ:257,minX:-2100,minZ:-2100,mapBounds:{x:-1900,z:-1900,size:3800},roadColor:'#777475',customRoadMarkings:true,environmentColor:'#c5a086'});
 W.extendRoads=W.makeRuizBuildings=W.makeRuizDetails=null;W.makeBridge=()=>{};W.bridgeSurface=W.approachSurface=()=>null;W.bridge={start:1e9,end:1e9+1,length:0,deckY:0};
 const seed=n=>()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296;
 const river=new T.CatmullRomCurve3([[-2200,-1510],[-1670,-1080],[-1120,-990],[-650,-1280],[-230,-1850],[230,-1770],[420,-2170]].map(p=>new T.Vector3(p[0],0,p[1])),false,'catmullrom',.3);
 I.valley=river.getPoints(100);function valleyDistance(x,z){let best=1e9;for(let i=1;i<I.valley.length;i++){const a=I.valley[i-1],b=I.valley[i],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);best=Math.min(best,Math.hypot(x-a.x-dx*t,z-a.z-dz*t));}return best;}
 I.pools=[{name:'Inferno crater',x:810,z:-180,rx:126,rz:122,y:322,phase:.8},{name:'Inferno Lake',x:990,z:1240,rx:190,rz:145,y:25,phase:2.7},{name:'South Pond',x:-1020,z:1650,rx:65,rz:49,y:24,phase:1.1}];
 function poolRadius(p,a){return 1+.085*Math.sin(a*3+p.phase)+.05*Math.cos(a*5-p.phase);}
 function poolDistance(p,x,z){const dx=(x-p.x)/p.rx,dz=(z-p.z)/p.rz;return Math.hypot(dx,dz)/poolRadius(p,Math.atan2(dz,dx));}
 I.lavaAt=(x,z,pad=0)=>I.pools.find(p=>poolDistance(p,x,z)<1+pad/Math.min(p.rx,p.rz))||null;
 W.mapRawHeight=(x,z)=>{const dx=x-810,dz=z+180,a=Math.atan2(dz,dx),r=Math.hypot(dx,dz)/(1+.025*Math.sin(a*5)+.025*Math.cos(a*3));
  let h=38+7*Math.sin(x*.003+1)*Math.cos(z*.0035)+4*Math.sin(z*.011+x*.006)+5*W.fbm(x*.004,z*.004);
  h+=.16*(Math.sin(a*17+Math.sin(r*.012))*10+Math.sin(a*31+r*.01)*4+Math.cos(a*7)*14)*smooth(165,340,r)*(1-smooth(550,890,r));
  h+=440*(1-smooth(225,875,r))-185*(1-smooth(110,238,r));
  h+=137*Math.exp(-((x-1490)**2/60000+(z+1390)**2/95000));
  h+=30*Math.exp(-((x+1650)**2/210000+(z-40)**2/110000))+22*Math.exp(-((x+300)**2/170000+(z-1500)**2/130000));
  const d=valleyDistance(x,z);h=mix(12+2*Math.sin(x*.006),h,smooth(38,115,d));
  for(const p of I.pools){const q=poolDistance(p,x,z);if(q<1.55)h=mix(p.y-11,h,smooth(.92,1.28,q));}
  return h;
 };
 W.mapGroundColor=(x,z,h,slope,c)=>{const d=valleyDistance(x,z),r=Math.hypot(x-810,z+180),n=W.fbm(x*.035,z*.035),ash=smooth(70,400,h)*.75+smooth(.35,.85,slope)*.18;
  c.setRGB(.58+n*.13,.32+n*.085,.16+n*.055);c.lerp(new T.Color('#514641'),clamp(ash,0,.92));if(d<50)c.lerp(new T.Color('#6a4932'),.5);if(r<270&&h>340)c.lerp(new T.Color('#372e2c'),.45);
 };
 W.groundType=()=> 'VOLCANIC ASH';
 W.makeMapRoads=()=>{
  W.addRoad([[-1380,1290],[-1420,770],[-1270,380],[-1300,-80],[-1480,-300],[-1190,-410],[-810,-320],[-390,-220],[-330,140],[-540,430],[-300,700],[-450,1070],[-880,1090],[-1130,1390]],20,true,'Galapo village loop');
  W.addRoad([[-810,-320],[-760,-700],[-570,-730],[-460,-480],[-390,-220]],18,false,'Old village road');
  W.addRoad([[-1380,1290],[-1720,1180],[-1690,920]],18,false,'Western ruins');
  W.addRoad([[-540,430],[-180,290],[100,370],[270,660],[120,960],[240,1260],[210,1430]],20,false,'Lake approach');
  const trail=[];for(let i=0;i<=78;i++){const t=i/78,a=2.1+t*TAU*1.8,r=870-622*t;trail.push([810+Math.cos(a)*r,-180+Math.sin(a)*r]);}
  W.addRoad([[100,370],trail[0]],22,false,'Inferno ascent approach');W.addRoad(trail,22,false,'Crater ascent');
 };
 W.spawn={x:-1380,z:1290,yaw:Math.PI};W.vehicle.lastSafe={...W.spawn};
 W.mapPreview=()=>({x:-180,y:1540,z:1220,lookX:275,lookY:246,lookZ:50,fov:54});
 W.placeName=(x,z,y)=>{const p=I.lavaAt(x,z,60);if(p)return p.name.toUpperCase();if(Math.hypot(x-810,z+180)<850)return y>340?'MOUNT INFERNO · CRATER RIM':'MOUNT INFERNO';if(Math.hypot(x-1490,z+1390)<380)return 'HALY HILL';if(valleyDistance(x,z)<140)return 'RIPTIDE VALLEY';if(x<160&&z>-800&&z<1480)return 'GALAPO VILLAGE RUINS';return 'THE ASHLANDS';};
 W.makeBuildings=scene=>{W.buildings=[];W.colliders=[];I.ruins=[];const rand=seed(26069),stone=['#746154','#8b6d52','#665b52','#9a7759'].map(c=>W.mat(c)),dark=W.mat('#433b34');
  function wall(x,z,w,d,h,yaw,material){material=material.clone();const y=W.height(x,z)-.25,g=new T.Group();g.position.set(x,y,z);g.rotation.y=yaw;W.box(g,0,h/2,0,w,h,d,material);const count=Math.ceil(Math.max(w,d)/2.6);for(let k=0;k<count;k++){let bump=.18+.55*(.5+.5*Math.sin(x*2+z+k*6.8)),offset=(k+.5)/count-.5;W.box(g,w>d?w*offset:0,h+bump/2-.04,w>d?0:d*offset,w>d?w/count-.04:w+.12,bump,w>d?d+.12:d/count-.04,k%4===0?dark:material)}
  for(let level=1;level<h;level+=1.35)W.box(g,0,level,0,w+.035,.05,d+.035,dark);scene.add(g);const b={id:W.buildings.length,name:'Galapo ruin',x,y,z,w,d,h,yaw,hp:100,maxHp:100,lastHit:-100,collapsed:false,group:g,wall:material,cracks:[],windows:[],pieces:[],color:'#'+material.color.clone().convertLinearToSRGB().getHexString(),noAutoFacade:true};W.buildings.push(b);W.colliders.push(b);}
  for(let i=0;i<32;i++){const road=W.roads[i%3],p=road.samples[Math.floor((i*.173+.09)%1*(road.samples.length-2))],q=road.samples[Math.min(p.index+1,road.samples.length-1)]||road.samples[1],yaw=Math.atan2(q.x-p.x,q.z-p.z),side=i%2?1:-1,off=34+rand()*22,x=p.x+Math.cos(yaw)*off*side,z=p.z-Math.sin(yaw)*off*side;
   if(W.nearestRoad(x,z).d<28||I.ruins.some(v=>Math.hypot(x-v.x,z-v.z)<45))continue;const w=13+rand()*8,d=11+rand()*7;I.ruins.push({x,z,w,d,yaw});const pt=(u,v)=>({x:x+Math.cos(yaw)*u+Math.sin(yaw)*v,z:z-Math.sin(yaw)*u+Math.cos(yaw)*v});
   for(const [u,v,ww,dd,hh]of [[0,d/2,w,1.1,5+rand()*3],[-w/2,0,1.1,d,3+rand()*2],[w/2,-d/4,1.1,d/2,2+rand()*3]]){const a=pt(u,v);wall(a.x,a.z,ww,dd,hh,yaw,stone[i%4]);}
   for(let j=0;j<5;j++){const a=pt((rand()-.5)*w,(rand()-.5)*d),h=.3+rand()*.5,m=W.box(scene,a.x,W.height(a.x,a.z)+h/2,a.z,1+rand()*2,h,1+rand()*2,stone[(i+j)%4]);m.rotation.y=rand()*TAU;}
  }
 };
 W.planRamps=()=>{if(W.ramps.length)return W.ramps;const rand=seed(2685);for(let i=0;i<600&&W.ramps.length<10;i++){const x=-1700+rand()*2200,z=-800+rand()*2300,yaw=rand()*TAU,r={id:W.ramps.length+1,kind:'ramp',x,z,yaw,co:Math.cos(yaw),si:Math.sin(yaw),w:11,d:30,rise:5.5,y:W.height(x,z)-1,h:13};let ok=true;for(let a=-35;a<=85;a+=10){const p=W.rampPoint(r,0,a),g=W.slope(p.x,p.z);if(W.nearestRoad(p.x,p.z).d<25||I.lavaAt(p.x,p.z,40)||Math.hypot(g.x,g.z)>.25||W.buildings.some(b=>Math.hypot(b.x-p.x,b.z-p.z)<26))ok=false;}if(ok&&!W.ramps.some(q=>Math.hypot(q.x-x,q.z-z)<180))W.ramps.push(r);}return W.ramps;};
 W.makeVegetation=scene=>{W.trees=[];W.grass=new T.Group();scene.add(W.grass);const rand=seed(2642),points=[];for(let i=0;i<1800;i++){const x=(rand()-.5)*4100,z=(rand()-.5)*4100;if(W.nearestRoad(x,z).d<24||W.inRampClearing(x,z)||I.lavaAt(x,z,18)||I.ruins.some(p=>Math.hypot(p.x-x,p.z-z)<24))continue;points.push({x,z,s:1.1+rand()*3,a:rand()*TAU});}
  const geo=new T.DodecahedronGeometry(1,0),m=W.mat('#51483e'),mesh=new T.InstancedMesh(geo,m,points.length),dummy=new T.Object3D();points.forEach((p,i)=>{dummy.position.set(p.x,W.height(p.x,p.z)+p.s*.17,p.z);dummy.scale.set(p.s,p.s*.65,p.s*.8);dummy.rotation.set(.1,p.a,.18);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(i%5===0)W.colliders.push(W.registerRock({kind:'rock',x:p.x,y:W.height(p.x,p.z),z:p.z,r:p.s*.8},[{mesh,index:i}]));});mesh.receiveShadow=true;mesh.castShadow=true;scene.add(mesh);
  const burned=W.mat('#302d29');for(let i=0;i<75;i++){const p=points[(i*17)%points.length];if(!p||Math.hypot(p.x-810,p.z+180)<650)continue;const h=3+rand()*4,g=new T.Group();g.position.set(p.x,W.height(p.x,p.z),p.z);const trunk=W.box(g,0,h/2,0,.36,h,.4,burned);trunk.rotation.z=.08;const limb=W.box(g,.5,h*.65,0,.23,2,.23,burned);limb.rotation.z=-.7;g.rotation.y=p.a;for(let j=0;j<4;j++){let f=j%2?1:-1;const branch=W.box(g,f*(.42+j*.13),h*(.36+.14*j),.04,.16,1.7,.17,burned);branch.rotation.z=-f*(.7+j*.08)}scene.add(g);}
 };
 W.initCityTraffic=()=>{W.traffic=[];W.trafficRoutes=[];};
 W.makeRoadDetails=scene=>{const ochre=W.mat('#bd8847'),charcoal=W.mat('#40332c');for(const r of W.roads)for(let i=10;i<r.samples.length-2;i+=16){const a=r.samples[i],b=r.samples[i+1],yaw=Math.atan2(b.x-a.x,b.z-a.z);for(let s of [-1,1]){const t=(r.width*.5+1.4)*s,x=a.x+t*Math.cos(yaw),z=a.z-t*Math.sin(yaw),y=W.height(x,z);W.box(scene,x,y+.57,z,.19,1.2,.19,charcoal);W.box(scene,x,y+1.13,z,.22,.18,.22,ochre)}}const paint=W.mat('#c5b49a');for(const r of W.roads)for(let i=0;i<r.samples.length-3;i+=13)W.makeRoadStrip(scene,r.samples.slice(i,i+3),.17,paint,0,.17);
  if(typeof IslaMakerAssets!=='undefined')for(const [x,z,rot,text]of [[-1355,1245,0,'GALAPO\nVillage ruins'],[100,420,0,'MOUNT INFERNO\nCrater ascent →'],[220,1200,0,'LAVA LAKE\nKeep clear'],[-785,-730,0,'RIPTIDE VALLEY\nDry riverbed']]){const o={id:'inferno-sign',type:'signLarge',x,z,rotation:rot,scale:1,text,color:'#5a4433',customColor:true};scene.add(IslaMakerAssets.object(o,W.height));}
 };
 W.enforceMapBoundary=c=>{const bound=limit-3*(W.getCarSpec?.()?.size||1);for(const a of ['x','z'])if(Math.abs(c[a])>bound){c[a]=Math.sign(c[a])*bound;if(Math.sign(c['v'+a])===Math.sign(c[a]))c['v'+a]=0;}};
 I.heat=0;W.lavaAt=I.lavaAt;W.installLava();W.waterLevelAt=(x,z)=>I.lavaAt(x,z)?.y??0;
 W.safeRecoveryPoint=p=>I.lavaAt(p.x,p.z,22)?W.spawn:p;
 W.applyMapLighting=(warm=0)=>{if(!W.scene)return;W.scene.fog.color.set(warm?'#ad7862':'#c5a086');W.scene.fog.density=.00027;W.hemi.groundColor.set('#815636');W.hemi.intensity=.86;W.sun.intensity=1.8;W.sun.color.set('#ffe3c4');};
 function makeLava(scene){const vertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragment='uniform float time;varying vec2 vUv;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}void main(){vec2 p=vUv*22.0;float n=noise(p+vec2(time*.018,-time*.026))*.7+noise(p*3.2)*.3;float seams=1.0-smoothstep(.04,.12,abs(n-.5));vec3 crust=mix(vec3(.07,.018,.008),vec3(.48,.055,.008),n);vec3 c=mix(crust,vec3(1.,.32,.018),seams);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}';
  for(const p of I.pools){const positions=[p.x,p.y,p.z],uv=[.5,.5],indices=[];for(let i=0;i<=96;i++){const a=i/96*TAU,r=poolRadius(p,a);positions.push(p.x+Math.cos(a)*p.rx*r,p.y,p.z+Math.sin(a)*p.rz*r);uv.push(.5+Math.cos(a)*.5,.5+Math.sin(a)*.5);if(i)indices.push(0,i+1,i);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();const mat=new T.ShaderMaterial({uniforms:{time:{value:0}},vertexShader:vertex,fragmentShader:fragment}),m=new T.Mesh(g,mat);m.userData.dynamic=true;scene.add(m);I.lava.push(m);}
  const count=190,pos=new Float32Array(count*3),color=new Float32Array(count*3),rand=seed(2603);for(let i=0;i<count;i++){I.smoke.push({phase:rand(),angle:rand()*TAU,r:rand()*90});color.set([.19,.17,.15],i*3);}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(color,3));const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const paint=canvas.getContext('2d'),fade=paint.createRadialGradient(32,32,0,32,32,32);fade.addColorStop(0,'rgba(255,255,255,.7)');fade.addColorStop(.45,'rgba(255,255,255,.3)');fade.addColorStop(1,'rgba(255,255,255,0)');paint.fillStyle=fade;paint.fillRect(0,0,64,64);const texture=new T.CanvasTexture(canvas);const m=new T.Points(g,new T.PointsMaterial({map:texture,size:76,transparent:true,opacity:.38,depthWrite:false,vertexColors:true}));m.userData.dynamic=true;scene.add(m);I.smokeMesh=m;
  const glow=new T.Sprite(new T.SpriteMaterial({map:texture,color:0xff5423,transparent:true,opacity:.86,depthWrite:false,blending:T.AdditiveBlending}));glow.position.set(810,473,-180);glow.scale.set(425,170,1);scene.add(glow);I.glow=glow;
  const ash=new T.BufferGeometry();ash.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(90*3),3));I.embers=new T.Points(ash,new T.PointsMaterial({size:4.5,color:0xff7626,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));I.embers.frustumCulled=false;I.embers.userData.dynamic=true;scene.add(I.embers);
 }
 const animate=W.animateMap;W.animateMap=(dt,time)=>{animate?.(dt,time);for(const m of I.lava)m.material.uniforms.time.value=time;if(I.glow){I.glow.material.opacity=.85+.09*Math.sin(time*2.5);const pts=I.embers.geometry.attributes.position;for(let i=0;i<pts.count;i++){const p=I.smoke[i],t=(p.phase+time*.12)%1;pts.setXYZ(i,810+Math.cos(p.angle)*p.r+t*42,355+t*215,-180+Math.sin(p.angle)*p.r+t*14)}pts.needsUpdate=true}if(I.smokeMesh){const a=I.smokeMesh.geometry.attributes.position;I.smoke.forEach((p,i)=>{const t=(p.phase+time*.025)%1;a.setXYZ(i,810+Math.cos(p.angle)*p.r+t*120,325+t*330,-180+Math.sin(p.angle)*p.r+t*35);});a.needsUpdate=true;}};
 const world=W.makeWorld;I.makeLava=makeLava;W.makeWorld=(scene,renderer)=>{world(scene,renderer);W.water.visible=false;makeLava(scene);W.applyMapLighting();
  const size=14000,g=new T.PlaneGeometry(size,size,56,56);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,Math.abs(x)<2110&&Math.abs(z)<2110?-40:W.mapRawHeight(x,z)-6);}g.computeVertexNormals();const m=new T.Mesh(g,W.mat('#98633d'));m.receiveShadow=true;scene.add(m);
 };
})();
