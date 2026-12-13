'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=__dirname,file=path.join(root,'isla-v16-upload.json'),manifest=JSON.parse(fs.readFileSync(file,'utf8'));
const additions={'reference-car.js':'public/reference-car.js','playtest-accounts.js':'src/playtest-accounts.js','playtest-router.js':'src/playtest-router.js','playtest-release.json':'playtest-release.json','playtest-meta.json':'src/playtest-meta.json','playtest-ui.js':'public/playtest-ui.js','playtest-runtime.js':'playtest-runtime.js','build-playtest.cjs':'scripts/build-playtest.cjs','pack-playtest.cjs':'scripts/pack-playtest.cjs','playtest.test.cjs':'test/playtest.test.cjs','playplace-v255.test.cjs':'test/playplace-v255.test.cjs','owner-bulk-ui.test.cjs':'test/owner-bulk-ui.test.cjs','player-map.js':'public/player-map.js','player-map.test.cjs':'test/player-map.test.cjs','arena-speed.test.cjs':'test/arena-speed.test.cjs',
 'F1-Fix-Notes.md':'F1-Fix-Notes.md',
 'f1-acceleration.test.cjs':'test/f1-acceleration.test.cjs',
 'grapple-timer.test.cjs':'test/grapple-timer.test.cjs',
 'grappler-hotfix.test.cjs':'test/grappler-hotfix.test.cjs','Grappler-Fix-Notes.md':'Grappler-Fix-Notes.md',
 'v242-stone.js':'public/v242-stone.js','v242.test.cjs':'test/v242.test.cjs','V2.42-Notes.md':'V2.42-Notes.md',
 'playplace-models.js':'public/playplace-models.js','v241-grapple.js':'public/v241-grapple.js','v241.test.cjs':'test/v241.test.cjs','V2.42-Notes.md':'V2.42-Notes.md',
 'v24-route-check.cjs':'v24-route-check.cjs','v24-admin-check.cjs':'v24-admin-check.cjs',
 'v24-offline-source.json':'offline/v24-source.json',
 'v24-admin.js':'src/v24-admin.js','v24-owner-ui.js':'public/v24-owner-ui.js',
 'v24-shared.js':'public/v24-shared.js','v24-car-assets.js':'public/v24-car-assets.js','v24-maker-assets.js':'public/v24-maker-assets.js','v24-client.js':'public/v24-client.js','v24-server.js':'src/v24-server.js',
 'map-plays.test.cjs':'test/map-plays.test.cjs',
 'vault-music.js':'public/vault-music.js',
 'v238.test.cjs':'test/v238.test.cjs','V2.42-Notes.md':'V2.42-Notes.md',
 'offline-build.cjs':'offline/build.cjs',
 'offline-compact.cjs':'offline/build-compact.cjs',
 'offline-runtime.js':'offline/viewer-runtime.js',
 'offline-data.js':'offline/local-data.js',
 'offline-ui.js':'offline/local-ui.js',
 'offline-extras.js':'offline/local-extras.js',
 'offline-owner.js':'offline/local-owner.js',
 'offline-owner.css':'offline/local-owner.css',
 'offline-owner-lock.json':'offline/owner-lock.json',
 'offline-solo.js':'offline/solo.js',

 'isla-project10.m4a':'public/isla-project10.m4a',

 'v237.test.cjs':'test/v237.test.cjs','V2.37-Notes.md':'V2.37-Notes.md',
 'v236.test.cjs':'test/v236.test.cjs','V2.37-Notes.md':'V2.37-Notes.md',
 'water-recovery.test.cjs':'test/water-recovery.test.cjs',
 'v235.test.cjs':'test/v235.test.cjs','V2.37-Notes.md':'V2.37-Notes.md','v234.test.cjs':'test/v234.test.cjs','v233.test.cjs':'test/v233.test.cjs','V2.34-Notes.md':'V2.34-Notes.md',
 'V2.32-Notes.md':'V2.32-Notes.md',
 'v23-leaderboard.js':'src/v23-leaderboard.js','v23-leaderboard-ui.js':'public/v23-leaderboard-ui.js','v23-leaderboard.css':'public/v23-leaderboard.css','v23.test.cjs':'test/v23.test.cjs','v23-network.test.cjs':'test/v23-network.test.cjs','V2.3-Notes.md':'V2.3-Notes.md','V2.31-Notes.md':'V2.31-Notes.md',
 'v224-vault.js':'public/v224-vault.js','v224-vault.css':'public/v224-vault.css','v224.test.cjs':'test/v224.test.cjs','V2.24-Notes.md':'V2.24-Notes.md',
 'V2.23-Notes.md':'V2.23-Notes.md','v223.test.cjs':'test/v223.test.cjs',
 'V2.22-Notes.md':'V2.22-Notes.md',
 'V2.21-Notes.md':'V2.21-Notes.md',
 'V2.2-Release-Notes.md':'V2.2-Release-Notes.md','V2.2-Validation.md':'V2.2-Validation.md',
 'v22-shared.js':'public/v22-shared.js','v22-garage.js':'public/v22-garage.js',
 'v22-gameplay.js':'public/v22-gameplay.js','v22-economy-client.js':'public/v22-economy-client.js',
 'v22-car-assets.js':'public/v22-car-assets.js','v22-people-buildings.js':'public/v22-people-buildings.js',
 'v22.css':'public/v22.css','v22-economy.js':'src/v22-economy.js',
 'v22.test.cjs':'test/v22.test.cjs','v22-network.test.cjs':'test/v22-network.test.cjs',
 'refresh-manifest.cjs':'refresh-manifest.cjs','dev.cjs':'dev.cjs'
};
for(const [name,destination] of Object.entries(additions))if(fs.existsSync(path.join(root,name))&&!manifest.files.some(f=>f.name===name))manifest.files.push({name,destination});
manifest.version='2.66';
for(const entry of manifest.files){const bytes=fs.readFileSync(path.join(root,entry.name));entry.sha256=crypto.createHash('sha256').update(bytes).digest('hex');if('size' in entry)entry.size=bytes.length;}
fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n');
console.log('V2.66 manifest: '+manifest.files.length+' verified source files.');
