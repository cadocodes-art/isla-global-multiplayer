ISLA V2.54 - UPDATE INSTRUCTIONS

1. Extract ISLA-V2.54-Bulk-Owner-Update.zip.
2. Open the ISLA-V2.54-Bulk-Owner-Update folder inside it.
3. On GitHub, open cadocodes-art/isla-global-multiplayer at the main file
   list where package.json and prepare-cloudflare.cjs are visible.
4. Choose Add file > Upload files. Upload EVERY FILE inside the extracted
   folder in ONE commit. Include isla-v16-upload.json and README.txt.
   Upload the files themselves, not the ZIP or the enclosing folder.
5. Commit to the branch Cloudflare builds and wait for the deploy to finish.
6. Refresh ISLA on all devices. The menu should say V2.54.
7. Join a Global Room with a friend. Dots show car colors, account names
   and FRIEND for accepted friends. Tap the map to expand it.
8. To grant cars: open your owner dashboard > Owner Controls, find the
   player, and choose Manage garage. Tick cars or use Select all. Choose
   Unlock selected cars, or choose a level and Unlock through level.
   The player should refresh ISLA to load changes made while they are driving.
9. For Laser Tag, create a NEW room to test the higher rewards.

Keep the existing Worker, wrangler.jsonc, databases, secrets and owner ID.
Build command: npm run build
Deploy command: npx wrangler deploy
No manual database changes are required.

The update contains all changed files since V2.5, including the previous
upload repairs and Arena refinements. Do not mix files from older ZIPs.
ISLA-V2.54-Bulk-Owner-Complete-Source.zip is an optional complete source backup.
The offline HTML does not need replacing for this online update.
