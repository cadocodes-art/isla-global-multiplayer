ISLA V2.53 - UPDATE INSTRUCTIONS

1. Extract ISLA-V2.53-Online-Update.zip.
2. Open the ISLA-V2.53-Online-Update folder inside it.
3. On GitHub, open cadocodes-art/isla-global-multiplayer at the main file
   list where package.json and prepare-cloudflare.cjs are visible.
4. Choose Add file > Upload files. Upload EVERY FILE inside the extracted
   folder in ONE commit. Include isla-v16-upload.json and README.txt.
   Upload the files themselves, not the ZIP or the enclosing folder.
5. Commit to the branch Cloudflare builds and wait for the deploy to finish.
6. Refresh ISLA on all devices. The menu should say V2.53.
7. Choose The Arena > Host / Join Laser Tag. Create a NEW room, select
   Small or Big, and share its code. Old-version rooms cannot be reused.

Keep the existing Worker, wrangler.jsonc, databases, secrets and owner ID.
Build command: npm run build
Deploy command: npx wrangler deploy
No manual database changes are required.

The update contains all changed files since V2.5, including the previous
upload repairs and Arena refinements. Do not mix files from older ZIPs.
ISLA-V2.53-Complete-Source.zip is an optional complete source backup.
The offline HTML does not need replacing for this online Arena update.
