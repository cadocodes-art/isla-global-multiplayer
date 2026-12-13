ISLA V2.67

Online update

1. Extract ISLA-V2.67-Update.zip. Open the folder inside.
2. Open the isla-global-multiplayer repository on GitHub. Select the branch used by Cloudflare. Look for package.json and wrangler.jsonc in the file list.
3. Choose Add file, then Upload files. Drag all the files inside the extracted folder into GitHub together. Include isla-v16-upload.json. Upload the individual files in a single commit. Keep the ZIP and its folder off GitHub.
4. Keep the existing wrangler.jsonc, secrets, bindings and Worker. The current npm run build and npx wrangler deploy commands still apply. No database reset is needed.
5. After the build finishes, reload and look for V2.67 on the main menu. If a device still shows an older version, refresh the page. Clearing site data can remove local saves.

V2.67 Map Maker

Duplicate starts the preview one meter along the X axis. Near the edge, it steps inward when possible. With 1 m on, tap or drag in whole-meter steps from the original selection. Switch it off for quarter-meter adjustments. The offset stays relative to the original even for a group centered between grid lines. Tap Place to confirm, or Cancel to discard the preview. Paste and saved merge placement keep their usual controls.

Open Edit and tap an object. Use the selection box at the top left to switch on Tap Multiselect and tap more objects, or drag a rectangle with Box Multiselect. Tap Multiselect toggles individual objects and groups. Open or close the selection box by tapping its heading.

Use Merge to group two or more selected items in your map. Tap a member to select a whole group. Move, rotate, scale or duplicate it together. Merge groups again to nest them. Unmerge separates one layer. Edit Group lets you work on a part or subgroup. Done takes you back up one layer.

The + button stays gray until you select at least two parts. A merge counts all of its parts. Open Merges and tap + to merge and save your selection or to save a copy of an existing group. Enter a name of up to 30 characters. You can keep 40 private creations across your maps. When signed in online, your library follows your account. Guest and offline libraries stay in this browser. Look for the temporary session label if the viewer blocks storage.

Place a saved merge on any map and confirm its position. Use the three dots to rename, update or delete a saved merge. To update one, select a single merge in Edit first. Changes to the library leave existing copies alone.

Tap the lit trash can below the selection box to delete selected objects in one step. In Delete, tap any object or group to remove it immediately. In Edit Group this only affects the chosen part or subgroup. Undo restores the deletion. The start diamond stays on the map. Bulk removal asks first and skips pieces inside other merges.

Each map can hold 10,000 objects including the starting diamond. Every piece of a merge counts. Test complex maps on the devices you plan to use. Large maps with many detailed or moving parts may run slowly. Lock position keeps a merge fixed in play. Locked members, traffic cars, bridges, foam and balls anchor their group. Unlocked groups fall and take impacts as one.

Pan and Orbit both allow taps to place or select. Drag to move the camera. Drag the colored arrows to move selected objects. The distance button next to Grid toggles rounding to grid squares.
Put a road, fence or bridge end near a matching piece. A translucent preview shows the connection. Press the lit Snap button to apply it, or move away to ignore it. Each fence has half a panel added at both ends.
Choose Bridges in Build. Pick Concrete, Wooden, Suspension or Steel truss. Tap A and B, check the preview and railings, then press Build bridge. Tapping again before confirming changes B. To adjust either end later, select the bridge in Edit and open Bridge. Supports reach down to the terrain. Bridges stay fixed during play.

Reference car

Tap the car in the top bar. The preview starts with the Bahía Classic. Pick any car, including locked cars, to compare its level-one length, width and height. Focus zooms in. Drag the model or press Place and tap a surface. Use Rotation and Opacity to adjust the view. Lock pins the reference in place while you build.

Tap the minus sign to fold the menu into the top bar. Tap the car with the plus sign to expand it. The car stays in place while folded. Hide switches off the car itself.

Cyan means clear. Red means the model overlaps an object. This is a visual fit check, so test drive to check actual handling and clearance. The reference is separate from the map, its object budget, saved previews and play mode.

V2.67 controls

Open Reference car and switch on Arrows from any editor tab. The green arrows raise or lower the reference. Red and blue move it sideways at the same height. Turn grid rounding off for finer movements. Place still sets it down on a surface. Hide and Lock also hide the arrows.
 
Object dimensions now range from 0.125× to 8×. To make a ramp, stretch a cube or wall, thin it out and rotate it so the low end meets the ground. Lock it if you want it to stay in place during a test drive.
 
While playtesting, tap the house button or pause and select Map Maker home to return to your slots. Back to editor still opens your current draft.
 
On phones, tap the chevron beside Test to fold or expand the lower panel. Tap a tab to bring its tools back. Swipe along the row of controls to see additional options.

Other controls

Choose a tile in Build. Tap to place in Pan or Orbit. Drag to move the view in Pan or Orbit. In Pan the world follows your finger. Pinching still zooms. In Orbit, swipe up to look underneath objects. The terrain hides while the camera is underground. Swipe down to come back up, or use Start to reset the view. Select an object and use Focus in Edit to center it before orbiting.
Expand Selection for Copy, Paste, Duplicate, Clear, Lock position and Focus. Locking keeps an object fixed during play. Drag the colored arrows on the map to move the selection.
Choose Scale or Rotate for the three axis sliders. The numbers beside the sliders also accept exact values. Uniform keeps the proportions when resizing. Groups turn and scale around their shared center. Undo reverses a completed change. The Color tab applies to all selected items.
New items follow the terrain. Editing pitch or roll overrides automatic tilt. Select a single item and use Rotate, then Reset to follow the terrain again. Existing maps keep their saved rotations.

Offline use

Open ISLA-V2.67-Offline.html directly in a browser. For a mobile HTML viewer, import the HTML or paste the entire contents of ISLA-V2.67-Offline-PASTE-SMALL-No-Music.txt. In a restricted viewer, progress may last only until the preview is closed or refreshed.
Offline includes local split screen and Map Maker. Online rooms, accounts and community features require the hosted version.
The complete source ZIP is a backup. Keep the site's existing wrangler.jsonc separately.
