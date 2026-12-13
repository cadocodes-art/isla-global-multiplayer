
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),M=require(path.join(root,'public/maker-core.js')),V=require(path.join(root,'public/v24-shared.js'));
const obj=(id,type='cube',extra={})=>({id:String(id),type,x:0,z:0,rotation:0,scale:1,y:0,...extra});
test('legacy positions and new gravity use separate state, lock survives saving',()=>{
 const map=M.fresh();map.objects.push(obj(1,'cube',{y:25}),obj(2,'sphere',{x:55,y:20,locked:false}),obj(3,'cube',{x:85,locked:false,sy:2,sx:3}));
 const m=M.validate(map),d=M.dynamics(m,M.field(m));assert.equal(d.bodies[0].fixed,true);
 for(let i=0;i<160;i++)d.step(1/60,[]);
 assert.equal(d.bodies[0].y,29);assert.equal(d.bodies[1].y,4);assert.equal(m.objects[2].y,20);assert(d.bodies[2].mass>d.bodies[1].mass);
 d.step(1/60,[{state:{x:52,z:0,y:4,yaw:0,vx:45,vz:0},spec:{size:1}}]);d.step(1/60,[]);assert(d.bodies[1].x>55);
 const replica=M.dynamics(m,M.field(m));replica.apply(d.snapshot(true));assert.equal(replica.bodies[1].x,d.bodies[1].x)
});
test('water, lava, raising an island, paint and slope alignment survive round trip',()=>{
 let m=M.fresh('ocean'),brush={mode:'land',strength:6,radius:16,soft:.5};
 M.stamp(m,brush,0,0);M.stamp(m,{...brush,mode:'lava'},60,0);M.stamp(m,{...brush,mode:'paint',texture:'dirt'},0,0);
 m.objects.push(obj(5,'wall',{x:12,align:true}));m=M.validate(m);const h=M.field(m);assert.equal(h(0,0),6);assert.equal(h.material(0,0),'dirt');assert.equal(h.fluid(0,0),null);assert(h.lava(60,0));assert.equal(h.fluid(120,0),'water');assert(m.objects[1].roll!==0);
 M.stamp(m,{...brush,mode:'water'},60,0);assert.equal(M.field(m).fluid(60,0),'water');
});
test('the center of a loop and the inside of a cup are open',()=>{
 const map=M.fresh();map.objects.push(obj(1,'cup'),obj(2,'ring',{x:45}));const d=M.dynamics(map,M.field(map)),c={x:45,z:0,y:11,yaw:0,vx:0,vz:45};
 d.collide(c,{size:1},false);assert.equal(c.z,0);assert.equal(d.support({x:0,z:0,y:4.9,vy:0}).y,4.75)
});
test('unlocked cars must be on a road, old traffic can use a route, locked cars can float',()=>{
 const m=M.fresh();m.objects.push(obj(1,'car',{locked:false,y:8}));assert.throws(()=>M.validate(m),/road/);
 m.objects.push(obj(2,'straight',{y:8,locked:true}));assert(M.validate(m));m.objects[1].y=25;m.objects[1].locked=true;assert(M.validate(m));assert.equal(M.trafficPaths(m).length,0)
});
test('5,000 objects including the diamond and editable polygon faces',()=>{
 const m=M.fresh();for(let i=1;i<5000;i++)m.objects.push(obj(i,'polygon',{sides:8,rows:7,locked:false}));
 const v=M.validate(m);assert.equal(v.objects[1].rows,7);assert.equal(v.objects[1].sides,8);assert.equal(v.objects.length,5000);m.objects.push(obj(5000));assert.throws(()=>M.validate(m),/5,000/)
});
test('Inferno uses heat and leaves no trail across lava but forges on water',()=>{
 const s=V.stoneField(),car={x:0,y:0,z:0},spec={inferno:true,heatDuration:20,heatRecharge:10};
 for(let i=0;i<200;i++){car.x+=.5;s.forge(car,spec,.1,0,()=>-6,'hot',true,true)}
 assert.equal(s.patches.length,0);assert(Math.abs(s.drivers.get('hot').used-20)<.001);
 s.forge(car,spec,.1,0,()=>-6,'wet',true,false);assert(s.patches.length>0)
});
