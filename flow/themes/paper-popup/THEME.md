# paper-popup

A pop-up book open on a wooden desk. Everything in the book is a flat cut-paper card with a dark-brown ink outline, one hard crescent of shade, a thick off-white border and a grey cardboard edge; cards lie on the page and spring up around their bottom edge, and the real lamp throws shadows in the shape of the cut-outs. A macro lens keeps the paper actors sharp and lets the near and far pieces go soft. Ported from Lemo-Opuscar `styles/paper-popup/demo` (MIT) on three.js 0.170 (`/vendor/three`): `lib.js`, `paper.js`, `book.js`, `cutmesh.js` and `post.js` are the demo's files with a credit line on top (in `post.js` the depth-of-field gather takes 32 taps instead of 64); `props.js` is the static-prop half of the demo's `art.js`; `engine.js` holds the room, the lights, the pop-up scheduler and the frame printer cut out of `main.js` and `sets.js`. The sprite, the crumpled monster, the whale, the four spreads, the story, subtitles, HUD and sound are not here. The style's own document is `STYLE.md` beside this file: read §2 (materials), §5 (motion) and §9 (pitfalls) before drawing.

## Engine

| File | What it gives |
|---|---|
| `book.js` | `makeBook({ c, m })` → `{ root, stage, sky, groundMat, backMat, leafFront, leafBack, setOpen(θ), setLeaf(u) }`; `BW` 0.44 m, `BD` 0.30 m; `texOf(canvas)`. `stage` is the page (x across, z from the spine toward the reader, y up), `sky` the standing backdrop |
| `cutmesh.js` | `cutMesh(item)` → a card with the art in front, plain paper behind, and a shadow cut to its silhouette; `blobShadow`, `thread` (strings), `particles` |
| `paper.js` | `finishCut` (border, edge, grain), `paperFill`, `crescent`, `blob`, `sh` (fill + ink), `smoothOpen`/`smoothClosed`, `INK`, `GRAIN` |
| `props.js` | `cut(wm, hm, draw)` and ready props at 5200 px/m: `hill`, `lolliTree`, `pine`, `bush`, `flower`, `mushHouse`, `door`, `windowGlow`, `sunOnStick`, `cloud`, `sign`, `fence`, `waveStrip`, `boat`, `moon`, `star`, `island`, `mushroom`, `log`, `fern`, `sketchTree`, `sketchHouse`, `leafBit`, `bang` |
| `post.js` | `makePost` → hand-made depth of field, bloom, vignette with warmth, output |
| `lib.js` | `seg`, `ss`, `eio`, `eo`, `back`, `spring`, `track` (monotone keyframes), `env`, `mulberry` |
| `engine.js` | `room(W, H, { scale, lampShadow, shadow, bloom, aniso, env, sun, lamp, hemi })` → `{ scene, cam, aim(keys, { fov, aper, maxCoc, focus }), print(g), lamp, sun }`; `page(fn, colour)` a page canvas with `gx`/`gz`; `pop(list, parent, item, x, y, z, { t0, tf, dir, sway })`, `popAt(t0, z)`, `updatePops(list, t)`; `toFrame(cam, obj, W, H, offset)`; `bubble(g, read, id, text, x, y, tailX, tailY, p)` |

A flow builds the room, the book, its page canvases and its pop-up list in `setup`, then in `draw` sets `groundMat.map` / `backMat.map`, `setLeaf`, `updatePops(list, t)`, the camera with `aim`, calls `print(g)`, and draws its bubbles on `g` last.

## Words

Words live in speech bubbles: a white card with an ink outline and a tail drawn each frame to the piece that speaks, popping in with an overshoot (`bubble`). They are drawn on the 2D canvas after the print in `"Noto Sans CJK KR"` 700 and registered with `read()` once landed. One bubble at a time; a sign on a post (`sign`) is the other place for a word, but a word printed into the 3D scene cannot be registered, so must-read words go in bubbles.

## Moves

