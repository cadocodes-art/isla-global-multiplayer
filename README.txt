ISLA V2.57 REVISED - COMBINED OWNER CONTROLS

Use ISLA-V2.57-Combined-Owner-Update.zip in place of the earlier V2.57 ZIP.

1. Extract the ZIP and open the folder inside it.
2. Open cadocodes-art/isla-global-multiplayer on GitHub at the main file list.
3. Add file > Upload files. Upload EVERY extracted FILE together, including
   isla-v16-upload.json. Upload files, not the ZIP or its enclosing folder.
4. Commit once and wait for the existing Cloudflare deployment to finish.
5. Refresh ISLA. The menu still says V2.57. Owner Controls now has two tabs:
   Cars and Currency.

SET OR RESET SEVERAL CARS
Profile > Owner dashboard > Owner Controls > choose a player > Manage garage.
In Cars, choose Set / reset upgrades. Select unlocked cars, choose Level 1,
2 or 3, then apply. Level 1 resets upgrades while keeping the cars unlocked.
Confirm if any selected car is being lowered. Balances are unchanged.

Keep your current Worker, wrangler.jsonc, databases, secrets and owner ID.
No Cloudflare settings changes are needed.
Build: npm run build
Deploy: npx wrangler deploy

Upload all matching files together. Do not mix with the earlier V2.57 ZIP.
The accompanying Combined-Owner-Complete-Source ZIP is an optional backup.
