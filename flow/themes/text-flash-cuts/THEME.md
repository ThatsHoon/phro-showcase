# text-flash-cuts

A trailer cut like early-2000s avant-garde TV anime: a word in heavy serif fills the frame for a few frames, then a piece of symbolic architecture, then a word again. Three colours only (red, black, paper white), hard-edged polygons, no blur, no gradient, no grain. The cutting is the animation. Ported from Lemo-Opuscar `styles/text-flash-cuts/demo` (MIT); the helpers were cut out of the demo's single film file into `engine.js`. The style's own document is `STYLE.md` beside this file: read §3 (colour), §4 (type), §5 (motion) and §8 (moves) before drawing.

**What is not here.** The style's characters (silhouettes, close-ups, the head tilt, the grid of faces) are generated images, and the style forbids drawing stand-ins in code. This theme carries only the code-drawn half: cards, rails, architecture, objects on a solid field, the red-black swap. A flow that needs a figure does not fit this theme.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | everything below; load as `import * as T from '/themes/text-flash-cuts/engine.js'` |

| Export | Use |
|---|---|
| `RED`, `BLK`, `WHT`, `GRY`, `PALE`, `DK`, `INK` | the whole palette. Grey is for Latin lines only; `PALE`, `DK`, `INK` are depth inside geometry |
| `SERIF`, `SANS`, `ITALIC`, `FONTS` | font stacks; pass `FONTS` to `defineFlow` |
| `FPS`, `BEAT`, `fs(frames)`, `fl(lt)` | 30 fps, 12 frames a beat; frames to seconds; frame index inside a shot |
| `shotAt(table, t)`, `playCuts(g, table, t)` | a cut table of `[f0, f1, draw(g, t, lt, o), o]` rows in frames; draws the row on screen |
| `inFrames(t, spans)` | true inside `[f0, f1]` frame spans, for accents |
| `jitter(t, amp, seed)`, `slam(f)` | per-frame whole offset; scale 1.08, 1.02, 1 on a shot's first frames |
| `cam(g, z, cx, cy, {vw, vh, dx, dy})` | world point to the centre of a view (a view narrower than the frame for a split frame) |
| `text(g, read, id, s, x, y, font, col, align)` | one line; reported to the check when `read` and `id` are given |
| `vtext(g, read, id, s, x, y, size, col, {font, lead})` | a vertical column; a full stop moves to the top right of its cell |
| `card(g, t, lt, o)` | flash card: field, giant glyph, slam and jitter; `o.box` limits it to one side of a split frame |
| `chapter(g, t, lt, o)` | chapter card in four layouts: giant glyph, vertical number, Latin line, colour bar |
| `railField(g, lt, side, w)` | the rail's field slamming in from an edge in 3 frames; returns `{ x0, w, on, fg }` |
| `rail(g, read, id, lt, side, line, en, o)` | a rail with one vertical held line, a tag and a Latin line |
| `tunnel(g, t, lt, o)` | nested window frames rushing forward; `burst` opens a white slit |
| `stairs(g, lt, z, view)` | the endless symmetric staircase, red light climbing the risers |
| `lockers(g, t, lt, o)` | a wall of doors, a push into one, its red door springing open on a letter |
| `windowWall(g, t, lt, o)` | a wall of windows tracked sideways, panes going dark, one red |
| `street(g, lt, o)`, `rain(g, t, n, col)` | a one-point night street with lamps; hard rain lines |
| `slit(g, t, lt, o)` | a red slit opening on black, the cut that replaces a black frame |
| `flip(g)` | red-black swap of the frame drawn so far |

## Words

Two classes. A flash (2 to 9 frames) is drawn with `card` and never reported: it only repeats a glyph of a word that is also held in full. A held line is drawn with `text` or `vtext` with `read` and an `id`, on a rail or on an object, and stays while the picture beside it cuts; a full-frame card over a held line resets its reading clock in the check. Korean is set in `"Noto Serif CJK KR"` 900. Never centre a word on the frame: it bleeds, sits in a corner, stands on a rail or lies on an object.

## Moves

| Move | The picture | What it says | Built with |
|---|---|---|---|
| flash card | a solid field and one giant glyph for 2 to 9 frames, between picture cuts | a word that interrupts; a countdown | `card` rows in a cut table |
| speaker rail | a full-height column at one edge holds a vertical line; the picture beside it keeps cutting | who is speaking; a ledger of what has happened | `railField` or `rail`, pictures drawn with a narrower view |
| chapter card | one enormous glyph, a vertical number, a bar cutting in | a part begins | `chapter` |
| symbolic architecture | stairs, a window tunnel, a street, a wall of doors or windows, flat and symmetric | a place reduced to its rule: effort, inevitability, many of the same | `stairs`, `tunnel`, `street`, `lockers`, `windowWall` |
| this one of many | a hard push into one cell of a grid, which turns red and opens | a choice, an arrival, the one that matters | `lockers` with `target` |
| step push | the view jumps one step closer on each beat, never tweened | effort, progress, something coming nearer | `stairs` with `z` from `Math.floor(fl(lt) / 6)` |
| count-up acceleration | numerals as cards between ever shorter pictures (9, 6, 4, 3 frames) | a launch, floors, days left | a cut table with shrinking rows |
| object on a solid field | one flat object in red, black and white, large and off centre | the product, the clue, the result | polygons after `slam` and `jitter` |
| red-black swap | for 1 to 6 frames white turns black and black turns red | an impact | `flip` with `inFrames` |
| slit | a red line opens across black | a breath between parts without a black frame | `slit` |

## Camera

Always flat and frontal. A fast symmetric push into a one-point space; a hard push into one cell of a grid; a lateral track along a wall; a push that jumps one step per beat; a subject at one edge with half the frame empty; a split frame with the rail on one side. Changes of shot are cuts, a swap of 1 to 6 frames, a tunnel rush or the slit. No dissolve, no wipe, no fully black frame.

## Motion numbers

- 30 fps on a 150 BPM grid: a beat is 12 frames, an eighth 6, a sixteenth 3. Cuts fall on the grid.
- Flash card 2 to 9 frames (the demo's opening cards are 6 each); architecture 0.3 to 1.6 s; nothing still for a second.
- Slam: scale 1.08 on frame 0, 1.02 on frame 1, then 1. Jitter 10 to 14 px on the first two frames, 1 to 3 px after, whole pixels, a new offset each frame.
- A rail slams in over 3 frames and its line counts as on screen only when the rail is complete.
- A door springs open in 4 frames and rings: `sin(30 s) * 0.06 * exp(-8 s)`.
- Speed comes from shorter shots, not faster movement.

## What breaks it

A dissolve, a fade or a tween where a cut belongs; blur, glow, gradient or grain; a fourth colour; an RGB inversion (red turns cyan); a word centred on a plain field followed by another (it reads as slides); letters animated one by one; a figure drawn in code; a held line interrupted by a full-frame card; a black silhouette against a black opening.

## Fonts

`"Noto Serif CJK KR"` 900 for cards, rails and titles (the stack names `"Noto Serif KR"` first). `"Noto Sans KR"` 900 for small tags and counters. `"P052"` italic for the single Latin line, in place of the demo's Cormorant Garamond.
