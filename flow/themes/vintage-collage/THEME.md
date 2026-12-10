# vintage-collage

An editorial collage made on an old-paper table: torn sheets of flat colour make the space, printed matter is cut out with a thin white margin and laid on top, and every piece moves like cut-out animation, on twos, with a cut edge, a shadow that softens as it lifts and a paper back that shows when it turns over. Words are printed on their own slips (typewriter slips that type out, ransom letters slapped one per beat). Numbers become data engravings: swelling engraved lines with a thin ochre wash. Ported from Lemo-Opuscar `styles/vintage-collage/demo` (MIT); the page's compositing and motion were cut out of `demo/index.html` into `engine.js`, and the demo's Python bakes (paper, torn sheets, halftone, slips, engraving), which are not in the clone, were rewritten for the 2D canvas. The style's own document is `STYLE.md` beside this file.

**Material.** In the film the printed matter is public-domain engravings and archive photographs; a project has neither, and this theme never draws fake ones. The printed matter here is the project's own captures: a screen enters as a halftone news clipping (`halftone`, then `cutout`), the way the style treats any photograph. The starter halftones two plain stand-in screens marked "placeholder capture"; a real flow loads its captures with `loadImage` in `setup` and passes them through the same two calls.

## Engine

`import * as V from '/themes/vintage-collage/engine.js'`. World units are frame pixels at zoom 1. Bake in `setup`, draw in `draw`.

| Export | What it gives |
|---|---|
| `PAL`, `EDGE`, `BACK`, `SHADOW`, `FONT`, `FONTS` | The six-colour palette plus newsprint and fibre white; cut edge, paper back, shadow; font families and the list for `defineFlow` |
| `table(w, h, seed)` | The old-paper table: mottle, fibres, foxing |
| `torn(kind, w, h, color, seed, amp)` | A torn flat-colour sheet (`'rect'` or `'disc'`) with a white fibre fringe |
| `halftone(img, {cell})` | A capture as a 45° dot-screen clipping on newsprint |
| `cutout(img, {margin})` | Any picture with a thin, slightly torn white paper margin |
| `slip(text, {font, ink, paper})` | Text printed on its own scrap; `.text` holds the text box inside it |
| `typed(text, n, opts)` | A typewriter slip with its first `n` letters typed |
| `ransom(text, offset)` | One slip per character in rotating faces, inks and papers |
| `sprite(canvas)` | A paper piece: picture, cut edge, near and far shadow, back |
| `put(g, S, x, y, r, z, sx, s)` | Draw a piece: `z` height (shadow moves and softens), `sx` flip (negative shows the back), `s` only for a slap |
| `pose(keys, t, id)`, `putK(g, S, keys, t, id)` | Keyframed pose on twos, `[t, x, y, rot, z, sx, ease, land, scale]`, with overshoot, settle and hand jitter |
| `slide(t0, t1, x, y, r, fx, fy)`, `slap(t0, x, y, r)` | The two entrances as keyframes |
| `camTrack(keys, t)`, `applyCam(g, c)`, `toScreen(c, p)` | The rostrum camera `[t, cx, cy, z, ease]`, zoom in log space; world to frame for `read()` boxes |
| `engraving(g, x, y, w, h, k)` | A value as an engraved block grown to `k`: swelling lines, cross-hatch, ochre wash, double-rule base |
| `STEP`, `stepT`, `EASE`, `hash`, `canvasOf` | Twelve drawings a second, eases, a deterministic hash, a canvas |

## Words

All type is on paper: a slip or a ransom letter, never text floating on the frame, no outlines or glows. Korean in `"Noto Serif CJK KR"` (ransom letters alternate with `"Noto Sans CJK KR"` Black), at least 40 px on a slip. Latin titles in `"C059"`, slips and data in `"Courier 10 Pitch"`. Register a slip's text box through `toScreen` once it is fully typed or landed.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| assemble | torn sheets and clippings slide in one by one and build the scene | it is put together from pieces | `slide`, `putK`, `torn` |
| turn the sheet | a clipping lifts, turns over showing its paper back, lands as another | the same thing, changed | `pose` with `sx` 1 to -1, then a new sprite from -1 to 1 |
| cut it out | a clipping is cut and the pieces scatter, turning | one becomes many | several sprites of crops, `slide` outward with `z` |
| ransom letters | a word arrives one slapped letter per eighth note | the headline, the verdict | `ransom`, `slap` |
| typewriter slip | a blank slip lands, its letters type out | a name, a record, a fact | `slip` and a clip, or `typed` |
| data engraving | an engraved block grows, the camera rises with it | how much | `engraving`, `camTrack` |
| through the hole | the camera pushes into a shape cut in the paper and the next scene is inside | going into it | a clip path in the shape, `camTrack` |
| substitution | one cut-out is swapped for its other state | before and after | two sprites, a swap on a twos boundary |

## Camera

A rostrum over the table: push to read, pull back for scale, follow a sliding piece, whip pan along the table with a paper seam, rise along an engraving, enter a hole. 2D only, smooth every frame while the paper moves on twos. Keep the view on the table (zoom 1 or more over a table larger than the frame).

## Motion numbers

- Paper moves on twos (1/12 s); hand jitter about 0.7 px and 0.25° per drawing on moving pieces only.
- Slide in with a `back` ease and a 2 to 3 drawing settle (`land` 0.8 to 1.2°). A slap is two drawings 0.17 s apart, the first 12 % larger and lifted.
- Ransom letters one per eighth note (0.25 s at 120 BPM). Typewriter about 0.12 s a letter.
- Shadow offset 3 + 4.2 z by 4 + 5.4 z px, softening to the far shadow by z 2.2. A turn lifts to z about 2.4.

## What breaks it

Smooth software scaling, fades between pieces, easings without overshoot, a thick even white margin (a sticker), shadows from different directions, type floating off paper, more than about twenty flying pieces, old-style figures in numbers, and any engraving or archive photograph drawn to look found.

## Fonts

`"Noto Serif CJK KR"` and `"Noto Sans CJK KR"` for Korean, `"C059"` for the old-style serif, `"Courier 10 Pitch"` for the typewriter.
