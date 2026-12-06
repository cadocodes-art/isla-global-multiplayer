'use strict';const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const idOK=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,39}$/.test(id);
function build(root){const bundle=JSON.parse(fs.readFileSync(path.join(root,'playtest-release.json'),'utf8')),release=bundle.release;
 if(!release){fs.writeFileSync(path.join(root,'src/playtest-meta.json'),JSON.stringify({release:null}));return {active:false};}
 if(!idOK(release.id)||typeof release.version!=='string'||!/^\d+(?:\.\d+){1,2}(?:[- ][a-zA-Z0-9.-]+)?$/.test(release.version)||!Array.isArray(bundle.files)||!bundle.files.length||bundle.files.length>500)throw Error('Invalid Playtester release bundle.');
 const files=[],names=new Set();let total=0;
 for(const f of bundle.files){if(typeof f.name!=='string'||!/^[a-zA-Z0-9][\w.-]*\.(html|js|css|json|png|jpg|jpeg|webp|svg|mp3|m4a|ogg|wav|woff2?|txt)$/.test(f.name)||f.name.includes('..')||names.has(f.name)||typeof f.data!=='string')throw Error('Invalid Playtester asset path.');const bytes=Buffer.from(f.data,'base64');total+=bytes.length;if(total>64*1024*1024||bytes.length>25*1024*1024||crypto.createHash('sha256').update(bytes).digest('hex')!==f.sha256)throw Error('Incomplete Playtester asset: '+f.name);names.add(f.name);files.push([f.name,bytes]);}
 if(!names.has('index.html'))throw Error('Playtester build needs index.html.');
 const folder=path.join(root,'public/playtest',release.id);fs.mkdirSync(folder,{recursive:true});
 for(const [name,bytes]of files){let data=bytes;if(name==='index.html'){const html=bytes.toString('utf8');if(!/<head\b[^>]*>/i.test(html))throw Error('Playtester page needs a head element');data=html.replace(/<head\b[^>]*>/i,m=>m+'<script>window.ISLA_PLAYTEST=__ISLA_PLAYTEST_CONTEXT__;</script><script src="pt-runtime.js"></script>');}fs.writeFileSync(path.join(folder,name),data);}
 fs.copyFileSync(path.join(root,'playtest-runtime.js'),path.join(folder,'pt-runtime.js'));fs.writeFileSync(path.join(root,'src/playtest-meta.json'),JSON.stringify({release:{id:release.id,version:release.version}}));return {active:true,release:release.id,files:files.length};
}
module.exports=build;if(require.main===module)console.log('Playtester build: '+JSON.stringify(build(path.resolve(__dirname,'..'))));
