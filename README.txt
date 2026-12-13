ISLA V2.64

Online update

1. Extract ISLA-V2.64-Update.zip. Open the folder inside.
2. Open the isla-global-multiplayer repository on GitHub. Select the branch used by Cloudflare. Look for package.json and wrangler.jsonc in the file list.
3. Choose Add file, then Upload files. Drag all the files inside the extracted folder into GitHub together. Include isla-v16-upload.json. Upload the individual files in a single commit. Keep the ZIP and its folder off GitHub.
4. Keep the existing wrangler.jsonc, secrets, bindings and Worker. The current npm run build and npx wrangler deploy commands still apply. No database reset is needed.
5. After the build finishes, reload and look for V2.64 on the main menu. If a device still shows an older version, refresh the page. Clearing site data can remove local saves.

V2.64 changes

Use the back arrow under the forward arrow to preview the previous map.
In Tag and Laser Tag, every player can pick an owned car and unlocked upgrade in the room. Match selections do not spend Aura or overwrite the saved garage choice. Only the host can edit round settings.
Islayan Peak has new rolling snowfields, wind-sculpted plateau edges, wooded slopes, rocky ridges and a night sky. The village, roads and summit remain in place.
Lighting follows drivers at altitude. Invalid time values reset to daylight, and a graphics recovery path handles rendering faults.

Flappy Car is now Flapper Car. Existing ownership, paint, upgrade levels and controls carry over.
Wheel mounts follow the chassis through jumps and landings. The Water Skidder still retracts its wheels on water.

Every standard Iscoin now has an additional airborne collectible on the map. The main maps have 480 per visit, except Playplace with 200. In the air, one in ten is worth 10 Iscoins. Look beyond ramp exits and above the landscape. The highest coins have a turquoise rim and wing mark and require Flapper Car or Plane Car. Existing cooldowns and reward eligibility still apply.

In online conversations, pulsing dots in a temporary incoming message bubble show when they're typing. Only a short-lived activity signal is sent before pressing Send. The offline edition has no chat.

Map Maker

Reference car

Tap the car in the top bar. The preview starts with the Bahía Classic. Pick any car, including locked cars, to compare its level-one length, width and height. Focus zooms in. Drag the model or press Place and tap a surface. Use Rotation and Opacity to adjust the view. Lock pins the reference in place while you build.

Tap the minus sign to fold the menu into the top bar. Tap the car with the plus sign to expand it. The car stays in place while folded. Hide switches off the car itself.

Cyan means clear. Red means the model overlaps an object. This is a visual fit check, so test drive to check actual handling and clearance. The reference is separate from the map, its object budget, saved previews and play mode.

V2.64 controls

Open Reference car and switch on Arrows from any editor tab. The green arrows raise or lower the reference. Red and blue move it sideways at the same height. Turn Snap off for finer movements. Place still sets it down on a surface. Hide and Lock also hide the arrows.
 
Object dimensions now range from 0.125× to 8×. To make a ramp, stretch a cube or wall, thin it out and rotate it so the low end meets the ground. Lock it if you want it to stay in place during a test drive.
 
While playtesting, tap the house button or pause and select Map Maker home to return to your slots. Back to editor still opens your current draft.
 
On phones, tap the chevron beside Test to fold or expand the lower panel. Tap a tab to bring its tools back. Swipe along the row of controls to see additional options.

Other controls

Choose a tile in Build. Tap to place in Select, Pan or Orbit. Drag to move the view in Pan or Orbit. In Pan the world follows your finger. Pinching still zooms. In Orbit, swipe up to look underneath objects. The terrain hides while the camera is underground. Swipe down to come back up, or use Start to reset the view. Select an object and use Focus in Edit to center it before orbiting.
Use Edit and tap an object. The Selection box stays visible in every tab. Its actions are gray until you choose Edit and Object. You can expand or collapse the box at any time. Expand Selection in the upper left for Multi-select, Copy, Paste, Duplicate, Clear, Lock position and Focus. Tap Multi-select and drag a box to replace the selection. Tap one object to select just that item. Locking keeps an object fixed during play. Drag the colored arrows on the map to move the selection.
Choose Scale or Rotate for the three axis sliders. The numbers beside the sliders also accept exact values. Uniform keeps the proportions when resizing. Groups turn and scale around their shared center. Undo reverses a completed change. The Color tab applies to all selected items.
New items follow the terrain. Editing pitch or roll overrides automatic tilt. Select a single item and use Rotate, then Reset to follow the terrain again. Existing maps keep their saved rotations.

Offline use

Open ISLA-V2.64-Offline.html directly in a browser. For a mobile HTML viewer, import the HTML or paste the entire contents of ISLA-V2.64-Offline-PASTE-SMALL-No-Music.txt. In a restricted viewer, progress may last only until the preview is closed or refreshed.
Offline includes local split screen and Map Maker. Online rooms, accounts and community features require the hosted version.
The complete source ZIP is a backup. Keep the site's existing wrangler.jsonc separately.
