ISLA V2.6 | Public update

Online installation

1. Extract ISLA-V2.6-Update.zip. Open the folder inside.
2. In the existing isla-global-multiplayer GitHub repository, open the branch used by Cloudflare. Go to the file list where package.json and wrangler.jsonc are visible.
3. Choose Add file, then Upload files. Drag every file inside the extracted folder there as one batch, including isla-v16-upload.json. Commit them together. Do not upload the folder or ZIP itself.
4. Keep wrangler.jsonc, Worker settings, account bindings and secrets unchanged. The existing npm run build and npx wrangler deploy commands prepare the required folders. No database reset or new Worker is needed.
5. After deployment, reload the game and check for V2.6. Try Pause > Screen layout. Check Game > Tag and Laser Tag with two signed-in players.

The update covers V2.57 and the raw Mount Inferno playtest. The playtest channel is inactive. This update keeps the existing public accounts and games. It does not import separate test saves. Existing Arena rounds will not resume.

What's included

Mount Inferno enters the public map list. Lava causes immediate recovery. Inferno can skim while it has heat and produces no stone on lava.
Game opens Tag or Laser Tag on a main map. Choose a map before hosting. The host chooses contact or a 5, 10, 20 or 30 metre tag radius, round duration and immunity. Lowest time as IT wins. Active players earn up to 6,000 Aura per minute based on the percentage of the round spent avoiding IT.
Map Maker supports up to 5,000 items including the start diamond. Search or choose Basics. Use Terrain to build land, create lava or water, raise, lower, smooth, flatten and paint. Under Edit, drag the 3D arrows or enter dimensions and angles. Use Lock on placement or Lock position. Unlocked objects simulate only in play. Older maps keep their placements. Traffic cars need a road unless locked.
Pause > Screen layout lets you choose Auto, Horizontal phone, iPad or Computer. This does not rotate the device. Driving controls are a separate preference.
The offline files include split-screen play and local maps. Accounts, sharing and online matches need the online game. Local saves depend on the viewer allowing storage.
Large maps with thousands of detailed buildings can be demanding on phones. Keep a backup of the files you deploy.

The complete source archive is for backup. Do not upload it together with the smaller update. Both archives omit wrangler.jsonc on purpose to preserve the live Worker.
