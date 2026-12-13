/* Real GlobalRoom + LaserRoom handlers. Only Cloudflare storage, sockets and RPC transport are fixtures. */
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild'),crypto=require('node:crypto');
const root=fs.existsSync(path.join(__dirname,'worker.js'))?__dirname:path.resolve(__dirname,'..');let LaserRoom,GlobalRoom,realNow,now=1000000;
before(async()=>{const output=path.join(root,'build/laser-handler-test.cjs');await esbuild.build({entryPoints:[path.join(root,'src/worker.js')],outfile:output,bundle:true,format:'cjs',platform:'node',target:'es2022',plugins:[{name:'durable-object-test-base',setup(build){build.onResolve({filter:/^cloudflare:workers$/},()=>({path:'base',namespace:'test-base'}));build.onLoad({filter:/.*/,namespace:'test-base'},()=>({contents:'export class DurableObject { constructor(ctx,env){ this.ctx=ctx; this.env=env; } }',loader:'js'}));}}]});LaserRoom=require(output).LaserRoom;GlobalRoom=require(output).GlobalRoom;realNow=Date.now;Date.now=()=>now;});after(()=>{Date.now=realNow;});
function fixture(globalMode=false){const storage=new Map(),sockets=[],ready=[],garages=new Map(),credits=new Map(),records=[];let due=0;const ctx={blockConcurrencyWhile:fn=>ready.push(fn()),getWebSockets:()=>sockets.filter(s=>!s.closed),acceptWebSocket:ws=>sockets.push(ws),storage:{get:async k=>storage.get(k),put:async(k,v)=>storage.set(k,structuredClone(v)),getAlarm:async()=>due,setAlarm:async t=>due=t}};const env={COMMUNITY:{getByName:()=>({internalGarage:async id=>structuredClone(garages.get(id)),internalLaserReward:async(id,match,amount)=>{const key=id+':'+match;if(!credits.has(key)){credits.set(key,amount);const g=garages.get(id);g.balance+=amount;g.earned+=amount;}return structuredClone(garages.get(id));}})}};const room=globalMode?new GlobalRoom(ctx,env):new LaserRoom(ctx,env);
 function socket(account){const ws={account,sent:[],closed:false,attachment:null,send(data){this.sent.push(JSON.parse(data));},serializeAttachment(data){this.attachment=structuredClone(data);},deserializeAttachment(){return this.attachment;},close(){this.closed=true;}};sockets.push(ws);room.meta.set(ws,{createdAt:now,rateAt:now,count:0,lastJoin:0,account:{id:account,username:account}});return ws;}
 async function join(name){garages.set(name,{balance:0,earned:0,owned:['classic','nuker','ultra','f1','transfer','secondchance','grappler'],selected:'classic',starterPending:false,upgrades:{nuker:3,ultra:3,f1:3},levels:{},colors:{}});const ws=socket(name);await room.webSocketMessage(ws,JSON.stringify({type:'join',arenaRevision:2600,v:globalThis.IslaRules?.protocol||require(path.join(root,'public/player-rules.js')).protocol,name}));return ws;}
 const send=(ws,msg)=>room.webSocketMessage(ws,JSON.stringify(msg)),player=ws=>room.playerFor(ws),state=(ws,extra={})=>({...player(ws).state,...extra});return {room,storage,credits,garages,ctx,env,ready:()=>Promise.all(ready),join,socket,send,player,state,advance:ms=>{now+=ms;}};}
