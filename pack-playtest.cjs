/* Developer packaging helper: snapshot a raw build's public assets for one GitHub upload. */
'use strict';const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const [publicDir,id,version,output]=process.argv.slice(2);if(!publicDir||!id||!version||!output)throw Error('Use: node pack-playtest.cjs <raw public folder> <release-id> <version> <output.json>');
if(!/^[a-z0-9][a-z0-9-]{0,39}$/.test(id))throw Error('Invalid release ID');
const files=[];for(const f of fs.readdirSync(publicDir,{withFileTypes:true})){if(!f.isFile()||f.name.startsWith('.')||f.name.startsWith('_')||f.name==='pt-runtime.js'||/qa|fixture/i.test(f.name))continue;const data=fs.readFileSync(path.join(publicDir,f.name));files.push({name:f.name,sha256:crypto.createHash('sha256').update(data).digest('hex'),data:data.toString('base64')});}
if(!files.some(f=>f.name==='index.html'))throw Error('Raw public folder needs index.html');fs.writeFileSync(output,JSON.stringify({release:{id,version},files}));console.log('Packed '+files.length+' raw build assets. Keep the normal game files unchanged when adding this bundle.');
