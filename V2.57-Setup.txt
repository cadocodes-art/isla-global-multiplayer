ISLA V2.57 - UPDATE INSTRUCTIONS

1. Extract ISLA-V2.57-Online-Update.zip and open the folder inside it.
2. Open cadocodes-art/isla-global-multiplayer on GitHub at the main file list.
3. Add file > Upload files. Upload EVERY FILE from that folder in ONE commit,
   including isla-v16-upload.json. Upload files, not the ZIP or its folder.
4. Wait for the existing Cloudflare deployment, then refresh ISLA.
5. The menu should say V2.57. Open your profile > Owner dashboard >
   Owner Controls, find a player, and choose Manage garage.

To lock several cars: Cars > Action: Lock cars > select cars > Lock selected
cars. The confirmation lists them. Locking resets those cars' upgrades.
Keep one car unlocked. The player's balances are not changed.

Keep your existing Worker, wrangler.jsonc, databases, secrets and owner ID.
No Cloudflare settings changes are needed.
Build: npm run build
Deploy: npx wrangler deploy

Upload this matching batch together; do not mix files from earlier ZIPs.
ISLA-V2.57-Complete-Source.zip is an optional full source backup.
