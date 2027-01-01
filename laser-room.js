import '../public/laser-shared.js';
const L=globalThis.IslaLaser;
const send=(ws,data)=>{try{ws.send(JSON.stringify(data));}catch{}};
const validAngle=(yaw,pitch)=>Number.isFinite(yaw)&&Math.abs(yaw)<1e6&&Number.isFinite(pitch)&&Math.abs(pitch)<=1.3;
// The ordinary room supplies collisions, vehicle abilities, chat and synchronized destruction.
export function createLaserRoom(Base,{world,createV24,models}){return class LaserRoom extends Base {
 constructor(ctx,env){super(ctx,env);this.match={mapId:'islands',mode:'laser',range:0,immunity:true,phase:'lobby',duration:5,host:'',code:'',id:'',startAt:0,endAt:0,results:[],score:{red:0,blue:0}};this.banned=[];this.payouts=[];this.finishing=null;ctx.blockConcurrencyWhile(async()=>{const saved=await ctx.storage.get('match-v26');if(saved){this.match=saved.match;if(this.match.mapId&&!this.match.communityMap&&this.mapId!==this.match.mapId)this.configureMap(this.match.mapId);this.banned=saved.banned||[];this.payouts=saved.payouts||[];if(saved.revision!==this.laserRules.revision){this.match={...this.match,phase:'lobby',host:'',startAt:0,endAt:0,results:[],score:{red:0,blue:0}};for(const p of this.players.values())if(p.ws){send(p.ws,{type:'laserError',message:'The game has been updated. Refresh ISLA and host a new match.'});this.attach(p.ws,null);try{p.ws.close(4009,'Refresh the game');}catch{}}this.players.clear();this.hp.fill(100);this.hits=[];this.nukes=[];}}this.assignHost();if(this.match.phase==='running'||this.match.phase==='countdown'||this.payouts.length)await this.schedule();});}
 configureMap(id){super.configureMap(id);this.laserRules=L;}

 setIt(next,now,source=null){
  const m=this.match,old=m.it;
  if(old)m.times[old]=(m.times[old]||0)+Math.max(0,Math.min(now,m.endAt)-m.since);
  m.since=Math.max(now,m.startAt);m.it=next?.id||null;m.last=source?.id||null;
  if(source){source.tags=(source.tags||0)+1;source.protectedUntil=m.immunity?now+5000:now+500;next.tagged=(next.tagged||0)+1;this.attach(source.ws,source);this.attach(next.ws,next)}
  this.tagFrames=new Map()
 }
 tagTick(now){
  const m=this.match;
  if(m.mode!=='tag'||m.phase!=='running'||now>=m.endAt)return;
  const live=Array.from(this.players.values()).filter(p=>p.ws),p=this.players.get(m.it);
  if(!p?.ws){
    if(live.length){this.setIt(live[Math.floor(Math.random()*live.length)],now);this.announce()}return
  }
  const frame=this.tagFrames||new Map(),prev=q=>{const v=frame.get(q.id),s=q.state;return v&&Math.hypot(v.x-s.x,v.z-s.z,v.y-s.y)<Math.min(50,5+(now-v.at)*.28)?v:s};
  this.tagFrames=new Map(live.map(q=>[q.id,{...q.state,at:now}]));
  if(now<m.since+500||p.state.parked||p.state.water==='sinking'||now-p.lastStateAt>1200)return;
  for(const q of live){
    if(p===q||q.state.water==='sinking'||q.state.parked||now-q.lastStateAt>1200||now<q.protectedUntil)continue;
    let a=p.state,b=q.state,aa=prev(p),bb=prev(q);
    const x=aa.x-bb.x,z=aa.z-bb.z,y=aa.y-bb.y,dx=a.x-b.x-x,dz=a.z-b.z-z,dy=a.y-b.y-y,t=Math.max(0,Math.min(1,-(x*dx+z*dz+y*dy)/(dx**2+dz**2+dy**2||1)));
    const near=m.range>0&&Math.hypot(x+dx*t,z+dz*t,y+dy*t)<=m.range;
    if(!near&&!globalThis.IslaPlayerCollisions.collide(a,b,aa,bb,this.modelFor(a),this.modelFor(b))){if(q.id===m.last)m.last=null;continue}
    if(q.id===m.last&&!m.immunity)continue;
    this.setIt(q,now,p);this.announce();this.ctx.waitUntil?.(this.checkpoint());return
  }
 }
 async finishTag(){
  const m=this.match;this.setIt(null,m.endAt);const rows=[],duration=m.endAt-m.startAt;
  for(const p of this.players.values()){
   const ms=Math.min(duration,m.times[p.id]||0),percent=100*ms/duration;
   const amount=p.ws&&p.activeSeconds>=Math.min(10,m.duration*3)?this.adjustReward(Math.round(6000*m.duration*(1-percent/100))):0;
   rows.push({id:p.id,name:p.name,ms,percent,tags:p.tags||0,aura:amount,connected:!!p.ws});
   if(amount)this.payouts.push({account:p.account,player:p.id,match:m.id,amount})
  }
  m.results=rows.sort((a,b)=>Number(b.connected)-Number(a.connected)||a.ms-b.ms||b.tags-a.tags);m.winner=m.results.find(r=>r.connected)?.id||null;
  await this.checkpoint();this.announce();await this.payRewards()
 }

 adjustReward(amount){return (this.gameChannel||this.playtestRelease)==='v28'?(this.match.allowReward===false?0:Math.floor(amount/2)):amount;}
 async endIfHost(ws){
   if((this.gameChannel||this.playtestRelease)!=='v28'||!['countdown','running'].includes(this.match.phase)||this.playerFor(ws)?.id!==this.match.host)return;
   this.match.phase='ended';this.match.results=[];this.match.endAt=Date.now();this.match.endedReason='Host left. No Aura awarded.';this.match.winner=null;this.announce();await this.checkpoint();
 }
 async create(code,account,settings={}){if(this.match.code)return false;
   if((this.gameChannel||this.playtestRelease)==='v28'&&settings.custom){this.configureCustom(settings.custom);this.laserRules=L;}
   else this.configureMap(settings.mapId);
   if((this.gameChannel||this.playtestRelease)==='v28'){this.match.bannedCars=Array.isArray(settings.bannedCars)?[...new Set(settings.bannedCars.filter(id=>models.has(id)))].slice(0,24):[];this.match.allowReward=!settings.custom||settings.custom.approved;this.match.communityMap=settings.custom?.id||null;}this.mapBound=true;Object.assign(this.match,{mapId:this.mapId,mode:settings.mode==='tag'?'tag':'laser',hostAccount:account.id,code});await this.checkpoint();return true;}
 async information(){return {exists:!!this.match.code,mode:this.match.mode,mapId:this.mapId,communityMap:this.match.communityMap,phase:this.match.phase,count:[...this.players.values()].filter(p=>p.ws).length};}
 roster(){return super.roster().map(row=>{const p=this.players.get(row.id);return {...row,slot:p.teamSlot||0,team:p.team||'red',tags:p.tags||0,tagged:p.tagged||0,shots:p.shots||0,car:p.chosenCar||row.car,upgradeLevel:p.chosenLevel||1,aim:p.aim||{yaw:p.state.yaw,pitch:0},protectedUntil:p.protectedUntil||0};});}
 summary(){return {...this.match,now:Date.now(),players:this.roster()};}
 announce(){this.broadcast({type:'roster',players:this.roster(),host:this.match?.host||null});if(this.match)this.broadcast({type:'laserState',...this.summary()});}
 assignHost(){if(!this.match)return;if(!this.players.get(this.match.host)?.ws){const p=[...this.players.values()].find(p=>p.ws&&p.account===this.match.hostAccount)||[...this.players.values()].find(p=>p.ws);this.match.host=p?.id||'';}}
 async checkpoint(){
  await super.checkpoint();
  if(this.match){
   const data={revision:this.laserRules.revision,match:this.match,banned:this.banned,payouts:this.payouts};
   await this.saveSnapshot('match-v26',data,JSON.stringify(data));
  }
 }
 async schedule(){const now=Date.now(),due=now+(this.match&&['running','countdown'].includes(this.match.phase)?1000:30000);if(this.nextAlarm>now&&this.nextAlarm<=due)return;this.nextAlarm=due;await this.ctx.storage.setAlarm(due);}
 async fetch(request){let account;try{account=JSON.parse(request.headers.get('X-Isla-Account')||'null');}catch{}if(!account?.id)return new Response('Sign in to play a match.',{status:401});if(!this.match.code)return new Response('Room not found.',{status:404});if(this.banned.includes(account.id))return new Response('You were removed from this room.',{status:403});if(this.ctx.getWebSockets().length>=40)return new Response('Room is full.',{status:409});
  const pair=new WebSocketPair(),[client,server]=Object.values(pair),now=Date.now();this.ctx.acceptWebSocket(server);this.meta.set(server,{createdAt:now,rateAt:now,count:0,lastJoin:0,account});this.attach(server,null);await this.schedule();return new Response(null,{status:101,webSocket:client});}
 async join(ws,data){if(data.arenaRevision!==this.laserRules.revision)return send(ws,{type:'error',message:'Refresh ISLA to load V2.6.'});const account=this.meta.get(ws)?.account;if(!account)return send(ws,{type:'error',message:'Sign in to play a match.'});if(this.match.phase==='ended')return send(ws,{type:'error',message:'That round has finished. Ask the host for a new room code.'});const resume=data.type==='resume',reserved=[...this.players.values()].find(p=>p.account===account.id);
  if(['running','countdown'].includes(this.match.phase)&&!(resume&&reserved&&reserved.token===data.token))return send(ws,{type:'error',message:'This match has already started. Join after the round ends.'});
  if(!resume&&reserved)return send(ws,{type:'error',message:'This account is already in the room. Return in the original tab.'});if(!resume&&this.players.size>=this.laserRules.max)return send(ws,{type:'error',message:'This room already has 30 players.'});
  const garage=await this.env.COMMUNITY.getByName('isla-community-v16').internalGarage(account.id);if(this.match.bannedCars?.length&&garage){garage.owned=garage.owned.filter(id=>!this.match.bannedCars.includes(id));}
  if(!garage?.owned.length||garage.starterPending)return send(ws,{type:'error',message:'Choose your starter car before joining.'});
  // Recheck after the account lookup: another player could have started while it was loading.
  if(['running','countdown'].includes(this.match.phase)&&!resume)return send(ws,{type:'error',message:'This match has already started. Join after the round ends.'});
  await super.join(ws,data);const p=this.playerFor(ws);if(!p)return;if(!resume){p.team=[...this.players.values()].filter(q=>q!==p&&q.team==='red').length<=[...this.players.values()].filter(q=>q!==p&&q.team==='blue').length?'red':'blue';p.chosenCar=garage.owned.includes(garage.selected)?garage.selected:garage.owned[0];p.chosenLevel=Math.min(garage.levels?.[p.chosenCar]||1,garage.upgrades?.[p.chosenCar]||1);p.tags=p.tagged=p.shots=p.rewardTags=p.activeSeconds=0;p.protectedUntil=0;p.aim={yaw:p.state.yaw,pitch:0};p.rewardTargets={};p.state.car=p.chosenCar;p.state.upgradeLevel=p.chosenLevel;p.state.color=garage.colors?.[p.chosenCar]||models.get(p.chosenCar).color;}this.assignHost();this.attach(ws,p);send(ws,{type:'laserSelected',car:p.chosenCar,level:p.chosenLevel});this.announce();await this.checkpoint();}
 async select(p,car,level){if(this.match.phase!=='lobby')return;const garage=await this.env.COMMUNITY.getByName('isla-community-v16').internalGarage(p.account);if(this.match.phase!=='lobby'||this.match.bannedCars?.includes(car)||!garage?.owned.includes(car)||!Number.isInteger(level)||level<1||level>(garage.upgrades?.[car]||1))return;p.chosenCar=car;p.chosenLevel=level;p.state.car=car;p.state.upgradeLevel=level;send(p.ws,{type:'laserSelected',car,level});this.attach(p.ws,p);this.announce();}
 async start(p){if(p.id!==this.match.host||this.match.phase!=='lobby')return;const live=[...this.players.values()].filter(q=>q.ws);if(live.length<this.laserRules.min||live.length>this.laserRules.max)return send(p.ws,{type:'laserError',message:'This match needs 2–30 connected players.'});if(this.match.mode!=="tag"&&this.laserRules.teams.some(team=>live.filter(q=>q.team===team).length>15))return send(p.ws,{type:'laserError',message:'Each team can have up to 15 drivers.'});if(this.match.mode!=="tag"&&(!live.some(q=>q.team==='red')||!live.some(q=>q.team==='blue')))return send(p.ws,{type:'laserError',message:'Both teams need at least one player.'});
  this.match={...this.match,id:crypto.randomUUID(),phase:'countdown',startAt:Date.now()+5000,endAt:Date.now()+5000+this.match.duration*60000,results:[],score:{red:0,blue:0}};this.hp.fill(100);this.hits=[];this.nukes=[];this.match.times={};if(this.match.mode==='tag')this.setIt(live[Math.floor(Math.random()*live.length)],this.match.startAt);let slot=0;const slots={red:0,blue:0};for(const q of live){q.tags=q.tagged=q.shots=q.rewardTags=q.activeSeconds=0;q.rewardTargets={};q.protectedUntil=this.match.startAt+((this.gameChannel||this.playtestRelease)==='v28'&&this.match.mode==='tag'&&q.id!==this.match.it?5000:0);q.lastActiveAt=Date.now();q.lastShot=0;q.aim={yaw:q.team==='red'?0:Math.PI,pitch:0};q.teamSlot=slots[q.team]++;Object.assign(q.state,this.world.spawns[slot++%this.world.spawns.length],{vx:0,vy:0,vz:0,speed:0,parked:false,car:q.chosenCar,upgradeLevel:q.chosenLevel});q.collisionUntil=this.match.startAt+1500;this.attach(q.ws,q);send(q.ws,{type:'laserSpawn',state:q.state,hp:this.hp});}this.announce();await this.checkpoint();await this.schedule();}
 updateClock(){const now=Date.now();if(this.match.phase==='countdown'&&now>=this.match.startAt){this.match.phase='running';this.announce();}if(this.match.phase==='running'&&now>=this.match.endAt&&!this.finishing){this.match.phase='ended';this.finishing=this.finish().finally(()=>{this.finishing=null;});}}
 async finish(){if(this.match.mode==="tag")return this.finishTag();const totals=this.match.score,winner=totals.red===totals.blue?null:totals.red>totals.blue?'red':'blue',rows=[];this.match.winner=winner;for(const p of this.players.values()){const amount=this.adjustReward(this.laserRules.reward(p,this.match,winner));rows.push({id:p.id,name:p.name,team:p.team,tags:p.tags||0,tagged:p.tagged||0,shots:p.shots||0,aura:amount});if(amount)this.payouts.push({account:p.account,player:p.id,match:this.match.id,amount});}this.match.results=rows.sort((a,b)=>b.tags-a.tags||a.tagged-b.tagged);await this.checkpoint();this.announce();await this.payRewards();}
 async payRewards(){if(this.paying)return this.paying;this.paying=(async()=>{for(const row of [...this.payouts]){try{const garage=await this.env.COMMUNITY.getByName('isla-community-v16').internalLaserReward(row.account,row.match,row.amount);this.payouts=this.payouts.filter(p=>p!==row);const p=this.players.get(row.player);if(p?.ws)send(p.ws,{type:'laserReward',amount:row.amount,garage});}catch{const p=this.players.get(row.player);if(p?.ws)send(p.ws,{type:'laserError',message:'Your match reward is waiting to sync. It will retry automatically.'});}}await this.checkpoint();})().finally(()=>{this.paying=null;});return this.paying;}
 aim(p,data){if(!validAngle(data.yaw,data.pitch))return;p.aim={yaw:data.yaw,pitch:data.pitch,relative:data.relative===true};}
 shot(p,data){const now=Date.now();if(this.match.phase!=='running'||now<this.match.startAt||now>=this.match.endAt||now<(p.protectedUntil||0)||now-(p.lastShot||0)<this.laserRules.fireCooldown||!validAngle(data.yaw,data.pitch)||p.state.parked||now-p.lastStateAt>1500)return;p.lastShot=now;p.shots=(p.shots||0)+1;this.aim(p,data);const spec=globalThis.IslaV22.spec(models.get(p.state.car),p.state.upgradeLevel),size=spec.size||1,origin=this.laserRules.muzzle(p.state,size,data.yaw,data.pitch,data.relative===true),dir=this.laserRules.aimDirection(p.state,data.yaw,data.pitch,data.relative===true);let end=this.laserRules.range,target=null;
  for(const b of this.world.buildings){if(this.hp[b.id]<=0)continue;const d=L.rayBox(origin,dir,b,end);if(d!==null)end=d;}for(let t=2;t<end;t+=2){const h=globalThis.IslaV20.gridHeight(this.world.ground,origin.x+dir.x*t,origin.z+dir.z*t);if(origin.y+dir.y*t<h-.45){end=t;break}}
  for(const q of this.players.values()){if(q===p||!q.ws||q.team===p.team||now<(q.protectedUntil||0)||now-q.lastStateAt>2500)continue;const sz=globalThis.IslaV22.spec(models.get(q.state.car),q.state.upgradeLevel).size||1;for(const spot of this.laserRules.spots(q.state,sz,q.aim)){const d=this.laserRules.rayBox(origin,dir,spot,end);if(d!==null){end=d;target=q;}}}
  if(target){target.protectedUntil=now+this.laserRules.hitCooldown;target.tagged=(target.tagged||0)+1;p.tags=(p.tags||0)+1;this.match.score[p.team]++;p.rewardTargets??={};if(now-(p.rewardTargets[target.account]||0)>=15000){p.rewardTags=(p.rewardTags||0)+1;p.rewardTargets[target.account]=now;}this.attach(target.ws,target);this.announce();}
  this.attach(p.ws,p);this.broadcast({type:'laserBeam',shotId:Number.isSafeInteger(data.shotId)?data.shotId:0,actor:p.id,aim:p.aim,team:p.team,target:target?.id||null,origin,end:{x:origin.x+dir.x*end,y:origin.y+dir.y*end,z:origin.z+dir.z*end},protectedUntil:target?.protectedUntil||0});}
 frame(){this.updateClock();this.tagTick(Date.now());super.frame();if(this.match.mode==="tag")return;const now=Date.now();if(this.match.phase==='running'&&now-(this.lastAimFrame||0)>150){this.lastAimFrame=now;this.broadcast({type:'laserAimFrame',players:[...this.players.values()].filter(p=>p.ws).map(p=>({id:p.id,aim:p.aim}))});}}
 async webSocketMessage(ws,raw){
  if(this.closingForMaintenance?.has(ws)||(Date.now()>=this.nextStatusAt&&await this.checkMaintenance()))return;
  let data;try{data=JSON.parse(raw);}catch{return super.webSocketMessage(ws,raw);}if(typeof raw!=='string'||raw.length>8192)return super.webSocketMessage(ws,raw);const p=this.playerFor(ws);if(!p)return super.webSocketMessage(ws,raw);this.updateClock();
  if(data.type?.startsWith('laser')){const meta=this.meta.get(ws),now=Date.now();if(now-(meta.laserRateAt||0)>1000){meta.laserRateAt=now;meta.laserCount=0;}if((meta.laserCount=(meta.laserCount||0)+1)>35)return;
   if(this.match.mode==='tag'&&['laserAim','laserFire'].includes(data.type))return;if(data.type==='laserAim')this.aim(p,data);else if(data.type==='laserFire')this.shot(p,data);else if(data.type==='laserCar')await this.select(p,data.car,data.level);else if(data.type==='laserStart')await this.start(p);else if(data.type==='laserSettings'&&p.id===this.match.host&&this.match.phase==='lobby'){if(this.match.mode==='tag'){if([0,5,10,20,30].includes(data.range))this.match.range=data.range;if(typeof data.immunity==='boolean')this.match.immunity=data.immunity;}if(Number.isInteger(data.duration)&&data.duration>=1&&data.duration<=30)this.match.duration=data.duration;if(this.match.mode!=='tag'&&data.randomize){const list=[...this.players.values()].filter(q=>q.ws).sort(()=>Math.random()-.5);list.forEach((q,i)=>q.team=i%2?'blue':'red');}if(this.match.mode!=="tag"&&data.player&&this.laserRules.teams.includes(data.team)){const q=this.players.get(data.player);if(q){if(q.team!==data.team&&[...this.players.values()].filter(v=>v.team===data.team).length>=15)return send(p.ws,{type:'laserError',message:'That team already has 15 drivers.'});q.team=data.team;}}this.announce();await this.checkpoint();}else if(data.type==='laserKick'&&p.id===this.match.host&&data.player!==p.id){const q=this.players.get(data.player);if(q){this.banned.push(q.account);send(q.ws,{type:'laserKicked'});this.players.delete(q.id);if(q.ws){this.attach(q.ws,null);this.meta.delete(q.ws);q.ws.close(4003,'Removed by host');}this.announce();await this.checkpoint();}}return;}
  if(data.type==='aura')return;
  if(data.type==='state'){if(data.state?.car!==p.chosenCar||globalThis.IslaV22.level(data.state?.upgradeLevel)!==p.chosenLevel)return;if(this.match.phase!=='running'){data.state={...p.state,parked:true,vx:0,vy:0,vz:0,speed:0};raw=JSON.stringify(data);}else{const now=Date.now(),elapsed=Math.min(.25,(now-(p.lastActiveAt||now))/1000);if(!data.state.parked&&(Math.hypot(data.state.vx||0,data.state.vz||0)>.5||now-(p.lastShot||0)<2000))p.activeSeconds=(p.activeSeconds||0)+Math.max(0,elapsed);p.lastActiveAt=now;}}
  else if(!['leave','ping','chat'].includes(data.type)&&this.match.phase!=='running')return;
  if(data.type==='leave')await this.endIfHost(ws);await super.webSocketMessage(ws,raw);if(data.type==='leave'){this.assignHost();this.announce();await this.checkpoint();}}
 async disconnect(ws){await this.endIfHost(ws);await super.disconnect(ws);this.assignHost();this.announce();await this.checkpoint();}
 async alarm(){this.nextAlarm=0;this.updateClock();if(this.finishing)await this.finishing;if(this.payouts.length)await this.payRewards();await super.alarm();if(['countdown','running'].includes(this.match.phase)||this.payouts.length){this.announce();await this.schedule();}}
};}
