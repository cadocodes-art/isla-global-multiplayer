/* V2.5 accounts, owner controls and creation shortcuts. No privileged client-only mutations. */
(()=>{'use strict';const W=Isla,C=IslaCommunity,E=C.escape;let device;
 try{device=localStorage.getItem('isla-signup-device');if(!device){device=crypto.randomUUID();localStorage.setItem('isla-signup-device',device);}}catch{device=crypto.randomUUID();}
 const api=C.api;C.api=async(path,body)=>{
  let drafts=[];if(path==='auth/signup'){
   const guest=!C.account;body={...body,device,...(guest?{garage:JSON.parse(JSON.stringify(W.garage))}:{})};
   if(guest)try{drafts=(await C.local('getAll')).filter(m=>!m.deleted&&m.kind==='original'&&!m.v25Imported);}catch{}
  }
  const data=await api(path,body);
  if(path.startsWith('auth/')&&data.account){C.account=data.account;C.applyGarage(data.garage);}
  if(path==='auth/signup'&&data.account){
   for(const m of drafts){try{await api('drafts/save',{...m,id:undefined});await C.local('put',{...m,v25Imported:data.account.id});}catch{C.toast('Your garage is saved. Some device maps remain available through Import device maps.',true);break;}}
  }return data;
 };
 const apply=C.applyGarage;C.applyGarage=g=>{if(g?.owned?.length)g={...g,starterPending:false};apply(g);if(g?.starterPending===false)document.getElementById('starterChoice')?.remove();};
 const init=C.init;C.init=async()=>{await init();if(C.account&&C.cloudGarage)C.applyGarage(C.cloudGarage);};
 const starter=W.ensureStarter;W.ensureStarter=()=>{if(C.account&&C.cloudGarage?.owned?.length){W.garage.starterPending=false;document.getElementById('starterChoice')?.remove();return false;}return starter?.()||false;};
 const after=W.afterCommunityStart;W.afterCommunityStart=()=>{after?.();if(C.custom&&!C.custom.info.draft&&C.query.get('play')==='1')document.getElementById('startBtn')?.click();};
 async function pulse(){if(!C.account||document.hidden)return;try{await C.api('presence/pulse',{});}catch{}}
 setInterval(pulse,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)pulse();});
 const style=document.createElement('style');style.textContent=`
 .v25-online{color:#69e5a0;font-size:.5em;vertical-align:middle}.c-slot-actions{flex-wrap:wrap}
 .v257-owner{display:grid;gap:20px;min-width:0}.v257-account-head{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}.v257-account-head small{display:block;color:#b0c0cb;margin-bottom:6px}.v257-account-head h3{overflow-wrap:anywhere}
 .v25-owner-wallets{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.v25-owner-wallets>div{padding:16px;background:#1a2b38;border:1px solid #344b5b;border-radius:12px;min-width:0}.v25-owner-wallets small{display:block;color:#b0c0cb;font-size:12px}.v25-owner-wallets strong{display:block;margin-top:4px;font-size:clamp(18px,3vw,26px);overflow-wrap:anywhere}
 .v257-owner-tabs{display:flex;flex-wrap:wrap;gap:8px}.v257-owner-tabs button{flex:1;min-height:46px}#community .v257-owner-tabs button[aria-pressed=true]{background:#edff91;color:#142118;border-color:#edff91}
 .v257-panel{display:grid;gap:18px;margin:0;padding:20px;border:1px solid #344b5b;border-radius:16px;background:#14222e;min-width:0}#community .v257-panel[hidden]{display:none!important}.v257-panel label{display:grid;gap:7px;min-width:0;color:#dbe7ef}.v257-panel input,.v257-panel select{width:100%;min-width:0;min-height:46px}.v257-panel p{margin:0}.v257-action-row,.v257-find-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:end}.v257-panel .v257-action-row>[hidden]{display:none}.v257-selection-tools{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.v257-selection-tools span{margin-left:auto;font-size:13px;color:#c5d5df}
 .v257-car-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:8px;max-height:360px;overflow:auto;padding:3px;overscroll-behavior:contain;min-width:0}.v257-panel label.v257-car-choice{display:flex;align-items:center;gap:12px;min-height:64px;padding:12px;border:1px solid #3c5363;border-radius:10px;background:#1b2e3c;cursor:pointer}#community .v257-car-choice[hidden]{display:none!important}.v257-car-choice:has(input:checked){outline:2px solid #edff91;outline-offset:-2px}.v257-car-choice:has(input:disabled){opacity:.5;cursor:default}.o-desk .v257-car-choice input{flex:none;min-width:22px;width:22px;height:22px;min-height:22px;margin:0;accent-color:#edff91}.v257-car-choice span{min-width:0}.v257-car-choice strong,.v257-car-choice small{display:block;overflow-wrap:anywhere}.v257-car-choice small{font-size:12px;color:#b0c0cb;margin-top:4px}
 .v257-apply{display:flex;flex-wrap:wrap;gap:14px;align-items:center;padding-top:16px;border-top:1px solid #344b5b}.v257-apply>p{flex:1;min-width:170px}#community .v257-primary{background:#edff91;color:#142118;border-color:#edff91;font-weight:650;min-height:48px}#community .v257-primary:hover{background:#dcefa0}#community .v257-primary[data-danger=true]{background:#56332f;color:#ffe1da;border-color:#d88679}#community .v257-primary[data-danger=true]:hover{background:#6b3d35}#v25OwnerResult:empty{display:none}#v25OwnerResult{margin:0;padding:12px 14px;background:#1d3432;border:1px solid #507469;border-radius:10px;color:#d3efde}#v25OwnerResult[data-error=true]{background:#3d2828;border-color:#98645b;color:#ffe1da}
 #community .v257-panel input,#community .v257-panel select{background:#1a2b38;color:#eef5fa;border-color:#536674}#community .v257-panel label.v257-car-choice{display:flex}#community .v257-car-choice span{color:#edf3f7;font-weight:500}#community .v257-car-choice input{width:22px}#community .v257-owner button:not(.v257-primary):not([aria-pressed=true]):hover{background:#29404f;color:#edf3f7}
 @media(max-width:600px){.v257-panel{padding:14px}.v257-owner-tabs button{padding:10px 8px}.v257-action-row,.v257-find-row{grid-template-columns:1fr}.v257-apply>button{width:100%}.v257-car-list{max-height:330px}.v257-selection-tools span{width:100%;margin:0}.v25-owner-wallets{gap:6px;grid-template-columns:1fr}.v25-owner-wallets>div{padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:12px}.v25-owner-wallets strong{margin:0;font-size:20px}.v25-owner-wallets small{font-size:12px}}
 `;document.head.append(style);
 C.openV25OwnerControls=async (box,accountId,backToAccounts)=>{
  if(!C.account?.owner)return;
  let target=null,busy=false,selected=new Set(),panel='cars',mode='cars',upgradeLevel='3',filter='all',carQuery='',retry=null,searchRequest=0;
  const catalog=()=>[...W.carModels].sort((a,b)=>(IslaV22.prices[a.id]||a.price)-(IslaV22.prices[b.id]||b.price));
  async function search(q=''){
   const request=++searchRequest,d=await C.api('admin/v24/list?kind=accounts&q='+encodeURIComponent(q));if(!box.isConnected||request!==searchRequest)return;
   box.innerHTML='<div class="v257-owner"><div><h3>Owner Controls</h3><p class="o-muted">Find a player, then manage their cars, currency, or upgrade levels.</p></div><form class="o-tools" id="v25OwnerFind"><input aria-label="Find player" placeholder="Search player username" maxlength="80" value="'+E(q)+'"><button>Search</button></form><div id="v25OwnerPeople">'+(d.items.map(a=>'<article class="o-record"><strong>'+E(a.username)+'</strong><button data-garage="'+E(a.id)+'">Manage garage</button></article>').join('')||'<p class="o-muted">No accounts found. Try another username.</p>')+'</div></div>';
   box.querySelector('form').onsubmit=e=>{e.preventDefault();search(e.target.querySelector('input').value).catch(e=>C.toast(e.message,true));};
   box.querySelectorAll('[data-garage]').forEach(b=>b.onclick=async()=>{if(busy)return;busy=true;try{await open(b.dataset.garage);}catch(e){C.toast(e.message,true);}finally{busy=false;}});
  }
  async function open(id){target=await C.api('admin/v25/garage?id='+encodeURIComponent(id));selected.clear();panel='cars';mode='cars';upgradeLevel='3';filter='all';carQuery='';retry=null;busy=false;draw();}
  function carForm(cars,g){return `<form data-action="bulk" class="v257-panel" data-owner-panel="cars">
   <div><h3>Cars</h3><p class="o-muted">Choose an action, then select the cars it should affect.</p></div>
   <div class="v257-action-row"><label>Action<select id="v257CarAction"><option value="cars">Unlock cars</option><option value="upgrades">Unlock cars & upgrades</option><option value="set-level">Set / reset upgrades</option><option value="lock">Lock cars</option></select></label><label id="v257GrantLevel"><b id="v257LevelCaption">Unlock through</b><select name="level"><option value="1">Level 1</option><option value="2">Level 2</option><option value="3" selected>Level 3 · all upgrades</option></select></label></div>
   <div class="v257-find-row"><label>Find a car<input id="v257CarSearch" type="search" placeholder="Search car names" value="${E(carQuery)}"></label><label>Show<select id="v257CarFilter"><option value="all">All cars</option><option value="owned">Unlocked cars</option><option value="locked">Locked cars</option></select></label></div>
   <div class="v257-selection-tools"><button type="button" data-pick="shown">Select shown</button><button type="button" data-pick="clear">Clear selection</button><span id="v257Selected" role="status"></span></div>
   <div class="v257-car-list">${cars.map(m=>`<label class="v257-car-choice" data-car="${E(m.id)}"><input type="checkbox" name="cars" value="${E(m.id)}" ${selected.has(m.id)?'checked':''}><span><strong>${E(m.name)}</strong><small>${g.owned.includes(m.id)?'Unlocked · level '+g.upgrades[m.id]:'Locked'}</small></span></label>`).join('')}</div><p id="v257NoCars" class="o-muted" hidden>No cars match this search.</p>
   <div class="v257-apply"><p id="v257SelectionNote" class="o-muted"></p><button type="submit" id="v257ApplyCars" class="v257-primary">Unlock selected cars</button></div></form>`;}
  function draw(message='',isError=false){
   if(!box.isConnected)return;const g=target.garage,cars=catalog();
   box.innerHTML=`<div class="v257-owner"><div class="v257-account-head"><div><small>MANAGING PLAYER</small><h3>${E(target.username)}</h3></div><button id="v25ChooseAccount">${backToAccounts?'← Accounts':'Change player'}</button></div>
    <div class="v25-owner-wallets">${[['Available Aura',g.balance],['Lifetime Aura',g.earned],['Iscoins',g.iscoins]].map(([label,n])=>`<div><small>${label}</small><strong>${Number(n||0).toLocaleString()}</strong></div>`).join('')}</div>
    <nav class="v257-owner-tabs" aria-label="Garage management">${[['cars','Cars'],['currency','Currency']].map(([id,label])=>`<button type="button" data-owner-tab="${id}" aria-pressed="${panel===id}">${label}</button>`).join('')}</nav>
    <p id="v25OwnerResult" role="status" data-error="${isError}">${E(message)}</p>${carForm(cars,g)}
    <form data-action="currency" class="v257-panel" data-owner-panel="currency"><div><h3>Currency</h3><p class="o-muted">Available Aura and lifetime Aura are separate balances.</p></div><div class="v257-action-row"><label>Balance<select name="currency"><option value="aura">Available Aura</option><option value="lifetime">Lifetime Aura</option><option value="iscoins">Iscoins</option></select></label><label>Action<select name="direction"><option value="give">Give</option><option value="take">Remove</option></select></label></div><label>Amount<input name="amount" type="number" min="1" max="1000000000" step="1" required inputmode="numeric" placeholder="Enter amount"></label><div class="v257-apply"><p class="o-muted">Only the balance you choose will change.</p><button class="v257-primary">Apply currency change</button></div></form>
    <p class="o-muted">Changes are saved to this account and recorded in Moderation history. Players already in the game should refresh to load them.</p></div>`;
   box.querySelector('#v25ChooseAccount').onclick=()=>{if(!busy)(backToAccounts?backToAccounts():search()).catch(e=>C.toast(e.message,true));};
   const bulk=box.querySelector('[data-action="bulk"]'),choices=[...bulk.querySelectorAll('input[name="cars"]')],rows=[...bulk.querySelectorAll('[data-car]')];
   const modeInput=box.querySelector('#v257CarAction'),queryInput=box.querySelector('#v257CarSearch'),filterInput=box.querySelector('#v257CarFilter');modeInput.value=mode;filterInput.value=filter;
   function showPanel(){box.querySelectorAll('[data-owner-panel]').forEach(el=>el.hidden=el.dataset.ownerPanel!==panel);box.querySelectorAll('[data-owner-tab]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.ownerTab===panel)));}
   box.querySelectorAll('[data-owner-tab]').forEach(el=>el.onclick=()=>{if(!busy){panel=el.dataset.ownerTab;showPanel();}});showPanel();
   const levelInput=bulk.querySelector('[name="level"]');levelInput.value=upgradeLevel;
   const eligible=id=>!['lock','set-level'].includes(mode)||g.owned.includes(id);
   function updateCars(){
    let shown=0;for(const row of rows){const model=cars.find(m=>m.id===row.dataset.car),owned=g.owned.includes(model.id);row.hidden=!(model.name.toLowerCase().includes(carQuery.trim().toLowerCase())&&(filter==='all'||(filter==='owned'?owned:!owned)));if(!row.hidden)shown++;}
    for(const el of choices){if(!eligible(el.value))selected.delete(el.value);el.checked=selected.has(el.value);el.disabled=busy||!eligible(el.value);}
    const locking=mode==='lock',setting=mode==='set-level',remaining=g.owned.filter(id=>!selected.has(id)).length,invalid=locking&&remaining===0;
    box.querySelector('#v257Selected').textContent=selected.size+' selected · '+shown+' shown';box.querySelector('#v257NoCars').hidden=!!shown;box.querySelector('#v257GrantLevel').hidden=mode!=='upgrades'&&!setting;box.querySelector('#v257LevelCaption').textContent=setting?'Set exact level':'Unlock through';
    const apply=box.querySelector('#v257ApplyCars');apply.textContent=(setting?'Set selected cars to Level '+upgradeLevel:(locking?'Lock':mode==='upgrades'?'Unlock & upgrade':'Unlock')+' selected cars')+(selected.size?' ('+selected.size+')':'');apply.setAttribute('data-danger',String(locking||setting&&[...selected].some(id=>g.upgrades[id]>Number(upgradeLevel))));apply.disabled=busy||!selected.size||invalid;
    box.querySelector('#v257SelectionNote').textContent=locking?(invalid?'Keep at least one car unlocked. Deselect a car to continue.':'Locking resets upgrades for these cars. '+remaining+' car'+(remaining===1?' remains':'s remain')+' unlocked.'):(setting?'Sets unlocked cars to exactly this upgrade level. Level 1 resets upgrades; the cars stay unlocked. No currency is spent or refunded.':mode==='upgrades'?'Higher unlocked levels are kept. Equipped levels stay the same. No currency is spent.':'Unlocks ownership without lowering existing upgrades. No currency is spent.');
   }
   choices.forEach(el=>el.onchange=()=>{if(el.checked)selected.add(el.value);else selected.delete(el.value);updateCars();});
   bulk.querySelectorAll('[data-pick]').forEach(el=>el.onclick=()=>{if(busy)return;if(el.dataset.pick==='clear')selected.clear();else for(const row of rows)if(!row.hidden&&eligible(row.dataset.car))selected.add(row.dataset.car);updateCars();});
   modeInput.onchange=()=>{mode=modeInput.value;updateCars();};levelInput.onchange=()=>{upgradeLevel=levelInput.value;updateCars();};queryInput.oninput=()=>{carQuery=queryInput.value;updateCars();};filterInput.onchange=()=>{filter=filterInput.value;updateCars();};updateCars();
   function controls(disabled){box.querySelectorAll('button,input,select').forEach(el=>el.disabled=disabled);updateCars();}
   for(const form of box.querySelectorAll('[data-action]'))form.onsubmit=async e=>{
    e.preventDefault();if(busy)return;const action=form.dataset.action,values=new FormData(form),p={...Object.fromEntries(values),id:target.id,action};
    if(action==='currency')p.amount=Number(p.amount);
    if(action==='bulk'){p.cars=[...selected];if(!p.cars.length)return;if(mode==='lock'){if(!g.owned.some(id=>!selected.has(id)))return;p.action='bulk-lock';delete p.level;}else if(mode==='set-level'){p.action='bulk-level';p.level=Number(p.level);}else p.level=mode==='upgrades'?Number(p.level):1;}
    busy=true;controls(true);
    try{
     if(p.action==='bulk-lock'){
      const names=cars.filter(m=>selected.has(m.id)).map(m=>m.name);
      const yes=await C.modal('Lock '+names.length+' car'+(names.length===1?'':'s')+' for '+target.username+'?',`<p>These cars will become locked, and their upgrades will reset to Level 1.</p><ul>${names.map(n=>'<li>'+E(n)+'</li>').join('')}</ul><p>Aura and Iscoins stay unchanged. You can unlock the cars again later.</p>`,[{label:'Lock selected cars',value:true,primary:true},{label:'Cancel',value:false}]);if(!yes)return;
     }
     if(p.action==='bulk-level'&&p.cars.some(id=>g.upgrades[id]>p.level)){
      const names=cars.filter(m=>p.cars.includes(m.id));
      const yes=await C.modal('Set '+names.length+' car'+(names.length===1?'':'s')+' to Level '+p.level+' for '+target.username+'?',`<p>Higher upgrade unlocks will be removed. Equipped levels above Level ${p.level} will also be lowered. The cars stay unlocked; Aura and Iscoins stay unchanged.</p><ul>${names.map(m=>'<li>'+E(m.name)+' · Level '+g.upgrades[m.id]+' → '+p.level+'</li>').join('')}</ul>`,[{label:p.level===1?'Reset selected upgrades':'Set selected upgrade levels',value:true,primary:true},{label:'Cancel',value:false}]);if(!yes)return;
     }
     const signature=JSON.stringify(p);if(!retry||retry.signature!==signature)retry={signature,operation:crypto.randomUUID()};p.operation=retry.operation;
     const data=await C.api('admin/v25/garage',p);target={...target,...data};retry=null;if(target.id===C.account?.id)C.reflectGarage(data.garage);busy=false;
     if(p.action==='bulk-lock')selected.clear();
     const message=p.action==='bulk-level'?'Set '+p.cars.length+' selected car'+(p.cars.length===1?'':'s')+' to Level '+p.level+'. ':p.action==='bulk-lock'?'Locked '+p.cars.length+' car'+(p.cars.length===1?'':'s')+'. ':action==='bulk'?'Unlocked '+p.cars.length+' selected car'+(p.cars.length===1?'':'s')+(p.level>1?' through level '+p.level:'')+'. ':'';
     draw(message+'Saved to '+target.username+'.');
    }catch(err){const result=box.querySelector('#v25OwnerResult');if(result){result.textContent=err.message;result.setAttribute('data-error','true');}}
    finally{busy=false;if(form.isConnected)controls(false);}
   };
  }
  if(accountId)await open(accountId);else await search();
 };
})();
