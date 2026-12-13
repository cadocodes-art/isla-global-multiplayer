const {test}=require('node:test'),assert=require('node:assert/strict'),M=require('../public/maker-core.js');
test('all templates and sizes round-trip with one starting diamond',()=>{for(const template of M.templates)for(const size of M.sizes){const m=M.validate(M.fresh(template,size));assert.equal(m.objects.length,1);assert.equal(m.size,size);assert.equal(m.template,template);}assert.throws(()=>M.validate({...M.fresh(),objects:[]}));assert.throws(()=>M.validate({...M.fresh(),objects:[...M.fresh().objects,{id:'bad',type:'script',x:0,z:0}]}));});
test('terrain is smooth, bounded, and raises seabed into land',()=>{let m=M.fresh('ocean');m.terrain.push({x:0,z:0,height:80,radius:80});const h=M.field(m);assert.equal(h(0,0),80);assert.equal(h(81,0),-18);assert(h(40,0)>-18&&h(40,0)<80);assert(Math.abs(h(79.9,0)-h(80.1,0))<.01);m.objects[0].scale=8.01;assert.throws(()=>M.validate(m));});
test('connected road pieces carry traffic along their network',()=>{const m=M.fresh('grass');for(let z=-40;z<=40;z+=20)m.objects.push({id:'r'+z,type:'straight',x:0,z,y:0,rotation:0,scale:1});m.objects.push({id:'car',type:'car',x:1,z:0,y:0,rotation:0,scale:1});const p=M.trafficPaths(M.validate(m));assert.equal(p.length,1);assert(p[0].points.length>100);assert(p[0].points.every(v=>v.x===0&&Math.abs(v.z)<=50));const d=M.worldData(m);assert.equal(d.traffic.length,1);assert.equal(d.spawns.length,32);assert(d.routes[0].length>0);});
test('map limits reject corrupt objects, excessive cars, and out-of-bounds paint',()=>{const m=M.fresh();m.paint['9000,0']='snow';assert.throws(()=>M.validate(m));m.paint={};m.objects.push({id:'nan',type:'rock',x:NaN,z:0,y:0,rotation:0,scale:1});assert.throws(()=>M.validate(m));const c=M.fresh();for(let i=0;i<65;i++)c.objects.push({id:String(i),type:'car',x:0,z:0,y:0,rotation:0,scale:1});assert.throws(()=>M.validate(c));});

test('V2.7 one-tile paint agrees with square coordinates and can repaint at capacity',()=>{
 const m=M.fresh(),paint={mode:'paint',texture:'sand',radius:.5};
 M.stamp(m,paint,15.8,17.8);assert.equal(m.paint['15,17'],'sand');
 M.stamp(m,paint,-.2,-2.4);assert.equal(m.paint['-1,-3'],'sand');
 for(let i=0;i<11998;i++)m.paint[(i%120+100)+','+Math.floor(i/120)]='stone';
 assert.equal(Object.keys(m.paint).length,12000);
 M.stamp(m,{...paint,texture:'grass'},15.7,17.3);assert.equal(m.paint['15,17'],'grass');
 assert.throws(()=>M.stamp(m,paint,6,6),/12,000/);M.validate(m);
});
test('V2.7 no empty set-land edits, layered paint preserves elevation and fluid',()=>{
 const m=M.fresh(),b={mode:'land',strength:4,radius:12,soft:.45};
 M.stamp(m,b,0,0);assert.equal(m.terrain.length,0);
 M.stamp(m,{...b,mode:'lava'},0,0);M.stamp(m,{...b,mode:'paint',texture:'sand'},0,0);
 const h=M.field(M.validate(m));assert.equal(h.material(0,0),'sand');assert.equal(h(0,0),-4);assert.equal(h.fluid(0,0),'lava');
});
test('V2.7 relative steps preserve a fractional starting position',()=>{
 const S=require('../public/maker-selection.js'),origin={x:7.125,z:-4.625},dest={x:8.618,z:-3.113,y:4};
 for(const [step,x,z] of [[1,8.125,-2.625],[.25,8.625,-3.125],[.01,8.615,-3.115]]){
   const pt=S.duplicatePoint(origin,dest,step,()=>4);
   assert(Math.abs(x-pt.x)<1e-6&&Math.abs(z-pt.z)<1e-6)
 }
});
