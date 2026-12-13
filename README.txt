ISLA V2.62

Online update

1. Extract ISLA-V2.62-Update.zip. Open the folder inside.
2. Open the isla-global-multiplayer repository on GitHub. Select the branch used by Cloudflare. Look for package.json and wrangler.jsonc in the file list.
3. Choose Add file, then Upload files. Drag all the files inside the extracted folder into GitHub together. Include isla-v16-upload.json. Upload the individual files in a single commit. Keep the ZIP and its folder off GitHub.
4. Keep the existing wrangler.jsonc, secrets, bindings and Worker. The current npm run build and npx wrangler deploy commands still apply. No database reset is needed.
5. After the build finishes, reload and look for V2.62 on the main menu. If a device still shows an older version, refresh the page. Clearing site data can remove local saves.

Map Maker

Reference car

Tap the car in the top bar. The preview starts with the Bahía Classic. Pick any car, including locked cars, to compare its level-one length, width and height. Focus zooms in. Drag the model or press Place and tap a surface. Use Rotation and Opacity to adjust the view. Lock pins the reference in place while you build.

Tap the minus sign to fold the menu into the top bar. Tap the car with the plus sign to expand it. The car stays in place while folded. Hide switches off the car itself.

Cyan means clear. Red means the model overlaps an object. This is a visual fit check, so test drive to check actual handling and clearance. The reference is separate from the map, its object budget, saved previews and play mode.

Other controls

Choose a tile in Build. Tap to place in Select, Pan or Orbit. Drag to move the view in Pan or Orbit. In Pan the world follows your finger. Pinching still zooms. In Orbit, swipe up to look underneath objects. The terrain hides while the camera is underground. Swipe down to come back up, or use Start to reset the view. Select an object and use Focus in Edit to center it before orbiting.
Use Edit and tap an object. The Selection box stays visible in every tab. Its actions are gray until you choose Edit and Object. You can expand or collapse the box at any time. Expand Selection in the upper left for Multi-select, Copy, Paste, Duplicate, Clear, Lock position and Focus. Tap Multi-select and drag a box to replace the selection. Tap one object to select just that item. Locking keeps an object fixed during play. Drag the colored arrows on the map to move the selection.
Choose Scale or Rotate for the three axis sliders. The numbers beside the sliders also accept exact values. Uniform keeps the proportions when resizing. Groups turn and scale around their shared center. Undo reverses a completed change. The Color tab applies to all selected items.
New items follow the terrain. Editing pitch or roll overrides automatic tilt. Select a single item and use Rotate, then Reset to follow the terrain again. Existing maps keep their saved rotations.

Offline use

Open ISLA-V2.62-Offline.html directly in a browser. For a mobile HTML viewer, import the HTML or paste the entire contents of ISLA-V2.62-Offline-PASTE-SMALL-No-Music.txt. In a restricted viewer, progress may last only until the preview is closed or refreshed.
Offline includes local split screen and Map Maker. Online rooms, accounts and community features require the hosted version.
The complete source ZIP is a backup. Keep the site's existing wrangler.jsonc separately.
