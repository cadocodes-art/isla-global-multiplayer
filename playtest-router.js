import {maintenancePage,maintenanceResponse} from './maintenance.js';
import bundle from './playtest-meta.json';
export const validPlaytestId=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,39}$/.test(id);
// ISLA versions are decimal labels (2.9 follows 2.81). A raw update
// needs the matching game rules, a verified build and a newer label.
export const sameBuild=(a,b)=>!!a&&!!b&&a.id===b.id&&a.version===b.version&&a.build===b.build;
export function canRelease(next,current){
 if(next?.id!=='v28'||!/^[0-9a-f]{64}$/.test(next.build)||!(next.size>0&&next.size<=6000000))return false;
 // The owner can publish this correction over the first V2.892 build.
 // An identical build, a previous version or a client-supplied candidate cannot replace it.
 if(next.version==='2.892'&&current?.version==='2.892'){
  return current.id===next.id&&/^[0-9a-f]{64}$/.test(current.build)&&
   current.build!==next.build&&sameBuild(next,bundle.release);
 }
 const parts=v=>/^[0-9]+[.][0-9]+(?:[.][0-9]+)?$/.test(v)?v.split('.'):null;
 const a=parts(next.version),b=parts(current?.version||'2.7');
 if(!a||!b)return false;
 const n=Math.max(a[1].length,b[1].length);
 return Number(a[0])!==Number(b[0])?Number(a[0])>Number(b[0]):
  a[1].padEnd(n,'0')!==b[1].padEnd(n,'0')?a[1].padEnd(n,'0')>b[1].padEnd(n,'0'):Number(a[2]||0)>Number(b[2]||0);
}
export function playtestCommunity(env,id){if(!validPlaytestId(id))throw Error('Invalid playtest release');return {...env,ISLA_PLAYTEST_ID:id,COMMUNITY:{getByName:()=>env.COMMUNITY.getByName('isla-playtest-'+id)}};}
function testRooms(binding,id){return {getByName(name){const room=binding.getByName('pt-'+id+'-'+name),call=method=>async(...args)=>{await room.preparePlaytest(id);return room[method](...args);};return {fetch:call('fetch'),create:call('create'),information:call('information'),prepareCustom:call('prepareCustom')};}};}
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff'}});
export function makePlaytestRouter(manifest){return async function route(request,env,gameFetch){
 const url=new URL(request.url),isStatus=url.pathname==='/api/playtest/status';
 if(!isStatus&&url.pathname!=='/playtest'&&!url.pathname.startsWith('/playtest/'))return null;
 if(request.headers.get('Origin')&&request.headers.get('Origin')!==url.origin)return json({error:'Origin not allowed'},403);
 const cookie=request.headers.get('Cookie')||'',hub=env.COMMUNITY?.getByName('isla-community-v16'),seed=hub?await hub.internalPlaytestSeed(cookie):null;
 if(seed?.maintenance){
  if(!isStatus&&['GET','HEAD'].includes(request.method)&&!url.pathname.includes('/api/')&&!request.headers.has('Upgrade')&&
     (url.pathname==='/playtest'||url.pathname.endsWith('/')||url.pathname.endsWith('/index.html')||url.pathname==='/playtest/v28'))return maintenancePage(request);
  return maintenanceResponse();
 }
 if(!seed)return json({error:'Sign in with a Playtester or owner account.',allowed:false},403);
 const release=manifest.release;
 if(isStatus){
  const status={allowed:true,available:!!release,release:release?{id:release.id,version:release.version}:null};
  if(seed.owner){
   const current=await hub.internalPublicVersion();
   status.publicVersion=current?.version||'2.7';
   status.canRelease=canRelease(release,current);
   if(status.canRelease)status.release.build=release.build;
  }
  return json(status);
 }
 if(!release||!validPlaytestId(release.id))return json({error:'No raw update is available yet.'},404);
 const base='/playtest/'+release.id;
 if(url.pathname===base||url.pathname==='/playtest'||url.pathname==='/playtest/')return new Response(null,{status:302,headers:{Location:base+'/?menu=1','Cache-Control':'private, no-store'}});
 if(!url.pathname.startsWith(base+'/'))return json({error:'That test build is no longer available. Return to regular ISLA.'},404);
 const inner=url.pathname.slice(base.length),next=new URL(url);next.pathname=inner;
 if(inner==='/api/maintenance'&&request.method==='GET')return json({maintenance:false});
 if(inner==='/api/playtest/status')return json({allowed:true,available:true,release:{id:release.id,version:release.version}});
 if(inner==='/api/owner/login'||inner==='/api/owner/maintenance'||inner==='/api/owner/release'||inner==='/isla-client.bin')return json({error:'Not available here.'},403);
 if(inner.startsWith('/api/auth/'))return json({error:'Manage your sign-in and password in regular ISLA. Use Return to regular ISLA.'},403);
 if(inner.startsWith('/api/')||inner==='/ws'||inner==='/laser-ws'){
  const testEnv=playtestCommunity(env,release.id),testHub=testEnv.COMMUNITY.getByName('isla-community-v16');await testHub.internalSeedPlaytester(seed,cookie,release.id);
  testEnv.GLOBAL=testRooms(env.GLOBAL,release.id);testEnv.LASER_ROOMS=env.LASER_ROOMS?testRooms(env.LASER_ROOMS,release.id):undefined;
  return gameFetch(new Request(next,request),testEnv);
 }
 if(!['GET','HEAD'].includes(request.method))return json({error:'Method not allowed'},405);
 const assetHeaders=new Headers(request.headers);assetHeaders.delete('If-None-Match');assetHeaders.delete('If-Modified-Since');
 const response=await env.ASSETS.fetch(new Request(request,{headers:assetHeaders})),headers=new Headers(response.headers);headers.set('Cache-Control','private, no-store');headers.set('Vary','Cookie, Accept-Encoding');headers.set('X-Content-Type-Options','nosniff');headers.delete('ETag');
 if(request.method==='GET'&&response.headers.get('Content-Type')?.includes('text/html')){
  const context=JSON.stringify({id:release.id,version:release.version,base,account:seed.id}).replaceAll('<','\\u003c');
  const html=(await response.text()).replace('__ISLA_PLAYTEST_CONTEXT__',context);headers.delete('Content-Length');headers.delete('Content-Encoding');return new Response(html,{status:response.status,headers});
 }
 return new Response(response.body,{status:response.status,headers});
};}
export const handlePlaytest=makePlaytestRouter(bundle);