test('actual room handlers run a four-player match, synchronize abilities, validate tags and persist rewards',async()=>{const f=fixture();await f.ready();await f.room.create('REAL2500',{id:'Laser_One'});const ws=[];for(const name of ['Laser_One','Laser_Two','Laser_Three','Laser_Four']){const s=await f.join(name);assert(s.sent.some(m=>m.type==='welcome'),JSON.stringify(s.sent));ws.push(s);}const host=ws[0],one=f.player(host),two=f.player(ws[1]);assert.equal(f.room.players.size,4);assert.equal(f.room.match.host,one.id);
 await f.send(ws[2],{type:'laserCar',car:'nuker',level:3});await f.send(ws[3],{type:'laserCar',car:'ultra',level:3});assert.equal(f.player(ws[2]).chosenCar,'nuker');await f.send(host,{type:'laserSettings',duration:1});await f.send(host,{type:'laserStart'});assert.equal(f.room.match.phase,'countdown');assert.equal(host.sent.filter(m=>m.type==='laserSpawn').length,1);assert.notEqual(f.player(ws[2]).state.x,one.state.x);f.advance(5001);await f.room.alarm();assert.equal(f.room.match.phase,'running');const late=await f.join('Laser_Late');assert(late.sent.some(m=>m.type==='error'&&/already started/.test(m.message)));assert.equal(f.room.players.size,4);
 // Teleport-like position changes must remain possible: all car abilities are allowed.
 await f.send(host,{type:'state',state:f.state(host,{x:0,y:512.3,z:-186,yaw:0,vx:0,vy:0,vz:0,speed:0,parked:false})});await f.send(ws[1],{type:'state',state:f.state(ws[1],{x:0,y:512.3,z:-174,yaw:Math.PI,vx:0,vy:0,vz:0,speed:0,parked:false})});assert.equal(one.state.x,0);assert.equal(two.state.z,-174);
 const L=globalThis.IslaLaser,pad=L.spots(two.state,1)[2],gun=L.fittings(one.state).gun;await f.send(host,{type:'laserFire',yaw:0,pitch:Math.atan2(pad.y+pad.h/2-one.state.y-gun.y,pad.z-one.state.z-gun.z)});assert.equal(one.tags,1);assert.equal(two.tagged,1);const protectedUntil=two.protectedUntil;assert.equal(protectedUntil,now+5000);await f.send(ws[1],{type:'laserFire',yaw:Math.PI,pitch:0});assert.equal(two.shots,0);f.advance(120);await f.send(ws[1],{type:'state',state:f.state(ws[1],{x:8,vx:10,speed:10})});assert.equal(two.state.x,8,'tagged players keep driving');assert.equal(two.protectedUntil,protectedUntil,'movement/rewind cannot erase cooldown');
 // Actual Ultra RPC and existing GlobalRoom propagation remain active in this mode.
 f.advance(120);await f.send(ws[3],{type:'state',state:f.state(ws[3],{x:150,y:512.3,z:180,vx:2,vz:0,speed:2,parked:false})});await f.send(ws[3],{type:'rocket',action:'start'});assert(f.player(ws[3]).rocket.until>now);assert(ws[3].sent.some(m=>m.type==='rocket'&&m.rocket.left>0));
 // Nuker remains usable; its original shared launch implementation is exercised.
 const nuker=f.player(ws[2]);f.advance(120);await f.send(ws[2],{type:'state',state:f.state(ws[2],{x:150,y:512.3,z:-180,vx:2,vz:0,speed:2,parked:false,manualNukes:true})});nuker.nukeCharge=5000;await f.send(ws[2],{type:'nuke'});assert(f.room.nukes.length>0);assert(host.sent.some(m=>m.type==='nukeLaunch'));
 // A different car cannot be supplied through normal movement messages during a match.
 f.advance(120);await f.send(host,{type:'state',state:f.state(host,{car:'f1',upgradeLevel:3})});assert.equal(one.state.car,'classic');
 for(let i=0;i<90;i++){f.advance(250);await f.send(host,{type:'state',state:f.state(host,{x:40+i*.3,z:-186,y:512.3,vx:2,vz:0,speed:2,parked:false})});}assert(one.activeSeconds>=20);
 const oldHost=one.id;await f.send(host,{type:'leave'});assert(!f.room.players.has(oldHost));assert.equal(f.room.players.size,3);assert(f.room.match.host&&f.room.match.host!==oldHost);assert.equal(f.room.match.phase,'running');
 // Remaining players can finish even below the starting minimum.
 const survivor=f.player(ws[1]);survivor.activeSeconds=25;survivor.rewardTags=2;survivor.tags=2;f.room.match.score[survivor.team]=2;f.advance(70000);await f.room.alarm();assert.equal(f.room.match.phase,'ended');assert.equal(f.room.match.results.length,3);assert(f.credits.size>=1);const prior=[...f.credits.values()].reduce((a,b)=>a+b,0);await f.room.alarm();assert.equal([...f.credits.values()].reduce((a,b)=>a+b,0),prior);assert.equal(f.room.payouts.length,0);assert.equal(f.storage.get('match-v26').match.phase,'ended');
});
test('reward retry is durable and idempotent if the account service temporarily fails',async()=>{const f=fixture();await f.ready();await f.room.create('RETRY250',{id:'Laser_One'});const ws=[];for(const n of ['Laser_One','Laser_Two','Laser_Three','Laser_Four'])ws.push(await f.join(n));await f.room.start(f.player(ws[0]));f.player(ws[0]).activeSeconds=30;f.player(ws[0]).rewardTags=2;const real=f.env.COMMUNITY.getByName;f.env.COMMUNITY.getByName=()=>({internalLaserReward:async()=>{throw Error('Temporary failure');}});f.advance(400000);await f.room.alarm();assert.equal(f.room.payouts.length,1);assert.equal(f.storage.get('match-v26').payouts.length,1);f.env.COMMUNITY.getByName=real;await f.room.alarm();assert.equal(f.credits.size,1);assert.equal(f.room.payouts.length,0);await f.room.alarm();assert.equal(f.credits.size,1);});

