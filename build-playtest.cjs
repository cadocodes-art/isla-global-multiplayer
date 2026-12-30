'use strict';const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const idOK=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,39}$/.test(id);
// Produce the public client from the verified source, before any playtest
// bootstrap is injected. Keep script order, individual scopes and CSS order.
function publicClient(files,release){
 const source=new Map(files);
 const read=name=>{
  if(!source.has(name))throw Error('Missing release asset: '+name);
  return source.get(name).toString('utf8');
 };
 const raw=read('index.html');
 if(/__ISLA_PLAYTEST_CONTEXT__|pt-runtime\.js/.test(raw))throw Error('Expected a clean public entry point.');
 const seen=new Set();
 const inline=(name,tag)=>{
  if(!/^[\w.-]+$/.test(name))throw Error('Unsupported release asset: '+name);
  seen.add(name);
  const payload=read(name);
  if(new RegExp('</'+tag,'i').test(payload))throw Error('Unsafe inline closing tag in '+name);
  return '<'+tag+'>\n'+payload+'\n</'+tag+'>';
 };
 let html=raw.replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,name)=>inline(name,'style'))
  .replace(/<script src="([^"]+)"><\/script>/g,(_,name)=>inline(name,'script'));
 for(const name of ['community-api.js','community-ui.js','game.js','v28-client.js','playtest-ui.js','v28.css']){
  if(!seen.has(name))throw Error('Missing public entry dependency: '+name);
 }
 const music=source.has('v28-music.json')?JSON.parse(read('v28-music.json')):{};
 if(Object.keys(music).length)throw Error('This release needs audio packaging before it can be published.');
 html=html.replace(/<head\b[^>]*>/i,tag=>tag+'<script>window.ISLA_RELEASE_MUSIC={};</script>');
 const data=require('node:zlib').gzipSync(Buffer.from(html),{level:9});
 if(data.length>6000000)throw Error('The compressed public client exceeds the release limit.');
 const build=crypto.createHash('sha256').update(data).digest('hex');
 return {data,build};
}


function build(root){const bundle=JSON.parse(fs.readFileSync(path.join(root,'playtest-release.json'),'utf8')),release=bundle.release;
 if(!release){fs.writeFileSync(path.join(root,'src/playtest-meta.json'),JSON.stringify({release:null}));return {active:false};}
 if(!idOK(release.id)||typeof release.version!=='string'||!/^\d+(?:\.\d+){1,2}(?:[- ][a-zA-Z0-9.-]+)?$/.test(release.version)||!Array.isArray(bundle.files)||!bundle.files.length||bundle.files.length>500)throw Error('Invalid Playtester release bundle.');
 const files=[],names=new Set();let total=0;
 for(const f of bundle.files){if(typeof f.name!=='string'||!/^[a-zA-Z0-9][\w.-]*\.(html|js|css|json|png|jpg|jpeg|webp|svg|mp3|m4a|ogg|wav|woff2?|txt)$/.test(f.name)||f.name.includes('..')||names.has(f.name)||typeof f.data!=='string')throw Error('Invalid Playtester asset path.');const bytes=Buffer.from(f.data,'base64');total+=bytes.length;if(total>64*1024*1024||bytes.length>25*1024*1024||crypto.createHash('sha256').update(bytes).digest('hex')!==f.sha256)throw Error('Incomplete Playtester asset: '+f.name);names.add(f.name);files.push([f.name,bytes]);}
 if(!names.has('index.html'))throw Error('Playtester build needs index.html.');
 const folder=path.join(root,'public/playtest',release.id);fs.mkdirSync(folder,{recursive:true});
 for(const [name,bytes]of files){let data=bytes;if(name==='index.html'){const html=bytes.toString('utf8');if(!/<head\b[^>]*>/i.test(html))throw Error('Playtester page needs a head element');data=html.replace(/<head\b[^>]*>/i,m=>m+'<script>window.ISLA_PLAYTEST=__ISLA_PLAYTEST_CONTEXT__;</script><script src="pt-runtime.js"></script>');}fs.writeFileSync(path.join(folder,name),data);}
 fs.copyFileSync(path.join(root,'playtest-runtime.js'),path.join(folder,'pt-runtime.js'));
 const metadata={id:release.id,version:release.version};
 if(release.id==='v28'){
  const {data,build}=publicClient(files,release);
  fs.writeFileSync(path.join(folder,'isla-client.bin'),data);
  Object.assign(metadata,{build,size:data.length});
 }
 fs.writeFileSync(path.join(root,'src/playtest-meta.json'),JSON.stringify({release:metadata}));return {active:true,release:release.id,files:files.length};
}
module.exports=build;if(require.main===module)console.log('Playtester build: '+JSON.stringify(build(path.resolve(__dirname,'..'))));
