/* V2.5: deterministic Arena geometry and laser rules, used by browser and server. */
(()=>{'use strict';
 const floor=12,halfX=400,halfZ=380,roof=48,teams=['red','blue'];
 function layout(){
  const blocks=[],shell=[],routes=[],passages=[],zones=[];
  const box=(name,x,z,w,d,h=16,y=floor,team='neutral',yaw=0)=>{const b={id:blocks.length,name,x,y,z,w,d,h,yaw,team,noAutoFacade:true,preciseHeight:true};blocks.push(b);return b;};
  const wall=(name,a,b,team='neutral',h=16,y=floor)=>box(name,(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(b[0]-a[0],b[1]-a[1]),3.2,h,y,team,-Math.atan2(b[1]-a[1],b[0]-a[0]));
  const path=(name,points,team='neutral',h=16)=>{for(let i=1;i<points.length;i++)wall(name,points[i-1],points[i],team,h);};
  const portal=(name,a,b,width=22,height=12,team='neutral',total=16)=>{const dx=b[0]-a[0],dz=b[1]-a[1],n=Math.hypot(dx,dz),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,ux=dx/n,uz=dz/n,p=[mx-ux*width/2,mz-uz*width/2],q=[mx+ux*width/2,mz+uz*width/2];wall(name+' left',a,p,team,total);wall(name+' right',q,b,team,total);wall(name+' lintel',p,q,team,total-height,floor+height);passages.push({name,x:mx,z:mz,width,height,yaw:-Math.atan2(dz,dx)});};
  shell.push({x:-halfX-2,y:floor,z:0,w:4,d:halfZ*2,h:roof-floor,yaw:0},{x:halfX+2,y:floor,z:0,w:4,d:halfZ*2,h:roof-floor,yaw:0},{x:0,y:floor,z:-halfZ-2,w:halfX*2+8,d:4,h:roof-floor,yaw:0},{x:0,y:floor,z:halfZ+2,w:halfX*2+8,d:4,h:roof-floor,yaw:0});
  // Broad base exits feed interconnected outer lanes and the central exchange.
  for(const sign of [-1,1]){const team=sign<0?'red':'blue',xs=sign<0?[-300,-100,100,300]:[-270,0,270],half=sign<0?90:130;for(const x of xs)portal('Base airlock',[x-half,sign*290],[x+half,sign*290],sign<0?32:40,14,team,20);}
  // Deliberately unequal districts, rather than a mirrored grid. Shapes, angles,
  // door approaches and cover differ on each side; both teams retain broad exits.
  const sectors=[
   [-312,-200,0,1,1.1,1.35],[-154,-205,45,2,.85,.85],
   [15,-222,0,0,1.5,.78],[214,-201,0,2,2,1.12],[350,-108,90,0,.72,.65],
   [-191,-60,-90,0,1.1,.8],[-40,-99,0,2,1.45,.78],[284,-15,-45,1,1.25,1.2],
   [-321,35,-90,2,1.45,1.12],[-126,91,-45,1,1.05,1.1],[47,120,0,2,1.3,.8],
   [-306,226,45,0,.95,.75],[-170,249,0,2,1,.5],[-38,239,90,1,.56,.9],
   [103,239,0,0,1.25,.6],[250,193,-45,2,1.15,1],[352,220,90,0,.7,.62]
  ];
  for(const [x,z,degrees,shape,sx,sz] of sectors){
   const angle=degrees*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),team=z<0?'red':'blue';
   const pt=(a,b)=>[x+a*sx*c-b*sz*s,z+a*sx*s+b*sz*c];
   const interior=pt(-12,shape===1?-37:-18);
   zones.push({x,z,name:'Sector '+String(zones.length+1).padStart(2,'0'),team,shape,angle,sx,sz,interior:{x:interior[0],z:interior[1]}});
   if(shape===0){
    path('Chamfered corridor',[pt(-44,34),pt(-44,-22),pt(-22,-44),pt(23,-44)],team);
    portal('Wide passage',pt(44,-22),pt(44,38),22,12,team);
    path('Angled return',[pt(44,38),pt(24,58),pt(-12,58)],team);
    path('Neon divider',[pt(-20,16),pt(0,-4),pt(20,-4)],'neutral',12);
   }else if(shape===1){
    path('Switchback hall',[pt(-46,44),pt(-46,-32),pt(-24,-54),pt(38,-54)],team);
    portal('Wide passage',pt(48,-28),pt(48,40),24,12,team);
    path('Angled return',[pt(48,40),pt(26,62),pt(-4,62)],team);
    path('Dogleg cover',[pt(-22,24),pt(-22,0),pt(0,-22),pt(20,-22)],'neutral',12);
   }else{
    path('Offset courtyard',[pt(-42,38),pt(-56,24),pt(-56,-26),pt(-26,-56),pt(30,-56)],team);
    portal('Wide passage',pt(48,-34),pt(48,40),26,12,team);
    path('Angled return',[pt(48,40),pt(28,60),pt(-10,60)],team);
    path('Split cover',[pt(-26,17),pt(-5,38),pt(23,10)],'neutral',10);
   }
   const open=pt(-27,48);passages.push({name:'Open room entrance',x:open[0],z:open[1],width:30*Math.min(sx,sz),height:roof-floor,yaw:-angle});
  }
  // Only two small shortcuts remain; the other openings fit every garage car.
  portal('Micro gate',[-245,-115],[-245,-65],7,3.8,'neutral',12);
  portal('Micro gate',[332,98],[382,98],7,3.8,'neutral',12);
  // Low fins interrupt the center sightline without crossing either ramp approach.
  wall('Central chevron',[112,-105],[133,-84],'neutral',9);
  wall('Central chevron',[20,40],[41,61],'neutral',9);
  const line=(name,a,b,width=24)=>{const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/2),dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,len=Math.hypot(dx,dy,dz),h=Math.hypot(dx,dz),t={x:dx/len,y:dy/len,z:dz/len},r={x:dz/h,y:0,z:-dx/h},up={x:t.y*r.z,y:t.z*r.x-t.x*r.z,z:-t.y*r.x};routes.push({name,width,thickness:1.2,surface:'asphalt',conform:false,elevated:true,samples:Array.from({length:n+1},(_,i)=>({x:a.x+dx*i/n,y:a.y+dy*i/n,z:a.z+dz*i/n,width,tangent:t,right:r,up}))});};
  line('Red staircase',{x:65,y:floor-.16,z:-140},{x:65,y:30,z:-40});
  line('Blue staircase',{x:185,y:floor-.16,z:125},{x:185,y:30,z:25});
  line('Red landing',{x:65,y:30,z:-40},{x:65,y:30,z:20},28);
  line('Blue landing',{x:185,y:30,z:25},{x:65,y:30,z:20},28);
  line('Neon crosswalk',{x:65,y:30,z:20},{x:-210,y:30,z:20},28);
  return {blocks,shell,routes,passages,zones,floor,roof,halfX,halfZ,revision:251};
 }
 const spawn=(team,slot=0)=>({x:((slot%5)-2)*26,y:floor+.3,z:(team==='red'?-1:1)*(340+Math.floor(slot/5)*11),yaw:team==='red'?0:Math.PI});
 function world(cars){const l=layout();return {mapId:'arena',cars,ground:{x:-420,z:-400,step:20,nx:43,nz:41,h:Array(43*41).fill(floor)},coinWorld:{terrain:{kind:'grid'},bounds:{minX:-halfX,maxX:halfX,minZ:-halfZ,maxZ:halfZ},roads:[]},buildings:l.blocks,trees:[],rocks:[],coins:[],routes:[],traffic:[],bridge:{start:1e9,end:1e9+1},spawns:Array.from({length:32},(_,i)=>spawn(i%2?'blue':'red',Math.floor(i/2))),arena:l};}
 function rayBox(origin,dir,b,max=600){if(b.yaw){const c=Math.cos(b.yaw),s=Math.sin(b.yaw),dx=origin.x-b.x,dz=origin.z-b.z;origin={x:dx*c-dz*s,y:origin.y,z:dx*s+dz*c};dir={x:dir.x*c-dir.z*s,y:dir.y,z:dir.x*s+dir.z*c};b={...b,x:0,z:0,yaw:0};}let near=0,far=max;for(const [axis,size]of [['x','w'],['y','h'],['z','d']]){const lo=axis==='y'?b.y:b[axis]-b[size]/2,hi=axis==='y'?b.y+b.h:b[axis]+b[size]/2,d=dir[axis],p=origin[axis];if(Math.abs(d)<1e-8){if(p<lo||p>hi)return null;continue;}let a=(lo-p)/d,c=(hi-p)/d;if(a>c)[a,c]=[c,a];near=Math.max(near,a);far=Math.min(far,c);if(near>far)return null;}return near<=max?near:null;}
 function raySphere(origin,dir,p,r,max=600){const x=origin.x-p.x,y=origin.y-p.y,z=origin.z-p.z,b=x*dir.x+y*dir.y+z*dir.z,c=x*x+y*y+z*z-r*r,d=b*b-c;if(d<0)return null;const near=-b-Math.sqrt(d),far=-b+Math.sqrt(d);return far>=0&&Math.max(0,near)<=max?Math.max(0,near):null;}
 function rayTriangle(o,d,a,b,c,max=600){const sub=(u,v)=>({x:u.x-v.x,y:u.y-v.y,z:u.z-v.z}),cross=(u,v)=>({x:u.y*v.z-u.z*v.y,y:u.z*v.x-u.x*v.z,z:u.x*v.y-u.y*v.x}),dot=(u,v)=>u.x*v.x+u.y*v.y+u.z*v.z,e1=sub(b,a),e2=sub(c,a),p=cross(d,e2),det=dot(e1,p);if(Math.abs(det)<1e-8)return null;const t=sub(o,a),u=dot(t,p)/det;if(u<0||u>1)return null;const q=cross(t,e1),v=dot(d,q)/det;if(v<0||u+v>1)return null;const n=dot(e2,q)/det;return n>=0&&n<=max?n:null;}
 function deckHit(o,d,routes,max){let result=max;for(const r of routes)for(let i=1;i<r.samples.length;i++){const edge=(p,s,drop)=>({x:p.x+p.right.x*s*r.width/2+p.up.x*.16,y:p.y+p.up.y*.16-drop,z:p.z+p.right.z*s*r.width/2+p.up.z*.16}),a=r.samples[i-1],b=r.samples[i];for(const drop of [0,r.thickness||0]){const q=[edge(a,-1,drop),edge(a,1,drop),edge(b,-1,drop),edge(b,1,drop)];for(const triangle of [[q[0],q[2],q[1]],[q[1],q[2],q[3]]]){const n=rayTriangle(o,d,...triangle,result);if(n!==null)result=n;}}}return result;}
 function spots(s,size=1){const cs=Math.cos(s.yaw||0),sn=Math.sin(s.yaw||0);return [[-1.03,.85,0],[1.03,.85,0],[0,.8,-2.06],[0,1.86,0]].map(([x,y,z])=>({x:s.x+(x*cs+z*sn)*size,y:s.y+y*size,z:s.z+(z*cs-x*sn)*size,r:Math.max(.3,.48*size)}));}
 function direction(yaw,pitch){const c=Math.cos(pitch);return {x:Math.sin(yaw)*c,y:Math.sin(pitch),z:Math.cos(yaw)*c};}
 function muzzle(s,size,yaw,pitch){const d=direction(yaw,pitch);return {x:s.x+d.x*1.3*size,y:s.y+1.86*size+d.y*1.3*size,z:s.z+d.z*1.3*size};}
 function reward(p,match,winningTeam){const active=Math.max(0,Math.min(match.duration*60,p.activeSeconds||0));if(active<20)return 0;const cap=Math.min(60000,Math.floor(active/60*2000)),participation=Math.floor(active/60*100),win=winningTeam&&p.team===winningTeam?500:0;return Math.min(cap,participation+Math.min(p.rewardTags||0,Math.floor(active/2))*150+win);}
 const api={floor,halfX,halfZ,roof,teams,layout,world,spawn,rayBox,raySphere,rayTriangle,deckHit,spots,direction,muzzle,reward,revision:251,min:2,max:30,hitCooldown:5000,fireCooldown:400,range:600};globalThis.IslaLaser=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