test('two real players start a round; one player or stale Arena clients cannot',async()=>{const f=fixture();await f.ready();await f.room.create('DUEL2510',{id:'Duel_One'});const one=await f.join('Duel_One');await f.room.start(f.player(one));assert.equal(f.room.match.phase,'lobby');const stale=f.socket('Old_Client');await f.send(stale,{type:'join',v:require(path.join(root,'public/player-rules.js')).protocol,name:'Old_Client'});assert(stale.sent.some(m=>m.type==='error'&&/Refresh/.test(m.message)));assert.equal(f.room.players.size,1);const two=await f.join('Duel_Two');assert.notEqual(f.player(one).team,f.player(two).team);await f.room.start(f.player(one));assert.equal(f.room.match.phase,'countdown');f.advance(5001);await f.room.alarm();assert.equal(f.room.match.phase,'running');});


test('Tag settings, chase, sink, protection, clock, rewards and late joins',async()=>{
 const f=fixture();await f.ready();await f.room.create('TEST2600',{id:'First_26'},{mapId:'inferno',mode:'tag'});
 const a=await f.join('First_26'),b=await f.join('Other_26');
 assert.equal(f.room.mapId,'inferno');assert.equal((await f.room.information()).mode,'tag');
 await f.send(b,{type:'laserSettings',range:30});assert.equal(f.room.match.range,0);
 await f.send(a,{type:'laserSettings',range:10,immunity:true});assert.equal(f.room.match.range,10);
 await f.send(a,{type:'laserStart'});f.advance(5050);await f.room.alarm();
 const m=f.room.match,p=f.room.players.get(m.it),q=p===f.player(a)?f.player(b):f.player(a);
 assert(p&&q);assert.equal(m.phase,'running');
 const late=await f.join('Late_26');assert(late.sent.some(v=>v.type==='error'));
 function advance(dt){f.advance(dt);p.lastStateAt=q.lastStateAt=now;f.room.tagTick(now)}
 Object.assign(p.state,{x:0,y:100,z:0,water:'sinking',parked:false});Object.assign(q.state,{x:9,y:100,z:0,water:'dry',parked:false});
 advance(1000);assert.equal(m.it,p.id);
 p.state.water='dry';advance(1000);assert.equal(m.it,q.id);assert.equal(p.tags,1);
 advance(4000);assert.equal(m.it,q.id);advance(1100);assert.equal(m.it,p.id);
 p.activeSeconds=q.activeSeconds=180;f.advance(300000);await f.room.alarm();
 assert.equal(m.phase,'ended');assert.equal(m.winner,q.id);assert.equal(m.results.length,2);assert.equal(m.results[0].aura+m.results[1].aura,30000);assert.equal(f.credits.size,2);
 const paid=[...f.credits.values()];await f.room.alarm();assert.deepEqual([...f.credits.values()],paid)
});
test('contact-only Tag uses car footprints and stays on one player until separated',async()=>{
 const f=fixture();await f.ready();await f.room.create('DUEL2600',{id:'Host_26'},{mapId:'city',mode:'tag'});
 const a=await f.join('Host_26'),b=await f.join('Guest_26');await f.send(a,{type:'laserSettings',immunity:false});await f.send(a,{type:'laserStart'});f.advance(6000);await f.room.alarm();
 const m=f.room.match,p=f.room.players.get(m.it),q=p===f.player(a)?f.player(b):f.player(a);
 for(const r of [p,q]){r.lastStateAt=now;Object.assign(r.state,{x:0,z:0,y:100,yaw:0,water:'dry',parked:false})}
 q.state.x=4;f.room.tagTick(now);assert.equal(m.it,p.id);q.state.x=1;f.room.tagTick(now+80);assert.equal(m.it,q.id);f.room.tagTick(now+800);assert.equal(m.it,q.id);
});
test('laser matches use normal car models and real destructible map buildings',async()=>{
 for(const mapId of ['islands','city','peaks','playplace','fern','harbor','inferno']){
  const f=fixture();await f.ready();await f.room.create('REAL2600',{id:'Host_26'},{mapId,mode:'laser'});
  const r=f.room;assert.equal(r.mapId,mapId);assert(r.world.spawns.length>=30);assert.equal(r.modelFor({car:'classic',upgradeLevel:1}).size||1,1);
  const b=r.world.buildings[0];if(b){assert(!b.indestructible);r.nukes=[{at:0,actor:'one',shot:{target:{x:b.x,y:b.y+1,z:b.z}}}];r.detonateNukes(now);assert.equal(r.hp[b.id],0)}
 }
});





