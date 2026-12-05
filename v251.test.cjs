'use strict';const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=fs.existsSync(path.join(__dirname,'world.js'))?__dirname:path.resolve(__dirname,'../public'),T=require(path.join(root,'three.min.js')),L=require(path.join(root,'laser-shared.js'));
function world(map='harbor'){
 const texts=[],paint=new Proxy({fillText:t=>texts.push(t),measureText:s=>({width:String(s).length*20}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)}),ctx=vm.createContext({THREE:T,console,Date,document:{createElement:()=>({getContext:()=>paint})},IslaMapId:map});ctx.window=ctx;
 for(const n of ['v22-shared','v20-rules','world','islands','ramps','physics','garage','traffic','maps','player-rules','utility-cars','maker-core','v24-shared','playplace-models','maker-assets','maker-driving','laser-shared',map==='arena'?'arena':'ironhaven','v22-people-buildings'])vm.runInContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),ctx,{filename:n});
 const W=ctx.Isla;W.initTerrain();W.scene=new T.Scene();W.makeBuildings(W.scene);W.makeRamps(W.scene);W.makeRoadDetails(W.scene);W.buildCollisionIndex();W.v22People.install(W.scene);return {W,texts,ctx};
}
test('angled walls stop shots at their visible OBB, not an unrotated box',()=>{
 const a=L.layout(),diagonal=a.blocks.filter(b=>Math.abs(Math.sin(b.yaw*2))>.99);assert(diagonal.length>=15);
 for(const b of diagonal){const c=Math.cos(b.yaw),s=Math.sin(b.yaw),o={x:b.x+s*30,y:b.y+b.h/2,z:b.z+c*30},d={x:-s,y:0,z:-c};const actual=L.rayBox(o,d,b,100);
  const matrix=new T.Matrix4().makeRotationY(b.yaw);matrix.setPosition(b.x,b.y,b.z);const ray=new T.Ray(new T.Vector3(o.x,o.y,o.z),new T.Vector3(d.x,d.y,d.z)).applyMatrix4(matrix.invert()),hit=ray.intersectBox(new T.Box3(new T.Vector3(-b.w/2,0,-b.d/2),new T.Vector3(b.w/2,b.h,b.d/2)),new T.Vector3());assert(hit);assert(Math.abs(actual-hit.distanceTo(ray.origin))<1e-8);assert(Math.abs(actual-(30-b.d/2))<1e-8);
 }
});
test('both bases and every room connect inside the compact shell with car-width corridors',()=>{
 const a=L.layout(),step=2,nx=Math.ceil(L.halfX*2/step)+1,nz=Math.ceil(L.halfZ*2/step)+1,blocked=new Uint8Array(nx*nz),radius=2.8;
 for(const b of [...a.blocks,...a.shell]){if(b.y>=L.floor+4.4)continue;const r=Math.hypot(b.w,b.d)/2+radius,co=Math.cos(b.yaw),si=Math.sin(b.yaw);for(let j=Math.max(0,Math.floor((b.z-r+L.halfZ)/step));j<=Math.min(nz-1,Math.ceil((b.z+r+L.halfZ)/step));j++)for(let i=Math.max(0,Math.floor((b.x-r+L.halfX)/step));i<=Math.min(nx-1,Math.ceil((b.x+r+L.halfX)/step));i++){const dx=i*step-L.halfX-b.x,dz=j*step-L.halfZ-b.z;if(Math.abs(dx*co-dz*si)<=b.w/2+radius&&Math.abs(dx*si+dz*co)<=b.d/2+radius)blocked[j*nx+i]=1;}}
 const at=(x,z)=>Math.round((z+L.halfZ)/step)*nx+Math.round((x+L.halfX)/step),seen=new Uint8Array(nx*nz),red=L.spawn('red',2),blue=L.spawn('blue',2),queue=[at(red.x,red.z)];seen[queue[0]]=1;
 for(let k=0;k<queue.length;k++){const n=queue[k],x=n%nx,z=Math.floor(n/nx);for(const [dx,dz]of [[-1,0],[1,0],[0,-1],[0,1]]){const xx=x+dx,zz=z+dz;if(xx<1||xx>=nx-1||zz<1||zz>=nz-1)continue;const next=zz*nx+xx;if(!blocked[next]&&!seen[next]){seen[next]=1;queue.push(next);}}}
 assert(seen[at(blue.x,blue.z)],'opposite base reachable');for(const room of a.zones)assert(seen[at(room.interior.x,room.interior.z)],room.name+' must be reachable');
 assert.equal(new Set(a.zones.map(z=>z.shape)).size,3);assert(a.zones.filter(z=>a.zones.some(q=>Math.abs(q.x-z.x)<1&&Math.abs(q.z+z.z)<1)).length<2);
 assert(a.passages.filter(p=>p.width>=8&&p.height>=4).length>=24);assert.equal(a.passages.filter(p=>p.height<3).length,2);
 assert(new Set(a.blocks.filter(b=>b.y===L.floor).map(b=>b.h.toFixed(2))).size>=8);assert(new Set(a.passages.filter(p=>p.name==='Wide passage').map(p=>p.width.toFixed(2))).size>=6);
});

