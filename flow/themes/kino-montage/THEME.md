# kino-montage

Constructivist montage: the project's own captures printed as one ink-on-paper sheet with a single red, cut on a 120 BPM machine beat. Red and ink girders run on a -18° axis and carry the words, windows cut along that axis hold the material, numbers are stamped bigger than the words that explain them, and the argument is made by how pictures collide, not by illustration. Ported from Lemo-Opuscar `styles/kino-montage/demo` (MIT): the demo is one canvas page whose helpers were cut out into `engine.js`; its archive film, photographs, brochure, narration and score are not here. The style's own document is `STYLE.md` beside this file (§5 edit grammar, §6 formats, §8 moves, §12 pitfalls).

**Material.** This theme is made of real material. A flow loads the project's own captures (screens, stills, video frames) from its `assets/` with `loadImage` in `setup`, and passes each through `print()` once so it becomes the two-tone print. The starter has no captures, so it paints a plain stand-in interface in code, labelled `STAND-IN SCREEN` on its title bar; it is a placeholder, never a fake capture. Its index entry carries `"needs": ["captures"]`.

Load it as `import * as K from '/themes/kino-montage/engine.js'`. Units are frame pixels (1920x1080, `wide` only).

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `C` (red, ink, paper), `AXIS` (-18°), `WIPE_A` (72°), `BPM`, `BEAT`, `BAR`, `F` and `FONTS` (font stacks and what to load) |
| | `print(img, {lo, hi, s})`: the print grade, any image to the ink-paper two-tone; call once per capture in `setup` |
| | `slam(t, t0, d)`: 1 before `t0`, 0 once landed; multiply by a distance along the axis |
| | `band`, `slant`, `onBand`, `poly`, `withClip`: girders, windows cut along the axis, a point on a band's centre line, clipping |
| | `cover(g, img, x, y, w, h, fx, fy, zoom)`, `pick(frames, lt, speed, mode)`: fill a window; a frame of a video sequence |
| | `txt(g, read, id, s, x, y, o)`: type as structure, turned, on a block, registered with its turned box; `reg()` for a number drawn in pieces |
| | `tag(g, s, x, y)`: small mono footage tag on an ink or red tab (texture, not registered) |
| | `marker(g, x, y, w, h, p)`, `ring(g, x, y, rx, ry, p)`: the red multiply bar over a line, the hand-drawn red ellipse |
| | `flicker`, `flash`, `shake(t, hits)`, `wipe(g, p, prev, next)`: per-frame flicker inside a window, the paper flash on a cut, the hit shake, the red 72° wipe |
| | `makeFibre()`, `fibre(g, tex)`: the paper fibre multiplied over the finished frame (make once in `setup`, apply last) |

## Words

Korean display is `F.SC` at weight 900, on a solid block or along a girder, never a floating caption. Numbers and Latin display are `F.OSW` (condensed), stamped larger than the Korean beside them; an English line under a Korean block is texture and is not registered. Footage and source tags are `tag()`, small mono capitals. A label lands on red only when its ground is ink: never red on red. Register text only once it has landed (`slam(...) === 0`), or the check sees it outside the frame.

## Moves

| Move | The picture | What it says | Built with |
|---|---|---|---|
| marked, not quoted | a capture slams in tilted, a red marker crosses the exact line, then the number repeats huge in a red block | this line is the fact | `cover` in a window, `marker`, `txt` on a red block |
| count the many | captures cut faster and faster (half beat, quarter, eighth), grounds alternating red and ink, a counter jumping per cut | volume, intake, throughput | a cut list, `cover` with a push per cut, `flash`, a counter block |
| silence, then the hit | half a beat of ink with one red rivet, then everything slams at once with the frame shaking | the answer, the arrival | an ink frame, `shake` with a large hit, `slam` on every element |
| A + B | two kinds of capture alternate faster and faster until one block states what their collision means | a contrast that becomes an idea | alternating cuts, then a held `txt` block |
| grid fills | 3x3 windows light one per sixteenth in a spiral, the centre counts and lights red last | many parts, one machine | cells scaled in with `back`, `cover`, a red centre |
| staircase | windows rising along a diagonal, red triangles between them, a counter climbing to the claim | a process, stage after stage | windows at beat offsets, `poly` arrows, a counter |
| tower | strips of captures slam in from alternate sides, an ink beam under each, the camera climbing | the structure built by its parts | a floor list, `slam` from both sides, a camera `y` that follows the count |
| iris | a red circle drawn round a point on a capture becomes the aperture onto the next picture | zoom into the place that matters | `ring`, then an arc clip growing to the frame |
| result composition | the finished screen in a tall slanted window, a red wedge, the number stamped, the answer on a girder | the whole job, done | `withClip` on a slanted window, `poly` wedge, `band` + `onBand` |

## Camera

No free camera. Movement comes from the edit and from slams along the axis: a slow push inside a hold (1.00 to about 1.02 over the shot), a push per cut in an acceleration, a tilt down a tall window, a jump-in to a 1.2x crop inside a freeze with the marks scaling along. The frame shakes on hits (3 to 18 px, decaying with exp(-14·Δt)).

## Motion numbers

- 120 BPM: beat 0.5 s, bar 2 s. Every cut, slam, stamp and wipe lands on a beat, half beat or sixteenth.
- Slams 0.08 to 0.22 s, ease-out, hard stop; digits stamp one per eighth; a group ripples a sixteenth apart.
- An acceleration halves: 0.5, 0.25, 0.125 s, never shorter than three frames. Keep must-read text out of the eighth-beat cuts.
- The red wipe crosses in 0.25 s and lands on the downbeat; the paper flash lasts 1.5 frames at 35 to 80 %.
- The silence is half a bar in the film; in a 4 s flow a quarter second carries it.
- Holds keep something moving: a push, a tilt, flicker in the window, a counter.

## What breaks it

- A capture shown as it is, in colour, in a neutral frame: everything goes through `print()` and sits in a window, a strip or an iris.
- A second colour, a gradient, a shadow, a glow, a fade between scenes, a centred headline, thin rules as decoration.
- Floating captions; Korean text not on a block or a band; red type on a red ground.
- One face or one person as the hero. The collective, the many items, the machine rhythm carry it.
- Numbers that disagree with their caption at any frame; a counter without a unit.

## Fonts

- `"Noto Sans CJK KR"` 900 and 700 for Korean display (stands in for Noto Sans SC 900 of the demo).
- `"Liberation Sans Narrow"` 700 for numbers and Latin display (stands in for Oswald; condensed, same proportions of use).
- `"Liberation Mono"` 700 for tags (stands in for Space Mono).
All installed on this machine; nothing is downloaded. Load them through `K.FONTS` in `defineFlow`.