test('Ordinary global buildings still take blast damage',()=>{const b={id:0,x:0,y:0,z:0,w:10,d:10,h:10},room={personal:new Map(),players:new Map([['one',{id:'one'}]]),damageFor:GlobalRoom.prototype.damageFor,nukes:[{at:0,actor:'one',shot:{target:{x:0,y:1,z:0}}}],world:{buildings:[b]},hp:[100],hits:[],traffic:[],broadcast(){}};assert(GlobalRoom.prototype.detonateNukes.call(room,now));assert.equal(room.hp[0],100);assert.equal(room.personal.get('one').hp[0],0);});

test('global roster and movement frames expose public identity without authentication secrets',()=>{
 const players=new Map([['one',{id:'one',name:'Account_Name',account:'public-account-id',guest:false,ws:{},token:'private-resume-token',score:2,state:{car:'classic',color:'#123456'}}],['two',{id:'two',name:'Account_Name',guest:true,account:null,ws:{},token:'other-private-token',score:0,state:{car:'classic',color:'#abcdef'}}]]);
 const roster=GlobalRoom.prototype.roster.call({players});assert.equal(roster[0].accountId,'public-account-id');assert.equal(roster[1].accountId,null);assert(!JSON.stringify(roster).includes('private'));assert.equal(roster[0].name,'Account_Name');
 let message;const room={players,lastFrame:0,lastTick:Date.now(),traffic:[],props:[],world:{buildings:[]},hp:[],v24:{snapshot:()=>({})},collidePlayers(){},rocketState:()=>null,modelFor:()=>({}),broadcast:m=>message=m};GlobalRoom.prototype.frame.call(room);assert.equal(message.type,'frame');assert.equal(message.players[0].accountId,roster[0].accountId);assert.equal(message.players[1].accountId,null);assert(!JSON.stringify(message).includes('private'));
});
test('Playtester rooms keep their separate account storage after hibernation',async()=>{
 const f=fixture();await f.ready();const names=[],original=f.env.COMMUNITY.getByName;f.env.COMMUNITY.getByName=name=>{names.push(name);return original(name);};await f.room.preparePlaytest('v26-raw1');assert.equal(f.storage.get('playtest-channel'),'v26-raw1');await f.room.env.COMMUNITY.getByName('isla-community-v16').internalGarage('nobody');assert.equal(names.at(-1),'isla-playtest-v26-raw1');
 const restored=new LaserRoom(f.ctx,f.env);await f.ready();await restored.env.COMMUNITY.getByName('isla-community-v16').internalGarage('nobody');assert.equal(names.at(-1),'isla-playtest-v26-raw1');assert.equal(restored.playtestRelease,'v26-raw1');await assert.rejects(()=>restored.preparePlaytest('another-build'));await assert.rejects(()=>restored.preparePlaytest('../invalid'));assert.equal(f.storage.get('playtest-channel'),'v26-raw1');
});

