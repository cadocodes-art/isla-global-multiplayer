'use strict';
(() => {
 const W=Isla,{clamp,mix}=W;
 W.waterSkim={minimumSpeed:140/3.6,duration:6.5,sinkDuration:1.4,level:.10};
 W.nitro={minDuration:5,maxDuration:7,maxSpeed:53,thrust:8,gravityScale:.48,rechargeDuration:8};
 W.vehicle={x:0,y:0,z:700,vx:0,vy:0,vz:0,yaw:Math.PI/2,yawRate:0,steer:0,pitch:0,roll:0,speed:0,grounded:true,ramp:null,airtime:0,distance:0,rpm:850,gear:0,throttle:0,brake:0,slip:0,contact:1,surface:'ASPHALT',lastSafe:{x:0,z:700,yaw:Math.PI/2},waterMode:'dry',skimTime:0,waterTime:0,nitroTime:0,nitroDuration:0,nitroHeld:false,nitroCharge:1};
 W.resetVehicle=(atStart=false)=>{
  W.aura?.interrupt('RECOVERED');const c=W.vehicle,fromWater=!atStart&&c.waterMode!=='dry',land=fromWater?W.nearestDryLand(c.x,c.z):null;
  // Water recovery never uses the road visited before a flight. An entirely
  // flooded custom map can only fall back to its authored start position.
  let p=land||(atStart||fromWater?(W.spawn||{x:0,z:700,yaw:Math.PI/2+.14}):c.lastSafe);
  if(!land&&!fromWater)p=W.safeRecoveryPoint?.(p)||p;
  const r=land?null:W.rampAt?.(p.x,p.z),y=land?land.y:Math.max(W.driveHeight(p.x,p.z),r?W.rampHeight(r,p.x,p.z):-Infinity);
  if(fromWater)c.lastSafe={x:p.x,z:p.z,yaw:p.yaw};
  Object.assign(c,{x:p.x,z:p.z,y:y+.12,vx:0,vy:0,vz:0,yaw:p.yaw,yawRate:0,steer:0,pitch:0,roll:0,speed:0,grounded:true,ramp:null,airtime:0,waterMode:'dry',skimTime:0,waterTime:0,nitroTime:0,nitroDuration:0,nitroHeld:false,wall:null,wallMode:'',wallBlocked:null,roof:null,roadFrame:null,roadMode:false,nitroCharge:atStart?1:c.nitroCharge});
 };
 W.damageForImpact=(speed,mass=W.getCarSpec?.()?.mass??1)=>W.getCarSpec?.()?.beast?(speed>=4?100:0):speed<15?0:(speed*speed-225)*.043*mass*(W.getCarSpec?.()?.ramFactor||1);
 // V2.23: uncapped impact energy keeps fast rams stronger; remaining building HP is the only limit.
 // Damage uses approach speed into the wall, so scraping and pushing cannot grind through a building.
 W.hitBuilding=(b,normalSpeed,time)=>{if(b.indestructible||b.collapsed||time-b.lastHit<.7)return 0;b.lastHit=time;if(W.net?.active){W.net.hit(b,normalSpeed);return 0;}let damage=W.damageForImpact(normalSpeed);b.hp=Math.max(0,b.hp-damage);if(damage>0){if(W.onBuildingDamage)W.onBuildingDamage(b,damage,normalSpeed);if(b.hp<=0){b.collapsed=true;if(W.onCollapse)W.onCollapse(b);W.awardV22?.('ram',{target:b.id})}}if(W.onBuildingContact)W.onBuildingContact(b,damage,normalSpeed);return damage;};
 // Contact of a circular chassis proxy with a rotated building footprint.
 W.circleOBB=(x,z,r,b)=>{let co=Math.cos(b.yaw),si=Math.sin(b.yaw),dx=x-b.x,dz=z-b.z,lx=dx*co-dz*si,lz=dx*si+dz*co,hx=b.w*.5+.12,hz=b.d*.5+.12,qx=clamp(lx,-hx,hx),qz=clamp(lz,-hz,hz),ex=lx-qx,ez=lz-qz,dist=Math.hypot(ex,ez);if(dist>=r)return null;let nx,nz,depth;if(dist>.0001){nx=ex/dist;nz=ez/dist;depth=r-dist;}else{let px=hx-Math.abs(lx),pz=hz-Math.abs(lz);if(px<pz){nx=lx>=0?1:-1;nz=0;depth=r+px}else{nx=0;nz=lz>=0?1:-1;depth=r+pz}}return {nx:nx*co+nz*si,nz:-nx*si+nz*co,depth};};
 // Broad phase: nearby objects only. Both axles collide, rather than just the car's centre.
 const bins=new Map(),cs=45;
 W.buildCollisionIndex=()=>{bins.clear();for(let b of W.colliders){let radius=(b.r||Math.hypot(b.w,b.d)*.5)+(W.mapId==='arena'?9:4);for(let x=Math.floor((b.x-radius)/cs);x<=Math.floor((b.x+radius)/cs);x++)for(let z=Math.floor((b.z-radius)/cs);z<=Math.floor((b.z+radius)/cs);z++){let key=x+','+z;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(b)}}};
 W.roofCandidates=(x,z)=>bins.get(Math.floor(x/cs)+','+Math.floor(z/cs))||[];
 // Search the whole playable terrain, so the nearest coast can belong to
 // either island or either side of a bay. Refine the closest safe patch to 0.5 m.
 W.nearestDryLand=(fromX,fromZ)=>{
  const size=W.getCarSpec?.()?.size||1,radius=2.5*size+.75,map=W.mapBounds||{x:W.minX,z:W.minZ,size:W.span};
  const limits=W.customMap?{minX:-W.customMap.size/2,maxX:W.customMap.size/2,minZ:-W.customMap.size/2,maxZ:W.customMap.size/2}:W.cityLimits||W.fern?.limits||(W.playplace?{minX:-W.playplace.halfX,maxX:W.playplace.halfX,minZ:-W.playplace.halfZ,maxZ:W.playplace.halfZ}:{minX:map.x,maxX:map.x+map.size,minZ:map.z,maxZ:map.z+map.size});
  const minX=Math.max(limits.minX,W.minX)+radius,maxX=Math.min(limits.maxX,W.minX+W.span)-radius,minZ=Math.max(limits.minZ,W.minZ)+radius,maxZ=Math.min(limits.maxZ,W.minZ+W.depth)-radius;
  const margin=W.customMap ? .3 : 0,footprint=[[0,0],...[0,1,2,3,4,5,6,7].map(i=>[Math.cos(i*Math.PI/4)*radius,Math.sin(i*Math.PI/4)*radius])];
  let best=null,bestDistance=Infinity;
  function consider(x,z){
   const distance=(x-fromX)**2+(z-fromZ)**2;if(distance>=bestDistance||x<minX||x>maxX||z<minZ||z>maxZ)return;
   const h=W.height(x,z);if(!Number.isFinite(h)||h<(W.waterLevelAt?.(x,z)??0)+margin)return;
   // Edited basins can have dry but steep banks that roll a recovered car
   // straight back underwater. Pick the nearest stable patch on custom maps.
   if(W.customMap){const slope=W.slope(x,z);if(Math.hypot(slope.x,slope.z)>=.04)return;}
   for(const [dx,dz]of footprint){const q=W.height(x+dx,z+dz);if(!Number.isFinite(q)||q<(W.waterLevelAt?.(x+dx,z+dz)??0)+margin||Math.abs(q-h)>radius*.45)return;}
   const y=W.driveHeight(x,z,true);if(!Number.isFinite(y)||y<h-.2||y>h+.6||W.rampAt?.(x,z))return;
   const nearby=new Set(),cx=Math.floor(x/cs),cz=Math.floor(z/cs);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const b of bins.get((cx+i)+','+(cz+j))||[])nearby.add(b);
   for(const b of nearby){if(b.collapsed||y>(b.y+(b.h||6))||y+2*size<b.y)continue;
    if(b.obb&&W.makerBoxHit){if(W.makerBoxHit(x,y+size,z,radius,b))return;}
    else if(b.w){if(W.circleOBB(x,z,radius,b))return;}
    else if(Math.hypot(x-b.x,z-b.z)<radius+(b.r||1))return;
   }
   if((W.traffic||[]).some(t=>Math.abs((t.y||0)-y)<3*size&&Math.hypot(t.x-x,t.z-z)<radius+3*(t.size||1)))return;
   best={x,z,y,yaw:Math.atan2(x-fromX,z-fromZ)};bestDistance=distance;
  }
  const spacing=Math.min(12,Math.max(4,W.step||12));consider(clamp(fromX,minX,maxX),clamp(fromZ,minZ,maxZ));
  // Small hand-made islands may fit between the terrain grid samples.
  for(const edit of W.customMap?.terrain||[])if(edit.height>0)consider(edit.x,edit.z);
  for(let z=minZ;z<=maxZ;z+=spacing)for(let x=minX;x<=maxX;x+=spacing)consider(x,z);
  if(best)for(const step of new Set([spacing/2,spacing/4,1,.5])){const p={...best};for(let dz=-spacing;dz<=spacing;dz+=step)for(let dx=-spacing;dx<=spacing;dx+=step)consider(p.x+dx,p.z+dz);}
  return best;
 };
 function collide(c,time){const size=W.getCarSpec?.()?.size??1,mass=W.getCarSpec?.()?.mass??1;let list=bins.get(Math.floor(c.x/cs)+','+Math.floor(c.z/cs));if(!list)return;let sx=Math.sin(c.yaw),sz=Math.cos(c.yaw);for(let b of list){if(b.collapsed||c.roof===b||(b.obb&&W.makerDynamics?.onRoof?.(b.object?.id,c,size))||(b.rampStructure&&c.ramp?.id===b.rampId))continue;if(c.y>(b.y+(b.h||6)+(b.rampStructure||b.preciseHeight?0:.7))||c.y+1.6*size<b.y)continue;for(let off of [(W.getCarSpec?.()?.launcher?2.2:1.22)*size,-1.22*size]){const radius=(off>0&&W.getCarSpec?.()?.launcher?(W.getCarSpec().scoopRadius||1.2):.96)*size;let x=c.x+sx*off,z=c.z+sz*off,hit;if(b.kind==='ramp'&&(c.ramp===b||c.y>=W.rampHeight(b,x,z)-.4))continue;if(b.obb&&W.makerBoxHit){hit=W.makerBoxHit(x,c.y+.8*size,z,radius,b);if(!hit)continue;}else if(b.kind&&!b.w){let dx=x-b.x,dz=z-b.z,d=Math.hypot(dx,dz),r=b.r+radius;if(d>=r)continue;hit={nx:dx/(d||1),nz:dz/(d||1),depth:r-d};}else hit=W.circleOBB(x,z,radius,b.kind==='ramp'&&b.openFrame?W.rampBlockingPart(b,c.y,1.6*size):b);if(!hit)continue;let approach=-(c.vx*hit.nx+c.vz*hit.nz+c.vy*(hit.ny||0));
   if(W.tryLauncherHit?.(c,b,hit,approach,time))continue;
   if(!b.kind&&W.tryWallClimb?.(c,b,hit,approach))return;
   if(W.getCarSpec?.()?.beast&&approach>=4){if(!b.kind&&!b.indestructible){W.hitBuilding(b,approach,time);continue;}if(b.kind==='tree'){W.fellTree?.(b,-hit.nx,-hit.nz);continue;}}
   c.x+=hit.nx*hit.depth;c.z+=hit.nz*hit.depth;c.y+=(hit.ny||0)*hit.depth;if(approach>0){if(W.v25Rebound?.(c,hit,approach,time)){if(approach>2)W.onImpact?.(x,c.y+.7,z,approach,b);continue;}c.vy+=(hit.ny||0)*approach*1.14;c.vx+=hit.nx*approach*1.14;c.vz+=hit.nz*approach*1.14;c.yawRate+=(sx*hit.nz-sz*hit.nx)*off*approach*.018/(mass*size);c.vy+=Math.min(1.8,approach*.035)/mass;if(!b.kind)W.hitBuilding(b,approach,time);if(approach>2&&W.onImpact)W.onImpact(x,c.y+.7,z,approach,b);}}}}
 W.collideVehicle=collide;
 W.stepVehicle=(dt,input,time)=>{if(W.stepWallClimb?.(dt,input,time))return;let c=W.vehicle,sx=Math.sin(c.yaw),sz=Math.cos(c.yaw),rx=sz,rz=-sx,forward=c.vx*sx+c.vz*sz,lateral=c.vx*rx+c.vz*rz,absSpeed=Math.abs(forward),near=W.nearestRoad(c.x,c.z),road=near.p&&near.d<near.p.width*.5+.2,h=W.driveHeight(c.x,c.z,c.y<(W.bridgeSurface?.(c.x,c.z)??-Infinity)-.6),sand=(W.groundType?W.groundType(c.x,c.z)==='sand':h<9)&&!road,grip=road?(near.p.road.surface==='gravel'?.79:1.05):sand?.61:.74;
  const surfaceHeight=(x,z)=>W.driveHeight(x,z,c.y<(W.bridgeSurface?.(x,z)??-Infinity)-.6),onBridge=W.bridgeSurface?.(c.x,c.z)!=null&&c.y>=W.bridge.deckY-.6;
  const spec=W.getCarSpec?.(),engine=spec?.engine??1,size=spec?.size??1,mass=spec?.mass??1,speedScale=spec?.speedScale??1,driveScale=speedScale/mass,scaledForward=forward/speedScale,scaledSpeed=absSpeed/speedScale;grip*=road?(spec?.grip??1):(spec?.offroad??1);
  let ramp=W.rampAt?.(c.x,c.z)||null;
  if(ramp&&c.ramp!==ramp){const g=W.rampGradient(ramp,c.x,c.z),gap=c.y-W.rampHeight(ramp,c.x,c.z)-.12;if(gap<-.4||gap>.45||c.vy>g.x*c.vx+g.z*c.vz+2)ramp=null;}
  c.ramp=ramp;if(ramp)grip=1.05*(spec?.grip??1);
  // A full tank and a fresh Shift press start a burst. Release stops it and refills the spent charge.
  if(!input.boost)c.nitroTime=0;
  if(input.boost&&!c.nitroHeld&&c.nitroTime<=0&&c.nitroCharge===1&&c.waterMode!=='sinking'&&forward>=-.6){c.nitroDuration=(spec?.nitroMin??W.nitro.minDuration)+Math.random()*((spec?.nitroMax??W.nitro.maxDuration)-(spec?.nitroMin??W.nitro.minDuration));c.nitroTime=c.nitroDuration;if(W.onNitroStart)W.onNitroStart(c.nitroDuration);}
  c.nitroHeld=!!input.boost;
  c.surface=ramp?'RAMP':road?'ASPHALT':sand?'BEACH':'OFF ROAD';c.speed=forward;c.slip=Math.abs(lateral);c.throttle=clamp(Number(input.gas)||0,0,1);c.brake=forward>.5?clamp(Number(input.brake)||0,0,1):0;
  let maxSteer=.605/(1+absSpeed/(spec?.arenaDriveScale||1)*.027),targetSteer=input.steer*maxSteer;c.steer=mix(c.steer,targetSteer,1-Math.exp(-dt*(input.steer?6.0:7.5)*(spec?.steerResponse||1)/Math.sqrt(mass)));let steer=c.steer;
  const waterLevel=W.waterLevelAt?.(c.x,c.z)??0,overWater=!c.roof&&W.height(c.x,c.z)<waterLevel-.5&&!onBridge&&W.v24StoneHeight?.(c.x,c.z)==null,skim=W.waterSkim;
  if(!overWater){c.waterMode='dry';c.skimTime=0;c.waterTime=0;}
  // A jump over the ocean does not use up the skim: start on actual water contact.
  else if(c.waterMode==='dry'&&c.y<=waterLevel+.25&&c.vy<=.5){
   c.skimDuration=spec?.inferno?Math.max(.001,spec.heatDuration-(c.infernoUsed||0)):spec?.amphibious?Math.max(0,30-(c.boatUsed||0)):6+Math.random();c.waterMode=(spec?.inferno?c.infernoHeat>.001:spec?.amphibious?c.skimDuration>.01:Math.hypot(c.vx,c.vz)>skim.minimumSpeed)?'skimming':'sinking';c.skimTime=0;c.waterTime=0;c.airtime=0;
   if(c.waterMode==='skimming'){c.y=waterLevel+skim.level;c.vy=0;if(W.onWaterSkim)W.onWaterSkim();}
  }
  if(c.waterMode==='sinking')c.nitroTime=0;
  const boosting=c.nitroTime>0,thrust=boosting&&!input.brake&&!input.handbrake?(spec?.thrust??W.nitro.thrust)/mass*clamp(((spec?.boostMax??W.nitro.maxSpeed)-Math.max(0,forward))/(7*(spec?.arenaDriveScale||1)),0,1):0;
  if(boosting)c.throttle=1;
  let hFront=surfaceHeight(c.x+sx*1.42*size,c.z+sz*1.42*size),hRear=surfaceHeight(c.x-sx*1.43*size,c.z-sz*1.43*size),hLeft=surfaceHeight(c.x-rx*.94*size,c.z-rz*.94*size),hRight=surfaceHeight(c.x+rx*.94*size,c.z+rz*.94*size),groundY=(hFront+hRear+hLeft+hRight)*.25+.12+(boosting?.08:0),groundDelta=groundY-c.y;
  if(ramp){groundY=W.rampHeight(ramp,c.x,c.z)+.12+(boosting?.08:0);groundDelta=groundY-c.y;}
  const propSupport=W.vehicleGroundSupport?.(c);
  const face=!ramp&&propSupport?.slab&&propSupport.y>=W.height(c.x,c.z)-.035&&Math.abs(c.y-propSupport.y-.12)<=.56&&c.waterMode==='dry'?propSupport:null;
  if(face){
   groundY=face.y+.12+(boosting?.08:0);groundDelta=groundY-c.y;
   grip=1.05*(spec?.grip??1);
  }else if(!ramp&&propSupport&&Math.abs(c.y-propSupport.y-.12)<.5){groundY=propSupport.y+.12;groundDelta=groundY-c.y;}
  c.grounded=!!face||!!ramp||(groundDelta>-.24&&c.vy<3.8);
  let ax=0,az=0,acc=0;
  if(c.waterMode==='skimming'){
   // Momentum carries the car; throttle cannot extend or restart this one-shot timer.
   c.grounded=false;c.contact=0;c.surface=spec?.amphibious?'BOAT MODE':'WATER SKIM';c.airtime=0;
   const drag=(spec?.amphibious?.055:.10)+.35*(spec?.waterBrake||1)*(input.handbrake?1:clamp(Number(input.brake)||0,0,1));
   const boatPower=spec?.id==='f1'&&thrust>0?IslaV22.f1NitroAcceleration(spec,forward,dt)+forward*drag:(spec?.amphibious||spec?.inferno)?((input.brake?(forward>.6?-14:-5):input.gas||boosting?Math.min(12,420/(Math.abs(forward)+12)):0)+thrust):thrust*.65;
   ax=-c.vx*drag-rx*lateral*.22*(spec?.waterGrip||1)+sx*boatPower;az=-c.vz*drag-rz*lateral*.22*(spec?.waterGrip||1)+sz*boatPower;
   c.yawRate=mix(c.yawRate,clamp(forward/(2.85*size)*Math.tan(steer)*.10*(spec?.waterSteer||1),-.28*(spec?.waterSteer||1),.28*(spec?.waterSteer||1)),1-Math.exp(-dt*3));
   c.y=waterLevel+skim.level+Math.sin(time*18)*.018;c.vy=0;
   c.pitch=mix(c.pitch,.035,1-Math.exp(-dt*8));c.roll=mix(c.roll,-c.yawRate*.12,1-Math.exp(-dt*5));
   c.skimTime=Math.min(c.skimDuration||skim.duration,c.skimTime+dt);if(spec?.amphibious){c.boatUsed=Math.min(30,(c.boatUsed||0)+dt);c.boatLandTime=0;}
  }else if(c.waterMode==='sinking'){
   c.grounded=false;c.contact=0;c.surface='SINKING';c.airtime=0;
   ax=-c.vx*1.8;az=-c.vz*1.8;c.vy=Math.max(-3.2,c.vy-3*dt);c.yawRate*=Math.exp(-dt*2);
   c.pitch=mix(c.pitch,-.16,1-Math.exp(-dt*2));c.roll=mix(c.roll,.045,1-Math.exp(-dt*2));c.waterTime+=dt;
  }else if(c.grounded){
   const gas=clamp(Number(input.gas)||0,0,1),brake=clamp(Number(input.brake)||0,0,1);
   if(boosting&&brake){acc=(forward>.6?-11.8:-4.2)*brake;}else if(gas||boosting){acc=(forward<-.6?10:Math.min(7.6*engine,220*engine/(scaledSpeed+12)))*(boosting?1:gas);}else if(brake){acc=(forward>.6?-11.8:-4.2)*brake;}else acc=-Math.sign(forward)*(.20+scaledSpeed*.016);
   if(brake)acc*=spec?.brakeFactor||1;acc=acc*driveScale+thrust;
   if(forward>Math.max(66*(spec?.arenaDriveScale||1),spec?.boostMax??66)&&acc>0)acc=0;if(forward<-13*speedScale&&acc<0)acc=0;
   acc-=(scaledForward*Math.abs(scaledForward)*.0016+Math.sign(forward)*(road?(near.p.road.surface==='gravel'?.36:.14):sand?.85:.43))*driveScale;
   if(input.handbrake)acc-=Math.sign(forward)*5.1/mass;
   let available=grip*9.81*(spec?.arenaDriveScale||1);acc=clamp(acc,-available*1.18,available+(boosting?4*(spec?.arenaDriveScale||1):0));
   if(spec?.id==='f1'&&boosting&&!brake&&!input.handbrake)acc=IslaV22.f1NitroAcceleration(spec,forward,dt);
   let lateralAccel=clamp(-lateral*(input.handbrake?1.5:7.5),-available*(input.handbrake?.46:1),available*(input.handbrake?.46:1));
   // A ramp above an overpass supplies the launch slope, even while its underlying deck is flat.
   let slope=face?face.slope:c.roof&&W.v25RoofSlope?W.v25RoofSlope(c.roof):ramp?W.rampGradient(ramp,c.x,c.z):onBridge?{x:0,z:0}:W.approachSurface?.(c.x,c.z)!=null?{x:(surfaceHeight(c.x+1,c.z)-surfaceHeight(c.x-1,c.z))*.5,z:(surfaceHeight(c.x,c.z+1)-surfaceHeight(c.x,c.z-1))*.5}:W.slope(c.x,c.z);
   const gravity=face?9.81/(1+slope.x*slope.x+slope.z*slope.z):9.81;
   ax=sx*acc+rx*lateralAccel-gravity*slope.x;az=sz*acc+rz*lateralAccel-gravity*slope.z;
   let targetYaw=forward/(2.85*size)*Math.tan(steer)*(input.handbrake?1.23*(spec?.driftSteer||1):1);let limit=available/Math.max(absSpeed,4);targetYaw=clamp(targetYaw,-limit*(input.handbrake?1.7:1),limit*(input.handbrake?1.7:1));
   c.yawRate=mix(c.yawRate,targetYaw,1-Math.exp(-dt*(input.handbrake?3.6:7.5)/Math.sqrt(mass)));
   if(absSpeed<.08&&!input.gas&&!input.brake&&Math.hypot(slope.x,slope.z)<.045){c.vx*=.92;c.vz*=.92;c.yawRate*=.9;}
   // A damped vertical spring follows the ground; a crest can release the chassis.
   if(ramp||face){c.y=groundY;c.vy=slope.x*c.vx+slope.z*c.vz;c.contact=1;}else{let spring=groundDelta*(boosting?110:170)-c.vy*(boosting?11:18);c.vy+=spring*dt;c.contact=clamp(1+spring/35,0,1.5);
   if(groundDelta>.38){c.y=groundY-.15;c.vy=Math.max(c.vy,0);}}
   let desiredPitch=(ramp||face?Math.atan(slope.x*sx+slope.z*sz):Math.atan2(hFront-hRear,2.85*size))+acc*.006,desiredRoll=(face?Math.atan(slope.x*rx+slope.z*rz):Math.atan2(hRight-hLeft,1.88*size))-c.yawRate*forward*.007;
   c.pitch=mix(c.pitch,desiredPitch,1-Math.exp(-dt*(face?18:8)));c.roll=mix(c.roll,desiredRoll,1-Math.exp(-dt*(face?18:7)));
   if(c.airtime>.27&&W.onLanding)W.onLanding(c.airtime,c.vy);c.airtime=0;
   }else{
   c.vy-=9.81*(spec?.glider?W.nitro.gravityScale:boosting?W.nitro.gravityScale:1)*dt;
   if(spec?.flappy){
    // Wings steer actual velocity, including after ramp takeoff or with no flaps left.
    // Brake/reverse crosses zero instead of endlessly damping forward momentum.
    const gas=clamp(Number(input.gas)||0,0,1),brake=clamp(Number(input.brake)||0,0,1),drive=boosting&&!brake&&!input.handbrake?1:gas;
    const target=brake?-13*speedScale*brake:drive?(boosting?spec.boostLimit:spec.boostLimit*.75)*drive:forward;
    acc=input.handbrake?-forward*4:clamp((target-forward)*3,-20*engine*(spec.airBrake||1)*(spec.arenaDriveScale||1)/mass,16*engine*(spec.arenaDriveScale||1)/mass);
    ax=sx*acc-rx*lateral*4;az=sz*acc-rz*lateral*4;
    c.yawRate=mix(c.yawRate,clamp(Number(input.steer)||0,-1,1)*(.8+(spec.airSteer||.3)),1-Math.exp(-dt*6));
   }else{
   if(spec?.glider&&absSpeed>18){c.vy=Math.max(c.vy,-(spec.descentLimit||7));c.yawRate=mix(c.yawRate,input.steer*(spec.airSteer||.28),1-Math.exp(-dt*1.5));ax-=rx*lateral*.7;az-=rz*lateral*.7;c.roll=mix(c.roll,-input.steer*.22,1-Math.exp(-dt*2));}
   const airThrust=spec?.glider?(boosting&&!input.brake&&!input.handbrake?spec.airThrust*clamp((spec.airBoostLimit-Math.max(0,forward))/(3*(spec?.arenaDriveScale||1)),0,1):0):spec?.id==='f1'&&thrust>0?IslaV22.f1NitroAcceleration(spec,forward,dt):thrust*.5;
   ax+=sx*airThrust;az+=sz*airThrust;c.yawRate*=Math.exp(-dt*(boosting?.45:.7));
   }
   c.airtime+=dt;c.contact=0;c.pitch-=dt*(spec?.glider?.008:boosting?.015:.05);
  }
  c.vx+=ax*dt;c.vz+=az*dt;
  if(boosting&&spec?.boostLimit&&!W.rocketCoasting?.()&&!(spec.grappler&&c.grappleLaunchCoast)){const limit=!c.grounded&&c.waterMode==='dry'&&spec.glider?spec.airBoostLimit:spec.boostLimit,v=Math.hypot(c.vx,c.vz);if(v>limit){c.vx*=limit/v;c.vz*=limit/v;}}
  c.x+=c.vx*dt;c.z+=c.vz*dt;c.y+=c.vy*dt;c.yaw+=c.yawRate*dt;
  if(ramp){if(W.rampAt(c.x,c.z)===ramp){const g=W.rampGradient(ramp,c.x,c.z);c.y=W.rampHeight(ramp,c.x,c.z)+.12+(boosting?.08:0);c.vy=g.x*c.vx+g.z*c.vz;}else{c.ramp=null;c.grounded=false;c.contact=0;c.airtime=dt;}}
  if(face){
   const next=W.vehicleGroundSupport?.(c);
   if(next?.slab&&Math.abs(next.y+.12-c.y)<.56&&next.y>=W.height(c.x,c.z)-.035){
    c.y=next.y+.12+(boosting?.08:0);c.vy=next.slope.x*c.vx+next.slope.z*c.vz;
   }else if(c.y>surfaceHeight(c.x,c.z)+.35){c.grounded=false;c.contact=0;c.airtime=dt;}
  }
  // Reaching shore ends the skim safely; submerged ground must not lift a sinking car.
  if(c.roof||W.v24StoneHeight?.(c.x,c.z)!=null||W.height(c.x,c.z)>=(W.waterLevelAt?.(c.x,c.z)??0)-.5||(W.bridgeSurface?.(c.x,c.z)!=null&&c.y>=W.bridge.deckY-.6)){c.waterMode='dry';c.skimTime=0;c.waterTime=0;}
  let floor=surfaceHeight(c.x,c.z)+.10;if(c.waterMode==='dry'&&c.y<floor-.15){if(c.vy<-3&&W.onLanding)W.onLanding(.35,c.vy);c.y=floor-.06;c.vy=Math.max(0,-c.vy*.12);}
  collide(c,time);for(let d of W.debris){let p=d.mesh.position,dx=p.x-c.x,dz=p.z-c.z;if(Math.abs(dx)>5*size||Math.abs(dz)>5*size||Math.abs(c.y-p.y)>2)continue;let along=dx*sx+dz*sz,across=dx*rx+dz*rz;if(Math.abs(along)<2.4*size+d.mesh.scale.z*.3&&Math.abs(across)<size+d.mesh.scale.x*.3&&Math.hypot(c.vx,c.vz)>1.5){d.vx=c.vx*.65;d.vz=c.vz*.65;d.vy=1.1;d.rest=false;d.age=0;c.vx*=1-dt*.7/mass;c.vz*=1-dt*.7/mass;}}c.distance+=Math.hypot(c.vx,c.vz)*dt;
  if(road&&Math.abs(forward)>2&&Math.abs(lateral)<3){let next=near.p.road.samples[Math.min(near.p.index+1,near.p.road.samples.length-1)],prev=near.p.road.samples[Math.max(0,near.p.index-1)],angle=Math.atan2(next.x-prev.x,next.z-prev.z);if(Math.cos(angle-c.yaw)<0)angle+=Math.PI;c.lastSafe={x:near.p.x,z:near.p.z,yaw:angle};}
  if(c.waterMode==='skimming'&&(spec?.inferno&&c.infernoHeat<=.001||c.skimTime>=(c.skimDuration||skim.duration)-1e-9)){c.waterMode='sinking';c.vy=-.55;c.waterTime=0;c.nitroTime=0;if(W.onWaterSink)W.onWaterSink();}
  if(c.waterMode==='sinking'&&c.waterTime>=skim.sinkDuration){W.resetVehicle();if(W.onRecover)W.onRecover('Too deep. Back on nearby land.');return;}
  let speed=scaledSpeed;c.gear=forward<-.7?-1:speed<.3?0:speed<13?1:speed<23?2:speed<34?3:speed<46?4:5;let ratios=[0,3.4,2.1,1.5,1.15,.92];let rev=c.gear<=0?850+input.gas*700:Math.max(900,speed*ratios[c.gear]*105);c.rpm=mix(c.rpm,clamp(rev+input.gas*250,850,7200),1-Math.exp(-dt*10));
  if(boosting){c.nitroTime=Math.max(0,c.nitroTime-dt);c.nitroCharge=clamp(c.nitroCharge-dt/c.nitroDuration,0,1);if(c.nitroTime<1e-9)c.nitroTime=0;if(c.nitroCharge<1e-9)c.nitroCharge=0;}
  else{c.nitroCharge=Math.min(1,c.nitroCharge+dt/(spec?.nitroRecharge||W.nitro.rechargeDuration));if(c.nitroCharge>1-1e-9)c.nitroCharge=1;}
 };
 W.installLava=function(){
  if(!W.lavaAt)return;
  const step=W.stepVehicle,safe=new WeakMap();
  W.stepVehicle=(dt,input,time)=>{
   const c=W.vehicle,prev={x:c.x,y:c.y,z:c.z},s=W.getCarSpec?.()||{},before=c.lastSafe;
   step(dt,input,time);
   if(W.mapId==='inferno')W.enforceMapBoundary(c);
   const size=s.size||1,dist=Math.hypot(c.x-prev.x,c.z-prev.z),n=dist>100?1:Math.max(1,Math.ceil(dist/.55)),si=Math.sin(c.yaw)*size,co=Math.cos(c.yaw)*size;
   let hot=false;
   for(let k=dist>100?n:0;k<=n&&!hot;k++){
    const u=k/n,x=prev.x+(c.x-prev.x)*u,z=prev.z+(c.z-prev.z)*u,y=prev.y+(c.y-prev.y)*u;
    for(const [f,r] of [[0,0],[1.9,.85],[1.9,-.85],[-1.9,.85],[-1.9,-.85],[1,0],[-1,0]]){
     const p=W.lavaAt(x+f*si+r*co,z+f*co-r*si);if(p&&y<=p.y+.35){hot=true;break}
    }
   }
   if(hot){
    c.lastSafe=safe.get(c)||before||W.spawn;
    if(s.inferno&&c.infernoHeat>.001&&c.waterMode!=='sinking'){c.surface='LAVA SKIM';return}
    c.waterMode='dry';c.nitroTime=0;W.resetVehicle();W.onRecover?.('Lava · Recovered on land');return
   }
   if(c.grounded&&c.waterMode==='dry'&&!W.lavaAt(c.x,c.z,35)&&W.height(c.x,c.z)>.5&&Math.abs(c.y-W.height(c.x,c.z))<.6){const v=W.slope(c.x,c.z);if(Math.hypot(v.x,v.z)<.28)safe.set(c,{x:c.x,z:c.z,yaw:c.yaw})}
   if(W.mapId==='inferno'&&['OFF ROAD','BEACH'].includes(c.surface))c.surface=W.placeName(c.x,c.z,c.y)==='RIPTIDE VALLEY'?'DRY RIVERBED':'VOLCANIC ASH'
  }
 }

})();