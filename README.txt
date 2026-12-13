ISLA V2.7
Map Maker update

Online update from V2.65, V2.66 or V2.67

1. Save your maps in the current game. Finish any open edits before switching versions.
2. Extract ISLA-V2.7-Update.zip and open the folder inside it.
3. On GitHub, open the isla-global-multiplayer repository on the branch used by Cloudflare. In the file list where package.json and wrangler.jsonc appear, choose Add file, then Upload files.
4. Drag all files from inside the extracted folder into the upload together. Include isla-v16-upload.json. Commit them in one commit. Keep the ZIP and the enclosing folder off GitHub.
5. Leave the current Cloudflare Worker, wrangler.jsonc, secrets and bindings in place. Use the existing npm run build and npx wrangler deploy commands. No reset or manual database change is needed.
6. Once the build succeeds, reload the game. Look for V2.7, open Map Maker and try a new map. Check a saved draft before editing it. Close stale editor tabs after saving. Avoid clearing site data since guest maps are stored on this device.

The Complete Source ZIP is a separate backup of the application files. It excludes the deployment-specific wrangler.jsonc, secrets and account data. Retain your current configuration separately.
If Cloudflare reports a missing or different file, check the branch and upload every file in the update together. The manifest checks the exact contents. Do not edit it by hand.

Offline on a phone, tablet or computer

Open ISLA-V2.7-Offline.html in a browser with JavaScript and WebGL. It contains the game in one file. For a mobile HTML viewer, import the HTML file or paste the entire contents of ISLA-V2.7-Offline-PASTE-SMALL-No-Music.txt. Run the preview in landscape for extra room.
A viewer that blocks storage will keep your maps for that session only. Closing or refreshing the preview can remove them. Local saves also depend on which browser, viewer and file address you use. Keep your earlier offline file. Online accounts, community maps and rooms remain exclusive to the hosted game. Local split screen remains available offline.

Using V2.7

Your maps still have 50 slots. New map picks the first free one. Choose All 50 slots to pick a specific number. Change template from the size screen to return to your templates. Your 40 saved merges, nested groups, map format and 10,000-part limit remain in place.

The top bar shows save status and your object count. Tap the count for the limits. Use Save, then wait until it finishes. If you edited the same online draft on another device, Save a copy can keep both versions in separate original-map slots. Copies of other people's maps keep their attribution. If a conflict appears, keep the editor open until you save the version you want. In Pause, Map cover lets you pin the current cropped view or resume automatic previews. Save and exit asks for a name on the first exit.

Build
Choose a tile, then tap to place. Drag to pan or orbit. Search, category, placement lock and road surface carry through Undo and Redo. Only compatible tiles show the road surface choice. Choose Parked to place a stationary traffic car off-road. The time button opens the clock and day/night switch. On phones the small tray arrow folds and reopens the controls. Swipe up on it to enlarge the tray. Tapping the current tab also folds or reopens it.

Terrain
Raise, Lower, Smooth, Flatten and Set land sculpt the ground. Water and Lava lower the bed. Use Set land to create islands. Precise lets you tap a square and adjust its exact elevation and hill radius. Paint opens textures. Radius 0.5 paints one square. Brush settings change with your tool. If you pan or orbit, tap Brush to resume sculpting.

Edit and Merges
Tap an object and drag the arrows. Use Scale and Rotate with exact inputs. Select the starting diamond to adjust its heading. Sign and text edits apply when you leave the text field. Open Selection to use Tap Multiselect or Box Multiselect. Deselect clears a selection. The separate trash deletes selected parts. Erase turns taps into immediate removal. Undo remains at the top. The starting diamond stays separate from groups.

Merge in map groups selected objects. Unmerge splits one layer. Edit Group opens a merge. Done exits it. Locked parts and special items can anchor the group. The + in Merges saves a reusable independent copy. Search your library or choose Grid for an overview. Select a merge in Edit before choosing Update Merge from the three dots. Rename and Delete are there too.

Step cycles through 1 m, 0.25 m and 0.01 m or the equivalent in your preferred units. Duplicate begins one meter from its source and moves relative to it. Paste keeps your last explicit Copy. Move a single road, bridge or fence close to another placed part and choose Connect when the preview appears. Bridges still use two endpoints and their own automatic connections. The Road Mania background grid is separate from placed pieces.

Test
Choose Test from here for a temporary spot or Start at diamond for the original start. Tap a road, suitable platform or ground before turning the arrow. Back to editor restores your workspace. The house opens Map Maker home. On a narrow display, look in Pause for Garage and, offline, Local multiplayer. Owner playtests use a temporary private snapshot. Only publish when you intend to change the live map.
