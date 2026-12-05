ISLA V2.5 - ONLINE UPDATE

Use ISLA-V2.5-Online-Update.zip to update the V2.42/F1-fix source currently
in your ISLA GitHub repository. It includes all files changed for V2.5
plus the correct ISLA stylesheet.

1. Extract the ZIP on your computer.
2. Open the extracted ISLA-V2.5-Online-Update folder.
3. Open your existing ISLA GitHub repository. Go to its main file list,
   where package.json and prepare-cloudflare.cjs are visible.
4. Choose Add file > Upload files. Drag ALL FILES INSIDE the extracted
   folder into GitHub. Upload the files, not the ZIP or the outer folder.
5. Commit the upload to the same branch Cloudflare already builds.
6. Let the existing Cloudflare deployment finish, then refresh ISLA.
   The main menu should say V2.5. Ironhaven Harbor should appear in the
   map selector; signed-in players can select The Arena for Laser Tag.

KEEP YOUR EXISTING CLOUDFLARE SETTINGS
- Keep the same Worker, database, secrets, owner setting and build root.
- Keep your existing wrangler.jsonc. It is intentionally not in this ZIP.
- Build command: npm run build
- Deploy command: npx wrangler deploy
- If a non-production preview command is required, use
  npx wrangler versions upload (not npx wrangler preview).
- The build preserves the Worker name and settings, and adds the new
  LaserRoom storage binding/migration. You do not need to create it by hand.
- Do not delete either a Worker or a database to install this update.

IF CLOUDFLARE REPORTS AN INCOMPLETE UPLOAD
Its error names the missing or different file. Upload that file again
from the update ZIP. If an older baseline file is missing or changed,
use the matching file from ISLA-V2.5-Complete-Source.zip.
That backup has the whole flat source; its 100+ files may need multiple
GitHub upload batches. It also intentionally omits wrangler.jsonc.
Keep the existing configuration while replacing the source files.

OFFLINE / MOBILE HTML VIEWERS
- Open ISLA-V2.5-Offline.html, or import that complete file into the viewer.
- For copy/paste use the ENTIRE ISLA-V2.5-Offline-PASTE-SMALL-No-Music.txt.
  Its contents are a complete HTML document despite the .txt extension.
- Both contain their own engine and game modules. No CDN, accounts,
  online Search, Global rooms or Laser Tag are required or included.
- Music is omitted; local Map Maker, garage, solo play and split-screen
  remain. Offline saves use the existing ISLA save keys.
- A viewer can restrict storage or clear it when a preview closes.
- The mobile-compatible loader is retained and its packed modules are
  checksum-checked. A physical iPad/Safari test has not been performed
  for this release; import the HTML first if pasted code is truncated.

OWNER CONTROLS
Sign into your owner account, open Owner Dashboard, then Owner Controls.
Search for an account and choose Manage garage. Select the balance/car/
upgrade change and save. These controls are hidden from other accounts,
and the server rejects their requests. Ask the recipient to refresh
after a grant if their garage is already open.

LASER TAG QUICK TEST
With four signed-in accounts: choose The Arena, host, share the room
code, choose cars/teams, then Start. Try tagging a glowing target, a
blocked shot behind cover, the five-second protection period, leaving
mid-round and the end scoreboard. A 30-device load test is still advised.
