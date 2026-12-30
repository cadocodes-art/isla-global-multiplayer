(()=>{'use strict';const C=IslaCommunity,E=C.escape;
 const style=document.createElement('style');style.textContent='.profile-role-badges{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:16px;width:100%;margin:0 auto 18px}.profile-role-badges+.c-kicker{display:block}.profile-role-badges .pt-badge{margin:0}.owner-badge{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;box-sizing:border-box;min-height:96px;padding:14px 20px;border:2px solid #e5bf6f;border-radius:18px;background:linear-gradient(135deg,#564016,#252d37);color:#fff0bd;font:900 22px/1 Arial;letter-spacing:1px;box-shadow:0 0 24px #d7b25d30}.owner-badge small{font:700 9px/1.4 Arial;letter-spacing:2px;margin-top:9px}.pt-badge{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;vertical-align:middle;min-width:72px;min-height:72px;padding:10px 14px;margin:12px;border:2px solid #c7acff;border-radius:18px;background:linear-gradient(135deg,#493777,#192f48);color:#efe8ff;font:900 32px/1 Arial;box-shadow:0 0 24px #af8bff30}.pt-badge small{font:700 9px/1.4 Arial;letter-spacing:1px;margin-top:7px}.pt-entry{min-height:44px}.pt-note{color:#cbbbe4;line-height:1.5}.pt-roster{display:grid;gap:12px}.pt-roster article{display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-bottom:1px solid #ffffff25;padding:10px 0}';document.head.append(style);
 const ownerStyle=document.createElement("style");ownerStyle.textContent=` .pt-buttons{display:flex;align-items:stretch;gap:8px;grid-column:1/-1;flex-wrap:wrap}
 .pt-buttons button{flex:1;min-height:44px;white-space:nowrap}
 .community-menu-buttons .pt-buttons{width:100%;flex-basis:100%}
 .community-menu-buttons .pt-buttons button{border:1px solid #c9ddd85c;border-radius:5px;background:#102f3be0;color:#dce9d6;font:600 12px system-ui;text-align:center;cursor:pointer;padding:8px}
 #community .pt-buttons .pt-release,.community-menu-buttons .pt-buttons .pt-release{background:#d5ed9d;color:#173b3c;border-color:#d5ed9d;font-weight:650}
 #community .pt-buttons .pt-release:hover,.pt-buttons .pt-release:hover{background:#e1f6b1}
 .c-modal [data-owner-pin]{font-size:18px;letter-spacing:.2em;min-height:48px}
 .c-modal [data-owner-pin]::placeholder{letter-spacing:normal;font-size:15px}
 body:not(.playing) #intro:has(.pt-buttons){overflow:auto}
 body:not(.playing) #intro:has(.pt-buttons) .intro-card{padding-bottom:65px}
 @media(max-height:540px) and (orientation:landscape){
 body:not(.playing) #intro:has(.pt-buttons) .intro-card{padding-bottom:82px}
 .community-menu-buttons.has-games .pt-buttons button{font-size:11px!important;letter-spacing:0!important;padding:5px!important}
 body:not(.playing) #intro:has(.pt-buttons) #news28{top:max(282px,calc(100% - 92px))}
 }
 @media(max-height:365px) and (orientation:landscape){
 body:not(.playing) #intro:has(.pt-buttons) #news28{top:251px}
 }
 @media(max-height:720px) and (min-height:541px) and (min-width:701px){
 body:not(.playing) #intro:has(.pt-buttons) #news28{bottom:24px}
 }
 @media(max-width:700px) and (orientation:portrait){
 body:not(.playing) #intro:has(.pt-buttons) .intro-card{padding-bottom:0}
 }

`;document.head.append(ownerStyle);
 // The owner grant is short-lived and stays in this page's memory.
 const api=C.api;
 let access=null,asking=null,lockTimer;
 const dashboard=()=>C.query.get('view')==='owner';
 const pinField='<label>Owner PIN<input type="password" autocomplete="off" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" placeholder="6 digits" data-owner-pin></label>';
 async function pinPrompt(title,text,action,submit){
  let sending=false;
  return C.modal(title,text+pinField,[{label:action,primary:true,read:async box=>{
   if(sending)return;
   const input=box.querySelector('[data-owner-pin]'),pin=input.value;
   if(!/^\d{6}$/.test(pin))throw Error('Enter all six digits.');
   sending=true;input.value='';input.disabled=true;
   const buttons=box.querySelectorAll('[data-choice]');
   for(const b of buttons)b.disabled=true;
   try{return await submit(pin);}
   finally{sending=false;input.disabled=false;for(const b of buttons)b.disabled=false;input.focus();}
  }},{label:'Cancel',value:false}],box=>{
   const input=box.querySelector('[data-owner-pin]');
   box.addEventListener('keydown',e=>{
    if(sending&&e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();}
    if(action==='Unlock'&&e.key==='Enter'&&e.target===input){e.preventDefault();box.querySelector('[data-choice="0"]').click();}
   },true);
  });
 }
 function lock(){
  access=null;clearTimeout(lockTimer);
  if(dashboard()){
   document.getElementById('community')?.replaceChildren();
   document.querySelectorAll('.c-modal-backdrop').forEach(e=>e.remove());
   location.reload();
  }
 }
 window.addEventListener('pagehide',()=>{access=null;if(dashboard())document.getElementById('community')?.replaceChildren();});
 window.addEventListener('pageshow',e=>{if(e.persisted&&dashboard())lock()});
 async function unlock(){
  if(access)return true;
  if(!asking)asking=pinPrompt('Owner dashboard','<p>Enter your PIN to unlock owner controls for up to 10 minutes on this page.</p>','Unlock',
   pin=>api('owner/unlock',{pin})).then(data=>{
    if(!data?.proof)return false;
    access=data.proof;
    clearTimeout(lockTimer);lockTimer=setTimeout(lock,10*60*1000);
    return true;
   }).finally(()=>{asking=null;});
  return asking;
 }
 C.ownerGrant=()=>access;
 C.api=async(path,body)=>{
  const ownerAction=path.startsWith('admin/')||body!==undefined&&(path==='v28/news'||path==='v28/published/tier');
  if(!ownerAction||!C.account?.owner)return api(path,body);
  if(!await unlock())throw Error('Owner controls are locked.');
  try{return await api(path,body);}
  catch(e){
   if(e.status!==423)throw e;
   access=null;
   if(!await unlock())throw Error('Owner controls are locked.');
   return api(path,body);
  }
 };
 const openView=C.openView;
 C.openView=async view=>{
  if(view==='owner'&&C.account?.owner&&!await unlock()){
   C.go({view:'profile',id:C.account.id});return;
  }
  return openView(view);
 };
 async function confirmPublication(button,listed){
  button.disabled=true;
  try{
   const current=await api('playtest/status'),r=current.release;
   if(!current.canRelease||!r?.build||listed.build!==r.build||listed.version!==r.version){
    C.toast('The available update changed. Refresh to see the current version.');return;
   }
   const done=await pinPrompt('Release V'+r.version+' publicly?',
    '<p>Players will get <b>V'+E(r.version)+'</b> instead of V'+E(current.publicVersion)+' the next time they open ISLA.</p>'+
    '<p>Public progress and maps stay in place. Playtester saves, test maps and ratings stay private.</p>',
    'Release publicly',pin=>api('owner/release',{pin,id:r.id,version:r.version,build:r.build}));
   if(done?.ok){
    button.remove();
    await C.modal('V'+done.version+' is live','<p>Players can open the new version now.</p>',[{label:'Open ISLA',value:true,primary:true}]);
    location.assign('/?menu=1');
   }
  }catch(e){C.toast(e.message,true);}
  finally{button.disabled=false;}
 }
 C.mountPlaytestButton=async parent=>{
  if(!parent||window.ISLA_PLAYTEST||!(C.account?.playtester||C.account?.owner)||parent.querySelector('.pt-entry'))return;
  const group=document.createElement('div');group.className='pt-buttons';
  const button=document.createElement('button');button.className='pt-entry';button.textContent='Playtester builds';group.append(button);parent.append(group);
  let status=null;
  try{
   status=await C.api('playtest/status');
   if(status.available)button.textContent='Playtest V'+status.release.version;
   if(C.account?.owner&&status.canRelease&&status.release?.build){
    const candidate=status.release,release=document.createElement('button');
    release.className='pt-release';release.textContent='Release V'+candidate.version;
    release.setAttribute('aria-haspopup','dialog');release.onclick=()=>confirmPublication(release,candidate);
    group.append(release);
   }
  }catch{}

  button.onclick=async()=>{button.disabled=true;try{status=await C.api('playtest/status');if(!status.available){await C.modal('Playtester builds','<p>No raw update is available yet. A Playtest button will show the version when a test build is released.</p><p class="pt-note">Test progress is separate from regular ISLA.</p>');return;}const yes=await C.modal('Playtest V'+status.release.version,'<p>This is an unfinished update. Expect bugs, glitches and visual errors.</p><p>Your first test save starts with a copy of your normal garage. Test progress and created maps stay separate. Use <b>Return to regular ISLA</b> to come back.</p>',[{label:'Playtest V'+status.release.version,value:true,primary:true},{label:'Cancel',value:false}]);if(yes)location.assign('/playtest/'+encodeURIComponent(status.release.id)+'/?menu=1');}catch(e){C.toast(e.message,true);}finally{button.disabled=false;}};
 };
 const menu=C.menu;C.menu=()=>{menu();C.mountPlaytestButton(document.querySelector('.community-menu-buttons'));};
 C.openPlaytestOwnerControls=async box=>{
  if(!C.account?.owner)return;const render=async(q='')=>{const [d,accounts,status]=await Promise.all([C.api('admin/v255/playtesters'),C.api('admin/v24/list?kind=accounts&q='+encodeURIComponent(q)),C.api('playtest/status')]);if(!box.isConnected)return;const ids=new Set(d.players.map(p=>p.id));box.innerHTML='<h3>Playtesters</h3><p class="pt-note">PT accounts have a profile badge and access to unfinished builds. Your owner account can also playtest.</p><p>'+(status.available?'Available: V'+E(status.release.version):'No raw build uploaded yet.')+'</p><h4>Current Playtesters</h4><div class="pt-roster">'+(d.players.map(p=>'<article><strong>'+E(p.username)+' · PT</strong><button data-pt-id="'+E(p.id)+'" data-enabled="false">Remove PT access</button></article>').join('')||'<p>No Playtesters yet.</p>')+'</div><form id="ptFind" class="o-tools"><input aria-label="Find account for Playtester access" placeholder="Search username" value="'+E(q)+'"><button>Search</button></form><div class="pt-roster">'+accounts.items.map(p=>'<article><strong>'+E(p.username)+'</strong><button data-pt-id="'+E(p.id)+'" data-enabled="'+!ids.has(p.id)+'">'+(ids.has(p.id)?'Remove PT access':'Make Playtester')+'</button></article>').join('')+'</div>';
   box.querySelector('#ptFind').onsubmit=e=>{e.preventDefault();render(e.target.querySelector('input').value).catch(e=>C.toast(e.message,true));};box.querySelectorAll('[data-pt-id]').forEach(button=>button.onclick=async()=>{button.disabled=true;try{await C.api('admin/v255/playtesters',{id:button.dataset.ptId,enabled:button.dataset.enabled==='true'});await render(q);}catch(e){C.toast(e.message,true);button.disabled=false;}});
  };await render();
 };
})();
