const {test,before}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const root=fs.existsSync(path.join(__dirname,'worker.js'))?__dirname:path.resolve(__dirname,'..');let W,data;
before(()=>{const world=require(path.join(root,'scripts/source-world.cjs'))('playplace',true);W=world.W;data=world.playground;});
test('all 32 Playplace global starts are on open entrance floor, clear of maze, lanes and obstacles',()=>{
 const server=JSON.parse(fs.readFileSync(path.join(root,'src/world-data.json'))).maps.playplace;assert.equal(server.spawns.length,32);assert.equal(new Set(server.spawns.map(s=>s.x+','+s.z)).size,32);
 for(const p of server.spawns){assert(p.z>350&&p.z<490&&p.x>-65&&p.x<0);assert(Math.abs(W.height(p.x,p.z)+.12-p.y)<.01);assert(Math.abs(p.x)<W.playplace.halfX-8&&Math.abs(p.z)<W.playplace.halfZ-8);for(const b of data.colliders){if(b.y>p.y+6||b.y+(b.h||0)<p.y)continue;const co=Math.cos(b.yaw||0),si=Math.sin(b.yaw||0),dx=p.x-b.x,dz=p.z-b.z;assert(!(Math.abs(dx*co-dz*si)<b.w/2+4&&Math.abs(dx*si+dz*co)<b.d/2+4),'spawn intersects '+b.kind);}for(const ramp of W.ramps)assert(Math.hypot(p.x-ramp.x,p.z-ramp.z)>30);}
});
test('conveyor reaches full deck height before the landing edge, with identical carrying and rendered heights',()=>{
 const belt=W.playplace.attractions.belts[0],road=W.playplace.roads.find(r=>r.name==='CONVEYOR 1'),landing=W.playplace.roads.find(r=>r.name==='Water park landing');assert.equal(belt.topFlat,14);
 const last=road.samples.at(-1);assert.equal(last.y,landing.samples[0].y);for(const s of road.samples.filter(p=>p.z<=-287))assert.equal(s.y,last.y);
 for(const s of road.samples){const c={x:s.x,z:s.z,y:s.y+.12,vx:0,vz:-3,vy:0};W.playplace.attractions.carry(c,1/60);assert.equal(c.surface,'CONVEYOR');}
 assert(road.samples.some(s=>s.z>-294&&s.y===landing.samples[0].y),'level approach precedes landing collision edge');
});
test('starter car drives from the uphill conveyor onto the slide landing without jumping',()=>{
 W.colliders=data.colliders;W.buildCollisionIndex();W.garage.selected='classic';W.resetVehicle(true);const c=W.vehicle;Object.assign(c,{x:270,z:-162,y:12.12,yaw:Math.PI,vx:0,vy:0,vz:0,speed:0,grounded:true,roadFrame:null,waterMode:'dry'});
 for(let i=0;i<120*45&&c.z>-307;i++)W.stepVehicle(1/120,{gas:.18,brake:0,handbrake:false,steer:0,boost:false},i/120);
 assert(c.z<-301,'car reached landing, final z='+c.z);assert(c.y>36.5&&c.y<39,'car stayed on top of landing, y='+c.y);assert(Math.abs(c.x-270)<5);
});
