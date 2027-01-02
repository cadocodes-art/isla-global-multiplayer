/* ISLA 2.91 | shared circuit in metres. The room owns checkpoints, collisions and results. */
(function(G){
'use strict';
const L=5400,step=1/40,clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),mod=s=>((s%L)+L)%L;
const gates=[0,390,810,1250,1720,2160,2590,3040,3500,3950,4410,4860,L];
const jumps=[[650,38,5],[1900,48,6],[2780,50,6],[3780,42,5],[5040,100,10]];
const hammers=[[285,2.25,0],[995,-2.25,1],[1105,2.65,-1],[2060,2.6,0],[3240,-2.45,2],[3370,2.4,0],[4220,-2.8,1],[4310,2.55,-1]];
const bridges=[[460,560,0,5],[1340,1450,5,5],[1510,1610,-5,5],[2290,2460,0,4],[3100,3170,-4,4.5],[3580,3710,4,5],[4550,4730,-5,4.5]];
const movers=[[850,934,1],[2500,2560,-1],[2910,2990,1],[4020,4100,1],[4110,4170,-1]];
const pads=[135,575,1810,2670,3685,4775,4940];
const palette=['#56e0f2','#ff8559','#b398ff','#d9fa67','#ff6698','#ffd656','#6d9aff','#67f2bb'];
const degrees=2*Math.PI/L;
// Meridian still closes with half-turn symmetry. Move curvature away from
// gaps so an unassisted car can take a straight line to the landing.
const half=L/2,angles=new Float64Array(half+1);
{
 const keep=new Float64Array(half),k=new Float64Array(half);
 let sum=0,weight=0;
 for(let n=0;n<half;n++){
  const t=(n+.5)*degrees;
  let f=1;
  for(const [a,b] of jumps){
   const d=Math.abs(((n-a-b*.5+L+half/2)%half)-half/2);
   f=Math.min(f,clamp((d-b*.5-65)/100,0,1))
  }
  keep[n]=f*f*(3-2*f);
  k[n]=keep[n]*(degrees+.00138*Math.sin(4*t)+.0016*Math.sin(8*t)+.0011*Math.sin(14*t));
  sum+=k[n];weight+=keep[n]
 }
 angles[0]=-1.037;
 for(let n=0;n<half;n++)angles[n+1]=angles[n]+k[n]+(Math.PI-sum)*keep[n]/weight
}
function curve(s){let i=Math.floor(mod(s)%half);return angles[i+1]-angles[i]}
function heading(s){
 const q=Math.floor(s/half),x=s-q*half,n=Math.floor(x);
 return Math.PI*q+angles[n]+(angles[n+1]-angles[n])*(x-n)
}

const xy=[];
function path(s){
 if(!xy.length){let x=0,z=0;for(let i=0;i<=L;i++){xy.push([x,z]);const a=heading(i+.5);x+=Math.sin(a);z+=Math.cos(a)}}
 const u=mod(s),k=Math.floor(u),f=u-k,a=xy[k],b=xy[k+1],t=u*degrees;
 return {x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,y:15*Math.sin(3*t)+9*Math.sin(6*t)+4*Math.cos(10*t),yaw:heading(u),bank:curve(u)*12};
}
function road(s,t){
 const u=mod(s);let w=11,x=0,y=0,gap=false,slide=0,ramp=null,ceiling=15;
 for(const [a,b,c,h] of bridges){
  const f=clamp(Math.min((u-a+55)/55,(b+55-u)/55),0,1);
  if(f>0){const k=f*f*(3-2*f);w+=(h-11)*k;x+=c*k}
 }
 for(const [a,b,d] of movers)if(u>=a&&u<b){slide=d;x=4.45*d*Math.sin(t*1.35+a);w=5.75;break}
 for(const j of jumps){
  const [a,b,h]=j;
  if(u>=a-48&&u<a){y=h*((u-a+48)/48)**2;ramp=j}
  if(u>=a&&u<a+b)gap=true;
  if(u>a-60&&u<a+b+160)ceiling=h===10?39:26;
 }
 return {x,y,w,slide,ramp,ceiling,gap};
}
const awards=[30000,22000,16000,12000,9000,6000,4000,2500];
function prize(place,count){return Math.round((awards[place-1]||0)*([0,0,.30,.40,.55,.70,.80,.90,1][count]||0))}
const special={flappy:'Flap',boing:'Rubber',droner:'Fly',secondchance:'Rewind',transfer:'Blink',grappler:'Grapple',nuker:'Blast',ultra:'Rocket',firetruck:'Spray',rebound:'Bounce'};
function racer(id,name,i){
 return {steer:0,yawRate:0,roll:0,pitch:0,airtime:0,grounded:true,rpm:850,gear:0,throttle:0,brake:0,slip:0,speed:0,nitroTime:0,nitroDuration:0,drift:0,exitAt:0,hb:false,waterMode:"dry",burst:0,nitroHeld:false,boost:false,id,name,i,s:-9-10*Math.floor(i/2),x:i%2?3.25:-3.25,y:0,v:0,dx:0,vy:0,angle:0,cp:0,deaths:0,ghost:0,dead:0,nitro:1,ready:true,fuel:1,cd:0,active:0,flaps:0,pad:0,history:[],rubber:true,input:{},lastHit:-1,hitTime:0};
}
const gateS=n=>Math.floor(n/12)*L+gates[n%12];
function respawn(p){
 const s=gateS(p.cp);
 Object.assign(p,{steer:0,yawRate:0,roll:0,pitch:0,airtime:0,grounded:true,rpm:850,gear:0,throttle:0,brake:0,slip:0,speed:0,nitroTime:0,nitroDuration:0,drift:0,exitAt:0,hb:false,waterMode:"dry",s,x:road(s,0).x+(p.i%2?1:-1)*2,y:0,v:0,vy:0,dx:0,angle:0,ghost:3,active:0,history:[],hitTime:0,boost:false,dead:0});
}
function reset(p){if(p.dead||p.finish||p.left)return;p.rewinding=false;p.abilityEdge=false;p.deaths++;p.dead=1;p.nitroTime=0;p.pad=0;p.boost=false;p.active=0}
function ability(p,others,m,t,dt){
 let k=p.input.f,press=p.abilityEdge||k&&!p.held;p.held=k;p.abilityEdge=false;
 p.cd=Math.max(0,p.cd-dt);p.active=Math.max(0,p.active-dt);
 if(m.id==='secondchance'){
  if(k&&!p.cd&&p.history.length){
   p.rewinding=true;Object.assign(p,p.history.pop());p.ghost=.55;return true
  }
  if(p.rewinding){p.cd=m.rewindCooldown||25;p.history=[];p.rewinding=false}
  p.history.push({s:p.s,x:p.x,y:p.y,dx:p.dx,vy:p.vy,v:p.v,angle:p.angle,cp:p.cp,steer:p.steer,yawRate:p.yawRate,pitch:p.pitch,roll:p.roll});
  if(p.history.length>200)p.history.shift();
 }
 if(k&&m.id==='droner'&&p.fuel>0){p.vy=Math.min(12,p.vy+dt*48);p.fuel=Math.max(0,p.fuel-dt/7);p.active=.1}
 else if(!k)p.fuel=Math.min(1,p.fuel+dt*.14);
 if(!press||p.cd)return false;
 switch(m.id){
  case 'flappy':if(p.flaps<(m.flaps||20)){p.flaps++;p.vy=Math.min(m.flapCap||15,Math.max(0,p.vy)+(m.flapImpulse||7));p.cd=.16;p.active=.42}break;
  case 'boing':p.rubber=!p.rubber;break;
  case 'transfer':{const s=Math.min(p.s+52,gateS(p.cp+1)-1);if(s<=p.s)break;const r=road(s,t);if(r.gap)break;p.s=s;p.x=r.x;p.y=r.y;p.angle=p.dx=p.vy=p.yawRate=p.steer=0;p.cd=m.teleportCooldown||15;p.active=.35;break}
  case 'grappler':p.active=1.45;p.cd=5;break;
  case 'ultra':p.active=8;p.cd=30+Math.random()*5;break;
  case 'rebound':p.vy=15;p.active=.7;p.cd=6;break;
  case 'nuker':case 'firetruck':
   p.active=.7;p.cd=m.id==='nuker'?15:4;
   for(const q of others)if(q!==p&&!q.ghost&&!q.left&&!q.finish&&!q.dead&&Math.abs(q.y-p.y)<6&&
    (m.id==='nuker'?q.s<p.s&&p.s-q.s<30:Math.abs(q.s-p.s)<6)){q.dx+=q.x>p.x?13:-13;q.vy+=7;q.v*=.76}break;
 }
 return false;
}
// ISLA V2.91. vx here means left, vz means along the road tangent.
// The asphalt, steering, Nitro and drivetrain blocks are taken from physics.js.
// Keep the vehicle's world heading AND momentum as the track bends beneath it.
const mix=(a,b,t)=>a+(b-a)*t, W={nitro:{minDuration:5,maxDuration:7,maxSpeed:53,thrust:8,gravityScale:.48,rechargeDuration:8}};
function normalTurn(yaw){return Math.atan2(Math.sin(yaw),Math.cos(yaw))}
function burstRandom(opts,index){
 let z=Math.imul((opts.seed||1)+Math.imul(index+1,0x9e3779b9),0x21f0aaad);
 z=Math.imul(z^(z>>>16),0x735a2d97);return ((z^(z>>>15))>>>0)/4294967296
}
function driverInput(i){
 return {gas:clamp(Number(i.g)||0,0,1),brake:clamp(Number(i.b)||0,0,1),
  steer:i.left||i.right?Number(!!i.left)-Number(!!i.right):-(i.turn||0),
  handbrake:!!i.hb,boost:!!i.n}
}
function driveStep(c,spec,opts,time,dt){
 const IslaV22=G.IslaV28Models||G.IslaV22, input=driverInput(c.input), u=mod(c.s),base=road(u,time);
 const inLane=!base.gap&&Math.abs(c.x-base.x)<=base.w+.1;
 const wasGrounded=c.grounded;
 c.grounded=inLane&&c.y<=base.y+.065&&c.y>=base.y-1.6&&c.vy<=0;
 const ramp=c.grounded&&base.ramp;
 const sx=-Math.sin(c.angle),sz=Math.cos(c.angle),rx=sz,rz=-sx;
 c.vx=-c.dx;c.vz=c.v;
 const forward=c.vx*sx+c.vz*sz,lateral=c.vx*rx+c.vz*rz,absSpeed=Math.abs(forward);
 const roadGrip=1.05*(spec.grip??1),engine=spec.engine??1,size=spec.size??1,mass=spec.mass??1,
  speedScale=spec.speedScale??1,driveScale=speedScale/mass,scaledForward=forward/speedScale,scaledSpeed=absSpeed/speedScale;
 c.nitroCharge=c.nitro;
 if(!input.boost)c.nitroTime=0;
  if(input.boost&&!c.nitroHeld&&c.nitroTime<=0&&c.nitroCharge===1&&c.waterMode!=='sinking'&&forward>=-.6){c.nitroDuration=(spec?.nitroMin??W.nitro.minDuration)+burstRandom(opts,c.burst++)*((spec?.nitroMax??W.nitro.maxDuration)-(spec?.nitroMin??W.nitro.minDuration));c.nitroTime=c.nitroDuration;}
  c.nitroHeld=!!input.boost;
  c.surface=ramp?'RAMP':'ASPHALT';c.speed=forward;c.slip=Math.abs(lateral);c.throttle=clamp(Number(input.gas)||0,0,1);c.brake=forward>.5?clamp(Number(input.brake)||0,0,1):0;
  let maxSteer=.68/(1+absSpeed/(spec?.arenaDriveScale||1)*.027),targetSteer=input.steer*maxSteer;c.steer=mix(c.steer,targetSteer,1-Math.exp(-dt*(input.steer?6.0:7.5)*(spec?.steerResponse||1)*1.16/Math.sqrt(mass)));let steer=c.steer;
 const boosting=c.nitroTime>0,thrust=boosting&&!input.brake&&!input.handbrake?(spec?.thrust??W.nitro.thrust)/mass*clamp(((spec?.boostMax??W.nitro.maxSpeed)-Math.max(0,forward))/(7*(spec?.arenaDriveScale||1)),0,1):0;
  if(boosting)c.throttle=1;
 let ax=0,az=0,acc=0;
 if(c.grounded){
   const grip=roadGrip;
   const gas=clamp(Number(input.gas)||0,0,1),brake=clamp(Number(input.brake)||0,0,1);
   if(boosting&&brake){acc=(forward>.6?-11.8:-4.2)*brake;}else if(gas||boosting){acc=(forward<-.6?10:Math.min(7.6*engine,220*engine/(scaledSpeed+12)))*(boosting?1:gas);}else if(brake){acc=(forward>.6?-11.8:-4.2)*brake;}else acc=-Math.sign(forward)*(.20+scaledSpeed*.016);
   if(brake)acc*=spec?.brakeFactor||1;acc=acc*driveScale+thrust;
   if(forward>Math.max(66*(spec?.arenaDriveScale||1),spec?.boostMax??66)&&acc>0)acc=0;if(forward<-13*speedScale&&acc<0)acc=0;
   acc-=(scaledForward*Math.abs(scaledForward)*.0016+Math.sign(forward)*.14)*driveScale;
   if(input.handbrake)acc-=Math.sign(forward)*5.1/mass;
   let available=grip*9.81*(spec?.arenaDriveScale||1);acc=clamp(acc,-available*1.18,available+(boosting?4*(spec?.arenaDriveScale||1):0));
   if(spec?.id==='f1'&&boosting&&!brake&&!input.handbrake)acc=IslaV22.f1NitroAcceleration(spec,forward,dt);
   let lateralAccel=clamp(-lateral*(input.handbrake?1.5:7.5),-available*(input.handbrake?.46:1),available*(input.handbrake?.46:1));
   const a=u*degrees, grade=degrees*(45*Math.cos(3*a)+54*Math.cos(6*a)-40*Math.sin(10*a));
   const slope={x:-curve(u)*12,z:grade+(ramp?ramp[2]*2*(u-ramp[0]+48)/2304:0)},gravity=9.81;
   ax=sx*acc+rx*lateralAccel-gravity*slope.x;az=sz*acc+rz*lateralAccel-gravity*slope.z;
   let targetYaw=forward/(2.85*size)*Math.tan(steer)*(input.handbrake?1.23*(spec?.driftSteer||1):1);let limit=available/Math.max(absSpeed,4);targetYaw=clamp(targetYaw,-limit*(input.handbrake?1.7:1),limit*(input.handbrake?1.7:1));
   c.yawRate=mix(c.yawRate,targetYaw,1-Math.exp(-dt*(input.handbrake?3.6:7.5)/Math.sqrt(mass)));
   if(absSpeed<.08&&!input.gas&&!input.brake&&Math.hypot(slope.x,slope.z)<.045){c.vx*=.92;c.vz*=.92;c.yawRate*=.9;}
   const targetPitch=Math.atan(slope.x*sx+slope.z*sz)+acc*.006;
   const targetRoll=Math.atan(slope.x*rx+slope.z*rz)-c.yawRate*forward*.007;
   c.pitch=mix(c.pitch,targetPitch,1-Math.exp(-dt*8));c.roll=mix(c.roll,targetRoll,1-Math.exp(-dt*7));
   c.airtime=0;
 }else{
   if(spec?.flappy||spec?.droner){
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
   c.airtime+=dt;c.contact=0;if(spec?.flappy||spec?.droner)c.pitch=mix(c.pitch,clamp(-c.vy*.018,-.28,.25),1-Math.exp(-dt*4));else c.pitch-=dt*(spec?.glider?.008:boosting?.015:.05);
   if(spec.airSteer&&!spec.glider&&!spec.flappy&&!spec.droner)c.angle-=input.steer*spec.airSteer*dt;
   if(spec.descentLimit&&!spec.glider)c.vy=Math.max(c.vy,-spec.descentLimit);
   if(spec.airBrake&&input.brake&&!spec.flappy){c.vx*=Math.exp(-spec.airBrake*dt);c.vz*=Math.exp(-spec.airBrake*dt);c.yawRate*=Math.exp(-4*dt)}
 }
 c.vx+=ax*dt;c.vz+=az*dt;
 if(c.grounded&&!wasGrounded&&spec.landingStability){c.vx-=rx*lateral*spec.landingStability;c.vz-=rz*lateral*spec.landingStability}
 const drifting=IslaV22.isDrifting(c,input);
 if(drifting){c.drift+=dt;if(spec.driftRecharge&&!boosting)c.nitroCharge=Math.min(1,c.nitroCharge+spec.driftRecharge*dt)}
 else{
  if(c.drift>=2&&spec.driftExitBoost&&time>c.exitAt){c.vx+=sx*spec.driftExitBoost;c.vz+=sz*spec.driftExitBoost;c.exitAt=time+6}
  c.drift=0;
  if(spec.driftRecovery&&c.grounded&&!input.handbrake){const rx=Math.cos(-c.angle+c.yawRate*dt),rz=-Math.sin(-c.angle+c.yawRate*dt),lat=c.vx*rx+c.vz*rz,f=1-Math.exp(-spec.driftRecovery*dt);c.vx-=rx*lat*f;c.vz-=rz*lat*f}
 }
 if(input.brake||input.handbrake){if(spec.id==='ultra'||spec.id==='grappler')c.active=0}
 const rocket=c.active>0&&spec.id==='ultra',tow=c.active>0&&spec.id==='grappler';
 const limit=spec.glider&&!c.grounded?spec.airBoostLimit:spec.boostLimit;
 if(rocket||tow){
  const add=clamp((tow?90:boosting?173:160)-forward,0,(rocket?76:53)*dt);
  c.vx+=sx*add;c.vz+=sz*add
 }else if(!c.pad){
  const cap=boosting?limit:((spec.id==='micro'||spec.amphibious)&&!input.brake?limit*.84:Infinity),sp=Math.hypot(c.vx,c.vz);
  if(sp>cap){c.vx*=cap/sp;c.vz*=cap/sp}
 }
 let speed=scaledSpeed;c.gear=forward<-.7?-1:speed<.3?0:speed<13?1:speed<23?2:speed<34?3:speed<46?4:5;let ratios=[0,3.4,2.1,1.5,1.15,.92];let rev=c.gear<=0?850+input.gas*700:Math.max(900,speed*ratios[c.gear]*105);c.rpm=mix(c.rpm,clamp(rev+input.gas*250,850,7200),1-Math.exp(-dt*10));
  if(boosting){c.nitroTime=Math.max(0,c.nitroTime-dt);c.nitroCharge=clamp(c.nitroCharge-dt/c.nitroDuration,0,1);if(c.nitroTime<1e-9)c.nitroTime=0;if(c.nitroCharge<1e-9)c.nitroCharge=0;}
  else{c.nitroCharge=Math.min(1,c.nitroCharge+dt/(spec?.nitroRecharge||W.nitro.rechargeDuration));if(c.nitroCharge>1-1e-9)c.nitroCharge=1;}
 c.nitro=c.nitroCharge;c.boost=c.nitroTime>0;c.ready=c.nitro===1&&!c.nitroHeld;
 c.hb=input.handbrake;
 if(c.grounded&&absSpeed<.085&&Math.abs(lateral)<.08&&!input.gas&&!input.brake&&!boosting&&!rocket&&!tow){c.vx=0;c.vz=0;c.yawRate=0}
 const prev=c.s,d=c.vz*dt/(1+curve(c.s)*c.x);
 c.s+=d;c.x-=c.vx*dt;
 const turn=heading(c.s)-heading(prev),co=Math.cos(turn),si=Math.sin(turn);
 c.angle=normalTurn(c.angle+turn-c.yawRate*dt);
 c.dx=-c.vx*co+c.vz*si;c.v=c.vz*co+c.vx*si;
 if(c.s< -55){c.s=-55;c.v=Math.max(0,c.v)}
 const r=road(c.s,time);
 if(c.grounded){
  if(r.gap&&ramp&&c.v>0){
   // Set the takeoff velocity for this gap. Steering, momentum and gravity are still live.
   const flight=clamp((ramp[1]+18)/Math.max(c.v,18),.82,ramp[2]===10?3.15:2.35);
   const g=spec.glider?9.81*.48:9.81;
   c.y=ramp[2];c.vy=Math.max(1.25,.5*g*flight-c.y/flight)+(spec.rampLift||0);
   c.grounded=false;
  }else if(!r.gap&&Math.abs(c.x-r.x)<=r.w+.1){
   c.y=r.y;c.vy=0;c.flaps=0
  }else c.grounded=false;
 }else{
  c.vy-=dt*9.81*(spec.glider||boosting?.48:1);c.y+=dt*c.vy;
  if(!r.gap&&Math.abs(c.x-r.x)<=r.w+.1&&c.y>=Math.min(base.y,r.y)-1.6&&c.y<=r.y&&c.vy<=0){
   if(spec.id==='boing'&&c.rubber&&c.vy< -10)c.vy=-c.vy*.71;
   else c.vy=0;
   c.y=r.y;c.flaps=0
  }
 }
}





function move(p,list,m,opts,t,dt){
 if(p.finish||p.left)return;
 if(p.dead){p.dead-=dt;if(p.dead<=0)respawn(p);return}
 p.ghost=Math.max(0,p.ghost-dt);p.hitTime=Math.max(0,p.hitTime-dt);p.pad=Math.max(0,p.pad-dt);
 if(opts.abilities&&ability(p,list,m,t,dt))return;
 const prev=p.s,sub=Math.max(1,Math.round(120*dt));
 for(let j=0;j<sub;j++)driveStep(p,m,opts,t-dt+(j+1)*dt/sub,dt/sub);
 const r=road(p.s,t);
 for(const a of pads){
  const mark=Math.floor(p.s/L)*L+a;
  if(prev<mark&&p.s>=mark&&p.y<=1&&Math.abs(p.x)<5&&p.v>0&&!p.input.b&&!p.input.hb){
   const impulse=Math.min(6,Math.max(0,m.boostLimit*1.08-p.v));
   p.v+=impulse*Math.cos(p.angle);p.dx+=impulse*Math.sin(p.angle);p.pad=.65
  }
 }
 const dx=p.x-r.x,limit=r.w+8,isOn=!r.gap&&Math.abs(dx)<=r.w+.1;
 if(p.y<-.08&&isOn&&p.vy<0&&p.y<r.y-.65){reset(p);return}
 p.warn=0;
 if(p.y>r.ceiling-3){p.warn=1;p.vy=Math.min(p.vy,(r.ceiling-p.y)*2);p.y=Math.min(r.ceiling,p.y)}
 if(Math.abs(dx)>limit-3){p.warn=2;p.dx-=Math.sign(dx)*dt*42}
 if(p.y< -20||Math.abs(dx)>limit||p.y< -2&&isOn){reset(p);return}
 for(const [s,rate,phase] of hammers){
  const dz=mod(p.s)-s;if(Math.abs(dz)>12||p.y>3.4||p.y<-.4||p.hitTime>0)continue;
  const a=t*rate+phase,along=p.x*Math.cos(a)+dz*Math.sin(a),across=dz*Math.cos(a)-p.x*Math.sin(a);
  if(Math.abs(along)<9.65&&Math.abs(across)<(Math.abs(along)>6?2.4:1.35)){
   let rebound=opts.abilities&&(m.id==='stick'||m.id==='rebound');p.v*=rebound?.93:.54;p.dx+=(Math.sin(a)*along*rate>0?-1:1)*(rebound?2.5:6.4);p.vy=rebound?5:2.8;p.hitTime=.65;
  }
 }
 if(p.s>=gateS(p.cp+1)){
  if(Math.abs(p.x)>10.4||p.y<-.5||p.y>15.1){reset(p);return}
  p.cp++;
  if(p.cp>=12*opts.laps){p.finish=t-(p.s-opts.laps*L)/Math.max(.1,p.v);p.s=L*opts.laps;p.v=0}
 }
}
function driveSpec(m,opts){
 return opts.abilities?m:{...m,id:m.id==='f1'||m.id==='micro'?m.id:'',glider:false,droner:false,flappy:false}
}
function advance(list,m,opts,t,dt=step){
 const cfg=driveSpec(m,opts);
 for(const p of list)move(p,list,cfg,opts,t,dt);
 if(!opts.collisions)return;
 const free=p=>!(p.left||p.dead||p.ghost||p.finish||p.rewinding);
 for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
  const a=list[i],b=list[j],width=1.92*m.size,len=4.3*m.size;
  if(!free(a)||!free(b)||Math.abs(a.y-b.y)>1.5*m.size||Math.abs(a.s-b.s)>=len||Math.abs(a.x-b.x)>=width)continue;
  const front=a.s>b.s?a:b,back=front===a?b:a;
  if(Math.abs(a.x-b.x)>.45*width){
   const sign=a.x>=b.x?1:-1,delta=(width-Math.abs(a.x-b.x))*.5;
   a.x+=sign*delta;b.x-=sign*delta;a.dx+=sign*3;b.dx-=sign*3;
  }else{
   const diff=Math.max(0,back.v-front.v);
   back.s=front.s-len;back.v-=.6*diff;front.v+=.5*diff;
   if(opts.abilities&&m.launcher&&back.v>150/3.6)front.vy=16;
  }
 }
}
// First 21 fields keep the V2.9 wire format for spectators with cached tabs.
// The rest let a client replay its last inputs from the authoritative pose.
const detail=['dx','vy','steer','yawRate','pitch','roll','nitroTime','nitroDuration','nitroHeld','burst','rpm','gear','slip','throttle','brake','hb','grounded','hitTime','held','drift','exitAt','airtime','seq','speed'];
const round=v=>Math.round(v*10000)/10000;
function snapshot(p){
 return [round(p.s),round(p.x),round(p.y),round(p.v),round(p.angle),p.cp,p.deaths,round(p.dead),round(p.ghost),round(p.nitro),+p.boost,p.finish||0,+!!p.left,p.warn||0,round(p.cd),round(p.active),round(p.fuel),round(p.pad),p.flaps,+p.rubber,+!!p.rewinding,
 ...detail.map(k=>round(+p[k]||0))]
}
function restore(row,i){
 const p=racer('','',i);
 [p.s,p.x,p.y,p.v,p.angle,p.cp,p.deaths,p.dead,p.ghost,p.nitro,p.boost,p.finish,p.left,p.warn,p.cd,p.active,p.fuel,p.pad,p.flaps,p.rubber,p.rewinding]=row;
 detail.forEach((k,j)=>{if(row[21+j]!=null)p[k]=row[21+j]});
 return p
}
function inputState(x){
 const axis=(n,min=0)=>Number.isFinite(n)?clamp(n,min,1):0;
 return {g:x.g===true?1:axis(x.gas),b:x.b===true?1:axis(x.brake),left:x.left===true,right:x.right===true,turn:axis(x.turn,-1),hb:x.hb===true,n:x.n===true,f:x.f===true}
}


function rank(a,b){return a.finish&&b.finish?a.finish-b.finish:a.finish?-1:b.finish?1:Number(!!a.left)-Number(!!b.left)||b.s-a.s}
G.IslaRace29={L,step,road,path,mod,prize,rank,gates,jumps,bridges,movers,pads,hammers,racer,advance,reset,gateS,palette,special,driveSpec,driveStep,normalTurn,move,snapshot,restore,inputState};
})(globalThis);


