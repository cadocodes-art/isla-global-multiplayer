// Isolated real-SQLite account and owner tests. No production credentials or data.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite'),esbuild=require('esbuild');
(async()=>{
 const root=__dirname,out=path.join(root,'qa-v25-account.cjs');
 await esbuild.build({entryPoints:[path.join(root,'community.js')],bundle:true,platform:'node',format:'cjs',outfile:out,logLevel:'silent',plugins:[{name:'local-fixture',setup(b){
 b.onResolve({filter:/^cloudflare:workers$/},()=>({path:'shim',namespace:'qa'}));b.onLoad({filter:/.*/,namespace:'qa'},()=>({contents:'export class DurableObject { constructor(ctx,env){this.ctx=ctx;this.env=env;} }'}));
 b.onResolve({filter:/^\.\.?\//},a=>{const basename=path.basename(a.path);if(['world-data.json','packed-world-data.json'].includes(basename)){const current=path.join(root,'src',basename),prior=path.resolve(root,'../f1-fix-pack-9jPtU5/verify/src',basename);return {path:fs.existsSync(current)?current:prior};}const p=path.join(root,basename);if(fs.existsSync(p))return {path:p};});}}]});
 const {CommunityHub}=require(out),db=new DatabaseSync(':memory:');let ready;
 const liveKV=new Map();const storage={get:async k=>liveKV.get(k),put:async(k,v)=>liveKV.set(k,v),sql:{exec(q,...args){if(!args.length&&q.split(';').filter(v=>v.trim()).length>1){db.exec(q);return [];}return db.prepare(q).all(...args);}},transactionSync(fn){db.exec('BEGIN');try{const x=fn();db.exec('COMMIT');return x;}catch(e){db.exec('ROLLBACK');throw e;}},getAlarm:async()=>1,setAlarm:async()=>{}};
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

 // Owner identity is public display metadata; authorization remains server-side.
 let ownerProfile=(await api('profile?id='+a.body.account.id)).body.account;
 assert.equal(ownerProfile.isOwner,true,'owner badge visible to guests');
 assert.equal(ownerProfile.owner,undefined,'public badge does not expose private owner controls');
 assert.equal((await api('profile?id='+a.body.account.id,undefined,b.cookie)).body.account.isOwner,true,'other accounts can see the owner tag');
 assert.equal((await api('profile?id='+b.body.account.id)).body.account.isOwner,false);
 assert.equal((await api('me',undefined,b.cookie)).body.account.owner,false);
 hub.env.OWNER_ACCOUNT_ID=b.body.account.id;
 assert.equal((await api('profile?id='+a.body.account.id)).body.account.isOwner,false,'badge follows configured account ID');
 assert.equal((await api('profile?id='+b.body.account.id)).body.account.isOwner,true);
 hub.env.OWNER_ACCOUNT_ID=a.body.account.id;
 assert.equal((await api('admin/v25/garage',operation,b.cookie)).status,403);assert.equal((await api('admin/v25/garage',operation)).status,401);
 let r=await api('admin/v25/garage',operation,a.cookie);assert.equal(r.status,200,JSON.stringify(r.body));assert.equal(r.body.garage.balance,500000);assert.equal(r.body.garage.earned,0);
 r=await api('admin/v25/garage',operation,a.cookie);assert.equal(r.body.garage.balance,500000,'duplicate operation cannot double credit');
 const mutate=(action,extra)=>api('admin/v25/garage',{id,action,operation:crypto.randomUUID(),...extra},a.cookie);
 assert.equal((await mutate('currency',{currency:'iscoins',direction:'give',amount:9})).body.garage.iscoins,9);
 assert.equal((await mutate('currency',{currency:'aura',direction:'take',amount:900000})).body.garage.balance,0);
 assert.equal((await mutate('currency',{currency:'aura',direction:'give',amount:-5})).status,400);
 assert.equal((await mutate('car',{car:'truck',unlock:false})).status,400,'last car protected');
 assert.equal((await mutate('car',{car:'solstice',unlock:true})).status,200);assert.equal((await mutate('upgrade',{car:'solstice',level:3})).body.garage.upgrades.solstice,3);
 // Bulk grants are owner-only, atomic, idempotent and never downgrade existing levels.
 const bulkPayload={id,action:'bulk',cars:['f1','inferno','solstice'],level:2,operation:'bulk-owner-grant-01'};
 assert.equal((await api('admin/v25/garage',bulkPayload)).status,401);
 assert.equal((await api('admin/v25/garage',bulkPayload,b.cookie)).status,403);
 const readGarage=()=>JSON.parse(db.prepare('SELECT garage FROM accounts WHERE id=?').get(id).garage),initialBulk=readGarage(),initialAudit=db.prepare('SELECT COUNT(*) n FROM v24_audit').get().n;
 for(const invalid of [{cars:[]},{cars:['f1','not-a-car']},{cars:['constructor']},{cars:'f1'},{cars:Array(26).fill('f1')},{level:0},{level:4},{level:'3'}]){
  const bad=await api('admin/v25/garage',{...bulkPayload,...invalid,operation:crypto.randomUUID()},a.cookie);assert.equal(bad.status,400,JSON.stringify(bad.body));assert.deepEqual(readGarage(),initialBulk,'invalid batches cannot partially change the garage');
 }
 assert.equal(db.prepare('SELECT COUNT(*) n FROM v24_audit').get().n,initialAudit);
 let granted=await api('admin/v25/garage',bulkPayload,a.cookie);assert.equal(granted.status,200,JSON.stringify(granted.body));
 assert(granted.body.garage.owned.includes('f1')&&granted.body.garage.owned.includes('inferno'));assert.equal(granted.body.garage.upgrades.f1,2);assert.equal(granted.body.garage.upgrades.inferno,2);assert.equal(granted.body.garage.upgrades.solstice,3,'higher levels are kept');
 for(const field of ['balance','earned','iscoins','selected','colors','trailColor','levels'])assert.deepEqual(granted.body.garage[field],initialBulk[field],field+' must not be changed by grants');
 const auditAfterBulk=db.prepare('SELECT COUNT(*) n FROM v24_audit').get().n;assert.equal(auditAfterBulk,initialAudit+4,'three car records plus batch summary');
 const retried=await api('admin/v25/garage',bulkPayload,a.cookie);assert.deepEqual(retried.body.garage,granted.body.garage);assert.equal(db.prepare('SELECT COUNT(*) n FROM v24_audit').get().n,auditAfterBulk,'retry is not audited or applied twice');
 const duplicate=await mutate('bulk',{cars:['f1','f1'],level:1});assert.equal(duplicate.status,200);assert.equal(duplicate.body.garage.owned.filter(c=>c==='f1').length,1);assert.equal(duplicate.body.garage.upgrades.f1,2);
 const allCars=Object.keys(globalThis.IslaV22.prices),all=await mutate('bulk',{cars:allCars,level:3});assert.equal(all.status,200);assert.equal(all.body.garage.owned.length,allCars.length);for(const car of allCars)assert.equal(all.body.garage.upgrades[car],3);
 const afterAll=await api('auth/login',{username:'Friend_QA',password:'Fixture-only-long-password'},undefined,'bulk-other-device');assert.deepEqual(afterAll.body.garage,all.body.garage,'bulk grants persist when signing in on another device');
 const freshId=db.prepare('SELECT id FROM accounts WHERE username=?').get('Device_3').id;
 const fresh=await api('admin/v25/garage',{id:freshId,action:'bulk',cars:['f1','inferno'],level:3,operation:'fresh-bulk-owner-01'},a.cookie);assert.equal(fresh.status,200);assert.equal(fresh.body.garage.starterPending,false);assert(fresh.body.garage.owned.includes(fresh.body.garage.selected),'first grant selects an owned car');
 console.log('PASS V2.54 bulk owner grants: authorization, validation, atomicity, all cars, preserved balances/equipped levels, no downgrades, audit records, retries and cross-device saves.');
 // Locking a batch must be atomic, preserve balances, and leave a usable garage.
 const beforeLock=readGarage(),lockPayload={id,action:'bulk-lock',cars:[beforeLock.selected,'f1','inferno'],operation:'bulk-lock-fixture-01'};
 assert.equal((await api('admin/v25/garage',lockPayload)).status,401);
 assert.equal((await api('admin/v25/garage',lockPayload,b.cookie)).status,403);
 const beforeLockAudit=db.prepare('SELECT COUNT(*) n FROM v24_audit').get().n;
 for(const cars of [[],['f1','invalid-car'],['constructor'],'f1',Array(26).fill('f1'),beforeLock.owned]){
  const bad=await mutate('bulk-lock',{cars});assert.equal(bad.status,400,JSON.stringify(bad.body));assert.deepEqual(readGarage(),beforeLock,'invalid or all-car locks leave every car unchanged');
 }
 assert.equal(db.prepare('SELECT COUNT(*) n FROM v24_audit').get().n,beforeLockAudit,'failed locks create no audit records');
 const locked=await api('admin/v25/garage',lockPayload,a.cookie);assert.equal(locked.status,200,JSON.stringify(locked.body));
 for(const car of lockPayload.cars){assert(!locked.body.garage.owned.includes(car));assert.equal(locked.body.garage.upgrades[car],1);assert.equal(locked.body.garage.levels[car],1);}
 assert(locked.body.garage.owned.includes(locked.body.garage.selected),'equipped locked car switches to an unlocked car');
 for(const field of ['balance','earned','iscoins','colors','trailColor'])assert.deepEqual(locked.body.garage[field],beforeLock[field],field+' is preserved');
 for(const car of locked.body.garage.owned){assert.equal(locked.body.garage.upgrades[car],beforeLock.upgrades[car]);assert.equal(locked.body.garage.levels[car],beforeLock.levels[car]);}
 const lockAudit=db.prepare('SELECT COUNT(*) n FROM v24_audit').get().n;assert.equal(lockAudit,beforeLockAudit+new Set(lockPayload.cars).size+1);
 assert.deepEqual((await api('admin/v25/garage',lockPayload,a.cookie)).body.garage,locked.body.garage);assert.equal(db.prepare('SELECT COUNT(*) n FROM v24_audit').get().n,lockAudit);
 const lockOtherDevice=await api('auth/login',{username:'Friend_QA',password:'Fixture-only-long-password'},undefined,'lock-other-device');assert.deepEqual(lockOtherDevice.body.garage,locked.body.garage);
 const noOp=await mutate('bulk-lock',{cars:['f1','f1','inferno']});assert.equal(noOp.status,200);assert.deepEqual(noOp.body.garage,locked.body.garage,'already locked cars do not change other data');
 const relockedCar=locked.body.garage.owned[0],keep=locked.body.garage.owned.at(-1),lastBatch=locked.body.garage.owned.filter(car=>car!==keep);
 const almostAll=await mutate('bulk-lock',{cars:lastBatch});assert.equal(almostAll.status,200);assert.deepEqual(almostAll.body.garage.owned,[keep]);assert.equal(almostAll.body.garage.selected,keep);
 const lastAttempt=await mutate('bulk-lock',{cars:[keep,keep]});assert.equal(lastAttempt.status,400);assert.deepEqual(readGarage(),almostAll.body.garage);
 await mutate('bulk',{cars:['f1'],level:2});const regrantGarage=readGarage();
 assert.deepEqual((await api('admin/v25/garage',lockPayload,a.cookie)).body.garage,regrantGarage,'replaying old lock cannot remove a later unlock');
 console.log('PASS V2.57 bulk locks: owner-only, whole-batch validation, last-car protection, selected-car fallback, upgrade resets, preserved wallets/other cars, audit records, retries and cross-device saves.');
 // Exact multi-car upgrade changes are owned-only and may raise, lower or reset levels.
 await mutate('bulk',{cars:['f1','solstice','inferno'],level:3});
 const equippedFixture=readGarage();equippedFixture.levels.f1=3;equippedFixture.levels.solstice=2;equippedFixture.levels.inferno=3;db.prepare('UPDATE accounts SET garage=? WHERE id=?').run(JSON.stringify(equippedFixture),id);
 const beforeLevels=readGarage(),levelsPayload={id,action:'bulk-level',cars:['f1','solstice'],level:2,operation:'bulk-exact-level-01'};
 assert.equal((await api('admin/v25/garage',levelsPayload)).status,401);assert.equal((await api('admin/v25/garage',levelsPayload,b.cookie)).status,403);
 const levelsAuditStart=db.prepare('SELECT COUNT(*) n FROM v24_audit').get().n,unowned=allCars.find(car=>!beforeLevels.owned.includes(car));assert(unowned);
 for(const invalid of [{cars:[]},{cars:['f1','not-a-car']},{cars:['f1',unowned]},{cars:['constructor']},{cars:'f1'},{cars:Array(26).fill('f1')},{level:0},{level:4},{level:'2'},{level:1.5}]){
  const bad=await api('admin/v25/garage',{...levelsPayload,...invalid,operation:crypto.randomUUID()},a.cookie);assert.equal(bad.status,400,JSON.stringify(bad.body));assert.deepEqual(readGarage(),beforeLevels,'bad batches never partly change upgrade levels');
 }
 assert.equal(db.prepare('SELECT COUNT(*) n FROM v24_audit').get().n,levelsAuditStart);
 const lowered=await api('admin/v25/garage',levelsPayload,a.cookie);assert.equal(lowered.status,200,JSON.stringify(lowered.body));
 for(const car of levelsPayload.cars){assert.equal(lowered.body.garage.upgrades[car],2);assert.equal(lowered.body.garage.levels[car],2);}
 for(const field of ['owned','selected','balance','earned','iscoins','colors','trailColor'])assert.deepEqual(lowered.body.garage[field],beforeLevels[field],field+' stays unchanged');
 assert.equal(lowered.body.garage.upgrades.inferno,3);assert.equal(lowered.body.garage.levels.inferno,3,'unselected car remains equipped at level 3');
 const levelsAuditEnd=db.prepare('SELECT COUNT(*) n FROM v24_audit').get().n;assert.equal(levelsAuditEnd,levelsAuditStart+3);
 assert.deepEqual((await api('admin/v25/garage',levelsPayload,a.cookie)).body.garage,lowered.body.garage);assert.equal(db.prepare('SELECT COUNT(*) n FROM v24_audit').get().n,levelsAuditEnd);
 const raised=await mutate('bulk-level',{cars:['f1','solstice'],level:3});assert.equal(raised.status,200);assert.equal(raised.body.garage.upgrades.f1,3);assert.equal(raised.body.garage.levels.f1,2,'raising unlocks does not force the equipped level');
 const reset=await mutate('bulk-level',{cars:['f1','f1','solstice'],level:1});assert.equal(reset.status,200);for(const car of ['f1','solstice']){assert(reset.body.garage.owned.includes(car));assert.equal(reset.body.garage.upgrades[car],1);assert.equal(reset.body.garage.levels[car],1);}
 assert.deepEqual(reset.body.garage.owned,beforeLevels.owned);assert.equal(reset.body.garage.balance,beforeLevels.balance);assert.equal(reset.body.garage.iscoins,beforeLevels.iscoins);
 const resetLogin=await api('auth/login',{username:'Friend_QA',password:'Fixture-only-long-password'},undefined,'levels-other-device');assert.deepEqual(resetLogin.body.garage,reset.body.garage);
 assert.deepEqual((await api('admin/v25/garage',levelsPayload,a.cookie)).body.garage,reset.body.garage,'retrying a past operation cannot undo a later reset');
 console.log('PASS combined owner upgrades: owned-only batch sets, reset without locking, equipped-level clamps, higher grants, untouched wallets/other cars, atomic validation, audits, retries and cross-device persistence.');
 const map=globalThis.IslaMaker.fresh('grass',1024),preview='data:image/jpeg;base64,YQ==';
 r=await api('drafts/save',{slot:0,name:'QA saved world',description:'Fixture',document:map,preview},a.cookie);assert.equal(r.status,200,JSON.stringify(r.body));const mid=r.body.map.id;
 await api('follow',{id:a.body.account.id,follow:true},b.cookie);assert.equal((await api('maps/publish',{id:mid},a.cookie)).status,200);
 assert.equal((await api('maps/save',{id:mid,saved:true},b.cookie)).status,200);assert.equal((await api('maps/search?tab=saved',undefined,b.cookie)).body.items[0].id,mid);assert.equal((await api('maps/search?tab=saved')).status,401);
 await api('admin/approve',{id:mid,approve:true},a.cookie);assert.equal((await api('maps/search?tab=potential',undefined,b.cookie)).body.items.length,0,'approved maps absent from Potential');
 await api('social/friend',{id:b.body.account.id,action:'request'},a.cookie);await api('social/post',{text:'A V2.5 test update'},a.cookie);
 const notices=(await api('social/notifications?after=0',undefined,b.cookie)).body.items;assert(['map','friend','post'].every(kind=>notices.some(n=>n.kind===kind)),JSON.stringify(notices));
 const ownerNotices=(await api('social/notifications?after=0',undefined,a.cookie)).body.items;assert(ownerNotices.some(n=>n.kind==='follower'));
 await api('presence/pulse',{},b.cookie);assert.equal((await api('profile?id='+id,undefined,a.cookie)).body.account.online,true);db.prepare('UPDATE v25_online SET seen=0 WHERE account=?').run(id);assert.equal((await api('profile?id='+id,undefined,a.cookie)).body.account.online,false);
 // Map badges query accepted account friendships only, never private conversations.
 assert.equal((await api('social/friends')).status,401);
 assert.deepEqual((await api('social/friends',undefined,a.cookie)).body.friends,[],'pending request is not a friend');
 assert.equal((await api('social/friend',{id:a.body.account.id,action:'accept'},b.cookie)).status,200);
 assert.deepEqual((await api('social/friends',undefined,a.cookie)).body.friends,[{id,username:'Friend_QA'}]);
 assert.deepEqual((await api('social/friends',undefined,b.cookie)).body.friends,[{id:a.body.account.id,username:'Owner_QA'}]);
 await api('social/friend',{id,action:'unfriend'},a.cookie);
 assert.deepEqual((await api('social/friends',undefined,a.cookie)).body.friends,[]);
 await api('social/friend',{id,action:'request'},a.cookie);await api('social/friend',{id:a.body.account.id,action:'accept'},b.cookie);
 await api('social/block',{id:a.body.account.id,block:true},b.cookie);
 assert.deepEqual((await api('social/friends',undefined,a.cookie)).body.friends,[],'blocked accounts cannot retain friend badges');
 const l1=await hub.internalLaserReward(id,'fixture-match-01',2000),l2=await hub.internalLaserReward(id,'fixture-match-01',2000);assert.equal(l1.balance,l2.balance);assert.equal(l1.balance,2000);await assert.rejects(()=>hub.internalLaserReward(id,'fixture-match-02',180001));const maximum=await hub.internalLaserReward(id,'fixture-max-254',180000);assert.equal(maximum.balance,182000);assert.equal(maximum.earned,182000);const again=await hub.internalLaserReward(id,'fixture-max-254',180000);assert.equal(again.balance,182000);assert.equal(again.earned,182000);

 // Simulate upgrading an existing database containing the two named Playtesters.
 const potato=await signup('Potatocubed'),cool=await signup('coolguy');assert.equal(potato.status,200);assert.equal(cool.status,200);
 db.exec('DELETE FROM v255_pt_bootstrap');new CommunityHub({storage,blockConcurrencyWhile(fn){ready=fn();}},hub.env);await ready;
 const ptProfile=(await api('profile?id='+potato.body.account.id)).body.account;assert.equal(ptProfile.playtester,true);assert.equal((await api('profile?id='+cool.body.account.id)).body.account.playtester,true);assert.equal((await api('profile?id='+id)).body.account.playtester,false);
 const role={id,enabled:true};assert.equal((await api('admin/v255/playtesters',role)).status,401);assert.equal((await api('admin/v255/playtesters',role,b.cookie)).status,403);
 assert.equal((await hub.internalPlaytestSeed(b.cookie)),null);assert((await hub.internalPlaytestSeed(a.cookie)).owner);
 const seed=await hub.internalPlaytestSeed(potato.cookie);assert(seed.playtester);const trialDB=new DatabaseSync(':memory:');let trialReady;
 const trialKV=new Map();const trialStorage={get:async k=>trialKV.get(k),put:async(k,v)=>trialKV.set(k,v),sql:{exec(q,...args){if(!args.length&&q.split(';').filter(v=>v.trim()).length>1){trialDB.exec(q);return [];}return trialDB.prepare(q).all(...args);}},transactionSync(fn){trialDB.exec('BEGIN');try{const r=fn();trialDB.exec('COMMIT');return r;}catch(e){trialDB.exec('ROLLBACK');throw e;}},getAlarm:async()=>1,setAlarm:async()=>{}};
 const trial=new CommunityHub({storage:trialStorage,blockConcurrencyWhile(fn){trialReady=fn();}},hub.env);await trialReady;await trial.internalSeedPlaytester(seed,potato.cookie,'v26-inferno-raw1');
 const originalLive=JSON.parse(db.prepare('SELECT garage FROM accounts WHERE id=?').get(seed.id).garage),testGarage={...seed.garage,balance:999999};trialDB.prepare('UPDATE accounts SET garage=? WHERE id=?').run(JSON.stringify(testGarage),seed.id);await trial.internalSeedPlaytester(seed,potato.cookie);
 assert.equal((await trial.internalGarage(seed.id)).balance,999999,'test progress survives repeated authentication');assert.deepEqual(JSON.parse(db.prepare('SELECT garage FROM accounts WHERE id=?').get(seed.id).garage),originalLive,'test grants never change live progress');
 const trialResponse=await trial.fetch(new Request('https://qa.example/api/drafts/save',{method:'POST',headers:{Origin:'https://qa.example','Content-Type':'application/json',Cookie:potato.cookie},body:JSON.stringify({slot:0,name:'Only in playtest',description:'Test map',document:map,preview})}));assert.equal(trialResponse.status,200);const testMap=await trialResponse.json();assert.equal(db.prepare('SELECT COUNT(*) n FROM maps WHERE id=?').get(testMap.map.id).n,0,'test maps cannot enter live map search');
 assert.equal((await api('play/start',{map:'inferno'},potato.cookie)).status,404,'the normal game cannot claim rewards on a PT-only map');
 const trialApi=async(p,body)=>{const r=await trial.fetch(new Request('https://qa.example/api/'+p,{method:'POST',headers:{Origin:'https://qa.example','Content-Type':'application/json',Cookie:potato.cookie},body:JSON.stringify(body)}));return {status:r.status,body:await r.json()};};
 const run=await trialApi('play/start',{map:'inferno'});assert.equal(run.status,200);assert(run.body.eligible);assert(run.body.run);
 const coinMap=await trialApi('v22/map',{run:run.body.run});assert.equal(coinMap.status,200,JSON.stringify(coinMap));assert(coinMap.body.coins.length>0);
 const earned=await trialApi('garage/earn',{run:run.body.run,points:123,event:'inferno-test-stunt'});assert.equal(earned.status,200);assert.equal(earned.body.garage.balance,1000122);
 assert.deepEqual(JSON.parse(db.prepare('SELECT garage FROM accounts WHERE id=?').get(seed.id).garage),originalLive,'Inferno stunt rewards stay in the test account');
 const restoredTrial=new CommunityHub({storage:trialStorage,blockConcurrencyWhile(fn){trialReady=fn();}},hub.env);await trialReady;assert.equal(restoredTrial.playtestRelease,'v26-inferno-raw1');
 trialDB.close();
 assert.equal((await api('admin/v255/playtesters',{id:potato.body.account.id,enabled:false},a.cookie)).status,200);assert.equal(await hub.internalPlaytestSeed(potato.cookie),null);new CommunityHub({storage,blockConcurrencyWhile(fn){ready=fn();}},hub.env);await ready;assert.equal((await api('profile?id='+potato.body.account.id)).body.account.playtester,false,'deploying again does not undo revoked access');
 assert.equal((await api('admin/v255/playtesters',{id:potato.body.account.id,enabled:true},a.cookie)).status,200);assert((await hub.internalPlaytestSeed(potato.cookie)).playtester);assert.equal(await hub.internalPlaytestSeed('bad cookie'),null);
 console.log('PASS V2.55 Playtesters: existing accounts receive pinned roles; owner-only grants, public badges, revocation, isolated test garage/maps and persistent test progress.');
 assert(db.prepare('SELECT COUNT(*) n FROM v24_audit').get().n>=5);db.close();fs.unlinkSync(out);console.log('PASS V2.5: cross-device starter, full guest garage migration, device signup cap, import once, owner authorization/idempotency/currencies/cars/upgrades, saved search, Potential filter, creator notifications, presence expiry, Laser reward deduplication.');
})().catch(e=>{console.error(e);process.exitCode=1;});
