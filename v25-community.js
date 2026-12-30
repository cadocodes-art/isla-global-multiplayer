// V2.5 account additions. All mutations pass the CommunityHub origin/session checks.
import {audit} from './v24-admin.js';
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
export function installV25(h){h.db.exec(`CREATE TABLE IF NOT EXISTS v25_saved(account TEXT,map TEXT,at INTEGER,PRIMARY KEY(account,map));
CREATE TABLE IF NOT EXISTS v25_devices(device TEXT,account TEXT,at INTEGER,PRIMARY KEY(device,account));
CREATE TABLE IF NOT EXISTS v25_guest_imports(device TEXT PRIMARY KEY,account TEXT);
CREATE TABLE IF NOT EXISTS v25_online(account TEXT PRIMARY KEY,seen INTEGER);
CREATE TABLE IF NOT EXISTS v25_operations(id TEXT PRIMARY KEY,actor TEXT,target TEXT,at INTEGER);`);}
export function deviceKey(body){return typeof body.device==='string'&&/^[-a-zA-Z0-9_]{16,80}$/.test(body.device)?body.device:null;}
export function guestGarage(h,value){const g=h.sanitizeGarage(value);g.starterPending=!g.owned.length;
 for(const key of ['iscoins','upgrades','levels','trailColor','showIscoins','manualNukes'])if(value?.[key]!==undefined)g[key]=value[key];
 return globalThis.IslaV22.normalize(g);}
export function notifySocial(h,recipient,kind,target,actor,marker=0){if(recipient===actor||h.one('SELECT 1 FROM blocks WHERE (account=? AND target=?) OR (account=? AND target=?)',recipient,actor,actor,recipient))return;
 h.db.exec('INSERT OR IGNORE INTO notifications(account,kind,target,actor,marker,at) VALUES(?,?,?,?,?,?)',recipient,kind,target,actor,marker,Date.now());}
export function notificationEventTime(h,recipient,kind,actor,now=Date.now()){
 // Distinguish a new relationship from a repeated request, even within the same millisecond.
 const prior=Number(h.one('SELECT MAX(marker) marker FROM notifications WHERE account=? AND kind=? AND actor=?',recipient,kind,actor)?.marker)||0;
 return Math.max(now,prior+1);
}
export function notifyFollowers(h,actor,kind,target,marker=0){const recipients=new Set(h.rows('SELECT account FROM follows WHERE creator=?',actor).map(r=>r.account));
 for(const f of h.rows("SELECT first,second FROM friendships WHERE (first=? OR second=?) AND status='accepted'",actor,actor))recipients.add(f.first===actor?f.second:f.first);
 for(const recipient of recipients)notifySocial(h,recipient,kind,target,actor,marker);}
