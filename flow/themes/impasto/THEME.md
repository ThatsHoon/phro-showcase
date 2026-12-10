# impasto

A moving oil painting laid with a palette knife. Every mark is a stroke with a body: a slanted plane of paint, a ridge where the blade pressed, a lip where it lifted, two colours dragged together. Light rakes across the height of the paint. The picture is designed flat and value-first, then turned into strokes that never cross from one shape into the next, so it reads at thumbnail size and still has a surface up close. Paint that is not part of the action does not move. Ported from Lemo-Opuscar `styles/impasto/demo` (MIT). The film's square, cellist, crowd, score and end card are not here. The style's own document is `STYLE.md` beside this file: read §2 (value first, stroke sizes, groups), §3 (grey and colour versions of every stroke) and §9.

The renderer is WebGL2 (`impasto.js`) on its own canvas, printed into the flow's 2D canvas each frame. No three.js.

## Engine

| File | What it gives |
|---|---|
| `impasto.js` | `keep()` / `recall()` added. `new Impasto(canvas, { W, H, ss })`; `begin()`, `batch(data)` → `draw(batch, o)` for a static stroke set (`cam`, `M`, `t`, `grey`, `reveal`, `revDur`, `appear`, `appDur`, `alpha`, `run`), `drawNow(data, o)` for strokes built this frame, `texture(canvas)` + `under(tex, w, h, o)` for the underpainting, `finish(post)` (light, `norm`, `amb`, `dif`, `spec`, `ao`, `sat`, `expo`, `vig`, `contrast`); `new Strokes().push({ x, y, ang, len, wid, c, c2, type, taper, bend, skew, alpha, hgt, rev, app, seed })`, types `KNIFE`, `BRUSH`, `DAB`, `LINE`; `hex`, `mixc`, `shade`, `POST_DEFAULT`. Always pass `seed`: the default is `Math.random()` |
| `plate.js` | credit line added. `new Ref(w, h, scale)` with `.fill(path, fill, props)`, `.line`, `.text`, `.tint`: the flat reference illustration, each shape tagged `{ dir, maxR, detail, group, type, hgt, fallback }`; `paintRef(ref, { R, T, seed, rev, app })` turns it into strokes, coarse to fine; `strokePath(out, pts, o)` |
| `engine.js` | cut out of the film's files. `makeKnife({ ss })` → `{ E, lay(key, fn), print(out) }`; `plate(E, ref, o)` (strokes + underpainting); `drawPlate(E, plate, o)`; `knifeTitle(E, str, o)`; `caption(g, read, id, text, x, y, o)`; shorthands `P`, `EL`, `RR`, `lin`, `rad`; `SERIF`, `FONTS` |

A frame is: `E.begin()`, `knife.lay(key, () => drawPlate(...))` for the plates, `E.drawNow(strokes.data(), { grey: 0, run })` for what moves, `E.finish(post)`, `knife.print(out)`, then captions on the flow canvas. Build every plate in `setup`.

Speed: the software renderer pays for every stroke fragment, and a full plate is most of a frame. Two things keep a check short. `makeKnife({ ss: .5 })` lays the paint at half size and lights it at full size. `lay(key, fn)` keeps the laid paint under a key and gives it back on later frames with the same key, so only frames where the plate itself changes (a reveal wave, a paint-over) lay it again; give those a `null` key. A `Ref` at scale .5 halves the setup time.

## Words

A big word is laid in with the knife (`knifeTitle`, 150 px letters and more, in `"Noto Serif KR"` 900) and belongs to the painting; register it with `read()` over its box once its sweep has finished. Small words cannot be carried by strokes: `caption` sets them crisp on the flow canvas after the painting, in a plain serif inside a calm plane.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| colour re-laid | a grey painting; a wave of knife strokes turns it to colour from one point outward | recovery, release, the result arriving | `drawPlate` with `grey: 1`, `reveal`, per-stroke `rev(x, y)`, `revC` |
| the one coloured thing | everything grey except one object at full chroma | this one | plates `grey: 1`, the object by `drawNow` with `grey: 0` |
| motion paints | a moving object leaves knife dabs along its path, and they stay | a route, a history | `Strokes` rebuilt from the path with fixed seeds |
| raking light | the light drops to a grazing angle so every ridge shows, then settles | the peak, recognition | `finish({ light: [x, y, z] })` with z from .7 down to about .25 |
| paint-over | the next picture's strokes are laid across the old one in a sweep | a new version replaces the last | `drawPlate` with `appear`, per-stroke `app(x, y)` |
| knifed title | a word appears stroke by stroke, left to right | the name of what happened | `knifeTitle`, `appear` |
| locked frame, light moves | nothing moves but the light and one prop | time passing | a kept plate (`lay`) and `finish` params from `t` |
| macro on the paint | the camera slides close along the ridges, then pulls back to the subject | the matter itself, then what it is | `cam: { x, y, zoom }` inside the plate |

The starter shows the one coloured thing turning into colour re-laid, with the light raking at the turn.

## Camera

Slow truck and push on a wide; a push-in through a stillness; a tilt up from the ground; a pull-back from a close-up; an overhead that rotates and cranes out; the same wide twice for before and after; a locked frame where only the light moves. Keep the camera inside the painted plate or bare canvas shows. A change of picture is a paint-over sweep or a hard cut, never a dissolve.

## Motion numbers

- Smooth, no stepping. Moving things are rebuilt each frame from fixed seeds so their paint does not boil.
- A reveal wave crosses a full frame in about 1.2 s (1500 px/s here, 1.6 times slower vertically); each stroke is re-laid in .2 s.
- A knifed title sweeps in over .8 s plus .14 s per stroke.
- Strokes: 40 to 60 px planes in walls and ground, 5 to 16 px on objects, 2 to 6 px for letters. Solid objects use `run` 0 to .25.
- Light `[-.55, -.6, .7]`, `spec` .16 to .3; at the peak z falls to about .25 and `spec` rises to .4.

## What breaks it

Strokes re-seeded every frame (boiling); a background that moves for no reason; pixel gradients instead of stroke-to-stroke steps; plain rectangles for things (give silhouettes a taper, a lit side, one defining dab); the ground painted after what stands on it; grain; a dissolve between two paintings; small text in strokes; full chroma spent on the background instead of the subject.

## Fonts

The demo's Cormorant files are not shipped. `"Noto Serif KR"` 900 for knifed words and 600 for captions (installed as Noto Serif CJK KR; `SERIF` lists both names).
