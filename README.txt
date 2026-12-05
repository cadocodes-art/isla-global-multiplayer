ISLA V2.52 - ARENA REFINEMENT

1. Extract ISLA-V2.52-Arena-Refinement.zip.
2. Open its ISLA-V2.52-Arena-Refinement folder.
3. Open cadocodes-art/isla-global-multiplayer on GitHub, at the main file
   list where package.json and prepare-cloudflare.cjs are visible.
4. Add file > Upload files. Upload EVERY FILE inside the extracted folder.
   Include isla-v16-upload.json and README.txt from THIS ZIP.
   Do not upload the ZIP or enclosing folder, or mix older update files.
5. Commit to the branch Cloudflare builds. Wait for deployment to finish.
6. Refresh the game on every device and create a NEW Laser Tag room.

Keep the existing Worker, wrangler.jsonc, databases, secrets and owner ID.
Build command remains: npm run build
Deploy command remains: npx wrangler deploy
No manual database changes are needed. The menu remains V2.52.

This package includes all changes since V2.5, including the earlier build
repair. The offline files need no replacement for this Arena-only update.