| Move | The picture | What it says | Built with |
|---|---|---|---|
| the book opens | the cover swings up and becomes the backdrop, the world rises piece by piece | a beginning, a launch | `setOpen(π/2 · eio)`, `pop` with `popAt` |
| page turn | a curling leaf lifts the old ground away and stands up as the new sky; old pieces fold, new ones spring | one stage becomes the next | `setLeaf(eio(u))`, map swaps, `tf` then `t0` |
| pop-up in order | pieces snap up one after another, ordered by depth | something assembled in order | `back(…, 1.7)` in `riseOf`, `popAt` |
| pull-tab mechanism | a sun on a stick rises, slats flip, a door swings on its hinge, a strip slides | a switch and its effect | groups moved from `t` (`sunOnStick`, `door`, `waveStrip`) |
| pencil to colour | an unfinished graphite page gives way to a saturated spread | a draft made real, work done | `sketchTree`, `sketchHouse` on a cream page, then coloured props |
| things on strings | clouds, stars or a sign drop from above and swing to rest | arrival, a notice | `thread`, `spring()` |
| window lights | a glowing pane appears in a house | someone is home, the result is in | `windowGlow` on a `MeshBasicMaterial` with colour above 1 |
| typed bubble | a bubble pops beside a piece with its line | the piece speaks, a step is named | `bubble` |

## Camera

One macro camera with position, target, field of view and aperture keyed with `track` (monotone cubic). Eye level with the paper (5 to 10 cm above the page, 30 to 45 cm back, aperture 2.2 to 2.5) for anything that happens to a piece; a pull up to a three-quarter view of the whole spread (aperture 1.8 to 2.0) for a page turn; a descending dolly from desk height to enter the book; a push-in on one piece; a reverse shot from inside the book to the blurred room. Transitions are page turns or the book closing; never a video dissolve inside the book.

## Motion numbers

- Pop-up: `back(seg(t, t0, t0 + .55), 1.7)`; delay `(0.30 − z) × 1.2` s from the spread's start (`popAt`; the style calls this back to front, the demo's formula delays the pieces far from the reader); far pieces lie back (`dir −1`), near ones fold forward (`dir +1`).
- Sway `sin(1.6 t + phase) × 0.01 to 0.08` rad about the base.
- Page turn: 40-segment leaf, bend `0.55 · sin(πu)`, eased with `eio`; the demo takes 2.3 s, the starter 1.3 s.
- Fold down: `1 − ss(seg(t, tf, tf + .4))`.
- Bloom about 0.2, vignette warmth 0.12, neutral tone mapping (ACES shifts paper colours).

## What breaks it

A card turned with `rotation.y` (its edge and blank back show: mirror the drawing instead), rectangle shadows (every card needs its alpha-cut depth material, which `cutMesh` gives), a near piece filling the lens with blur, black ink instead of dark brown, neon colour, rounded 3D objects among the cards, a page that goes dark as it turns (the starter sets the leaf's `emissiveMap` to its map), a video dissolve inside the book.

## Fonts

`"Noto Sans CJK KR"` 700 in the bubbles and on `sign()` and `bang()` (the demo's Fredoka, Lilita One, IM Fell English and ZCOOL KuaiLe are not installed).

## The room

The demo's room is an HDR photograph of a lounge, a scanned walnut desk and glTF props (a lamp, a plant, a tea set, a clock); none of them are in the library. Here the desk is a wood grain drawn on a canvas and the room is three's `RoomEnvironment` behind a flat warm background: the paper and its lighting are faithful, the room is plainer. Keep the camera on the book; a wide desk shot shows the difference.

## Rendering cost

Software WebGL, and `check` renders about 65 frames (about 5 minutes on a shared machine). The starter renders at 2/3 of the frame (`room(W, H, { scale: 2 / 3 })`, drawn up to the frame; bubbles are drawn at full size on top), with one shadow-casting light (`lampShadow: false`) at 512, bloom off (`bloom: false`; the demo's bloom only touched lit windows), and `print` drops every texture to anisotropy 1 before the first frame (8x filtering on a page seen at a grazing angle is the most expensive thing in the scene); a page canvas attached later gets `anisotropy = 1` from the flow. `print(g, key)` redraws the shadow map only when `key` changes: the starter's key is the exact state of every shadow caster (each card's rise and sway, the leaf, the sun), so frames where nothing casts differently (the pencil page before the turn) reuse the map and every frame is still a function of t alone. Without a key the map is redrawn every frame.
