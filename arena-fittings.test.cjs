'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=fs.existsSync(path.join(__dirname,'world.js'))?__dirname:path.resolve(__dirname,'../public'),T=require(path.join(root,'three.min.js')),L=require(path.join(root,'laser-shared.js'));
function actualCars(){const paint=new Proxy({measureText:s=>({width:String(s).length*20}),createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)}),ctx={THREE:T,console,document:{createElement:()=>({getContext:()=>paint})}};ctx.window=ctx;vm.createContext(ctx);for(const n of ['v22-shared','v20-rules','world','garage','cars-v19','player-rules','utility-cars','cars-v20','v22-car-assets','v24-car-assets','v25-car-assets'])vm.runInContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),ctx,{filename:n});ctx.Isla.scene=new T.Scene();return ctx;}
test('all 75 car and upgrade variants have four compact sensors touching real bodywork and a supported roof tagger',()=>{
 const ctx=actualCars(),W=ctx.Isla;let variants=0;
 for(const base of W.carModels)for(let level=1;level<=3;level++){
  const normal=ctx.IslaV22.spec(base,level),spec=L.carSpec(normal),car=W.makeCar(spec,true),fit=L.fittings(spec);car.root.updateMatrixWorld(true);assert.equal(spec.size,(normal.size||1)*2);assert.equal(car.size,spec.size);assert.equal(car.root.scale.x,spec.size);assert.equal(L.carSpec(spec),spec,'no double scaling');assert.equal(fit.pads.length,4);
  const meshes=[];car.body.traverse(o=>{if(!o.isMesh)return;let shown=true;for(let a=o;a&&a!==car.root;a=a.parent)if(!a.visible||a===car.nitro.group)shown=false;if(shown)meshes.push(o);});
  for(const pad of fit.pads){assert(pad.w<=.45&&pad.h<=.25&&pad.d<=.06);const n=new T.Vector3(pad.axes.z.x,pad.axes.z.y,pad.axes.z.z).normalize(),center=new T.Vector3(pad.x,pad.y,pad.z).multiplyScalar(spec.size),ray=new T.Raycaster(center.clone().addScaledVector(n,.30*spec.size),n.clone().negate(),0,spec.size),hit=ray.intersectObjects(meshes,false)[0];assert(hit,base.id+' level '+level+' '+pad.face);assert(hit.distance/spec.size>=.305&&hit.distance/spec.size<=.375,JSON.stringify({id:base.id,level,face:pad.face,d:hit.distance/spec.size}));}
  const point=new T.Vector3(fit.gun.x,fit.gun.y+1,fit.gun.z).multiplyScalar(spec.size),hit=new T.Raycaster(point,new T.Vector3(0,-1,0),0,3*spec.size).intersectObjects(meshes,false)[0];assert(hit);assert(Math.abs(hit.distance/spec.size-1.17)<.003,base.id+' tagger base touches roof');W.scene.remove(car.root);variants++;
 }
 assert.equal(variants,75);
});
test('Arena uses double-size collision capsules, while ordinary cars keep their original size',()=>{
 const collide=require(path.join(root,'player-collisions.js'));const a={x:0,y:12,z:0,yaw:0,vx:10,vz:0,grounded:true},b={...a,x:3,vx:0};assert.equal(collide.collide(a,b,a,b,{size:1,mass:1},{size:1,mass:1}),null);assert(collide.collide(a,b,a,b,L.carSpec({size:1,mass:1}),L.carSpec({size:1,mass:1})));
});
test('every starting slot keeps double-size vehicles inside the room without overlapping',()=>{
 const slots=Array.from({length:30},(_,i)=>L.spawn('red',i));for(const a of slots){assert(Math.abs(a.x)+8<L.halfX);assert(Math.abs(a.z)+8<L.halfZ);}for(let i=0;i<slots.length;i++)for(let j=i+1;j<slots.length;j++)assert(Math.hypot(slots[i].x-slots[j].x,slots[i].z-slots[j].z)>17);
});
