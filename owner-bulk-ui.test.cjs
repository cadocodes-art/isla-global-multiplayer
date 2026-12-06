// Exercises real dashboard event handlers with a DOM fixture, not a visual browser test.
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=fs.existsSync(path.join(__dirname,'v25-ui.js'))?__dirname:path.resolve(__dirname,'../public');
class El{
 constructor(tag='div',attrs={}){this.tagName=tag;this.attrs={};this.children=[];this.dataset={};for(const [k,v]of Object.entries(attrs))this.setAttribute(k,v);this.checked='checked'in attrs;this.disabled='disabled'in attrs;this.hidden='hidden'in attrs;this.value=attrs.value||'';this.isConnected=true;}
 setAttribute(k,v){this.attrs[k]=String(v);if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=String(v);}
 append(n){this.children.push(n);n.parent=this;}
 set innerHTML(html){this.html=html;const disconnect=n=>{n.isConnected=false;n.children.forEach(disconnect);};this.children.forEach(disconnect);this.children=[];const stack=[this];for(const m of html.matchAll(/<\/?([a-z0-9-]+)\b([^>]*)>/gi)){const [full,tag,tail]=m;if(full.startsWith('</')){if(stack.at(-1).tagName===tag)stack.pop();continue;}const attrs={};for(const a of tail.matchAll(/([\w-]+)(?:="([^"]*)")?/g))attrs[a[1]]=a[2]||'';const n=new El(tag,attrs);stack.at(-1).append(n);if(!['input','br','img','hr'].includes(tag))stack.push(n);}for(const select of this.querySelectorAll('select')){const options=select.querySelectorAll('option');select.value=(options.find(o=>'selected'in o.attrs)||options[0])?.value||'';}}
 querySelectorAll(selector){const matches=n=>selector.split(',').some(s=>{s=s.trim();if(s.startsWith('#'))return n.attrs.id===s.slice(1);const m=s.match(/^([\w-]+)?(?:\[([\w-]+)(?:="([^"]*)")?\])?$/);return !!m&&(!m[1]||n.tagName===m[1])&&(!m[2]||m[2]in n.attrs&&(m[3]===undefined||n.attrs[m[2]]===m[3]));});const all=[];const walk=n=>{for(const child of n.children){if(matches(child))all.push(child);walk(child);}};walk(this);return all;}
 querySelector(s){return this.querySelectorAll(s)[0]||null;}
}
class Form{constructor(el){this.rows=el.querySelectorAll('input,select').filter(n=>n.attrs.name&&!n.disabled&&(n.attrs.type!=='checkbox'||n.checked)).map(n=>[n.attrs.name,n.value]);}*[Symbol.iterator](){yield*this.rows;}getAll(name){return this.rows.filter(r=>r[0]===name).map(r=>r[1]);}}
function fixture(owner=true,owned=['classic']){
 const calls=[],errors=[],modals=[],g={owned,selected:owned[0],upgrades:{classic:3,f1:2,inferno:1},levels:{classic:2,f1:2,inferno:1},balance:42,earned:84,iscoins:7},C={account:{id:'owner',owner},escape:s=>String(s),confirmed:true,toast:e=>errors.push(e),applyGarage(){},reflectGarage(){},modal:async(...args)=>{modals.push(args);return C.confirmed;},api:async(route,body)=>{
  calls.push({route,body});if(route.startsWith('admin/v24/list'))return {items:[{id:'player',username:'Player'}]};if(route.startsWith('admin/v25/garage?'))return {id:'player',username:'Player',garage:structuredClone(g)};if(C.fail)throw Error('Try again');
  if(body.action==='bulk'){for(const id of body.cars){if(!g.owned.includes(id))g.owned.push(id);g.upgrades[id]=Math.max(g.upgrades[id],body.level);}}
  if(body.action==='bulk-lock'){g.owned=g.owned.filter(id=>!body.cars.includes(id));for(const id of body.cars)g.upgrades[id]=g.levels[id]=1;if(!g.owned.includes(g.selected))g.selected=g.owned[0];}
  if(body.action==='currency'){const field={aura:'balance',lifetime:'earned',iscoins:'iscoins'}[body.currency];g[field]+=body.amount*(body.direction==='give'?1:-1);}
  if(body.action==='upgrade')g.upgrades[body.car]=body.level;
  if(body.action==='bulk-level')for(const id of body.cars){g.upgrades[id]=body.level;g.levels[id]=Math.min(g.levels[id],body.level);}
  return {username:'Player',garage:structuredClone(g)};
 }};
 const context={Isla:{carModels:[{id:'classic',name:'Bahia Classic',price:1},{id:'f1',name:'F1',price:2},{id:'inferno',name:'Inferno',price:3}],garage:{}},IslaV22:{prices:{classic:1,f1:2,inferno:3}},IslaCommunity:C,localStorage:{getItem:()=>null,setItem(){}},crypto:require('node:crypto').webcrypto,document:{head:{append(){}},createElement:tag=>new El(tag),addEventListener(){},getElementById:()=>null},setInterval(){},FormData:Form};vm.runInNewContext(fs.readFileSync(path.join(root,'v25-ui.js'),'utf8'),context);const box=new El();return {C,box,calls,errors,modals,g};
}
async function open(f){await f.C.openV25OwnerControls(f.box);await f.box.querySelector('[data-garage]').onclick();}
const bulk=f=>f.box.querySelector('[data-action="bulk"]'),submit=f=>bulk(f).onsubmit({preventDefault(){}}),choose=(f,value)=>{const el=f.box.querySelector('#v257CarAction');el.value=value;el.onchange();};
function check(f,id,value=true){const el=bulk(f).querySelector('input[value="'+id+'"]');el.checked=value;el.onchange();}
function setLevel(f,value){const el=bulk(f).querySelector('[name="level"]');el.value=String(value);el.onchange();}

test('only Cars and Currency remain; the combined list handles all car and upgrade actions',async()=>{
 const f=fixture();await open(f);assert.equal(f.box.querySelectorAll('[data-owner-panel]').filter(el=>!el.hidden).length,1);assert.equal(f.box.querySelector('[data-owner-panel="cars"]').hidden,false);assert(!bulk(f).querySelector('input[name="cars"]').disabled);assert(f.box.querySelector('#v257ApplyCars').disabled);
 f.box.querySelector('[data-owner-tab="currency"]').onclick();assert(!f.box.querySelector('[data-owner-panel="currency"]').hidden);assert(f.box.querySelector('[data-owner-panel="cars"]').hidden);
 assert.equal(f.box.querySelectorAll('[data-owner-tab]').length,2);assert(!f.box.querySelector('[data-owner-tab="upgrade"]'));assert(!f.box.querySelector('[data-action="upgrade"]'));assert(!f.box.querySelector('[data-action="car"]'));
 f.box.querySelector('[data-owner-tab="cars"]').onclick();choose(f,'set-level');assert(!f.box.querySelector('#v257GrantLevel').hidden);assert.equal(f.box.querySelector('#v257LevelCaption').textContent,'Set exact level');assert(bulk(f).querySelector('input[value="f1"]').disabled,'exact levels apply to unlocked cars only');
});
test('search and ownership filters preserve selection; one batch grants cars or upgrades',async()=>{
 const f=fixture();await open(f);const q=f.box.querySelector('#v257CarSearch');q.value='F1';q.oninput();bulk(f).querySelector('[data-pick="shown"]').onclick();assert(f.box.querySelector('#v257Selected').textContent.startsWith('1 selected'));
 const filter=f.box.querySelector('#v257CarFilter');filter.value='owned';filter.onchange();assert(!f.box.querySelector('#v257NoCars').hidden);assert(bulk(f).querySelector('input[value="f1"]').checked,'filtered-out selections remain selected');
 q.value='';q.oninput();filter.value='all';filter.onchange();bulk(f).querySelector('[data-pick="shown"]').onclick();choose(f,'upgrades');setLevel(f,2);await submit(f);
 let p=f.calls.at(-1).body;assert.equal(p.action,'bulk');assert.equal(p.level,2);assert.deepEqual([...p.cars].sort(),['classic','f1','inferno']);assert.equal(f.g.upgrades.classic,3,'higher unlocked levels retained');
 choose(f,'cars');await submit(f);p=f.calls.at(-1).body;assert.equal(p.level,1);assert.equal(p.id,'player');assert(p.operation);bulk(f).querySelector('[data-pick="clear"]').onclick();assert(f.box.querySelector('#v257ApplyCars').disabled);
});
test('bulk lock confirms affected cars, supports cancel, and prevents locking the final car',async()=>{
 const f=fixture(true,['classic','f1','inferno']);await open(f);choose(f,'lock');check(f,'f1');check(f,'inferno');f.C.confirmed=false;const before=f.calls.length;await submit(f);assert.equal(f.calls.length,before);assert.equal(f.modals.length,1);assert(f.modals[0][1].includes('Level 1'));assert(!f.box.querySelector('#v257ApplyCars').disabled);
 f.C.confirmed=true;await submit(f);const p=f.calls.at(-1).body;assert.equal(p.action,'bulk-lock');assert.deepEqual([...p.cars],['f1','inferno']);assert.equal(p.level,undefined);assert.deepEqual(f.g.owned,['classic']);assert.equal(f.g.balance,42);assert(bulk(f).querySelector('input[value="f1"]').disabled);
 check(f,'classic');assert(f.box.querySelector('#v257ApplyCars').disabled);assert(f.box.querySelector('#v257SelectionNote').textContent.includes('Keep at least one'));const last=f.calls.length;await submit(f);assert.equal(f.calls.length,last);
});
test('non-owners are denied; a failed request keeps selections and reuses its retry identifier',async()=>{
 const denied=fixture(false);await denied.C.openV25OwnerControls(denied.box);assert.equal(denied.calls.length,0);const f=fixture();await open(f);bulk(f).querySelector('[data-pick="shown"]').onclick();f.C.fail=true;await submit(f);const operation=f.calls.at(-1).body.operation;
 assert.equal(f.box.querySelector('#v25OwnerResult').textContent,'Try again');assert(!f.box.querySelector('#v257ApplyCars').disabled);assert.equal(bulk(f).querySelectorAll('input[name="cars"]').filter(n=>n.checked).length,3);assert(!f.box.querySelector('#v25ChooseAccount').disabled);
 f.C.fail=false;await submit(f);assert.equal(f.calls.at(-1).body.operation,operation,'network retry does not duplicate a saved owner operation');
});
test('currency and bulk level setting retain their active panel and chosen level',async()=>{
 const f=fixture(true,['classic','f1']);await open(f);f.box.querySelector('[data-owner-tab="currency"]').onclick();let form=f.box.querySelector('[data-action="currency"]');form.querySelector('[name="currency"]').value='iscoins';form.querySelector('[name="direction"]').value='take';form.querySelector('[name="amount"]').value='2';await form.onsubmit({preventDefault(){}});assert.equal(f.g.iscoins,5);assert.equal(f.g.balance,42);assert(!f.box.querySelector('[data-owner-panel="currency"]').hidden);
 f.box.querySelector('[data-owner-tab="cars"]').onclick();choose(f,'set-level');bulk(f).querySelector('[data-pick="shown"]').onclick();setLevel(f,3);await submit(f);assert.equal(f.calls.at(-1).body.level,3);assert.equal(f.calls.at(-1).body.action,'bulk-level');assert.deepEqual([...f.calls.at(-1).body.cars],['classic','f1']);assert(!f.box.querySelector('[data-owner-panel="cars"]').hidden);assert.equal(f.modals.length,0,'raising levels needs no downgrade confirmation');assert.equal(f.g.levels.f1,2,'equipped level is kept when granting higher unlocks');
});
test('resetting several cars confirms, can be cancelled, and keeps cars unlocked after approval',async()=>{
 const f=fixture(true,['classic','f1','inferno']);await open(f);choose(f,'set-level');check(f,'classic');check(f,'f1');setLevel(f,1);assert(f.box.querySelector('#v257ApplyCars').textContent.includes('Level 1'));f.C.confirmed=false;const before=f.calls.length;await submit(f);assert.equal(f.calls.length,before);assert.equal(f.g.upgrades.classic,3);assert(f.modals[0][1].includes('cars stay unlocked'));
 f.C.confirmed=true;await submit(f);const p=f.calls.at(-1).body;assert.equal(p.action,'bulk-level');assert.equal(p.level,1);assert.deepEqual([...p.cars],['classic','f1']);assert.equal(f.g.upgrades.classic,1);assert.equal(f.g.levels.classic,1);assert.equal(f.g.upgrades.f1,1);assert.deepEqual(f.g.owned,['classic','f1','inferno']);assert.equal(f.g.balance,42);assert.equal(f.g.iscoins,7);assert.equal(bulk(f).querySelector('[name="level"]').value,'1','chosen target level survives saving');assert.equal(f.box.querySelector('#v257CarAction').value,'set-level');
});
test('bulk sets drop locked selections and retain retry identifiers after a failed downgrade',async()=>{
 const f=fixture(true,['classic','f1']);await open(f);bulk(f).querySelector('[data-pick="shown"]').onclick();choose(f,'set-level');assert(!bulk(f).querySelector('input[value="inferno"]').checked);assert(bulk(f).querySelector('input[value="inferno"]').disabled);setLevel(f,2);f.C.fail=true;await submit(f);const p=f.calls.at(-1).body;assert.deepEqual([...p.cars],['classic','f1']);assert.equal(p.level,2);assert(!f.box.querySelector('#v257ApplyCars').disabled);assert(f.box.querySelector('#v25OwnerResult').textContent.includes('Try again'));f.C.fail=false;await submit(f);assert.equal(f.calls.at(-1).body.operation,p.operation);assert.equal(f.g.upgrades.classic,2);assert.equal(f.g.upgrades.f1,2);assert.equal(f.g.levels.classic,2);
});
