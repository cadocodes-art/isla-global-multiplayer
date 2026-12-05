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
 const style=document.createElement('style');style.textContent='.v25-online{color:#69e5a0;font-size:.5em;vertical-align:middle}.v25-owner-wallets{display:flex;flex-wrap:wrap;gap:16px;margin:16px 0}.v25-owner-forms{display:grid;gap:18px}.v25-owner-forms form{display:flex;gap:10px;flex-wrap:wrap;padding:16px;border:1px solid #526879;border-radius:14px}.v25-owner-forms label{display:grid;gap:6px;min-width:140px;flex:1}.v25-owner-forms button{align-self:end;min-height:44px}.v25-owner-forms h3{width:100%;margin:0}.c-slot-actions{flex-wrap:wrap}';document.head.append(style);
 C.openV25OwnerControls=async box=>{
  if(!C.account?.owner)return;let target=null,busy=false;
  async function search(q=''){const d=await C.api('admin/v24/list?kind=accounts&q='+encodeURIComponent(q));if(!box.isConnected)return;
   box.innerHTML='<h3>Owner Controls</h3><p>Choose an account to manage its garage.</p><form class="o-tools" id="v25OwnerFind"><input aria-label="Find player" placeholder="Player username" value="'+E(q)+'"><button>Search</button></form><div id="v25OwnerPeople">'+d.items.map(a=>'<article class="o-record"><strong>'+E(a.username)+'</strong><button data-garage="'+E(a.id)+'">Manage garage</button></article>').join('')+'</div>';
   box.querySelector('form').onsubmit=e=>{e.preventDefault();search(e.target.querySelector('input').value).catch(e=>C.toast(e.message,true));};box.querySelectorAll('[data-garage]').forEach(b=>b.onclick=()=>open(b.dataset.garage).catch(e=>C.toast(e.message,true)));
  }
  async function open(id){target=await C.api('admin/v25/garage?id='+encodeURIComponent(id));draw();}
  function draw(){if(!box.isConnected)return;const g=target.garage,cars=[...W.carModels].sort((a,b)=>(IslaV22.prices[a.id]||a.price)-(IslaV22.prices[b.id]||b.price)),options=cars.map(m=>'<option value="'+E(m.id)+'">'+E(m.name)+(g.owned.includes(m.id)?' · owned':' · locked')+'</option>').join('');
   box.innerHTML='<button id="v25ChooseAccount">← Choose another account</button><h3>'+E(target.username)+'</h3><div class="v25-owner-wallets"><b>'+g.balance.toLocaleString()+' available Aura</b><span>'+g.earned.toLocaleString()+' lifetime Aura</span><b>'+g.iscoins.toLocaleString()+' Iscoins</b></div><div class="v25-owner-forms"><form data-action="currency"><h3>Currency</h3><label>Balance<select name="currency"><option value="aura">Available Aura</option><option value="lifetime">Lifetime Aura</option><option value="iscoins">Iscoins</option></select></label><label>Amount<input name="amount" type="number" min="1" max="1000000000" step="1" required inputmode="numeric"></label><button name="direction" value="give">Give</button><button name="direction" value="take">Remove</button></form><form data-action="car"><h3>Cars</h3><label>Car<select name="car">'+options+'</select></label><button name="unlock" value="true">Unlock</button><button name="unlock" value="false">Remove car</button></form><form data-action="upgrade"><h3>Upgrade levels</h3><label>Owned car<select name="car">'+cars.filter(m=>g.owned.includes(m.id)).map(m=>'<option value="'+E(m.id)+'">'+E(m.name)+' · level '+g.upgrades[m.id]+'</option>').join('')+'</select></label><label>Unlocked through<select name="level"><option value="1">Level 1</option><option value="2">Level 2</option><option value="3">Level 3</option></select></label><button>Set upgrade level</button></form></div><p class="o-muted">Changes are saved to this account and recorded in Moderation history. Available Aura and lifetime Aura are separate balances. Players who are already driving should refresh the game to load these changes.</p><p id="v25OwnerResult" role="status"></p>';
   box.querySelector('#v25ChooseAccount').onclick=()=>search().catch(e=>C.toast(e.message,true));
   for(const form of box.querySelectorAll('[data-action]'))form.onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;form.querySelectorAll('button').forEach(b=>b.disabled=true);const action=form.dataset.action,p={...Object.fromEntries(new FormData(form)),id:target.id,action,operation:crypto.randomUUID()};if(action==='currency'){p.amount=Number(p.amount);p.direction=e.submitter?.value||'give';}if(action==='car')p.unlock=e.submitter?.value==='true';if(action==='upgrade')p.level=Number(p.level);
    try{const data=await C.api('admin/v25/garage',p);target={...target,...data};if(target.id===C.account.id)C.reflectGarage(data.garage);draw();box.querySelector('#v25OwnerResult').textContent='Saved to '+target.username+'.';}catch(err){box.querySelector('#v25OwnerResult').textContent=err.message;}finally{busy=false;form.querySelectorAll('button').forEach(b=>b.disabled=false);}
   };
  }await search();
 };
})();
