/* V1.6 community client. Drafts stay local for guests; accounts use the server. */
(()=>{'use strict';
 const C=window.IslaCommunity={account:null,online:/^https?:$/.test(location.protocol),ready:false},clone=x=>JSON.parse(JSON.stringify(x));
 C.query=new URLSearchParams(location.search);C.go=params=>{const url=new URL(location.href);url.search=new URLSearchParams(params).toString();url.hash='';location.assign(url.href);};
 C.api=async(path,body)=>{if(!C.online)throw Error('Open the online game to use accounts and community maps. Your local maps still work here.');const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);try{const r=await fetch('/api/'+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(C.ownerGrant?.()&&(path.startsWith('admin/')||path==='v28/news'||path==='v28/published/tier')?{'X-ISLA-Owner':C.ownerGrant()}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:controller.signal});const data=await r.json().catch(()=>({error:'The online game needs the V1.6 server update.'}));if(!r.ok||data.error)throw Object.assign(Error(data.error||'Request failed.'),{status:r.status,retryAfter:Math.max(0,Math.min(86400,Number(data.retryAfter)||Number(r.headers.get('Retry-After'))||0))});return data;}catch(e){if(e.name==='AbortError')throw Error('The connection timed out. Your changes are still on this screen. Try again.');throw e;}finally{clearTimeout(timer);}};
 let database;C.db=()=>database||(database=new Promise((resolve,reject)=>{const req=indexedDB.open('isla-map-maker-v16',1);req.onupgradeneeded=()=>req.result.createObjectStore('maps',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(Error('Map storage is unavailable. Allow this site to save data.'));}));
 C.local=async(action,value)=>{const db=await C.db();return new Promise((resolve,reject)=>{const t=db.transaction('maps',action==='getAll'||action==='get'?'readonly':'readwrite'),s=t.objectStore('maps'),r=action==='getAll'?s.getAll():s[action](value);t.oncomplete=()=>resolve(r.result);t.onerror=()=>reject(Error('Could not save this map. Check your device storage.'));});};
 C.drafts=async()=>{if(C.account)return (await C.api('drafts?brief=1')).maps;const maps=await C.local('getAll');for(const m of maps)if(m.deleted&&Date.now()-m.deleted>5*86400000)await C.local('delete',m.id);return maps.filter(m=>!m.deleted||Date.now()-m.deleted<=5*86400000);};
 // Owner playtests use a private per-tab snapshot. Only the explicit publish action writes a live map.
 const ownerKey=id=>'isla-owner-test:'+C.account?.id+':'+id;
 C.testSnapshot=record=>{if(!C.account?.owner||!record.adminId)throw Error('Owner access required.');const snapshot={...record,document:IslaMaker.validate(record.document),unpublished:true};sessionStorage.setItem(ownerKey(record.id),JSON.stringify(snapshot));return snapshot};
 C.clearTest=id=>sessionStorage.removeItem(ownerKey(id));
 C.draft=async id=>{
  if(id?.startsWith('admin:')){
    if(!C.account?.owner)throw Error('Owner access required.');
    const temp=sessionStorage.getItem(ownerKey(id));
    if(temp&&(C.query.has('draft')||C.query.has('resume')))return JSON.parse(temp);
    return (await C.api('admin/v24/map/edit?id='+encodeURIComponent(id.slice(6)))).map;
  }
  return C.account?(await C.api('drafts/item?id='+encodeURIComponent(id))).map:(await C.drafts()).find(m=>m.id===id);
 };
// Serialize the version check with the write, including across tabs.
C.putDraft=async (record,prior)=>{
 const verify=(old,rows)=>{
   if(prior.id&&(!old||old.deleted||old.updated!==prior.updated))
    throw Object.assign(Error('This draft changed elsewhere. Save a copy to keep both versions.'),{conflict:true});
   if(record.kind==='original'&&rows.some(m=>!m.deleted&&m.kind!=='copy'&&m.id!==record.id&&m.slot===record.slot))
    throw Object.assign(Error('This slot is in use. Save a copy in another slot.'),{conflict:true});
   record.updated=Math.max(Date.now(),(old?.updated||0)+1);
 };
 const runtime=window.IslaOffline;
 if(runtime?.temporaryMaps){verify(runtime.maps.get(record.id),[...runtime.maps.values()]);runtime.maps.set(record.id,runtime.clone(record));return record}
 const db=await C.db();
 return new Promise((resolve,reject)=>{
   const tx=db.transaction('maps','readwrite'),maps=tx.objectStore('maps');
   let failure;
   tx.oncomplete=()=>resolve(record);
   tx.onabort=()=>reject(failure||Error('Could not save this map. Check device storage.'));
   const check=prior.id?maps.get(record.id):maps.getAll();
   check.onsuccess=()=>{try{verify(prior.id?check.result:null,prior.id?[]:check.result);maps.put(record)}catch(err){failure=err;tx.abort()}};
 });
};
 C.saveDraft=async m=>{const document=IslaMaker.validate(m.document);if(m.adminId){if(!C.account?.owner)throw Error('Owner access required.');if(!await C.confirm('Publish your owner edits to '+m.name+' now? The creator keeps their credit and separate draft. A backup is kept for seven days.'))throw Error('Publishing canceled. Your edits are still here.');return (await C.api('admin/v24/map/save',{...m,document})).map;}if(C.account){const out=await C.api('drafts/save',{...m,document,id:m.id?.startsWith('local-')?undefined:m.id});return out.map;}if(!m.id)await C.drafts();const record={...m,document,id:m.id||'local-'+crypto.randomUUID(),updated:Date.now(),deleted:0,kind:m.kind||'original'};return C.putDraft(record,m);};
 C.removeDraft=async id=>{if(C.account)return C.api('drafts/delete',{id});const m=await C.draft(id);if(!m)throw Error('Map not found.');m.deleted=Date.now();await C.local('put',m);};
 C.restoreDraft=async id=>{if(C.account)return C.api('drafts/restore',{id});const maps=await C.drafts(),m=maps.find(v=>v.id===id);if(!m)throw Error('This map has expired.');if(m.kind!=='copy'){const occupied=maps.filter(v=>!v.deleted&&v.kind!=='copy').map(v=>v.slot);if(occupied.includes(m.slot)){m.slot=Array.from({length:50},(_,i)=>i).find(i=>!occupied.includes(i));if(m.slot===undefined)throw Error('Free a slot before restoring this map.');}}m.deleted=0;await C.local('put',m);};
 C.renameDraft=async(m,name,description)=>{if(C.account)return C.api('drafts/rename',{id:m.id,name,description});return C.putDraft({...m,name,description},m);};
 C.copy=async id=>{if(C.account)return C.api('maps/copy',{id});const {map,document}=await C.api('maps/document?id='+encodeURIComponent(id)),maps=await C.drafts();if(maps.filter(m=>m.kind==='copy'&&!m.deleted).length>=50)throw Error('Your Level copies section is full.');const m=await C.saveDraft({name:map.name,description:map.description,preview:map.preview,document,kind:'copy',slot:-1,source:map.source||{id,name:map.creator.username}});return {id:m.id};};
 C.init=async()=>{if(C.ready)return;C.ready=true;if(C.online){try{const d=await C.api('me');C.account=d.account;C.cloudGarage=d.garage;C.authMode=d.authMode;}catch(e){C.connectionError=e.message;}}};
 C.applyGarage=g=>{if(!g)return;g=globalThis.IslaV22?IslaV22.normalize(clone(g)):g;for(const k of ['balance','earned','bestChain','owned','starterPending','selected','colors','iscoins','upgrades','levels','trailColor','showIscoins','manualNukes'])if(g[k]!==undefined)Isla.garage[k]=clone(g[k]);if(Isla.aura){Isla.aura.total=g.earned;Isla.aura.bestChain=g.bestChain||0;}C.cloudGarage=clone(g);const pick=Isla.laser?.matchCar;if(pick&&Isla.garage.owned?.includes(pick.id)){Isla.garage.selected=pick.id;Isla.garage.levels??={};Isla.garage.levels[pick.id]=pick.level;}globalThis.IslaV22?.normalize(Isla.garage);};
 let saveTimer,queue=[],flushPromise=null,run=null,starting=null,playResult=null;
 const visit=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 const queueKey=()=>C.account?'isla-v16-rewards-'+C.account.id:null;
 function saveQueue(){try{localStorage.setItem(queueKey(),JSON.stringify(queue));}catch{C.syncError='Allow browser storage to keep pending aura safe.';}}
 function pendingTotal(){return queue.reduce((sum,item)=>sum+item.points,0);}
 C.getRun=()=>run;
 function reflect(g){C.applyGarage(g);Isla.garage.balance+=pendingTotal();Isla.garage.earned+=pendingTotal();if(Isla.aura)Isla.aura.total=Isla.garage.earned;}
 C.reflectGarage=reflect;
 C.startRun=()=>playResult?Promise.resolve(playResult):starting||(starting=C.api('play/start',{map:C.custom?.info?.id||Isla.mapId||'islands',visit}).then(d=>{run=d.run;playResult=d;return d;}).finally(()=>starting=null));
 C.flush=()=>{if(!C.account||!queue.length)return Promise.resolve();if(flushPromise)return flushPromise;flushPromise=(async()=>{while(queue.length){const item=queue[0];try{const d=await C.api('garage/earn',item);queue.shift();saveQueue();reflect(d.garage);C.syncError='';}catch(e){C.syncError=e.message;if([400,403,404,409].includes(e.status)){queue.shift();saveQueue();const d=await C.api('garage');reflect(d.garage);C.toast?.('Some pending aura could not be awarded: '+e.message,true);}break;}}})().finally(()=>flushPromise=null);return flushPromise;};
 C.installGarage=()=>{const W=Isla,g=W.garage,originalEarn=W.onAuraEarn;
  if(C.account&&C.cloudGarage){try{const saved=JSON.parse(localStorage.getItem(queueKey())||'[]');if(Array.isArray(saved))queue=saved.filter(v=>v&&typeof v.run==='string'&&typeof v.event==='string'&&Number.isSafeInteger(v.points)&&v.points>0&&v.points<=100000).slice(0,2000);}catch{}reflect(C.cloudGarage);C.flush();g.save=()=>{clearTimeout(saveTimer);saveTimer=setTimeout(()=>C.api('garage/update',{selected:g.selected,colors:g.colors}).catch(e=>{C.syncError=e.message;}),400);};const change=W.changeCar;W.changeCar=async id=>{await C.flush();const d=await C.api('garage/buy',{car:id});reflect(d.garage);return change(id);};g.credit=(points,best=0)=>{if(!Number.isSafeInteger(points)||points<=0)return;const add=()=>{if(!run)return;let left=points;while(left>0){const amount=Math.min(100000,left);queue.push({event:crypto.randomUUID(),points:amount,best,run});left-=amount;}saveQueue();g.balance+=points;g.earned+=points;g.bestChain=Math.max(g.bestChain,best);};if(run)add();else C.startRun().then(add).catch(e=>{C.syncError=e.message;});};setInterval(()=>C.flush(),4000);const render=W.renderGarage;W.renderGarage=()=>{render();document.getElementById('garageSave').textContent=C.syncError?'Sync pending: '+C.syncError:queue.length?'Saving earned aura…':'Saved to your account · '+C.account.username;};}
  W.onAuraEarn=(points,best)=>{if(C.custom&&!C.custom.info?.approved)return;originalEarn(points,best);};
 };
 C.escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
})();
