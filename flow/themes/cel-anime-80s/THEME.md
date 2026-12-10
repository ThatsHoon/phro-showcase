# cel-anime-80s

A late-80s anime videotape. Four layers make the look and none can be left out: a soft airbrushed background painted once and only slid, flat hard-shaded cels with coloured outlines stepped on twos, light that glows through the frame from a separate glow canvas, and a videotape-on-CRT pass over everything. Ported from Lemo-Opuscar `styles/cel-anime-80s/demo` (MIT). The film's shots, story, rider, score and voices are not here. The style's own document is `STYLE.md` beside this file: read §2 (cel rendering, light), §5 (what steps and what does not) and §6 (camera).

The CRT pass is WebGL2 (`post.js`), drawn to its own canvas and printed into the flow's 2D canvas each frame. No three.js. In the render browser WebGL runs in software and this pass is most of a frame's cost: `makeTape({ scale: .5 })` runs it at half size and puts the scanlines and grille on at output pixels, which is what the starter does (about a quarter of the time; the picture is a little softer, as tape is). `scale: 1` is the demo's pass unchanged.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | Cut out of the film's files. `makeTape({ scale })` gives `{ g, e, sub, begin(), layer(fn, o), print(out, t, over) }`: `g` the picture, `e` the glow (emitters only, on black), `sub` the subtitle layer. `frame(tape, z, cx, cy)` / `unframe(tape)` one camera for picture and glow. `lightBands(c, t, o)`, `impact(tape, fn, o)`, `flicker(lt)`, `chromeTitle(tape, text, x, y, size, o)`, `sweep(tape, x, y0, h)`, `subtitle(tape, read, id, text, o)`, `f12`, `q12`, `q8`, `KR`, `LATIN`, `FONTS` |
| `cel.js` | unchanged (every copied file carries one added credit line). `cel(g, pts, o)` flat fill + hard shadow (`so`) + hard highlight (`ho`) + rim light (`rim`) + coloured line; `path` (smooth and sharp corners), `poly`, `line`, `ribbon` + `flutter` (hair, cloth, tails), `airbrush`, `vgrad`, `canvas`, `rng`, `hash`, `mix`, `rgba`, `W`, `H` |
| `pal.js` | unchanged. `PAL.day`, `.night`, `.dawn`, `.sil`, `.backlit`: one colour model per lighting, each entry `{ f, s, h, l }` (fill, shadow, highlight, line). `palette(name)`, `LIGHTS`, `BASE` |
| `bg.js` | sign fonts changed. `streetPlate`, `skylinePlate` (night or dawn) return `{ c, e, w, h }`, a colour plate and its glow plate; `smear` (pan blur), `reflectPlate` (wet ground), `drawLoop` (looping pan), `tallFar`, `tallNear` (tall plates for a crane move), `NEON` |
| `fx.js` | unchanged. `rain`, `splashes`, `speedLines` (`type: 'radial'` or horizontal), `flare`, `lamp`, `trail` |
| `post.js` | unchanged. `makePost(canvas)` → `render(scene, glow, frame, subs, over)`: bloom from the glow, halation, grade, chroma bleed, scanlines, grille, corners, noise; `power` (switch-on) and `track` (tracking noise) |
| `head80.js` | credit line added, otherwise unchanged. `head80(g, P, o)`: the demo's 80s head in three views with expressions (`EXPR`). Not used by the starter and not rendered by me: try it on a model sheet before a shot |

A frame is always: `tape.begin()`, paint plates on `g` and their glow plates on `e` with the same offsets, `tape.layer(c => …)` for each cel, lights on `e`, text, `tape.print(out, t, over)`.

## Words

Must-read words are either a tape subtitle (`subtitle`, cream-yellow, dark outline, bottom centre, 60 px) or a backlit title (`chromeTitle`). The subtitle is drawn on `sub`, which is laid over the graded picture and under the scanlines (on the flow canvas at `scale` below 1, inside the pass at 1), so it stays sharp. The title is part of the picture and the glow, because it has to shine; keep its glow fill low or the chrome bands burn out. Both are registered with `read()`. Sign words on the plates are texture (generic words, some Japanese) and are not registered.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| small hero, big world | one flat cel, a few colours, against a wide painted street or sky | one job in a large system | `streetPlate` / `skylinePlate`, `tape.layer` |
| speed grammar | plates loop past with a pan blur, horizontal lines, a light trail; the cel only bobs on twos | in transit, under pressure | `smear`, `drawLoop`, `speedLines`, `trail`, `q12` |
| light-band sweep | coloured bands cross a held cel; the drawing does not move | being read, scanned, passing through | `lightBands` inside `layer` |
| impact frame | two frames: a flat silhouette on radial lines, then a white flash, then the result | the instant it lands | `impact`, a white fill, `flare` |
| stillness | after speed, a held cel and a slow push-in; only a ribbon cycles | the outcome, a breath | `frame`, `flutter` on a 6-drawing cycle |
| backlit title | chrome letters flicker on at 12 fps, a light bar runs across, a star glint | the result, the name | `flicker`, `chromeTitle`, `sweep`, `flare` |
| colour-model change | the same composition painted in another hour | before and after | plates in `'dawn'`, `PAL.dawn` |
| tape punctuation | a few frames of tearing and a rolling band, or the picture switching on from a line | a cut in time, a replay | `print(out, t, { track })`, `{ power }` |

The starter shows speed grammar turning into an impact frame and a backlit title.

## Camera

Side tracking with three or four parallax layers; a crane down a tall plate; a held close shot with light bands; an insert on one object; a slow push-in on a held cel; radial lines and a one-beat freeze. The camera, light sweeps and flares run on ones; only cels step. Changes of framing are cuts, a white flash or an impact frame, never a dissolve.

## Motion numbers

- Cels on twos (`f12`, `q12`), acting on threes (`q8`). A bounce is a few pixels of 12 fps jitter. Cloth: a 4-drawing cycle in motion, 6 when calm.
- Impact frame 2 frames (1/12 s), white flash 2 frames, then a white haze that decays in about a quarter second.
- A title flickers dark, weak, dark, stronger, steady over five 12 fps steps; its light bar crosses in about 0.9 s.
- Street plate about 900 px/s at cruising, 2200 px/s at the rush; the far skyline moves at under a tenth of that. Pan blur about 16 px.
- CRT: scanlines 3 px at 0.18, grille 0.06, chroma bleed 7 px, corners 0.28, bloom 0.85 (1.1 on a flash, 0.4 on an impact frame).

## What breaks it

Gradients inside a cel; black or uniform outlines; a cel that moves smoothly on ones; glow drawn on the picture instead of the glow canvas (white cels turn pink); a cel not drawn through `layer` (neon shines through it); a wide rim light on a thin shape; a title filled so bright on the glow that the chrome bands burn out; film dust or scratches (this is tape); a dissolve; text in the bottom 120 px other than the subtitle.

## Fonts

The demo's Kanit, Dela Gothic One and Barlow files are not shipped. Titles and subtitles: `"Noto Sans KR"` 900 and 700 for Korean (sheared by `chromeTitle`, since it has no italic), `"Ubuntu Sans"` italic 800 and 600 for Latin. Plate signs: `"Noto Sans CJK JP"` 900 and `"Ubuntu Sans"` italic 800.
