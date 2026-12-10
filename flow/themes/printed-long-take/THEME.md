# printed-long-take

A three-dimensional landscape printed as a scratchboard: every surface is either paper carrying ink cuts or ink carrying paper cuts, there is one red for one small subject and a warm yellow only for light. The cuts are fixed in the world (or, for the sky, in direction space), so when the camera travels the layers slide past one another like a printed diorama, and the whole story is one unbroken move. Ported from Lemo-Opuscar `styles/printed-long-take/demo` (MIT): `look.js` is the film's materials file, unchanged; the print pass, the sprite and mesh helpers and the carved type are cut out of the film's other files into `engine.js`. The film's valley, river, bridge, cranes, board, timeline, voice and sound are not here. The style's own document is `STYLE.md` beside this file: read §2 (two kinds of field), §3 (one red), §6 (camera) and §10 (rules for a new material) before drawing. The picture is WebGL (three.js) printed into the flow's canvas; the red mark and every word are drawn on the canvas afterwards.

## Engine

| File | What it gives |
|---|---|
| `look.js` | the inks `C` and shared uniforms `U` (`uL` the one light, `uWarm`, `uSun`, `uCam`); `carveMat(scale)` for any faceted solid (cuts down the fall line; lower `scale` for far mountains so they do not go grey); `skyMat` (rows of constant elevation; `uFront` carves the dawn, `uDense` day, `uStars`, two GL type plates); `groundMat(mask, rect)` (snow with drift strokes, water cut out); `waterMat` (ink with ripple cuts across the flow, needs `aRiv`); `billboardMat`, `crownMat`, `toonMat`, `woodMat`, `concreteMat` (both paint top faces as snow), `inkMat`, `paperMat`, `hullMat` |
| `engine.js` | `makePrinter(w, h)` → `frame(scene, camera, { t, white, peel, fresh, under })` returns the printed canvas (paper fibre, ink mottling, 12 Hz blotches and flicker, vignette; `white` the steam whiteout, `peel` a sheet lifted onto `under`, `fresh` ink not yet taken); `volcano(cx, cz, h, r, seed, crater, mat)`; `ridge(x0, x1, z, hMin, hMax, seed, mat)` a forest band of ink pines; `riverMask` and `riverPlane` for a channel of water; `billboards` + `fillBoards` for instanced sprites; `cut` (the knife stroke on canvas), `mistAtlas`, `sunCanvas`, `moonCanvas`, `carvedText`, `skyTypeCanvas`; `sunDir`, `skyPoint`, `toScreen`; on the flow canvas `stab(g, x, y, r, minPx)` (the one red) and `plate(g, read, id, text, x, y, px, amt, seed)` (a plate of type in the sky) |

Units are metres, north is −z. The sky is a sphere that follows the camera (`sky.position.copy(camera.position)`), and `U.uCam` must be set every frame. A sun or moon is a sprite placed 7000 m along its direction from the camera.

Software rendering: the starter prints at two thirds of the frame size without supersampling (the film rendered at 2×) and scales the picture up into the flow canvas; at full size one `check` took over three minutes.

## Words

Words live in the world: a plate of type cut into the sky (`plate`, anchored through `skyPoint` + `toScreen`, so it rides with the sky), or letters carved on a board or plate in the scene. They are cut left to right (`amt` 0 → 1) and taken back the same way (1 → 2); a plate is registered with `read()` only while fully cut. Only keywords and numbers, left-aligned, at most three sizes in a frame, no title cards. Korean is set in the canvas font in paper on an ink plate: the film's type was also canvas text, so nothing is lost.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| the sky carved open | the night sky is cut from the horizon up, row by row, the newest row still running across; stars go, the sun clears the hills | something is being worked through, and it ends in light | `skyMat.uFront` rising, `uStars` falling, `uDense`, `U.uWarm`, `uSun` |
| one red waking | in a print of ink and paper, the red appears point by point | the ones that matter, switching on | `stab` per subject, appearing on a stagger |
| through the steam | the take passes through paper cuts that eat the frame for under half a second; the other side is another place or scale | a change of level, of place, of time | `frame(..., { white })`, `mistAtlas` billboards on the path |
| the same place printed again | a locked frame; the top sheet peels from the corner to show the next print, its ink not quite taken | before and after; the same thing in a later year | `frame(..., { peel, fresh, under: [sceneB, cameraB] })` |
| words cut into the world | a count or a name carved on a board, a plate, a hull, while the camera holds | the fact, stated once | `carvedText` on a canvas texture on a mesh, a hold in the camera track |
| a plate of type in the sky | an ink block cleared from the sky, paper letters cut in | the title, the step, the answer | `plate` (on the flow canvas) or `skyMat` `tType1/2` |
| the arrival | the one red subject travels in across the layers and stops at its place | a thing received | a mesh moved with an ease-out, the red drawn over it |
| rise to the opening angle | the camera climbs and pulls back until the place is whole again | the conclusion; what changed | the camera track ending high and slow |

## Camera

One continuous move per flow: a high wide sinking in, a low glide over water or snow with foreground posts rushing past, a long-lens hold on words, a pass through a structure or through steam, a locked frame for a print peeled again, a rise and pull back. Keep the horizon on a third and the pitch shallow so the sky stays in frame while words are in it. Allowed changes of framing: through a structure, through steam (paper, under half a second), a sheet peeled, a seal. No fades, dissolves, slides or zoom cuts.

## Motion numbers

- The print pass steps its flicker and blotches at 12 Hz (`floor(t*12)/12`) whatever the output rate.
- The camera keeps momentum through its keys and decelerates into every hold; no bounce, no shake except one frame for an impact.
- The steam whiteout lasts under 0.5 s. A sheet peels in about 0.3 s; the fresh ink settles over about 0.7 s.
- The dawn carving in the film rose 0.6 rad of sky over about 6 s; a 4 s flow does it in about 2 s.
- Mountains, horizon, sky texture and trees never move.

## What breaks it

Grey: smooth shading, gradients, or fine cuts at distance averaging to grey (space the cuts for the distance, fade them to the field's value). A second accent colour, or the red on more than one subject. Cuts spaced in screen space, which swim when the camera moves. Fewer than three layers in a held frame, or a blank field of paper. The subject on the same value as what is behind it. Small things at real scale vanishing in a wide frame (draw them larger, as a printmaker would). The camera passing through posts or trees. Centred title cards, a fade to black.

## Fonts

`"Noto Serif CJK KR"` 700 for every word (the film used Noto Serif SC 700, which is not installed).