test('Harbor freight never receives a storefront or NPC interior, and authored signs remain',()=>{
 const {W,texts}=world();assert(W.buildings.length>60);assert.equal(W.v22People.records.length,0);for(const b of W.buildings){assert(b.noAutoFacade);assert(!b.group.userData.v22Room);assert.equal(W.v22People.themeFor(b),null);}
 assert(!texts.some(t=>/ISLA MARKET|ISLA DINER|ISLA CLINIC|ISLA POLICE/.test(t)));assert(texts.includes('IRONHAVEN HARBOR'));assert(texts.includes('IRONHAVEN WAREHOUSE'));
});
test('all Harbor jumps have dry clear run-ups, decks and landing corridors',()=>{
 const {W}=world(),ramps=W.ramps.filter(r=>!r.harborBridge);assert.equal(ramps.length,7);
 for(const r of ramps)for(let along=-60;along<=r.d+95;along+=5)for(const across of [-r.w/2,0,r.w/2]){const p=W.rampPoint(r,across,along);assert(W.height(p.x,p.z)>7,JSON.stringify({r:r.id,along,across,p}));for(const b of W.buildings)assert(!W.circleOBB(p.x,p.z,2.4,b),'ramp '+r.id+' blocked by '+b.name);}
 for(const r of ramps){const c=W.vehicle;W.getCarSpec=()=>({id:'classic',size:1,mass:1,engine:1,grip:1,boostMax:53,boostLimit:53});W.resetVehicle(true);const p=W.rampPoint(r,0,-25);Object.assign(c,{x:p.x,y:8.2,z:p.z,yaw:r.yaw,vx:r.si*25,vz:r.co*25,vy:0,speed:25,grounded:true});let top=0;for(let i=0;i<800;i++){W.stepVehicle(1/120,{gas:1,brake:0,steer:0,boost:false},i/120);top=Math.max(top,c.y);if(W.rampLocal(r,c.x,c.z).along>r.d+10)break;}assert(top>8+r.rise*.8,'ramp '+r.id+' is driveable');}
});
test('container ascent, overhead route and descent have no stacks sticking through them',()=>{
 const {W}=world();for(const r of W.harbor.roads.filter(r=>/Container climb|Container rooftop|Freight skybridge|Rooftop descent/.test(r.name)))for(const p of r.samples){for(const b of W.buildings)if(b.y<p.y+5&&b.y+b.h>p.y-.5)assert(!W.circleOBB(p.x,p.z,3,b),r.name+' intersects '+b.name);}
});
test('save toggle uses a bookmark in both states and keeps approval stars',async()=>{
 const source=fs.readFileSync(path.join(root,'community-ui.js'),'utf8'),fragment=source.match(/const bookmark=saved=>[\s\S]*?;\r?\n/)[0],ctx={};vm.createContext(ctx);vm.runInContext(fragment+';globalThis.draw=bookmark;',ctx);for(const value of [false,true]){const html=ctx.draw(value);assert(html.includes('<svg'));assert(!/[★☆⭐]/.test(html));assert(html.includes(value?'Saved':'Save map'));}assert(source.includes('⭐×'));assert(source.includes('★ APPROVED'));
 const start=source.indexOf("document.getElementById('cSaveMap').onclick="),end=source.indexOf(";document.getElementById('cPlay')",start),assignment=source.slice(start,end),button={disabled:false,setAttribute(k,v){this[k]=v;}};let pending,requests=0;
 const fixture={document:{getElementById:()=>button},id:'map',m:{saved:false},bookmark:ctx.draw,C:{api:async()=>{requests++;return new Promise(resolve=>pending=resolve);},toast(){}}};vm.createContext(fixture);vm.runInContext(assignment,fixture);const first=button.onclick();await button.onclick();assert.equal(requests,1);pending({saved:true});await first;assert(button.innerHTML.includes('<svg'));assert.equal(button['aria-pressed'],'true');assert.equal(button.disabled,false);
});

