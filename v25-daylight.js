/* Shared ten-minute solar cycle. Indoor worlds retain their authored lighting. */
(()=>{'use strict';const W=Isla,D=IslaDaylight;
 const indoors=()=>['playplace','arena'].includes(W.mapId),allowed=()=>!indoors()&&(!W.customMap||W.customMap.dayCycle===true);
 const state=W.dayCycle={enabled:true,hour:14,lastTime:null,online:false,offset:0,period:600};
 try{state.enabled=localStorage.getItem('isla-day-cycle')!=='off';}catch{}
 state.hour=W.mapId==='harbor'?17.3:W.customMap?.timeOfDay??14;
 const cyclicHour=(seconds,start=14)=>((start+seconds*24/600)%24+24)%24;
 function lighting(){if(!W.scene||!W.sun||!W.hemi||!W.renderer||indoors())return;if(!Number.isFinite(state.hour))state.hour=14;const v=D.apply({scene:W.scene,renderer:W.renderer,sun:W.sun,hemi:W.hemi,sky:W.sky,water:W.water},state.hour);if(W.rimLight)W.rimLight.intensity=.07+.16*v.day;W.mapLamps?.setNight(v.night);W.harbor?.lamps?.forEach(p=>p.userData.lamp.material.emissiveIntensity=.15+v.night*2.4);}
 function ui(){const toggle=document.getElementById('dayCycleToggle'),label=document.getElementById('dayCycleTime');if(toggle){toggle.checked=state.enabled;toggle.disabled=!allowed();}if(label)label.textContent=indoors()?'Indoor lighting':!allowed()?'Creator’s fixed time':D.clock(state.hour);}
 state.setEnabled=value=>{state.enabled=!!value;state.lastTime=null;try{localStorage.setItem('isla-day-cycle',value?'on':'off');}catch{}ui();};
 state.setHour=hour=>{state.hour=((Number(hour)%24)+24)%24;state.offset=state.hour-Date.now()/1000*24/600;lighting();ui();};
 state.tick=(dt,time)=>{if(indoors())return;const custom=W.customMap;if(custom&&state.map!==W.mapId){state.hour=custom.timeOfDay??14;state.map=W.mapId;state.lastTime=null;}if(!allowed()){state.hour=custom?.timeOfDay??state.hour;lighting();ui();return;}
  const online=!!W.net?.active;if(online!==state.online){state.online=online;state.lastTime=null;}if(state.enabled){if(online){state.hour=cyclicHour(Date.now()/1000,W.mapId==='harbor'?17.3:custom?.timeOfDay??14);}else if(state.lastTime!==null){const elapsed=Math.max(0,Math.min(.2,time-state.lastTime));state.hour=cyclicHour(elapsed,state.hour);}}state.lastTime=time;lighting();ui();};
 const animate=W.animateMap;W.animateMap=(dt,time,...args)=>{animate?.(dt,time,...args);state.tick(dt,time);};
 const after=W.afterCommunityStart;W.afterCommunityStart=(...args)=>{after?.(...args);const select=document.getElementById('daylight');if(select){const holder=document.createElement('label');holder.className='setting';holder.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;flex-wrap:wrap';holder.innerHTML='<span>Day/night cycle <small id="dayCycleTime" style="display:block;opacity:.7"></small></span><input id="dayCycleToggle" type="checkbox" aria-label="Ten-minute day and night cycle" style="width:24px;height:24px">';select.closest('label')?.after(holder);document.getElementById('dayCycleToggle').onchange=e=>state.setEnabled(e.target.checked);select.addEventListener('change',()=>{if(allowed()){state.hour=select.value==='golden'?17.3:14;lighting();}});}if(W.customMap)state.hour=W.customMap.timeOfDay??14;lighting();ui();
  if(W.customMap&&!allowed()&&select){select.closest('label').style.display='none';const holder=document.getElementById('dayCycleToggle')?.closest('label');if(holder)holder.textContent='Map time · '+D.clock(state.hour)+' · Fixed';}};
 W.dayCycleRules={cyclicHour,indoor:id=>['playplace','arena'].includes(id),period:600};
})();
