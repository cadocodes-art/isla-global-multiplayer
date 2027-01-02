import './race29.js';
import './v28-models.js';
const R=globalThis.IslaRace29,M=globalThis.IslaV28Models;
export const enabled29=h=>h.playtestRelease==='v28'||(h.publicRelease?.id==='v28'&&Number(h.publicRelease.version)>=2.9);
function install(h){
 if(!h.raceTable29){h.db.exec('CREATE TABLE IF NOT EXISTS race29_wins(account TEXT PRIMARY KEY, wins INTEGER NOT NULL)');h.raceTable29=true}
}
export function wins29(h,id){install(h);return h.one('SELECT wins FROM race29_wins WHERE account=?',id)?.wins||0}
const fleet={"classic":{"engine":1.0,"grip":1.0,"offroad":1.0,"boostMax":53.0,"thrust":8.0,"boostKph":187.0,"id":"classic"},"rally":{"engine":1.16,"grip":1.06,"offroad":1.35,"boostMax":59.0,"thrust":9.0,"boostKph":208.0,"id":"rally"},"gt":{"engine":1.4,"grip":1.14,"offroad":0.98,"boostMax":66.0,"thrust":11.0,"boostKph":233.0,"id":"gt"},"truck":{"size":1.5,"mass":2.0,"engine":1.2,"grip":0.94,"offroad":1.1,"boostMax":49.0,"thrust":12.0,"boostKph":154.0,"id":"truck"},"solstice":{"engine":1.8,"grip":1.2,"offroad":0.9,"boostMax":75.0,"thrust":14.0,"boostKph":264.0,"id":"solstice"},"moonlight":{"size":0.8,"engine":1.95,"grip":1.23,"offroad":0.9,"boostMax":83.0,"thrust":22.0,"boostKph":285.0,"id":"moonlight"},"nuker":{"size":1.2,"engine":1.9,"grip":1.13,"offroad":1.05,"boostMax":79.0,"thrust":22.0,"boostKph":270.0,"id":"nuker"},"plane":{"engine":1.5,"grip":1.12,"offroad":0.95,"boostMax":71.0,"thrust":20.0,"boostKph":240.0,"id":"plane","airBoostLimit":80.55555555555556},"firetruck":{"size":1.4,"mass":1.8,"engine":1.25,"grip":1.05,"offroad":1.0,"boostMax":64.0,"thrust":28.0,"boostKph":202.0,"id":"firetruck"},"stick":{"engine":1.85,"grip":1.35,"offroad":1.15,"boostMax":79.0,"thrust":22.0,"boostKph":270.0,"id":"stick"},"beast":{"size":1.65,"mass":3.0,"engine":1.7,"grip":1.15,"offroad":1.25,"boostMax":74.0,"thrust":75.0,"boostKph":240.0,"id":"beast"},"waterskidder":{"engine":1.9,"grip":1.25,"offroad":1.1,"boostMax":84.0,"thrust":28.0,"boostKph":273.0,"id":"waterskidder"},"micro":{"size":0.4,"engine":3.8,"grip":1.65,"offroad":1.4,"boostMax":81.0,"thrust":30.0,"boostKph":261.0,"id":"micro"},"vespera":{"engine":2.7,"grip":1.48,"offroad":1.05,"boostMax":99.0,"thrust":32.0,"boostKph":322.0,"id":"vespera"},"cruiser":{"engine":1.3,"grip":1.12,"offroad":1.12,"boostMax":65.0,"thrust":20.0,"boostKph":214.0,"id":"cruiser"},"launcher":{"size":1.65,"mass":2.6,"engine":2.6,"grip":1.3,"offroad":1.35,"boostMax":78.0,"thrust":80.0,"boostKph":250.0,"id":"launcher","launcher":true},"ultra":{"size":1.1,"engine":1.7,"grip":1.55,"offroad":1.1,"boostMax":70.0,"thrust":26.0,"boostKph":230.0,"id":"ultra"},"hover":{"engine":2.1,"grip":1.3,"offroad":1.25,"boostMax":85.0,"thrust":27.0,"boostKph":278.0,"id":"hover"}};
for(const m of [...M.extraCars,M.flappy])fleet[m.id]=m;
export function options29(g,x){
 if(!Object.hasOwn(fleet,x.car)||!g.owned?.includes(x.car))throw Error('Choose a car you own.');
 if(![1,2,3].includes(x.level)||x.level>(g.upgrades?.[x.car]||1))throw Error('Choose an unlocked upgrade level.');
 return {car:x.car,level:x.level,laps:[1,2,3].includes(x.laps)?x.laps:1,abilities:x.abilities!==false,collisions:x.collisions!==false}
}
export function settle29(h,room,cancelled){
 install(h);
 return h.ctx.storage.transactionSync(()=>room.drivers.slice().sort(R.rank).map((p,i)=>{
  const place=p.finish&&!cancelled?i+1:null,amount=place?R.prize(place,room.drivers.length):0;
  if(amount){
   const a=h.one('SELECT garage FROM accounts WHERE id=? AND verified=1',p.id),key='race29:'+room.id+':'+p.id;
   if(a&&!h.one('SELECT 1 FROM account_grants WHERE id=?',key)){
    const g=JSON.parse(a.garage);
    for(const k of ['earned','balance'])g[k]=Math.min(1e12,(g[k]||0)+amount);
    h.db.exec('UPDATE accounts SET garage=? WHERE id=?',JSON.stringify(g),p.id);
    h.db.exec('INSERT INTO account_grants VALUES(?,?,?,?)',key,p.id,amount,Date.now());
    if(place===1)h.db.exec('INSERT INTO race29_wins VALUES(?,1) ON CONFLICT(account) DO UPDATE SET wins=wins+1',p.id);
   }
  }
  return {name:p.name,id:p.id,place,time:p.finish,deaths:p.deaths,amount}
 }))
}
const send=(ws,event)=>{try{ws.send(JSON.stringify(event))}catch{}};
const all=(room,event)=>{for(const u of room.users.values())send(u.ws,event)};
const roster=r=>r.drivers?.map(({id,name,i})=>({id,name,i}))||Array.from(r.users.values(),({id,name})=>({id,name}));
function lobby(r){all(r,{type:'lobby',code:r.code,host:r.host,players:roster(r),opts:r.opts})}
function begin(r){return {type:'start',players:roster(r),opts:r.opts,host:r.host,code:r.code}}
function end(h,r,reason=''){
 if(r.closed)return;r.closed=true;
 clearInterval(r.loop);clearTimeout(r.idle);h.rooms29.delete(r.code);
 try{
  const rows=r.drivers?settle29(h,r,!!reason):[];
  all(r,{type:'results',reason,rows})
 }catch(e){console.error('race29',e.message);all(r,{type:'error',message:'Race results could not be saved.'})}
 for(const u of r.users.values()){try{u.ws.close(1000,'Round ended')}catch{}}
}
const round=x=>Math.round(x*1000)/1000;
function state(r){return {type:'tick',t:round(r.time),limit:r.deadline,players:r.drivers.map(p=>[
 round(p.s),round(p.x),round(p.y),round(p.v),round(p.angle),p.cp,p.deaths,round(p.dead),round(p.ghost),round(p.nitro),+p.boost,p.finish||0,+!!p.left,p.warn||0,round(p.cd),round(p.active),round(p.fuel),round(p.pad),p.flaps,+p.rubber,+!!p.rewinding
])}}
function tick(h,r){
 const now=Date.now(),target=Math.min(r.deadline,(now-r.start)/1000);
 if(r.closed)return;
 if(h.playtestRelease&&h.env.COMMUNITY&&now-(r.lastCheck||0)>15000){
  r.lastCheck=now;
  h.env.COMMUNITY.getByName('isla-community-v16').internalMaintenance().then(active=>{if(active)end(h,r,'Maintenance')}).catch(()=>{});
 }
 if(h.maintenance)return end(h,r,'Maintenance');
 if(target<=0)r.time=target;
 else{
  r.time=Math.max(0,r.time);
  for(let i=0;i<24&&r.time+R.step<=target+.000001;i++){
   r.time+=R.step;
   for(const p of r.drivers)if(now-(p.updated||0)>1200)p.input={};
   R.advance(r.drivers,r.spec,r.opts,r.time);
   for(const p of r.drivers)if(p.finish)r.deadline=Math.min(r.deadline,p.finish+30);
   if(r.time>=r.deadline)break
  }
  if(r.drivers.every(p=>p.finish||p.left)||r.time>=r.deadline-.025||now>r.start+1000*r.deadline+2000)return end(h,r);
 }
 all(r,state(r));
}
function start(h,r){
 if(r.drivers||r.users.size<2)throw Error('At least two drivers are required.');
 const g=JSON.parse(h.one('SELECT garage FROM accounts WHERE id=?',r.host).garage);
 options29(g,r.opts);
 r.spec=M.spec(fleet[r.opts.car],r.opts.level);
 const users=Array.from(r.users.values());
 for(let i=users.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[users[i],users[j]]=[users[j],users[i]]}
 r.drivers=users.map((u,i)=>u.p=R.racer(u.id,u.name,i));
 clearTimeout(r.idle);r.deadline=300*r.opts.laps;r.start=Date.now()+5500;r.time=-5.5;
 all(r,begin(r));all(r,state(r));
 r.loop=setInterval(()=>{try{tick(h,r)}catch(e){console.error('race29 tick',e.message);end(h,r,'Race interrupted')}},50);
}
export function connect29(h,request,a){
 if(!enabled29(h))return new Response('Unavailable',{status:404});
 if(request.method!=='GET'||request.headers.get('Origin')!==new URL(request.url).origin||request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('Unavailable',{status:403});
 h.rooms29??=new Map();
 const pair=new WebSocketPair(),ws=pair[1],u={ws,id:a.id,name:a.username};ws.accept();
 let r,perSec=0,last=0,gone=false;
 const timeout=setTimeout(()=>{if(!r)ws.close(1000,'Room timeout')},12000);
 function leave(){
  if(gone)return;gone=true;clearTimeout(timeout);
  if(!r||r.closed||r.users.get(a.id)!==u)return;
  r.users.delete(a.id);
  if(!r.drivers){if(r.host===a.id)return end(h,r,'Host left');lobby(r);return}
  if(u.p&&!u.p.finish){u.p.left=true;u.p.input={}}
  if(!r.users.size||r.drivers.every(p=>p.left||p.finish))end(h,r)
 }
 ws.addEventListener('close',leave);ws.addEventListener('error',leave);
 ws.addEventListener('message',e=>{
  if(gone||r?.closed)return;
  const now=Date.now();if(now-last>=1000){last=now;perSec=0}
  if(typeof e.data!=='string'||e.data.length>640||++perSec>55){leave();ws.close(1008,'Input limit');return}
  try{
   const x=JSON.parse(e.data);if(!x||typeof x!=='object')return;
   if(!r){
    if([...h.rooms29.values()].some(room=>room.users.has(a.id)||room.drivers?.some(p=>p.id===a.id)))throw Error('You already have a race open.');
    if(x.type==='create'){
     const id=crypto.randomUUID(),code=id.slice(0,8).toUpperCase();
     if(h.rooms29.size>=64||h.rooms29.has(code))throw Error('Please try again shortly.');
     const opts=options29(JSON.parse(a.garage),x);
     r={code,id,host:a.id,users:new Map(),opts};
     h.rooms29.set(code,r);r.idle=setTimeout(()=>end(h,r,'Room expired'),900000)
    }else if(x.type==='join'){
     const found=h.rooms29.get(String(x.code).trim().toUpperCase());
     if(!found)throw Error('No open race with that code.');
     if(found.users.size>=(found.drivers?24:8))throw Error('Room full.');
     r=found
    }else throw Error('Choose a race.');
    clearTimeout(timeout);r.users.set(a.id,u);send(ws,{type:'identity',id:a.id});
    if(r.drivers){send(ws,begin(r));send(ws,state(r))}else lobby(r);
   }else if(x.type==='start'&&r.host===a.id&&!r.drivers)start(h,r);
   else if(x.type==='cancel'&&r.host===a.id)end(h,r,'Host cancelled');
   else if(x.type==='input'&&u.p&&!u.p.finish){
    const p=u.p;
    const axis=(n,min=0)=>Number.isFinite(n)?Math.max(min,Math.min(1,n)):0;
    // A quick ability tap can begin and end between two room ticks.
    if(x.f===true&&!p.input.f&&r.time>=0&&!p.dead)p.abilityEdge=true;
    p.input={g:x.g===true?1:axis(x.gas),b:x.b===true?1:axis(x.brake),left:x.left===true,right:x.right===true,turn:axis(x.turn,-1),hb:x.hb===true,n:x.n===true,f:x.f===true};p.updated=now;
    if(x.reset===true&&r.time>0)R.reset(p)
   }
  }catch(err){send(ws,{type:'error',message:err.message.slice(0,100)})}
 });
 return new Response(null,{status:101,webSocket:pair[0]})
}

