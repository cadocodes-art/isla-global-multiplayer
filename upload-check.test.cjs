'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),crypto=require('node:crypto');
const root=fs.existsSync(path.join(__dirname,'prepare-cloudflare.cjs'))?__dirname:path.resolve(__dirname,'..');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function fixture(files){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'isla-upload-check-'));
 fs.copyFileSync(path.join(root,'prepare-cloudflare.cjs'),path.join(dir,'prepare-cloudflare.cjs'));
 fs.mkdirSync(path.join(dir,'src'));fs.writeFileSync(path.join(dir,'src/worker.js'),'existing worker');
 fs.writeFileSync(path.join(dir,'isla-v16-upload.json'),JSON.stringify({version:'2.54',files}));
 return {dir,run:()=>cp.spawnSync(process.execPath,[path.join(dir,'prepare-cloudflare.cjs')],{encoding:'utf8'})};
}
test('mixed uploads report every missing or outdated file before overwriting any installed source',()=>{
 const names=['worker.js','v24-client.js','v24-offline-source.json','v251.test.cjs'];
 const f=fixture(names.map(name=>({name,destination:name==='worker.js'?'src/worker.js':name,sha256:hash('latest')})));
 for(const name of names.slice(0,3))fs.writeFileSync(path.join(f.dir,name),'old upload');
 const result=f.run();assert.notEqual(result.status,0);
 assert.match(result.stderr,/Incomplete V2\.54 upload/);
 for(const name of names)assert(result.stderr.includes(name),name+' is reported');
 assert.equal(fs.readFileSync(path.join(f.dir,'src/worker.js'),'utf8'),'existing worker');
});
test('manifest path traversal is rejected before copying files',()=>{
 const f=fixture([{name:'worker.js',destination:'src/..',sha256:hash('new worker')}]);
 fs.writeFileSync(path.join(f.dir,'worker.js'),'new worker');
 const result=f.run();assert.notEqual(result.status,0);assert.match(result.stderr,/Invalid upload path/);
 assert.equal(fs.readFileSync(path.join(f.dir,'src/worker.js'),'utf8'),'existing worker');
});
