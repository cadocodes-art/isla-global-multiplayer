/* V1.81: atomic object groups and a data-only, tab-local workshop clipboard. */
(function(root){'use strict';
 const M=root.IslaMaker||(typeof require==='function'&&require('./maker-core.js')),T=root.THREE||(typeof require==='function'&&require('./three.min.js'));
 const clone=v=>JSON.parse(JSON.stringify(v)),chosen=(map,ids)=>{const set=new Set(ids);return map.objects.filter(o=>set.has(o.id));};
 function center(objects,height){if(!objects.length)throw Error('Select an object first.');const points=objects.map(o=>new T.Vector3(o.x,height(o.x,o.z)+(o.y||0),o.z));return new T.Box3().setFromPoints(points).getCenter(new T.Vector3());}
 function validateClipboard(data){if(!data||data.version!==1||!Array.isArray(data.objects)||!data.objects.length||data.objects.some(o=>o.type==='spawn'))throw Error('Copy some objects first.');let id='clipboard-spawn';while(data.objects.some(o=>o.id===id))id+='-';const map=M.validate({...M.fresh(data.template,data.size),terrain:data.terrain,objects:[{...M.fresh().objects[0],id},...data.objects]});return {version:1,template:map.template,size:map.size,terrain:map.terrain,objects:map.objects.filter(o=>o.id!==id)};}
 function copy(map,ids,scope=""){const objects=chosen(map,ids).filter(o=>o.type!=='spawn');if(!objects.length)throw Error('The starting diamond cannot be copied. Select another object.');return validateClipboard({version:1,template:map.template,size:map.size,terrain:clone(map.terrain),objects:clone(objects).map(o=>{if(scope&&M.within(o,scope)){const inner=o.mg?.slice(scope.length+1);if(inner)o.mg=inner;else delete o.mg;}return o})});}
 function paste(map,data,at,uuid){M.checkSpace(map.objects.length,data.objects.length);const remap=new Map(),newId=M.nextGroup(map.objects),clip=validateClipboard(data),sourceHeight=M.field(clip),height=M.field(map),pivot=center(clip.objects,sourceHeight),lift=pivot.y-sourceHeight(pivot.x,pivot.z);if(![at.x,at.y,at.z].every(Number.isFinite))throw Error('Choose a place inside the map.');return clip.objects.map(o=>{const x=o.x-pivot.x+at.x,z=o.z-pivot.z+at.z,worldY=sourceHeight(o.x,o.z)+(o.y||0)-pivot.y+at.y+lift;if(o.mg)o.mg=o.mg.split('.').map(t=>{if(!remap.has(t))remap.set(t,newId());return remap.get(t)}).join('.');return {...o,id:uuid(),x,z,y:worldY-height(x,z)};});}
 function append(map,objects){M.checkSpace(map.objects.length,objects.length);return M.validate({...map,objects:[...map.objects,...objects]});}
 function transform(map,ids,change){const originals=chosen(map,ids),height=M.field(map),pivot=center(originals,height),axis=change.axis||'y',angle=change.angle||0,factor=change.scale??1,move=change.move||{x:0,y:0,z:0};if(!['x','y','z'].includes(axis)||![angle,factor,move.x,move.y,move.z].every(Number.isFinite)||factor<=0)throw Error('Use a valid group transform.');const rotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(axis==='x'?1:0,axis==='y'?1:0,axis==='z'?1:0),angle),objects=originals.map(o=>{const p=new T.Vector3(o.x,height(o.x,o.z)+(o.y||0),o.z).sub(pivot).multiplyScalar(factor).applyQuaternion(rotation).add(pivot).add(new T.Vector3(move.x,move.y,move.z)),q=new T.Quaternion().setFromEuler(new T.Euler(o.pitch||0,o.rotation||0,o.roll||0,'YXZ')).premultiply(rotation),e=new T.Euler().setFromQuaternion(q,'YXZ');return {...o,x:p.x,z:p.z,y:p.y-height(p.x,p.z),scale:o.scale*factor,...(change.angle&&change.axis!=="y"?{align:false}:{}),pitch:e.x,rotation:e.y,roll:e.z};});
  for(const o of objects){if(o.scale<.125-1e-9||o.scale>8+1e-9||['sx','sy','sz'].some(k=>o.scale*(o[k]||1)<.125-1e-9||o.scale*(o[k]||1)>8+1e-9))throw Error('Every object must stay between 0.125× and 8×.');o.scale=M.clamp(o.scale,.125,8);if(Math.abs(o.x)>map.size/2||Math.abs(o.z)>map.size/2||o.y< -200||o.y>650)throw Error('The whole group must stay inside the map and height limits.');}
  const byId=new Map(objects.map(o=>[o.id,o]));M.validate({...map,objects:map.objects.map(o=>byId.get(o.id)||o)});return objects;
 }
 function projectedIds(groups,camera,rect,width,height){const result=[];for(const [id,group]of groups){if(!group.visible)continue;const box=new T.Box3().setFromObject(group),mid=box.getCenter(new T.Vector3()).project(camera);if(mid.z< -1||mid.z>1)continue;const points=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const p=new T.Vector3(x,y,z).project(camera);points.push({x:(p.x+1)*width/2,y:(1-p.y)*height/2});}const left=Math.min(...points.map(p=>p.x)),right=Math.max(...points.map(p=>p.x)),top=Math.min(...points.map(p=>p.y)),bottom=Math.max(...points.map(p=>p.y));if(right>=rect.left&&left<=rect.right&&bottom>=rect.top&&top<=rect.bottom)result.push(id);}return result;}
 function clipboard(storage,key){let memory=null;return {read(){try{const raw=storage.getItem(key);if(raw)memory=validateClipboard(JSON.parse(raw));}catch{}return memory&&clone(memory);},write(value){memory=validateClipboard(value);try{storage.setItem(key,JSON.stringify(memory));return true;}catch{return false;}}};}
 function adjust(objects,h,size,{scale,angles,manual=false,reset=false}) {
  const many=objects.length>1,pivot=many?center(objects,h):null;
  const [ax,ay,az]=angles.map(n=>n*Math.PI/180),turn=new T.Quaternion().setFromEuler(new T.Euler(ax,ay,az,'YXZ'));
  const list=objects.map(o=>{
    let v={...o};
    if(many){
      const p=new T.Vector3(o.x,h(o.x,o.z)+(o.y||0),o.z).sub(pivot);
      p.x*=scale[0];p.y*=scale[1];p.z*=scale[2];
      p.applyQuaternion(turn).add(pivot);
      v.x=p.x;v.z=p.z;v.y=p.y-h(p.x,p.z);
      const q=new T.Quaternion().setFromEuler(new T.Euler(o.pitch||0,o.rotation,o.roll||0,'YXZ'));
      const r=new T.Euler().setFromQuaternion(q.premultiply(turn),'YXZ');
      v.rotation=r.y;v.pitch=r.x;v.roll=r.z;
      if(Math.abs(ax)+Math.abs(az)>1e-8)v.align=false;
    }else{
      v.rotation=ay;v.pitch=ax;v.roll=az;
      if(manual)v.align=false;
      if(reset)v.align=true;
    }
    const axes=['sx','sy','sz'];
    const resize=axes.some((k,i)=>Math.abs(scale[i]-(many?1:o.scale*(o[k]||1)))>1e-8);
    if(resize)v.scale=1;
    for(const [i,key] of axes.entries()){
      if(!resize){v[key]=o[key]||1;continue}
      const value=scale[i]*(many?o.scale*(o[key]||1):1);
      if(value<.125-1e-7||value>8+1e-7)throw Error('Each dimension must stay between 0.125× and 8×.');
      v[key]=M.clamp(value,.125,8);
    }
    if(Math.abs(v.x)>size/2||Math.abs(v.z)>size/2||v.y< -200||v.y>650)throw Error('Keep the selection inside the map and height limits.');
    return v;
  });
  M.align({objects:list},h);
  return list;
}

 // Duplicate on a grid anchored at the source, even if the group's center
 // falls between grid lines. The same target drives the ghost and the commit.
 function duplicateStart(objects,size,height){
  const origin=center(objects,height),half=size/2;
  const step=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dz])=>objects.every(o=>Math.abs(o.x+dx)<=half&&Math.abs(o.z+dz)<=half))||[1,0];
  const x=origin.x+step[0],z=origin.z+step[1];
  return {origin,at:{x,z,y:height(x,z)}}
 }
 function duplicatePoint(origin,aim,snap,height){
  const f=typeof snap==="number"?1/snap:snap?1:4,round=(a,b)=>a+Math.round((b-a)*f)/f;
  const x=round(origin.x,aim.x),z=round(origin.z,aim.z);
  const y=height(x,z);
  return {x,z,y:aim.y>=0&&y<0&&height(aim.x,aim.z)<0?aim.y:y}
 }
 const api={duplicateStart,duplicatePoint,adjust,chosen,center,copy,paste,append,transform,projectedIds,clipboard,validateClipboard};root.IslaMakerSelection=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
