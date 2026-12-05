ISLA V2.51 - UPDATE YOUR EXISTING V2.5 GAME

1. Extract ISLA-V2.51-Laser-Fixes.zip (or the matching updated
   ISLA-V2.51-Online-Update.zip) on your computer.
2. Open the extracted ISLA-V2.51-Online-Update folder.
3. Open your existing ISLA repository in GitHub at its main file list,
   where package.json and prepare-cloudflare.cjs are visible.
4. Choose Add file > Upload files. Drag ALL FILES INSIDE the extracted
   folder into GitHub. Upload the files, not the ZIP or the outer folder.
5. Commit to the branch Cloudflare already builds.
6. Wait for the existing deployment to finish. Refresh ISLA and check
   the menu says V2.51. Both Laser Tag players should refresh and the
   host should create a NEW room after updating.

KEEP YOUR EXISTING CLOUDFLARE SETTINGS
- Keep the same Worker, database, secrets, OWNER_ACCOUNT_ID and build root.
- Keep wrangler.jsonc. It is intentionally not included in these ZIPs.
- Build command: npm run build
- Deploy command: npx wrangler deploy
- If a non-production preview command is required:
  npx wrangler versions upload
- No manual database change is needed for this update from V2.5.
- Do not delete a Worker or a database to install this update.

This update ZIP contains only changes since the supplied V2.5 release.
ISLA-V2.51-Complete-Source.zip is a full source backup if you need missing
files or are on an older release. Its files may require more than one
GitHub upload batch. Keep your existing wrangler.jsonc in either case.
If the build names a missing or different file, upload that matching
file from Complete-Source; the build checks the upload for completeness.

OFFLINE / MOBILE HTML VIEWERS
- Import the complete ISLA-V2.51-Offline.html into your viewer.
- For copy/paste, use the ENTIRE
  ISLA-V2.51-Offline-PASTE-SMALL-No-Music.txt.
  Its contents are a complete HTML document, despite the .txt extension.
- The engine and game code are embedded. No server or external engine
  download is required. Existing offline save keys are retained.
- No accounts, Search, Global rooms, Laser Tag or music are included.
- Some viewers restrict storage or clear it when the preview closes.
- The loader was checked for touch-device detection, restricted-storage
  fallback and intact embedded modules. This is not a physical iPad test.

QUICK ONLINE CHECK
Use two signed-in accounts. Select The Arena, host/join the same code,
choose teams and start. Try driving through the wide doorways, both
raised routes, firing while turning, and tagging a glowing rectangular
pad. Check the timer and ROUND OVER at zero. Check that
Save map shows a bookmark in both its saved and unsaved states.
