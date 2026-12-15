# AFLS portrait studio

This is a reconstruction from the Sunday Ink screenshots. The V13 editor and the standalone build were previously stored under ignored work/. This checkout has no copy of those originals. Do not put unique source, presets, or decision notes there. Keep the editable files, tests, and this record under version control. A local commit still needs a remote or a separate download to survive replacement of a workspace.

## Direction from review

- Keep the strong cartoon illustration. Use a dark navy circular edge, a broad diagonal stripe in the club's second color, a warm keyline around the outside of the person, tapered inks, angular cheek shadows, hair highlights, and small halftone fades. Avoid outlines separating the hair from the forehead. Match the cream studio, tabbed controls and role comparison.
- The same person stays recognizable through role, club, age and clothing changes. Restore variety in cuts, facial hair, cheeks, chin length and width, eye spacing, brows and details. Add age lines in stages at 35 and 55.
- Eye black and nose tape belong to padded football uniforms only. Never roll either for staff. Do not let switching roles carry player equipment over. Staff examples include a headset and microphone, polo and credential, scrubs and stethoscope, suit and lapel pin.
- Expression should reflect a player's or coach's known personality without giving everyone the same mouth. Open-mouth grins should be unusual. Avoid revealing hidden data.
- Build varies subtly. Emphasize shoulder width, neck muscle, traps and arm definition with a small change in cheeks. At 350 lb the player should still read as an athlete. Try slightly larger icons in lists when integrating.
- Prospects wear school colors and generic numerals in season, compression gear with a small number in the offseason, and a suit and tie on draft day. Switch to a club jersey after the draft.
- Keep development separate from the running game. No full game build or PR requested at this stage.

## Player update pass

- Arms should hang beside the torso. The sleeve shadow belongs close to the stitched hem. Give the armpit room, carry the arm down from the pad, and taper the chest toward the cropped number. Keep the base layer absent when None is selected.
- Weight changes arm thickness, pad slope and width, neck, and cheek fullness. Height affects head size and neck exposure against the collar. The proportions are an interpretation of the review images. Compare Buffalo R554561 with bare arms, Cleveland R068061 with one compression sleeve and New England R465553 with an undershirt. Check the same player at 175 through 350 lb, then 5′6″ through 6′9″. Use the Details sliders for intermediate sizes. The build lock applies to new faces.
- Keep iris and highlight inside the eye opening, with light falling from the same side on both eyes. Locs use staggered strands with broken highlights, distinct from interwoven braids. Do not use dash patterns to draw hair. Preserve the number crop and age checks when changing scale.
- The generated grid rolls fresh identities in the current uniform. A named reference is an editable example, not a special rendering path. Preserve the shared renderer. Pick any comparison to edit it, then Undo to return.

## Visible reference IDs

| Look | Details from screenshots |
| --- | --- |
| R465553 | New England 87, age 29, cropped curls, heavy brows, close eyes, long face, short chin, white undershirt |
| S3 | San Francisco coach, 62, receding gray hair, mustache, long lean face, level brows, headset |
| R709314 | Miami medic, 28, side-swept brown bob, oval, full cheeks, long chin, arched brows |
| R894404 | Denver scout, 41, brown bun, tapered face, full cheeks, level brows |
| R852162 / R609748 | Buffalo scouts, 34 and 41, natural curls, round and oval faces, wide eyes, arched brows |
| R802396 | Miami 6, 25, side part, long lean face, arched brows, club compression on right |
| R068061 | Cleveland 81, 26, long locs, goatee, wide chin, white right sleeve |
| R846544 | Indianapolis 53, 31, high curls, stubble, nasal strip, bare arms |
| R015816 | Buffalo 25, 29, short waves, freckles, goatee, white compression sleeves |
| R554561 | Buffalo 17, 29, close fade, full beard, bare arms |
| #1265 | Indianapolis 53, long braids and black sleeves |
| #925 | Green and white 83, high flat top, white collar, dark undershirt |

IDs identify the supplied examples. They are not a recovery of the old random generator. Original screenshots are in the conversation. This record captures visible details and the feedback available in this workspace.


## Handoff for another developer

The backup branch is `backup/portrait-studio` on `carlosa512/AFLS`. Fetch and check out that branch before starting work. Keep changes confined to this branch. Do not merge or open a PR until asked.

Open `portrait-studio.html` directly in a browser. To regenerate just this page from the repository root, run `npm ci` if dependencies are absent, then `node scripts/portrait-studio.mjs`. No game build needed. Run `npx vitest run src/ui/portraits` and `npm run typecheck`. Commit source and the rebuilt standalone HTML together. Push the branch and compare the local commit with `git ls-remote origin refs/heads/backup/portrait-studio`. Give the user a separate downloadable copy, too.

- `scripts/portrait-studio.tsx` holds the controls. `scripts/portrait-looks.ts` holds the named looks. Use the numbered portraits or open the editor with `?look=R554561`. Details offers JSON save/load. Save SVG exports a drawing.
- `src/ui/portraits` contains the renderer, wardrobe, generator and tests. These changes are isolated. The running AFLS avatar components have not been replaced. Personality and draft helpers are experiments. Prioritize the base illustration and generated variety first.
- Generated players use the shorter straight and wavy cuts for the Fair, Light, and Tan swatches. Textured cuts, long braids and locs are in the other player pools. Preserve the female scout references with natural curls. Give women softer features. No player eye paint on staff.
- Art review remains open. The initial reconstruction was rejected. Do not treat early screenshots of this reconstruction as the target. Compare the original screenshots in the chat at full resolution, especially the eyes, mouth, hair, arms under the pads, jersey fold shadows and oversized half-cropped numbers. The conversation and its images are not embedded in this repository.

