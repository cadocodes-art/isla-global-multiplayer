import './v28-maker.js';
import {maintenanceResponse} from './maintenance.js';
import './v28-models.js';

import {handlePlaytest,playtestCommunity,validPlaytestId} from './playtest-router.js';
import {createLaserRoom} from './laser-room.js';
import {createPlayground} from './playground.js';
import {DurableObject} from 'cloudflare:workers';
import '../public/player-rules.js';
import '../public/player-collisions.js';
import world from './world-data.js';
import {createV24} from './v24-server.js';
import {freshTraffic,place,stepTraffic} from './traffic.js';
import '../public/maker-core.js';
export {CommunityHub} from './community.js';
globalThis.IslaV24.register(globalThis.IslaMaker);
const V=globalThis.IslaV22,V20=globalThis.IslaV20,rules=globalThis.IslaRules,models=new Map(world.cars.map(m=>[m.id,m]));
for(const model of globalThis.IslaV28Models.extraCars.filter(m=>['boing','droner','nostalgia'].includes(m.id)))models.set(model.id,model);
const modelFor=s=>V.spec(models.get(s.car),s.upgradeLevel);
const RECONNECT=90000,EMPTY_RESET=600000,MAX_SOCKETS=48;
const numeric=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const park=s=>Object.assign(s,{parked:true,nitro:false,vx:0,vy:0,vz:0,speed:0});
const spawn=(slot,data=world)=>({...data.spawns[slot],vx:0,vy:0,vz:0,pitch:0,roll:0,steer:0,speed:0,car:'classic',upgradeLevel:1,manualNukes:false,flapSerial:0,trickAngle:0,trickSpin:false,color:models.get('classic').color,nitro:false,grounded:true,water:'dry',brake:false,parked:false});
function validState(s,mapId,release){if(release!=='v28'&&['boing','droner','nostalgia'].includes(s?.car))return false;const motion=mapId==='arena'?2:1;return s&&models.has(s.car)&&rules.validColor(s.color)&&[['x',-3000,4000],['y',-100,1500],['z',-3000,3000],['yaw',-100000,100000],['vx',-260*motion,260*motion],['vy',-150,150],['vz',-260*motion,260*motion],['pitch',-4,4],['roll',-4,4],['steer',-2,2],['speed',-260*motion,260*motion]].every(([k,a,b])=>numeric(s[k],a,b))&&(s.upgradeLevel===undefined||Number.isInteger(s.upgradeLevel)&&s.upgradeLevel>=1&&s.upgradeLevel<=3)&&(s.flapSerial===undefined||numeric(s.flapSerial,0,1e9))&&(s.trickAngle===undefined||numeric(s.trickAngle,-7,7))&&['dry','skimming','sinking'].includes(s.water);}
function reply(ws,data){try{ws.send(JSON.stringify(data));return true;}catch{return false;}}
function serial(p){const {ws,previous,...saved}=p;return saved;}
export class GlobalRoom extends DurableObject {
 modelFor(state){const model=modelFor(state);return this.mapId==='arena'?globalThis.IslaLaser.carSpec(model):model;}
 constructor(ctx,env){
  super(ctx,env);
  this.nextStatusAt=Date.now()+20000;
  this.closingForMaintenance=new WeakSet();
  this.ctx=ctx;this.baseEnv=env;this.env=env;this.players=new Map();this.personal=new Map();this.meta=new Map();this.attempts=new Map();this.configureMap('islands');this.mapBound=false;this.lastTick=Date.now();this.lastFrame=0;this.emptyAt=Date.now();this.nextAlarm=0;
  ctx.blockConcurrencyWhile(async()=>{

   this.publicChannel=await ctx.storage.get('public-channel')||null;
   const channel=await ctx.storage.get('playtest-channel');if(channel){this.playtestRelease=channel;this.env=playtestCommunity(this.baseEnv,channel);}
   const saved=await ctx.storage.get('world-v2');
   if(saved){this.personal=new Map(saved.personal||[]);if(saved.custom)this.configureCustom(saved.custom);else this.configureMap(saved.arenaSize||saved.mapId||'islands');this.mapBound=true;this.v24.restore(saved.v24);if(saved.playground&&this.playground)this.playground.restore(saved.playground);const sameBuildings=Array.isArray(saved.hp)&&saved.hp.length===this.hp.length;if(sameBuildings)this.hp=saved.hp.map((hp,i)=>this.world.buildings[i].indestructible?100:hp);this.fallenTrees=saved.fallenTrees||[];this.props=saved.props||[];this.hits=sameBuildings?(saved.hits||[]):[];this.nukes=saved.nukes||[];this.emptyAt=saved.emptyAt||0;
    if(saved.traffic?.length===this.world.traffic.length)this.traffic=saved.traffic.map(t=>place(t,this.world));
    if(!this.match){this.hp.fill(100);this.hits=[];this.fallenTrees=[];this.props=this.props.filter(t=>t.kind!=='tree');if(this.traffic.some(t=>t.wrecked))this.traffic=freshTraffic(this.world);}
    for(const p of saved.reservations||[])if(Date.now()-p.disconnectedAt<RECONNECT&&!rules.validateName(p.name))this.players.set(p.id,{...p,ws:null,previous:null});
   }
   for(const ws of ctx.getWebSockets()){this.nextStatusAt=0;const a=ws.deserializeAttachment();if(!a)continue;this.meta.set(ws,a.meta);
    if(a.player&&!rules.validateName(a.player.name)&&validState(a.player.state,this.mapId,this.gameChannel)){const p={...a.player,ws,previous:null,disconnectedAt:0};this.players.set(p.id,p);}else if(a.player){ws.close(1008,'Choose a valid car name');}
   }
   for(const id of this.personal.keys())if(!this.players.has(id))this.personal.delete(id);
   this.nextAlarm=await ctx.storage.getAlarm()||0;this.cleanup();
  });
 }
 get gameChannel(){return this.playtestRelease||this.publicChannel;}
 async preparePublic(){
  if(this.playtestRelease)throw Error('Expected public room');
  if(this.publicChannel==='v28')return;
  await this.ctx.storage.put('public-channel','v28');
  this.publicChannel='v28';
 }
 async preparePlaytest(id){if(this.publicChannel)throw Error('Expected test room');if(!validPlaytestId(id))throw Error('Invalid playtest release');if(this.playtestRelease&&this.playtestRelease!==id)throw Error('Wrong playtest release');if(this.playtestRelease===id)return;this.playtestRelease=id;this.env=playtestCommunity(this.baseEnv,id);await this.ctx.storage.put('playtest-channel',id);}
 configureMap(mapId){this.mapId=mapId==='inferno'&&world.maps.inferno?'inferno':['city','peaks','playplace','fern','harbor'].includes(mapId)?mapId:'islands';this.world=this.mapId==='islands'?world:world.maps[this.mapId];this.hp=this.world.buildings.map(()=>100);this.hits=[];this.fallenTrees=[];this.props=[];this.nukes=[];this.traffic=freshTraffic(this.world);this.playground=this.mapId==='playplace'?createPlayground(this.world.playground,world.cars):null;this.v24=createV24(this.world);}
 configureCustom(info){this.custom=info;this.mapId='custom:'+info.id;this.world=(this.gameChannel==='v28'?globalThis.IslaMaker28:globalThis.IslaMaker).worldData(info.document);this.hp=this.world.buildings.map(()=>100);this.hits=[];this.fallenTrees=[];this.props=[];this.nukes=[];this.traffic=freshTraffic(this.world);this.v24=createV24(this.world,info.document);}
 async prepareCustom(info){if(this.mapBound){if(!this.custom||this.custom.id!==info.id||this.custom.revision!==info.revision)throw Error('Map version mismatch');return;}this.configureCustom(info);this.mapBound=true;await this.checkpoint();}
 attach(ws,p){const meta=this.meta.get(ws);if(meta)ws.serializeAttachment({meta,player:p?serial(p):null});}
 roster(){return [...this.players.values()].map(p=>({id:p.id,name:p.name,accountId:p.guest===false?p.account:null,guest:p.guest!==false,score:p.score,connected:!!p.ws,car:p.state.car,color:p.state.color}));}
 broadcast(data){const text=JSON.stringify(data);for(const p of this.players.values())if(p.ws)try{p.ws.send(text);}catch{}}
 announce(){this.broadcast({type:'roster',players:this.roster(),host:null});}
 async schedule(){const now=Date.now(),due=Math.max(now+1,Math.min(now+30000,...this.nukes.map(n=>n.at)));if(this.nextAlarm>now&&this.nextAlarm<=due)return;this.nextAlarm=due;await this.ctx.storage.setAlarm(due);}
 damageFor(p){if(this.match)return this;let d=this.personal.get(p.id);if(!d){d={hp:{},hits:{},fallenTrees:[],wrecks:[],thrown:[]};this.personal.set(p.id,d);}return d;}
 damageReply(p,data){if(this.match)this.broadcast(data);else if(p?.ws)reply(p.ws,data);}
 // Suppress identical snapshots, including back-to-back joins and
 // idle alarms. Record only successful saves. Concurrent callers for the
 // same snapshot must wait on the same storage operation.
 async saveSnapshot(key,data,signature,custom=null){
  const cache=this.snapshots??=new Map(),prior=cache.get(key);
  if(prior&&prior.custom===custom&&prior.signature===signature)return prior.pending;
  const row={custom,signature,pending:this.ctx.storage.put(key,data)};
  cache.set(key,row);
  try{await row.pending;row.pending=undefined;}
  catch(error){if(cache.get(key)===row)cache.delete(key);throw error;}
 }
 async checkpoint(){
  const v24=this.v24.snapshot(true);
  // place() recreates these coordinates from the route on *every* restore.
  // Leave all other physics fields and all reservation state intact.
  const traffic=this.traffic.map(({x,y,z,yaw,vx,vz,...t})=>t);
  const data={v24,mapId:this.mapId,arenaSize:this.arenaChoice||null,
   playground:this.playground?.snapshot(true,false)||null,personal:[...this.personal],
   hp:this.hp,hits:this.hits,fallenTrees:this.fallenTrees,props:this.props,nukes:this.nukes,
   traffic,emptyAt:this.emptyAt,reservations:[...this.players.values()].filter(p=>!p.ws).map(serial)};
  // v24.at is used exclusively to age active Inferno stones during sleep.
  // The custom document is immutable for the life of a bound room.
  const signature=JSON.stringify(v24.stones.length?data:{...data,v24:{...v24,at:0}});
  data.custom=this.custom||null;
  await this.saveSnapshot('world-v2',data,signature,data.custom);
 }
 cleanup(){
  const now=Date.now();let changed=false;
  for(const [id,p]of this.players)if(!p.ws&&now-p.disconnectedAt>=RECONNECT){this.players.delete(id);this.personal.delete(id);changed=true;}
  if(!this.players.size&&!this.emptyAt)this.emptyAt=now;
  if(!this.players.size&&this.emptyAt&&now-this.emptyAt>=EMPTY_RESET){this.personal.clear();this.hp.fill(100);this.hits=[];this.fallenTrees=[];this.props=[];this.nukes=[];this.traffic=freshTraffic(this.world);if(this.playground)this.playground=createPlayground(this.world.playground,world.cars);this.emptyAt=now;}
  for(const [ip,b]of this.attempts)if(now-b.at>60000)this.attempts.delete(ip);
  for(const [ws,m]of this.meta)if(!this.playerFor(ws)&&now-m.createdAt>15000){try{ws.close(1008,'Join the global room');}catch{}this.meta.delete(ws);}
  if(changed)this.announce();
 }
 playerFor(ws){return [...this.players.values()].find(p=>p.ws===ws);}
 async fetch(request){

  const requested=new URL(request.url).searchParams.get('map'),mapId=requested==='inferno'&&world.maps.inferno?'inferno':requested?.startsWith('custom:')?requested:['city','peaks','playplace','fern','harbor'].includes(requested)?requested:'islands';
  if(requested==='inferno'&&mapId!=='inferno')return new Response('Playtester build required',{status:403});
  if(!this.mapBound){this.configureMap(mapId);this.mapBound=true;await this.checkpoint();}
  if(mapId!==this.mapId)return new Response('Wrong map',{status:409});
  this.cleanup();const now=Date.now(),ip=request.headers.get('CF-Connecting-IP')||'local';
  let bucket=this.attempts.get(ip);if(!bucket||now-bucket.at>60000)this.attempts.set(ip,bucket={at:now,count:0});
  if(++bucket.count>60)return new Response('Too many connections. Try again shortly.',{status:429});
  if(this.ctx.getWebSockets().length>=MAX_SOCKETS)return new Response('The global room is busy. Try again shortly.',{status:503});
  const pair=new WebSocketPair(),[client,server]=Object.values(pair);
  this.ctx.acceptWebSocket(server);let account=null;try{account=JSON.parse(request.headers.get('X-Isla-Account')||'null');}catch{}this.meta.set(server,{createdAt:now,rateAt:now,count:0,lastJoin:0,account});this.attach(server,null);await this.schedule();
  return new Response(null,{status:101,webSocket:client});
 }
 async join(ws,data){
  if(this.playerFor(ws))return reply(ws,{type:'error',message:'You are already in the global room.'});
  if(this.mapId==='playplace'&&data.playplaceRevision!==10)return reply(ws,{type:'error',message:'Refresh the game to load the updated Playplace.'});
  if(this.mapId==='peaks'&&data.peaksRevision!==5)return reply(ws,{type:'error',message:'Refresh the game to load Islayan Peak V2.37.'});
  if(data.v!==rules.protocol)return reply(ws,{type:'error',message:'Refresh the game to join this version.'});
  const account=this.meta.get(ws)?.account;if(account)data.name=account.username;
  const error=rules.validateName(data.name);if(error)return reply(ws,{type:'error',message:error});
  this.cleanup();let p,resumed=false;
  if(data.type==='resume'){
   p=[...this.players.values()].find(q=>q.token===data.token&&(!q.disconnectedAt||Date.now()-q.disconnectedAt<RECONNECT));
   if(!p||p.name!==data.name||(p.account||null)!==(account?.id||null))return reply(ws,{type:'error',message:'Your reserved spot expired. Join the global room again.',expired:true});resumed=true;
  }else{
   if(this.players.size>=rules.capacity)return reply(ws,{type:'error',message:'The global room is full (32 drivers). Try again shortly.'});
   const used=new Set([...this.players.values()].map(q=>q.slot));let slot=0;while(used.has(slot))slot++;
   p={id:crypto.randomUUID(),token:crypto.randomUUID()+crypto.randomUUID(),name:data.name,guest:!account,account:account?.id||null,slot,score:0,scoreSeq:0,lastScoreAt:0,lastTrafficHit:0,lastStateAt:0,state:spawn(slot,this.world),previous:null,disconnectedAt:0,ws:null};this.players.set(p.id,p);
  }
  const old=p.ws;if(old&&old!==ws){this.meta.delete(old);try{old.serializeAttachment({meta:{createdAt:Date.now()},player:null});old.close(4001,'Connection replaced');}catch{}}
  p.ws=ws;p.disconnectedAt=0;p.collisionUntil=Date.now()+3000;p.collisionPending=0;p.collisionFrom=null;this.emptyAt=0;this.attach(ws,p);await this.checkpoint();
  const damage=this.damageFor(p);
  reply(ws,{type:'welcome',v24:this.v24.snapshot(true),props:this.match?this.props:this.props.concat(damage.thrown),rocket:this.rocketState(p,Date.now()),playground:this.playground?.snapshot(true,false),collisionSeq:p.collisionSeq||0,mapId:this.mapId,arenaSize:this.arenaChoice||null,v:rules.protocol,code:'GLOBAL',id:p.id,token:p.token,resumed,state:p.state,scoreSeq:p.scoreSeq,hp:this.world.buildings.map(b=>damage.hp[b.id]??100),trees:damage.fallenTrees,wrecks:damage.wrecks,buildings:this.world.buildings.map(b=>[b.id,Math.round(b.x*100),Math.round(b.z*100)]),players:this.roster(),host:null});
  this.announce();await this.schedule();
 }
 fireNukes(p,s,now){const spec=this.modelFor(s),targets=[...this.world.buildings.filter(b=>(this.damageFor(p).hp[b.id]??100)>0),...this.traffic,...[...this.players.values()].filter(q=>q.id!==p.id).map(q=>q.state)];p.nukeCharge=0;for(const shot of V.nukeShots(s,spec,targets,rules.nukeShot)){this.nukes.push({shot,actor:p.id,at:now+rules.nuke.flight*1000});this.launchDirty=true;this.broadcast({type:'nukeLaunch',id:p.id,shot,cooldown:spec.nukeCooldown||15});}}
 updateWeapon(p,s,now){
  if(s.car!=='nuker'||p.state.car!=='nuker'||V.level(s.upgradeLevel)!==V.level(p.state.upgradeLevel)){p.nukeCharge=0;return;}
  if(s.parked||p.state.parked||s.water==='sinking')return;
  const spec=this.modelFor(s),duration=(spec.nukeCooldown||15)*1000;
  p.nukeCharge=Math.min(duration,(p.nukeCharge||0)+Math.max(0,Math.min(250,now-p.lastStateAt)));
  if(p.nukeCharge+1>=duration&&!(spec.manualNukes&&s.manualNukes))this.fireNukes(p,s,now);
 }
 detonateNukes(now){
  const ready=this.nukes.filter(n=>n.at<=now);this.nukes=this.nukes.filter(n=>n.at>now);
  for(const n of ready){const p=this.players.get(n.actor);if(!p&&!this.match)continue;const damage=this.damageFor(p),blast=n.shot.target,buildings=[];for(const b of this.world.buildings)if(!b.indestructible&&(damage.hp[b.id]??100)>0&&rules.blastHits(blast,b)){damage.hp[b.id]=0;damage.hits[b.id]=now;buildings.push([b.id,0]);}
   for(const t of this.traffic)rules.blastTraffic(blast,t);if(!this.match&&p.ws)reply(p.ws,{type:'personalBlast',buildings});this.broadcast({type:'nukeBlast',actor:n.actor,blast,buildings:this.match?buildings:[]});
  }
  return ready.length>0;
 }
 collidePlayers(now){
  const list=[...this.players.values()].filter(p=>p.ws&&now>=(p.collisionUntil||0)&&(!p.collisionPending||now-p.collisionPending>800)&&(p.state.parked||now-p.lastStateAt<800));
  for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){const a=list[i],b=list[j];if(a.collisionPending||b.collisionPending)continue;const hit=globalThis.IslaPlayerCollisions.collide(a.state,b.state,a.collisionFrom||a.state,b.collisionFrom||b.state,this.modelFor(a.state),this.modelFor(b.state));if(!hit)continue;a.lastImpactAt=b.lastImpactAt=now;if(hit.b.dvy&&a.state.car==='launcher')reply(a.ws,{type:'activity',kind:'launch',target:'player:'+b.id,speed:Math.hypot(a.state.vx,a.state.vz)});if(hit.a.dvy&&b.state.car==='launcher')reply(b.ws,{type:'activity',kind:'launch',target:'player:'+a.id,speed:Math.hypot(b.state.vx,b.state.vz)});
   for(const [p,d]of [[a,hit.a],[b,hit.b]]){if(d.dvy){p.state.vy=Math.max(0,p.state.vy)+d.dvy;p.state.y+=.4;p.state.grounded=false;}p.state.x+=d.dx;p.state.z+=d.dz;p.state.vx+=d.dvx;p.state.vz+=d.dvz;p.collisionSeq=(p.collisionSeq||0)+1;p.collisionPending=now;p.collisionFrom={...p.state};reply(p.ws,{type:'collision',seq:p.collisionSeq,...d,speed:hit.speed});this.attach(p.ws,p);}
  }
  for(const p of this.players.values()){p.collisionFrom={...p.state};if(p.collisionPending&&now-p.collisionPending>800)p.collisionPending=0;}
 }
 rocketState(p,now){p.rocket??={until:0,readyAt:0,normal:0,nitro:0};const r=p.rocket;if(r.until&&now>=r.until){const s=this.modelFor(p.state);r.readyAt=r.until+((s.rocketCooldownMin||30)+Math.random()*((s.rocketCooldownMax||35)-(s.rocketCooldownMin||30)))*1000;r.until=0;}p.state.rocket=p.state.car==='ultra'&&r.until>now&&!p.state.parked;return {left:Math.max(0,(r.until-now)/1000),cooldown:Math.max(0,(r.readyAt-now)/1000),normal:r.normal,nitro:r.nitro};}
 stopRocket(p,now){if(p.rocket?.until){p.rocket.until=0;const s=this.modelFor(p.state);p.rocket.readyAt=now+((s.rocketCooldownMin||30)+Math.random()*((s.rocketCooldownMax||35)-(s.rocketCooldownMin||30)))*1000;}p.state.rocket=false;}
 frame(){
  const now=Date.now();if(now-this.lastFrame<95)return;
  let remaining=Math.min(.3,(now-this.lastTick)/1000);const obstacles=[...this.players.values()].map(p=>p.state);
  if(this.playground)this.playground.world.onObjectLaunched=(target,state)=>{const driver=this.players.get(state.driverId);if(driver?.ws)reply(driver.ws,{type:'activity',kind:'launch',target,speed:Math.hypot(state.vx,state.vz)});};
  if(this.playground)this.playground.world.onBasketScored=event=>{const driver=this.players.get(event.driverId);if(driver?.ws)reply(driver.ws,{type:'activity',kind:'basket',target:event.target,event:event.target,ball:event.ball});};
  this.playground?.advance(remaining,[...this.players.values()].filter(p=>p.ws));
  while(remaining>0){const dt=Math.min(1/60,remaining);stepTraffic(this.traffic,obstacles,dt,this.world);this.v24.step(dt,[...this.players.values()].filter(p=>p.ws),models,this.traffic);for(const p of this.props)V20.stepProp(p,dt,(x,z)=>V20.gridHeight(this.world.ground,x,z));for(const d of this.personal.values())for(const t of d.thrown)if(!t.landed)V20.stepProp(t,dt,(x,z)=>V20.gridHeight(this.world.ground,x,z));remaining-=dt;}
  this.lastTick=now;this.lastFrame=now;this.collidePlayers(now);
  const liveBuildings=p=>this.world.buildings.filter(b=>(this.damageFor(p).hp[b.id]??100)>0);
  for(const p of this.players.values())if(p.ws&&p.state.car==='firetruck'&&!p.state.parked&&p.state.water!=='sinking')for(const jet of rules.hoseJets(p.state,liveBuildings(p),undefined,this.modelFor(p.state)))for(const t of this.traffic)if(rules.inHose(jet,t)){t.wetTime=18;const push=this.modelFor(p.state).hosePush||0;t.driftX=(t.driftX||0)+jet.dx*push*.1;t.driftZ=(t.driftZ||0)+jet.dz*push*.1;if(t.burning){t.burning=false;this.wetDirty=true;}}
 
  if(this.playground)for(const p of this.players.values())if(p.ws&&p.state.car==='firetruck'&&!p.state.parked){const spec=this.modelFor(p.state);if(spec.hosePush)for(const jet of rules.hoseJets(p.state,liveBuildings(p),undefined,spec))for(const b of this.playground.world.playplace.sports.balls)if(rules.inHose(jet,{x:b.p.x,y:b.p.y-.8,z:b.p.z})){b.velocity.x+=jet.dx*spec.hosePush*.1;b.velocity.z+=jet.dz*spec.hosePush*.1;this.playground.world.playplace.sports.touch(b,{...p.state,driverId:p.id});}}
  this.broadcast({type:'frame',v24:this.v24.snapshot(),props:this.props,playground:this.playground?.snapshot(),time:now,players:[...this.players.values()].map(p=>({id:p.id,name:p.name,accountId:p.guest===false?p.account:null,guest:p.guest!==false,connected:!!p.ws,rocket:this.rocketState(p,now),state:p.state,nukeRemaining:Math.max(0,(this.modelFor(p.state).nukeCooldown||15)-(p.nukeCharge||0)/1000)})),traffic:this.traffic.map(t=>[t.x,t.y,t.z,t.yaw,t.vx,t.vz,t.speed,t.distance,!!t.wrecked,!!t.burning,t.wetTime||0,t.flightPitch||0])});
 }
 // One shared status read per active room per 20 s. The alarm also
 // closes idle connections. Always use the live hub, even for test rooms.
 checkMaintenance(){
  if(this.statusPending)return this.statusPending;
  this.statusPending=(async()=>{
   try{
    const hub=this.baseEnv.COMMUNITY?.getByName('isla-community-v16');
    if(hub&&await hub.internalMaintenance()){
     for(const ws of this.ctx.getWebSockets()){
      this.closingForMaintenance.add(ws);
      try{ws.close(4012,'ISLA maintenance');}catch{}
     }
     return true;
    }
    this.nextStatusAt=Date.now()+20000;
   }catch{
    // Transient connection errors do not mean the owner disabled ISLA.
    this.nextStatusAt=Date.now()+5000;
   }
   return false;
  })().finally(()=>{this.statusPending=null;});
  return this.statusPending;
 }
 async webSocketMessage(ws,raw){
  if(this.closingForMaintenance.has(ws)||(Date.now()>=this.nextStatusAt&&await this.checkMaintenance()))return;

  const meta=this.meta.get(ws);if(!meta)return;
  if(typeof raw!=='string'||raw.length>8192){ws.close(1009,'Invalid message size');return;}
  const now=Date.now();if(now-meta.rateAt>=1000){meta.count=0;meta.rateAt=now;}if(++meta.count>40){ws.close(1008,'Too many messages');return;}
  let data;try{data=JSON.parse(raw);}catch{ws.close(1008,'Invalid message');return;}
  if(!data||typeof data!=='object'||Array.isArray(data))return;
  if(['join','resume'].includes(data.type)){if(now-meta.lastJoin<700)return;meta.lastJoin=now;await this.join(ws,data);return;}
  const p=this.playerFor(ws);if(!p)return;
  if(data.type==='rebuildPersonal'){if(this.match)return;if(now-(p.lastRebuild||0)<1200){reply(ws,{type:'error',message:'Please wait a moment before rebuilding again.'});return;}p.lastRebuild=now;this.personal.delete(p.id);this.nukes=this.nukes.filter(n=>n.actor!==p.id);reply(ws,{type:'personalReset'});await this.checkpoint();return;}
  const damage=this.damageFor(p);
  if(this.detonateNukes(now))await this.checkpoint();
  if(data.type==='state'&&validState(data.state,this.mapId,this.gameChannel)){
   if(p.collisionPending&&data.state.collisionAck!==(p.collisionSeq||0)&&now-p.collisionPending<800)return;
   if(now-p.lastStateAt<40)return;if(data.state.collisionAck===(p.collisionSeq||0))p.collisionPending=0;const s=data.state;s.upgradeLevel=V.level(s.upgradeLevel);if(p.account&&(p.verifiedCar!==s.car||p.verifiedLevel!==s.upgradeLevel)){const garage=await this.env.COMMUNITY.getByName('isla-community-v16').internalGarage(p.account);if(!garage?.owned.includes(s.car)||s.upgradeLevel>(garage.upgrades[s.car]||1))return;p.verifiedCar=s.car;p.verifiedLevel=s.upgradeLevel;}if(Math.hypot(s.x-p.state.x,s.z-p.state.z)>35||s.car!==p.state.car){p.collisionUntil=now+3000;p.collisionFrom=null;}const appearance=p.state.car!==s.car||p.state.upgradeLevel!==s.upgradeLevel||p.state.color!==s.color.toLowerCase();this.updateWeapon(p,s,now);p.previous=p.state;p.lastStateAt=now;
   p.state=Object.fromEntries(['x','y','z','yaw','vx','vy','vz','pitch','roll','steer','speed','car','water','upgradeLevel'].map(k=>[k,s[k]]));p.state.infernoHeat=p.previous.infernoHeat??1;p.state.grappleActive=s.car==='grappler'&&s.grappleActive===true&&s.grapple&&['x','y','z'].every(k=>Number.isFinite(s.grapple[k]))&&Math.hypot(s.grapple.x-s.x,s.grapple.y-s.y,s.grapple.z-s.z)<180;p.state.grapple=p.state.grappleActive?{x:s.grapple.x,y:s.grapple.y,z:s.grapple.z}:null;p.state.color=s.color.toLowerCase();p.state.manualNukes=this.modelFor(s).manualNukes&&s.manualNukes===true;p.state.flapSerial=s.flapSerial||0;p.state.trickAngle=s.trickAngle||0;p.state.trickSpin=s.trickSpin===true;p.state.roadMode=s.roadMode===true;p.state.wallMode=s.car==='stick'&&['climbing','sliding','holding'].includes(s.wallMode)?s.wallMode:'';
   for(const k of ['nitro','grounded','brake','parked'])p.state[k]=s[k]===true;if(p.state.parked)park(p.state);
   if(s.brake||s.parked||s.car!=='ultra')this.stopRocket(p,now);if(appearance)this.announce();this.frame();
  }else if(data.type==='v24Cannon'){this.v24.cannon(p,data);this.frame();
  }else if(data.type==='playContact'&&this.playground&&validState(data.state,this.mapId,this.gameChannel)){
   const s=data.state;if(now-(p.lastPlayContact||0)<85||s.car!==p.state.car||Math.hypot(s.x-p.state.x,s.y-p.state.y,s.z-p.state.z)>35||Math.hypot(s.vx,s.vy,s.vz)>Math.hypot(p.state.vx,p.state.vy,p.state.vz)+15)return;p.lastPlayContact=now;this.playground.contact({...s,upgradeLevel:p.state.upgradeLevel,driverId:p.id,driverName:p.name});this.frame();
   }else if(data.type==='rocket'){
   this.rocketState(p,now);if(data.action==='stop')this.stopRocket(p,now);else if(data.action==='start'&&p.state.car==='ultra'&&!p.state.parked&&p.state.water!=='sinking'&&!p.rocket.until&&now>=p.rocket.readyAt){p.rocket.until=now+(this.modelFor(p.state).rocketDuration||8)*1000;p.rocket.normal=(571+Math.random()*12)/3.6*(this.modelFor(p.state).arenaDriveScale||1);p.rocket.nitro=(613+Math.random()*20)/3.6*(this.modelFor(p.state).arenaDriveScale||1);}reply(ws,{type:'rocket',rocket:this.rocketState(p,now)});this.attach(ws,p);
  }else if(data.type==='nuke'){const s=p.state,spec=this.modelFor(s);if(s.car==='nuker'&&spec.manualNukes&&s.manualNukes&&!s.parked&&s.water!=='sinking'&&(p.nukeCharge||0)>=(spec.nukeCooldown||15)*1000-1)this.fireNukes(p,s,now);
  }else if(data.type==='pulse'){const s=p.state,spec=this.modelFor(s);if(spec.impactPulse&&!s.parked&&now-(p.lastImpactAt||0)<1200&&now-(p.lastPulse||0)>6000){p.lastPulse=now;for(const t of this.traffic){const d=Math.hypot(t.x-s.x,t.z-s.z);if(d>0&&d<spec.pulseRadius){t.driftX+=(t.x-s.x)/d*spec.impactPulse;t.driftZ+=(t.z-s.z)/d*spec.impactPulse;}}for(const b of this.playground?.world.playplace.sports.balls||[]){const d=Math.hypot(b.p.x-s.x,b.p.z-s.z);if(d>0&&d<spec.pulseRadius){b.velocity.x+=(b.p.x-s.x)/d*spec.impactPulse;b.velocity.z+=(b.p.z-s.z)/d*spec.impactPulse;b.velocity.y+=2;this.playground.world.playplace.sports.touch(b,{...s,driverId:p.id});}}}
  }else if(data.type==='propLaunch'){
   const s=p.state,spec=this.modelFor(s),kind=data.kind,id=data.id,b=kind==='tree'?this.world.trees?.[id]:kind==='rock'?this.world.rocks?.[id]:null;
   const personalTree=!this.match&&kind==='tree',list=personalTree?damage.thrown:this.props;
   if(!b||!Number.isInteger(id)||!(spec.launcher||spec.rockCrusher&&kind==='rock')||now-(p.lastPropLaunch||0)<500||list.length>=512||list.some(p=>p.kind===kind&&p.id===id)||kind==='tree'&&damage.fallenTrees.some(t=>t[0]===id)||Math.hypot(s.x-b.x,s.z-b.z)>12||Math.abs(s.y-b.y)>5||!V20.front(s,b,kind==='tree'?(spec.treeMinimum||V20.treeMinimum):spec.rockCrusher?18:(spec.launchMinimum||V20.launcherMinimum)))return;p.lastPropLaunch=now;if(kind==='tree'&&Math.random()>(spec.treeChance||.72))return;const prop=V20.makeProp(b,kind,id,s,spec);list.push(prop);if(personalTree)reply(ws,{type:'propLaunch',prop});else this.broadcast({type:'propLaunch',prop});if(spec.launcher)reply(ws,{type:'activity',kind:'launch',target:kind+':'+id,speed:Math.hypot(s.vx,s.vz)});await this.checkpoint();
  }else if(data.type==='chat'){
   if(!rules.validChat(data.message))return reply(ws,{type:'chatError',message:'Choose one of the preset messages.'});
   const remaining=rules.chatCooldown-(now-(p.lastChatAt||0));
   if(remaining>0)return reply(ws,{type:'chatError',message:'Give it a moment before your next message.',retryAfter:remaining});
   // Only the preset index is accepted. Identity and bubble lifetime come from the server.
   p.lastChatAt=now;this.broadcast({type:'chat',id:p.id,message:data.message,duration:rules.chatDuration});
  }else if(data.type==='hit'){
   const b=this.world.buildings[data.id],s=p.state;
   if(!Number.isInteger(data.id)||!b||b.indestructible||damage.hp[b.id]<=0||now-(damage.hits[b.id]||0)<700||!numeric(data.speed,s.car==='beast'?4:15,190))return;
   if(Math.hypot(s.x-b.x,s.z-b.z)>Math.hypot(b.w,b.d)/2+10||s.y>b.y+b.h+2||s.y<b.y-3)return;
   const recent=Math.max(Math.hypot(s.vx,s.vz),p.previous?Math.hypot(p.previous.vx,p.previous.vz):0);if(data.speed>recent+12)return;
   p.lastImpactAt=now;damage.hits[b.id]=now;damage.hp[b.id]=Math.max(0,(damage.hp[b.id]??100)-(s.car==='beast'?100:(data.speed**2-225)*.043*this.modelFor(s).mass*(this.modelFor(s).ramFactor||1)));this.damageReply(p,{type:'building',actor:p.id,id:b.id,hp:damage.hp[b.id],speed:data.speed});await this.checkpoint();
   }else if(data.type==='treeHit'){
   const t=this.world.trees?.[data.id],s=p.state;if(s.car!=='beast'||!Number.isInteger(data.id)||!t||damage.fallenTrees.some(a=>a[0]===data.id)||Math.hypot(s.x-t.x,s.z-t.z)>8||s.y>t.y+t.h||s.y<t.y-3||Math.hypot(s.vx,s.vz)<4||!numeric(data.dx,-1,1)||!numeric(data.dz,-1,1))return;
   damage.fallenTrees.push([data.id,data.dx,data.dz]);this.damageReply(p,{type:'treeDown',id:data.id,dx:data.dx,dz:data.dz});await this.checkpoint();
  }else if(data.type==='trafficHit'){
 
   const t=this.traffic[data.id],s=p.state;if(!Number.isInteger(data.id)||!t||now-p.lastTrafficHit<220||Math.hypot(s.x-t.x,s.z-t.z)>12||Math.abs(s.y-t.y)>3||!numeric(data.nx,-1,1)||!numeric(data.nz,-1,1)||!numeric(data.speed,0,190))return;
   if(!this.match){if(damage.wrecks.some(a=>a.id===data.id))return;if(s.car==='beast'&&data.speed>=4&&Math.hypot(s.vx-t.vx,s.vz-t.vz)>=4){p.lastTrafficHit=p.lastImpactAt=now;const wreck={id:data.id,x:t.x,y:t.y,z:t.z,yaw:t.yaw};damage.wrecks.push(wreck);reply(ws,{type:'personalWreck',wreck});await this.checkpoint();return;}}
   p.lastImpactAt=now;if(s.car==='launcher'&&V20.front(s,t,this.modelFor(s).launchMinimum||V20.launcherMinimum)&&data.speed>12){t.launchX=t.x;t.launchZ=t.z;if(V20.launchTraffic(t,s,this.modelFor(s)))reply(ws,{type:'activity',kind:'launch',target:'traffic:'+data.id,speed:Math.hypot(s.vx,s.vz)});p.lastTrafficHit=now;this.frame();return;}
   const mass=this.modelFor(s).mass,power=Math.min(data.speed,Math.hypot(s.vx-t.vx,s.vz-t.vz)+8)*.6*mass/(mass+1);p.lastTrafficHit=now;t.driftX-=data.nx*power;t.driftZ-=data.nz*power;t.speed*=.45;t.stun=1.6;if(s.car==='beast'&&data.speed>=4&&Math.hypot(s.vx-t.vx,s.vz-t.vz)>=4){t.wrecked=true;t.burning=true;t.speed=0;t.stun=999;await this.checkpoint();}
  }else if(data.type==='aura'){
   if(!Number.isSafeInteger(data.seq)||data.seq!==p.scoreSeq+1||!Number.isSafeInteger(data.points)||data.points<=0||data.points>25000||now-p.lastScoreAt<100)return;
   p.scoreSeq=data.seq;p.lastScoreAt=now;p.score=Math.min(1e9,p.score+data.points);this.announce();
  }else if(data.type==='reset'){reply(ws,{type:'error',message:'The global map refreshes after everyone leaves.'});}
  else if(data.type==='leave'){this.players.delete(p.id);this.personal.delete(p.id);this.attach(ws,null);this.meta.delete(ws);if(!this.players.size)this.emptyAt=now;this.announce();reply(ws,{type:'left'});ws.close(1000,'Left global room');await this.checkpoint();return;}
  else if(data.type==='ping'&&numeric(data.at,0,1e16)){reply(ws,{type:'pong',at:data.at});this.frame();}
  this.attach(ws,p);
  // A volley changes the queue once. Its absolute deadlines and the
  // alarm survive sleep. Movement packets do not change those deadlines.
  if(this.launchDirty||this.wetDirty){
   this.launchDirty=this.wetDirty=false;
   try{await this.checkpoint();}catch(error){this.launchDirty=true;throw error;}
  }
  await this.schedule();
 }
 async disconnect(ws){const p=this.playerFor(ws);this.meta.delete(ws);if(!p)return;p.ws=null;p.disconnectedAt=Date.now();this.stopRocket(p,Date.now());park(p.state);this.announce();await this.checkpoint();await this.schedule();}
 async webSocketClose(ws,code){await this.disconnect(ws);try{ws.close(code===1006?1000:code);}catch{}}
 async webSocketError(ws){await this.disconnect(ws);try{ws.close(1011,'Reconnect');}catch{}}
 async alarm(){this.nextAlarm=0;
  if(this.meta.size&&Date.now()>=this.nextStatusAt)await this.checkMaintenance();
  this.detonateNukes(Date.now());this.cleanup();await this.checkpoint();if(this.players.size||this.meta.size||this.nukes.length)await this.schedule();}
}
export const LaserRoom=createLaserRoom(GlobalRoom,{world,createV24,models});
export const game = {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname.startsWith('/api/laser/')||url.pathname==='/laser-ws'){
   const origin=request.headers.get('Origin');if(origin&&origin!==url.origin)return Response.json({error:'Origin not allowed'},{status:403});
   const hub=env.COMMUNITY?.getByName('isla-community-v16'),account=hub?await hub.internalIdentity(request.headers.get('Cookie')):null;if(!account)return Response.json({error:'Sign in to play Laser Tag.'},{status:401});if(!env.LASER_ROOMS)return Response.json({error:'The Laser Tag update has not finished deploying.'},{status:503});
   if(url.pathname==='/laser-ws'){if(request.method!=='GET'||request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('WebSocket required',{status:426});const code=(url.searchParams.get('code')||'').toUpperCase();if(!/^[A-Z0-9]{8}$/.test(code))return new Response('Enter an eight-character room code.',{status:400});const headers=new Headers(request.headers);headers.delete('X-Isla-Account');headers.set('X-Isla-Account',JSON.stringify(account));return env.LASER_ROOMS.getByName('match-v26-'+code).fetch(new Request(request,{headers}));}
   if(request.method!=='POST'||!request.headers.get('Content-Type')?.startsWith('application/json'))return Response.json({error:'Use a JSON request.'},{status:405});let data;try{data=await request.json();}catch{return Response.json({error:'Invalid request.'},{status:400});}
   if(url.pathname==='/api/laser/create'){const code=crypto.randomUUID().replaceAll('-','').slice(0,8).toUpperCase(),room=env.LASER_ROOMS.getByName('match-v26-'+code);let custom=null;
   if((env.ISLA_PLAYTEST_ID||env.ISLA_PUBLIC?.id)==='v28'&&typeof data.mapId==='string'&&data.mapId.startsWith('custom:')){
    try{custom=await hub.internalMap(data.mapId.slice(7));}catch{return Response.json({error:'That community map is unavailable.'},{status:404});}
   }
   if(!await room.create(code,account,{mapId:data.mapId,mode:data.mode,...((env.ISLA_PLAYTEST_ID||env.ISLA_PUBLIC?.id)==='v28'?{custom,bannedCars:[...new Set([...(Array.isArray(data.bannedCars)?data.bannedCars:[]),...(custom?.document?.options?.bannedCars||[])])]}:{})}))return Response.json({error:'Please create the room again.'},{status:409});return Response.json({code,...await room.information()},{headers:{'Cache-Control':'no-store'}});}
   if(url.pathname==='/api/laser/check'){const code=String(data.code||'').trim().toUpperCase();if(!/^[A-Z0-9]{8}$/.test(code))return Response.json({error:'Enter an eight-character room code.'},{status:400});const info=await env.LASER_ROOMS.getByName('match-v26-'+code).information();if(!info.exists)return Response.json({error:'That room was not found.'},{status:404});if(info.phase==='ended')return Response.json({error:'That round has finished. Ask the host for a new room code.'},{status:409});if(['running','countdown'].includes(info.phase))return Response.json({error:'This match has already started. Join after the round ends.'},{status:409});if(info.count>=30)return Response.json({error:'This room already has 30 players.'},{status:409});return Response.json({code,...info},{headers:{'Cache-Control':'no-store'}});}
   return Response.json({error:'Not found'},{status:404});
  }
  if(url.pathname.startsWith('/api/')){if(!env.COMMUNITY)return Response.json({error:'Complete the V1.6 CommunityHub setup.'},{status:503});return env.COMMUNITY.getByName('isla-community-v16').fetch(request);}
  if(url.pathname==='/healthz')return Response.json({ok:true,release:env.ISLA_PUBLIC?.version||'2.7',room:'GLOBAL',capacity:rules.capacity,version:rules.protocol,maps:['islands','city','peaks','playplace','fern','harbor','inferno']});
  if(url.pathname==='/ws'){
   if(url.searchParams.get('map')==='obstacle')return new Response('Void Run has been replaced by Islayan Peak. Refresh your game.',{status:410});
   if(request.method!=='GET'||request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('WebSocket required',{status:426});
   const origin=request.headers.get('Origin');if(origin&&origin!==url.origin)return new Response('Origin not allowed',{status:403});
   const headers=new Headers(request.headers);headers.delete('X-Isla-Account');
   const hub=env.COMMUNITY?.getByName('isla-community-v16');if(hub){const account=await hub.internalIdentity(request.headers.get('Cookie'));if(account)headers.set('X-Isla-Account',JSON.stringify(account));}
   if(!headers.has('X-Isla-Account'))return new Response('Sign in to join a global room.',{status:401});
   const mapId=url.searchParams.get('map'), server=(env.ISLA_PLAYTEST_ID||env.ISLA_PUBLIC?.id)==='v28'&&['CC','P','MR','IZ','T'].includes(url.searchParams.get('server'))?'-'+url.searchParams.get('server'):'';if(mapId==='arena')return new Response('Choose a main map.',{status:404});let room;
   if(mapId?.startsWith('custom:')){if(!hub)return new Response('Community maps are unavailable',{status:503});try{const info=await hub.internalMap(mapId.slice(7));if(Number(url.searchParams.get('revision'))!==info.revision)return new Response('A new version of this map is available. Refresh before joining.',{status:409});room=env.GLOBAL.getByName('custom-'+info.id+'-r'+info.revision+server);await room.prepareCustom(info);}catch{return new Response('This map is not available. Refresh the map page.',{status:404});}}
   else room=env.GLOBAL.getByName((mapId==='inferno'?'isla-global-inferno-v26':mapId==='harbor'?'isla-global-harbor-v1':mapId==='fern'?'isla-global-fern-v1':mapId==='playplace'?'isla-global-playplace-v10':mapId==='peaks'?'isla-global-peaks-v5':mapId==='city'?'isla-global-city-v4':'isla-global-v2')+server);
   return room.fetch(new Request(request,{headers}));
  }
  return env.ASSETS?env.ASSETS.fetch(request):new Response('Not found',{status:404});
 }
};

