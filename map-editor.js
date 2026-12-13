(()=>{'use strict';const C=IslaCommunity,M=IslaMaker,A=IslaMakerAssets,T=THREE,S=IslaMakerSelection,E=C.escape,U=Isla.units;
 // Keep the map under the pointer for both one- and two-finger pans.
 // Keep focus height fixed: snapping it to hills during a pan reverses vertical motion.
 C.panEditorView=(target,dx,dy,theta,radius,size)=>{const speed=-radius*.0017,co=Math.cos(theta),si=Math.sin(theta);target.x=M.clamp(target.x+(dx*co+dy*si)*speed,-size/2,size/2);target.z=M.clamp(target.z+(-dx*si+dy*co)*speed,-size/2,size/2);};

// Private parts shelf, separate from draft slots. Only fetch geometry on Place.
let shelfDB,temporaryShelf=false;
const runtime66=globalThis.IslaOffline,ramShelf=runtime66?(runtime66.mergeShelf??=new Map()):new Map();
async function openShelf(){
 if(shelfDB)return shelfDB;
 try{
  shelfDB=await new Promise((resolve,reject)=>{
    const r=indexedDB.open('isla-merge-library-'+(runtime66?'offline':'guest'),1);
    r.onupgradeneeded=()=>{r.result.createObjectStore('items',{keyPath:'id'});r.result.createObjectStore('clips')};
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Close other game tabs to open your merges.'));
  });
  runtime66?.onCleanup?.(()=>shelfDB.close());return shelfDB;
 }catch(e){if(!['SecurityError','InvalidStateError','NotSupportedError','ReferenceError'].includes(e.name))throw e;temporaryShelf=true;return null}
}
async function shelf(action='list',m=null,data={}){
 if(C.account&&C.online)return C.api('merges'+(action==='get'?'?id='+encodeURIComponent(m.id):''),['list','get'].includes(action)?undefined:{action,id:m?.id,updated:m?.updated,...data});
 const db=temporaryShelf?null:await openShelf();
 if(action==='get'){
  if(!db)return {clip:ramShelf.get(m.id)?.clip};
  return new Promise((resolve,reject)=>{const r=db.transaction('clips').objectStore('clips').get(m.id);r.onsuccess=()=>resolve({clip:r.result});r.onerror=()=>reject(r.error)});
 }
 const operate=(items,write,remove)=>{
  const old=items.find(v=>v.id===m?.id);
  if(m&&(!old||old.updated!==m.updated))throw Error('This merge changed. Reopen Merges.');
  if(action==='delete'){remove(m.id);items=items.filter(x=>x.id!==m.id)}
  else if(action==='save'||action==='rename'){
   if(!m&&items.length>=M.slots)throw Error('All 40 slots are full. Update or delete a saved merge.');
   const row={...old,id:old?.id||(runtime66?.uuid?.()||crypto.randomUUID()),name:data.name,updated:Math.max(Date.now(),(old?.updated||0)+1)};
   if(data.clip){row.preview=data.preview;row.parts=data.clip.objects.length}
   write(row,data.clip);items=[row,...items.filter(x=>x.id!==row.id)]
  }
  return {items:items.sort((a,b)=>b.updated-a.updated)}
 };
 if(!db)return operate([...ramShelf.values()].map(v=>v.row),(row,clip)=>ramShelf.set(row.id,{row,clip:clip||ramShelf.get(row.id)?.clip}),id=>ramShelf.delete(id));
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(['items','clips'],action==='list'?'readonly':'readwrite'),meta=tx.objectStore('items'),clips=tx.objectStore('clips'),r=meta.getAll();let result;
  r.onsuccess=()=>{try{result=operate(r.result,(row,clip)=>{meta.put(row);if(clip)clips.put(clip,row.id)},id=>{meta.delete(id);clips.delete(id)})}catch(err){tx.abort();reject(err)}};
  tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(Error('Could not save this merge. Check device storage.'));
 });
}
 C.openEditor=async(root,record)=>{
  let map=structuredClone(record.document),height=M.field(map),mode='build',selectionMode='object',chosen=null,selected=null,cell=null,undo=[],redo=[],dirty=false,nav='pan',radius=110,theta=.6,phi=.8,target=new T.Vector3(0,4,0),drag=null,lastPaint=null;
  const resume=C.readWorkshop?.(record.id,map)?.state;
  if(resume){const finite=n=>typeof n==='number'&&Number.isFinite(n);if(finite(resume.radius))radius=M.clamp(resume.radius,12,map.size*1.6);if(finite(resume.theta))theta=resume.theta;if(finite(resume.phi))phi=M.clamp(resume.phi,.08,Math.PI-.08);if(Array.isArray(resume.target)&&resume.target.length===3&&resume.target.every(finite))target.set(M.clamp(resume.target[0],-map.size/2,map.size/2),resume.target[1],M.clamp(resume.target[2],-map.size/2,map.size/2));if(['build','edit','delete'].includes(resume.mode))mode=resume.mode;if(['pan','orbit'].includes(resume.nav))nav=resume.nav;if(['object','ground'].includes(resume.selectionMode))selectionMode=resume.selectionMode;selected=map.objects.some(o=>o.id===resume.selected)?resume.selected:null;cell=resume.cell&&finite(resume.cell.x)&&finite(resume.cell.z)?resume.cell:null;chosen=M.types[resume.chosen]||['paint:grass','paint:sand','paint:snow','paint:water'].includes(resume.chosen)?resume.chosen:null;const validHistory=list=>(Array.isArray(list)?list:[]).filter(s=>{try{return typeof s==='string'&&!!M.validate(JSON.parse(s));}catch{return false;}}).slice(-40);undo=validHistory(resume.undo);redo=validHistory(resume.redo);}
  let selectedIds=new Set((resume?.selectedIds||[selected]).filter(id=>map.objects.some(o=>o.id===id))),pendingPaste=null,pasteGhost=null;
  const clipboardStore={getItem:key=>sessionStorage.getItem(key),setItem:(key,value)=>sessionStorage.setItem(key,value)},clipboard=S.clipboard(clipboardStore,'isla-maker-clipboard-v181:'+(C.account?.id||'guest'));
  root.innerHTML=`<div class="editor-shell"><header class="editor-top"><button id="edPause" aria-label="Editor pause menu">☰</button><div><span class="c-kicker">${record.adminId?'OWNER · LIVE MAP':'MAP MAKER'} / ${U.length(map.size).toUpperCase()}</span><h2 id="edName">${E(record.name||'Untitled map')}</h2></div><span id="edSaved">Saved draft</span><button id="edUndo" title="Undo · Ctrl Z">↶ Undo</button><button id="edRedo" title="Redo · Ctrl Y">↷ Redo</button><button id="edHome" aria-label="Return view to starting point">⌂ Start</button><button id="edSave">${record.adminId?'Publish edits':'Save'}</button></header><div id="edViewport"><div class="editor-hint" id="edHint">Tap a tile, then tap to place. Pinch to zoom; two fingers pan.</div><div class="editor-nav"><button data-nav="pan" class="active">Pan</button><button data-nav="orbit">Orbit</button><button id="edGrid" class="active">Grid</button><button id="edStep" title="Round movement to one grid square" class="active">1 m</button><button id="edSnap" title="Connect the highlighted ends" disabled>Snap</button><button data-nav="paint" hidden>Brush</button><button id="edZoomIn">＋</button><button id="edZoomOut">−</button></div><div id="edTestPanel" class="editor-test-panel" hidden><span id="edTestStatus" role="status">Tap solid ground or a road to place your car.</span><div><button id="edTestLeft" aria-label="Turn test car left">↶ 15°</button><button id="edTestRight" aria-label="Turn test car right">↷ 15°</button><button id="edTestGo" class="c-primary" disabled>Start test drive</button><button id="edTestCancel">Cancel</button></div></div><div id="edSelectionBox" class="editor-selection-box" hidden></div><label class="editor-clock" for="edTime">Time of day <output id="edTimeLabel"></output><input id="edTime" type="range" min="0" max="24" step="0.25" aria-label="Time of day"><span>12 AM · 12 PM · 12 AM</span><span style="display:flex;align-items:center;gap:6px"><input id="edDayCycle" type="checkbox" style="width:20px;height:20px" aria-label="Enable ten-minute day and night cycle"> Ten-minute cycle</span></label><div id="edCoords">${U.grid()}</div></div><section class="editor-dock"><div class="editor-tabs"><button data-mode="build" class="active">Build</button><button data-mode="terrain">Terrain</button><button data-mode="edit">Edit</button><button data-mode="merges">Merges</button><button data-mode="delete">Delete</button><button id="edTest" title="Test from here" aria-label="Test from here">▶ Test<span> from here</span></button><button id="edTray" aria-controls="edTools" aria-expanded="true" aria-label="Collapse tools"><svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7l6 6 6-6"/></svg></button><span id="edBudget"></span></div><div id="edTools"></div><div id="edPasteBar" class="editor-paste-bar" hidden><span id="edPasteStatus" role="status"></span><div><button id="edPastePlace" class="c-primary">Place objects</button><button id="edPasteCancel">Cancel paste</button></div></div></section></div>`;
  const $=id=>root.querySelector('#'+id),viewport=$('edViewport'),scene=new T.Scene();scene.background=new T.Color(map.template==='snow'?'#bacbd3':'#b8d9df');scene.fog=new T.Fog(scene.background,800,6000);const camera=new T.PerspectiveCamera(48,1,.2,12000),renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.85;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;Isla.guardGraphics(renderer,scene);viewport.prepend(renderer.domElement);const hemi=new T.HemisphereLight(0xd8f0ff,0x65734c,1.1);scene.add(hemi);const sun=new T.DirectionalLight(0xffedcf,1.5);sun.position.set(100,180,80);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=sun.shadow.camera.bottom=-180;sun.shadow.camera.right=sun.shadow.camera.top=180;scene.add(sun);let world=new T.Group();scene.add(world);const lamps=IslaDaylight.lamps(scene);let clockEditing=false;
  function applyClock(){$('edDayCycle').checked=!!map.dayCycle;const value=map.timeOfDay??14;$('edTime').value=value;$('edTimeLabel').textContent=IslaDaylight.clock(value);const light=IslaDaylight.apply({scene,renderer,sun,hemi},value);lamps.setNight(light.night);}
  $('edDayCycle').onchange=()=>{before();map.dayCycle=$('edDayCycle').checked;dirty=true;};$('edDayCycle').onpointerdown=e=>e.stopPropagation();
  $('edTime').oninput=()=>{if(!clockEditing){before();clockEditing=true;}map.timeOfDay=Number($('edTime').value);applyClock();};$('edTime').onchange=()=>{clockEditing=false;};$('edTime').onpointerdown=e=>e.stopPropagation();
  const water=new T.Mesh(new T.PlaneGeometry(20000,20000),new T.MeshStandardMaterial({color:0x287e92,transparent:true,opacity:.82,roughness:.23,metalness:.2,side:T.DoubleSide}));water.rotation.x=-Math.PI/2;water.position.y=.02;water.userData.water=true;const horizon=A.horizon(map);scene.add(water,horizon);
  let grid=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x153c40,transparent:true,opacity:.25}));scene.add(grid);const selection=new T.Box3Helper(new T.Box3(),0xd4ff8b);selection.visible=false;scene.add(selection);const selectionOutlines=new T.Group();scene.add(selectionOutlines);const cellMarker=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0xe5ff8f,transparent:true,opacity:.8,side:T.DoubleSide,depthTest:false}));cellMarker.rotation.x=-Math.PI/2;cellMarker.renderOrder=99;cellMarker.visible=false;scene.add(cellMarker);let groups=new Map(),ground;
  let testActive=false,testPoint=null,testNormal=new T.Vector3(0,1,0),testHeading=0,testNav=nav;
  const testArrow=new T.ArrowHelper(new T.Vector3(0,0,1),new T.Vector3(),7,0xe5ff8f,2,1.4);testArrow.visible=false;scene.add(testArrow);
  function showTestPoint(){if(!testPoint)return;const start=C.makeTestStart(map,testPoint,testNormal,testHeading);testArrow.position.set(start.x+start.up.x*.35,start.y+start.up.y*.35,start.z+start.up.z*.35);testArrow.setDirection(new T.Vector3(start.forward.x,start.forward.y,start.forward.z));testArrow.visible=true;$('edTestGo').disabled=false;$('edTestStatus').textContent='Start here · '+U.length(testPoint.x)+', '+U.length(testPoint.z)+' · Turn the arrow to face your route.';}
  function beginTest(){cancelSpan();trayOpen(true);reference.cancel();if(pendingPaste)cancelPaste();if(testActive){cancelTest();return;}testActive=true;testPoint=null;testArrow.visible=false;$('edTestGo').disabled=true;$('edTestStatus').textContent='Tap solid ground or a road to place your car.';testNav=nav;nav=viewNav;showSnap();root.querySelectorAll('[data-nav]').forEach(b=>b.classList.toggle('active',b.dataset.nav===nav));$('edTestPanel').hidden=false;$('edTest').classList.add('active');root.classList.add('picking-test');setHint('Tap a road or the ground for a temporary test start. Your starting diamond stays in place.');if(testPoint)showTestPoint();}
  function cancelTest(){testActive=false;nav=testNav;showSnap();testArrow.visible=false;$('edTestPanel').hidden=true;$('edTest').classList.remove('active');root.classList.remove('picking-test');root.querySelectorAll('[data-nav]').forEach(b=>b.classList.toggle('active',b.dataset.nav===nav));setHint('Drag or tap to keep building.');}
  function pickTest(e){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const surfaces=[ground];world.traverse(m=>{if(m.userData.testSurface)surfaces.push(m);});const h=ray.intersectObjects(surfaces,false)[0];if(!h)throw Error('Tap solid ground or a road inside the map.');const normal=h.face.normal.clone().transformDirection(h.object.matrixWorld);let owner=h.object;while(owner&&!owner.userData.objectId)owner=owner.parent;const o=map.objects.find(o=>o.id===owner?.userData.objectId);let heading=o?.rotation??theta+Math.PI;C.makeTestStart(map,h.point,normal,heading);testPoint=h.point.clone();testNormal=normal;testHeading=heading;showTestPoint();}
  function workshopState(){return {radius,theta,phi,target:target.toArray(),mode,nav:testActive?testNav:nav,selectionMode,selected,selectedIds:[...selectedIds],cell,chosen,undo,redo};}

 const brush={mode:'land',texture:'grass',radius:12,soft:.45,strength:4};
 let op=null,snap=true,showGrid=true,groundLines,liquidLines,hot,marker,surfaces;
 // Block the ground from occluding the underside without hiding placed roads or meshes.
 function updateCutaway(){
   const p=camera.position;
   const below=p.y<Math.max(.02,height(p.x,p.z))+.12;
   surfaces.visible=horizon.visible=water.visible=!below;
   groundLines.material.uniforms.strength.value=below ? .18 : 1;
   liquidLines.material.uniforms.strength.value=below ? .18 : 1;
 }
 const style=document.createElement('style');style.textContent=`
 .editor-tabs,.editor-nav,.palette-controls{overflow-x:auto;flex-wrap:nowrap!important;scrollbar-width:thin}.editor-tabs>*{flex-shrink:0}.object-tile[hidden]{display:none!important}
 .editor-shell .v26row{display:flex;flex-flow:row wrap;align-items:center;gap:8px;padding:6px 12px;color:#dcece8;font:600 12px system-ui}
 .v26row label{display:grid;gap:5px}.v26row input[type=number]{width:65px}.v26row input[type=range]{width:104px}
 .v26row small{opacity:.8}.v26row button,.v26row select,.v26row input,.palette-controls input{border-radius:9px;border:1px solid #76979560;background:#172e35;color:#fff;padding:8px 10px;accent-color:#c6f787}
 .v26row .on,.v26row button.active{background:#caf884;color:#142a28}.v26row button{min-height:36px}
 .editor-shell #edTools{overflow:auto;overscroll-behavior:contain}.editor-shell .palette-controls input{min-width:130px;max-width:42vw}
 .editor-shell .editor-tabs{min-height:42px}.editor-shell .editor-tabs button{white-space:nowrap}
 @media(max-width:800px){.editor-shell .editor-tabs{gap:4px}.editor-shell .editor-tabs button{padding:7px 9px;font-size:12px}.editor-shell .palette-controls{display:flex!important;gap:6px}.editor-shell .palette-controls label{display:flex;gap:5px}.editor-shell .palette-controls span{display:none}.editor-shell .editor-nav{max-width:95%}}
 .editor-shell #edTools .v26row{color:#16373b;padding:4px 0;gap:6px}.editor-shell #edTools .v26row button,.editor-shell #edTools .v26row input,.editor-shell #edTools .v26row select{background:#fffef9;color:#183739;border:1px solid #bccdc4;font:600 12px system-ui;padding:7px 11px}.editor-shell #edTools .v26row button.on{background:#173d3b;color:#d9ffb4}.editor-shell #edTools .v26row button:active{transform:translateY(1px)}
 .editor-shell #edTools .palette-controls input{height:33px;max-width:200px;font-size:13px}.editor-shell #edTools .palette-controls{margin-bottom:6px;align-items:center}
 .editor-shell #edTools .v26row input[type=range]{padding:2px;accent-color:#23574d}
 .editor-shell #edTools .v26row [data-texture]{border-left-width:10px}.editor-shell #edTools .v26row input[type=number]{padding:5px;min-height:30px}
 .editor-shell #edTools .v26row label{font-size:11px}
 .editor-shell #edTools .v26row small{color:#244843}.editor-shell #edTools .v26row{margin-bottom:5px}
 .editor-shell .editor-nav{max-width:calc(100% - 24px)}
 @media(max-width:600px){.editor-shell .editor-hint{display:none!important}.editor-shell .editor-nav{top:5px;right:5px}.editor-shell .editor-nav button{padding:6px}.editor-shell #edTools .palette-controls input{min-width:105px}.editor-shell .editor-tabs{overflow-x:auto!important}}
#edToolbox{position:absolute;z-index:5;top:12px;left:12px;max-height:calc(100% - 24px);overflow:auto;overscroll-behavior:contain;width:211px;background:#102d38f5;color:#f2f6e9;border:1px solid #ffffff2b;border-radius:12px;box-shadow:0 5px 20px #162e3c29;font:600 12px system-ui;scrollbar-width:thin}
#edToolbox[hidden],#edActions[hidden],.picking-test #edToolbox,.with-tools .editor-hint{display:none}
#edToolbox.inactive #edActions button:disabled{opacity:1;color:#a8b5bc;background:#ffffff09;border-color:transparent;cursor:default}
#edToolbox.inactive #edFold{color:#f2f6e9}
@media(min-width:1050px) and (min-height:550px){
.editor-shell .with-tools:has(#edToolbox.inactive) .editor-hint{left:235px;top:14px;max-width:calc(100% - 575px);display:block}
}
#edActions #edMulti{grid-column:1/-1;display:flex;align-items:center;justify-content:center;gap:8px}
#edActions #edMulti:before{content:'';width:14px;height:10px;border:1.5px dashed currentColor;border-radius:2px}
#edViewport:has(#edMulti[aria-pressed=true]) canvas{cursor:crosshair}
#edActions{display:grid;grid-template-columns:1fr 1fr;gap:5px;padding:0 8px 8px}
#edToolbox button{min-height:36px!important;font-size:12px!important;white-space:nowrap;padding:5px!important;background:#ffffff10;color:#f2f6e9;border:0}
#edToolbox #edFold{display:flex;justify-content:space-between;align-items:center;text-align:left;padding:6px 12px!important;width:100%;color:#dbf9ad;background:transparent;position:sticky;top:0;background:#102d38}
#edToolbox button:enabled:hover{background:#ffffff24}
#edToolbox button[aria-pressed=true],#edToolbox button[aria-pressed=true]:hover{background:#d9f5a7;color:#133635}
#edToolbox:has([aria-expanded=false]){width:161px}
#edTools .ed-switch,#edTools .ed-options,.ed-options label,.ed-tabs,.ed-inspector,.ed-inspector label,.ed-axis>div{display:flex;align-items:center;gap:6px}
#edTools .ed-switch{gap:14px;width:100%;height:auto;min-width:0;flex-wrap:wrap}
#edTools .ed-switch button,#edTools .ed-inspector button{padding:6px 12px!important;white-space:nowrap;min-height:33px!important;font:600 12px system-ui}
#edTools .ed-switch button[aria-pressed=true]{color:#d8f5ac;background:#173b3c}
#edTools .ed-switch strong{font:600 13px system-ui;max-width:19vw;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}
#edTools .ed-options{margin-left:auto;font:600 12px system-ui;gap:14px}
#edTools #edUniform{width:18px;min-height:18px!important;height:18px;accent-color:#163f40}
#edTools .ed-inspector{margin:10px 0 2px;font:600 13px system-ui;gap:12px}
#edTools .ed-inspector input,#edTools .ed-inspector select,#edTools .ed-inspector textarea{font:600 13px system-ui;border:1px solid #173b3c33;border-radius:6px;padding:5px;width:88px;min-height:34px;max-width:100%;color:#173b3c;background:#fff}
#edTools .ed-inspector textarea{width:min(460px,52vw)}#edTools .ed-inspector select{width:auto}
#edTools .ed-axes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
#edTools .ed-axis{--axis:#bd4b38;display:grid;align-items:center;column-gap:8px;grid-template-columns:auto minmax(0,1fr) auto;background:#fff9;border:1px solid #173b3c1f;border-radius:9px;padding:5px 10px}
#edTools .ed-axis:nth-child(2){--axis:#228056}#edTools .ed-axis:nth-child(3){--axis:#306eb4}
#edTools .ed-axis b{color:var(--axis);font-weight:800}
#edTools .ed-axis input[type=range]{width:100%;accent-color:var(--axis);background:none;padding:0;height:38px;border:0;touch-action:none;min-width:0;margin:0}
#edTools .ed-axis input[type=number]{width:62px;text-align:center;appearance:textfield;font-variant-numeric:tabular-nums;padding:3px}
.ed-axis input::-webkit-inner-spin-button{appearance:none}
@media(max-width:1050px){
#edTools .ed-switch{gap:6px}
#edTools .ed-axis{grid-template-columns:1fr auto;padding:5px 9px}#edTools .ed-axis input[type=range]{grid-column:1/-1;grid-row:2}
#edTools .ed-switch button{padding:5px 9px!important}
}
@media(max-width:760px),(max-height:540px){
#edToolbox{top:6px;left:6px;width:193px;max-height:calc(100% - 12px)}
#edToolbox button{font-size:11px!important;min-height:32px!important}
#edTools .ed-switch strong,.with-tools #edCoords{display:none}
#edTools .ed-switch{font-size:11px}#edTools .ed-options{gap:5px}
#edTools .ed-switch button{padding:4px 8px!important;font-size:11px!important;min-width:0}
#edTools .ed-inspector{margin:4px 0;gap:5px;font-size:12px}
#edTools .ed-axis{padding:3px 7px}
#edTools .ed-axis input[type=number]{width:52px;min-height:27px!important;font-size:12px}
#edTools .ed-axis input[type=range]{min-height:33px!important;height:33px}
.editor-shell .with-tools .editor-nav{max-width:calc(100% - 155px);overflow:auto}
}
@media(max-width:620px){
#edTools .ed-axes{grid-template-columns:1fr}
#edTools .ed-axis{grid-template-columns:75px minmax(0,1fr) auto;padding:2px 6px}#edTools .ed-axis input[type=range]{grid-area:auto}
#edTools .ed-switch button{padding:4px 6px!important}
#edTools .ed-switch{gap:4px}
#edTools .ed-switch .selection-switch{width:100%}
#edTools .ed-inspector:not(.ed-axes){flex-wrap:wrap}
.editor-shell .with-tools .editor-nav{flex-wrap:wrap!important;justify-content:space-evenly;width:calc(100% - 155px)}
.editor-shell .with-tools:has(#edFold[aria-expanded=true]) .editor-nav{width:calc(100% - 212px)}
.editor-shell:has(.ed-switch) {grid-template-rows:58px minmax(0,1fr) min(50dvh,268px)}
}
@media(max-height:540px) and (orientation:landscape){
.editor-shell:has(.ed-switch){grid-template-rows:50px minmax(0,1fr) 155px}
#edTools .ed-switch{flex-wrap:nowrap;overflow-x:auto}
#edTools .ed-switch strong{display:none}
#edTools .ed-axis{grid-template-columns:1fr auto}
#edTools .ed-axis input[type=range]{grid-column:1/-1;grid-row:2}
#edTools .ed-inspector{margin-top:3px}
.editor-shell .editor-tabs{padding:1px 8px;min-height:38px}
.editor-shell #edTools{padding:2px 8px}
.editor-shell .editor-clock{bottom:5px;right:7px;gap:0;padding:5px 8px;width:165px;font-size:11px}
.editor-shell .editor-clock span:not(:last-child){display:none}
.editor-shell .editor-clock input{min-height:23px}
.editor-shell .editor-hint{display:none}
}
#edTools .ed-options label,#edTools .ed-inspector label{display:flex;gap:5px;align-items:center}
#edTools .ed-axis label{white-space:nowrap;font-size:12px}
#edTools .ed-axis input[type=range]{min-height:28px!important}
#edTools .ed-axis input[type=number]{min-height:28px!important}
#edToolbox #edFold{z-index:1}
.editor-shell .editor-clock span:last-child{opacity:1}
.editor-shell .editor-clock input[type=checkbox]{min-height:18px}
.editor-shell .editor-nav button,.editor-shell .editor-tabs button{transition:none!important}
@media(max-height:540px) and (orientation:landscape){
#edToolbox{max-height:calc(100% - 8px);top:4px}
#edActions{gap:3px;padding:0 5px 4px}
#edToolbox button{min-height:31px!important}
#edTools .ed-axis input[type=range]{height:30px}
#edTools .ed-axis label{font-size:11px}
#edTools .ed-axis{padding:2px 7px}
#edTools .ed-inspector{margin:3px 0 1px}
}
@media(max-width:620px) and (orientation:portrait){.editor-shell,.editor-shell:has(.ed-switch){grid-template-rows:58px minmax(0,1fr) min(46dvh,276px)}}

.editor-shell #edTray{display:none}
@media(max-width:620px) and (orientation:portrait),(max-height:540px) and (orientation:landscape){
 #community .editor-shell{--dock:160px;--bar:58px;grid-template-rows:var(--bar) minmax(0,1fr) min(42dvh,var(--dock))}
 #community .editor-shell:has(.ed-switch){--dock:202px}
 #community .editor-shell #edTray{display:grid;place-items:center;min-width:38px;padding:0!important}
 #community #edTray[aria-expanded=false] svg{transform:rotate(180deg)}
 #community .editor-shell .editor-tabs{flex:0 0 41px;min-height:41px;padding:1px 6px;gap:3px;align-items:center}
 #community .editor-shell .editor-tabs button{min-height:37px!important;font-size:11px!important;padding:4px 9px!important}
 #community .editor-shell #edBudget{display:none}
 #community .editor-shell #edTools{padding:1px 6px 3px}
 #community .editor-shell .palette-controls{display:flex!important;align-items:center;gap:7px;margin-bottom:4px;min-height:33px}
 #community .editor-shell .palette-controls>*{flex:none}
 #community .editor-shell .palette-controls label{white-space:nowrap;gap:5px}
 #community .editor-shell .palette-controls #edSearch{order:-2;width:min(37vw,182px);min-width:104px;height:32px;padding:4px 9px;font-size:13px}
 #community .editor-shell .palette-controls #edGroup{order:-1}
 #community .editor-shell .palette-controls select{min-height:31px!important}
 #community .editor-shell #edTools .object-palette{padding-bottom:0;gap:5px}
 #community .editor-shell .object-tile{min-width:80px;width:88px;min-height:71px;padding:3px!important;gap:2px}
 #community .editor-shell .object-tile b{font-size:10px}
 #community .editor-shell .object-tile .object-symbol{font-size:20px;line-height:22px}
 #community .editor-shell #edTools .ed-switch{flex-wrap:nowrap;overflow-x:auto;gap:6px;white-space:nowrap;min-height:35px}
 #community #edTools .ed-switch>*{flex:none}
 #community #edTools .ed-switch .selection-switch{width:auto}
 #community #edTools .ed-inspector{margin:2px 0;gap:3px}
 #community .editor-shell #edTools .ed-axis{padding:2px 5px;column-gap:5px}
 #community .editor-shell:has(#edTray[aria-expanded=false]){--dock:42px}
 #community .editor-shell:has(#edTray[aria-expanded=false]) #edTools{display:none}
}
@media(max-height:540px) and (orientation:landscape){
 #community .editor-shell,#community .editor-shell:has(.ed-switch){--dock:128px;--bar:50px}
 #community .editor-shell #edTools .ed-axes{grid-template-columns:repeat(3,minmax(0,1fr))}
 #community .editor-shell #edTools .ed-axis{grid-template-columns:auto minmax(0,1fr) auto}
 #community .editor-shell #edTools .ed-axis input[type=range]{grid-column:auto;grid-row:auto;height:34px}
 #community .editor-shell #edTools .ed-axis input[type=number]{width:55px}
 #community .editor-shell .object-tile{display:grid;grid-template-columns:25px auto;grid-template-rows:1fr 1fr;min-width:112px;width:auto;min-height:44px;height:44px;text-align:left;justify-content:start;column-gap:4px;padding:3px 8px!important}
 #community .editor-shell .object-tile .object-symbol{grid-row:1/3}
 #community .editor-shell .object-tile b{white-space:nowrap}
 #community .editor-shell .palette-controls{margin-bottom:2px}
 #community .editor-shell .editor-clock{max-height:calc(100% - 62px);overflow:auto}
}
@media(max-width:500px){
 #community .editor-shell .editor-tabs button{font-size:11px!important;padding:4px 7px!important}
 #community .editor-shell #edTest span{display:none}
}
@media(max-width:360px){#community .editor-shell .editor-tabs button{padding:3px 5px!important;font-size:10px!important}}
`;root.append(style);
 function overlay(geo,y=0){
  const mat=new T.ShaderMaterial({uniforms:{strength:{value:1}},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide,extensions:{derivatives:true},vertexShader:`varying vec2 coord;void main(){coord=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+vec3(0.,.11,0.),1.);}`,fragmentShader:`uniform float strength;varying vec2 coord;float grid(float unit){vec2 p=coord/unit;vec2 w=max(fwidth(p),vec2(.001));vec2 v=abs(fract(p-.5)-.5)/w;return (1.-min(1.,min(v.x,v.y)))*(1.-smoothstep(.18,.6,max(w.x,w.y)));}void main(){float a=grid(1.)*.43+grid(10.)*.45+grid(100.)*.25;gl_FragColor=vec4(.05,.14,.19,strength*min(.8,a));}`});
  const o=new T.Mesh(geo,mat);o.position.y=y;o.renderOrder=6;scene.add(o);return o
 }
 function refreshGrid(){
  if(!groundLines||groundLines.geometry!==ground.geometry){
    if(groundLines){scene.remove(groundLines);groundLines.material.dispose()}groundLines=overlay(ground.geometry);
    if(!liquidLines)liquidLines=overlay(new T.PlaneGeometry(map.size,map.size).rotateX(-Math.PI/2),.03)
  }
  groundLines.visible=liquidLines.visible=showGrid;grid.visible=false;
 }
 const gizmo=buildHandles(scene);
 function buildHandles(parent){
  const gizmo=new T.Group();parent.add(gizmo);
 for(const [axis,color]of [['x',0xff705b],['y',0xc6fa73],['z',0x53c9ff]])for(const sign of [-1,1]){
  const a=new T.Group(),dir=new T.Vector3();dir[axis]=sign;a.userData={axis,dir,sign};
  const mat=new T.MeshBasicMaterial({color:new T.Color(color).convertSRGBToLinear(),toneMapped:false,depthTest:false,depthWrite:false,transparent:true}),stem=new T.Mesh(new T.CylinderGeometry(.072,.072,.66,10),mat),tip=new T.Mesh(new T.ConeGeometry(.205,.46,16),mat);
  stem.position.y=.33;tip.position.y=.84;stem.renderOrder=tip.renderOrder=995;a.add(stem,tip);a.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);gizmo.add(a)
 }
  gizmo.visible=false;return gizmo;
 }
 function updateHandles(){
  gizmo.visible=mode==='edit'&&selectedIds.size>0&&selectionMode==='object'&&!pendingPaste&&!testActive;
  if(!gizmo.visible)return;
  layoutHandles(gizmo,selection.box);
 }
 function layoutHandles(gizmo,bounds,scale=1){
  const center=bounds.getCenter(new T.Vector3()),ext=bounds.getSize(new T.Vector3()).multiplyScalar(.5);
  let size=camera.position.distanceTo(center)*Math.tan(camera.fov*Math.PI/360)*88*scale/Math.max(100,viewport.clientHeight);
  for(let a of gizmo.children){const {axis,dir}=a.userData;a.position.copy(center).addScaledVector(dir,ext[axis]+size*.3);a.scale.setScalar(size)}
  gizmo.updateMatrixWorld(true)
 }
 function canvasPoint(p){const r=canvas.getBoundingClientRect(),v=p.clone().project(camera);return new T.Vector2((v.x+1)*r.width/2+r.left,(1-v.y)*r.height/2+r.top)}
 function pickHandle(gizmo,e){
  const pt=new T.Vector2(e.clientX,e.clientY);let choice=null,min=e.pointerType==='touch'?26:17;
  for(const a of gizmo.children){const {dir,axis}=a.userData,start=canvasPoint(a.position),v=canvasPoint(a.position.clone().addScaledVector(dir,a.scale.x)).sub(start);
    const d=pt.distanceTo(start.clone().addScaledVector(v,M.clamp(pt.clone().sub(start).dot(v)/Math.max(1,v.lengthSq()),.1,1)));
    if(d<min){min=d;choice={axis,dir,v:v.multiplyScalar(1/a.scale.x),sign:a.userData.sign}}
  }
  return choice;
 }
 function moveDistance(e,action){
  const delta=new T.Vector2(e.clientX,e.clientY).sub(action.pt);
  const step=snap?1:.01;
  return Math.round(delta.dot(action.v)/Math.max(.001,action.v.lengthSq())/step)*step*action.sign
 }
 function beginOp(e){
  if(reference.begin(e)){op={id:e.pointerId,reference:true};return true}
  if(nav==='box'||draft||testActive||pendingPaste||e.button!==0)return false;
  if(mode==='terrain'){
   if(nav!=='paint')return false;const p=hit(e)?.point;if(!p)return false;
   before();op={id:e.pointerId,paint:true,level:height(p.x,p.z)};brushAt(e);return true
  }
  updateHandles();if(!gizmo.visible)return false;
  const choice=pickHandle(gizmo,e),pt=new T.Vector2(e.clientX,e.clientY);
  if(!choice||tapMode&&hit(e,true)?.id)return false;
  const list=selectedObjects();if(choice.axis==='y'&&list.some(o=>o.type==='car'&&o.locked!==true)){C.toast('Lock the traffic car before lifting it.',true);return true}
  op={...choice,id:e.pointerId,pt,list:list.map(o=>({o,old:{...o},start:groups.get(o.id).position.clone()}))};return true;
 }
 function brushAt(e){
  const p=hit(e)?.point;if(!p)return;
  if(!marker){marker=new T.Mesh(new T.RingGeometry(.94,1,56),new T.MeshBasicMaterial({color:0xe5ff92,side:T.DoubleSide,transparent:true,depthTest:false}));marker.renderOrder=500;marker.rotation.x=-Math.PI/2;scene.add(marker)}
  marker.visible=true;marker.scale.setScalar(brush.radius);marker.position.copy(p);
  const prev=op.last,dist=prev?prev.distanceTo(p):0,spacing=Math.max(.5,brush.radius*.42);
  if(prev&&dist<spacing)return;
  try{
   let count=Math.max(1,Math.ceil(dist/spacing));
   for(let i=1;i<=count;i++){let q=prev?prev.clone().lerp(p,i/count):p;M.stamp(map,brush,q.x,q.z,op.level)}
   op.last=p;const now=performance.now();if(!op.time||now-op.time>160){op.time=now;changed()}
  }catch(err){C.toast(err.message,true);endOp(e)}
 }
 function moveOp(e){
  if(op.reference)return reference.move(e);if(op.paint)return brushAt(e);
  const delta=new T.Vector2(e.clientX,e.clientY).sub(op.pt);if(!op.moved&&delta.length()<3)return;
  if(!op.moved){before();op.moved=true}
  const k=op.axis,units=moveDistance(e,op);
  let travel=units;const limit=k==='y'?650:map.size/2,min=k==='y'?-200:-limit;for(const {old}of op.list)travel=M.clamp(travel,min-old[k],limit-old[k]);for(let {o,old,start}of op.list){
    o[k]=old[k]+travel;if(k!=='y'&&old.mg)o.y=(old.y||0)+height(old.x,old.z)-height(o.x,o.z);
    versions.delete(o.id);const g=groups.get(o.id);g.position.copy(start);g.position[k]+=o[k]-old[k];
    if(k!=='y'&&!old.mg)g.position.y+=height(o.x,o.z)-height(old.x,old.z)
  }
  reference.invalidate();updateSelection();setHint(k.toUpperCase()+'  '+U.length(units,2))
 }
 function endOp(e){
  if(!op||e.pointerId!==op.id)return false;
  const action=op;op=null;if(action.reference){reference.end();return true}if(marker)marker.visible=false;
  if(action.moved||action.paint){frameData=null;changed();tools()}return true
 }

  let folded=matchMedia('(max-width:620px),(max-height:520px)').matches,tab='scale',linked=false,frameData=null;
  const box=document.createElement('aside');
  box.id='edToolbox';box.hidden=true;box.setAttribute('aria-label','Selection tools');const dock=document.createElement('div'),trash=document.createElement('button');dock.id='edSelectionDock';trash.id='edTrash';trash.type='button';trash.disabled=true;trash.setAttribute('aria-label','Delete selected objects');trash.title='Delete selected objects';trash.innerHTML='<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7M14 10v7"/></svg><span>Delete</span>';dock.append(box,trash);viewport.append(dock);

  let draft=null,ghost65=null,near65=null,lastBuilt=null,viewNav=nav;
  const spanBar=document.createElement('div');spanBar.id='spanBar';spanBar.hidden=true;
  spanBar.innerHTML='<output id="spanStatus"></output><label><input type="checkbox" checked id="spanRails"> Rails</label><button id="spanGo" class="c-primary">Build bridge</button><button id="spanCancel">Cancel</button>';
  const spanStyle=document.createElement('style');
  spanStyle.textContent='#spanBar:not([hidden]){display:flex;justify-content:center;align-items:center;gap:6px;flex-wrap:wrap;position:absolute;bottom:6px;left:50%;transform:translateX(-50%);width:max-content;max-width:94%;background:#112b32f7;color:#ebf6f4;padding:5px 9px;border:1px solid #9ddbca66;border-radius:11px;z-index:22;box-shadow:0 3px 14px #00161e40;font:600 12px system-ui}#spanBar label{display:flex;align-items:center;gap:4px}#spanBar input,#edBridgeRails{width:18px!important;min-width:18px!important;height:18px!important;accent-color:#87eed0}#spanBar button{font-size:12px;min-height:32px;padding:4px 10px}#edSnap:not(:disabled){background:#9cf0ce!important;color:#102d2a!important;box-shadow:0 0 12px #40dfa955;border-color:#adffe3!important}#edSnap:disabled{opacity:.48}#edBridgeTools{display:flex;align-items:center;gap:7px;flex-wrap:wrap}#edBridgeTools label{display:flex;align-items:center;gap:4px}#edViewport .editor-nav [hidden]{display:none!important}@media(max-height:520px),(max-width:620px){#spanBar:not([hidden]){bottom:3px;gap:4px;padding:4px 6px;font-size:11px}#spanBar button{padding:3px 6px;min-height:30px}#spanBar output{max-width:115px}}';
  spanStyle.textContent+="\n#edToolbox #edActions #edMulti{grid-column:auto;gap:4px}#edToolbox #edActions #edMulti,#edToolbox #edActions #edTap{white-space:normal!important;min-width:0;text-wrap:balance;line-height:1.1!important;text-align:center;padding:3px 2px!important}#edToolbox #edActions #edMulti:before{flex-shrink:0}\n#edToolbox #edActions #edMulti:before{width:10px;height:9px}\n#edToolbox #edActions .mg-main:enabled,#edToolbox #edActions #edMerge:enabled,#edToolbox #edActions #edFinish{background:#cbf7a8;color:#13393b}\n#edToolbox #edFinish{grid-column:1/-1}\n#edToolbox #edActions button:disabled{opacity:.46}\n#edToolbox #edActions #edInside{grid-column:span 2}\n#edToolbox #edActions #edMerge:enabled{font-weight:750}\n#edToolbox{scrollbar-width:thin}\n#edToolbox #edFold{position:sticky;top:0;background:#102d38;z-index:2}\n#edTools .mg-library{display:flex;gap:10px;overflow:auto;align-items:stretch;max-width:100%;padding:3px 2px 6px;color:#143238;font:500 13px/1.22 system-ui;touch-action:pan-x pan-y;overscroll-behavior-x:contain}\n#edTools .mg-library>*{flex:none}\n#edTools #edPlusMerge{display:grid;align-content:center;justify-items:center;gap:4px;background:#174743;color:#e6ffd6;border:0;border-radius:12px;width:106px;min-height:91px;padding:7px}\n#edTools #edPlusMerge:disabled{background:#d6dcda!important;color:#626c6b!important;box-shadow:none;cursor:default;opacity:1;transform:none}#edPlusMerge span{font:400 34px/1 system-ui}\n#edPlusMerge b{font-size:12px}\n#edTools .mg-summary,#edTools .mg-empty{display:flex;flex-direction:column;justify-content:center;gap:6px;white-space:normal;text-align:left;padding:7px 9px;background:#e1e7df;border-radius:10px;min-width:114px}\n#edTools .mg-empty{background:none;min-width:190px;width:clamp(190px,45vw,365px)}\n#edTools .mg-library strong,#edTools .mg-summary b{font-size:14px}\n#edTools .mg-library small,#edTools .mg-library span:not(#edPlusMerge span){color:#425c5a;font-size:12px}\n#edTools .mg-tile{display:flex;align-items:center;background:#fffdf6;border:1px solid #bfcec6;border-radius:12px;padding:6px;gap:10px}\n#edTools .mg-tile img{width:115px;height:82px;object-fit:cover;border-radius:7px}\n#edTools .mg-tile>div{display:grid;gap:5px;width:130px}\n#edTools .mg-tile b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n#edTools .mg-tile>div>div{display:flex;gap:5px}\n#edTools .mg-tile button{min-height:33px!important;padding:5px 10px!important;font-size:12px!important}\n#edTools .mg-tile .mg-place{flex:1;background:#17574f;color:white}\n@media(max-width:640px),(max-height:520px){\n #edTools .mg-library{gap:5px;padding:0 0 4px}\n #edTools #edPlusMerge{min-height:72px;width:76px}\n #edTools .mg-tile img{width:80px;height:65px}\n #edTools .mg-tile>div{gap:1px;width:106px}\n #edTools .mg-tile{gap:6px;padding:4px}\n #edTools .mg-summary{gap:3px;min-width:86px;padding:5px}\n #edTools .mg-empty{padding:4px;gap:3px}\n #edTools #edPlusMerge b,#edTools .mg-library span:not(#edPlusMerge span),#edTools .mg-library small{font-size:10px}\n #edTools .mg-library b,#edTools .mg-library strong{font-size:12px}\n #edToolbox #edActions #edMulti:before{display:none}\n}\n@media(max-height:520px) and (min-width:660px){\n #edToolbox:has(#edActions:not([hidden])){width:268px}\n #edToolbox #edActions{grid-template-columns:repeat(3,minmax(0,1fr))}\n #edToolbox #edActions button{font-size:10px!important;padding:2px!important}\n}\n";viewport.append(spanStyle,spanBar);
  spanStyle.textContent+="\n#edToolbox .mg-head{display:flex;align-items:center;position:sticky;top:0;z-index:3;background:#102d38;padding-right:3px}\n#edToolbox #edFold{min-width:0;flex:1;gap:3px;padding:5px 8px!important}\n#edSelectionCount{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n#edToolbox:has([aria-expanded=false]){width:161px}\n\n#edSelectionDock{position:absolute;z-index:5;top:12px;left:12px;max-height:calc(100% - 24px);display:flex;flex-direction:column;align-items:flex-start;gap:9px;pointer-events:none}\n#edSelectionDock>*{pointer-events:auto}\n#edSelectionDock #edToolbox{position:relative;left:auto;top:auto;min-height:0;max-height:none}\n#edSelectionDock #edToolbox:has([aria-expanded=false]){width:132px}\n.picking-test #edSelectionDock{display:none}\n#edViewport #edTrash{display:flex;align-items:center;justify-content:center;gap:7px;background:#173540de;color:#bdc9cb;border:1px solid #ffffff42;border-radius:11px;box-shadow:0 3px 10px #162e3c29;min-height:40px;flex:none;font:650 13px system-ui;padding:7px 14px;opacity:.72}\n#edViewport #edTrash:enabled{opacity:1;background:#ff9985;color:#301811;border-color:#ffc5ac;cursor:pointer}\n#edViewport #edTrash:enabled:hover{background:#ffb8a7}\n#edViewport #edTrash:active{transform:scale(.96)}\n@media(max-width:760px),(max-height:540px){#edSelectionDock{left:6px;top:6px;max-height:calc(100% - 12px);gap:7px}#edViewport #edTrash{padding:5px 10px;min-height:36px;font-size:12px}}\n@media(max-height:540px) and (orientation:landscape){#edSelectionDock{top:4px;max-height:calc(100% - 8px);gap:6px}#edSelectionDock #edToolbox button{min-height:28px!important}#edViewport #edTrash{min-height:33px}}\n\n";
  function removeGuide(){if(ghost65){scene.remove(ghost65);A.dispose(ghost65);ghost65=null}}
  function guide(o){
   removeGuide();ghost65=makeEditorObject(o);
   ghost65.traverse(mesh=>{if(!mesh.material)return;const m=mesh.material;m.dispose();mesh.material=new T.MeshBasicMaterial({color:0x048f80,transparent:true,opacity:.55,depthWrite:false,depthTest:false,side:T.DoubleSide});mesh.renderOrder=300});
   scene.add(ghost65)
  }
  function showSnap(){
    const button=$('edSnap');button.disabled=true;near65=null;
    if(draft)return;removeGuide();
    if(testActive||pendingPaste||nav==='box')return;
    const id=mode==='edit'&&selectionMode==='object'&&selectedIds.size===1?selected:mode==='build'?lastBuilt:null;
    if(!id)return;const o=map.objects.find(o=>o.id===id);
    if(!o||!(o.type==='fence'||M.types[o.type].group==='Roads'))return;
    const v=M.snapTo(map,o,height);if(!v)return;
    near65={o,v};button.disabled=false;guide(v)
  }
  function snapHere(){
   if(!near65)return;const {o,v}=near65;before();Object.assign(o,v);frameData=null;lastBuilt=null;changed();
   if(mode==='edit')tools();setHint('Connected. Use Undo to restore the previous position.')
  }
  function cancelSpan(){
    if(!draft)return;draft=null;removeGuide();spanBar.hidden=true;showSnap();setHint('Tap an object to continue.')
  }
  function startSpan(type,old=null,end=0){if(nav==='box')setNav(viewNav);
   reference.cancel();removeGuide();lastBuilt=null;near65=null;$('edSnap').disabled=true;
   const o=old?{...old}:{id:crypto.randomUUID(),type,scale:1,locked:true,rails:true,surface:$('edSurface')?.value||'asphalt',color:M.defaultColor(type,$('edSurface')?.value)};
   const pts=old?M.ports(old,height):[null,null];pts[end]=null;
   draft={o,old,pts,end};spanBar.hidden=false;$('spanRails').checked=o.rails!==false;$('spanGo').disabled=true;
   $('spanGo').textContent=old?'Apply':'Build bridge';$('spanStatus').textContent=end?'Tap end B':'Tap start A';
   setHint('Tap the ground or a nearby road end. Drag to move the camera.');
   if(old)markPoint(pts[1-end]);
  }
  function markPoint(p){
    removeGuide();ghost65=new T.Mesh(new T.OctahedronGeometry(1.55),new T.MeshBasicMaterial({color:0x8affd3,transparent:true,opacity:.9,depthTest:false}));ghost65.position.set(p.x,p.y+1.5,p.z);ghost65.renderOrder=201;scene.add(ghost65)
  }
  function pickSpan(e){
    if(!draft)startSpan(chosen);
    const h=hit(e,true);if(!h)return;
    const {o,pts,end}=draft,p=h.point;
    let x=snap?Math.round(p.x):p.x,z=snap?Math.round(p.z):p.z;
    const q={x,z,y:Math.max(1,height(x,z))},near=M.nearbyEnd(map,o,height,[q],true);
    pts[end]=near&&near.to.y>=0?near.to:q;
    if(!pts[1-end]){markPoint(pts[end]);draft.end=1-end;$('spanStatus').textContent='Tap end B';return}
    draft.v=null;$('spanGo').disabled=true;markPoint(pts[1-end]);
    const v=M.bridgeFrom(o,pts[0],pts[1],height);v.rails=$('spanRails').checked;
    draft.v=v;guide(v);$('spanStatus').textContent=U.length(v.span*v.scale*(v.sz||1),1);$('spanGo').disabled=false;
    setHint('Tap again to adjust the endpoint or confirm the preview.')
  }
  $('spanRails').onchange=()=>{if(draft?.v){draft.v.rails=$('spanRails').checked;guide(draft.v)}};
  $('spanCancel').onclick=()=>{cancelSpan();if(mode==='build'){chosen=null;root.querySelectorAll('[data-place]').forEach(b=>b.classList.remove('active'))}};
  $('spanGo').onclick=action(()=>{
    if(!draft?.v)return;const {v,old}=draft;
    const next={...map,objects:old?map.objects.map(o=>o===old?v:o):[...map.objects,v]};
    M.validate(structuredClone(next));before();map=next;frameData=null;cancelSpan();lastBuilt=v.id;changed();
    if(old)selectIds([v.id]);else setHint('Bridge built. Tap to start another or select a different object.');
  });

  let tapMode=false,scope='',shelfSeq=0,scopeIndex=new Map();
  const budget=n=>n.toLocaleString('en-US');
  function selectionInfo(){
    const parts=selectedObjects(),units=new Set(parts.map(o=>M.unit(o,scope))),first=[...units][0],one=units.size===1&&first?.startsWith('g:');
    return {parts,units,one:one?first.slice(2):'',ok:units.size>=2&&parts.every(o=>o.type!=='spawn')}
  }
  function mergeNow(){
    const {parts,ok}=selectionInfo();if(!ok)return;
    const ids=parts.map(o=>o.id);const next=map.objects.map(o=>({...o}));
    M.mergeUnits(next,ids,scope);before();map.objects=next;tapMode=false;setNav(viewNav);frameData=null;changed();selectIds(ids);
    C.toast('Merged '+budget(parts.length)+' parts.');
  }
  function unmergeNow(){
    const s=selectionInfo();if(!s.one)return;
    before();M.splitUnit(map.objects,s.one);tapMode=false;setNav(viewNav);frameData=null;changed();selectIds(s.parts.map(o=>o.id));C.toast('Separated one layer.');
  }
  function editInside(){
    const path=selectionInfo().one;if(!path)return;scope=path;tapMode=false;setNav(viewNav);clearSelection();tools();
    C.toast('Tap a part to edit. Done returns to the group.');
  }
  function finishInside(){
    const ids=map.objects.filter(o=>M.within(o,scope)).map(o=>o.id);
    scope=scope.split('.').slice(0,-1).join('.');tapMode=false;setNav(viewNav);frameData=null;selectIds(ids)
  }
  function thumbnail(){
   const focus=selection.box,center=focus.getCenter(new T.Vector3()),R=Math.max(1,focus.getSize(new T.Vector3()).length()*.57);
   const eye=new T.OrthographicCamera(-R*1.4,R*1.4,R,-R,.1,R*10+20);
   eye.position.copy(center).addScaledVector(new T.Vector3(.92,.8,1.24).normalize(),R*3);eye.lookAt(center);
   const targetScene=new T.Scene(),model=new T.Group(),sun=new T.DirectionalLight(0xfff1d3,1.25);
   sun.position.set(1,2,1);targetScene.add(model,sun,new T.HemisphereLight(0xffffff,0x9caeaa,1.5));
   targetScene.background=new T.Color('#c8dedb');
   const originals=[...selectedIds].map(id=>groups.get(id)).filter(Boolean);
   const image=document.createElement('canvas');image.width=336;image.height=240;
   const size=renderer.getSize(new T.Vector2()),aspect=size.x/size.y;
   if(aspect>1.4){eye.left=-R*aspect;eye.right=R*aspect}else{eye.top=R*1.4/aspect;eye.bottom=-eye.top}
   eye.updateProjectionMatrix();
   try{
    model.children=originals;
    renderer.render(targetScene,eye);
    const w=canvas.width,h=canvas.height,cw=Math.min(w,h*1.4),ch=cw/1.4;
    image.getContext('2d').drawImage(canvas,(w-cw)/2,(h-ch)/2,cw,ch,0,0,336,240);
    return image.toDataURL('image/jpeg',.8)
   }finally{model.children=[];renderer.render(scene,camera)}
  }
  function askName(name,preview,rename=false){
    return C.modal(rename?'Rename merge':'Save merge','<img style="display:block;max-height:24vh;width:auto;max-width:100%;margin:0 auto 12px;border-radius:10px" src="'+E(preview)+'"><label>Merge name<input id="mergeName" maxlength="30" autocomplete="off" placeholder="Up to 30 characters" value="'+E(name)+'"></label>',[
     {label:rename?'Rename':'Save merge',primary:true,read:el=>{const n=el.querySelector('#mergeName').value.trim();if(!n)throw Error('Enter a name.');return n}},
     {label:'Cancel',value:null}])
  }
  async function plusMerge(){
    const s=selectionInfo();
    if(s.one)return saveUnit();
    if(!s.ok||s.parts.length<2)return;
    if((await shelf()).items.length>=M.slots)throw Error('All 40 slots are full. Update or delete a saved merge.');
    const startMap=JSON.stringify(map),ids=s.parts.map(o=>o.id),next={...map,objects:map.objects.map(o=>({...o}))};
    M.mergeUnits(next.objects,ids,scope);
    const clip=M.validMerge(S.copy(next,ids,scope)),preview=thumbnail(),name=await askName('',preview);
    if(!name)return;
    await shelf('save',null,{name,preview,clip});
    if(JSON.stringify(map)!==startMap){tools();return C.toast('Saved to Merges. Your map changed during saving, so the selection stayed separate.')}before();map=next;frameData=null;changed();selectIds(ids);
    C.toast('Merged and saved '+name+(temporaryShelf?' for this session.':'.'));
  }
  async function saveUnit(m=null){
    const {one,parts}=selectionInfo();if(!one)throw Error('Select one merge in Edit first.');
    if(!m&&(await shelf()).items.length>=M.slots)throw Error('All 40 slots are full. Open Merges to update or delete one.');
    const clip=M.validMerge(S.copy(map,selectedIds,scope)),preview=thumbnail();
    let name=m?.name;
    if(m){if(!await C.confirm('Replace “'+m.name+'” with the selected '+budget(parts.length)+' parts? Existing copies will stay as they are.'))return}
    else name=await askName('',preview);
    if(!name)return;
    await shelf('save',m,{name,preview,clip});
    C.toast((m?'Updated ':'Saved ')+name+(temporaryShelf?' · Available until this viewer closes.':''));
    if(mode==='merges')tools()
  }
  async function showShelf(panel){
   const n=++shelfSeq;
   panel.innerHTML='<div class="mg-empty">Loading merges…</div>';
   try{
    const {items}=await shelf();if(mode!=='merges'||n!==shelfSeq||!panel.isConnected)return;
    const info=selectionInfo(),saving=!!info.one,ready=info.parts.length>=2&&(saving||info.ok);
    const place=C.account&&C.online?'My account':temporaryShelf?'Temporary · this session':'This device';
    panel.innerHTML='<div class="mg-library"><button id="edPlusMerge" '+(ready?'':'disabled ')+'aria-label="'+(saving?'Save a copy of this merge':ready?'Merge and save selection':'Select two or more objects in Edit')+'" title="'+(ready?(saving?'Save a copy':'Merge and save selection'):'Select at least two objects in Edit')+'"><span>＋</span><b>'+(saving?'Save copy':ready?'Merge & save':'New merge')+'</b></button><div class="mg-summary"><b>'+items.length+' / 40 saved</b><span>'+place+'</span><small>'+budget(M.limit-map.objects.length)+' parts left</small></div>'+
      (items.length?items.map((m,i)=>'<article class="mg-tile" data-index="'+i+'"><img src="'+E(m.preview)+'" alt=""><div><b title="'+E(m.name)+'">'+E(m.name)+'</b><small>'+budget(m.parts)+' parts</small><div><button data-add class="mg-place">Place</button><button data-more aria-label="Manage '+E(m.name)+'">•••</button></div></div></article>').join(''):'<div class="mg-empty"><strong>Build your first merge</strong><span>Select two or more items in Edit, then tap + here.</span></div>')+'</div>';
    $('edPlusMerge').onclick=action(plusMerge);
    for(const card of panel.querySelectorAll('.mg-tile')){
      const m=items[+card.dataset.index];
      card.querySelector('[data-add]').onclick=action(async()=>{
        M.checkSpace(map.objects.length,m.parts);
        const {clip}=await shelf('get',m);if(n!==shelfSeq||mode!=='merges')return;
        beginPaste(M.validMerge(clip));
      });
      card.querySelector('[data-more]').onclick=action(async()=>{
        const options=[{label:'Rename',value:'name'},{label:'Update Merge',value:'update'},{label:'Delete',value:'delete'},{label:'Cancel',value:null}];
        const a=await C.modal(m.name,'<p>'+budget(m.parts)+' parts · '+place+'</p><img style="display:block;max-height:26vh;max-width:100%;margin:auto;border-radius:10px" src="'+E(m.preview)+'">',options);
        if(a==='name'){const name=await askName(m.name,m.preview,true);if(name){await shelf('rename',m,{name});tools()}}
        if(a==='update'){if(!saving)return C.toast('Select one merge in Edit, then open Merges to update this slot.',true);await saveUnit(m)}
        if(a==='delete'&&await C.confirm('Delete “'+m.name+'” from Merges? Placed copies will stay in your maps.')){await shelf('delete',m);tools()}
      });
    }
   }catch(e){if(n===shelfSeq&&mode==='merges')panel.innerHTML='<div class="mg-empty">'+E(e.message)+'</div>'}
  }
  function renderBox(){showSnap();
    const info=selectionInfo(),available=mode==='edit'&&selectionMode==='object'&&!pendingPaste;
    box.hidden=false;viewport.classList.add('with-tools');
    box.classList.toggle('inactive',!available);
    const list=selectedObjects(),items=list.filter(o=>o.type!=='spawn'),count=list.length;
    const fixed=items.filter(o=>o.type==='car'?o.locked===true:o.locked!==false).length,locked=!!fixed&&fixed===items.length;
    const actionButton=(id,label,enabled=true,active=null)=>`<button id="ed${id}" ${available&&enabled?'':'disabled'} ${active===null?'':`aria-pressed="${active}"`}>${label}</button>`;
    box.innerHTML=`<div class="mg-head"><button id="edFold" aria-expanded="${!folded}" aria-controls="edActions"><span id="edSelectionCount" role="status">${nav==='box'?'Drag a box':scope?'Editing group':info.one?'Merge · '+budget(count):count?count+' selected':'Selection'}</span><b>${folded?'＋':'−'}</b></button></div><div id="edActions" ${folded?'hidden':''}>`+
      (scope?'<button id="edFinish">Done · Level '+scope.split('.').length+'</button>':'')+
      actionButton('Multi','Box Multiselect',true,nav==='box')+actionButton('Tap','Tap Multiselect',true,tapMode)+
      actionButton('Merge','Merge',info.ok)+actionButton('Split','Unmerge',!!info.one)+
      actionButton('Inside','Edit Group',!!info.one)+
      actionButton('Copy','Copy',items.length)+actionButton('Paste','Paste',available&&clipboard.read())+
      actionButton('Duplicate','Duplicate',items.length)+actionButton('Clear','Clear',count)+
      actionButton('Lock',locked?'✓ Locked':fixed?'Lock all':'Lock position',items.length&&!items.some(o=>M.isBridge(o)||o.mg&&M.fixedPart(o)),locked)+actionButton('Focus','Focus',count)+'</div>';
    trash.disabled=!items.length||!!pendingPaste||testActive||!!draft;trash.onclick=action(()=>erase(selectedIds));$('edFold').onclick=()=>{folded=!folded;renderBox()};
    if(scope)$('edFinish').onclick=finishInside;if(!available){$('edActions').title=pendingPaste?'Finish placing the copy first':'Switch to Edit and choose Object to use these tools';return}
    $('edMulti').title='Drag a box around the objects to select';$('edTap').title='Tap each object to add it to or remove it from your selection';
    $('edMerge').onclick=action(mergeNow);$('edSplit').onclick=action(unmergeNow);
    $('edInside').onclick=editInside;
    $('edTap').onclick=()=>{if(nav==='box')setNav(viewNav);tapMode=!tapMode;tools()};
    $('edMulti').onclick=()=>{tapMode=false;setNav(nav==='box'?'select':'box');tools()};
    $('edClear').onclick=clearSelection;$('edCopy').onclick=action(copySelection);
    $('edDuplicate').onclick=action(duplicateSelection);$('edPaste').onclick=action(()=>beginPaste());
    $('edLock').title=locked?'Unlock position in play':'Lock position in play';
    $('edLock').onclick=action(()=>{before();const groups=new Set(items.filter(o=>o.mg).map(o=>M.unit(o)));for(const o of map.objects)if((selectedIds.has(o.id)||groups.has(M.unit(o)))&&!M.isBridge(o))o.locked=!locked;changed();tools()});
    $('edFocus').onclick=()=>{selection.box.getCenter(target);radius=M.clamp(selection.box.getSize(new T.Vector3()).length()*2,25,map.size*1.6);refreshGrid()};
  }
  function editorPanel(panel,o){
    const list=selectedObjects(),many=list.length>1,first=list[0],road=M.types[o.type].group==='Roads',sign=o.type==='text'||M.types[o.type].group==='Signs',poly=['flatPoly','polygon'].includes(o.type);
    const details=!many&&(road||sign||poly);
    if(tab==='details'&&!details)tab='scale';
    const signature=()=>JSON.stringify(list.map(v=>[v.id,v.x,v.y,v.z,v.pitch,v.rotation,v.roll,v.sx,v.sy,v.sz,v.scale,v.align,v.locked,v.surface,v.customColor,v.color,v.text,v.rows,v.sides]));
    if(!many||frameData?.stamp!==signature()){
      const angles=many?[0,0,0]:[first.pitch,first.rotation,first.roll].map(x=>((x||0)*180/Math.PI)%360);
      frameData={stamp:signature(),base:list.map(v=>({...v})),angles,scale:many?[1,1,1]:['sx','sy','sz'].map(k=>first.scale*(first[k]||1))};
    }
    const f=frameData,bar=panel.querySelector('.ed-switch');
    const tabs=document.createElement('div');tabs.className='ed-tabs';
    tabs.innerHTML=['scale','rotate','color',...(details?['details']:[])].map(id=>`<button data-inspector="${id}" aria-pressed="${tab===id}">${id==='details'?(M.isBridge(o)?'Bridge':road?'Surface':sign?'Text':'Shape'):id[0].toUpperCase()+id.slice(1)}</button>`).join('');
    bar.append(tabs);tabs.querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.inspector;tools()});
    const body=document.createElement('div');body.className='ed-inspector';panel.append(body);
    if(tab==='details'){
      if(M.isBridge(o)){
        body.innerHTML='<div id="edBridgeTools"><b>'+U.length(o.span*o.scale*(o.sz||1),1)+'</b><button id="edBridgeA">Move A</button><button id="edBridgeB">Move B</button><label><input type="checkbox" id="edBridgeRails"> Railings</label></div>';
        $('edBridgeRails').checked=o.rails!==false;
        $('edBridgeRails').onchange=()=>{cancelSpan();before();o.rails=$('edBridgeRails').checked;changed();tools()};
        $('edBridgeA').onclick=()=>startSpan(o.type,o,0);$('edBridgeB').onclick=()=>startSpan(o.type,o,1);
      }else if(road){
        body.innerHTML='<label>Road surface <select id="edRoadType"><option>asphalt</option><option>stone</option></select></label>';
        $('edRoadType').value=o.surface||'asphalt';$('edRoadType').onchange=()=>{before();o.surface=$('edRoadType').value;if(!o.customColor)o.color=M.defaultColor(o.type,o.surface);changed();};
      }else if(sign){
        body.innerHTML=`<label>Text <output id="edSignCount">${(o.text??'Your text').length} / 75</output></label><textarea aria-label="Text" id="edSignText" maxlength="75" rows="2" placeholder="Your text">${E(o.text??'Your text')}</textarea><button id="edApplySign">Apply text</button>`;
        const apply=()=>{if($('edSignText').value===o.text)return;before();o.text=$('edSignText').value.slice(0,75);changed();};
        $('edSignText').oninput=()=>$('edSignCount').textContent=$('edSignText').value.length+' / 75';$('edSignText').onchange=apply;$('edApplySign').onclick=apply;
      }else{
        body.innerHTML=`<label>Sides <input data-dim="sides" value="${o.sides||6}" type="number" min="3" max="32"></label>`+(o.type==='polygon'?`<label>Rows <input data-dim="rows" value="${o.rows||5}" type="number" min="2" max="24"></label>`:'');
        body.querySelectorAll('input').forEach(el=>el.onchange=()=>{before();o[el.dataset.dim]=Math.round(M.clamp(+el.value,+el.min,+el.max));changed();tools()});
      }
      return;
    }
    if(tab==='color'){
      body.innerHTML=`<label>Color <input id="edColor" type="color" value="${o.customColor||o.color&&o.color!=='#c5bfae'?o.color:M.defaultColor(o.type,o.surface)}"></label><button id="edResetColor">Default color</button>`;
      function paint(reset){before();for(const v of list){v.customColor=!reset;v.color=reset?M.defaultColor(v.type,v.surface):$('edColor').value}changed();tools()}
      $('edColor').onchange=()=>paint(false);$('edResetColor').onclick=()=>paint(true);return;
    }
    const scale=tab==='scale',key=scale?'scale':'angles',names=scale?['Width','Height','Length']:['Pitch','Turn','Roll'];
    const options=document.createElement('div');options.className='ed-options';
    options.innerHTML=(scale?`<label><input id="edUniform" type="checkbox" ${linked?'checked':''}>Uniform</label>`:'')+'<button id="edReset">Reset</button>';bar.append(options);
    if(scale)$('edUniform').onchange=e=>linked=e.target.checked;
    body.classList.add('ed-axes');
    const limits=['sx','sy','sz'].map(k=>{
      if(!scale)return [-360,360];
      if(!many)return [.125,8];
      const sizes=f.base.map(v=>v.scale*(v[k]||1));
      return [Math.max(.125,.125/Math.min(...sizes)),Math.min(8,8/Math.max(...sizes))];
    });
    body.innerHTML=names.map((name,i)=>`<div class="ed-axis"><label for="edAxis${i}"><b>${'XYZ'[i]}</b>${name}</label><input id="edAxis${i}" aria-label="${name}" type="range" min="${limits[i][0]}" max="${limits[i][1]}" step="${scale?(many?'any':.005):1}"><div><input type="number" step="any" aria-label="Exact ${name.toLowerCase()}" inputmode="decimal">${scale?'×':'°'}</div></div>`).join('');
    const rows=[...body.children];
    function display(value){rows.forEach((row,i)=>{const v=Number(value[i].toFixed(3));row.querySelector('[type=range]').value=v;row.querySelector('[type=number]').value=v})}
    display(f[key]);
    // Preview only selected meshes. A full rebuild and one undo record follow release.
    let pending=null,raf=0;
    function previewEdits(){
      raf=0;if(!pending||!body.isConnected)return;
      for(const v of pending){
        versions.delete(v.id);let g=groups.get(v.id);
        if(M.types[v.type].group==='Roads'){
          world.remove(g);A.dispose(g);g=makeEditorObject(v);world.add(g);groups.set(v.id,g);
        }else{
          g.position.set(v.x,height(v.x,v.z)+(v.y||0),v.z);
          g.rotation.set(v.pitch||0,v.rotation,v.roll||0,'YXZ');
          g.scale.set(v.scale*v.sx,v.scale*v.sy,v.scale*v.sz);
        }
      }
      reference.invalidate();updateSelection();
    }
    function apply(i,n,commit=false,reset=false){
      if(!body.isConnected)return;
      const values=f[key].slice();
      if(reset)values.fill(scale?1:0);
      else if(Number.isFinite(n)){
        if(scale&&linked){
          const ratio=M.clamp(n/values[i],Math.max(...limits.map(([l],j)=>l/values[j])),Math.min(...limits.map(([,r],j)=>r/values[j])));
          for(let j=0;j<3;j++)values[j]*=ratio;
        }else values[i]=M.clamp(n,...limits[i]);
      }else{display(values);return}
      const args={scale:f.scale,angles:f.angles,[key]:values,manual:!scale&&i!==1,reset:reset&&!scale};
      try{
        pending=S.adjust(f.base,height,map.size,args);
        if(reset&&scale&&!many)pending[0].scale=1;
        display(values);
        if(!commit){if(!raf)raf=requestAnimationFrame(previewEdits);return}
        const next=pending;pending=null;
        before();list.forEach((v,j)=>Object.assign(v,next[j]));f[key]=values;
        changed();if(!body.isConnected)return;
        if(!many){f.base=[{...first}];f.angles=[first.pitch,first.rotation,first.roll].map(x=>(x||0)*180/Math.PI)}
        else for(let j=0;j<list.length;j++){const a=list[j],b=next[j];if(a.x!==b.x||a.y!==b.y||a.z!==b.z){frameData=null;tools();return}}
        f.stamp=signature();display(f[key]);
      }catch(err){
        if(commit){pending=null;rebuild();display(f[key]);C.toast(err.message,true)}
      }
    }
    rows.forEach((row,i)=>{
      const slider=row.querySelector('[type=range]'),field=row.querySelector('[type=number]');
      slider.oninput=()=>apply(i,slider.valueAsNumber);
      slider.onchange=()=>apply(i,slider.valueAsNumber,true);
      slider.onpointercancel=()=>{pending=null;display(f[key]);rebuild()};
      field.onchange=()=>apply(i,field.valueAsNumber,true);
      field.onkeydown=e=>{if(e.key==='Enter')field.blur()};
    });
    $('edReset').onclick=()=>apply(0,0,true,true);
  }












 function terrainPanel(panel){
  panel.innerHTML=`<div class="v26row">${Object.entries({land:'Add land',water:'Water',lava:'Lava',raise:'Raise',lower:'Lower',smooth:'Smooth',flatten:'Flatten',paint:'Paint'}).map(([id,v])=>`<button data-tool="${id}" class="${id===brush.mode?'on':''}">${v}</button>`).join('')}</div><div class="v26row">
  ${Object.entries(M.textures).map(([id,color])=>`<button data-texture="${id}" style="border-left:9px solid ${color};text-transform:capitalize" class="${brush.mode==='paint'&&brush.texture===id?'on':''}">${id==='basalt'?'Volcanic rock':id}</button>`).join('')}</div><div class="v26row">
  ${[['radius','Radius',.5,80,.5],['strength','Strength',.5,40,.5],['soft','Softness',.05,1,.05]].map(([id,label,min,max,step])=>`<label><span>${label} <output id="b${id}">${brush[id]}</output></span><input data-brush="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${brush[id]}"></label>`).join('')}<small>Drag to brush · One undo per stroke</small></div>`;
  panel.querySelectorAll('[data-tool],[data-texture]').forEach(el=>el.onclick=()=>{brush.mode=el.dataset.tool||'paint';if(el.dataset.texture)brush.texture=el.dataset.texture;setNav('select');terrainPanel(panel)});
  panel.querySelectorAll('[data-brush]').forEach(el=>el.oninput=()=>{const k=el.dataset.brush;brush[k]=+el.value;$('b'+k).textContent=el.value});
 }
 $('edGrid').onclick=()=>{$('edGrid').classList.toggle('active',showGrid=!showGrid);refreshGrid()};
 $('edStep').onclick=()=>{$('edStep').classList.toggle('active',snap=!snap);if(pendingPaste?.origin)positionPaste(pendingPaste.aim)};$('edStep').textContent=U.length(1,1);$('edSnap').onclick=action(snapHere);

  function updateSelection(){selectedIds=new Set([...selectedIds].filter(id=>groups.has(id)));selected=[...selectedIds].at(-1)||null;selection.visible=selectedIds.size>0;selection.box.makeEmpty();for(const helper of [...selectionOutlines.children]){selectionOutlines.remove(helper);helper.geometry.dispose();helper.material.dispose();}for(const id of selectedIds){const box=new T.Box3().setFromObject(groups.get(id));selection.box.union(box);if(selectedIds.size>1&&selectedIds.size<=128){const helper=new T.Box3Helper(box,0x95f4cd);helper.material.depthTest=false;helper.renderOrder=100;selectionOutlines.add(helper);}}showSnap();cellMarker.visible=!!cell;if(cell)cellMarker.position.set(cell.x+.5,Math.max(.03,height(cell.x+.5,cell.z+.5))+.12,cell.z+.5);}

  let surfaceKey='',versions=new Map();
  function rebuild(){
    scopeIndex=new Map(map.objects.map(o=>[o.id,o]));M.align(map,height);
    const key=JSON.stringify([map.template,map.size,map.terrain,map.paint]);
    if(surfaceKey!==key){
      if(surfaces){world.remove(surfaces);A.dispose(surfaces)}
      surfaceKey=key;versions.clear();
      ground=A.terrain(map,height);hot=A.hotSurface(map,height);
      surfaces=new T.Group();surfaces.add(ground,A.paint(map,height),hot);world.add(surfaces);
      if(map.template==='roads')for(const road of M.roads({...map,objects:[]}))surfaces.add(A.roadMesh(road,height))
    }
    // Keep untouched meshes alive, including through undo and redo.
    const discarded=new Set();
    for(const [id,g] of groups)if(!scopeIndex.has(id)){discarded.add(g);versions.delete(id);groups.delete(id)}
    for(const o of map.objects){
      const stamp=JSON.stringify(o);if(versions.get(o.id)===stamp)continue;
      if(groups.has(o.id))discarded.add(groups.get(o.id));
      const g=makeEditorObject(o);groups.set(o.id,g);world.add(g);versions.set(o.id,stamp)
    }
    if(discarded.size){
      world.children=world.children.filter(g=>!discarded.has(g));
      for(const g of discarded){g.parent=null;A.dispose(g)}
    }
    lamps.scan(world);applyClock();refreshGrid();updateSelection();reference.invalidate(true);$('edBudget').textContent=map.objects.length+' / 10,000 objects';
  }

  function before(){undo.push(JSON.stringify(map));let bytes=0;for(let i=undo.length-1;i>=0;i--){bytes+=undo[i].length;if(i<undo.length-40||bytes>12500000&&i<undo.length-2){undo.splice(0,i+1);break}}redo=[];dirty=true;$('edSaved').textContent='Unsaved changes';}
  function changed(){M.tidy(map.objects);if(scope&&!map.objects.some(o=>M.within(o,scope)))scope='';height=M.field(map);const cars=map.objects.filter(o=>o.type==='car'&&o.locked===false);if(cars.length){const rs=M.roads(map);for(const o of cars){const p=M.trafficSupport(map,o,rs,height);if(!p){C.toast('Place traffic on a road or lock it first.',true);if(undo.length)history(undo,redo);return}Object.assign(o,p)}}rebuild();}
  function history(from,to){erasedCount=0;erasedType="";scope="";tapMode=false;cancelSpan();lastBuilt=null;if(!from.length)return;frameData=null;if(pendingPaste)cancelPaste();if(testActive)cancelTest();to.push(JSON.stringify(map));map=JSON.parse(from.pop());selectedIds.clear();selected=null;cell=null;dirty=true;changed();tools();$('edSaved').textContent='Unsaved changes';}
  function setHint(s){$('edHint').textContent=s;}
  function action(fn){return async()=>{try{await fn();}catch(e){C.toast(e.message,true);}};}
  function selectedObjects(){return S.chosen(map,selectedIds);}
  function clearSelection(){if(nav==='box')setNav('select');frameData=null;selectedIds.clear();selected=null;cell=null;updateSelection();tools();}
  function selectIds(ids){ids=M.members(map.objects,ids,scope);selectedIds.clear();for(const id of ids)if(groups.has(id))selectedIds.add(id);selected=[...selectedIds].at(-1)||null;cell=null;updateSelection();tools();}
  function setNav(value){if(value==='pan'||value==='orbit')viewNav=value;nav=value==='select'?(mode==='terrain'?'paint':viewNav):value;root.querySelectorAll('[data-nav]').forEach(b=>b.classList.toggle('active',b.dataset.nav===nav));}

  function copySelection(){const objects=selectedObjects(),clip=S.copy(map,selectedIds,scope),persistent=clipboard.write(clip);C.toast('Copied '+clip.objects.length+' object'+(clip.objects.length===1?'':'s')+(objects.some(o=>o.type==='spawn')?' · starting diamond skipped':'')+(persistent?'':' · available in this editor only'));tools();return clip;}
  function removeGhost(){if(pasteGhost){scene.remove(pasteGhost);A.dispose(pasteGhost);pasteGhost=null;}}
  function cancelPaste(){pendingPaste=null;removeGhost();$('edPasteBar').hidden=true;root.classList.remove('pasting-objects');setHint('Select objects to edit, copy or duplicate.');renderBox();}
  function makeEditorObject(o){if(M.types[o.type].group!=='Roads')return A.object(o,height,true);const g=new T.Group();g.userData.objectId=o.id;for(const r of M.objectRoads(o,height))g.add(A.roadMesh(r,height));return g;}
  
  function pastePoint(point){
    if(pendingPaste.origin)return S.duplicatePoint(pendingPaste.origin,point,snap,height);
    return {x:Math.round(point.x*4)/4,y:point.y,z:Math.round(point.z*4)/4}
  }
  function duplicateStatus(at){
    const origin=pendingPaste.origin;
    const length=n=>U.length(Math.abs(n)<.00001?0:n,2);
    const text='Duplicate · X '+length(at.x-origin.x)+' · Z '+length(at.z-origin.z);
    if($('edPasteStatus').textContent!==text)$('edPasteStatus').textContent=text
  }
  function dragPaste(point){
    if(!pasteGhost)return;
    const at=pendingPaste.at,to=point?(pendingPaste.origin?pastePoint(point):point):at;
    pasteGhost.position.set(to.x-at.x,to.y-at.y,to.z-at.z);
    if(pendingPaste.origin){
      if(!point&&pendingPaste.error)$('edPasteStatus').textContent=pendingPaste.error;
      else duplicateStatus(to);
    }
  }
  function positionPaste(point){if(!pendingPaste)return;pendingPaste.aim=point;pendingPaste.at=pastePoint(point);let i=0;pendingPaste.objects=S.paste(map,pendingPaste.clip,pendingPaste.at,()=> 'preview-'+i++);let error='';try{S.append(map,pendingPaste.objects);}catch(e){error=e.message;}pendingPaste.error=error;removeGhost();pasteGhost=new T.Group();for(const o of pendingPaste.objects)pasteGhost.add(makeEditorObject(o));pasteGhost.traverse(mesh=>{if(mesh.material){const materials=[].concat(mesh.material);for(const material of materials){material.transparent=true;material.opacity=.45;material.depthWrite=false;if(error&&material.color)material.color.set('#ed685a');}mesh.castShadow=false;}});scene.add(pasteGhost);$('edPastePlace').disabled=!!error;if(pendingPaste.origin&&!error)duplicateStatus(pendingPaste.at);else $('edPasteStatus').textContent=error||pendingPaste.objects.length+' copied objects · tap or drag on the map to position';}
  function beginPaste(clip=clipboard.read(),at=null,origin=null){cancelSpan();trayOpen(true);reference.cancel();if(!clip)throw Error('Copy some objects first.');if(testActive)cancelTest();M.checkSpace(map.objects.length,clip.objects.length);cancelPaste();pendingPaste={clip,origin};scope='';tapMode=false;mode='edit';selectionMode='object';chosen=null;setNav('select');root.classList.add('pasting-objects');$('edPasteBar').hidden=false;const point=at||{x:target.x,y:height(target.x,target.z),z:target.z};positionPaste(point);setHint('Position the transparent group, then tap Place. Pinch or use two fingers to move the view.');tools();}
  function placePaste(){if(!pendingPaste||pendingPaste.error)throw Error(pendingPaste?.error||'Choose a valid location.');const objects=S.paste(map,pendingPaste.clip,pendingPaste.at,()=>crypto.randomUUID()),next=S.append(map,objects);before();map=next;cancelPaste();selectedIds=new Set(objects.map(o=>o.id));selected=objects.at(-1).id;cell=null;changed();tools();C.toast('Placed '+objects.length+' objects. Undo removes the whole paste.');}
  function duplicateSelection(){const clip=copySelection(),{origin,at}=S.duplicateStart(clip.objects,map.size,height);beginPaste(clip,at,origin);}






  function boxRect(e){const r=canvas.getBoundingClientRect();return {left:Math.min(drag.startX,e.clientX)-r.left,right:Math.max(drag.startX,e.clientX)-r.left,top:Math.min(drag.startY,e.clientY)-r.top,bottom:Math.max(drag.startY,e.clientY)-r.top};}
  function hideBox(){$('edSelectionBox').hidden=true;}
  function showBox(e){const r=boxRect(e),box=$('edSelectionBox');box.hidden=false;Object.assign(box.style,{left:r.left+'px',top:r.top+'px',width:(r.right-r.left)+'px',height:(r.bottom-r.top)+'px'});}
  function finishBox(e){const rect=boxRect(e),r=canvas.getBoundingClientRect();camera.updateMatrixWorld();setNav('select');selectIds(S.projectedIds(groups,camera,rect,r.width,r.height));hideBox();}

  function tools(){root.querySelector('[data-nav="paint"]').hidden=mode!=='terrain';$('edSnap').hidden=mode==='terrain';renderBox();const panel=$('edTools');panel.scrollTop=0;root.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));if(mode==='delete')return deletePanel(panel);if(mode==='merges'){showShelf(panel);return}if(mode==='terrain')return terrainPanel(panel);if(mode==='build'){
    panel.innerHTML=`<div class="palette-controls"><label>Road surface<select id="edSurface"><option value="asphalt">Asphalt</option><option value="stone">Stone</option></select></label><input id="edSearch" type="search" placeholder="Find objects" aria-label="Find objects"><select id="edGroup" aria-label="Object category"><option value="">All objects</option>${[...new Set(Object.values(M.types).map(t=>t.bridge?'Bridges':t.group))].map(g=>`<option>${g}</option>`).join('')}</select><label><input type="checkbox" id="edPlaceFixed" style="min-width:18px;width:18px;height:18px">Lock on placement</label></div><div class="object-palette">${Object.entries(M.types).map(([id,t])=>`<button draggable="true" data-place="${id}" class="object-tile ${chosen===id?'active':''}"><span class="object-symbol">${{cube:'□',pole:'┃',ring:'○',cup:'∪',wall:'▥',flatPoly:'⬡',polygon:'⬢',sphere:'●',text:'T',palm:'♧',pine:'♠',oak:'♣',building:'▥',tower:'▥',home1:'⌂',home2:'⌂',apartments:'▦',straight:'┃',curve:'╭',cross:'╋',ramp:'◩',car:'▰',spawn:'◆',rock:'⬡',bush:'♣',loop:'◯',signSmall:'⚑',signLarge:'▤',signOverpass:'Π',lamp:'☀',cactus:'♧',restaurant:'▰',fence:'╫',bridgeWood:'╥',bridgeTruss:'⩓',bridgeConcrete:'Π',bridgeSuspension:'╬',shop:'▰',police:'★',clinic:'✚',seesaw:'↗',basketball:'◉',hoop:'◎',soccerball:'⚽',cannon:'➤',foam:'▣',bowlingball:'●',tunnel:'∩'}[id]}</span><b>${t.label}</b><small>${U.number(U.toLength(t.w),1)} × ${t.bridge?'A ↔ B':U.length(t.d,1)}</small></button>`).join('')}</div>`;
    $('edSearch').oninput=$('edGroup').onchange=()=>{const q=$('edSearch').value.trim().toLowerCase(),g=$('edGroup').value;panel.querySelectorAll('[data-place]').forEach(el=>{const t=M.types[el.dataset.place];el.hidden=(g&&g!==(t.bridge?'Bridges':t.group))||!(t.label+' '+t.group).toLowerCase().includes(q)})};panel.querySelectorAll('[data-place]').forEach(b=>{b.onclick=()=>{cancelSpan();lastBuilt=null;chosen=b.dataset.place;showSnap();panel.querySelectorAll('[data-place]').forEach(x=>x.classList.toggle('active',x===b));if(M.types[chosen].bridge){startSpan(chosen);return}setHint(chosen==='spawn'?'Place the diamond to move the starting point. The arrow faces the driving direction.':'Tap the ground to place '+b.querySelector('b').textContent.toLowerCase()+'.');};b.ondragstart=e=>{cancelSpan();lastBuilt=null;chosen=b.dataset.place;showSnap();e.dataTransfer.setData('text/plain',chosen);};});
   }else{
    const o=map.objects.find(o=>o.id===selected);panel.innerHTML=`<div class="ed-switch"><div class="selection-switch"><button id="edObject" class="${selectionMode==='object'?'active':''}">Object</button><button id="edGround" class="${selectionMode==='ground'?'active':''}">Ground / water</button></div>${o?`<strong>${selectedIds.size>1?selectedIds.size+' objects':E(M.types[o.type].label)}</strong>`:cell?`<strong>Square ${cell.x}, ${cell.z}</strong>`:`<span>${selectionMode==='object'?'Tap an object to select it.':'Tap a square to select it.'}</span>`}</div>`;
    $('edObject').onclick=()=>{selectionMode='object';cell=null;updateSelection();tools();};$('edGround').onclick=()=>{selectionMode='ground';selectedIds.clear();selected=null;setNav('select');updateSelection();tools();};

    if(selectedIds.size>1){editorPanel(panel,o);return;}
    if(o){
      editorPanel(panel,o);









    }else if(cell){const stamp=map.terrain.find(s=>s.x===cell.x&&s.z===cell.z);panel.insertAdjacentHTML('beforeend',`<div class="edit-controls"><label>Land elevation <output id="edHeightValue">${U.length(height(cell.x,cell.z),1)}</output><input id="edHeight" type="range" min="-80" max="600" value="${stamp?.height??height(cell.x,cell.z)}"></label><label>Hill radius <output id="edRadiusValue">${U.length(stamp?.radius||24,1)}</output><input id="edRadius" type="range" min="2" max="160" value="${stamp?.radius||24}"></label><p>This changes the land, including the seabed. Water stays at 0 ${U.lengthUnit}. Raise land above 0 ${U.lengthUnit} to make an island; lower it below 0 ${U.lengthUnit} to fill with water. Roads follow the land.</p></div>`);for(const id of ['edHeight','edRadius']){$(id).oninput=()=>$(id+'Value').textContent=U.length(Number($(id).value),1);$(id).onchange=()=>{if(!stamp&&map.terrain.length>=3000){C.toast('You have reached 3,000 terrain edits. Edit an existing hill or undo.',true);return;}before();const s=map.terrain.find(v=>v.x===cell.x&&v.z===cell.z);const value={x:cell.x,z:cell.z,height:Number($('edHeight').value),radius:Number($('edRadius').value)};if(s)map.terrain.splice(map.terrain.indexOf(s),1);map.terrain.push(value);changed();};}}
   }
  }
  const ray=new T.Raycaster(),pointer=new T.Vector2();function hit(e,objects=false){const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);if(objects){const hits=ray.intersectObjects([...groups.values()].filter(g=>g.visible&&(!scope||M.within(scopeIndex.get(g.userData.objectId)||{},scope))),true);if(hits.length){let object=hits[0].object;while(object&&!object.userData.objectId)object=object.parent;if(object)return {id:object.userData.objectId,point:hits[0].point};}}
    const hits=ray.intersectObjects([ground,water]);return hits.find(({object,point:p})=>Math.abs(p.x)<=map.size/2&&Math.abs(p.z)<=map.size/2&&(object===water?height(p.x,p.z)<=water.position.y:p.y>=water.position.y-.001))||null;}
  
  let erasedType='',erasedCount=0;
  function erase(ids){
    const targets=new Set(M.members(map.objects,ids,scope));
    const parts=map.objects.filter(o=>targets.has(o.id)&&o.type!=='spawn');
    if(!parts.length){C.toast('The start diamond stays on the map.');return}
    before();frameData=null;lastBuilt=null;cell=null;selected=null;selectedIds.clear();
    erasedCount=parts.length;erasedType=parts.length===1?parts[0].type:'';
    map.objects=map.objects.filter(o=>o.type==='spawn'||!targets.has(o.id));
    if(nav==='box')setNav(viewNav);
    changed();tools();
  }
  function deletePanel(panel){
    const rest=erasedType?map.objects.filter(o=>o.type===erasedType&&M.unit(o,scope)==='o:'+o.id):[];
    panel.innerHTML='<div class="edit-controls"><span>'+(erasedCount?'Deleted '+budget(erasedCount)+(erasedCount===1?' part. ':' parts. '):'')+(scope?'Tap a part or subgroup to delete it.':'Tap an object or merge to delete it.')+'</span><button id="edRestore" '+(!undo.length?'disabled':'')+'>Undo</button>'+(rest.length?'<button class="danger" id="edDeleteKind">Delete remaining '+E(M.types[erasedType].label)+' ('+rest.length+')</button>':'')+'</div>';
    $('edRestore').onclick=()=>history(undo,redo);
    if(rest.length)$('edDeleteKind').onclick=action(async()=>{
      if(await C.confirm('Delete all '+rest.length+' remaining '+M.types[erasedType].label+' objects '+(scope?'in this group':'on the map')+'? Items inside '+(scope?'subgroups':'merges')+' stay intact.'))erase(rest.map(o=>o.id));
    })
  }
  function select(e){if(mode==='delete'){const target=hit(e,true);if(target?.id)erase([target.id]);return}if(draft)return pickSpan(e);const h=hit(e,selectionMode==='object');if(!h)return;if(selectionMode==='ground'){cell={x:Math.floor(h.point.x),z:Math.floor(h.point.z)};selectedIds.clear();selected=null;updateSelection();tools();return;}let id=h.id||null;
    if(!id&&mode==='edit'&&e.pointerType==='touch'){
      const r=canvas.getBoundingClientRect(),v=new T.Vector3();let near=15;
      for(const o of map.objects){
        v.set(o.x,height(o.x,o.z)+(o.y||0),o.z).project(camera);
        if(v.z>1||v.z< -1)continue;
        const dist=Math.hypot(r.left+(v.x+1)*r.width/2-e.clientX,r.top+(1-v.y)*r.height/2-e.clientY);
        if(dist<near){near=dist;id=o.id}
      }
    }
    if(!id){let closest=5;for(const o of M.roadObjects(map))for(const p of M.paths(o,height))for(const a of p){const d=Math.hypot(a.x-h.point.x,a.z-h.point.z,a.y-h.point.y);if(d<closest){id=o.id;closest=d;}}}if(scope&&!map.objects.some(o=>o.id===id&&M.within(o,scope)))id=null;
    if(tapMode&&mode==='edit'){
      if(!id)return;
      const hit=M.members(map.objects,[id],scope),set=new Set(selectedIds),remove=set.has(id);
      for(const key of hit)remove?set.delete(key):set.add(key);
      selectIds([...set]);
    }else selectIds(id?[id]:[]);
   }
  function place(e){if(!chosen)return;if(M.types[chosen]?.bridge)return pickSpan(e);const h=hit(e);if(!h)return;const x=snap?Math.round(h.point.x):h.point.x,z=snap?Math.round(h.point.z):h.point.z;{if(chosen!=='spawn')M.checkSpace(map.objects.length,1);before();if(chosen==='spawn'){Object.assign(map.objects.find(o=>o.type==='spawn'),{x,z});}else map.objects.push({id:crypto.randomUUID(),locked:!!$("edPlaceFixed")?.checked,align:true,type:chosen,x,z,y:0,rotation:0,pitch:0,roll:0,scale:1,text:chosen==='text'||M.types[chosen].group==='Signs'?'Your text':undefined,surface:$('edSurface')?.value||'asphalt',color:M.defaultColor(chosen,$('edSurface')?.value),customColor:false});}lastBuilt=chosen==='spawn'?null:map.objects.at(-1).id;changed();}
  const canvas=renderer.domElement;
  const reference=globalThis.installIslaReference({viewport,canvas,header:root.querySelector('.editor-top'),camera,renderer,
   buildHandles,layoutHandles,pickHandle,moveDistance,
   worldState:()=>({map,groups,height,water,terrain:ground}),
   aim:()=>({center:target,radius,theta}),
   focus:(p,d)=>{target.copy(p);radius=d;refreshGrid()},
   usable:(drawing=false)=>!testActive&&!pendingPaste&&(drawing||nav!=='box'),
   toast:(...a)=>C.toast(...a)});
  canvas.oncontextmenu=e=>e.preventDefault();canvas.ondragover=e=>e.preventDefault();canvas.ondrop=e=>{e.preventDefault();if(testActive||pendingPaste)return;try{place(e);}catch(err){C.toast(err.message,true);}};
  const pointers=new Map();let gesture=null;
  const two=()=>{const p=[...pointers.values()];return {x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.max(1,Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y))};};
  canvas.onpointerdown=e=>{if(!pointers.size&&!op&&beginOp(e)){canvas.setPointerCapture(e.pointerId);return}if(op)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);if(pointers.size>1){gesture=two();if(drag)drag.cancel=true;hideBox();return;}drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false,button:e.button,pointer:e.pointerId,box:nav==='box'&&mode!=='build'&&selectionMode==='object'&&!pendingPaste&&!testActive};};
  canvas.onpointermove=e=>{if(op&&op.id===e.pointerId)return moveOp(e);if(pointers.has(e.pointerId))pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>1){const next=two();if(gesture){if(pasteGhost&&pendingPaste?.origin)dragPaste(null);radius=M.clamp(radius*gesture.d/next.d,12,map.size*1.6);C.panEditorView(target,next.x-gesture.x,next.y-gesture.y,theta,radius,map.size);refreshGrid();}gesture=next;return;}const h=hit(e);if(h)$('edCoords').textContent=U.length(h.point.x)+', '+U.length(h.point.z)+' · '+U.length(h.point.y)+' · '+U.grid();if(!drag||drag.cancel)return;if(!drag.moved){if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<6)return;drag.moved=true}const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(drag.box){showBox(e);return;}if(pendingPaste&&drag.button===0){dragPaste(h?.point);return;}if(nav==='orbit'||drag.button===2){theta-=dx*.006;phi=M.clamp(phi-dy*.006,.08,Math.PI-.08);}else if(nav==='pan'||drag.button===1){C.panEditorView(target,dx,dy,theta,radius,map.size);refreshGrid();}};
  canvas.onpointerup=e=>{if(endOp(e))return;pointers.delete(e.pointerId);if(drag&&!drag.cancel&&drag.button===0){try{if(drag.box){if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>=6)finishBox(e);else{setNav('select');select(e);renderBox()}}else if(pendingPaste){const h=hit(e);if(h)positionPaste(h.point);else dragPaste(null);}else if(!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<6&&nav!=='box'){if(testActive)pickTest(e);else if(mode==='build')place(e);else if(mode!=='terrain'&&mode!=='merges')select(e);}}catch(err){C.toast(err.message,true);}}hideBox();drag=null;gesture=null;};canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(endOp(e))return;pointers.delete(e.pointerId);if(pasteGhost)dragPaste(null);hideBox();drag=null;gesture=null;};
  canvas.addEventListener('wheel',e=>{e.preventDefault();radius=M.clamp(radius*Math.exp(e.deltaY*.001),12,map.size*1.6);},{passive:false});
  root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{cancelSpan();lastBuilt=null;reference.cancel();if(pendingPaste)cancelPaste();if(testActive)cancelTest();if(nav==='box')setNav('select');mode=b.dataset.mode;erasedCount=0;erasedType="";tapMode=false;if(mode!=='edit'&&mode!=='delete'&&scope){scope='';selectedIds=new Set(M.members(map.objects,selectedIds));updateSelection()}chosen=null;setNav(mode==='terrain'?'paint':viewNav);setHint(mode==='terrain'?'Select a brush and drag on the landscape.':mode==='build'?'Drag or tap an object to place it.':mode==='edit'?'Choose Box Multiselect or Tap Multiselect to pick multiple objects.':mode==='merges'?'Place a saved merge or save a selection.':'Tap to delete. Drag to move the camera.');tools();});root.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>{reference.cancel();setNav(b.dataset.nav);if(mode!=='build')tools();else setHint('Tap to place. Drag to move the camera.');});$('edZoomIn').onclick=()=>radius=Math.max(12,radius*.8);$('edZoomOut').onclick=()=>radius=Math.min(map.size*1.6,radius*1.25);$('edHome').onclick=()=>{const s=map.objects.find(o=>o.type==='spawn');target.set(s.x,Math.max(.02,height(s.x,s.z)),s.z);radius=110;phi=.8;refreshGrid();};$('edUndo').onclick=()=>history(undo,redo);$('edRedo').onclick=()=>history(redo,undo);
  const key=e=>{if(e.target.matches('input,textarea,select,[contenteditable=true]'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();history(e.shiftKey?redo:undo,e.shiftKey?undo:redo);}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();history(redo,undo);}if((e.ctrlKey||e.metaKey)&&['c','v','d'].includes(e.key.toLowerCase())&&!testActive&&mode==='edit'&&selectionMode==='object'&&!pendingPaste){e.preventDefault();try{if(e.key.toLowerCase()==='c')copySelection();else if(e.key.toLowerCase()==='v')beginPaste();else duplicateSelection();}catch(error){C.toast(error.message,true);}}if(e.key==='Escape'){if(scope){finishInside();return}if(draft){$('spanCancel').click();return}if(reference.cancel())return;if(nav==='box'&&!testActive){setNav('select');tools();return}if(pendingPaste)cancelPaste();else if(testActive)cancelTest();else pause();}};window.addEventListener('keydown',key);
  function preview(){if(ghost65)ghost65.visible=false;if(marker)marker.visible=false;gizmo.visible=groundLines.visible=liquidLines.visible=false;const markerVisible=testArrow.visible;testArrow.visible=false;selection.visible=selectionOutlines.visible=cellMarker.visible=grid.visible=false;if(pasteGhost)pasteGhost.visible=false;renderer.render(scene,camera);const small=document.createElement('canvas');small.width=640;small.height=360;small.getContext('2d').drawImage(canvas,0,0,640,360);const image=small.toDataURL('image/jpeg',.68);grid.visible=selectionOutlines.visible=true;if(pasteGhost)pasteGhost.visible=true;if(ghost65)ghost65.visible=true;testArrow.visible=markerVisible;updateSelection();refreshGrid();return image;}
  let saving=false;async function save(kind){if(saving)return;saving=true;try{if(kind==='exit'&&!record.name){const values=await C.nameMap(record);if(!values)return;Object.assign(record,values);$('edName').textContent=record.name;}record=await C.saveDraft({...record,document:map,preview:preview()});dirty=false;$('edSaved').textContent='Saved '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});if(!C.query.get('id'))historyReplace();if(kind==='play'||kind==='test'){if(kind==='play'&&M.spawnPoint(map).y<.3)throw Error('Use Terrain → Add land under the starting diamond before driving.');if(kind==='test'&&!testPoint)throw Error('Tap a road or solid ground to choose your test start.');const start=kind==='test'?C.makeTestStart(map,testPoint,testNormal,testHeading):null;C.rememberWorkshop(record.id,record.document,workshopState(),start);C.go({map:'custom',draft:record.id,...(start?{test:'1'}:{})});}if(kind==='exit')C.go({view:record.adminId?'owner':'maker'});return record;}finally{saving=false;}}
  function historyReplace(){const u=new URL(location.href);u.searchParams.set('id',record.id);u.searchParams.delete('template');u.searchParams.delete('size');u.searchParams.delete('slot');window.history.replaceState({},'',u);C.query=new URLSearchParams(u.search);}
  async function pause(){cancelSpan();if(pendingPaste)cancelPaste();const choice=await C.modal('Map Maker','',[{label:'Test from here',value:'testHere'},{label:'Save and play map',value:'play',primary:true},{label:'Save and exit map',value:'exit'},{label:'Save map',value:'save'},{label:'Back to editor',value:null}]);if(choice)try{if(choice==='testHere'){if(!testActive)beginTest();}else await save(choice);}catch(e){C.toast(e.message,true);}}
  const tray=$('edTray');
  function trayOpen(expanded){
    tray.setAttribute('aria-expanded',String(expanded));
    tray.setAttribute('aria-label',expanded?'Collapse tools':'Expand tools');
  }
  tray.onclick=()=>trayOpen(tray.getAttribute('aria-expanded')==='false');
  root.querySelector('.editor-tabs').addEventListener('click',e=>{if(!tray.contains(e.target))trayOpen(true)},true);
  $('edTools').after($('edTestPanel'));$('edTest').onclick=beginTest;$('edTestCancel').onclick=cancelTest;$('edTestLeft').onclick=()=>{testHeading-=Math.PI/12;showTestPoint();};$('edTestRight').onclick=()=>{testHeading+=Math.PI/12;showTestPoint();};$('edTestGo').onclick=action(()=>save('test'));
  $('edPastePlace').onclick=action(placePaste);$('edPasteCancel').onclick=cancelPaste;
  $('edPause').onclick=pause;$('edSave').onclick=action(()=>save('save'));window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});setInterval(()=>{if(dirty&&!saving&&!record.adminId)save('save').catch(e=>{$('edSaved').textContent='Could not autosave';});},30000);
  function resize(){const r=viewport.getBoundingClientRect();renderer.setSize(r.width,r.height);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}new ResizeObserver(resize).observe(viewport);function frame(){camera.position.set(target.x+radius*Math.sin(theta)*Math.sin(phi),target.y+radius*Math.cos(phi),target.z+radius*Math.cos(theta)*Math.sin(phi));camera.lookAt(target);updateCutaway();lamps.update(target);updateHandles();if(hot?.material?.uniforms)hot.material.uniforms.uTime.value=performance.now()/1000;renderer.render(scene,camera);reference.draw();requestAnimationFrame(frame);}rebuild();tools();root.querySelectorAll('[data-nav]').forEach(b=>b.classList.toggle('active',b.dataset.nav===nav));resize();frame();root.dataset.editorReady='true';
 };
})();
