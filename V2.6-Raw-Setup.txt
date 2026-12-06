ISLA - RAW V2.6 MOUNT INFERNO PLAYTESTER UPDATE

This adds a protected raw V2.6 build. Regular players stay on V2.57.
Hide and Seek is not included.

UPDATE THE ONLINE GAME
1. Extract ISLA-V2.6-Raw-Playtester-Update.zip.
2. Open the folder inside it. Select ALL of the files inside that folder.
3. In cadocodes-art/isla-global-multiplayer on GitHub, open the main file list.
   Choose Add file > Upload files and drop all selected files there together.
   Upload the files, not the ZIP and not its enclosing folder.
   Include isla-v16-upload.json and playtest-release.json in this same upload.
4. Commit once. Wait for the existing Cloudflare deployment to finish.
5. Refresh the regular ISLA website and sign in as the owner or a Playtester.
   Open the profile/menu options and select Playtest V2.6, then confirm.
6. The raw game opens on Mount Inferno. Take the Wheel plays solo;
   Global Room joins other permitted testers on the same test map.

Keep the existing Worker, wrangler.jsonc, owner ID, secrets and databases.
Do not create or delete a Worker. No new Cloudflare settings are needed.
Build command: npm run build
Deploy command: npx wrangler deploy
The regular menu/package version still reads V2.57. Inside the protected
build the menu reads V2.6 RAW. This is intentional.

PLAYTEST ACCESS AND SAVES
The owner and accounts assigned PT access can enter. Ordinary accounts and
logged-out visitors cannot open raw files, test APIs or test global rooms.
The existing Potatocubed/coolguy PT setup is preserved. The owner can manage
the actual PT list in Owner Dashboard > Playtesters.
Each person's first test save copies their normal garage. Later test progress
stays separate, including Aura, Iscoins, upgrades, created maps and rooms.
Use Return to regular ISLA at the bottom to leave the raw build.
While driving, pause first to show that button; the small test label stays
at the top so it does not cover the joystick or driving buttons.
Copied test room links still require a permitted signed-in account.

This ZIP is cumulative from the V2.5 source and includes the V2.57 combined
owner Cars controls. Upload every matching file together; do not mix ZIPs.
The Complete-Source ZIP is an optional source backup, not required as well.
