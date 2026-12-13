'use strict';
// Recover folder structure when a manual upload placed every file at the root.
// A checked V2.7 manifest takes precedence over older structured files.
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
// A complete V2.7 flat upload replaces its matching structured files atomically
// after every checksum passes. This prevents old folders shadowing new uploads.
const manifestPath=path.join(root,'isla-v16-upload.json');
const deferredAssets=["drive.html", "inferno.js", "inferno-shared.js", "music-shell.js", "music-route.js", "soundtrack.js", "soundtrack.css", "isla-project13.m4a"];
if(fs.existsSync(manifestPath)){
  const crypto=require('node:crypto'),manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
  if(!['1.6','1.7','1.71','1.72','1.8','1.81','1.9','1.91','1.92','1.93','2.0','2.01','2.1','2.2','2.21','2.22','2.23','2.24','2.3','2.31','2.32','2.33','2.34','2.35','2.36','2.37','2.38','2.4','2.41','2.42','2.5','2.51','2.52','2.53','2.54','2.55','2.56','2.57','2.6','2.61','2.62','2.63','2.64','2.65','2.66','2.67','2.7'].includes(manifest.version)||!Array.isArray(manifest.files))throw Error('Invalid V2.7 upload manifest.');
  const incomplete=[];
  for(const f of manifest.files){
    if(typeof f.name!=='string'||typeof f.destination!=='string'||!/[A-Za-z0-9_]/.test(f.name)||!/^[\w .()-]+$/.test(f.name)||!/^((public|src|scripts|test|offline)(\/regression)?\/)?[\w .()-]+$/.test(f.destination)||f.name==='.'||f.name==='..'||f.destination.split('/').some(part=>part==='.'||part==='..'))throw Error('Invalid upload path.');
    const source=path.join(root,f.name);
    if(!fs.existsSync(source)||!fs.statSync(source).isFile()||crypto.createHash('sha256').update(fs.readFileSync(source)).digest('hex')!==f.sha256)incomplete.push(f.name);
  }
  if(incomplete.length)throw Error('Incomplete V'+manifest.version+(manifest.playtestVersion?' + raw V'+manifest.playtestVersion:'')+' upload. Upload ALL files inside the matching update ZIP together. Missing or different files: '+incomplete.join(', ')+'. Keep your existing wrangler.jsonc.');
  for(const f of manifest.files){if(f.name===f.destination)continue;const destination=path.join(root,f.destination);fs.mkdirSync(path.dirname(destination),{recursive:true});fs.copyFileSync(path.join(root,f.name),destination);}
}
const looseFiles = fs.readdirSync(root, {withFileTypes:true})
  .filter(entry => entry.isFile()).map(entry => entry.name);
let restored = 0;

function restore(relative, {optional=false, matches=null}={}) {
  const destination = path.join(root, relative);
  if (fs.existsSync(destination)) {
    if (matches && !matches(fs.readFileSync(destination, 'utf8'))) {
      throw new Error(relative + ' contains the wrong traffic file. Upload the original matching file.');
    }
    return;
  }
  const basename = path.basename(relative);
  const candidates = matches
    ? looseFiles.filter(name => /^traffic(?: \(\d+\))?\.js$/i.test(name))
    : looseFiles.filter(name => name === basename);
  const sourceName = candidates.find(name => !matches || matches(fs.readFileSync(path.join(root,name),'utf8')));
  if (!sourceName) {
    if (optional) return;
    throw new Error('Upload is missing ' + relative + '. Upload ' + basename + ' from the complete ISLA package.');
  }
  fs.mkdirSync(path.dirname(destination), {recursive:true});
  fs.copyFileSync(path.join(root,sourceName), destination);
  restored++;
}

try {
  for (const name of ['index.html','style.css','THREE-LICENSE.txt','three.min.js',
    'world.js','islands.js','ramps.js','physics.js','aura.js','player-rules.js',
    'v20-rules.js','launcher-props.js','cars-v20.js','playplace-v20-shared.js','playplace-v20.js','garage.js','cars-v19.js','player-collisions.js','daylight.js','playplace-bodies.js', 'playplace-balls.js','playplace-shared.js','playplace-state.js','playplace.js','playplace-v193.js','playplace-sync.js','maps.js','peaks.js','specials.js','utility-cars.js','multiplayer.js','game.js',
    'maker-core.js','maker-assets.js','maker-selection.js','maker-driving.js','community-api.js','map-editor.js','community-ui.js','custom-map.js','community.css','editor-test.js','social-rules.js','social-ui.js','social.css']) restore('public/' + name);
  restore('public/traffic.js', {matches:text => /\bW\.initTraffic\s*=/.test(text) && !/\bexport\s/.test(text)});
  restore('src/traffic.js', {matches:text => /\bexport\s+(?:const|function)\s+freshTraffic\b/.test(text)});
  restore('src/worker.js');restore('src/community.js');restore('src/social.js');restore('src/playground.js');

  // The following build regenerates world-data.json from the browser world.
  restore('src/world-data.json', {optional:true});
  for (const name of ['build-world.cjs','source-world.cjs','upgrade-v16-config.cjs']) restore('scripts/' + name);
  restore('scripts/build-offline.cjs', {optional:true});
  for (const name of ['game.test.cjs','global.test.cjs','paint.test.cjs','touch.test.cjs','city.test.cjs','special-cars.test.cjs','utility-cars.test.cjs','peaks.test.cjs','peaks-network.test.cjs','maker.test.cjs','community.test.cjs','v16-integration.test.cjs','v17.test.cjs','units.test.cjs','social.test.cjs']) restore('test/' + name, {optional:true});
  for (const name of ['aura','garage','island','nitro','physics','ramp','traffic','truck','water']) {
    restore('test/regression/' + name + '-check.cjs', {optional:true});
  }
  require('./scripts/upgrade-v16-config.cjs')(root);
  const ignore = path.join(root,'public/.assetsignore');
  const ignored=fs.existsSync(ignore)?fs.readFileSync(ignore,'utf8').split(/\r?\n/):[];
  for(const entry of [...deferredAssets,'qa.js','qa.html','*qa*','ISLA-Drive.html','menu-music.js','menu-music.css','elektronomia-energy.mp3','.*'])if(!ignored.includes(entry))ignored.push(entry);
  fs.writeFileSync(ignore,ignored.filter(Boolean).join('\n')+'\n');
  for(const file of ['v24.test.cjs','music.test.cjs'])fs.rmSync(path.join(root,'test',file),{force:true});
  console.log(restored ? 'ISLA: restored ' + restored + ' files to their expected folders.' : 'ISLA: folder structure is ready.');
} catch (error) {
  console.error('ISLA upload check: ' + error.message);
  process.exitCode = 1;
}

