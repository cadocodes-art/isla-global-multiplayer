/* V2.5 movement-only rewind, roof geometry and safe destinations. */
(function(root){'use strict';
 const fields=['x','y','z','vx','vy','vz','yaw','yawRate','steer','pitch','roll','speed'];
 const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function snapshot(c,time){const p={time};for(const k of fields)p[k]=Number.isFinite(c[k])?c[k]:0;return p;}
 function create(){return {time:0,sample:0,history:[],rewinding:false,cursor:0,remaining:0,ready:{rewind:0,bounce:0,transfer:0},charged:false,chargeLeft:0};}
 function record(s,c,dt){s.sample+=dt;if(s.sample<.05)return;s.sample=0;s.history.push(snapshot(c,s.time));while(s.history.length>2&&s.history[1].time<s.time-5)s.history.shift();}
 function beginRewind(s){if(s.rewinding||s.time<s.ready.rewind||s.history.length<2)return false;const last=s.history[s.history.length-1];s.remaining=Math.min(5,last.time-s.history[0].time);if(s.remaining<.15)return false;s.cursor=last.time;s.rewinding=true;return true;}
 function rewind(s,c,dt){if(!s.rewinding)return false;s.cursor-=Math.min(dt,s.remaining);s.remaining=Math.max(0,s.remaining-dt);const a=s.history;let i=a.length-1;while(i>0&&a[i].time>s.cursor)i--;const p=a[i],q=a[Math.min(i+1,a.length-1)],t=clamp((s.cursor-p.time)/(q.time-p.time||1),0,1);for(const k of fields){let d=q[k]-p[k];if(k==='yaw')d=Math.atan2(Math.sin(d),Math.cos(d));c[k]=p[k]+d*t;}return s.remaining>1e-6;}
 function endRewind(s,c,cooldown=25){if(!s.rewinding)return false;s.rewinding=false;s.ready.rewind=s.time+cooldown;s.history=[];s.sample=0;c.v25Rewinding=false;return true;}
 function roof(b,x,z,pad=0){if(!b||b.collapsed||!Number.isFinite(b.h)||!b.w||!b.d)return null;
  if(!b.obb){const co=Math.cos(b.yaw||0),si=Math.sin(b.yaw||0),dx=x-b.x,dz=z-b.z;if(Math.abs(dx*co-dz*si)>b.w/2-pad||Math.abs(dx*si+dz*co)>b.d/2-pad)return null;return {y:b.y+b.h,slope:{x:0,z:0},building:b};}
  const o=b.obb,lo=[-o.w/2,0,-o.d/2],hi=[o.w/2,o.h,o.d/2];let best=null;
  for(let i=0;i<3;i++)for(const sign of [-1,1]){const n={x:o.axes[i].x*sign,y:o.axes[i].y*sign,z:o.axes[i].z*sign};if(n.y<.5)continue;const edge=sign>0?hi[i]:lo[i],p={x:o.origin.x+o.axes[i].x*edge,y:o.origin.y+o.axes[i].y*edge,z:o.origin.z+o.axes[i].z*edge},y=p.y-(n.x*(x-p.x)+n.z*(z-p.z))/n.y,d={x:x-o.origin.x,y:y-o.origin.y,z:z-o.origin.z},q=o.axes.map(a=>dot(d,a));if(q.some((v,j)=>j!==i&&(v<lo[j]+pad||v>hi[j]-pad)))continue;if(!best||y>best.y)best={y,slope:{x:-n.x/n.y,z:-n.z/n.y},building:b};}
  return best;
 }
 function destination(x,z,world,size=1){
  if(!Number.isFinite(x)||!Number.isFinite(z))return {ok:false,reason:'Choose a point on the map.'};
  const bounds=world.bounds,pad=2.6*size;
  if(x<bounds.minX+pad||x>bounds.maxX-pad||z<bounds.minZ+pad||z>bounds.maxZ-pad)return {ok:false,reason:'Choose a point inside the map.'};
  let top=null,overBuilding=false;
  for(const b of world.buildings||[]){if(roof(b,x,z))overBuilding=true;const q=roof(b,x,z,pad);if(q&&(!top||q.y>top.y))top=q;}
  if(overBuilding&&!top)return {ok:false,reason:'That roof is too small. Choose a wider part of the roof.'};
  const ground=world.height(x,z),surface=world.surface?.(x,z)??ground,y=top?top.y:Math.max(ground,surface),water=world.water?.(x,z)??0;
  if(!Number.isFinite(y)||(!top&&y<=water+.3))return {ok:false,reason:'Transfer needs dry ground or a roof. Water is not a destination.'};
  for(const [dx,dz]of [[0,0],[pad,0],[-pad,0],[0,pad],[0,-pad]]){const q=top?roof(top.building,x+dx,z+dz):null,h=top?q?.y:Math.max(world.height(x+dx,z+dz),world.surface?.(x+dx,z+dz)??-Infinity);if(!Number.isFinite(h)||Math.abs(h-y)>pad*.7||(!top&&h<=(world.water?.(x+dx,z+dz)??0)+.25))return {ok:false,reason:'Choose a flatter, wider landing area.'};}
  if(world.blocked?.(x,y+.14,z,size,top?.building))return {ok:false,reason:'There is not enough room for your car there.'};
  return {ok:true,x,y:y+.14,z,roof:top?.building||null};
 }
 function bounce(c,hit,spec,charged){const n={x:hit.nx,y:hit.ny||0,z:hit.nz},len=Math.hypot(n.x,n.y,n.z)||1;n.x/=len;n.y/=len;n.z/=len;const into=c.vx*n.x+c.vy*n.y+c.vz*n.z;if(into>=-1)return false;const retention=spec.bounceRetention||.9;let vx=c.vx-(1+retention)*into*n.x,vy=c.vy-(1+retention)*into*n.y,vz=c.vz-(1+retention)*into*n.z;if(charged){const f=spec.bounceCharge||1.22;vx*=f;vz*=f;vy+=Math.min(8,-into*.12);}const cap=(spec.boostLimit||90)*(charged?1.3:1.05),speed=Math.hypot(vx,vz);if(speed>cap){vx*=cap/speed;vz*=cap/speed;}Object.assign(c,{vx,vy,vz,yaw:Math.atan2(vx,vz),yawRate:0,speed:Math.hypot(vx,vz)});return true;}
 const api={fields,create,snapshot,record,beginRewind,rewind,endRewind,roof,destination,bounce};root.IslaV25Cars=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
