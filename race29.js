/* ISLA 2.9 | shared circuit in metres. Only the room advances a race. */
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
function curve(s){let t=s*degrees;return (.00116+.00245*Math.sin(4*t)+.0035*Math.sin(8*t)+.0022*Math.sin(14*t))}
// integrated heading, closed by half-turn symmetry. s advances by actual road distance.
function heading(s){const t=s*degrees;return t-.526*Math.cos(4*t)-.376*Math.cos(8*t)-.135*Math.cos(14*t)}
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
 for(const [a,b,d] of movers)if(u>=a&&u<b){slide=d;x=5.7*d*Math.sin(t*1.35+a);w=5.25;break}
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
 return {id,name,i,s:-9-10*Math.floor(i/2),x:i%2?3.25:-3.25,y:0,v:0,dx:0,vy:0,angle:0,cp:0,deaths:0,ghost:0,dead:0,nitro:1,ready:true,fuel:1,cd:0,active:0,flaps:0,pad:0,history:[],rubber:true,input:{},lastHit:-1,hitTime:0};
}
const gateS=n=>Math.floor(n/12)*L+gates[n%12];
function respawn(p){
 const s=gateS(p.cp);
 Object.assign(p,{s,x:(p.i%2?1:-1)*2,y:0,v:0,vy:0,dx:0,angle:0,ghost:3,active:0,history:[],hitTime:0,boost:false,dead:0});
}
function reset(p){if(p.dead||p.finish||p.left)return;p.rewinding=false;p.abilityEdge=false;p.deaths++;p.dead=1;p.boost=false;p.active=0}
function ability(p,others,m,t,dt){
 let k=p.input.f,press=p.abilityEdge||k&&!p.held;p.held=k;p.abilityEdge=false;
 p.cd=Math.max(0,p.cd-dt);p.active=Math.max(0,p.active-dt);
 if(m.id==='secondchance'){
  if(k&&!p.cd&&p.history.length){
   p.rewinding=true;Object.assign(p,p.history.pop());p.ghost=.55;return true
  }
  if(p.rewinding){p.cd=m.rewindCooldown||25;p.history=[];p.rewinding=false}
  p.history.push({s:p.s,x:p.x,y:p.y,dx:p.dx,vy:p.vy,v:p.v,angle:p.angle,cp:p.cp});
  if(p.history.length>200)p.history.shift();
 }
 if(k&&m.id==='droner'&&p.fuel>0){p.vy=Math.min(12,p.vy+dt*48);p.fuel=Math.max(0,p.fuel-dt/7);p.active=.1}
 else if(!k)p.fuel=Math.min(1,p.fuel+dt*.14);
 if(!press||p.cd)return false;
 switch(m.id){
  case 'flappy':if(p.flaps<(m.flaps||20)){p.flaps++;p.vy=Math.min(m.flapCap||15,Math.max(0,p.vy)+(m.flapImpulse||7));p.cd=.16;p.active=.42}break;
  case 'boing':p.rubber=!p.rubber;break;
  case 'transfer':{const s=Math.min(p.s+52,gateS(p.cp+1)-1);if(s<=p.s)break;const r=road(s,t);if(r.gap)break;p.s=s;p.x=r.x;p.y=r.y;p.angle=p.dx=p.vy=0;p.cd=m.teleportCooldown||15;p.active=.35;break}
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
function move(p,list,m,opts,t,dt){
 if(p.finish||p.left)return;
 if(p.dead){p.dead-=dt;if(p.dead<=0)respawn(p);return}
 p.ghost=Math.max(0,p.ghost-dt);p.hitTime=Math.max(0,p.hitTime-dt);p.pad=Math.max(0,p.pad-dt);
 const input=p.input,steer=input.right===input.left?(input.turn||0):input.right?1:-1;
 if(opts.abilities&&ability(p,list,m,t,dt))return;
 const prev=p.s,deck=road(p.s,t),air=p.y>deck.y+.06||deck.gap;
 if(!input.n)p.ready=p.nitro>=.999;
 p.boost=!!(input.n&&p.ready&&p.nitro>0&&!input.b&&!input.hb);
 p.nitro=clamp(p.nitro+dt*(p.boost?-1/(m.nitroMin||5.5):1/(m.nitroRecharge||7)),0,1);
 if(!p.nitro)p.ready=false;
 const rocket=p.active&&m.id==='ultra',tow=p.active&&m.id==='grappler';
 let top=rocket?(p.boost?173:160):tow?90:((air&&m.id==='plane'&&opts.abilities?m.airBoostLimit:m.boostLimit)*(p.boost?1:.77));
 const speed=Math.max(p.v,0);
 const slide=input.hb&&!air;
 if(input.b||slide){p.v=Math.max(0,p.v-dt*Math.max(38*(input.b||0),slide?22:0));if(rocket||tow)p.active=0}
 else if(input.g||p.boost||tow)p.v+=clamp(top-p.v,-dt*9,dt*(rocket?76:tow?53:(p.boost?1.9:input.g)*Math.min(42,8+m.engine*5)));
 else p.v=Math.max(0,p.v-dt*(3+speed*.055));
 // Track-relative steering with a mild centering torque. Steer into banked bends.
 const grip=air?.56:slide?1.48:1;
 p.angle+=dt*(steer*grip*clamp(2.05-speed*.014,.38,1.95)-curve(p.s)*speed*.25-p.angle*(steer?3.6:5.7));
 p.angle=clamp(p.angle,-.57,.57);
 p.dx+=(clamp(Math.sin(p.angle)*speed,-24,24)-p.dx)*Math.min(1,dt*(air?3:slide?3.4:8));
 p.x+=p.dx*dt;
 p.s+=p.v*Math.cos(p.angle)*dt;
 const r=road(p.s,t);
 for(const a of pads){if(prev<Math.floor(p.s/L)*L+a&&mod(p.s)>=a&&p.y<=1&&Math.abs(p.x)<5){p.v=Math.max(p.v,Math.min(115,top*1.13));p.pad=.65}}
 if(deck.ramp&&r.gap&&p.y>=deck.y-.15&&p.y<deck.y+1){
  const big=deck.ramp[2]===10;p.y=deck.ramp[2];if(big&&p.v>26)p.v=Math.max(56,p.v);p.vy=Math.max(p.vy,big?25:15);
 }
 const grav=opts.abilities&&m.id==='plane'?13:22;
 p.vy-=grav*dt;p.y+=p.vy*dt;
 const dx=p.x-r.x,limit=r.w+8,isOn=!r.gap&&Math.abs(dx)<=r.w+.1;
 if(p.y<-.08&&isOn&&p.vy<0&&p.y<r.y-.65){reset(p);return}
 if(isOn&&p.y>=Math.min(deck.y,r.y)-1.6&&p.y<=r.y&&p.vy<=0){
  if(opts.abilities&&m.id==='boing'&&p.rubber&&p.vy< -10)p.vy=-p.vy*.71;
  else p.vy=0;
  p.y=r.y;p.flaps=0;
 }
 p.warn=0;
 if(p.y>r.ceiling-3){p.warn=1;p.vy=Math.min(p.vy,(r.ceiling-p.y)*2);p.y=Math.min(r.ceiling,p.y)}
 if(Math.abs(dx)>limit-3){p.warn=2;p.dx-=Math.sign(dx)*dt*42}
 if(p.y< -20||Math.abs(dx)>limit||p.y< -2&&isOn){reset(p);return}
 for(const [s,rate,phase] of hammers){
  const dz=mod(p.s)-s;if(Math.abs(dz)>12||p.y>3.4||p.y<-.4||p.hitTime>0)continue;
  const a=t*rate+phase,along=p.x*Math.cos(a)+dz*Math.sin(a),across=dz*Math.cos(a)-p.x*Math.sin(a);
  if(Math.abs(along)<9.65&&Math.abs(across)<(Math.abs(along)>6?2.4:1.35)){
   let rebound=opts.abilities&&(m.id==='stick'||m.id==='rebound');p.v*=rebound?.93:.54;p.dx+=(Math.sin(a)*along*rate>0?-1:1)*(rebound?5:19);p.vy=rebound?9:6;p.hitTime=.65;
  }
 }
 if(p.s>=gateS(p.cp+1)){
  if(Math.abs(p.x)>10.4||p.y<-.5||p.y>15.1){reset(p);return}
  p.cp++;
  if(p.cp>=12*opts.laps){p.finish=t-(p.s-opts.laps*L)/Math.max(.1,p.v);p.s=L*opts.laps;p.v=0}
 }
}
function advance(list,m,opts,t,dt=step){
 const cfg=opts.abilities?m:{...m,id:''};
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
function rank(a,b){return a.finish&&b.finish?a.finish-b.finish:a.finish?-1:b.finish?1:Number(!!a.left)-Number(!!b.left)||b.s-a.s}
G.IslaRace29={L,step,road,path,mod,prize,rank,gates,jumps,bridges,movers,pads,hammers,racer,advance,reset,gateS,palette,special};
})(globalThis);


