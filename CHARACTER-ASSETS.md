# Character art added in the local improvements

Saved asset: `web/assets/chibi-students-3d.png`.

Generated with the built-in image generation tool. Final prompt:

> Two original adorable chibi college study buddy plush toy figurines, full body, separated in a precise 2 column 1 row sprite sheet, each centered in its own equal square cell with transparent padding. Left: friendly brown-skinned student boy with fluffy dark hair, lavender hoodie, blue trousers holding a notebook. Right: friendly brown-skinned student girl with long dark hair, mint cardigan, lavender skirt holding a notebook. Soft rounded 3D plush forms, warm friendly expressions, front facing, premium rendered toy style. No text, no floor, no shadows beyond character, actual transparent background. Both complete figures and feet visible, matching scale.

Ben 10 artwork remains pending. Both the initial sheet request and a single-character image request were rejected by the image tool with moderation_blocked. No Ben 10 artwork or placeholder was added.

Characters use rendered plush portraits with CSS gesture animations, reaction symbols, and speech lines; they are not rigged 3D models or facial animation rigs.


## Current update

The boy is Sunny and the girl is Akshu by default; Settings permits custom names for these two only.

Saved edited sheet: `web/assets/chibi-students-v2.png`. Built-in image tool edit of the original two-student sheet. Prompt: Keep the same two original student plush characters, clothes, hair, pose, proportions, style and two equal square horizontal cells; change both skin tones to a fair light warm peach complexion while preserving identity and dark hair; full figures with feet, transparent background, no text.

A new benign Ben/Gwen/Four Arms plush image request was rejected at output moderation (request ce792f93-aa61-411b-8f27-b111bb528e1b). No generated asset was returned. Instead `web/model-buddies.js` supplies stylized actual 3D toy sculptures in Three.js with idle movement and CSS room reactions. This supersedes the earlier pending note. Existing Sanrio/Chiikawa/chibi figures remain rendered plush portraits.


## Generated-portrait revision (current)

The native 3D toy figures were removed from the running app at the user's request. Character portraits now use generated assets only. New assets copied into the project:

- `web/assets/alien-x-generated.png`: Alien X, premium rendered cosmic black/star skin, white face/horns, green eyes/hourglass emblem, full-body relaxed stance. Source exec-6b26efd4-5436-4f36-8ad5-b4480de2116e.png. Requested actual transparency, full head/feet and padding, no weapons or combat. Signed-in shop only, costs 60 stars, excluded from the free starter picker.
- `web/assets/gwen-generated.png`: Gwen Tennyson in a premium rendered Alien Force style, red-orange hair, green eyes, blue/white casual top, dark trousers and white shoes, full-body relaxed friendly stance, transparent background. Source exec-98126762-1782-4dfe-ba12-696bbad7f330.png.

Earlier individual Ben Tennyson and Four Arms rendered portrait requests were rejected by the image tool at output moderation (d383399c-f227-4b0c-92b1-3f2db562a54c; 9eb755b5-43eb-4492-ac6b-59bd8043b1dd). The native figures are no longer shown. Four Arms remains unavailable in the starter picker/store pending suitable artwork. Existing ownership is preserved with an artwork-pending label.

The user supplied `web/assets/ben-tennyson-provided.png`, a transparent upper-body portrait. Ben is now available in the starter picker and store. The image naturally ends at the waist, so his room portrait shows the supplied crop. Accessory and outfit coordinates use this upper-body framing.

Store and Inventory now both preview characters, accessories, decor and homes. Previews do not equip or spend stars; explicit unlock/equip buttons perform those actions.

## Space Crew

The built-in image generation tool created `web/assets/space-crew.png` as a transparent 2 by 2 atlas. The prompt called for four original, front-facing, full-body alien mascots with the same lighting, separate square cells, clear space around the figures, and uncovered faces for accessories. Top left is Lumen, a teal axolotl with translucent gills. Top right is Cinder, an amber and plum volcanic gecko. Bottom left is Orbit, a cobalt octopus with a lavender forehead bubble. Bottom right is Quartz, a lavender pangolin with pink crystal plates. The portraits have a rendered toy look and use the room's existing gesture animations.
