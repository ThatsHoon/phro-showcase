# papercut-red

Red window-flower paper-cuts on a paper ground. Every shape is a piece of paper cut with scissors and laid flat on another sheet: there are no strokes and no shading, and all detail is what was cut away. Pieces have grain, a light and a dark cut edge and a tight shadow; the signature is a sheet folded three times, cut once and opened into an eight-fold rosette. Ported from Lemo-Opuscar `styles/papercut-red/demo` (MIT): `motifs.js`, `rig.js`, `tuanhua.js` and `light.js` are unchanged; `paper.js` only asks for software canvases; `fold.js` takes its times from `setFoldTimes` and carries its own scissors; `hud.js` uses an installed Korean face and exports the banner strip. The film's girl, monster, village, story, voice and sound are not here. The style's own document is `STYLE.md` beside this file: read §2 (materials), §5 (motion) and §9 (pitfalls) before drawing.

Units are the piece's own; the rosette and the folding sheet have radius or half side `TR` = 400. The engine's working canvases are 1920x1080, so the theme is `wide` only.

## Engine

| File | What it gives |
|---|---|
| `paper.js` | `PAL`; `piece(box, draw, opt)` renders a cut piece to a texture with grain and cut edges; inside `draw`: `fill`, `cut`, `cutLine`, `cutTaper`, `inset` (the double outline), `within`; outlines with `P` (smooth, hand wobble), `Pl` (straight, wobble), `curve`, `wob`, `ellipsePoly`, `trace`; `fillPaper(g, 'rice' or 'indigo' or 'ink', x, y, w, h, C)` the ground; `paperShadow`, `noShadow`; `transmitOf`, `holesOf` for backlight |
| `motifs.js` | the folk cuts: `sawRow`, `sawEdge`, `crescent`, `crescentRows`, `swirl`, `doubleSwirl`, `cloudCut`, `plum`, `rosette`, `coin`, `dots`, `strands`, `taper` |
| `rig.js` | 2D matrices `mul`, `T`, `R`, `S`, `ap`; `put(g, piece, M, opt)` places a piece with its shadow (it sets the transform itself: pass absolute matrices); `solveRig(parts, root, pose)` for jointed figures |
| `tuanhua.js` | the rosette: one 45 degree wedge mirrored eight times. `tuanhua(K, col)` the whole piece, `wedgeFlat`, `wedgeCuts`, `tuanhuaHoles`, `D4`, `TR`, `outerR` |
| `fold.js` | `setFoldTimes({ folds, foldDur, cut0, cut1, unfolds, unfoldDur, bloom })`, `drawFold(g, t)` draws the table and the whole fold, cut, unfold sequence and returns the camera matrix; `camFold(t)`; `drawScissors(g, M, ang, open)` |
| `light.js` | night: `beginLight`, `pool`, `lightImage`, `lightMasked`, `applyLight`, `glowWindow` (a backlit piece), `bloom`, `rays`, `addMasked` (a pattern projected on one layer) |
| `hud.js` | `textPiece(s, size, weight, col)` cut-out letters; `banner(text)` and `drawBanner(g, text, cx, cy, t, t0, { scale, read, id })` the pasted strip; `FONTS` for `defineFlow` |


## Words

Words are paper too. Must-read Korean goes on a banner strip: dark red paper with sawtooth edges and swallow-tail ends, cream type 44 px (x `scale`), dropped in on two 12 fps steps; `drawBanner` registers it once it has landed. A title can be cut-out letters from `textPiece`, popped in piece by piece with `put`. The face is `"Noto Serif KR"`.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| fold, cut, unfold | a sheet folds three times, scissors cut one path, three unfolds open a full rosette | one act becomes many | `setFoldTimes`, `drawFold` |
| holes are light | a piece lit from behind glows, its holes throw the pattern on the ground | what is inside shines through | `beginLight`, `glowWindow`, `lightImage` with `tuanhuaHoles`, `applyLight`, `bloom` |
| symmetry replicates | a motif of the rosette lifts off and lands as many copies | spreading, copies of one design | `piece` motifs placed with `put` under `D4` |
| scraps have a future | the offcuts of the cut come back as something else | leftovers add up | small `piece` triangles with `paperShadow` |
| one flat sheet | a ridge of the ground layer stands up and is a thing | the setting and the subject are the same stuff | layers of `piece` in tones one step apart, `put` |
| jointed figure | a profile cut-out with riveted limbs, stepping at 12 fps | someone acts | `solveRig`, `put` |
| pasted strip | a red banner drops onto the picture in two steps | a name, a step | `drawBanner` |
| sheet peel or page turn | the top sheet lifts from a corner and shows the next | time or place changes | a clipped layer with the back colour `PAL.back` |

## Camera

Layers stay parallel to the screen; depth is parallax and paper tone, never perspective. Top-down on the table for the craft (fixed for folds, following the scissor tip for the cut, pulling out with the unfolds), a locked front view for an emblem, a slow pan across layers, a push toward one lit piece and a pull back to many. Changes of picture are paper actions (fold, peel, a sheet flying off), not dissolves.

## Motion numbers

- Figures and pasted strips step at 12 fps; camera, light and flying pieces move on every frame.
- A fold takes 0.55 s in the film (0.42 in the starter), each on a beat; an unfold 0.2 s, three of them 0.2 to 0.25 s apart; the bloom is a 7 percent scale bump with a warm flash.
- Scissors open and close every 0.25 s and drop a scrap each time; a scrap settles in 0.7 s. The cut reveals the pattern through circles of radius 62 units along the path.
- A pop is 1.15x for one step. Paper shadow: offset 2.6 / 3.6 px, blur 5 px, times the zoom.

## What breaks it

Red figures on a red ground (use another paper family for the ground, tones one step apart for near and far); strokes, gradients or outlines; a closed ring cut that would drop its centre; a flat squashed flap instead of a fold; blank frames between two paper actions; a GPU frame canvas (see Engine); `put` inside an enclosing `translate`, which it ignores.

## Fonts

`"Noto Serif KR"` 700 on strips, 900 for cut-out letters. The demo's Latin serif and brush face are not installed.
