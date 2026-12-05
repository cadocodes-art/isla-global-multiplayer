// Isolated real-SQLite account and owner tests. No production credentials or data.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite'),esbuild=require('esbuild');
(async()=>{
 const root=__dirname,out=path.join(root,'qa-v25-account.cjs');
 await esbuild.build({entryPoints:[path.join(root,'community.js')],bundle:true,platform:'node',format:'cjs',outfile:out,logLevel:'silent',plugins:[{name:'local-fixture',setup(b){
 b.onResolve({filter:/^cloudflare:workers$/},()=>({path:'shim',namespace:'qa'}));b.onLoad({filter:/.*/,namespace:'qa'},()=>({contents:'export class DurableObject { constructor(ctx,env){this.ctx=ctx;this.env=env;} }'}));
 b.onResolve({filter:/^\.\.?\//},a=>{const basename=path.basename(a.path);if(basename==='world-data.json'){const current=path.join(root,'src',basename),prior=path.resolve(root,'../f1-fix-pack-9jPtU5/verify/src',basename);return {path:fs.existsSync(current)?current:prior};}const p=path.join(root,basename);if(fs.existsSync(p))return {path:p};});}}]});
 const {CommunityHub}=require(out),db=new DatabaseSync(':memory:');let ready;
 const storage={sql:{exec(q,...args){if(!args.length&&q.split(';').filter(v=>v.trim()).length>1){db.exec(q);return [];}return db.prepare(q).all(...args);}},transactionSync(fn){db.exec('BEGIN');try{const x=fn();db.exec('COMMIT');return x;}catch(e){db.exec('ROLLBACK');throw e;}},getAlarm:async()=>1,setAlarm:async()=>{}};
 const hub=new CommunityHub({storage,blockConcurrencyWhile(fn){ready=fn();}},{});await ready;
 async function api(route,body,cookie,ip='qa-user'){const request=new Request('https://qa.example/api/'+route,{method:body===undefined?'GET':'POST',headers:{Origin:'https://qa.example','Content-Type':'application/json','CF-Connecting-IP':ip,...(cookie?{Cookie:cookie}:{})},body:body===undefined?undefined:JSON.stringify(body)});const response=await hub.fetch(request);return {status:response.status,body:await response.json(),cookie:response.headers.get('Set-Cookie')?.split(';')[0]};}
 const signup=(username,extra={})=>api('auth/signup',{username,password:'Fixture-only-long-password',...extra},undefined,username);
 const guest={balance:23456,earned:40000,bestChain:123,iscoins:432,owned:['classic','solstice'],selected:'solstice',upgrades:{solstice:3},levels:{solstice:2},colors:{solstice:'#223344'},trailColor:'#aabbcc',starterPending:false};
 const a=await signup('Owner_QA',{device:'test-device-owner-123',garage:guest});assert.equal(a.status,200,JSON.stringify(a.body));assert.equal(a.body.garage.balance,23456);assert.equal(a.body.garage.iscoins,432);assert.equal(a.body.garage.upgrades.solstice,3);assert.equal(a.body.garage.levels.solstice,2);assert.equal(a.body.garage.starterPending,false);
 const login=await api('auth/login',{username:'Owner_QA',password:'Fixture-only-long-password'},undefined,'other-device');assert.equal(login.status,200);assert.equal(login.body.garage.starterPending,false);assert.deepEqual(login.body.garage.owned,guest.owned);
 const beforeOwned=JSON.stringify(a.body.garage.owned),repeat=await api('garage/starter',{car:'truck'},a.cookie);assert.equal(repeat.status,200);assert.equal(JSON.stringify(repeat.body.garage.owned),beforeOwned);
 const b=await signup('Friend_QA',{device:'test-device-friend-123'});assert.equal(b.status,200);assert.equal(b.body.garage.starterPending,true);await api('garage/starter',{car:'truck'},b.cookie);
 for(let i=2;i<=3;i++)assert.equal((await signup('Device_'+i,{device:'test-device-owner-123',garage:guest})).status,200);
 assert.equal((await signup('Device_4',{device:'test-device-owner-123'})).status,403);assert.equal(JSON.parse(db.prepare('SELECT garage FROM accounts WHERE username=?').get('Device_2').garage).balance,0,'guest progress only imported once');
 hub.env.OWNER_ACCOUNT_ID=a.body.account.id;const id=b.body.account.id,operation={id,action:'currency',currency:'aura',direction:'give',amount:500000,operation:'unique-currency-op-01'};
 assert.equal((await api('admin/v25/garage',operation,b.cookie)).status,403);assert.equal((await api('admin/v25/garage',operation)).status,401);
 let r=await api('admin/v25/garage',operation,a.cookie);assert.equal(r.status,200,JSON.stringify(r.body));assert.equal(r.body.garage.balance,500000);assert.equal(r.body.garage.earned,0);
 r=await api('admin/v25/garage',operation,a.cookie);assert.equal(r.body.garage.balance,500000,'duplicate operation cannot double credit');
 const mutate=(action,extra)=>api('admin/v25/garage',{id,action,operation:crypto.randomUUID(),...extra},a.cookie);
 assert.equal((await mutate('currency',{currency:'iscoins',direction:'give',amount:9})).body.garage.iscoins,9);
 assert.equal((await mutate('currency',{currency:'aura',direction:'take',amount:900000})).body.garage.balance,0);
 assert.equal((await mutate('currency',{currency:'aura',direction:'give',amount:-5})).status,400);
 assert.equal((await mutate('car',{car:'truck',unlock:false})).status,400,'last car protected');
 assert.equal((await mutate('car',{car:'solstice',unlock:true})).status,200);assert.equal((await mutate('upgrade',{car:'solstice',level:3})).body.garage.upgrades.solstice,3);
 const map=globalThis.IslaMaker.fresh('grass',1024),preview='data:image/jpeg;base64,YQ==';
 r=await api('drafts/save',{slot:0,name:'QA saved world',description:'Fixture',document:map,preview},a.cookie);assert.equal(r.status,200,JSON.stringify(r.body));const mid=r.body.map.id;
 await api('follow',{id:a.body.account.id,follow:true},b.cookie);assert.equal((await api('maps/publish',{id:mid},a.cookie)).status,200);
 assert.equal((await api('maps/save',{id:mid,saved:true},b.cookie)).status,200);assert.equal((await api('maps/search?tab=saved',undefined,b.cookie)).body.items[0].id,mid);assert.equal((await api('maps/search?tab=saved')).status,401);
 await api('admin/approve',{id:mid,approve:true},a.cookie);assert.equal((await api('maps/search?tab=potential',undefined,b.cookie)).body.items.length,0,'approved maps absent from Potential');
 await api('social/friend',{id:b.body.account.id,action:'request'},a.cookie);await api('social/post',{text:'A V2.5 test update'},a.cookie);
 const notices=(await api('social/notifications?after=0',undefined,b.cookie)).body.items;assert(['map','friend','post'].every(kind=>notices.some(n=>n.kind===kind)),JSON.stringify(notices));
 const ownerNotices=(await api('social/notifications?after=0',undefined,a.cookie)).body.items;assert(ownerNotices.some(n=>n.kind==='follower'));
 await api('presence/pulse',{},b.cookie);assert.equal((await api('profile?id='+id,undefined,a.cookie)).body.account.online,true);db.prepare('UPDATE v25_online SET seen=0 WHERE account=?').run(id);assert.equal((await api('profile?id='+id,undefined,a.cookie)).body.account.online,false);
 const l1=await hub.internalLaserReward(id,'fixture-match-01',2000),l2=await hub.internalLaserReward(id,'fixture-match-01',2000);assert.equal(l1.balance,l2.balance);assert.equal(l1.balance,2000);await assert.rejects(()=>hub.internalLaserReward(id,'fixture-match-02',60001));
 assert(db.prepare('SELECT COUNT(*) n FROM v24_audit').get().n>=5);db.close();fs.unlinkSync(out);console.log('PASS V2.5: cross-device starter, full guest garage migration, device signup cap, import once, owner authorization/idempotency/currencies/cars/upgrades, saved search, Potential filter, creator notifications, presence expiry, Laser reward deduplication.');
})().catch(e=>{console.error(e);process.exitCode=1;});
