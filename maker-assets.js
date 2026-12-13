(function(){
 'use strict';const T=THREE,M=IslaMaker;
 const color={grass:'#6c8b55',sand:'#c7b58b',snow:'#dfe8ec',ocean:'#c7b58b',roads:'#6c8b55'};
 function mat(c,roughness=.85){return new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness});}
 function box(g,w,h,d,x,y,z,m){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);return mesh;}
 function object(o,height,editor=false){const g=new T.Group(),spec=M.types[o.type];g.userData.objectId=o.id;g.position.set(o.x,height(o.x,o.z)+(o.y||0),o.z);g.rotation.set(o.pitch||0,o.rotation,o.roll||0,'YXZ');g.scale.set(o.scale*(o.sx||1),o.scale*(o.sy||1),o.scale*(o.sz||1));const tint=o.customColor||o.color&&o.color!=='#c5bfae'?o.color:M.defaultColor(o.type,o.surface),wall=mat(tint),wood=mat('#806749'),leaf=mat(tint),glass=mat('#42616c',.3),roof=mat('#675e54');g.userData.wall=wall;
  if(spec.group==='Basics')basic(g,o,wall);else if(spec.group==='Buildings'){const h=spec.h,w=spec.w,d=spec.d;box(g,w,h,d,0,h/2,0,wall).userData.v237Wall=true;g.userData.v237Windows=[];box(g,w+1,.35,d+1,0,h,0,roof);box(g,w+1,.5,d+1,0,0,0,mat('#989a91'));for(let level=2;level<h-1;level+=3.4)for(const side of [-1,1])for(let x=-w/2+2;x<w/2-1;x+=3.4){if(o.type==='restaurant'&&side===1&&level===2)continue;const pane=box(g,1.5,1.6,.12,x,level,side*(d/2+.08),glass);if(side===1&&level===2){pane.userData.v237Pane=true;g.userData.v237Windows.push({x,y:level,w:1.5,h:1.6});}}box(g,1.6,2.5,.2,0,1.25,d/2+.1,wood);if(o.type.startsWith('home')){const r=new T.Mesh(new T.CylinderGeometry(0,1,1,4),roof);r.rotation.y=Math.PI/4;r.scale.set(w*.78,3,d*.78);r.position.y=h+1.4;g.add(r);}}
  else if(o.type==='cactus'){const stem=(x,y,z,r,h)=>{const m=new T.Mesh(new T.CylinderGeometry(r*.88,r,h,8),wall);m.position.set(x,y,z);g.add(m);const top=new T.Mesh(new T.SphereGeometry(r*.88,8,6),wall);top.position.set(x,y+h/2,z);g.add(top);};stem(0,2.8,0,.43,5.6);stem(-1.25,3.25,0,.28,1.9);stem(1.25,2.4,0,.3,1.5);for(const [x,y]of [[-.65,2.3],[.65,1.65]]){const arm=new T.Mesh(new T.CylinderGeometry(.28,.3,1.3,8),wall);arm.rotation.z=Math.PI/2;arm.position.set(x,y,0);g.add(arm);}}
  else if(o.type==='fence'){for(const x of [-5.85,-3,0,3,5.85])box(g,.3,2.2,.3,x,1.1,0,wall);for(const y of [.65,1.55])box(g,12,.18,.18,0,y,0,wall);}
  else if(o.type==='lamp'){g.userData.dynamic=true;const metal=mat(tint,.4),bulb=new T.MeshStandardMaterial({color:0xffedba,emissive:0xffda89,emissiveIntensity:.12});box(g,.35,7.7,.35,0,3.85,0,metal);box(g,1,.18,1,0,.09,0,metal);box(g,.25,.25,2.1,0,7.65,1,metal);box(g,.9,.18,1.4,0,7.55,1.8,metal);const head=box(g,.72,.08,1.2,0,7.43,1.8,bulb);g.userData.lamp={head,material:bulb};}
  else if(['palm','pine','oak'].includes(o.type)){box(g,.55,spec.h*.7,.55,0,spec.h*.35,0,wood);if(o.type==='pine'){for(let i=0;i<3;i++){const cone=new T.Mesh(new T.ConeGeometry(3-i*.65,5-i*.5,8),leaf);cone.position.y=4+i*2.2;g.add(cone);}}else if(o.type==='oak'){for(const [x,y,z]of [[0,7,0],[-2,6,0],[2,6,1],[0,6,-2]]){const crown=new T.Mesh(new T.IcosahedronGeometry(2.9,1),leaf);crown.position.set(x,y,z);g.add(crown);}}else{for(let i=0;i<8;i++){const frond=box(g,.6,.15,4,0,8,1.8,leaf);frond.rotation.z=.25;frond.rotation.y=i*Math.PI/4;frond.position.x=Math.sin(i*Math.PI/4)*1.5;frond.position.z=Math.cos(i*Math.PI/4)*1.5;}}}
  else if(o.type==='rock'||o.type==='bush'){const mesh=new T.Mesh(new T.IcosahedronGeometry(1,1),mat(tint));mesh.scale.set(spec.w/2,spec.h,spec.d/2);mesh.position.y=spec.h*.5;g.add(mesh);}
  else if(spec.group==='Signs'){
   const over=o.type==='signOverpass',w=spec.w,h=over?3:spec.h*.5,y=spec.h-h/2,metal=mat('#5a6267',.45);for(const x of over?[-w/2+.4,w/2-.4]:[0])box(g,over?.42:.16,y,over?.42:.16,x,y/2,0,metal);
   if(over)box(g,w,.35,.45,0,y+h/2+.2,0,metal);box(g,w,h,.22,0,y,0,wall);
   const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=over?256:512;const c=canvas.getContext('2d');c.fillStyle=tint;c.fillRect(0,0,canvas.width,canvas.height);const rgb=parseInt(tint.slice(1),16);c.fillStyle=(((rgb>>16)&255)*.299+((rgb>>8)&255)*.587+(rgb&255)*.114)>155?'#132c31':'#ffffff';c.textAlign='center';c.textBaseline='middle';c.font='600 '+(over?58:72)+'px Arial';
   const lines=[];for(const paragraph of (o.text??'Your text').split('\n')){let line='';for(const ch of paragraph){if(c.measureText(line+ch).width>900){lines.push(line);line='';}line+=ch;}lines.push(line);}const lineHeight=Math.min(over?65:86,(canvas.height-30)/Math.max(1,lines.length));c.font='600 '+Math.min(over?58:72,lineHeight*.85)+'px Arial';lines.forEach((line,i)=>c.fillText(line,512,canvas.height/2+(i-(lines.length-1)/2)*lineHeight,920));
   const texture=new T.CanvasTexture(canvas);texture.encoding=T.sRGBEncoding;const ink=new T.MeshStandardMaterial({map:texture,roughness:.8});for(const dir of [1,-1]){const face=new T.Mesh(new T.PlaneGeometry(w-.12,h-.12),ink);face.position.set(0,y,dir*.116);face.rotation.y=dir<0?Math.PI:0;g.add(face);}
  }
  else if(o.type==='car'){box(g,1.9,.7,4.4,0,.65,0,wall);box(g,1.6,.7,2,0,1.3,-.15,glass);for(const s of [-1,1])for(const z of [-1.4,1.4]){const tire=new T.Mesh(new T.CylinderGeometry(.4,.4,.25,12),mat('#202829'));tire.rotation.z=Math.PI/2;tire.position.set(s,.4,z);g.add(tire);}}
  else if(o.type==='spawn'&&editor){const gem=new T.Mesh(new T.OctahedronGeometry(2),mat(tint,.25));gem.position.y=3;g.add(gem);const arrow=new T.ArrowHelper(new T.Vector3(0,0,1),new T.Vector3(0,.3,0),6,0xc9fc8a,2,1);g.add(arrow);}
  else if(o.type==='ramp'){const p=[],idx=[];for(let i=0;i<=24;i++){const z=-12+i,h=6*(i/24)**2;for(const x of [-4.5,4.5])p.push(x,h,z);if(i){let k=i*2;idx.push(k-2,k,k-1,k-1,k,k+1);}}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(idx);geo.computeVertexNormals();const ramp=new T.Mesh(geo,new T.MeshStandardMaterial({color:tint,side:T.DoubleSide}));ramp.userData.testSurface=true;g.add(ramp);for(const z of [0,10])for(const x of [-4,4]){const h=6*((z+12)/24)**2;box(g,.35,h,.35,x,h/2,z,roof);}}
  if(o.type==='restaurant'){const cream=mat('#f3e2b7'),accent=mat('#9f4e35');for(let i=0;i<10;i++)box(g,2,.22,3.6,-9+i*2,3.3,7.8,i%2?cream:accent);for(const x of [-8,8])box(g,.15,3.2,.15,x,1.6,9.2,accent);for(const x of [-6,-3,3,6]){box(g,2.7,2.3,.15,x,1.7,7.1,glass).userData.v237Pane=true;g.userData.v237Windows.push({x,y:1.7,w:2.7,h:2.3});}box(g,11,1.3,.25,0,4.8,7.05,accent);const canvas=document.createElement('canvas');canvas.width=512;canvas.height=80;const c=canvas.getContext('2d');c.fillStyle='#9f4e35';c.fillRect(0,0,512,80);c.font='bold 42px Arial';c.textAlign='center';c.fillStyle='#fff5d6';c.fillText(o.shopName||'COUNTRY DINER',256,56,490);const tex=new T.CanvasTexture(canvas);tex.encoding=T.sRGBEncoding;const sign=new T.Mesh(new T.PlaneGeometry(10.8,1.1),new T.MeshStandardMaterial({map:tex}));sign.position.set(0,4.8,7.19);g.add(sign);}
  g.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});return g;
 }


 // Collect the entire frame in one vertex-coloured mesh, including piers.
 function bridgeFrame(group,r,height){
  const o=r.object,wood=o.type==='bridgeWood',truss=o.type==='bridgeTruss',susp=o.type==='bridgeSuspension',
    span=o.span*o.scale*(o.sz||1),w=r.width*.5,sy=Math.min(3,Math.max(.45,o.scale*(o.sy||1))),p=[],colors=[],idx=[],
    trim=wood?'#553b2b':truss?'#217a82':susp?'#be513b':'#96a1a6',steel=wood?'#805737':'#374650',bright=wood?'#dbb583':'#d9e4de';
  const up=new T.Vector3(0,1,0),P=(x,y,z)=>{const q=M.rotate(o,{x,y:.16+y*sy,z});return new T.Vector3(o.x+q.x,height(o.x,o.z)+(o.y||0)+q.y,o.z+q.z)};
  function beam(a,b,width,thick,color){
   const c=new T.Color(color).convertSRGBToLinear(),z=b.clone().sub(a).normalize(),x=new T.Vector3().crossVectors(Math.abs(z.y)>.985?new T.Vector3(0,0,1):up,z).normalize(),y=new T.Vector3().crossVectors(z,x),i=p.length/3;
   for(const end of [a,b])for(const [sx,sy]of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     const v=end.clone().addScaledVector(x,sx*width/2).addScaledVector(y,sy*thick/2);p.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b);
   }
   for(const [a,b,c,d]of [[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])idx.push(i+a,i+b,i+c,i+a,i+c,i+d);
  }
  const L=span*.5,n=Math.min(150,Math.max(2,Math.ceil(span/5))),m=Math.min(240,Math.ceil(span/.9)),bay=span/n;
  const bar=(x,y1,z1,y2,z2,size,col)=>beam(P(x,y1,z1),P(x,y2,z2),size,size,col);
  beam(P(0,-.24,-L),P(0,-.24,L),2*w,.43*sy,wood?steel:'#646f77');
  for(const q of M.roadSupports(r,height))beam(new T.Vector3(q.x,q.y,q.z),new T.Vector3(q.x,q.y+q.h,q.z),q.w,q.w,wood?'#664d3a':'#929c9b');
  if(wood)for(let i=0;i<m;i++)beam(P(0,-.065,-L+span*i/m),P(0,-.065,-L+span*(i+.98)/m),2*w,.1*sy,i%2?'#826044':'#b5895d');
  for(const side of [-1,1]){
   const x=side*(w-.08);
   bar(x,-.29,-L,-.29,L,.35,trim);
   if(o.rails!==false){bar(x,1,-L,1,L,.15,bright);bar(x,.45,-L,.45,L,.12,trim)}
   for(let j=0;j<=n;j++){
    const z=-L+j*bay;
    if(o.rails!==false)bar(x,0,z,1,z,.16,steel);
    if(truss){
     bar(x,0,z,4.8,z,.22,trim);if(j<n)bar(x,j%2?4.8:0,z,j%2?0:4.8,z+bay,.25,trim);
     if(side===1&&j%2===0)beam(P(-x,4.8,z),P(x,4.8,z),.25,.24,steel);
    }
    if(wood&&j<n)bar(x,-.8,z,0,z+bay,.12,steel);
   }
   if(truss)bar(x,4.8,-L,4.8,L,.33,steel);
   if(susp){
    const top=Math.min(19,Math.max(6,span*.14)),a=L*.6;
    for(const z of [-a,a]){
      bar(x,-.73,z,top+.65,z,.5,trim);bar(x,top,z,.4,Math.sign(z)*L,.14,bright);
      if(side===1)beam(P(-x,top-1,z),P(x,top-1,z),.45,.55,trim);
    }
    const k=Math.max(10,n),curve=t=>2+(top-2)*(t*2-1)**2;
    for(let i=0;i<k;i++){const z=a*(2*i/k-1);bar(x,curve(i/k),z,curve((i+1)/k),z+2*a/k,.17,bright);if(i)bar(x,0,z,curve(i/k),z,.07,steel)}
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);
  const frame=new T.Mesh(g,new T.MeshStandardMaterial({flatShading:true,vertexColors:true,roughness:.8,side:T.DoubleSide}));frame.castShadow=frame.receiveShadow=true;group.add(frame);
 }
 function roadMesh(road,height){const group=new T.Group(),corners=M.roadCorners(road,height),positions=[],colors=[],base=new T.Color(road.color||(road.surface==='stone'?'#a4a395':'#555e64')).convertSRGBToLinear(),line=new T.Color('#e9e2bf').convertSRGBToLinear();group.userData.objectId=road.objectId;
  for(let i=1;i<corners.length;i++){
   const a=corners[i-1],b=corners[i];for(const j of [0,2,1,1,2,3]){const p=[...a,...b][j];positions.push(p.x,p.y,p.z);const tone=road.object?.type==='bridgeWood'&&i%2?.8:1;colors.push(base.r*tone,base.g*tone,base.b*tone);}
   if(road.object?.type!=='bridgeWood'&&i%3!==0){const thin=[a,b].flatMap(pair=>[.5-.075/road.width,.5+.075/road.width].map(t=>{const p=pair[0],q=pair[1],up=road.samples[i].up||{x:0,y:1,z:0};return {x:p.x+(q.x-p.x)*t+up.x*.025,y:p.y+(q.y-p.y)*t+up.y*.025,z:p.z+(q.z-p.z)*t+up.z*.025};}));for(const j of [0,2,1,1,2,3]){const p=thin[j];positions.push(p.x,p.y,p.z);colors.push(line.r,line.g,line.b);}}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide}));mesh.userData.testSurface=true;mesh.receiveShadow=mesh.castShadow=true;group.add(mesh);
  if(M.isBridge(road.object)){bridgeFrame(group,road,height);return group;}
  const iron=mat('#646d74',.48);for(const p of M.roadSupports(road,height)){const post=box(group,p.w,p.h,p.w,p.x,p.y+p.h/2,p.z,iron);post.userData.support=true;}return group;
 }
 // Ocean is a template for the seabed, not a blue coating on raised land.
 const shoreColor=new T.Color(color.sand),islandColor=new T.Color(color.grass);
 function groundColor(map,elevation,result=new T.Color()){return map.template==='ocean'?result.copy(shoreColor).lerp(islandColor,M.clamp((elevation-2)/6,0,1)):result.set(color[map.template]);}
 function terrain(map,height){const p=[],c=[],col=new T.Color();const min=-map.size/2,max=map.size/2;
  function quad(x,z,size,depth,scope=map.terrain){const affected=scope.filter(s=>s.x+s.radius>x&&s.x-s.radius<x+size&&s.z+s.radius>z&&s.z-s.radius<z+size),target=affected.length?Math.max(map.terrain.length>500?1:.25,Math.min(4,...affected.map(s=>s.material?Math.max(.5,s.radius/10):s.radius/10))):map.size/64;if(size>target&&depth<14){const h=size/2;quad(x,z,h,depth+1,affected);quad(x+h,z,h,depth+1,affected);quad(x,z+h,h,depth+1,affected);quad(x+h,z+h,h,depth+1,affected);return;}const points=[[x,z],[x,z+size],[x+size,z],[x+size,z+size]],heights=points.map(([a,b])=>height(a,b));for(const i of [0,1,2,2,1,3]){const [a,b]=points[i];p.push(a,heights[i],b);const matName=height.material?.(a,b);(matName?col.set(M.textures[matName]):groundColor(map,heights[i],col)).convertSRGBToLinear();const n=.91+.08*Math.sin(a*.13)*Math.cos(b*.12);c.push(col.r*n,col.g*n,col.b*n);}}
  quad(min,min,map.size,0);const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.computeVertexNormals();const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));mesh.receiveShadow=true;mesh.userData.ground=true;return mesh;
 }
 function paint(map,height){const group=new T.Group(),p=[],c=[];for(const [key,surface]of Object.entries(map.paint)){const [x,z]=key.split(',').map(Number),col=new T.Color(M.textures[surface]||color[surface]).convertSRGBToLinear();for(const [a,b]of [[0,0],[0,1],[1,0],[1,0],[0,1],[1,1]]){p.push(x+a,height(x+a,z+b)+.035,z+b);c.push(col.r,col.g,col.b);}}if(p.length){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.computeVertexNormals();group.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide})));}return group;}
 function dispose(root){root.traverse(o=>{o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.map?.dispose();o.material?.dispose();});}
 function horizon(map){const material=mat(color[map.template]);if(map.template==='roads'){const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d');c.fillStyle=color.grass;c.fillRect(0,0,256,256);c.fillStyle='#555e64';c.fillRect(0,115,256,26);c.fillRect(115,0,26,256);c.strokeStyle='#e9e2bf';c.lineWidth=1;c.setLineDash([5,7]);c.beginPath();c.moveTo(0,128);c.lineTo(256,128);c.moveTo(128,0);c.lineTo(128,256);c.stroke();const texture=new T.CanvasTexture(canvas);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(250,250);texture.encoding=T.sRGBEncoding;material.map=texture;material.color.set(0xffffff);}// Horizon scenery must never cover the editable terrain, especially lowered ground.
  const half=map.size/2,outer=10000,y=(map.template==='ocean'?-18:4)-.15,positions=[],uv=[];
  for(const [x0,z0,x1,z1]of [[-outer,-outer,outer,-half],[-outer,half,outer,outer],[-outer,-half,-half,half],[half,-half,outer,half]]){
   const corners=[[x0,z0],[x0,z1],[x1,z0],[x1,z1]];for(const i of [0,1,2,2,1,3]){const [x,z]=corners[i];positions.push(x,y,z);uv.push(x/20000+.5,.5-z/20000);}
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();return new T.Mesh(geometry,material);}
 function collider(o,height){const bounds=M.objectBounds(o,height),spec=M.types[o.type];return {kind:o.type,x:(bounds.min.x+bounds.max.x)/2,z:(bounds.min.z+bounds.max.z)/2,y:bounds.min.y,w:bounds.max.x-bounds.min.x,d:bounds.max.z-bounds.min.z,h:bounds.max.y-bounds.min.y,yaw:0,obb:{origin:M.point(o,{x:0,y:0,z:0},height),axes:[M.rotate(o,{x:1,y:0,z:0}),M.rotate(o,{x:0,y:1,z:0}),M.rotate(o,{x:0,y:0,z:1})],w:spec.w*o.scale*(o.sx||1),h:spec.h*o.scale*(o.sy||1),d:spec.d*o.scale*(o.sz||1)}};}
 
 function basic(g,o,m){
  const put=(geo,y,material=m)=>{let b=new T.Mesh(geo,material);b.position.y=y;b.castShadow=b.receiveShadow=true;g.add(b);return b};
  switch(o.type){
   case 'cube':put(new T.BoxGeometry(5,5,5),2.5);break;
   case 'wall':put(new T.BoxGeometry(12,6,.65),3);break;
   case 'pole':put(new T.CylinderGeometry(.5,.5,9,16),4.5);break;
   case 'sphere':put(new T.SphereGeometry(2.5,20,14),2.5);break;
   case 'ring':put(new T.TorusGeometry(7,1,12,48),8);break;
   case 'flatPoly':put(new T.CylinderGeometry(3.5,3.5,.35,o.sides||6),.175);break;
   case 'polygon':{let b=put(new T.SphereGeometry(3.5,o.sides||6,o.rows||5),3.5);b.material.flatShading=true;break}
   case 'cup':{let pts=[[0,0],[5.6,0],[6,.4],[6,5.85],[5.85,6],[5.35,6],[5.2,5.85],[5.2,1],[4.9,.75],[0,.75]];put(new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x,y)),36),0);break}
   case 'text':{let canvas=document.createElement('canvas');canvas.width=1024;canvas.height=320;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 104px sans-serif';
    const msg=o.text||'Text',rows=msg.match(/.{1,25}/gu)||['Text'];rows.forEach((line,i)=>ctx.fillText(line,512,160+(i-(rows.length-1)/2)*103,1012));
    let tex=new T.CanvasTexture(canvas);put(new T.PlaneGeometry(10,3),1.5,new T.MeshBasicMaterial({map:tex,color:m.color,side:T.DoubleSide,transparent:true,alphaTest:.25}));break}
  }
 }
 function hotSurface(map,h){
  const p=[],seen=new Set();
  for(const s of map.terrain)if(s.fluid==='lava'){
    const d=map.size>=4096?2:1;
    for(let x=Math.floor((s.x-s.radius)/d)*d;x<s.x+s.radius;x+=d)for(let z=Math.floor((s.z-s.radius)/d)*d;z<s.z+s.radius;z+=d){
     let k=x*10000+z;if(seen.has(k)||!h.lava(x+d*.5,z+d*.5))continue;seen.add(k);
     p.push(x,.065,z,x,.065,z+d,x+d,.065,z,x+d,.065,z,x,.065,z+d,x+d,.065,z+d)
    }
  }
  if(!p.length)return new T.Group();
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(p,3));
  return new T.Mesh(geom,new T.ShaderMaterial({uniforms:{uTime:{value:0}},vertexShader:`varying vec2 coord;void main(){coord=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 coord;uniform float uTime;void main(){vec2 p=coord*.95;float t=uTime*.85;float v=sin(p.x+t+sin(p.y*1.8))+cos(p.y*.82+t+sin(p.x*.78))+sin(p.x*2.3+p.y+t)*.42;float f=smoothstep(.03,.75,abs(v));gl_FragColor=vec4(mix(vec3(1.,.8,.16),mix(vec3(1.,.25,.014),vec3(.42,.045,.022),smoothstep(.5,2.2,abs(v))),f),1.);}`}))
 }

window.IslaMakerAssets={hotSurface,collider,object,terrain,paint,roadMesh,dispose,color,groundColor,horizon};
})();