test('V2.65 personal damage and rebuild stay local across reconnects, including traffic and trees',async()=>{
 const f=fixture(true);await f.ready();
 const a=await f.join('PrivateOne'),b=await f.join('PrivateTwo'),r=f.room,first=f.player(a),second=f.player(b);
 assert(first&&second);
 const house=r.world.buildings.find(q=>!q.indestructible),tree=r.world.trees[0],t=r.traffic[0];
 for(const [socket,p] of [[a,first],[b,second]]){
  f.advance(1000);Object.assign(p.state,{car:'beast',x:house.x,y:house.y,z:house.z,vx:20,vz:0});
  await f.send(socket,{type:'hit',id:house.id,speed:20});
  assert.equal(r.damageFor(p).hp[house.id],0);
  if(p===first)assert(!b.sent.some(m=>m.type==='building'));
 }
 Object.assign(first.state,{x:tree.x,y:tree.y,z:tree.z});await f.send(a,{type:'treeHit',id:0,dx:0,dz:-1});
 Object.assign(first.state,{x:t.x,y:t.y,z:t.z,vx:t.vx+12,vz:t.vz});await f.send(a,{type:'trafficHit',id:0,nx:-1,nz:0,speed:12});
 assert.equal(r.damageFor(first).fallenTrees.length,1);assert.equal(r.damageFor(first).wrecks.length,1);
 assert(!t.wrecked);assert(!b.sent.some(m=>['treeDown','personalWreck'].includes(m.type)));
 const restored=new GlobalRoom(f.ctx,f.env);await f.ready();assert.equal(restored.damageFor(first).hp[house.id],0);
 assert.equal(restored.damageFor(first).wrecks.length,1);
 await restored.webSocketMessage(a,JSON.stringify({type:'rebuildPersonal'}));assert(a.sent.some(m=>m.type==='personalReset'));
 assert.equal(restored.damageFor(first).wrecks.length,0);assert.equal(restored.damageFor(first).fallenTrees.length,0);assert.equal(restored.damageFor(first).hp[house.id],undefined);assert.equal(restored.damageFor(second).hp[house.id],0);
 assert(!b.sent.some(m=>m.type==='personalReset'));
});
test('Tag and Laser Tag share the room damage state and reject a personal reset',async()=>{
 for(const mode of ['tag','laser']){
  const f=fixture();await f.ready();const r=f.room;await r.create('TWO25000',{id:'HostDriver'});r.match.mode=mode;
  const a=await f.join('HostDriver'),b=await f.join('DriverTwo');assert(f.player(a)&&f.player(b));assert.equal(r.damageFor(f.player(a)),r.damageFor(f.player(b)));
  r.hp[0]=13;await f.send(a,{type:'rebuildPersonal'});assert.equal(r.hp[0],13);assert(!a.sent.some(m=>m.type==='personalReset'));
 }
});