const globalThisSmall=L.forSize('small');
test('Small arena keeps both bases and every cover bay reachable by full-size cars',()=>{const L=globalThisSmall;
 const a=L.layout(),step=2,nx=Math.ceil(L.halfX*2/step)+1,nz=Math.ceil(L.halfZ*2/step)+1,blocked=new Uint8Array(nx*nz),radius=2.8;
 for(const b of [...a.blocks,...a.shell]){if(b.y>=L.floor+4.4)continue;const r=Math.hypot(b.w,b.d)/2+radius,co=Math.cos(b.yaw),si=Math.sin(b.yaw);for(let j=Math.max(0,Math.floor((b.z-r+L.halfZ)/step));j<=Math.min(nz-1,Math.ceil((b.z+r+L.halfZ)/step));j++)for(let i=Math.max(0,Math.floor((b.x-r+L.halfX)/step));i<=Math.min(nx-1,Math.ceil((b.x+r+L.halfX)/step));i++){const dx=i*step-L.halfX-b.x,dz=j*step-L.halfZ-b.z;if(Math.abs(dx*co-dz*si)<=b.w/2+radius&&Math.abs(dx*si+dz*co)<=b.d/2+radius)blocked[j*nx+i]=1;}}
 const at=(x,z)=>Math.round((z+L.halfZ)/step)*nx+Math.round((x+L.halfX)/step),seen=new Uint8Array(nx*nz),red=L.spawn('red',2),blue=L.spawn('blue',2),queue=[at(red.x,red.z)];seen[queue[0]]=1;
 for(let k=0;k<queue.length;k++){const n=queue[k],x=n%nx,z=Math.floor(n/nx);for(const [dx,dz]of [[-1,0],[1,0],[0,-1],[0,1]]){const xx=x+dx,zz=z+dz;if(xx<1||xx>=nx-1||zz<1||zz>=nz-1)continue;const next=zz*nx+xx;if(!blocked[next]&&!seen[next]){seen[next]=1;queue.push(next);}}}
 assert(seen[at(blue.x,blue.z)],'opposite base reachable');for(const room of a.zones)assert(seen[at(room.interior.x,room.interior.z)],room.name+' must be reachable');
 assert.equal(new Set(a.zones.map(z=>z.shape)).size,3);assert(a.zones.filter(z=>a.zones.some(q=>Math.abs(q.x-z.x)<1&&Math.abs(q.z+z.z)<1)).length<2);
 assert.equal(a.passages.filter(p=>p.height<3).length,2);
 assert(new Set(a.blocks.filter(b=>b.y===L.floor).map(b=>b.h.toFixed(2))).size>=8);assert(new Set(a.passages.filter(p=>p.name==='Wide passage').map(p=>p.width.toFixed(2))).size>=6);
});

