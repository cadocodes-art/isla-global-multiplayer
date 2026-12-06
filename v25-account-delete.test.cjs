// Real SQLite regression: no production data, credentials, or requests.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite'),esbuild=require('esbuild');
(async()=>{
 const root=fs.existsSync(path.join(__dirname,'community.js'))?__dirname:path.resolve(__dirname,'..'),out=path.join(root,'qa-v25-account-delete.cjs');
 const entry=fs.existsSync(path.join(root,'community.js'))?path.join(root,'community.js'):path.join(root,'src/community.js');
 await esbuild.build({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',outfile:out,logLevel:'silent',plugins:[{name:'local-fixture',setup(b){
  b.onResolve({filter:/^cloudflare:workers$/},()=>({path:'shim',namespace:'qa'}));b.onLoad({filter:/.*/,namespace:'qa'},()=>({contents:'export class DurableObject { constructor(ctx,env){this.ctx=ctx;this.env=env;} }'}));
  b.onResolve({filter:/^\.\.?\//},a=>{const basename=path.basename(a.path);if(['world-data.json','packed-world-data.json'].includes(basename)){const current=path.join(root,'src',basename),prior=path.resolve(root,'../f1-fix-pack-9jPtU5/verify/src',basename);return {path:fs.existsSync(current)?current:prior};}const p=path.join(root,basename);if(fs.existsSync(p))return {path:p};});
 }}]});
 const {CommunityHub}=require(out),db=new DatabaseSync(':memory:');let ready;
 const storage={sql:{exec(q,...args){if(!args.length&&q.split(';').filter(v=>v.trim()).length>1){db.exec(q);return [];}return db.prepare(q).all(...args);}},transactionSync(fn){db.exec('BEGIN');try{const v=fn();db.exec('COMMIT');return v;}catch(e){db.exec('ROLLBACK');throw e;}},getAlarm:async()=>1,setAlarm:async()=>{}};
 const hub=new CommunityHub({storage,blockConcurrencyWhile(fn){ready=fn();}},{});await ready;
 const sql=(q,...args)=>db.prepare(q).run(...args),count=(table,where='',...args)=>db.prepare('SELECT COUNT(*) n FROM '+table+(where?' WHERE '+where:'')).get(...args).n;
 async function api(route,body,cookie,ip='qa-delete'){const req=new Request('https://qa.example/api/'+route,{method:body===undefined?'GET':'POST',headers:{Origin:'https://qa.example','Content-Type':'application/json','CF-Connecting-IP':ip,...cookie?{Cookie:cookie}:{}},body:body===undefined?undefined:JSON.stringify(body)});const response=await hub.fetch(req);return {status:response.status,body:await response.json(),cookie:response.headers.get('Set-Cookie')?.split(';')[0]};}
 const signup=username=>api('auth/signup',{username,password:'Only-for-the-local-fixture',device:'qa-delete-'+username,garage:{balance:0,owned:[],selected:'classic'}},undefined,username);
 const owner=await signup('DeleteOwner'),target=await signup('DeleteTarget'),other=await signup('KeepPlayer');for(const r of [owner,target,other])assert.equal(r.status,200,JSON.stringify(r.body));
 const O=owner.body.account.id,T=target.body.account.id,K=other.body.account.id,now=Date.now(),pair=[T,K].sort().join(':'),keepPair=[O,K].sort().join(':');hub.env.OWNER_ACCOUNT_ID=O;
 const map=globalThis.IslaMaker.fresh('grass',1024),preview='data:image/jpeg;base64,YQ==';
 async function draft(cookie,name){const r=await api('drafts/save',{slot:0,name,description:'Delete fixture',document:map,preview},cookie);assert.equal(r.status,200,JSON.stringify(r.body));return r.body.map.id;}
 const M=await draft(target.cookie,'Delete map'),N=await draft(other.cookie,'Keep map');
 // Add both matching and unrelated rows, including another player's interactions with the removed content.
 for(const [account,mid] of [[T,N],[K,M],[O,N]]){sql('INSERT INTO likes VALUES(?,?,?)',account,mid,now);sql('INSERT INTO v25_saved VALUES(?,?,?)',account,mid,now);sql('INSERT INTO comments VALUES(?,?,?,?,?)',crypto.randomUUID(),account,mid,'fixture',now);sql('INSERT INTO reports VALUES(?,?,?,?,?,?,?)',crypto.randomUUID(),account,mid,'other','fixture',now,0);sql('INSERT INTO plays(visitor,map,at) VALUES(?,?,?)',account,mid,now);sql('INSERT INTO v22_coins VALUES(?,?,?,?)',account,mid,1,now);sql('INSERT INTO v22_buildings VALUES(?,?,?,?)',account,mid,'building',now);sql('INSERT INTO v22_events VALUES(?,?,?,?,?,?,?)',account,crypto.randomUUID(),'fixture',mid,'building',1,now);}
 for(const [a,b] of [[T,K],[K,T],[K,O]])sql('INSERT INTO follows VALUES(?,?,?)',a,b,now);
 for(const [a,b] of [[T,K],[K,T],[K,O]])sql('INSERT INTO blocks VALUES(?,?,?)',a,b,now);
 for(const [p,a,b] of [[pair,T,K],[keepPair,O,K]])sql('INSERT INTO friendships VALUES(?,?,?,?,?,?)',p,a,b,a,'accepted',now);
 for(const [pid,author] of [['delete-post',T],['keep-post',K]])sql('INSERT INTO profile_posts VALUES(?,?,?,?,?)',pid,author,'fixture',now,0);
 for(const [a,p] of [[T,'keep-post'],[K,'delete-post'],[O,'keep-post']])sql('INSERT INTO post_likes VALUES(?,?,?)',a,p,now);
 for(const [mid,p,sender,recipient] of [['delete-message',pair,T,K],['keep-message',keepPair,O,K]])sql('INSERT INTO messages(id,pair,sender,recipient,text,at,nonce) VALUES(?,?,?,?,?,?,?)',mid,p,sender,recipient,'fixture',now,mid);
 for(const [a,p] of [[T,pair],[K,pair],[K,keepPair]])sql('INSERT INTO message_reads VALUES(?,?,?)',a,p,1);
 for(const [reporter,kind,targetId,author] of [[K,'post','delete-post',T],[T,'post','keep-post',K],[O,'message','delete-message',T],[O,'post','keep-post',K]])sql('INSERT INTO social_reports VALUES(?,?,?,?,?,?,?,?,?,?)',crypto.randomUUID(),reporter,kind,targetId,author,'fixture','other','',now,0);
 for(const [account,kind,subject,actor] of [[K,'map',M,T],[K,'post','delete-post',T],[K,'message','delete-message',T],[T,'post','keep-post',K],[O,'post','keep-post',K]])sql('INSERT INTO notifications(account,kind,target,actor,at) VALUES(?,?,?,?,?)',account,kind,subject,actor,now);
 for(const [run,account,mid] of [['delete-own-run',T,N],['delete-map-run',K,M],['keep-run',O,N]]){sql('INSERT INTO rewards VALUES(?,?,?,?,?,?,?)',run,account,mid,1,now,now,1);sql('INSERT INTO reward_events VALUES(?,?,?)',run+'-event',run,now);}
 for(const [bid,mid] of [['delete-backup',M],['keep-backup',N]])sql('INSERT INTO v24_map_backups VALUES(?,?,?,?,?,?,?,?)',bid,mid,'{}','','fixture','',1,now);
 sql('INSERT OR REPLACE INTO v25_online VALUES(?,?)',T,now);sql('INSERT INTO v24_presence VALUES(?,?,?)','account:'+T,now,'islands');sql('INSERT INTO v224_vault_claims VALUES(?,?,?,?,?)',T,'fixture-code','aura',1,now);
 sql('INSERT INTO account_grants VALUES(?,?,?,?)','keep-old-grant',T,7,now);sql('INSERT INTO v22_grants VALUES(?,?,?,?,?)','keep-v22-grant',T,8,9,now);sql('INSERT INTO v25_operations VALUES(?,?,?,?)','keep-old-operation',O,T,now);sql('INSERT INTO v24_audit VALUES(?,?,?,?,?,?)','keep-old-audit',O,'Fixture',T,'Historical record',now);
 const deletion={id:T,confirm:'DeleteTarget',mapCount:1};
 assert.equal((await api('admin/v24/account/delete',deletion,target.cookie)).status,403);
 assert.equal((await api('admin/v24/account/delete',{...deletion,confirm:'Wrong'},owner.cookie)).status,409);
 assert.equal((await api('admin/v24/account/delete',{...deletion,mapCount:0},owner.cookie)).status,409);
 assert.equal((await api('admin/v24/account/delete',{id:O,confirm:'DeleteOwner',mapCount:0},owner.cookie)).status,403);
 const before={comments:count('comments'),likes:count('likes'),maps:count('maps'),notifications:count('notifications')};
 db.exec(`CREATE TRIGGER reject_delete BEFORE DELETE ON accounts WHEN OLD.username='DeleteTarget' BEGIN SELECT RAISE(ABORT,'fixture rollback'); END;`);
 assert.equal((await api('admin/v24/account/delete',deletion,owner.cookie)).status,500);
 for(const [table,n] of Object.entries(before))assert.equal(count(table),n,table+' must roll back if deletion fails');assert.equal(count('accounts','id=?',T),1);db.exec('DROP TRIGGER reject_delete');
 const result=await api('admin/v24/account/delete',deletion,owner.cookie);assert.equal(result.status,200,JSON.stringify(result.body));
 assert.equal(count('accounts','id=?',T),0);assert.equal(count('accounts'),2);assert.equal(count('maps'),1);assert.equal(count('maps','id=?',N),1);
 for(const table of ['likes','comments','reports','plays','v25_saved','v22_coins','v22_buildings','v22_events','follows','blocks','friendships','profile_posts','post_likes','messages','message_reads','social_reports','notifications','rewards','reward_events','v24_map_backups'])assert.equal(count(table),1,table+' retains only unrelated data');
 for(const table of ['sessions','recovery_keys','v25_online','v224_vault_claims'])assert.equal(count(table,'account=?',T),0,table+' cleaned');assert.equal(count('v24_presence','id=?','account:'+T),0);
 for(const table of ['account_grants','v22_grants','v25_devices','v25_guest_imports'])assert.equal(count(table,'account=?',T),1,table+' history retained');assert.equal(count('v25_operations','target=?',T),1);assert.equal(count('v24_audit','target=?',T),2,'old audit plus successful deletion only');
 const gone=await api('me',undefined,target.cookie);assert.equal(gone.status,200);assert.equal(gone.body.account,null,'deleted login session is invalid');
 db.close();fs.unlinkSync(out);console.log('PASS V2.5 account deletion: owner protection, exact confirmation, atomic rollback, dependent cleanup, unrelated content preserved, device/import/grant/audit history retained.');
})().catch(e=>{console.error(e);process.exitCode=1;});
