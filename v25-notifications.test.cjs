// Real-SQLite regressions for repeated relationship events and approved-map rewards.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite'),esbuild=require('esbuild');
(async()=>{
 const root=fs.existsSync(path.join(__dirname,'community.js'))?__dirname:path.resolve(__dirname,'..'),out=path.join(root,'qa-v25-notifications.cjs');
 const entry=fs.existsSync(path.join(root,'community.js'))?path.join(root,'community.js'):path.join(root,'src/community.js');
 await esbuild.build({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',outfile:out,logLevel:'silent',plugins:[{name:'local-fixture',setup(b){
  b.onResolve({filter:/^cloudflare:workers$/},()=>({path:'shim',namespace:'qa'}));b.onLoad({filter:/.*/,namespace:'qa'},()=>({contents:'export class DurableObject { constructor(ctx,env){this.ctx=ctx;this.env=env;} }'}));
  b.onResolve({filter:/^\.\.?\//},a=>{const basename=path.basename(a.path);if(['world-data.json','packed-world-data.json'].includes(basename)){const current=path.join(root,'src',basename),prior=path.resolve(root,'../f1-fix-pack-9jPtU5/verify/src',basename);return {path:fs.existsSync(current)?current:prior};}const p=path.join(root,basename);if(fs.existsSync(p))return {path:p};});
 }}]});
 const {CommunityHub}=require(out),db=new DatabaseSync(':memory:');let ready;
 const storage={sql:{exec(q,...args){if(!args.length&&q.split(';').filter(v=>v.trim()).length>1){db.exec(q);return [];}return db.prepare(q).all(...args);}},transactionSync(fn){db.exec('BEGIN');try{const r=fn();db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}},getAlarm:async()=>1,setAlarm:async()=>{}};
 const hub=new CommunityHub({storage,blockConcurrencyWhile(fn){ready=fn();}},{});await ready;
 async function api(route,body,cookie,ip='qa-notices'){const response=await hub.fetch(new Request('https://qa.example/api/'+route,{method:body===undefined?'GET':'POST',headers:{Origin:'https://qa.example','Content-Type':'application/json','CF-Connecting-IP':ip,...cookie?{Cookie:cookie}:{}},body:body===undefined?undefined:JSON.stringify(body)}));return {status:response.status,body:await response.json(),cookie:response.headers.get('Set-Cookie')?.split(';')[0]};}
 const signup=username=>api('auth/signup',{username,password:'Local-test-password-only',device:'notice-fixture-'+username},undefined,username);
 const a=await signup('NoticeSender'),b=await signup('NoticeReceiver');for(const r of [a,b])assert.equal(r.status,200,JSON.stringify(r.body));
 const A=a.body.account.id,B=b.body.account.id,follow=flag=>api('follow',{id:B,follow:flag},a.cookie),friend=action=>api('social/friend',{id:B,action},a.cookie),notices=after=>api('social/notifications?after='+after,undefined,b.cookie);
 // Freeze time to ensure new events remain distinct even when timestamps collide.
 const originalNow=Date.now,fixed=originalNow();Date.now=()=>fixed;
 try{
  await follow(true);let data=(await notices(0)).body;assert.equal(data.items.length,1);const first=data.cursor;assert.equal(data.items[0].kind,'follower');
  await follow(true);assert.equal((await notices(first)).body.items.length,0,'a repeated follow request is idempotent');
  await follow(false);assert.equal((await notices(0)).body.items.length,0,'removed follows do not remain actionable');
  await follow(true);data=(await notices(first)).body;assert.equal(data.items.length,1,'a new follow has a new notification sequence');assert(data.cursor>first);assert.equal((await notices(0)).body.items.length,1,'the old follow alert does not reappear');
  await friend('request');data=(await notices(0)).body;const request1=data.items.find(n=>n.kind==='friend');assert(request1);await friend('request');assert.equal((await notices(request1.seq)).body.items.length,0,'repeated pending request is idempotent');
  assert.equal((await api('social/friend',{id:A,action:'decline'},b.cookie)).status,200);assert(!(await notices(0)).body.items.some(n=>n.kind==='friend'));
  await friend('request');data=(await notices(request1.seq)).body;assert.equal(data.items.length,1,'request after decline sends a fresh alert');assert.equal(data.items[0].kind,'friend');assert.equal((await notices(0)).body.items.filter(n=>n.kind==='friend').length,1);
  const request2=data.cursor;await friend('cancel');await friend('request');assert((await notices(request2)).body.items.some(n=>n.kind==='friend'),'request after cancellation sends a fresh alert');
 }finally{Date.now=originalNow;}
 // Verify legacy V2.5 marker-zero alerts remain visible only for their original relationship.
 db.prepare('DELETE FROM follows WHERE account=? AND creator=?').run(A,B);db.prepare("DELETE FROM notifications WHERE account=? AND kind='follower'").run(B);
 db.prepare('INSERT INTO follows VALUES(?,?,?)').run(A,B,fixed-1000);db.prepare('INSERT INTO notifications(account,kind,target,actor,marker,at) VALUES(?,?,?,?,?,?)').run(B,'follower',A,A,0,fixed-999);
 assert((await notices(0)).body.items.some(n=>n.kind==='follower'));await follow(false);await follow(true);assert.equal((await notices(0)).body.items.filter(n=>n.kind==='follower').length,1);
 // The same immutable published revision earns Aura only while approved.
 hub.env.OWNER_ACCOUNT_ID=A;const document=globalThis.IslaMaker.fresh('grass',1024),draft=await api('drafts/save',{slot:0,name:'Reward fixture',description:'QA',document,preview:'data:image/jpeg;base64,YQ=='},a.cookie);assert.equal(draft.status,200,JSON.stringify(draft.body));const mid=draft.body.map.id;
 assert.equal((await api('maps/publish',{id:mid},a.cookie)).status,200);
 let play=await api('play/start',{map:mid,visit:'notice-fixture-visit-01'},b.cookie);assert.equal(play.body.eligible,false);assert.equal(play.body.run,null);
 await api('admin/approve',{id:mid,approve:true},a.cookie);play=await api('play/start',{map:mid,visit:'notice-fixture-visit-02'},b.cookie);assert.equal(play.body.eligible,true);assert(play.body.run);
 assert.equal((await api('garage/earn',{run:play.body.run,event:'approved-reward-fixture',points:100},b.cookie)).status,200);
 await api('admin/approve',{id:mid,approve:false},a.cookie);assert.equal((await api('garage/earn',{run:play.body.run,event:'revoked-reward-fixture',points:100},b.cookie)).status,403,'approval revocation stops existing reward sessions');
 await api('admin/approve',{id:mid,approve:true},a.cookie);db.prepare('UPDATE maps SET revision=revision+1 WHERE id=?').run(mid);assert.equal((await api('garage/earn',{run:play.body.run,event:'changed-reward-fixture',points:100},b.cookie)).status,403,'an old session cannot earn on a new map revision');
 db.close();fs.unlinkSync(out);console.log('PASS V2.5 notifications: new follow/request events notify again, repeated calls deduplicate, obsolete alerts stay hidden, legacy alerts work; approved Aura starts and revokes correctly.');
})().catch(e=>{console.error(e);process.exitCode=1;});
