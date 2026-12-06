ISLA V2.56 - UPDATE INSTRUCTIONS

1. Extract ISLA-V2.56-Online-Update.zip and open the folder inside it.
2. Open cadocodes-art/isla-global-multiplayer on GitHub at the main file list.
3. Add file > Upload files. Upload EVERY FILE from the extracted folder in
   ONE commit, including isla-v16-upload.json. Upload the files, not the ZIP
   or enclosing folder. Do not mix files from older update ZIPs.
4. Commit to the branch Cloudflare builds. Wait for deployment to finish.
5. Refresh ISLA on all devices. The menu should say V2.56.

Your existing owner account automatically gets the OWNER profile badge.
PT badges now sit above DRIVER / CREATOR. Global dots/names are 1.75x larger.

Keep your existing Worker, wrangler.jsonc, databases, secrets and owner ID.
Build: npm run build
Deploy: npx wrangler deploy
No new variables, services or account changes are needed.

All V2.55 changes are included. The separate Playtester build system is
preserved; no raw V2.6 is included in this update.
ISLA-V2.56-Complete-Source.zip is an optional full source backup.
