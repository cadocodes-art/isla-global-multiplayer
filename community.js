import {connect29,enabled29,wins29} from './race29-server.js';
import releaseManifest from './playtest-meta.json';
import {maintenancePage,maintenanceResponse} from './maintenance.js';
import {canRelease,sameBuild} from './playtest-router.js';
import {route28,init28,is28,exploration28,lifetime28,map28,stars28,credit28} from './v28-server.js';
import './v28-models.js';
import {installPlaytest,isPlaytester,playtestAccountRoute,seedPlaytestAccount} from './playtest-accounts.js';
import {installV25,v25Route,deviceKey,guestGarage,notifySocial,notifyFollowers,notificationEventTime} from './v25-community.js';
import {installAdmin,adminRoute,adminAlarm,audit} from './v24-admin.js';
import {installLeaderboard,leaderboard,profileRanks} from './v23-leaderboard.js';
import {installV22,v22Route,rewardProfile} from './v22-economy.js';
import {installSocial,socialRoute,socialAffinity,notifyMapPlay} from './social.js';
import {DurableObject} from 'cloudflare:workers';
import {scrypt as nodeScrypt, timingSafeEqual} from 'node:crypto';
import '../public/maker-core.js';
import '../public/v24-shared.js';
globalThis.IslaV24.register(globalThis.IslaMaker);
globalThis.IslaV24.register(globalThis.IslaMaker28);
import '../public/player-rules.js';
const M=globalThis.IslaMaker,DAY=86400000,COOKIE='__Host-isla_session';
const prices=globalThis.IslaV22.prices;
const json=(v,status=200,headers={})=>Response.json(v,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const retryLater=seconds=>{const retryAfter=Math.max(1,Math.ceil(seconds));throw Object.assign(Error('Too many attempts. Try again in '+Math.floor(retryAfter/60)+':'+String(retryAfter%60).padStart(2,'0')+'.'),{status:429,retryAfter});};
const clean=(v,max)=>{if(typeof v!=='string'||v.trim().length<1||v.length>max)fail('Use between 1 and '+max+' characters.');return v.trim();};
const uid=()=>crypto.randomUUID(),hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('');
const digest=async s=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
const emptyGarage=()=>({balance:0,earned:0,bestChain:0,iscoins:0,upgrades:{},levels:{},trailColor:'#a5d8ef',showIscoins:true,owned:[],starterPending:true,selected:'classic',colors:{}});
export const censor=text=>text.replace(/f[\W_]*u[\W_]*c[\W_]*k(?:ing|ed|er|s)?|s[\W_]*h[\W_]*i[\W_]*t(?:ty|s)?|b[\W_]*i[\W_]*t[\W_]*c[\W_]*h(?:es)?|c[\W_]*u[\W_]*n[\W_]*t|\b(?:asshole|bastard|dick|pussy|cock|nigg\w*|fagg\w*|damn|hell)\b/gi,'****');
function validatePassword(p){if(typeof p!=='string'||p.length<12||p.length>128)fail('Use a password with 12–128 characters.');}
export const passwordHash=(password,salt=hex(crypto.getRandomValues(new Uint8Array(16))))=>new Promise((resolve,reject)=>nodeScrypt(password,salt,32,{N:16384,r:8,p:5,maxmem:32*1024*1024},(e,k)=>e?reject(e):resolve(salt+':'+hex(k))));
export async function passwordMatches(password,stored){if(typeof password!=='string'||password.length>128)return false;const salt=stored.split(':')[0],actual=await passwordHash(password,salt);return actual.length===stored.length&&timingSafeEqual(new TextEncoder().encode(actual),new TextEncoder().encode(stored));}
export class CommunityHub extends DurableObject {
 constructor(ctx,env){super(ctx,env);this.ctx=ctx;this.env=env;this.db=ctx.storage.sql;this.queue=Promise.resolve();ctx.blockConcurrencyWhile(async()=>{this.playtestRelease=await ctx.storage.get('playtest-channel')||null;
  this.db.exec(`CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,username TEXT NOT NULL,username_key TEXT UNIQUE,email TEXT UNIQUE,password TEXT NOT NULL,verified INTEGER DEFAULT 0,mood TEXT DEFAULT 'summer',show_aura INTEGER DEFAULT 1,garage TEXT NOT NULL,created INTEGER,last_comment INTEGER DEFAULT 0,imported INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS maker_merges(id TEXT PRIMARY KEY,owner TEXT NOT NULL,name TEXT,preview TEXT,parts INTEGER,document TEXT,updated INTEGER);
CREATE INDEX IF NOT EXISTS maker_merge_owner ON maker_merges(owner);
CREATE TABLE IF NOT EXISTS maker_documents(key TEXT,part INTEGER,ref TEXT,data TEXT,created INTEGER,PRIMARY KEY(key,part));
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,account TEXT,expires INTEGER);
CREATE TABLE IF NOT EXISTS recovery_keys(account TEXT PRIMARY KEY,hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS codes(email TEXT,purpose TEXT,hash TEXT,expires INTEGER,tries INTEGER DEFAULT 0,PRIMARY KEY(email,purpose));
CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY,at INTEGER,count INTEGER);
CREATE TABLE IF NOT EXISTS account_grants(id TEXT PRIMARY KEY,account TEXT NOT NULL,amount INTEGER NOT NULL,applied INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS maps(id TEXT PRIMARY KEY,owner TEXT,slot INTEGER,kind TEXT,name TEXT,description TEXT,draft TEXT,preview TEXT,published TEXT,published_preview TEXT,revision INTEGER DEFAULT 0,approved INTEGER DEFAULT 0,approved_at INTEGER DEFAULT 0,published_at INTEGER DEFAULT 0,updated INTEGER,deleted INTEGER DEFAULT 0,hidden INTEGER DEFAULT 0,source TEXT,source_name TEXT,fingerprint TEXT);
CREATE TABLE IF NOT EXISTS maker_covers(map TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS likes(account TEXT,map TEXT,at INTEGER,PRIMARY KEY(account,map));
CREATE TABLE IF NOT EXISTS follows(account TEXT,creator TEXT,at INTEGER,PRIMARY KEY(account,creator));
CREATE TABLE IF NOT EXISTS comments(id TEXT PRIMARY KEY,account TEXT,map TEXT,text TEXT,at INTEGER);
CREATE TABLE IF NOT EXISTS plays(visitor TEXT,map TEXT,at INTEGER,PRIMARY KEY(visitor,map,at));
CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY,account TEXT,map TEXT,reason TEXT,detail TEXT,at INTEGER,resolved INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS rewards(id TEXT PRIMARY KEY,account TEXT,map TEXT,revision INTEGER,at INTEGER,last INTEGER,total INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS reward_events(id TEXT PRIMARY KEY,run TEXT,at INTEGER);
CREATE INDEX IF NOT EXISTS maps_owner ON maps(owner,deleted);CREATE INDEX IF NOT EXISTS plays_recent ON plays(at);CREATE INDEX IF NOT EXISTS comments_map ON comments(map,at);`);
  installSocial(this);installLeaderboard(this);installAdmin(this);installV25(this);installPlaytest(this);
  this.maintenance=!this.playtestRelease&&this.one("SELECT value FROM v24_admin_meta WHERE key='maintenance'")?.value===1;
  this.db.exec('CREATE TABLE IF NOT EXISTS isla_owner_access(session TEXT PRIMARY KEY,proof TEXT,until_ms INTEGER)');
  this.db.exec('CREATE TABLE IF NOT EXISTS isla_public_release(slot INTEGER PRIMARY KEY,id TEXT,version TEXT,build TEXT,size INTEGER,at INTEGER)');
  this.db.exec('CREATE TABLE IF NOT EXISTS isla_public_client(part INTEGER PRIMARY KEY,data BLOB)');
  this.publicRelease=this.playtestRelease?null:this.one('SELECT id,version,build,size,at FROM isla_public_release WHERE slot=1')||null;
  this.applyAccountGrants();installV22(this);if(is28(this))init28(this);
  if(!await ctx.storage.getAlarm())await ctx.storage.setAlarm(Date.now()+DAY);
 });}
 rows(q,...a){return [...this.db.exec(q,...a)];}one(q,...a){return this.rows(q,...a)[0];}
 count(q,...a){return Number(this.one(q,...a)?.n||0);}
 applyAccountGrants(){
  // Owner-requested credit, pinned to the existing account ID. No public claim route.
  const grant={id:'momster-500k-2026-10-18',account:'b2d58971-f977-47c6-8c22-1b9e4debbd04',amount:500000};
  this.ctx.storage.transactionSync(()=>{
   if(this.one('SELECT 1 FROM account_grants WHERE id=?',grant.id))return;
   const a=this.one('SELECT garage FROM accounts WHERE id=? AND verified=1',grant.account);if(!a)return;
   const g=JSON.parse(a.garage);g.balance=Math.min(1e12,g.balance+grant.amount);g.earned=Math.min(1e12,g.earned+grant.amount);
   this.db.exec('UPDATE accounts SET garage=? WHERE id=?',JSON.stringify(g),grant.account);
   this.db.exec('INSERT INTO account_grants VALUES(?,?,?,?)',grant.id,grant.account,grant.amount,Date.now());
  });
 }
 // Ownership is granted only by the deployment operator, never by public signup.
 owner(a){return !!a?.verified&&!!this.env.OWNER_ACCOUNT_ID&&a.id===this.env.OWNER_ACCOUNT_ID.trim();}
 async newRecovery(a){const raw=hex(crypto.getRandomValues(new Uint8Array(16))).toUpperCase();this.db.exec('INSERT OR REPLACE INTO recovery_keys VALUES(?,?)',a.id,await digest(a.id+':'+raw));return raw.match(/.{4}/g).join('-');}
 async loginWithRecovery(a,remember=true,rotate=false){const recoveryCode=rotate||!this.one('SELECT 1 FROM recovery_keys WHERE account=?',a.id)?await this.newRecovery(a):null;const response=await this.login(a,remember);return json({...await response.json(),...(recoveryCode?{recoveryCode}:{})},200,{'Set-Cookie':response.headers.get('Set-Cookie')});}
 limitWait(key,max,period){const row=this.one('SELECT * FROM limits WHERE key=?',key);return row&&row.count>=max?Math.max(0,Math.ceil((row.at+period-Date.now())/1000)):0;}
 // The general 240/minute gate is shared by polling and mutations. Lease
 // small blocks from its existing durable counter. A synchronous debit
 // happens BEFORE use, with no awaits between the read and the write.
 // On eviction an unused tail is forfeited, never reissued during the
 // same window. Login, PIN, recovery, chat and reward gates stay exact.
 apiLimit(ip,now){
  const key='api:'+ip,max=240,period=60000;
  const leases=this.apiLeases??=new Map();
  const cached=leases.get(key);
  if(cached&&now<cached.until&&cached.left>0){cached.left--;return;}
  const saved=this.one('SELECT at,count FROM limits WHERE key=?',key);
  const current=saved&&now<saved.at+period;
  const at=current?saved.at:now,used=current?saved.count:0;
  if(used>=max)retryLater((at+period-now)/1000);
  // Smaller blocks on the approach to the ceiling.
  const debit=Math.min(12,Math.max(1,Math.floor((max-used)/4)));
  this.db.exec('INSERT INTO limits(key,at,count) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET at=excluded.at,count=excluded.count',key,at,used+debit);
  leases.delete(key);
  if(leases.size>=2048){
   for(const [k,v] of leases)if(!v.left||now>=v.until)leases.delete(k);
   if(leases.size>=2048)leases.delete(leases.keys().next().value);
  }
  leases.set(key,{until:at+period,left:debit-1});
 }
 limit(key,max,period){
  const now=Date.now(),row=this.one('SELECT * FROM limits WHERE key=?',key);
  if(!row)this.db.exec('INSERT INTO limits VALUES(?,?,1)',key,now);
  else if(now-row.at>=period)this.db.exec('UPDATE limits SET at=?,count=1 WHERE key=?',now,key);
  else{
   if(row.count>=max)retryLater((row.at+period-now)/1000);
   this.db.exec('UPDATE limits SET count=count+1 WHERE key=?',key);
  }
 }
 async session(request){const token=request.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-isla_session=([^;]+)/)?.[1];if(!token||token.length>200)return null;const hash=await digest(token);return this.one('SELECT a.* FROM accounts a JOIN sessions s ON s.account=a.id WHERE s.token=? AND s.expires>? AND a.verified=1',hash,Date.now())||null;}
 async login(a,remember=true){const token=uid()+uid();await this.db.exec('INSERT INTO sessions VALUES(?,?,?)',await digest(token),a.id,Date.now()+(remember?30:1)*DAY);return json({account:this.profile(a,a),garage:JSON.parse(a.garage)},200,{'Set-Cookie':`${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax${remember?'; Max-Age=2592000':''}`});}
 profile(a,viewer){if(!a)return null;const own=viewer?.id===a.id,stars=this.count('SELECT COUNT(*) n FROM maps WHERE owner=? AND approved=1 AND published IS NOT NULL AND deleted=0 AND hidden=0',a.id),g=JSON.parse(a.garage);return {...rewardProfile(g,own),...(enabled29(this)?{raceWins:wins29(this,a.id)}:{}),id:a.id,username:a.username,isOwner:this.owner(a),playtester:isPlaytester(this,a),online:!!this.one('SELECT 1 FROM v25_online WHERE account=? AND seen>?',a.id,Date.now()-75000),stars,mood:a.mood,showAura:!!a.show_aura,aura:is28(this)?(g.earned||0):a.show_aura||own?g.balance:null,...(is28(this)?{...stars28(this,a.id),iscoins:lifetime28(this,a)}:{}),followers:this.count('SELECT COUNT(*) n FROM follows WHERE creator=?',a.id),following:!!viewer&&!!this.one('SELECT 1 FROM follows WHERE account=? AND creator=?',viewer.id,a.id),...(own?{owner:this.owner(a),imported:!!a.imported,recoveryReady:!!this.one('SELECT 1 FROM recovery_keys WHERE account=?',a.id)}:{})};}

 // Keep large drafts and published versions out of the same SQL row. Copies
 // and owner backups can hold the same immutable reference.
 storeDocument(map,library=false){
   const raw=library?JSON.stringify(map):M.compact(map);
   if(raw.length<210000)return raw;
   const key=uid(),ref=JSON.stringify({template:map.template,chunk266:key});
   let i=0;for(let start=0;start<raw.length;){
    let end=Math.min(start+145000,raw.length);
    if(end<raw.length&&/[\uD800-\uDBFF]/.test(raw[end-1]))end--;
    this.db.exec('INSERT INTO maker_documents VALUES(?,?,?,?,?)',key,i++,ref,raw.slice(start,end),Date.now());start=end;
   }
   return ref
 }
 readDocument(raw){
   const v=JSON.parse(raw);if(!v.chunk266)return v;
   const rows=this.rows('SELECT data FROM maker_documents WHERE key=? ORDER BY part',v.chunk266);
   if(!rows.length)fail('Could not load all the parts of this creation.');
   return JSON.parse(rows.map(r=>r.data).join(''))
 }
 collectDocuments(now){
   const keys=this.rows('SELECT key,ref FROM maker_documents WHERE part=0 AND created<? ORDER BY created LIMIT 24',now-DAY);
   for(const t of keys){
    if(!this.one('SELECT 1 FROM maps WHERE draft=? OR published=? LIMIT 1',t.ref,t.ref)&&!this.one('SELECT 1 FROM v24_map_backups WHERE document=? LIMIT 1',t.ref)&&!this.one('SELECT 1 FROM maker_merges WHERE document=? LIMIT 1',t.ref))
      this.db.exec('DELETE FROM maker_documents WHERE key=?',t.key);
    else this.db.exec('UPDATE maker_documents SET created=? WHERE key=? AND part=0',now,t.key)
   }
 }
 mergeLibrary(a,method,url,body,now){
  const pick='SELECT id,name,preview,parts,updated FROM maker_merges WHERE owner=?';
  const list=()=>this.rows(pick+' ORDER BY updated DESC,id',a.id);
  const id=method==='GET'?url.searchParams.get('id'):body.id;
  if(method==='GET'&&!id)return json({items:list()});
  const m=id&&typeof id==='string'?this.one('SELECT * FROM maker_merges WHERE owner=? AND id=?',a.id,id):null;
  if(id&&!m)fail('Merge not found.',404);
  if(method==='GET')return json({clip:this.readDocument(m.document)});
  if(method!=='POST')fail('Use a POST request.',405);
  this.limit('merge:'+a.id,90,60000);
  if(m&&body.updated!==m.updated)fail('This merge changed on another device. Open Merges again.',409);
  const updated=Math.max(now,(m?.updated||0)+1);
  if(body.action==='delete'&&m)this.db.exec('DELETE FROM maker_merges WHERE owner=? AND id=?',a.id,id);
  else if(body.action==='rename'&&m)this.db.exec('UPDATE maker_merges SET name=?,updated=? WHERE owner=? AND id=?',clean(body.name,30),updated,a.id,id);
  else if(body.action==='save'){
    if(!m&&this.count('SELECT COUNT(*) n FROM maker_merges WHERE owner=?',a.id)>=M.slots)fail('All 40 slots are full. Update or delete a saved merge.');
    const name=clean(body.name,30),preview=this.preview(body.preview);
    let data;try{data=M.validMerge(body.clip)}catch(e){fail(e.message)}
    this.ctx.storage.transactionSync(()=>{
     const document=this.storeDocument(data,true);
     if(m)this.db.exec('UPDATE maker_merges SET name=?,preview=?,parts=?,document=?,updated=? WHERE id=? AND owner=?',name,preview,data.objects.length,document,updated,id,a.id);
     else this.db.exec('INSERT INTO maker_merges VALUES(?,?,?,?,?,?,?)',uid(),a.id,name,preview,data.objects.length,document,updated);
    })
  }else fail('Choose a saved merge.');
  if(m&&m.document.startsWith('{"template":')&&m.document.length<125&&body.action!=='rename'){
    const k=JSON.parse(m.document).chunk266;if(k)this.db.exec('DELETE FROM maker_documents WHERE key=?',k)
  }
  return json({items:list()})
 }
 mapInfo(m,viewer){const creator=this.one('SELECT * FROM accounts WHERE id=?',m.owner);return {...(is28(this)?map28(this,m):{}),id:m.id,name:m.name,description:m.description,preview:m.published_preview||m.preview,creator:this.profile(creator,viewer),approved:!!m.approved,revision:m.revision,likes:this.count('SELECT COUNT(*) n FROM likes WHERE map=?',m.id),comments:this.count('SELECT COUNT(*) n FROM comments WHERE map=?',m.id),plays:this.count('SELECT COUNT(*) n FROM plays WHERE map=?',m.id),saved:!!viewer&&!!this.one('SELECT 1 FROM v25_saved WHERE account=? AND map=?',viewer.id,m.id),liked:!!viewer&&!!this.one('SELECT 1 FROM likes WHERE map=? AND account=?',m.id,viewer.id),source:m.source?{id:m.source,name:m.source_name}:null,at:m.published_at,updated:m.updated};}
 draftInfo(m,brief=false){return {id:m.id,slot:m.slot,kind:m.kind,name:m.name,description:m.description,document:brief?undefined:this.readDocument(m.draft),pinned:!brief&&!!this.one("SELECT 1 FROM maker_covers WHERE map=?",m.id),preview:m.preview,deleted:m.deleted,expires:m.deleted?m.deleted+5*DAY:null,published:!!m.published,approved:!!m.approved,revision:m.revision,updated:m.updated,source:m.source?{id:m.source,name:m.source_name}:null};}
 // Bind an unlock to the signed-in session on this hub. No PIN or grant
 // is written to the database, browser storage, URLs, or audit log.
 checkOwnerPin(a,pin){
  if(!this.owner(a))fail('Sign in as the owner.',403);
  const secret=this.env.ISLA_RELEASE_PIN;
  if(typeof secret!=='string'||!/^\d{6}$/.test(secret))fail('Set the six-digit ISLA_RELEASE_PIN secret in Cloudflare first.',503);
  const bucket='owner-pin:'+a.id,period=900000,wait=this.limitWait(bucket,5,period);
  if(wait)retryLater(wait);
  const encoder=new TextEncoder();
  if(typeof pin!=='string'||!/^\d{6}$/.test(pin)||!timingSafeEqual(encoder.encode(pin),encoder.encode(secret))){
   this.limit(bucket,5,period);
   const remaining=this.limitWait(bucket,5,period);
   if(remaining)retryLater(remaining);
   fail('Incorrect owner PIN.',403);
  }
  this.db.exec('DELETE FROM limits WHERE key=?',bucket);
 }
 async dashboardAccess(request,a){
  if(!this.owner(a))fail('Sign in as the owner.',403);
  const proof=request.headers.get('X-ISLA-Owner');
  if(!proof||proof.length>96)return false;
  const session=await this.ownerSession(request);
  return !!this.one('SELECT 1 FROM isla_owner_access WHERE session=? AND proof=? AND until_ms>?',session,await digest(proof),Date.now());
 }
 async ownerSession(request){
  const cookie=request.headers.get('Cookie')||'';
  return digest(cookie.match(/(?:^|;\s*)__Host-isla_session=([^;]+)/)?.[1]||'');
 }
 async unlockDashboard(request,a,pin){
  this.checkOwnerPin(a,pin);
  const session=await this.ownerSession(request),proof=uid()+uid(),hash=await digest(proof);
  const until=Date.now()+10*60000;
  this.db.exec('DELETE FROM isla_owner_access WHERE until_ms<=?',Date.now());
  this.db.exec('INSERT OR REPLACE INTO isla_owner_access(session,proof,until_ms) VALUES(?,?,?)',session,hash,until);
  return json({proof,until});
 }

 // Public versions use the regular hub. Test accounts, maps and test ratings
 // stay in the playtest hub, even after the client has been released.
 async internalMaintenance(){return !!this.maintenance;}
 async internalPublicVersion(){
  if(this.playtestRelease)throw Error('Expected regular ISLA');
  if(this.maintenance)return {maintenance:true,version:this.publicRelease?.version||'2.7'};
  const m=this.publicRelease;
  return m?{id:m.id,version:m.version,build:m.build}:null;
 }
 async publishUpdate(request,body,a){
  if(this.playtestRelease||!this.owner(a))fail('Only the owner can publish from regular ISLA.',403);
  const next=releaseManifest.release;
  if(!canRelease(next,this.publicRelease)||!sameBuild(next,body))fail('This update is unavailable or has already been released. Refresh ISLA.',409);
  this.checkOwnerPin(a,body.pin);
  // Only the deployment determines the asset path, hash and version.
  const url=new URL('/playtest/'+next.id+'/isla-client.bin',request.url);
  const file=await this.env.ASSETS.fetch(new Request(url,{headers:{'Accept-Encoding':'identity'}}));
  if(!file.ok)fail('The release file is missing. Nothing was published.',503);
  const bytes=await file.arrayBuffer();
  if(bytes.byteLength!==next.size||hex(await crypto.subtle.digest('SHA-256',bytes))!==next.build)
   fail('The release file is incomplete. Nothing was published.',503);
  if(!canRelease(next,this.publicRelease))fail('This version is already live.',409);
  init28(this);
  const at=Date.now(),record={id:next.id,version:next.version,build:next.build,size:next.size,at};
  this.ctx.storage.transactionSync(()=>{
   this.db.exec('DELETE FROM isla_public_client');
   for(let offset=0;offset<bytes.byteLength;offset+=120000){
    this.db.exec('INSERT INTO isla_public_client (part,data) VALUES (?,?)',offset,bytes.slice(offset,offset+120000));
   }
   this.db.exec('INSERT OR REPLACE INTO isla_public_release (slot,id,version,build,size,at) VALUES (1,?,?,?,?,?)',record.id,record.version,record.build,record.size,record.at);
   audit(this,a,'public-release',record.build,'V'+record.version);
  });
  this.publicRelease=record;
  this.publicBytes=bytes;
  return json({ok:true,version:record.version});
 }
 publicPage(request){
  if(this.maintenance)return maintenancePage(request);
  if(this.playtestRelease||!this.publicRelease)return new Response(null,{status:204});
  const meta=this.publicRelease,headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-ISLA-Version':meta.version};
  if(request.method==='HEAD')return new Response(null,{headers});
  if(!this.publicBytes){
   const data=new Uint8Array(meta.size);let offset=0;
   for(const row of this.db.exec('SELECT part,data FROM isla_public_client ORDER BY part')){
    if(row.part!==offset)throw Error('Incomplete public client');
    const chunk=new Uint8Array(row.data);
    data.set(chunk,offset);offset+=chunk.length;
   }
   if(offset!==meta.size)throw Error('Incomplete public client');
   this.publicBytes=data.buffer;
  }
  const html=new Blob([this.publicBytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(html,{headers});
 }

 async fetch(request){
  // The status light is an in-memory read, outside presence and rate-limit writes.
  if(request.method==='GET'&&new URL(request.url).pathname==='/api/maintenance')return json({maintenance:!!this.maintenance});
  if(['GET','HEAD'].includes(request.method)&&new URL(request.url).pathname==='/_isla/page')return this.publicPage(request);
  const run=()=>this.handle(request).catch(e=>json({error:e.status?e.message:'Something went wrong. Please try again.',...(e.retryAfter?{retryAfter:e.retryAfter}:{})},e.status||500,e.retryAfter?{'Retry-After':String(e.retryAfter)}:{}));const response=this.queue.then(run,run);this.queue=response.then(()=>{});return response;}
 async handle(request){
  const url=new URL(request.url),path=url.pathname.replace(/^\/api\//,''),method=request.method,now=Date.now(),ip=request.headers.get('CF-Connecting-IP')||'local';
  if(!['GET','POST'].includes(method))fail('Method not allowed.',405);
  if(method==='POST'&&(request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.startsWith('application/json')))fail('Request origin not allowed.',403);
  if(this.maintenance&&!['owner/login','owner/maintenance','auth/logout'].includes(path))return maintenanceResponse();
  if(path==='owner/maintenance'&&method==='GET'){
   if(this.playtestRelease)fail('Use regular ISLA for maintenance.',403);
   return json({owner:this.owner(await this.session(request)),maintenance:!!this.maintenance});
  }
  if(path==='owner/login'&&(!this.maintenance||this.playtestRelease))fail('Open regular ISLA to sign in.',409);
  this.apiLimit(ip,now);let body={};if(method==='POST'){const reader=request.body?.getReader();let bytes=0,chunks=[];if(reader)while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.length;if(bytes>(path.startsWith('owner/')?1024:['drafts/save','merges','admin/v24/map/save'].includes(path)? (is28(this)?21000000:10500000):4200000)){await reader.cancel();fail('This map is too large.',413);}chunks.push(value);}try{body=JSON.parse(new TextDecoder().decode((()=>{const buffer=new Uint8Array(bytes);let offset=0;for(const chunk of chunks){buffer.set(chunk,offset);offset+=chunk.length;}return buffer;})()));}catch{fail('Invalid request.');}}
  if(!body||typeof body!=='object'||Array.isArray(body))fail('Invalid request.');
  const M=is28(this)?globalThis.IslaMaker28:globalThis.IslaMaker;
  const prices=is28(this)?globalThis.IslaV28Models.prices:globalThis.IslaV22.prices;
  const a=await this.session(request),need=()=>{if(!a)fail('Sign in to do that.',401);return a;},admin=()=>{need();if(!this.owner(a))fail('Only the owner can approve and moderate maps.',403);};
  if(path==='race29'){need();return connect29(this,request,a);}
  if(path==='owner/maintenance'){
   if(method!=='POST')fail('Use the confirmation window.',405);
   if(this.playtestRelease||!this.owner(a))fail('Sign in as the owner in regular ISLA.',403);
   if(typeof body.maintenance!=='boolean')fail('Choose an explicit game state.');
   if(this.maintenance===body.maintenance)fail('The game status changed. Refresh and check again.',409);
   this.checkOwnerPin(a,body.pin);
   this.ctx.storage.transactionSync(()=>{
    this.db.exec("INSERT INTO v24_admin_meta(key,value) VALUES('maintenance',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",body.maintenance?1:0);
    audit(this,a,'maintenance','ISLA',body.maintenance?'Game disabled':'Game enabled');
   });
   this.maintenance=body.maintenance;
   return json({ok:true,maintenance:this.maintenance});
  }
  if(path==='owner/release'||path==='owner/unlock'){
   if(method!=='POST')fail('Use the confirmation window.',405);
   if(!this.owner(a))fail('Sign in as the owner.',403);
   return path==='owner/release'?this.publishUpdate(request,body,a):this.unlockDashboard(request,a,body.pin);
  }
  if(path.startsWith('admin/')||(method==='POST'&&(path==='v28/news'||path==='v28/published/tier'))){
   admin();
   if(!await this.dashboardAccess(request,a))fail('Enter the owner PIN to continue.',423);
  }
  // Friends time out after 75 s. Refresh at most once every 30 s even
  // while notifications, chat and exploration are all polling. Keep the
  // pulse response for older clients without repeating its database write.
  if(a&&path!=='owner/login'&& !this.maintenance){
   const pulses=this.onlinePulses??=new Map();
   if((pulses.get(a.id)||0)<=now){
    const seen=this.one('SELECT seen FROM v25_online WHERE account=?',a.id)?.seen;
    const due=seen===undefined||now-seen>=30000;
    if(due)this.db.exec('INSERT INTO v25_online(account,seen) VALUES(?,?) ON CONFLICT(account) DO UPDATE SET seen=excluded.seen',a.id,now);
    if(pulses.size>=2048)pulses.clear();
    pulses.set(a.id,(due?now:seen)+30000);
   }
  }
  if(path==='presence/pulse'&&method==='POST'){need();return json({ok:true});}
  if(this.playtestRelease==='v28'&&(path==='v28/published'||path==='v28/published/tier'||path==='maps/document'||path==='maps/detail')){
   const review=await this.publishedReview(request,url,path,method,body,a,admin);
   if(review)return review;
  }
  const extra=await route28(this,{path,method,url,body,a,need,admin,censor,now});if(extra!==null)return json(extra);
  if(path==='merges'){need();return this.mergeLibrary(a,method,url,body,now)}
  if(path==='drafts/item'&&method==='GET'){need();return json({map:this.draftInfo(this.owned(url.searchParams.get('id'),a))})}
  const v25Result=await v25Route(this,{path,method,url,body,a,need,admin});if(v25Result!==null)return json(v25Result);
  const ownerResult=await adminRoute(this,{path,method,url,body,a,admin,censor});if(ownerResult!==null)return json(ownerResult);
  const v22=await v22Route(this,{path,method,url,body,a,need});if(v22!==null)return json(v22);
  const social=await socialRoute(this,{path,method,url,body,a,need,admin,censor});if(social!==null)return json(social);
  const ptResult=playtestAccountRoute(this,{path,method,body,a,admin});if(ptResult)return json(ptResult);
  if(path==='me'&&method==='GET')return json({account:a&&is28(this)?{...this.profile(a,a),exploration:exploration28(this,a.id)}:this.profile(a,a),garage:a?JSON.parse(a.garage):null,authMode:'password-recovery'});
  if(path==='auth/signup'&&method==='POST'){
   this.limit('signup:'+ip,5,3600000);const username=clean(body.username,20),nameError=globalThis.IslaRules.validateName(username);if(nameError)fail(nameError);validatePassword(body.password);
   if(this.one('SELECT id FROM accounts WHERE username_key=?',username.toLowerCase()))fail('That username is already in use. Choose another or sign in.',409);
   const device=deviceKey(body);if(device&&this.count('SELECT COUNT(*) n FROM v25_devices WHERE device=?',device)>=3)fail('This browser has already created three accounts. Sign in to an existing account.',403);
   const id=uid(),password=await passwordHash(body.password),canImport=!!device&&!this.one('SELECT 1 FROM v25_guest_imports WHERE device=?',device),garage=canImport&&body.garage?guestGarage(this,body.garage):emptyGarage();
   this.ctx.storage.transactionSync(()=>{this.db.exec('INSERT INTO accounts(id,username,username_key,email,password,verified,garage,created,imported) VALUES(?,?,?,NULL,?,1,?,?,?)',id,username,username.toLowerCase(),password,JSON.stringify(garage),now,canImport&&body.garage?1:0);if(device)this.db.exec('INSERT INTO v25_devices VALUES(?,?,?)',device,id,now);if(canImport&&body.garage)this.db.exec('INSERT INTO v25_guest_imports VALUES(?,?)',device,id);});
   return this.loginWithRecovery(this.one('SELECT * FROM accounts WHERE id=?',id),body.remember!==false);
  }
  if(['auth/verify','auth/resend','auth/forgot'].includes(path)&&method==='POST')fail('ISLA now uses usernames, passwords and recovery codes. Refresh the game to continue.',410);
  if((path==='auth/login'||path==='owner/login')&&method==='POST'){
   const key=clean(body.username,254).toLowerCase();
   // Only failed sign-ins count. New keys discard the old successful-attempt lockouts.
   const nameBucket='login-failed-name:v2:'+key,ipBucket='login-failed-ip:v2:'+ip,period=600000;
   const wait=Math.max(this.limitWait(nameBucket,12,period),this.limitWait(ipBucket,60,period));if(wait)retryLater(wait);
   const user=this.one('SELECT * FROM accounts WHERE username_key=? OR email=?',key,key),hash=user?.password||'00000000000000000000000000000000:0000000000000000000000000000000000000000000000000000000000000000';
   if(!await passwordMatches(body.password,hash)||!user||(path==='owner/login'&&!this.owner(user))){this.limit(nameBucket,12,period);this.limit(ipBucket,60,period);fail('Incorrect username or password.',401);}
   this.db.exec('DELETE FROM limits WHERE key=?',nameBucket);
   if(path==='owner/login'){
    const session=await this.login(user,false);
    return json({ok:true},200,{'Set-Cookie':session.headers.get('Set-Cookie')});
   }
   // Legacy pending accounts can activate with their original password. Email no longer grants privileges.
   if(!user.verified){this.db.exec('UPDATE accounts SET verified=1 WHERE id=?',user.id);user.verified=1;}
   return this.loginWithRecovery(user,body.remember!==false);
  }
  if(path==='auth/reset'&&method==='POST'){
   this.limit('reset:'+ip,10,600000);const key=clean(body.username,254).toLowerCase();this.limit('reset-name:'+key,5,600000);validatePassword(body.password);
   const code=typeof body.code==='string'&&body.code.length<=80?body.code.replace(/[\s-]/g,'').toUpperCase():'';
   const user=this.one('SELECT * FROM accounts WHERE username_key=? OR email=?',key,key),saved=user&&this.one('SELECT hash FROM recovery_keys WHERE account=?',user.id);
   const actual=await digest((user?.id||'unknown')+':'+code),expected=saved?.hash||'0'.repeat(64);
   if(!/^[A-F0-9]{32}$/.test(code)||!timingSafeEqual(new TextEncoder().encode(actual),new TextEncoder().encode(expected))||!saved)fail('Incorrect username or recovery code.');
   this.db.exec('UPDATE accounts SET password=?,verified=1 WHERE id=?',await passwordHash(body.password),user.id);user.verified=1;
   this.db.exec('DELETE FROM sessions WHERE account=?',user.id);return this.loginWithRecovery(user,body.remember!==false,true);
  }
  if((path==='auth/password'||path==='auth/recovery')&&method==='POST'){
   need();this.limit('account-security:'+a.id,6,600000);if(!await passwordMatches(body.current,a.password))fail('Current password is incorrect.',401);
   if(path==='auth/password'){validatePassword(body.password);this.db.exec('UPDATE accounts SET password=? WHERE id=?',await passwordHash(body.password),a.id);}
   this.db.exec('DELETE FROM sessions WHERE account=?',a.id);return this.loginWithRecovery(a,true,true);
  }
  if(path==='auth/logout'&&method==='POST'){const token=request.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-isla_session=([^;]+)/)?.[1];if(token){const key=await digest(token);this.db.exec('DELETE FROM sessions WHERE token=?',key);this.db.exec('DELETE FROM isla_owner_access WHERE session=?',key);}return json({ok:true},200,{'Set-Cookie':`${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`});}
  if(path==='leaderboard'){need();if(method!=='GET')fail('Use a GET request.',405);return json(leaderboard(this,a,url));}
  if(path==='profile'&&method==='GET'){const user=this.one('SELECT * FROM accounts WHERE id=? AND verified=1',url.searchParams.get('id'));if(!user)fail('Account not found.',404);return json({account:{...this.profile(user,a),...(is28(this)?{showRanks:false,ranks:null,exploration:exploration28(this,user.id)}:profileRanks(this,user,a))}});}
  if(path==='profile'&&method==='POST'){need();if(body.showRanks!==undefined&&typeof body.showRanks!=='boolean')fail('Choose whether to show profile ranks.');if(!['summer','cosmic','snowy'].includes(body.mood)||typeof body.showAura!=='boolean')fail('Choose a valid profile mood.');if(a.mood!==body.mood||!!a.show_aura!==body.showAura)this.db.exec('UPDATE accounts SET mood=?,show_aura=? WHERE id=?',body.mood,body.showAura?1:0,a.id);if(typeof body.showRanks==='boolean')this.db.exec('INSERT INTO v23_profile_ranks VALUES(?,?) ON CONFLICT(account) DO UPDATE SET show_ranks=excluded.show_ranks WHERE v23_profile_ranks.show_ranks IS NOT excluded.show_ranks',a.id,body.showRanks?1:0);if(typeof body.showIscoins==='boolean'){const g=(is28(this)?globalThis.IslaV28Models:IslaV22).normalize(JSON.parse(a.garage));g.showIscoins=body.showIscoins;if(JSON.stringify(g)!==a.garage)this.db.exec('UPDATE accounts SET garage=? WHERE id=?',JSON.stringify(g),a.id);}return json({ok:true});}
  if(path==='follow'&&method==='POST'){need();if(body.id===a.id||!this.one('SELECT id FROM accounts WHERE id=? AND verified=1',body.id))fail('Choose another creator.');if(body.follow){const exists=this.one('SELECT 1 FROM follows WHERE account=? AND creator=?',a.id,body.id);if(!exists){const at=notificationEventTime(this,body.id,'follower',a.id,now);this.db.exec('INSERT INTO follows VALUES(?,?,?)',a.id,body.id,at);notifySocial(this,body.id,'follower',a.id,a.id,at);}}else this.db.exec('DELETE FROM follows WHERE account=? AND creator=?',a.id,body.id);return json({ok:true});}
  if(path==='drafts'&&method==='GET'){need();await this.purge();return json({maps:this.rows('SELECT id,slot,kind,name,description,preview,deleted,approved,revision,updated,source,source_name,published IS NOT NULL AS hasPublished FROM maps WHERE owner=? ORDER BY updated DESC',a.id).map(row=>this.draftInfo(url.searchParams.has('brief')?{...row,published:row.hasPublished}:this.owned(row.id,a,true),url.searchParams.has('brief')))});}
  if(path==='drafts/save'&&method==='POST'){
   need();const map=M.validate(body.document),name=typeof body.name==='string'&&body.name.trim()?clean(body.name,30):'',description=typeof body.description==='string'?body.description.trim():'';if(description.length>150)fail('Descriptions can have up to 150 characters.');if(censor(name)!==name||censor(description)!==description)fail('Remove profanity from the map name and description.');const preview=this.preview(body.preview),old=body.id?this.one('SELECT * FROM maps WHERE id=?',body.id):null;if(body.id&&!old)fail('Map not found.',404);if(old&&(old.owner!==a.id||old.deleted))fail('This map is not editable.',403);let slot=old?.slot;
   if(old&&body.updated!==old.updated)fail('This draft changed elsewhere. Save a copy to keep both versions.',409);
   if(!old){slot=Number(body.slot);if(!Number.isInteger(slot)||slot<0||slot>=50)fail('Choose one of your 50 map slots.');if(this.one("SELECT id FROM maps WHERE owner=? AND slot=? AND kind='original' AND deleted=0",a.id,slot))fail('That slot already has a map.',409);}
   const id=old?.id||uid();if(old)this.db.exec('UPDATE maps SET name=?,description=?,draft=?,preview=?,updated=? WHERE id=?',name,description,this.storeDocument(map),preview,Math.max(now,old.updated+1),id);else this.db.exec("INSERT INTO maps(id,owner,slot,kind,name,description,draft,preview,updated) VALUES(?,?,?,'original',?,?,?,?,?)",id,a.id,slot,name,description,this.storeDocument(map),preview,now);if(body.pinned===true)this.db.exec('INSERT OR IGNORE INTO maker_covers(map) VALUES(?)',id);else if(body.pinned===false)this.db.exec('DELETE FROM maker_covers WHERE map=?',id);return json({map:this.draftInfo(this.one('SELECT * FROM maps WHERE id=?',id))});
  }
  if(path==='drafts/rename'&&method==='POST'){need();const m=this.owned(body.id,a),name=clean(body.name,30),description=String(body.description||'').trim();if(censor(name)!==name||censor(description)!==description)fail('Remove profanity from the map name and description.');if(description.length>150)fail('Descriptions can have up to 150 characters.');this.db.exec('UPDATE maps SET name=?,description=?,updated=? WHERE id=?',name,description,Math.max(now,m.updated+1),m.id);return json({ok:true});}
  if(path==='drafts/delete'&&method==='POST'){need();const m=this.owned(body.id,a);this.db.exec('UPDATE maps SET deleted=?,approved=0 WHERE id=?',now,m.id);return json({ok:true});}
  if(path==='drafts/restore'&&method==='POST'){need();await this.purge();const m=this.owned(body.id,a,true);if(!m.deleted)fail('This map is not in the trash.');let slot=m.slot;if(m.kind==='original'){const used=new Set(this.rows("SELECT slot FROM maps WHERE owner=? AND kind='original' AND deleted=0",a.id).map(x=>x.slot));if(used.has(slot)){slot=Array.from({length:50},(_,i)=>i).find(i=>!used.has(i));if(slot===undefined)fail('Free a map slot before restoring this map.');}}this.db.exec('UPDATE maps SET deleted=0,slot=?,updated=? WHERE id=?',slot,now,m.id);return json({ok:true});}
  if(path==='maps/publish'&&method==='POST'){need();this.limit('publish:'+a.id,10,3600000);const m=this.owned(body.id,a);clean(m.name,30);if(censor(m.name)!==m.name||censor(m.description)!==m.description)fail('Remove profanity from the map name and description.');const map=M.validate(this.readDocument(m.draft)),height=M.field(map),sp=map.objects.find(o=>o.type==='spawn');if(M.spawnPoint(map).y<.3&&map.template!=='void')fail('Move the starting diamond onto dry land before sharing.');if(M.buildingPlans(map).some(b=>Math.hypot(b.x-sp.x,b.z-sp.z)<Math.hypot(b.w,b.d)/2+3))fail('Move the starting diamond clear of buildings.');const fingerprint=await digest(M.signature(map)),same=this.one('SELECT id,owner FROM maps WHERE fingerprint=? AND id<>? AND published IS NOT NULL',fingerprint,m.id);let source=m.source,sourceName=m.source_name;if(!source&&same){source=same.id;sourceName=this.one('SELECT username FROM accounts WHERE id=?',same.owner)?.username||'Original creator';}this.db.exec('UPDATE maps SET published=draft,published_preview=preview,revision=revision+1,approved=0,approved_at=0,published_at=COALESCE(NULLIF(published_at,0),?),updated=?,source=?,source_name=?,fingerprint=?,hidden=0 WHERE id=?',now,now,source||null,sourceName||null,fingerprint,m.id);if(is28(this))credit28(this,this.one('SELECT * FROM maps WHERE id=?',m.id));notifyFollowers(this,a.id,'map',m.id,m.revision+1);return json({map:this.mapInfo(this.one('SELECT * FROM maps WHERE id=?',m.id),a)});}
  if(path==='maps/copy'&&method==='POST'){need();this.limit('copy:'+a.id,30,3600000);if(this.count("SELECT COUNT(*) n FROM maps WHERE owner=? AND kind='copy' AND deleted=0",a.id)>=50)fail('Level copies has 50 slots. Delete a copy to make room.');const original=this.publicMap(body.id),id=uid(),creator=this.one('SELECT username FROM accounts WHERE id=?',original.owner);this.db.exec("INSERT INTO maps(id,owner,slot,kind,name,description,draft,preview,updated,source,source_name) VALUES(?,?,-1,'copy',?,?,?,?,?,?,?)",id,a.id,original.name,original.description,original.published,original.published_preview,now,original.source||original.id,original.source_name||creator.username);return json({id});}
  if(path==='maps/detail'&&method==='GET'){const m=this.publicMap(url.searchParams.get('id'));return json({map:this.mapInfo(m,a)});}
  if(path==='maps/document'&&method==='GET'){const m=this.publicMap(url.searchParams.get('id'));return json({document:this.readDocument(m.published),map:this.mapInfo(m,a)});}
  if(path==='maps/search'&&method==='GET')return this.search(url,a);
  if(path==='maps/like'&&method==='POST'){need();const m=this.publicMap(body.id);if(body.like)this.db.exec('INSERT OR IGNORE INTO likes VALUES(?,?,?)',a.id,m.id,now);else this.db.exec('DELETE FROM likes WHERE account=? AND map=?',a.id,m.id);return json({ok:true});}
  if(path==='maps/comments'&&method==='GET'){const m=this.publicMap(url.searchParams.get('id')),page=Math.max(0,Math.min(10000,Number(url.searchParams.get('page'))||0));return json({comments:this.rows('SELECT c.*,a.username FROM comments c JOIN accounts a ON a.id=c.account WHERE c.map=? ORDER BY c.at DESC LIMIT 20 OFFSET ?',m.id,page*20),more:this.count('SELECT COUNT(*) n FROM comments WHERE map=?',m.id)>(page+1)*20});}
  if(path==='maps/comment'&&method==='POST'){need();const m=this.publicMap(body.id),text=censor(clean(body.text,150));if(now-a.last_comment<20000)fail('Wait 20 seconds between comments.',429);this.db.exec('INSERT INTO comments VALUES(?,?,?,?,?)',uid(),a.id,m.id,text,now);this.db.exec('UPDATE accounts SET last_comment=? WHERE id=?',now,a.id);return json({ok:true});}
  if(path==='maps/report'&&method==='POST'){need();const m=this.publicMap(body.id);this.limit('report:'+a.id,10,3600000);if(![...globalThis.IslaSocialRules.mapReasons,'Stolen or copied content'].includes(body.reason))fail('Choose a report reason.');const detail=body.reason==='Other'?clean(body.detail,300):String(body.detail||'').slice(0,300);this.db.exec('INSERT INTO reports VALUES(?,?,?,?,?,?,0)',uid(),a.id,m.id,body.reason,detail,now);return json({ok:true});}
  if(path==='admin/reports'&&method==='GET'){admin();return json({reports:this.rows('SELECT r.*,m.name,a.username FROM reports r LEFT JOIN maps m ON m.id=r.map LEFT JOIN accounts a ON a.id=r.account WHERE resolved=0 ORDER BY at DESC LIMIT 100')});}
  if(path==='admin/approve'&&method==='POST'){admin();const m=this.publicMap(body.id);if(body.approve&&m.source)fail('Copied maps cannot be approved.');this.db.exec('UPDATE maps SET approved=?,approved_at=? WHERE id=?',body.approve?1:0,body.approve?now:0,m.id);audit(this,a,body.approve?'Approved map':'Revoked approval',m.id,m.name);return json({ok:true});}
  if(path==='admin/moderate'&&method==='POST'){admin();if(body.map)this.db.exec('UPDATE maps SET hidden=1,approved=0 WHERE id=?',body.map);if(body.comment)this.db.exec('DELETE FROM comments WHERE id=?',body.comment);if(body.report)this.db.exec('UPDATE reports SET resolved=1 WHERE id=?',body.report);audit(this,a,body.map?'Hid map':body.comment?'Deleted comment':'Reviewed report',body.map||body.comment||body.report,'Map moderation');return json({ok:true});}
  if(path==='play/start'&&method==='POST'){
   if(body.visit!==undefined&&(typeof body.visit!=='string'||!/^[-A-Za-z0-9_]{8,80}$/.test(body.visit)))fail('Invalid play session.');
   const id=String(body.map||'islands');let revision=0,eligible=['islands','city','peaks','playplace','fern','harbor'].includes(id)||(id==='inferno');if(!eligible){const m=this.publicMap(id);revision=m.revision;eligible=!!m.approved;const visitor=a?.id||await digest('visitor:'+ip);notifyMapPlay(this,m,visitor,now,body.visit||null);}
   if(!a||!eligible)return json({run:null,eligible});const run=uid();this.db.exec('INSERT INTO rewards(id,account,map,revision,at,last,total) VALUES(?,?,?,?,?,?,0)',run,a.id,id,revision,now,now);return json({run,eligible:true});
  }
  if(path==='garage/starter'&&method==='POST'){need();if(!['classic','truck'].includes(body.car))fail('Choose a starter car.');return this.ctx.storage.transactionSync(()=>{const g=JSON.parse(this.one('SELECT garage FROM accounts WHERE id=?',a.id).garage);if(g.starterPending!==true||g.owned?.length){g.starterPending=false;if(JSON.stringify(g)!==a.garage)this.db.exec('UPDATE accounts SET garage=? WHERE id=?',JSON.stringify(g),a.id);return json({garage:g,alreadyChosen:true});}g.owned=[...new Set([...g.owned,body.car])];g.selected=body.car;g.starterPending=false;this.db.exec('UPDATE accounts SET garage=? WHERE id=?',JSON.stringify(g),a.id);return json({garage:g});});}
  if(path==='garage'&&method==='GET'){need();return json({garage:JSON.parse(a.garage)});}
  if(path==='garage/import'&&method==='POST'){need();if(a.imported)fail('This account already imported a previous garage.',409);const g=this.sanitizeGarage(body.garage),prior=(is28(this)?globalThis.IslaV28Models:IslaV22).normalize(JSON.parse(a.garage));for(const key of ['iscoins','upgrades','levels','trailColor','showIscoins','manualNukes'])g[key]=prior[key];g.owned=[...new Set([...g.owned,...prior.owned])];g.earned=Math.max(g.earned,prior.earned);this.db.exec('UPDATE accounts SET garage=?,imported=1 WHERE id=?',JSON.stringify(g),a.id);return json({garage:g});}
  if(path==='garage/update'&&method==='POST'){need();let g=JSON.parse(a.garage);const selected=body.selected;if(!g.owned.includes(selected))fail('That car is not unlocked.');if(body.colors&&typeof body.colors==='object')for(const [id,c]of Object.entries(body.colors))if(g.owned.includes(id)&&/^#[0-9a-f]{6}$/i.test(c))g.colors[id]=c.toLowerCase();g.selected=selected;const encoded=JSON.stringify(g);if(encoded!==a.garage)this.db.exec('UPDATE accounts SET garage=? WHERE id=?',encoded,a.id);return json({garage:g});}
  if(path==='garage/buy'&&method==='POST'){need();const g=JSON.parse(a.garage),price=Object.hasOwn(prices,body.car)?prices[body.car]:undefined;if(price===undefined)fail('Unknown car.');if(g.starterPending)fail('Choose your free starter first.');if(!g.owned.includes(body.car)){if(g.balance<price)fail('Earn more aura to unlock this car.');g.balance-=price;g.owned.push(body.car);}g.selected=body.car;const encoded=JSON.stringify(g);if(encoded!==a.garage)this.db.exec('UPDATE accounts SET garage=? WHERE id=?',encoded,a.id);return json({garage:g});}
  if(path==='garage/earn'&&method==='POST'){
   need();const run=this.one('SELECT * FROM rewards WHERE id=? AND account=?',body.run,a.id);if(!run||now-run.at>8*3600000)fail('Restart driving to refresh your aura session.',409);if(!['islands','city','peaks','playplace','fern','harbor'].includes(run.map)&&!(run.map==='inferno')){const m=this.publicMap(run.map);if(!m.approved||m.revision!==run.revision)fail('This map version is not approved for aura.',403);}
   if(typeof body.event!=='string'||body.event.length>64)fail('Invalid reward.');if(this.one('SELECT 1 FROM reward_events WHERE id=?',body.event))return json({garage:JSON.parse(a.garage)});const points=body.points;if(!Number.isSafeInteger(points)||points<=0||points>100000||run.total+points>(now-run.at)/1000*5000+25000)fail('Aura claim is outside the stunt limits.',429);return this.ctx.storage.transactionSync(()=>{this.db.exec('INSERT INTO reward_events VALUES(?,?,?)',body.event,run.id,now);this.db.exec('UPDATE rewards SET total=total+?,last=? WHERE id=?',points,now,run.id);const g=JSON.parse(a.garage);g.balance=Math.min(1e12,g.balance+points);g.earned=Math.min(1e12,g.earned+points);g.bestChain=Math.max(g.bestChain,Math.min(Number(body.best)||0,run.total+points));this.db.exec('UPDATE accounts SET garage=? WHERE id=?',JSON.stringify(g),a.id);return json({garage:g});});
  }
  fail('Not found.',404);
 }
 preview(v){if(typeof v!=='string'||v.length>180000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v))fail('Save a map preview before sharing.');return v;}
 owned(id,a,trash=false){const m=this.one('SELECT * FROM maps WHERE id=?',id);if(!m||m.owner!==a.id||(!trash&&m.deleted))fail('Map not found.',404);return m;}
 publicMap(id){const m=this.one('SELECT * FROM maps WHERE id=? AND published IS NOT NULL AND deleted=0 AND hidden=0',id);if(!m)fail('This map is not available.',404);return m;}
 sanitizeGarage(v){const g=emptyGarage();if(!v||typeof v!=='object')return g;for(const k of ['balance','earned','bestChain'])g[k]=Number.isFinite(v[k])?Math.max(0,Math.min(1e9,Math.floor(v[k]))):0;g.earned=Math.max(g.earned,g.balance);g.owned=[...new Set(Array.isArray(v.owned)?v.owned.filter(id=>Object.hasOwn(prices,id)):[])];g.starterPending=v.starterPending===true;if(g.owned.length)g.starterPending=false;g.selected=g.owned.includes(v.selected)?v.selected:'classic';for(const id of g.owned)if(/^#[0-9a-f]{6}$/i.test(v.colors?.[id]||''))g.colors[id]=v.colors[id];return g;}
 search(url,a){const q=(url.searchParams.get('q')||'').trim().toLowerCase().slice(0,80),tab=url.searchParams.get('tab')||'latest-approved',creator=url.searchParams.get('creator'),page=Math.max(0,Math.min(10000,Number(url.searchParams.get('page'))||0));if(['feed','saved'].includes(tab)&&!a)fail('Sign in to see '+(tab==='saved'?'saved maps':'Your feed')+'.',401);const saved=a?new Set(this.rows('SELECT map FROM v25_saved WHERE account=?',a.id).map(r=>r.map)):new Set();
  let maps=this.rows('SELECT * FROM maps WHERE published IS NOT NULL AND deleted=0 AND hidden=0').filter(m=>!creator||m.owner===creator);const creators=new Map(this.rows('SELECT * FROM accounts WHERE verified=1').map(u=>[u.id,u])),stars=new Map(this.rows('SELECT owner,COUNT(*) n FROM maps WHERE approved=1 AND published IS NOT NULL AND deleted=0 AND hidden=0 GROUP BY owner').map(r=>[r.owner,r.n]));
  const follows=a?new Set(this.rows('SELECT creator FROM follows WHERE account=?',a.id).map(r=>r.creator)):new Set(),affinity=new Map();if(a){for(const r of this.rows('SELECT m.owner,COUNT(*) n FROM plays p JOIN maps m ON m.id=p.map WHERE p.visitor=? GROUP BY m.owner',a.id))affinity.set(r.owner,r.n);for(const r of this.rows('SELECT m.owner FROM likes l JOIN maps m ON m.id=l.map WHERE l.account=?',a.id))affinity.set(r.owner,(affinity.get(r.owner)||0)+4);}
  const socialFeed=socialAffinity(this,a);
  const likedTemplates=new Set(a?this.rows('SELECT m.published FROM likes l JOIN maps m ON m.id=l.map WHERE l.account=?',a.id).map(r=>JSON.parse(r.published).template):[]);
  const items=[];for(const m of maps){const u=creators.get(m.owner);if(!u)continue;if(tab==='saved'&&!saved.has(m.id))continue;if(tab==='potential'&&(m.approved||!stars.get(m.owner)))continue;if(tab==='feed'&&socialFeed.hidden.has(m.owner))continue;if(q&&!(`${m.name} ${m.description} ${u.username}`.toLowerCase().includes(q)))continue;if(!q&&!creator){if(tab.endsWith('unapproved')&&m.approved)continue;if((tab==='latest-approved'||tab==='popular-approved')&&!m.approved)continue;if(tab==='potential'&&!stars.get(m.owner))continue;}
   const info=this.mapInfo(m,a),recent=this.count('SELECT COUNT(*) n FROM plays WHERE map=? AND at>?',m.id,Date.now()-2*DAY),recentLikes=this.count('SELECT COUNT(*) n FROM likes WHERE map=? AND at>?',m.id,Date.now()-2*DAY);let rank=info.likes*5+info.plays;
   if(!q&&!creator){if(tab.startsWith('latest'))rank=m.approved?m.approved_at:m.published_at;if(tab==='potential')rank=m.published_at;if(tab==='trending')rank=(recent+recentLikes*5)/Math.pow(1+Math.max(0,Date.now()-m.published_at)/DAY,.35);if(tab==='feed')rank+=(follows.has(m.owner)?10000:0)+(affinity.get(m.owner)||0)*100+(likedTemplates.has(JSON.parse(m.published).template)?150:0)+(socialFeed.scores.get(m.owner)||0);}
   items.push({type:'map',...info,rank});}
  if(q&&!creator&&tab!=='saved')for(const u of creators.values())if(u.username.toLowerCase().includes(q)){const profile=this.profile(u,a);items.push({type:'account',account:profile,rank:profile.followers*5+(stars.get(u.id)||0)*20});}
  items.sort((a,b)=>b.rank-a.rank||(b.at||0)-(a.at||0));return json({items:items.slice(page*9,page*9+9),page,total:items.length,pages:Math.max(1,Math.ceil(items.length/9))});
 }
 async internalLaserReward(accountId,matchId,amount){if(typeof matchId!=='string'||matchId.length>100||!Number.isSafeInteger(amount)||amount<0||amount>180000)throw Error('Invalid match reward');return this.ctx.storage.transactionSync(()=>{const a=this.one('SELECT garage FROM accounts WHERE id=? AND verified=1',accountId);if(!a)return null;const g=JSON.parse(a.garage),id='laser:'+matchId+':'+accountId;if(!this.one('SELECT 1 FROM account_grants WHERE id=?',id)){g.balance=Math.min(1e12,g.balance+amount);g.earned=Math.min(1e12,g.earned+amount);this.db.exec('UPDATE accounts SET garage=? WHERE id=?',JSON.stringify(g),accountId);this.db.exec('INSERT INTO account_grants VALUES(?,?,?,?)',id,accountId,amount,Date.now());}return g;});}
 async internalGarage(id){const a=this.one('SELECT garage FROM accounts WHERE id=? AND verified=1',id);return a?(is28(this)?globalThis.IslaV28Models:IslaV22).normalize(JSON.parse(a.garage)):null;}
 // Only this internal, read-only method runs on the regular community hub.
 // Use an explicit projection. Never fetch a draft, unpublished cover, or account save.
 async internalPublishedForTest(cookie,{id,revision,document=false,q='',page=0}){
  if(this.playtestRelease)return null;
  const viewer=await this.session(new Request('https://internal/',{headers:{Cookie:cookie||''}}));
  if(!viewer||(!this.owner(viewer)&&!isPlaytester(this,viewer)))return null;
  const from=' FROM maps m JOIN accounts a ON a.id=m.owner WHERE a.verified=1 AND m.published IS NOT NULL AND m.hidden=0 AND m.deleted=0';
  const fields='SELECT m.id,m.name,m.description,m.published_preview AS preview,m.published_at AS at,m.approved,m.revision,m.source,m.source_name,a.username';
  const row=m=>({id:'preview-'+m.id,name:m.name,description:m.description,preview:m.preview||'',at:m.at,
   creator:{username:m.username},revision:m.revision,originalApproved:!!m.approved,
   source:m.source?{name:m.source_name||'another creator'}:null});
  if(id){
   const m=this.one(fields+(document?',m.published':'')+from+' AND m.id=?',id);
   if(!m)return {missing:true};
   if(revision!=null&&m.revision!==revision)return {changed:true};
   return {map:row(m),...(document?{document:this.readDocument(m.published)}:{})};
  }
  const term=String(q).trim().slice(0,80).toLowerCase(),limit=9;
  const where=from+" AND instr(lower(m.name||' '||a.username||' '||coalesce(m.description,'')),?)>0";
  const total=this.count('SELECT COUNT(*) AS n'+where,term);
  const pages=Math.max(1,Math.ceil(total/limit));
  page=Math.min(pages-1,Math.max(0,Math.trunc(Number(page)||0)));
  const items=this.rows(fields+where+' ORDER BY m.published_at DESC,m.id LIMIT ? OFFSET ?',term,limit,page*limit).map(row);
  return {items,total,page,pages};
 }
 // Test reviews are stored as a map ID, a revision, and a tier on the v28 hub.
 // Do not create a creator account, editable draft, public map, or live session for a preview.
 async publishedReview(request,url,path,method,body,a,admin){
  const list=path==='v28/published',change=path==='v28/published/tier';
  const alias=change?body.id:url.searchParams.get('id');
  if(!list&&!change&&(!['maps/detail','maps/document'].includes(path)||!alias?.startsWith('preview-')))return null;
  if(this.playtestRelease!=='v28')fail('Published previews are available in Playtester only.',404);
  if(!a||(!this.owner(a)&&!isPlaytester(this,a)))fail('Playtester access required.',403);
  if(method!==(change?'POST':'GET'))fail('Method not allowed.',405);
  if(change)admin();
  if(!list&&(typeof alias!=='string'||!/^preview-[a-zA-Z0-9_-]{1,82}$/.test(alias)))fail('Choose a published map.');
  if(change&&(!Number.isSafeInteger(body.revision)||!(body.tier===null||Number.isInteger(body.tier)&&body.tier>=0&&body.tier<=4)))fail('Choose a valid approval level.');
  const query=list?{q:url.searchParams.get('q')||'',page:url.searchParams.get('page')}:
    {id:alias.slice(8),document:path==='maps/document',revision:change?body.revision:null};
  const live=this.env.COMMUNITY.getByName('isla-community-v16');
  const result=await live.internalPublishedForTest(request.headers.get('Cookie'),query);
  if(!result)fail('Playtester access required.',403);
  if(result.missing)fail('This map is no longer published.',404);
  if(result.changed)fail('A new version was published. Reopen the map to review it.',409);
  this.db.exec('CREATE TABLE IF NOT EXISTS v28_published_reviews(map TEXT PRIMARY KEY,revision INTEGER,tier INTEGER CHECK(tier BETWEEN 0 AND 4))');
  if(change){
   if(result.map.source&&body.tier>0)fail('Copied maps cannot be approved.');
   if(body.tier===null)this.db.exec('DELETE FROM v28_published_reviews WHERE map=?',alias);
   else this.db.exec('INSERT OR REPLACE INTO v28_published_reviews(map,revision,tier) VALUES(?,?,?)',alias,body.revision,body.tier);
  }
  for(const m of list?result.items:[result.map]){
   const test=this.one('SELECT tier FROM v28_published_reviews WHERE map=? AND revision=?',m.id,m.revision);
   const tier=test?.tier??(m.originalApproved?1:0);
   Object.assign(m,{type:'map',previewOnly:true,testRated:!!test,approved:tier>0,approvalTier:tier,
    approvalName:['Unapproved','Standard','Epic','Legendary','Ultra'][tier]});
  }
  return json(result);
 }
 async internalPlaytestSeed(cookie){if(this.maintenance)return {maintenance:true};const a=await this.session(new Request('https://internal/',{headers:{Cookie:cookie||''}}));if(!a)return null;const playtester=isPlaytester(this,a),owner=this.owner(a);return playtester||owner?{id:a.id,username:a.username,playtester,owner,garage:JSON.parse(a.garage),mood:a.mood,created:a.created}:null;}
 async internalSeedPlaytester(seed,cookie,id){if(id){if(!/^[a-z0-9][a-z0-9-]{0,39}$/.test(id)||this.playtestRelease&&this.playtestRelease!==id)throw Error('Invalid test channel');if(this.playtestRelease!==id){await this.ctx.storage.put('playtest-channel',id);this.playtestRelease=id;}}return seedPlaytestAccount(this,seed,cookie,digest);}
 async internalIdentity(cookie){const a=await this.session(new Request("https://internal/",{headers:{Cookie:cookie||""}}));return a?{id:a.id,username:a.username}:null;}
 async internalMap(id){const m=this.publicMap(id);return {document:this.readDocument(m.published),id:m.id,revision:m.revision,approved:!!m.approved,name:m.name};}
 async purge(){const now=Date.now();if(!this.collectedAt||now-this.collectedAt>3600000){this.collectDocuments(now);this.collectedAt=now;}const expired=this.rows('SELECT id FROM maps WHERE deleted>0 AND deleted<?',now-5*DAY);for(const m of expired){for(const table of ['likes','comments','plays','reports','maker_covers'])this.db.exec('DELETE FROM '+table+' WHERE map=?',m.id);this.db.exec('DELETE FROM maps WHERE id=?',m.id);}this.db.exec('DELETE FROM sessions WHERE expires<?',now);this.db.exec('DELETE FROM codes WHERE expires<?',now);this.db.exec('DELETE FROM limits WHERE at<?',now-DAY);this.db.exec('DELETE FROM rewards WHERE at<?',now-DAY);this.db.exec('DELETE FROM reward_events WHERE at<?',now-DAY);this.db.exec('DELETE FROM accounts WHERE verified=0 AND created<?',now-7*DAY);}
 async alarm(){await adminAlarm(this);}
}