export async function v25Route(h,{path,method,url,body,a,need,admin}){
 if(path==='presence/pulse'&&method==='POST'){need();h.db.exec('INSERT OR REPLACE INTO v25_online VALUES(?,?)',a.id,Date.now());return {ok:true};}
 if(path==='maps/save'&&method==='POST'){need();const m=h.publicMap(body.id);if(typeof body.saved!=='boolean')fail('Choose save or unsave.');if(body.saved)h.db.exec('INSERT OR IGNORE INTO v25_saved VALUES(?,?,?)',a.id,m.id,Date.now());else h.db.exec('DELETE FROM v25_saved WHERE account=? AND map=?',a.id,m.id);return {saved:body.saved};}
 const garageRules=(h.playtestRelease||h.publicRelease?.id)==='v28'?globalThis.IslaV28Models:globalThis.IslaV22;
 if(!path.startsWith('admin/v25/'))return null;admin();
 const id=method==='GET'?url.searchParams.get('id'):body.id,account=h.one('SELECT * FROM accounts WHERE id=? AND verified=1',id);if(!account)fail('Account not found.',404);
 if(path==='admin/v25/garage'&&method==='GET')return {id:account.id,username:account.username,garage:garageRules.normalize(JSON.parse(account.garage))};
 if(path!=='admin/v25/garage' || method!=='POST')fail('Owner action not found.',404);
 if(typeof body.operation!=='string'||!/^[-a-zA-Z0-9_]{8,80}$/.test(body.operation))fail('Invalid operation.');
 return h.ctx.storage.transactionSync(()=>{
 const g=garageRules.normalize(JSON.parse(h.one('SELECT garage FROM accounts WHERE id=?',id).garage));
 const prior=h.one('SELECT * FROM v25_operations WHERE id=?',body.operation);if(prior){if(prior.actor!==a.id||prior.target!==id)fail('Operation mismatch.',409);return {garage:g,username:account.username};}
 let label;
 if(body.action==='currency'){
  const fields={aura:'balance',lifetime:'earned',iscoins:'iscoins'},field=fields[body.currency],amount=body.amount;
  if(!field||!['give','take'].includes(body.direction)||!Number.isSafeInteger(amount)||amount<1||amount>1e9)fail('Enter a whole amount between 1 and 1,000,000,000.');
  const before=g[field]||0;g[field]=Math.max(0,Math.min(1e12,before+(body.direction==='give'?amount:-amount)));
  label=body.direction+' '+amount+' '+body.currency+' ('+before+' → '+g[field]+')';
 }else if(body.action==='car'){
  if(!Object.hasOwn(garageRules.prices,body.car)||typeof body.unlock!=='boolean')fail('Choose a car.');
  if(body.unlock){g.owned=[...new Set([...g.owned,body.car])];g.starterPending=false;}
  else {if(g.owned.includes(body.car)&&g.owned.length===1)fail('Keep at least one car.');g.owned=g.owned.filter(x=>x!==body.car);delete g.upgrades[body.car];delete g.levels[body.car];if(g.selected===body.car)g.selected=g.owned[0];}
  label=(body.unlock?'Unlocked ':'Removed ')+body.car;
 }else if(body.action==='upgrade'){
  if(!g.owned.includes(body.car)||![1,2,3].includes(body.level))fail('Choose an owned car and level 1, 2 or 3.');g.upgrades[body.car]=body.level;g.levels[body.car]=Math.min(g.levels[body.car]||1,body.level);label=body.car+' upgrade unlocked through '+body.level;
 }else if(body.action==='bulk'||body.action==='bulk-lock'||body.action==='bulk-level'){
  const prices=garageRules.prices;
  if(!Array.isArray(body.cars)||!body.cars.length||body.cars.length>Object.keys(prices).length||body.cars.some(car=>typeof car!=='string'||!Object.hasOwn(prices,car)))fail('Select one or more valid cars.');
  const cars=[...new Set(body.cars)];
  if(body.action==='bulk-lock'){
   const locked=cars.filter(car=>g.owned.includes(car)),remaining=g.owned.filter(car=>!cars.includes(car));
   if(!remaining.length)fail('Keep at least one car unlocked. Deselect a car before locking this group.');
   g.owned=remaining;
   for(const car of locked){delete g.upgrades[car];delete g.levels[car];audit(h,a,'Bulk car lock',id,account.username+': '+car+' locked; upgrades reset');}
   if(!remaining.includes(g.selected))g.selected=remaining[0];
   label='Locked '+locked.length+' selected car'+(locked.length===1?'':'s')+'; upgrades reset; balances unchanged';
  }else if(body.action==='bulk-level'){
   if(![1,2,3].includes(body.level))fail('Choose upgrade level 1, 2 or 3.');
   if(cars.some(car=>!g.owned.includes(car)))fail('Select unlocked cars to set or reset their upgrades.');
   for(const car of cars){const before=g.upgrades[car]||1;g.upgrades[car]=body.level;g.levels[car]=Math.min(g.levels[car]||1,body.level);audit(h,a,'Bulk upgrade level',id,account.username+': '+car+' level '+before+' → '+body.level);}
   label='Set '+cars.length+' selected car'+(cars.length===1?'':'s')+' to upgrade level '+body.level+'; ownership and balances unchanged';
  }else{
  if(![1,2,3].includes(body.level))fail('Choose upgrade level 1, 2 or 3.');
  g.owned=[...new Set([...g.owned,...cars])];g.starterPending=false;if(!g.owned.includes(g.selected))g.selected=cars[0];
  for(const car of cars){g.upgrades[car]=Math.max(g.upgrades[car]||1,body.level);audit(h,a,'Bulk car unlock',id,account.username+': '+car+' unlocked through level '+g.upgrades[car]);}
  label='Unlocked '+cars.length+' selected car'+(cars.length===1?'':'s')+' through level '+body.level+'; kept higher unlocked levels';
  }
 }else fail('Choose a currency, car or upgrade action.');
 garageRules.normalize(g);h.db.exec('UPDATE accounts SET garage=? WHERE id=?',JSON.stringify(g),id);h.db.exec('INSERT INTO v25_operations VALUES(?,?,?,?)',body.operation,a.id,id,Date.now());audit(h,a,'Changed garage',id,account.username+': '+label);return {garage:g,username:account.username};
 });
}
