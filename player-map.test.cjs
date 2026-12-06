const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=fs.existsSync(path.join(__dirname,'player-map.js'))?__dirname:path.resolve(__dirname,'../public'),source=fs.readFileSync(path.join(root,'player-map.js'),'utf8');
function fixture(){
 const nodes=new Map(),events={},element=()=>({style:{},hidden:false,attrs:{},children:[],listeners:{},classList:{values:new Set(),add(x){this.values.add(x);},remove(x){this.values.delete(x);}},append(n){this.children.push(n);if(n.id)nodes.set(n.id,n);},setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,fn){this.listeners[k]=fn;},focus(){this.focused=true;}});
 const shell=element(),body=element(),canvas=element(),pause=element();nodes.set('minimap',canvas);nodes.set('pause',pause);
 let now=100000,paused=false,friendRows=[{id:'friend-id'}],calls=0,fail=false;
 const C={account:{id:'me'},api:async route=>{assert.equal(route,'social/friends');calls++;if(fail)throw Error('offline');return {friends:friendRows};}};
 const W={net:{active:true,players:[],remotes:new Map()},garage:{getColor:()=>'#000000'},refreshPlayerMap(){}};
 const context={Isla:W,IslaCommunity:C,Set,Map,Date:{now:()=>now},performance:{now:()=>now},document:{hidden:false,body,createElement:element,querySelector:()=>shell,getElementById:id=>nodes.get(id)},window:{addEventListener:(k,fn)=>events[k]=fn}};
 vm.runInNewContext(source,context);const P=W.playerMap;P.init({started:()=>true,paused:()=>paused,pause:v=>paused=v});
 function add(id,name,accountId,guest=false,color='#123456'){W.net.players.push({id,name,accountId,guest,connected:true});W.net.remotes.set(id,{current:{x:50,z:50,color},target:{color},connected:true,name,accountId,guest});}
 return {W,C,P,add,context,nodes,shell,canvas,events,set friends(v){friendRows=v;},set fail(v){fail=v;},get calls(){return calls;},get paused(){return paused;},set paused(v){paused=v;},advance:n=>now+=n};
}
test('markers use live paint and authenticated IDs; same-name guests are never friends',async()=>{
 const f=fixture();f.add('a','Friend_QA','friend-id');f.add('b','Friend_QA',null,true);f.add('c','Friend_QA','stranger-id');await f.P.refreshFriends();let rows=f.P.markers();assert.equal(rows[0].friend,true);assert.equal(rows[1].friend,false);assert.equal(rows[2].friend,false);assert.equal(rows[1].guest,true);
 f.W.net.remotes.get('a').target.color='#ff00aa';assert.equal(f.P.markers()[0].color,'#ff00aa');assert.equal(f.P.selfColor(),'#000000');f.W.net.remotes.get('c').connected=false;assert.equal(f.P.markers().length,2);f.W.net.remotes.get('a').current.x=NaN;assert.equal(f.P.markers().length,1);
});
test('friend refresh removes old friendships and account changes cannot retain a badge',async()=>{
 const f=fixture();f.add('a','Friend_QA','friend-id');await f.P.refreshFriends();assert(f.P.markers()[0].friend);f.friends=[];await f.P.refreshFriends();assert(!f.P.markers()[0].friend);f.friends=[{id:'friend-id'}];await f.P.refreshFriends();assert(f.P.markers()[0].friend);f.fail=true;await f.P.refreshFriends();assert(!f.P.markers()[0].friend);f.fail=false;await f.P.refreshFriends();f.C.account=null;f.P.tick();assert(!f.P.markers()[0].friend);
});
test('friend polling waits thirty seconds and ignores a reply for a logged-out account',async()=>{
 const f=fixture();f.add('a','Friend_QA','friend-id');f.P.tick();await new Promise(setImmediate);assert.equal(f.calls,1);f.P.tick();assert.equal(f.calls,1);f.advance(30001);f.P.tick();await new Promise(setImmediate);assert.equal(f.calls,2);
 let resolve;f.C.api=()=>new Promise(r=>resolve=r);const pending=f.P.refreshFriends();f.C.account=null;f.P.tick();resolve({friends:[{id:'friend-id'}]});await pending;assert(!f.P.markers()[0].friend);
});
test('labels stay within mobile and expanded maps and prefer above the marker',()=>{
 const f=fixture(),bounds={x:0,z:0,size:100},measure=(s,font)=>s.length*font*.55;
 for(const size of [76,100,140,210,256,620]){const markers=Array.from({length:32},(_,i)=>({id:String(i),x:i<20?50:i*7,z:i<20?50:i*9,name:'Twenty_Chars_12345678',friend:i%3===0,guest:i%3===1}));for(const m of f.P.layout(markers,bounds,size,measure)){assert(m.labelX-m.width/2>=1.99);assert(m.labelX+m.width/2<=size-1.99);assert(m.labelY>=m.font+1);assert(Number.isFinite(m.px+m.py));assert.equal(m.font,(size>300?6:3.5)*1.75);assert.equal(m.radius,(size>300?1.8:1.25)*1.75);}}
 const m=f.P.layout([{id:'one',x:50,z:50,name:'Friend',friend:true}],bounds,210,measure)[0];assert(m.labelY<m.py);assert.equal(m.badge,'FRIEND');
});
test('canvas draws readable names, guest/friend badges, and contrasting dark/white outlines',async()=>{
 const f=fixture();f.add('a','Friend_QA','friend-id',false,'#000000');f.add('b','Guest_QA',null,true,'#ffffff');await f.P.refreshFriends();let boxes=0;const text=[],fills=[],strokes=[],ctx={measureText:s=>({width:s.length*6}),save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},arc(){},fillRect(){boxes++;},strokeRect(){boxes++;},strokeText(){},fillText(t){text.push(t);},fill(){fills.push(this.fillStyle);},stroke(){strokes.push(this.strokeStyle);}};
 f.P.draw(ctx,{x:0,z:0,size:100},210);assert.equal(boxes,0,'map labels have no background boxes');assert(text.includes('Friend_QA · FRIEND'));assert(text.includes('Guest_QA · GUEST'));assert(fills.includes('#000000'));assert(fills.includes('#ffffff'));assert(strokes.includes('#07141d'));assert(strokes.includes('#ffffff'));text.length=0;f.W.laser={};f.P.draw(ctx,{x:0,z:0,size:100},210);assert.equal(text.length,0,'competitive minimap remains unchanged');
});
test('touch map controls park and resume the car; leaving global closes the expanded view',()=>{
 const f=fixture();f.P.tick();const toggle=f.nodes.get('playerMapToggle');assert(!toggle.hidden);toggle.onclick();assert(f.P.opened);assert(f.paused);assert.equal(toggle.attrs['aria-expanded'],'true');assert(f.shell.classList.values.has('player-map-expanded'));f.P.open();f.nodes.get('playerMapShade').onclick();assert(!f.P.opened);assert(!f.paused,'reopening an open map must not lose its previous pause state');f.paused=true;f.canvas.listeners.click();f.P.close();assert(f.paused);f.paused=false;f.P.open();f.W.net.active=false;f.P.tick();assert(!f.P.opened);assert(!f.paused);assert(toggle.hidden);f.W.net.active=true;f.W.laser={};f.P.tick();f.P.open();assert(!f.P.opened);assert(toggle.hidden);
});