// Public rooms share the regular accounts. Their version key selects game
// rules only. A public game must never call preparePlaytest or seed accounts.
function publicRooms(binding){
 if(!binding)return binding;
 return {getByName(name){
  const room=binding.getByName('live-v28-'+name);
  const call=method=>async(...args)=>{await room.preparePublic();return room[method](...args);};
  return {fetch:call('fetch'),create:call('create'),information:call('information'),prepareCustom:call('prepareCustom')};
 }};
}
export default {async fetch(request,env){
 const routed=await handlePlaytest(request,env,(req,bindings)=>game.fetch(req,bindings));
 if(routed)return routed;
 const url=new URL(request.url),path=url.pathname;
 if(['/', '/index.html','/index'].includes(path)&&['GET','HEAD'].includes(request.method)&&env.COMMUNITY){
  const page=await env.COMMUNITY.getByName('isla-community-v16').fetch(new Request(new URL('/_isla/page',url),{method:request.method}));
  if(page.status!==204)return page;
  const old=await env.ASSETS.fetch(request);
  const headers=new Headers(old.headers);headers.set('Cache-Control','no-store');
  return new Response(old.body,{status:old.status,headers});
 }
 if(env.COMMUNITY&&(path==='/ws'||path==='/laser-ws'||path==='/healthz'||path.startsWith('/api/laser/'))){
  const live=await env.COMMUNITY.getByName('isla-community-v16').internalPublicVersion();
  if(live?.maintenance){
   if(path==='/healthz')return Response.json({ok:true,maintenance:true,release:live.version},{headers:{'Cache-Control':'no-store'}});
   return maintenanceResponse();
  }
  if(live?.id==='v28'){
   return game.fetch(request,{...env,ISLA_PUBLIC:live,GLOBAL:publicRooms(env.GLOBAL),LASER_ROOMS:publicRooms(env.LASER_ROOMS)});
  }
 }
 return game.fetch(request,env);
}};


