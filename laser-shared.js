/* V2.5: deterministic Arena geometry and laser rules, used by browser and server. */
(()=>{'use strict';
 const floor=12,halfX=400,halfZ=380,roof=66,teams=['red','blue'];
 function layout(){
  const blocks=[],shell=[],routes=[];
  const box=(name,x,z,w,d,h=10,y=floor,team='neutral')=>blocks.push({id:blocks.length,name,x,y,z,w,d,h,yaw:0,team});
  shell.push({x:-halfX-2,y:floor,z:0,w:4,d:halfZ*2,h:roof-floor},{x:halfX+2,y:floor,z:0,w:4,d:halfZ*2,h:roof-floor},{x:0,y:floor,z:-halfZ-2,w:halfX*2+8,d:4,h:roof-floor},{x:0,y:floor,z:halfZ+2,w:halfX*2+8,d:4,h:roof-floor});
  // Spawn-room walls leave three wide exits. Entry arches and short cover do not seal any route.
  for(const sign of [-1,1])for(const [x,w]of [[-320,160],[-115,150],[115,150],[320,160]])box('Team base shield',x,sign*290,w,5,16,floor,sign<0?'red':'blue');
  for(const z of [-190,-65,65,190])for(const x of [-290,-145,0,145,290]){
   if(Math.abs(z)<70&&Math.abs(x)<160)continue;
   const shift=z<0?-16:16;
   box('Maze barricade',x+shift,z,68,4,10);
   box('Corner cover',x+shift-32,z+23,4,42,10);
   // Every other corridor has a real low Micro shortcut, with geometry and collision above the gap.
   if((Math.round(x/145)+Math.sign(z))%2===0){box('Micro gate left',x+shift-11,z+46,19,4,10);box('Micro gate right',x+shift+11,z+46,19,4,10);box('Micro gate lintel',x+shift,z+46,3,4,8.4,floor+1.6);}
  }
  for(const x of [-230,230]){box('Observation tower',x,0,32,32,24);for(const z of [-110,110])box('Tag cover',x,z,22,22,6);}
  for(const x of [-85,85])for(const z of [-100,100]){box('Window wall left',x-15,z,18,5,14);box('Window wall right',x+15,z,18,5,14);box('Window sill',x,z,12,5,3);box('Window header',x,z,12,5,7,floor+7);}
  const line=(name,a,b,width=20)=>{const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/2),dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,len=Math.hypot(dx,dy,dz),h=Math.hypot(dx,dz),t={x:dx/len,y:dy/len,z:dz/len},r={x:dz/h,y:0,z:-dx/h},up={x:t.y*r.z,y:t.z*r.x-t.x*r.z,z:-t.y*r.x};routes.push({name,width,thickness:1.2,surface:'asphalt',conform:false,elevated:true,samples:Array.from({length:n+1},(_,i)=>({x:a.x+dx*i/n,y:a.y+dy*i/n,z:a.z+dz*i/n,width,tangent:t,right:r,up}))});};
  line('Red staircase', {x:-45,y:floor-.16,z:-155},{x:-45,y:30,z:-55},24);
  line('Blue staircase',{x:45,y:floor-.16,z:155},{x:45,y:30,z:55},24);
  line('Red landing',{x:-45,y:30,z:-55},{x:-45,y:30,z:0},28);
  line('Blue landing',{x:45,y:30,z:55},{x:45,y:30,z:0},28);
  line('Neon crosswalk',{x:-125,y:30,z:0},{x:125,y:30,z:0},28);
  return {blocks,shell,routes,floor,roof,halfX,halfZ};
 }
 const spawn=(team,slot=0)=>({x:((slot%5)-2)*26,y:floor+.3,z:(team==='red'?-1:1)*(340+Math.floor(slot/5)*11),yaw:team==='red'?0:Math.PI});
 function world(cars){const l=layout();return {mapId:'arena',cars,ground:{x:-420,z:-400,step:20,nx:43,nz:41,h:Array(43*41).fill(floor)},coinWorld:{terrain:{kind:'grid'},bounds:{minX:-halfX,maxX:halfX,minZ:-halfZ,maxZ:halfZ},roads:[]},buildings:l.blocks,trees:[],rocks:[],coins:[],routes:[],traffic:[],bridge:{start:1e9,end:1e9+1},spawns:Array.from({length:32},(_,i)=>spawn(i%2?'blue':'red',Math.floor(i/2))),arena:l};}
 function rayBox(origin,dir,b,max=600){let near=0,far=max;for(const [axis,size]of [['x','w'],['y','h'],['z','d']]){const lo=axis==='y'?b.y:b[axis]-b[size]/2,hi=axis==='y'?b.y+b.h:b[axis]+b[size]/2,d=dir[axis],p=origin[axis];if(Math.abs(d)<1e-8){if(p<lo||p>hi)return null;continue;}let a=(lo-p)/d,c=(hi-p)/d;if(a>c)[a,c]=[c,a];near=Math.max(near,a);far=Math.min(far,c);if(near>far)return null;}return near<=max?near:null;}
 function raySphere(origin,dir,p,r,max=600){const x=origin.x-p.x,y=origin.y-p.y,z=origin.z-p.z,b=x*dir.x+y*dir.y+z*dir.z,c=x*x+y*y+z*z-r*r,d=b*b-c;if(d<0)return null;const near=-b-Math.sqrt(d),far=-b+Math.sqrt(d);return far>=0&&Math.max(0,near)<=max?Math.max(0,near):null;}
 function rayTriangle(o,d,a,b,c,max=600){const sub=(u,v)=>({x:u.x-v.x,y:u.y-v.y,z:u.z-v.z}),cross=(u,v)=>({x:u.y*v.z-u.z*v.y,y:u.z*v.x-u.x*v.z,z:u.x*v.y-u.y*v.x}),dot=(u,v)=>u.x*v.x+u.y*v.y+u.z*v.z,e1=sub(b,a),e2=sub(c,a),p=cross(d,e2),det=dot(e1,p);if(Math.abs(det)<1e-8)return null;const t=sub(o,a),u=dot(t,p)/det;if(u<0||u>1)return null;const q=cross(t,e1),v=dot(d,q)/det;if(v<0||u+v>1)return null;const n=dot(e2,q)/det;return n>=0&&n<=max?n:null;}
 function deckHit(o,d,routes,max){let result=max;for(const r of routes)for(let i=1;i<r.samples.length;i++){const edge=(p,s,drop)=>({x:p.x+p.right.x*s*r.width/2+p.up.x*.16,y:p.y+p.up.y*.16-drop,z:p.z+p.right.z*s*r.width/2+p.up.z*.16}),a=r.samples[i-1],b=r.samples[i];for(const drop of [0,r.thickness||0]){const q=[edge(a,-1,drop),edge(a,1,drop),edge(b,-1,drop),edge(b,1,drop)];for(const triangle of [[q[0],q[2],q[1]],[q[1],q[2],q[3]]]){const n=rayTriangle(o,d,...triangle,result);if(n!==null)result=n;}}}return result;}
 function spots(s,size=1){const cs=Math.cos(s.yaw||0),sn=Math.sin(s.yaw||0);return [[-1.03,.85,0],[1.03,.85,0],[0,.8,-2.06],[0,1.86,0]].map(([x,y,z])=>({x:s.x+(x*cs+z*sn)*size,y:s.y+y*size,z:s.z+(z*cs-x*sn)*size,r:Math.max(.3,.48*size)}));}
 function direction(yaw,pitch){const c=Math.cos(pitch);return {x:Math.sin(yaw)*c,y:Math.sin(pitch),z:Math.cos(yaw)*c};}
 function muzzle(s,size,yaw,pitch){const d=direction(yaw,pitch);return {x:s.x+d.x*1.3*size,y:s.y+1.86*size+d.y*1.3*size,z:s.z+d.z*1.3*size};}
 function reward(p,match,winningTeam){const active=Math.max(0,Math.min(match.duration*60,p.activeSeconds||0));if(active<20)return 0;const cap=Math.min(60000,Math.floor(active/60*2000)),participation=Math.floor(active/60*100),win=winningTeam&&p.team===winningTeam?500:0;return Math.min(cap,participation+Math.min(p.rewardTags||0,Math.floor(active/2))*150+win);}
 const api={floor,halfX,halfZ,roof,teams,layout,world,spawn,rayBox,raySphere,rayTriangle,deckHit,spots,direction,muzzle,reward,min:4,max:30,hitCooldown:5000,fireCooldown:400,range:600};globalThis.IslaLaser=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
