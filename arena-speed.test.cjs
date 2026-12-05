const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=fs.existsSync(path.join(__dirname,'physics.js'))?__dirname:path.resolve(__dirname,'../public'),T=require(path.join(root,'three.min.js'));
function game(id='f1',level=1,mode='ground',random=0,arena=false){
 const storage={getItem:()=>null,setItem(){}},ctx=vm.createContext({THREE:T,console,document:{},localStorage:storage});ctx.window=ctx;
 for(const n of ['v22-shared','world','physics','player-rules','garage','maker-core','maker-driving','laser-shared'])vm.runInContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),ctx,{filename:n});
 vm.runInContext('Math.random=()=>'+random,ctx);const W=ctx.Isla,base=ctx.IslaV22.spec(W.carModels.find(m=>m.id===id),level),s=arena?ctx.IslaLaser.carSpec(base):base;W.getCarSpec=()=>s;W.height=W.driveHeight=()=>mode==='water'?-4:1;W.slope=()=>({x:0,z:0});const road={surface:'asphalt',samples:[{x:0,z:-1},{x:0,z:0},{x:0,z:1}]};W.nearestRoad=(x,z)=>({d:0,p:{x,z,width:12,index:1,road}});W.buildCollisionIndex();W.resetVehicle(true);
 const c=W.vehicle;Object.assign(c,{x:0,z:0,y:mode==='air'?1000:mode==='maker'?10.28:mode==='water'?.1:1.12,yaw:0,vx:0,vz:mode==='water'?200/3.6:0,vy:0});
 if(mode==='maker')W.installMakerDriving([{width:20,surface:'asphalt',samples:Array.from({length:151},(_,i)=>({x:0,y:10,z:i*20-100}))}],()=>1);
 let clock=0;const step=(dt,input={gas:1,boost:true})=>{clock+=dt;const controls={gas:0,brake:0,steer:0,handbrake:false,boost:false,...input};if(mode==='maker')assert(W.stepMakerRoad(dt,controls,clock));else W.stepVehicle(dt,controls,clock);return Math.hypot(c.vx,c.vz);};
 return {W,c,s,step};
}

test('Arena doubles ground speed and acceleration without changing nitro length at all upgrades',()=>{for(const id of ['classic','truck','micro','vespera','f1','beast'])for(const level of [1,2,3])for(const boost of [false,true]){const a=game(id,level,'ground',0,false),b=game(id,level,'ground',0,true);for(let n=0;n<480;n++){const va=a.step(1/120,{gas:1,boost}),vb=b.step(1/120,{gas:1,boost});assert(Math.abs(vb-va*2)<.01,JSON.stringify({id,level,boost,n,va,vb}));assert.equal(b.c.nitroTime,a.c.nitroTime);assert.equal(b.c.nitroCharge,a.c.nitroCharge);}assert.equal(b.s.boostLimit,a.s.boostLimit*2);}});
test('Arena F1 still reaches top speed smoothly within one burst',()=>{for(const level of [1,2,3]){const f=game('f1',level,'ground',0,true);let previous=0;for(let n=0;n<600;n++){const speed=f.step(1/120);assert(speed<=f.s.boostLimit+.001);assert((speed-previous)*120<=f.s.boostLimit/(4.5+.25*(level-1))+.001);previous=speed;}assert(previous>=f.s.boostLimit*.99);}});
