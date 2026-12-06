ISLA V2.55 - UPDATE INSTRUCTIONS

1. Extract ISLA-V2.55-Online-Update.zip and open the folder inside it.
2. Open cadocodes-art/isla-global-multiplayer on GitHub at the main file list.
3. Add file > Upload files. Upload EVERY FILE from the extracted folder in
   ONE commit, including isla-v16-upload.json, README.txt and playtest-release.json.
   Upload the files, not the ZIP or enclosing folder.
4. Commit to the branch Cloudflare builds. Wait for deployment to finish.
5. Refresh ISLA on all devices. The menu should say V2.55. Rejoin Playplace.
6. Existing Potatocubed and coolguy accounts receive PT badges. You can manage
   roles under Owner dashboard > Playtesters. If either name was not found
   in the database, search the account there and choose Make Playtester.

Keep the existing Worker, wrangler.jsonc, databases, secrets and owner ID.
Build: npm run build
Deploy: npx wrangler deploy
No new variables or Cloudflare services are required for this update.
The build preserves your settings and adds protected Playtester asset routes.

There is no raw V2.6 yet. When ready, request a PT release package; uploading
that package will make its Playtest button available to PTs and the owner.
Test saves are separate; the regular version stays available to everyone.

This update includes the V2.54 player-map, bulk owner controls and triple
Laser Tag aura changes. Do not mix files from older ZIPs.
ISLA-V2.55-Complete-Source.zip is an optional full source backup.
