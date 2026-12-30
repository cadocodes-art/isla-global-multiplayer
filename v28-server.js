import world from './world-data.js';
import './v28-maker.js';
import {notifySocial} from './v25-community.js';
export const is28 = h => (h.playtestRelease || h.publicRelease?.id) === 'v28';
const M = () => globalThis.IslaMaker28;
const tiers = ['','Standard','Epic','Legendary','Ultra'];
const fail = (message,status=400) => { throw Object.assign(Error(message),{status}); };
const parse = (s,fallback) => { try{return JSON.parse(s)}catch{return fallback} };
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const schema = [
 'CREATE TABLE IF NOT EXISTS v28_collab(map TEXT,account TEXT,PRIMARY KEY(map,account))',
 'CREATE TABLE IF NOT EXISTS v28_approval(map TEXT PRIMARY KEY,revision INTEGER,tier INTEGER)',
 'CREATE TABLE IF NOT EXISTS v28_collab_credit(map TEXT,revision INTEGER,account TEXT,PRIMARY KEY(map,revision,account))',
 'CREATE TABLE IF NOT EXISTS v28_renames(account TEXT PRIMARY KEY,count INTEGER)',
 'CREATE TABLE IF NOT EXISTS v28_hidden(account TEXT PRIMARY KEY)',
 'CREATE TABLE IF NOT EXISTS v28_news(id TEXT PRIMARY KEY,seq INTEGER,body TEXT)',
 'CREATE TABLE IF NOT EXISTS v28_news_seen(account TEXT PRIMARY KEY,seq INTEGER)',
 'CREATE TABLE IF NOT EXISTS v28_votes(news TEXT,account TEXT,choice INTEGER,PRIMARY KEY(news,account))',
 'CREATE TABLE IF NOT EXISTS v28_explored(account TEXT,map TEXT,cells TEXT,meters INTEGER,badge INTEGER,PRIMARY KEY(account,map))',
 'CREATE TABLE IF NOT EXISTS v28_explore_cursor(account TEXT PRIMARY KEY,at INTEGER)',
 'CREATE TABLE IF NOT EXISTS v28_recent(account TEXT,map TEXT,at INTEGER,PRIMARY KEY(account,map))',
 'CREATE TABLE IF NOT EXISTS v28_lifetime_coins(account TEXT PRIMARY KEY,earned INTEGER)'
];
const initialized=new WeakSet();
export function init28(h){if(initialized.has(h))return;for(const sql of schema)h.db.exec(sql);initialized.add(h);}
export function lifetime28(h,a){
 const g=globalThis.IslaV22.normalize(parse(a.garage,{})),C=globalThis.IslaV22.catalog;
 const estimate=g.iscoins+Object.entries(g.upgrades||{}).reduce((sum,[id,level])=>sum+(level>=2?(C[id]?.[2]?.cost||0):0)+(level>=3?(C[id]?.[3]?.cost||0):0),0);
 return Math.max(estimate,h.one('SELECT earned FROM v28_lifetime_coins WHERE account=?',a.id)?.earned||0);
}
export function stars28(h,id){
 const own=h.rows('SELECT id,revision FROM maps WHERE owner=? AND approved=1 AND deleted=0 AND hidden=0 AND published IS NOT NULL',id);
 let stars=0,collabStars=0;
 const weight=m=>h.one('SELECT tier FROM v28_approval WHERE map=? AND revision=?',m.id,m.revision)?.tier||1;
 const credit=m=>h.one('SELECT 1 FROM v28_collab_credit WHERE map=? AND revision=?',m.id,m.revision);
 for(const m of own)if(!credit(m))stars+=weight(m);
 for(const m of h.rows('SELECT m.id,m.revision FROM maps m JOIN v28_collab_credit c ON c.map=m.id AND c.revision=m.revision WHERE c.account=? AND m.approved=1 AND m.deleted=0 AND m.hidden=0',id))collabStars+=weight(m);
 return {stars,collabStars};
}
export function map28(h,m){
 const roster=h.rows('SELECT a.id,a.username FROM v28_collab_credit c JOIN accounts a ON a.id=c.account WHERE c.map=? AND c.revision=? ORDER BY a.username',m.id,m.revision);
 const tier=m.approved?(h.one('SELECT tier FROM v28_approval WHERE map=? AND revision=?',m.id,m.revision)?.tier||1):0;
 return {approvalTier:tier,approvalName:tiers[tier],collaborators:roster};
}
export function credit28(h,m){
 const peers=h.rows('SELECT account FROM v28_collab WHERE map=?',m.id);
 if(peers.length)for(const id of [m.owner,...peers.map(p=>p.account)])h.db.exec('INSERT OR IGNORE INTO v28_collab_credit VALUES(?,?,?)',m.id,m.revision,id);
}
const access=(h,id,a)=>{
 const map=h.one('SELECT * FROM maps WHERE id=? AND deleted=0',id);
 if(!map||map.owner!==a.id&&!h.one('SELECT 1 FROM v28_collab WHERE map=? AND account=?',id,a.id))fail('Map not found.',404);
 return map;
};
const draft=(h,m,a,brief=false)=>({...h.draftInfo(m,brief),collaborative:!!h.one('SELECT 1 FROM v28_collab WHERE map=?',m.id)||m.owner!==a.id,canManage:m.owner===a.id,lastUsed:h.one('SELECT at FROM v28_recent WHERE account=? AND map=?',a.id,m.id)?.at||0});
function mergeDocument(current,base,changed){
 const originals=new Map(base.objects.map(o=>[o.id,o])),currentById=new Map(current.objects.map(o=>[o.id,o])),next=new Map(changed.objects.map(o=>[o.id,o]));
 for(const id of new Set([...originals.keys(),...next.keys()])){
  const old=originals.get(id),local=next.get(id),remote=currentById.get(id);
  if(same(old,local)||same(local,remote))continue;
  if(!same(old,remote))fail('A collaborator changed this same object. Save a copy to keep your version.',409);
  if(local)currentById.set(id,local);else currentById.delete(id);
 }
 const out={...current,objects:[...currentById.values()]};
 for(const k of ['terrain','paint','timeOfDay','dayCycle','template','size','options']){
  if(same(base[k],changed[k]))continue;
  if(!same(base[k],current[k])&&!same(changed[k],current[k]))fail('A collaborator changed the same map settings or terrain. Save a copy to keep your version.',409);
  out[k]=changed[k];
 }
 return M().validate(out);
}
const cellSize=32;
const regionCache=new Map();
function terrainAt(g,x,z){
 const gx=Math.max(0,Math.min(g.nx-1,(x-g.x)/g.step)),gz=Math.max(0,Math.min(g.nz-1,(z-g.z)/g.step)),i=Math.floor(gx),j=Math.floor(gz),u=gx-i,v=gz-j;
 const upper=globalThis.IslaV20.gridHeight(g,x,z);
 return Number.isFinite(upper)?upper:(g.h[j*g.nx+i]??-1);
}
function region(h,name){
 const custom=name.startsWith('custom:'),m=custom?h.publicMap(name.slice(7)):null;
 const source=m?(m.source||m.id):name;
 const key=m?name+':'+m.revision:name;
 if(regionCache.has(key))return regionCache.get(key);
 const doc=m?h.readDocument(m.published):null,g=doc?null:(name==='islands'?world:world.maps[name])?.ground;
 if(!doc&&!g)fail('Choose a published or main map.');
 const field=doc?M().field(doc):null;
 const validHeight=doc?(x,z)=>field.lava(x,z)?null:field(x,z):(x,z)=>terrainAt(g,x,z);
 const bounds=doc?[-doc.size/2,-doc.size/2,doc.size/2,doc.size/2]:[g.x,g.z,g.x+(g.nx-1)*g.step,g.z+(g.nz-1)*g.step];
 const [x0,z0,x1,z1]=bounds,land=new Set();
 for(let i=Math.floor(x0/cellSize);i<Math.ceil(x1/cellSize);i++)for(let j=Math.floor(z0/cellSize);j<Math.ceil(z1/cellSize);j++){
   const x=(i+.5)*cellSize,z=(j+.5)*cellSize,y=validHeight(x,z);
   if(y!==null&&y>.3)land.add(i+','+j);
 }
 const result={land,key:m?'custom:'+source:name,validHeight,bounds};
 regionCache.set(key,result);if(regionCache.size>20)regionCache.delete(regionCache.keys().next().value);
 return result;
}
function explore(h,a,body,now){
 if(!Array.isArray(body.samples)||body.samples.length<2||body.samples.length>90||typeof body.map!=='string')fail('Invalid exploration samples.');
 const previous=h.one('SELECT at FROM v28_explore_cursor WHERE account=?',a.id)?.at||0;
 if(previous&&now-previous<4500)fail('Exploration sync is busy.',429);
 const r=region(h,body.map),row=h.one('SELECT * FROM v28_explored WHERE account=? AND map=?',a.id,r.key),seen=new Set(parse(row?.cells,[]));
 const [x0,z0,x1,z1]=r.bounds,points=body.samples;
 let added=0,travel=0;
 for(let i=1;i<points.length;i++){
  const p=points[i-1],q=points[i];
  if(![p,q].every(v=>Array.isArray(v)&&v.length===4&&v.every(Number.isFinite)&&v[0]>=x0&&v[0]<=x1&&v[2]>=z0&&v[2]<=z1))continue;
  const [x,y,z,t]=q,dt=(t-p[3])/1000,d=Math.hypot(x-p[0],z-p[2]);
  if(dt<.15||dt>1.6||d<.15||d>218*dt+1.5)continue;
  const y1=r.validHeight(x,z),y0=r.validHeight(p[0],p[2]);
  if(y1===null||y0===null||Math.min(y1,y0)<.3||Math.abs(y-y1)>4||Math.abs(p[1]-y0)>4)continue;
  travel+=d;if(travel>Math.min(2200,Math.max(900,(now-previous)*.215)))break;
  const steps=Math.max(1,Math.ceil(d/8));
  for(let j=1;j<=steps;j++){
   const u=j/steps,key=Math.floor((p[0]+(x-p[0])*u)/cellSize)+','+Math.floor((p[2]+(z-p[2])*u)/cellSize);
   if(!seen.has(key)&&r.land.has(key)){seen.add(key);added+=cellSize;}
  }
 }
 const covered=[...seen].filter(k=>r.land.has(k)).length,progress=covered/(r.land.size||1),badge=row?.badge||Number(progress>=.95&&(!r.key.startsWith('custom:')||r.land.size>=64));
 h.ctx.storage.transactionSync(()=>{
  h.db.exec('INSERT OR REPLACE INTO v28_explored VALUES(?,?,?,?,?)',a.id,r.key,JSON.stringify([...seen]),(row?.meters||0)+added,badge);
  h.db.exec('INSERT OR REPLACE INTO v28_explore_cursor VALUES(?,?)',a.id,now);
 });
 return {added,progress,badge:!!badge,newBadge:!!badge&&!row?.badge};
}
export async function route28(h,{path,method,url,body,a,need,admin,censor,now}){
 if(!is28(h))return null;
 init28(h);
 const post=method==='POST';
 if(path==='drafts/item'&&!post){need();return {map:draft(h,access(h,url.searchParams.get('id'),a),a)};}
 if(path==='drafts/save'&&post&&body.id&&h.one('SELECT 1 FROM v28_collab WHERE map=?',body.id)){
  need();const m=access(h,body.id,a);if(m.owner!==a.id&&body.resetRequested)fail('Only the map owner can reset it.',403);
  let document=M().validate(body.document);
  if(m.updated!==body.updated){
    if(!body.baseDocument||body.resetRequested)fail('The map changed. Refresh it before resetting.',409);
    document=mergeDocument(h.readDocument(m.draft),M().validate(body.baseDocument),document);
  }
  const name=m.owner===a.id?String(body.name||'').trim().slice(0,30):m.name,description=m.owner===a.id?String(body.description||'').trim().slice(0,150):m.description;
  if(censor(name)!==name||censor(description)!==description)fail('Remove profanity from the map name and description.');
  const updated=Math.max(now,m.updated+1);
  h.db.exec('UPDATE maps SET draft=?,preview=?,name=?,description=?,updated=? WHERE id=?',h.storeDocument(document),h.preview(body.preview),name,description,updated,m.id);
  if(body.pinned===true)h.db.exec('INSERT OR IGNORE INTO maker_covers VALUES(?)',m.id);
  if(body.pinned===false)h.db.exec('DELETE FROM maker_covers WHERE map=?',m.id);
  return {map:draft(h,h.one('SELECT * FROM maps WHERE id=?',m.id),a)};
 }
 if(path==='drafts/delete'&&post&&h.one('SELECT 1 FROM v28_collab WHERE map=? AND account=?',body.id,a?.id||'')){need();h.db.exec('DELETE FROM v28_collab WHERE map=? AND account=?',body.id,a.id);return {ok:true};}
 if(path==='v28/collab/list'){need();return {maps:h.rows('SELECT m.* FROM maps m JOIN v28_collab c ON c.map=m.id WHERE c.account=? AND m.deleted=0',a.id).map(m=>draft(h,m,a,true))};}
 if(path==='v28/collab'){
  need();const m=access(h,post?body.id:url.searchParams.get('id'),a),owner=m.owner===a.id;
  if(post){
   if(!owner)fail('Only the map owner manages invitations.',403);
   if(m.kind!=='original')fail('Collaboration is available for original maps.');
   const selected=Array.isArray(body.people)?[...new Set(body.people)]:[];
   if(selected.length>3)fail('Invite up to three friends.');
   for(const id of selected){
    if(id===a.id||!h.one("SELECT 1 FROM friendships WHERE status='accepted' AND ((first=? AND second=?) OR (second=? AND first=?))",a.id,id,a.id,id)||h.one('SELECT 1 FROM blocks WHERE (account=? AND target=?) OR (account=? AND target=?)',a.id,id,id,a.id))fail('Choose accepted friends.',403);
   }
   const old=new Set(h.rows('SELECT account FROM v28_collab WHERE map=?',m.id).map(r=>r.account));
   h.ctx.storage.transactionSync(()=>{
    h.db.exec('DELETE FROM v28_collab WHERE map=?',m.id);
    for(const id of selected){h.db.exec('INSERT INTO v28_collab VALUES(?,?)',m.id,id);if(!old.has(id))notifySocial(h,id,'collaboration',m.id,a.id,now);}
   });
  }
  const friends=owner?h.rows("SELECT a.id,a.username FROM accounts a JOIN friendships f ON ((f.first=? AND f.second=a.id) OR (f.second=? AND f.first=a.id)) WHERE f.status='accepted' AND a.verified=1 ORDER BY a.username",a.id,a.id):[];
  return {owner,name:m.name,ownerId:m.owner,friends,people:h.rows('SELECT a.id,a.username FROM v28_collab c JOIN accounts a ON a.id=c.account WHERE c.map=?',m.id)};
 }
 if(path==='v28/recent'){need();const id=body.id;access(h,id,a);h.db.exec('INSERT OR REPLACE INTO v28_recent VALUES(?,?,?)',a.id,id,now);return {ok:true};}
 if(path==='v28/account'){
  need();let n=h.one('SELECT count FROM v28_renames WHERE account=?',a.id)?.count||0;
  if(post){
   if(typeof body.rename==='string'){
    const name=body.rename.trim(),key=name.toLowerCase();
    if(n>=5)fail('You have used all five username changes.');
    if(!/^[A-Za-z0-9_.]{3,20}$/.test(name)||censor(name)!==name)fail('Use 3–20 letters, numbers, underscores or periods.');
    if(name!==a.username){
     if(h.one('SELECT 1 FROM accounts WHERE username_key=? AND id<>?',key,a.id))fail('That username is taken.',409);
     h.ctx.storage.transactionSync(()=>{h.db.exec('UPDATE accounts SET username=?,username_key=? WHERE id=?',name,key,a.id);h.db.exec('INSERT OR REPLACE INTO v28_renames VALUES(?,?)',a.id,++n);});
    }
   }
   if(typeof body.hidden==='boolean'){if(body.hidden)h.db.exec('INSERT OR IGNORE INTO v28_hidden VALUES(?)',a.id);else h.db.exec('DELETE FROM v28_hidden WHERE account=?',a.id);}
  }
  return {renamesLeft:5-n,hidden:!!h.one('SELECT 1 FROM v28_hidden WHERE account=?',a.id)};
 }
 if(path==='admin/approve'&&post){admin();const m=h.publicMap(body.id),tier=body.approve?Number(body.tier||1):0;
  if(!Number.isInteger(tier)||tier<0||tier>4||tier&&m.source)fail('Choose a valid tier for an original map.');
  h.ctx.storage.transactionSync(()=>{h.db.exec('UPDATE maps SET approved=?,approved_at=? WHERE id=?',Number(tier>0),tier?now:0,m.id);if(tier)h.db.exec('INSERT OR REPLACE INTO v28_approval VALUES(?,?,?)',m.id,m.revision,tier);else h.db.exec('DELETE FROM v28_approval WHERE map=?',m.id);});
  return {ok:true};
 }
 if(path==='v28/explore'&&post){need();return explore(h,a,body,now);}
 if((path==='leaderboard'||path==='v28/rank')&&!post){
  need();const category=url.searchParams.get('category')||'explored',scope=url.searchParams.get('scope')||'top';
  if(!['aura','explored','badges','iscoins','stars'].includes(category))fail('Choose a leaderboard category.');
  const friends=scope==='friends'?new Set(h.rows("SELECT CASE WHEN first=? THEN second ELSE first END AS id FROM friendships WHERE status='accepted' AND (first=? OR second=?)",a.id,a.id,a.id).map(r=>r.id).concat(a.id)):null;
  const candidates=h.rows('SELECT a.* FROM accounts a LEFT JOIN v28_hidden p ON p.account=a.id WHERE a.verified=1 AND p.account IS NULL');
  const rows=candidates.filter(p=>!h.one('SELECT 1 FROM blocks WHERE (account=? AND target=?) OR (account=? AND target=?)',p.id,a.id,a.id,p.id)).map(p=>{
   const g=parse(p.garage,{}),progress=h.one('SELECT SUM(meters) AS meters,SUM(badge) AS badges FROM v28_explored WHERE account=?',p.id);
   const score=category==='explored'?Math.round((progress?.meters||0)/10)/100:category==='badges'?progress?.badges||0:category==='stars'?stars28(h,p.id).stars:category==='iscoins'?lifetime28(h,p):g.earned||0;
   return {id:p.id,username:p.username,mood:p.mood,score};
  }).sort((x,y)=>y.score-x.score||x.username.localeCompare(y.username));
  rows.forEach((p,i)=>p.globalRank=i&&rows[i-1].score===p.score?rows[i-1].globalRank:i+1);
  const list=friends?rows.filter(p=>friends.has(p.id)):rows; if(friends)list.forEach((p,i)=>p.friendRank=i+1);
  const me=list.find(p=>p.id===a.id)||{id:a.id,excluded:true};
  return {category,scope,items:list.slice(0,100),me,total:list.length,page:0,pages:1};
 }
 if(path==='v28/news'){
  if(post){admin();const text=String(body.text||'').trim().slice(0,3000),title=String(body.title||'').trim().slice(0,100);
   const link=String(body.link||'').trim().slice(0,1000),options=Array.isArray(body.options)?body.options.map(x=>String(x).trim().slice(0,80)).filter(Boolean):[];
   if(!title||!text&&!link&&!options.length&&!body.attachment||options.length>5||options.length===1||link&&!/^https?:\/\/[^\s]+$/i.test(link))fail('Add a title, content and two to five options for a poll.');
   const f=body.attachment,format=/^(image\/(?:png|jpeg|webp|gif)|application\/pdf|text\/plain)$/;
   if(f&&(!format.test(f.mime)||typeof f.data!=='string'||f.data.length>800000||!/^[A-Za-z0-9+/]+={0,2}$/.test(f.data)))fail('Use a PNG, JPEG, WebP, GIF, PDF or text file under 600 KB.');
   const seq=(h.one('SELECT MAX(seq) AS seq FROM v28_news')?.seq||0)+1,id=crypto.randomUUID();
   h.db.exec('INSERT INTO v28_news VALUES(?,?,?)',id,seq,JSON.stringify({title,text,link,options,at:now,attachment:f?{mime:f.mime,name:String(f.name).slice(0,100),data:f.data}:null}));
  }
  const latest=h.one('SELECT MAX(seq) AS seq FROM v28_news')?.seq||0,seen=a?h.one('SELECT seq FROM v28_news_seen WHERE account=?',a.id)?.seq||0:0;
  if(url.searchParams.has('status'))return {latest,unread:latest>seen};
  const offset=Math.max(0,Math.min(500,Number(url.searchParams.get('page'))||0)),item=h.one('SELECT * FROM v28_news ORDER BY seq DESC LIMIT 1 OFFSET ?',offset);
  const postData=item?{id:item.id,...parse(item.body,{}),votes:h.rows('SELECT choice,COUNT(*) AS count FROM v28_votes WHERE news=? GROUP BY choice',item.id),mine:a?h.one('SELECT choice FROM v28_votes WHERE news=? AND account=?',item.id,a.id)?.choice:null}:null;
  return {latest,unread:latest>seen,item:postData,page:offset};
 }
 if(path==='v28/news/seen'&&post){need();const n=h.one('SELECT MAX(seq) AS seq FROM v28_news')?.seq||0;h.db.exec('INSERT OR REPLACE INTO v28_news_seen VALUES(?,?)',a.id,n);return {ok:true};}
 if(path==='v28/news/vote'&&post){
  need();const row=h.one('SELECT body FROM v28_news WHERE id=?',body.id);if(!row||!Number.isInteger(body.choice)||body.choice<0||body.choice>=parse(row.body,{}).options.length)fail('Choose a poll option.');
  h.db.exec('INSERT OR REPLACE INTO v28_votes VALUES(?,?,?)',body.id,a.id,body.choice);return {ok:true};
 }
 return null;
}
