/* Account-bound roles and isolated test saves. Never trust a client role flag. */
import {audit} from './v24-admin.js';
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
export function installPlaytest(h){
 h.db.exec(`CREATE TABLE IF NOT EXISTS v255_playtesters(account TEXT PRIMARY KEY,at INTEGER,actor TEXT);
 CREATE TABLE IF NOT EXISTS v255_pt_bootstrap(username TEXT PRIMARY KEY,account TEXT);`);
 for(const username of ['Potatocubed','coolguy']){
  if(h.one('SELECT 1 FROM v255_pt_bootstrap WHERE username=?',username))continue;
  const a=h.one('SELECT id FROM accounts WHERE username_key=? AND verified=1',username.toLowerCase());
  // Bind existing accounts once. A later account reusing a deleted name gets no role.
  h.db.exec('INSERT INTO v255_pt_bootstrap VALUES(?,?)',username,a?.id||null);
  if(a)h.db.exec('INSERT OR IGNORE INTO v255_playtesters VALUES(?,?,?)',a.id,Date.now(),'v255-owner-request');
 }
}
export function isPlaytester(h,a){return !!a?.verified&&!!h.one('SELECT 1 FROM v255_playtesters WHERE account=?',a.id);}
export function playtestAccountRoute(h,{path,method,body,a,admin}){
 if(path!=='admin/v255/playtesters')return null;admin();
 if(method==='POST'){
  const target=h.one('SELECT id,username FROM accounts WHERE id=? AND verified=1',body.id);
  if(!target)fail('Account not found.',404);if(typeof body.enabled!=='boolean')fail('Choose grant or remove Playtester access.');
  h.ctx.storage.transactionSync(()=>{if(body.enabled)h.db.exec('INSERT OR IGNORE INTO v255_playtesters VALUES(?,?,?)',target.id,Date.now(),a.id);else h.db.exec('DELETE FROM v255_playtesters WHERE account=?',target.id);audit(h,a,body.enabled?'Granted Playtester':'Removed Playtester',target.id,target.username);});
 }
 return {players:h.rows('SELECT a.id,a.username FROM v255_playtesters p JOIN accounts a ON a.id=p.account WHERE a.verified=1 ORDER BY a.username'),missing:h.rows('SELECT username FROM v255_pt_bootstrap WHERE account IS NULL')};
}
export async function seedPlaytestAccount(h,seed,cookie,digest){
 if(!seed?.id||!seed.username||!(seed.playtester||seed.owner))throw Error('Playtester account required');
 const token=cookie?.match(/(?:^|;\s*)__Host-isla_session=([^;]+)/)?.[1];if(!token||token.length>200)throw Error('Session required');
 const hash=await digest(token),now=Date.now();
 // Only this isolated test session is a mirror. The router has just
 // verified the live cookie and role for THIS request, including sockets.
 // Do not rewrite a day-long mirror for every GET or typing indicator.
 const mirror=h.one(`SELECT s.account,s.expires,p.account AS role
  FROM sessions s JOIN accounts a ON a.id=s.account
  LEFT JOIN v255_playtesters p ON p.account=a.id WHERE s.token=?`,hash);
 if(mirror?.account===seed.id&&mirror.expires>now+3600000&&!!mirror.role===!!seed.playtester)return;
 h.ctx.storage.transactionSync(()=>{
  h.db.exec('INSERT OR IGNORE INTO accounts(id,username,username_key,email,password,verified,mood,show_aura,garage,created,imported) VALUES(?,?,?,?,?,?,?,?,?,?,?)',seed.id,seed.username,seed.username.toLowerCase(),null,'!playtest-only',1,seed.mood||'summer',1,JSON.stringify(seed.garage),seed.created||Date.now(),1);
  h.db.exec(`INSERT INTO sessions VALUES(?,?,?) ON CONFLICT(token) DO UPDATE
   SET account=excluded.account,expires=excluded.expires
   WHERE sessions.account IS NOT excluded.account OR sessions.expires<=?`,hash,seed.id,now+86400000,now+3600000);
  if(seed.playtester)h.db.exec('INSERT OR IGNORE INTO v255_playtesters VALUES(?,?,?)',seed.id,Date.now(),'live-role');else h.db.exec('DELETE FROM v255_playtesters WHERE account=?',seed.id);
 });
}
