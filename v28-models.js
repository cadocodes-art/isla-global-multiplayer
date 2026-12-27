/* ISLA 2.2: shared economy, upgrade specifications and deterministic collectibles. */
(function(root){'use strict';
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const prices={boing:740000,droner:790000,nostalgia:600000,classic:20000,rally:60000,gt:160000,truck:20000,solstice:360000,moonlight:500000,nuker:550000,plane:660000,firetruck:270000,stick:630000,beast:640000,waterskidder:560000,micro:400000,vespera:680000,cruiser:80000,launcher:580000,ultra:780000,hover:510000,flappy:705000,inferno:800000,grappler:750000,f1:900000,secondchance:600000,rebound:700000,transfer:725000};
 const catalog={};
 function add(id,c2,c3,n2,n3,p2,p3,d2,d3){catalog[id]={2:{cost:Math.ceil(c2*1.25),name:n2,params:p2,description:d2},3:{cost:Math.ceil(c3*1.25),name:n3,params:{...p2,...p3},description:d3}};}
 add('boing',250,525,'High Bounce','Rubber Grip',{gripFactor:1.12},{airSteer:.55},'More grip at landing.','Stronger midair steering.');
 add('droner',260,540,'Long Flight','Flight Control',{droneCapacity:10},{droneCapacity:13,airSteer:.62},'Longer fan charge.','Longer charge and steering.');
 add('nostalgia',100,250,'Road Ready','Street Original',{landingStability:.6,brakeFactor:1.35},{landingStability:.8,brakeFactor:1.5},'Stronger brakes and smoother landings.','Improved stability and braking.');
 add('classic',100,250,'Road Ready','Street Original',{"landingStability":0.6,"brakeFactor":1.35,"driftRecharge":0.08},{"landingStability":0.8,"brakeFactor":1.5,"driftRecharge":0.12},"Strong landing stabilization, 35% stronger brakes and nitro recharge while drifting.","Even stronger stabilization, 50% stronger brakes and faster drift recharge.");
 add('rally',125,300,'Trail Scout','Summit Rally',{"airSteer":0.4,"offroadFactor":1.35,"rampLift":2},{"airSteer":0.6,"offroadFactor":1.65,"rampLift":5},"Responsive air steering, 35% better off-road tires and extra ramp lift.","65% better off-road tires, stronger air steering and big ramp launches.");
 add('gt',150,350,'Drift Edition','Exit Boost',{"driftSteer":1.35,"steerResponse":1.3,"driftRecovery":2.8,"driftExitBoost":3},{"driftSteer":1.5,"steerResponse":1.45,"driftRecovery":3.5,"driftExitBoost":6},"Sharper drifts and a 3 m/s exit boost after a two-second drift; six-second cooldown.","Stronger drift control and a 6 m/s drift-exit boost; six-second cooldown.");
 add('truck',140,325,'Reinforced','Heavy Hauler',{"ramFactor":1.8,"massFactor":1.15},{"ramFactor":2.4,"massFactor":1.3,"impactPulse":10,"pulseRadius":9},"Reinforced bumper delivers 80% stronger ramming and a heavier chassis.","140% stronger ramming; hard impacts shove traffic and props within nine meters.");
 add('solstice',180,400,'Aero R','Endurance R',{"airBrake":1.4,"gripFactor":1.2,"nitroMin":8,"nitroMax":10,"nitroRecharge":5},{"airBrake":1.8,"nitroMin":10,"nitroMax":12,"nitroRecharge":4,"gripFactor":1.35},"Strong air brakes, extra grip and 8–10-second nitro with a five-second refill.","10–12-second nitro with a four-second refill, stronger brakes and more grip.");
 add('moonlight',195,425,'Night Dash','Shadow Z',{"airDash":9,"gripFactor":1.18},{"airDash":14,"sizeOverride":0.7,"nitroRecharge":4,"landingStability":0.7},"One powerful 9 m/s forward dash per flight. Press F / DASH.","A 14 m/s dash, smaller body, stabilized landings and four-second nitro refill.");
 add('nuker',225,400,'Triple Battery','Target Lock',{"nukeCooldown":6,"cannons":3,"sizeFactor":1.15,"massFactor":1.2},{"nukeCooldown":5,"autoAim":true,"aimRange":110,"manualNukes":true,"massFactor":1.35},"Three forward cannons fire every six seconds; 15% larger, heavier body.","Auto-target cars and buildings up to 110 meters ahead. Optional manual fire retains its five-second cooldown.");
 add('plane',230,500,'Flight Control','Sky Lifter',{"airBrake":1.3,"airSteer":0.6,"descentLimit":4.5},{"airBrake":1.6,"airSteer":0.8,"descentLimit":3.5,"airLift":9},"Strong air brakes, responsive steering and slower descent.","An upward lift of 9 m/s per flight, sharp air steering and a gentler glide. F / LIFT.");
 add('firetruck',160,375,'High Pressure','Rescue Monitor',{"hoseRange":32,"hosePush":3.5},{"hoseRange":42,"hosePush":5,"roofHose":true},"32-meter high-pressure water jets shove traffic and loose balls.","42-meter jets with stronger push; adds a front roof hose that aims with steering.");
 add('stick',210,450,'Grip Climber','Wall Crawler',{"climbFactor":1.65,"wallHold":true},{"climbFactor":2.2,"wallTraverse":7},"Climb 65% faster and hold position with the brake.","Climb 120% faster and steer sideways along walls at 7 m/s.");
 add('beast',220,450,'Rock Crusher','Groundbreaker',{"massFactor":1.15,"offroadFactor":1.35,"rockCrusher":true},{"massFactor":1.3,"offroadFactor":1.55,"impactPulse":14,"pulseRadius":10},"Front plow tosses rocks; heavier chassis and 35% stronger off-road grip.","Hard impacts shove traffic and props within ten meters; even tougher off-road handling.");
 add('waterskidder',200,425,'Hydro Rudder','Harbor Turn',{"waterSteer":1.9,"waterGrip":1.6,"waterBrake":1.5},{"waterSteer":2.3,"waterGrip":1.9,"waterBrake":1.8,"waterPivot":0.8,"waterBurst":true,"waterBurstDuration":2.5,"waterBurstAcceleration":18,"waterBurstCooldown":8},"Much sharper water steering, grip and braking. Water limit remains 30 seconds.","Strong low-speed turning; F / SURGE gives a 2.5-second boost with an eight-second cooldown.");
 add('micro',180,400,'Pocket Hopper','Nano',{"hop":7,"hopCooldown":4,"gripFactor":1.2},{"sizeOverride":0.34,"hop":9.5,"hopCooldown":3,"gripFactor":1.4},"F / HOP launches a 7 m/s jump; four-second cooldown and extra grip.","Smaller body, a 9.5 m/s hop every three seconds and much stronger grip.");
 add('vespera',230,475,'Slipstream','Velocity',{"slipstream":true,"slipstreamPower":0.9,"gripFactor":1.25},{"slipstreamPower":1.4,"slipstreamRecharge":0.12,"nitroMin":10,"nitroMax":12,"gripFactor":1.45},"Following a moving car closely gives much stronger acceleration and improved grip.","Stronger slipstream acceleration recharges nitro; 10–12-second bursts and extra grip.");
 add('cruiser',120,280,'Touring','Grand Touring',{"cruise":140,"gripFactor":1.2},{"cruise":185,"adaptiveCruise":true,"nitroRecharge":4,"gripFactor":1.35},"F / CRUISE holds up to 140 km/h; extra road grip. Brake cancels.","Cruise up to 185 km/h, slow for traffic ahead and refill nitro in four seconds.");
 add('launcher',210,450,'Wide Scoop','Sky Scoop',{"launchMinimum":30.555555555555554,"treeMinimum":45.833333333333336,"scoopRadius":1.5,"throwFactor":0.62,"throwCap":52},{"launchMinimum":25.0,"treeMinimum":38.888888888888886,"throwFactor":0.8,"throwCap":64,"treeChance":1},"Wide scoop and stronger throws; launch cars/rocks at 110 km/h and trees at 165.","Huge throws; launch cars/rocks at 90 km/h and trees at 140, with reliable tree uprooting.");
 add('ultra',275,575,'Vector Jets','Long Burn',{"rocketSteer":0.46,"rocketDuration":10,"rocketCooldownMin":20,"rocketCooldownMax":23},{"rocketSteer":0.58,"rocketDuration":12,"rocketCooldownMin":15,"rocketCooldownMax":18},"Ten-second rocket burst, sharper steering and a 20–23-second cooldown.","Twelve-second rocket burst, strong steering and a 15–18-second cooldown.");
 add('hover',200,425,'Rotor Control','Lift Pulse',{"airSteer":0.4,"descentLimit":7,"gripFactor":1.25,"offroadFactor":1.3},{"airSteer":0.6,"descentLimit":5,"hop":13.856406460551018,"hopCooldown":0,"gripFactor":1.4,"offroadFactor":1.5},"Strong air steering, slower descent and improved grip on and off the road.","F / HOP jumps three times as high. Hop again as soon as you land; no midair hops.");
 add('flappy',240,500,'Seraph','Archangel',{"flaps":30,"flapImpulse":4.2,"flapCap":12,"airSteer":0.45},{"flaps":40,"flapImpulse":5.2,"flapCap":15,"airSteer":0.65,"airBrake":1.3},"30 flaps per takeoff, stronger lift and responsive air steering.","40 powerful flaps, stronger air control and wing air brakes.");
 add('inferno',260,540,'Magma Core','Supernova',{heatDuration:25,heatRecharge:10},{heatDuration:30,heatRecharge:8},'25 seconds of heat over water, 378 km/h nitro and a ten-second land recharge.','30 seconds of heat, 453 km/h nitro and an eight-second land recharge.');
 add('grappler',250,520,'Longline','Sky Anchor',{grappleRange:105,grapplePull:36},{grappleRange:140,grapplePull:45,airSteer:.6},'Longer 105-meter reach and a stronger winch. Tap F / GRAPPLE to latch or release.','140-meter reach, a powerful winch and improved steering in the air.');
 add('f1',300,650,'Grand Prix','Pole Position',{gripFactor:1.2,brakeFactor:1.35},{gripFactor:1.4,brakeFactor:1.6,landingStability:.8},'688 km/h nitro, stronger brakes and racing grip.','825 km/h nitro, powerful brakes and stable landings.');
 add('secondchance',260,540,'Time Keeper','Perfect Recall',{rewindCooldown:22,gripFactor:1.15},{rewindCooldown:18,gripFactor:1.3,landingStability:.8},'Five-second rewind, 22-second cooldown and improved grip. Tap again to stop anywhere in the rewind.','Five-second rewind with an 18-second cooldown, stronger grip and stable landings. Rewards and ability timers never rewind.');
 add('rebound',270,560,'Elastic','Super Spring',{bounceRetention:.94,bounceCharge:1.34,gripFactor:1.15},{bounceRetention:.98,bounceCharge:1.48,bounceCooldown:6,gripFactor:1.3},'Preserve 94% of impact speed. F / CHARGE primes a powerful spring bounce on your next wall hit.','Preserve 98% of impact speed, a stronger charged bounce and a six-second charge cooldown.');
 add('transfer',275,580,'Wayfinder','Far Horizon',{teleportCooldown:10,gripFactor:1.2,brakeFactor:1.3},{teleportCooldown:6,gripFactor:1.4,brakeFactor:1.5,landingStability:.8},'364 km/h nitro, improved grip and stronger brakes. 10-second teleport cooldown.','437 km/h nitro, strong grip, brakes and landing stability. 6-second teleport cooldown.');
 const extraCars=[{"id":"boing","name":"Boing","price":740000,"color":"#f99d55","style":"rally","engine":2.55,"grip":1.25,"offroad":1.18,"boostMax":90,"thrust":32,"boostKph":304,"boostLimit":84.44444444444444,"boing":true,"description":"Bounces to 60% of the fall height. Tap F to retract or extend the rubber tires."},{"id":"droner","name":"Droner","price":790000,"color":"#6bc4d7","style":"gt","engine":2.42,"grip":1.2,"offroad":1.03,"boostMax":88,"thrust":30,"boostKph":298,"boostLimit":82.77777777777777,"droner":true,"description":"Hold F to fly on four corner fans. Release to drop and recharge."},{"id":"nostalgia","name":"Nostalgia Car","price":600000,"color":"#9a3227","style":"classic","engine":1,"grip":1,"offroad":1,"boostMax":53,"thrust":8,"boostKph":187,"nostalgia":true,"description":"Bahía Classic handling with the original chain timer. Uses the new jump rules."},
 {id:'secondchance',name:'Second Chance',price:600000,color:'#53c6e8',style:'hyper',engine:2.2,grip:1.32,offroad:1.05,boostMax:86,thrust:30,boostKph:284,boostLimit:284/3.6,rewind:true,rewindCooldown:25,description:'F / REWIND retraces up to five seconds of your own driving. Tap again to stop early. The world, rewards and cooldowns keep moving forward.'},
 {id:'rebound',name:'Rebound',price:700000,color:'#f6a345',style:'rally',engine:2.35,grip:1.38,offroad:1.18,boostMax:91,thrust:32,boostKph:298,boostLimit:298/3.6,rebound:true,bounceRetention:.90,bounceCharge:1.22,bounceCooldown:8,description:'Spring-loaded bumpers turn wall impacts into controlled ricochets. Press F / CHARGE to prime a stronger bounce for your next collision.'},
 {id:'transfer',name:'Transfer',price:725000,color:'#a18bff',style:'hyper',engine:2.25,grip:1.34,offroad:1.08,boostMax:88,thrust:31,boostKph:291,boostLimit:291/3.6,transfer:true,teleportCooldown:15,description:'Tap the minimap or F / TRANSFER to choose a destination. Land safely on solid ground or a building roof. No water. 15-second cooldown.'},
 {id:'inferno',name:'Inferno',price:800000,color:'#ff4c13',style:'hyper',engine:2.6,grip:1.4,offroad:1.2,boostMax:94,thrust:34,boostKph:302,boostLimit:302/3.6,inferno:true,heatDuration:20,heatRecharge:12,waterSteer:1.8,waterGrip:1.5,description:'Skim water or lava for 20 seconds. Stone lasts 30 seconds on water. Recharge on land.'},
 {id:'grappler',name:'Grappler',price:750000,color:'#27aaa2',style:'hyper',engine:2.2,grip:1.35,offroad:1.1,boostMax:87,thrust:30,boostKph:279,boostLimit:279/3.6,grappler:true,grappleRange:75,grapplePull:28,description:'Tap F or GRAPPLE to hook the nearest building in any direction. Orbit upright and slowly descend. Left/right changes direction; brake slows the orbit. Release for an extra-fast launch. Ten-second grapple limit and a five-second cooldown after every release. Re-hook in midair without gaining height.'},
 {id:'f1',name:'F1',price:900000,color:'#e53436',style:'f1',size:1.05,engine:5,grip:1.9,offroad:.85,boostMax:165,thrust:140,boostKph:550,boostLimit:550/3.6,brakeFactor:1.2,description:'Open wheels, a low cockpit and broad racing wings. 550 km/h nitro at level 1.'}
 ];
 const flappy={id:'flappy',name:'Flapper Car',price:705000,color:'#e9e4ff',style:'hyper',size:1,engine:1.9,grip:1.2,offroad:1,boostMax:79,thrust:24,boostKph:268,boostLimit:268/3.6,flappy:true,flaps:20,flapImpulse:3.2,flapCap:9,description:'Angel wings and 20 midair flaps. Each flap gives a little upward jump. Press F or FLAP.'};
 function level(v){return Number.isInteger(v)&&v>=1&&v<=3?v:1;}
 function spec(base,l=1){if(!base)return null;l=level(l);const p=catalog[base.id]?.[l]?.params||{},f=l===2?1.25:l===3?1.5:1,m={...base,...p,upgradeLevel:l,upgradeName:catalog[base.id]?.[l]?.name||'Original',price:prices[base.id]??base.price};
  m.boostKph=Math.round(base.boostKph*f);m.boostMax=base.boostMax*f;m.boostLimit=m.boostKph/3.6;if(l>1)m.boostMax=Math.max(m.boostMax,m.boostLimit+5);m.engine=base.engine*(l===2?1.25:l===3?1.5:1);m.thrust=base.thrust*f*f;m.grip=base.grip*(p.gripFactor||1);m.offroad=base.offroad*(p.offroadFactor||1);m.mass=(base.mass||1)*(p.massFactor||1);m.size=p.sizeOverride??(base.size||1)*(p.sizeFactor||1);if(l>1){m.nitroMin=p.nitroMin??(l===2?6:8);m.nitroMax=p.nitroMax??(l===2?8:10);m.nitroRecharge=p.nitroRecharge??(l===2?6:5);}if(base.airBoostLimit)m.airBoostLimit=Math.round(base.airBoostLimit*3.6*f)/3.6;return m;}
 // One speed response for the F1 on terrain, authored roads, water and in air.
 // Scale acceleration with its advertised top speed, independent of tank age.
 // Ease only the last fraction of speed; a bump cannot unlock the raw thrust.
 function f1NitroAcceleration(s,speed,dt){if(s?.id!=='f1'||!Number.isFinite(dt)||dt<=0)return 0;const limit=s.boostLimit,seconds=4.5+.25*(level(s.upgradeLevel)-1);return Math.max(0,Math.min(limit/seconds,(limit-Math.max(0,speed))/Math.max(dt,.12)));}
 function normalize(g={}){const n=v=>Number.isSafeInteger(v)&&v>=0?Math.min(1e12,v):0;g.iscoins=n(g.iscoins);g.upgrades=g.upgrades&&typeof g.upgrades==='object'&&!Array.isArray(g.upgrades)?g.upgrades:{};g.levels=g.levels&&typeof g.levels==='object'&&!Array.isArray(g.levels)?g.levels:{};for(const id of Object.keys(prices)){g.upgrades[id]=g.owned?.includes(id)?level(g.upgrades[id]):1;g.levels[id]=Math.min(g.upgrades[id],level(g.levels[id]));}g.trailColor=/^#[0-9a-f]{6}$/i.test(g.trailColor||'')?g.trailColor:'#a5d8ef';g.showIscoins=g.showIscoins!==false;g.manualNukes=g.manualNukes===true;return g;}
 function purchase(g,id,to){normalize(g);if(!own(prices,id)||!g.owned?.includes(id))throw Error('Own this car before upgrading it.');if(to!==g.upgrades[id]+1||!catalog[id]?.[to])throw Error('Unlock each level in order.');const cost=catalog[id][to].cost;if(g.iscoins<cost)throw Error('Collect more Iscoins for this upgrade.');g.iscoins-=cost;g.upgrades[id]=to;g.levels[id]=to;return g;}
 function chooseLevel(g,id,l){normalize(g);if(!g.owned?.includes(id)||!Number.isInteger(l)||l<1||l>g.upgrades[id])throw Error('That upgrade level is not unlocked.');g.levels[id]=l;return g;}
 function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
 function random(seed){let s=hash(seed);return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);}
 function buildingKey(b){if(b.rewardKey)return b.rewardKey;if(b.object?.id)return 'object:'+b.object.id;return [b.x,b.y,b.z,b.w,b.d].map(v=>Math.round(v*10)).join(':');}
 // A visit seed changes positions; stable slot IDs preserve personal pickup cooldowns.
 function coins(key,roads,buildings,height,bounds,visit='',surfaces=null){
  const rand=random('iscoins-2.33:'+key+':'+visit),result=[],segments=new Map(),blocks=new Map();
  const max=key==='playplace'?100:240,b=bounds||{minX:-900,maxX:900,minZ:-900,maxZ:900};
  const cell=(x,z)=>Math.floor(x/64)+','+Math.floor(z/64);
  function index(grid,item,x0,x1,z0,z1){for(let x=Math.floor(x0/64);x<=Math.floor(x1/64);x++)for(let z=Math.floor(z0/64);z<=Math.floor(z1/64);z++){const k=x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(item);}}
  for(const r of [...(roads||[]),...(surfaces?.roads||[])]){const ps=(r.samples||[]).filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.z));for(let i=0;i<ps.length;i++){const p=ps[i],q=ps[Math.min(i+1,ps.length-1)],width=Math.max(1,p.width||r.width||8),pad=width/2+12,s={p,q,pad,width,placement:r.coinArea||'road',face:r.corners&&i<ps.length-1?[...r.corners[i],...r.corners[i+1]]:null,exact:!!r.corners};index(segments,s,Math.min(p.x,q.x)-pad,Math.max(p.x,q.x)+pad,Math.min(p.z,q.z)-pad,Math.max(p.z,q.z)+pad);}}
  const roofs=[];
  for(const building of buildings||[]){const r=Math.hypot(building.w,building.d)/2+4;index(blocks,building,building.x-r,building.x+r,building.z-r,building.z+r);if(!building.obb&&building.w>=5&&building.d>=5&&Number.isFinite(building.y+building.h))roofs.push(building);}
  function nearRoad(x,z){return (segments.get(cell(x,z))||[]).some(({p,q,pad})=>{const dx=q.x-p.x,dz=q.z-p.z,t=clamp(((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-p.x-dx*t,z-p.z-dz*t)<=pad;});}
  function blocked(x,z,y){return (blocks.get(cell(x,z))||[]).some(o=>{const co=Math.cos(o.yaw||0),si=Math.sin(o.yaw||0),dx=x-o.x,dz=z-o.z;return y<o.y+o.h+.6&&y>o.y-2&&Math.abs(dx*co-dz*si)<o.w/2+3&&Math.abs(dx*si+dz*co)<o.d/2+3;});}
  function deckAt(face,x,z){for(const [a,b,c] of [[face[0],face[2],face[1]],[face[1],face[2],face[3]]]){const den=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);if(Math.abs(den)<1e-8)continue;const u=((b.z-c.z)*(x-c.x)+(c.x-b.x)*(z-c.z))/den,v=((c.z-a.z)*(x-c.x)+(a.x-c.x)*(z-c.z))/den,w=1-u-v;if(Math.min(u,v,w)>=-1e-8)return u*a.y+v*b.y+w*c.y;}return null;}
  function surfaceAt(x,z){let y=height(x,z),placement='ground';for(const pool of surfaces?.pools||[])if(Math.abs(x-pool.x)<pool.w/2&&Math.abs(z-pool.z)<pool.d/2){y=Math.max(y,surfaces.floor);placement='water';}for(const {p,q,width,placement:area,face,exact} of segments.get(cell(x,z))||[]){let deck;if(exact){if(!face)continue;deck=deckAt(face,x,z);if(deck===null)continue;}else{const dx=q.x-p.x,dz=q.z-p.z,t=clamp(((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(x-p.x-dx*t,z-p.z-dz*t)>width/2||!Number.isFinite(p.y)||!Number.isFinite(q.y))continue;deck=p.y+(q.y-p.y)*t;}if(deck>=y){y=deck;placement=area;}}return {y,placement};}
  function add(x,y,z,value,placement){
   // Quantize before validation so clients and the server classify the identical position.
   x=Math.round(x*100)/100;y=Math.round(y*100)/100;z=Math.round(z*100)/100;
   if(![x,y,z].every(Number.isFinite)||x<=b.minX+5||x>=b.maxX-5||z<=b.minZ+5||z>=b.maxZ-5||blocked(x,z,y)||result.some(c=>Math.hypot(c.x-x,c.z-z)<32))return false;
   result.push({id:233000+result.length,x,y,z,value,nearRoad:nearRoad(x,z),placement});return true;
  }
  const point=()=>({x:b.minX+rand()*(b.maxX-b.minX),z:b.minZ+rand()*(b.maxZ-b.minZ)});
  const rare=Math.max(1,Math.round(max*.02));
  for(let n=0;n<rare;n++){
   let placed=false;
   for(let k=0;k<1800&&!placed;k++){
    if(roofs.length&&(k%2===n%2)){const roof=roofs[Math.floor(rand()*roofs.length)];placed=add(roof.x,roof.y+roof.h+.8,roof.z,10,'roof');}
    else if(surfaces?.pools?.length){const pool=surfaces.pools[n%surfaces.pools.length],x=pool.x+(rand()-.5)*(pool.w-12),z=pool.z+(rand()-.5)*(pool.d-12),s=surfaceAt(x,z);if(s.placement==='water')placed=add(x,s.y+.8,z,10,'water');}
    else{const p=point();if(height(p.x,p.z)<-1)placed=add(p.x,.8,p.z,10,'water');}
   }
   // Dry, building-free maps still get a rare collectible on accessible ground.
   for(let k=0;k<1200&&!placed;k++){const p=point(),y=height(p.x,p.z);if(y>=0&&Math.abs(height(p.x+3,p.z)-y)<4&&Math.abs(height(p.x,p.z+3)-y)<4)placed=add(p.x,y+.8,p.z,10,'ground');}
  }
  // Include the upper playground and water park on every visit, within the 100 slots.
  if(key==='playplace'&&surfaces){
   const bridges=surfaces.roads.filter(r=>r.coinArea==='skybridge');
   for(let k=0,placed=0;k<1600&&placed<8&&bridges.length;k++){
    const r=bridges[Math.floor(rand()*bridges.length)],i=Math.floor(rand()*(r.samples.length-1)),p=r.samples[i],q=r.samples[i+1],t=rand(),length=Math.hypot(q.x-p.x,q.z-p.z)||1,offset=(rand()-.5)*r.width*.5;
    const x=p.x+(q.x-p.x)*t+(q.z-p.z)/length*offset,z=p.z+(q.z-p.z)*t-(q.x-p.x)/length*offset,s=surfaceAt(x,z);
    if(s.placement==='skybridge'&&add(x,s.y+.8,z,rand()<.2?5:1,s.placement))placed++;
   }
   const pools=surfaces.pools;
   if(pools.length){const x0=Math.min(...pools.map(p=>p.x-p.w/2))-60,x1=Math.max(...pools.map(p=>p.x+p.w/2))+40,z0=Math.min(...pools.map(p=>p.z-p.d/2))-60,z1=Math.max(...pools.map(p=>p.z+p.d/2))+40;
    for(let k=0,placed=0;k<1600&&placed<12;k++){const x=x0+rand()*(x1-x0),z=z0+rand()*(z1-z0),s=surfaceAt(x,z);if(Math.abs(surfaceAt(x+3,z).y-s.y)>4||Math.abs(surfaceAt(x,z+3).y-s.y)>4)continue;if(add(x,s.y+.8,z,rand()<.2?5:1,s.placement))placed++;}
   }
  }
  // Other slots sample the entire map; elevated decks and pool water stay collectible.
  for(let k=0;k<max*200&&result.length<max;k++){
   const p=point(),{y,placement}=surfaceAt(p.x,p.z);
   if(y<0||Math.abs(surfaceAt(p.x+3,p.z).y-y)>4||Math.abs(surfaceAt(p.x,p.z+3).y-y)>4)continue;
   add(p.x,y+.8,p.z,rand()<.2?5:1,placement);
  }
  // Keep the original sequence completely intact, including IDs, placement and cooldowns.
  const count=result.length;
  if(!count)return result;
  const rng=random('air-264:'+key+':'+visit),ceiling=key==='playplace'?109:Infinity;
  const round=n=>Math.round(n*100)/100;
  // A separate spatial index keeps the placement cost bounded on large maps.
  const airCells=new Map(),air=[],limit=Math.max(1,Math.round(count*.1));
  function mark(p){index(airCells,p,p.x-32,p.x+32,p.z-32,p.z+32)}
  for(const p of result)mark(p);
  function place(x,z,kind,fromRamp=null,space=32){
   x=round(x);z=round(z);
   if(x<=b.minX+5||x>=b.maxX-5||z<=b.minZ+5||z>=b.maxZ-5)return false;
   if((airCells.get(cell(x,z))||[]).some(p=>(p.x-x)**2+(p.z-z)**2<space*space))return false;
   let base=Math.max(0,surfaceAt(x,z).y);
   if(!Number.isFinite(base))return false;
   if(space>0&&!fromRamp&&base===0&&height(x,z)<-1&&key!=='custom')return false;
   const flight=kind==='flight';
   const lift=flight?86+rng()*45:kind==='jump'?6.8+rng()*5:17+rng()*21;
   const y=round(Math.min(ceiling,fromRamp?.y??base+lift));
   if(!Number.isFinite(y)||y<base+(flight?72:6.4)||blocked(x,z,y))return false;
   // Keep the pickup clear of walls, rising hills and nearby roof edges.
   for(const [dx,dz]of [[4,0],[-4,0],[0,4],[0,-4]])if(surfaceAt(x+dx,z+dz).y>y-3||blocked(x+dx,z+dz,y))return false;
   const p={id:264000+air.length,x,y,z,value:1,nearRoad:nearRoad(x,z),placement:'air',tier:kind};
   air.push(p);mark(p);return true;
  }
  // Follow the launch tangent just beyond each lip, with a second chance farther out.
  const ramps=surfaces?.launches||[],budget=Math.floor(count*.35);
  for(let pass=0;pass<2&&air.length<budget;pass++)for(const r of ramps){
   if(air.length>=budget)break;
   for(let k=0;k<8;k++){
    const run=(pass?42:8)+rng()*(pass?20:14);
    const y=r.y+.9+run*r.grade-4.905*(run/(pass?45:33))**2;
    if(place(r.x+run*r.dx,r.z+run*r.dz,'ramp',{y},k<4?32:15))break;
   }
  }
  const goal=Math.max(1,Math.round(count*.14));
  let high=0;
  for(let k=0;k<count*70&&air.length<count;k++){
   const x=b.minX+rng()*(b.maxX-b.minX),z=b.minZ+rng()*(b.maxZ-b.minZ);
   const kind=high<goal&&k<count*12?'flight':rng()<.55?'jump':'glide';
   if(place(x,z,kind,null,k<count*15?32:k<count*35?19:10)&&kind==='flight')high++;
  }
  // Especially small or flooded custom maps can reuse an existing clear column.
  for(const p of result){
   if(air.length===count)break;
   if(!place(p.x,p.z,'glide',null,0))place(p.x,p.z,'flight',null,0);
  }
  // Shuffle actual denominations, so every visit has the same proportion of tens.
  const shuffled=air.slice();
  for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]}
  shuffled.forEach((p,i)=>p.value=i<limit?10:rng()<.2?5:1);
  return result.concat(air);
 }
 const rewards={basket:[7000,9000],launch:[1100,1200],drift:[700,1300],nuke:[1000,2000],ram:[1200,1300],spare:[6000,8000],strike:[10000,15000],pins9:[2000,3000],pins8:[800,1000],pins7:[200,300],slide:[600,800],repeat:[100,200]};
 const reward=(kind,event)=>{const r=rewards[kind];return r?r[0]+hash(event)%(r[1]-r[0]+1):0;};
 function isDrifting(c,input={}){const speed=Math.hypot(c.vx||0,c.vz||0);return !!(c.grounded&&c.waterMode==='dry'&&!c.wall&&speed>7&&(c.slip>2.1&&(input.handbrake||Math.abs(input.steer||0)>.2)||input.handbrake&&Math.abs(c.yawRate||0)>.12&&(Math.abs(input.steer||0)>.15||c.slip>.6)));}
 function nukeShots(state,model,targets,shotFactory){
  const offsets=model.cannons===3?[0,-.48,.48]:[0],size=model.size||1;
  return offsets.map((offset,i)=>{const sx=Math.sin(state.yaw),sz=Math.cos(state.yaw),side=i===1?-1:i===2?1:0,s={...state,x:state.x+sz*side*.9*size,z:state.z-sx*side*.9*size,yaw:state.yaw+offset};
   if(model.autoAim){let best=null,score=Infinity;for(const t of targets||[]){if(t.collapsed||t.parked||t===state)continue;const dx=t.x-s.x,dz=t.z-s.z,d=Math.hypot(dx,dz),angle=Math.atan2(Math.sin(Math.atan2(dx,dz)-s.yaw),Math.cos(Math.atan2(dx,dz)-s.yaw));if(d<5||d>(model.aimRange||80)||dx*Math.sin(state.yaw)+dz*Math.cos(state.yaw)<=0||Math.abs(angle)>1.1||Math.abs((t.y||0)-s.y)>25)continue;const rank=Math.abs(angle)*30+d;if(rank<score){score=rank;best=t;}}if(best){s.yaw=Math.atan2(best.x-s.x,best.z-s.z);const shot=shotFactory(s,size);shot.target={x:best.x,y:(best.y||0)+Math.min(3,(best.h||2)/2),z:best.z};return shot;}}
   return shotFactory(s,size);
  });
 }
 const terrainCache=new WeakMap();
 function coinHeight(g){
  if(g.kind==='playplace')return (x,z)=>{let y=g.floor;const pit=g.pits.find(p=>Math.abs(x-p.x)<p.w/2&&Math.abs(z-p.z)<p.d/2);if(pit){const edge=Math.min(pit.w/2-Math.abs(x-pit.x),pit.d/2-Math.abs(z-pit.z)),t=clamp(edge/13,0,1);y-=4*t*t*(3-2*t);}for(const p of g.pools){const t=clamp(Math.min(p.w/2-Math.abs(x-p.x),p.d/2-Math.abs(z-p.z))/18,0,1);y=Math.min(y,g.floor-p.depth*t*t*(3-2*t));}return y;};
  let h=terrainCache.get(g);if(!h){const bytes=atob(g.packed);h=new Int32Array(g.nx*g.nz);let pos=0;for(let i=0;i<h.length;i++){let n=0,shift=0,byte;do{byte=bytes.charCodeAt(pos++);n|=(byte&127)<<shift;shift+=7;}while(byte&128);h[i]=(i%g.nx?h[i-1]:0)+((n>>>1)^-(n&1));}terrainCache.set(g,h);}
  return (x,z)=>{const fx=clamp((x-g.x)/g.step,0,g.nx-1.001),fz=clamp((z-g.z)/g.step,0,g.nz-1.001),ix=Math.floor(fx),iz=Math.floor(fz),a=fx-ix,b=fz-iz,n=g.nx,mix=(a,b,t)=>a+(b-a)*t;return mix(mix(h[iz*n+ix],h[iz*n+ix+1],a),mix(h[(iz+1)*n+ix],h[(iz+1)*n+ix+1],a),b)*g.scale;};
 }
 // Plain geometry shared by guest/offline placement and the account server.
 function playplaceSurfaces(floor,pools,roads,height){return {floor,pools,roads:roads.map(r=>({width:r.width,coinArea:['Skybridge','Cloud bridge','Sky link','High traverse'].includes(r.name)?'skybridge':'road',samples:r.samples.map(p=>({x:p.x,y:p.y,z:p.z,width:p.width||r.width})),corners:r.samples.map((p,i)=>{const next=r.samples[Math.min(i+1,r.samples.length-1)],prev=r.samples[Math.max(0,i-1)],len=Math.hypot(next.x-prev.x,next.z-prev.z)||1,right=p.right||{x:(next.z-prev.z)/len,y:0,z:-(next.x-prev.x)/len},up=p.up||{x:0,y:1,z:0};return [-1,1].map(side=>{const q={x:p.x+right.x*side*r.width/2,y:p.y+right.y*side*r.width/2,z:p.z+right.z*side*r.width/2};q.y=r.conform?height(q.x,q.z)+(r.offset||0)+.16:q.y+up.y*.16;q.x+=r.conform?0:up.x*.16;q.z+=r.conform?0:up.z*.16;return q;});})}))};}
 function launches(ramps,height){
  const precise=n=>Math.round(n*100000)/100000;
  return (ramps||[]).map(r=>{
   const dx=Math.sin(r.yaw),dz=Math.cos(r.yaw),x=r.x+dx*r.d/2,z=r.z+dz*r.d/2;
   return {x:precise(x),z:precise(z),dx:precise(dx),dz:precise(dz),y:precise((r.baseY??height(x,z))+.04+r.rise),grade:precise(clamp(2*r.rise/r.d,.1,1.4))};
  }).filter(r=>Object.values(r).every(Number.isFinite));
 }
 function coinSurfaces(W){
  const s=W.mapId==='playplace'&&W.playplace?playplaceSurfaces(W.playplace.floor,root.IslaV20Layout?.pools||[],W.playplace.roads,W.height):{};
  s.launches=launches(W.ramps,W.height);return s;
 }
 function canReach(coin,id){return coin.tier!=='flight'||id==='plane'||id==='flappy'}
 const surfaceCache=new WeakMap();
 function visitCoins(data,visit){const w=data.coinWorld,height=coinHeight(w.terrain);let surfaces=null;if(data.mapId==='playplace'&&data.playground){surfaces=surfaceCache.get(w);if(!surfaces){surfaces=playplaceSurfaces(w.terrain.floor,w.terrain.pools,data.playground.roads,height);surfaceCache.set(w,surfaces);}}return coins(data.mapId,w.roads,data.buildings,height,w.bounds,visit,{...surfaces,launches:w.launches||[]});}
 const api={canReach,f1NitroAcceleration,coinSurfaces,coinHeight,visitCoins,isDrifting,nukeShots,prices,catalog,extraCars,flappy,level,spec,normalize,purchase,chooseLevel,hash,random,buildingKey,coins,rewards,reward,coinRespawn:180000};
 root.IslaV28Models=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
