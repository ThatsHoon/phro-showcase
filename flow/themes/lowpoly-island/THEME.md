# lowpoly-island

A small faceted world floating in a faceted sea, seen through an orthographic camera at an isometric angle. Everything is a block: hex tile columns, box houses with prism roofs, cone and icosahedron trees. Nothing has a texture; the light tells the time, and in the dark only lit blocks keep their colour. Things do not move in: they arrive, each with its own bounce. Ported from Lemo-Opuscar `styles/lowpoly-island/demo` (MIT), drawn with three.js. The style's own document is `STYLE.md` beside this file: read §5 (arrival curves) and §6 (camera) before drawing.

What changed in the port, and why: the demo's helpers live inside the film's files, and its picture goes through a float composer (GTAO, depth haze, tilt-shift, bloom) and a shader sea, which software WebGL cannot afford. `engine.js` is the reusable part cut out and made light: Lambert flat-shaded materials, a sea displaced on the CPU, the sky and stars drawn on the 2D canvas over the far part of the frame (with an orthographic camera, distance on the sea is height on the screen), and the glow of a lit block drawn as a 2D halo. Missing against the style: ambient occlusion in the seams, tilt-shift, the shallow-water map, the light beam.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `makeIsland({ w, h })` → `{ scene, shoot(g, { t, target, az, el, fh, day }), toScreen(p), glow(g, p, r, alpha) }` |
| | layout: `hex2w(q, r)`, `hdist(q, r)` |
| | pieces: `tile(kind, h, seed)` (`sand`, `grass`, `grass2`, `rock`), `house(i, floors)` → `{ root, parts, win }`, `tree(kind, s)` (`pine`, `palm`, `leaf`), `lamp()` → `{ g, bulb }`, `mat(hex)`, `jit`, `PAL` |
| | arrivals: `rise(s)`, `drop(s)`, `pop(s)`, and the appliers `riseTile(tile, s)`, `dropPart(part, s)`; `lit(material, 0..1)` |
| | `tileIcon(g, x, y, size, top)`: the small tile beside a subtitle |

A flow builds its world once in `setup` and gives every piece a time `at` when it settles. In `draw` it applies the curves with `s = t - at`, then calls `isle.shoot(g, …)`, then draws glows and words on `g`. `day` is 0 for day, 0.5 dusk, 1 night. The page needs the import map for `three` (see `starter/index.html`).

## Words

No box. Warm white `#fffdf8` with a soft navy drop shadow, centred low, a small tile icon to the left whose top colour follows the time of day (grass by day, orange at dusk, window yellow at night). A word arrives like a tile: it rises a few pixels and settles. Keep words out of the top 40 % of the frame, where the sky is laid. Register with `read()`.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| ground rises | tiles come up out of the sea one per slot, each with a surf ring | material arriving; a base being laid | `tile`, `riseTile`, staggered `at` |
| stack | floors fall one on another and a roof closes the pile, each landing squashed | work done in ordered steps | `house().parts`, `dropPart` |
| pop | trees, lamps, small things appear with a quarter of overshoot | detail that follows once the main thing stands | `pop` on `scale` |
| light as clock | the sun swings and warms, every facet changes colour, the sea goes violet | time passing; before and after | `day` in `shoot` |
| lit blocks in the dark | night; windows and lamps come on one by one and are the only colour left | what is alive, what answered, what passed | `lit(win, a)`, `glow` |
| turntable | the azimuth sweeps while things arrive | the thing seen from every side as it is made | `az` in `shoot` |
| pure zoom | the frustum grows until the island is a speck, or shrinks to one tile | one among many; a detail in its context | `fh` in `shoot` |
| lateral truck | the target slides along a row of tiles | a list, a sequence in order | `target` in `shoot` |

## Camera

Orthographic, always. The zoom is the frustum height `fh`: 5 to 7 for a close look at one arrival, 9 to 16 for a whole island, far more for a scale reveal. Azimuth 45° is home; sweep it for a turntable. Elevation 30° for building, 20 to 27° at night so the sky band widens, 50° when it should read as a map. No perspective, no fov, no dissolves; cut hard or let the light change.

## Motion numbers

- Rise: 0.5 s cubic ease up, then `sin(13 s)·e^(−7 s)·0.18` of overshoot; the surf ring flashes 0.12 s before it settles.
- Drop: 2.4 units in 0.22 s (ease-in), bounce `|sin(15 s)|·e^(−9 s)·0.22`, squash `1 − 0.16·e^(−12 s)·cos(26 s)` on Y with the volume kept.
- Pop: `1 − e^(−9 s)·cos(17 s)`, about a quarter over.
- One arrival per slot: 0.08 to 0.3 s apart, never two at once. Speed up by putting them closer, not by making each faster.
- A day-to-night change takes 0.7 s or more.

## What breaks it

Perspective. Smooth shading, textures, outlines, black. Pieces that slide or fade in instead of arriving. Two pieces landing at the same instant. A night where everything stays lit. Anything tall in the top 40 % of the frame (it goes into the haze). A camera so close that the sea plane's edge shows (keep `fh` under about 30 with the 70-unit sea).

## Fonts

`"Noto Sans KR"` 600 (falls back to `"Noto Sans CJK KR"`), 48 px. The demo's faces (Quicksand, Josefin Sans) are not installed and have no Korean.
