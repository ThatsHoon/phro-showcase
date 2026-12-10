# flat-space-explainer

Flat, opaque shapes on a deep night-blue ground. Every object is one colour plus one darker step, a glow is two hard discs, and a small probe whose single eye is a zoom lens leads the view: it fires a dotted line at the next stop, a yellow ring locks on it, and a ribbon in the corner says how far along we are. Ported from Lemo-Opuscar `styles/flat-space-explainer/demo` (MIT). The demo builds an SVG tree each frame from global scripts; here the helpers were cut out of `flat.js`, `orbi.js`, `heroes.js`, `film.js` and `scenes.js` into one module that draws the same shapes on the canvas. The film's levels (galaxy to virus), voice, subtitles and sound are not here. The style's own document is `STYLE.md` beside this file: read §1, §3 (what sun yellow means) and §5 before drawing.

Load it as `import * as F from '/themes/flat-space-explainer/engine.js'`.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | Everything below |

| Export | Use |
|---|---|
| `C` | The palette: `night` and its two lighter steps `n2`, `n3`; `blue`, `mint`, `coral`, `sun`, `cream`, each with a `...D` shade; `mist` for secondary text |
| `spr(t, t0, w, d)`, `wob(t, t0, w, d)`, `backE`, `kf(t, keys)`, `blink(t, t0)` | Spring step with one overshoot, decaying wobble, back ease, eased key track, a 0.22 s blink. `clamp`, `lerp`, `seg`, `eio`, `eo` are passed on from `/core/lib.js` |
| `layerOf(cam, f)`, `LAYER`, `zoomLog(z0, z1, k)`, `S0` | One camera `{ z, C: [x, y] }` with `screen = (p - C) * z + S0`. A layer takes a fraction of the zoom (`stars` 0.18, `far` 0.42, `subject` 0.75, `guide` 1) and gives `at(p)` and `draw(g, fn)` |
| `ground(g)`, `stars(g, seed, n, { t, avoid })`, `sparkle`, `halo(g, x, y, r1, r2)` | Night ground, star dots with slowly breathing sparkles, the two-ring flat glow |
| `shaded(g, path, base, shade, dx, dy)`, `twoTone(g, path, dx, dy, draw)` | The one shade step for a `Path2D`; the same for several things on one sphere (`draw(dark)` is called twice) |
| `circlePath`, `rectPath`, `blobPath(pts)`, `polar`, `disc`, `rrect`, `circleClip(g, x, y, r, fn)` | Shapes: circles, rounded rectangles, smooth closed blobs; a world drawn inside a circle |
| `orbi(g, x, y, s, P)`, `orbiLens(x, y, s, P)` | The guide and the centre of its lens. `P`: `rot`, `look`, `lid`, `smile`, `zoom`, `wide`, `sq`, `tilt`, `tl`, `tr`, `ant`, `flame`, `flick`, all numbers so poses blend |
| `dotsAB(g, t, t0, t1, A, B, gap, o)` | The sight line between two screen points: dots pop out one by one, then stream |
| `ringAt(g, read, id, t, t0, x, y, r, tag, label, lx, ly, align)` | The next-stop ring: solid ring, turning dashed ring, leader, small-caps tag over one label line |
| `ribbon(g, { x, y, L, tag, value, unit, stops, cur, p, t, t0, tLock })` | The corner instrument: readout, track, stop marks, progress |
| `wipeText(g, read, id, str, x, y, o, k)`, `riseText(g, read, id, str, x, y, o, t, t0)`, `font` | Labels wipe in left to right; big words rise through a clip with a spring |
| `fmtM(metres)` | A field of view as `[number, unit]` from light-years to nanometres |

## Words

`FONT` is `"URW Gothic"` with `"Noto Sans KR"` behind it, so Korean goes through the same calls. `wipeText`, `riseText` and the label line of `ringAt` report to the check when given `read` and an id. Titles 96 to 132 px weight 700, labels 28 to 36 px, small-caps tags 16 to 18 px with 3 px tracking in `mist` or `sun`. One label or one big number per moment.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| sight line | the guide's lens fires a dotted line at a target; the line then streams | from here to there, this is next | `orbiLens`, `dotsAB`, the guide's `zoom` and `look` |
| next-stop ring | a yellow ring falls onto a point and locks, a label wipes in beside it | this one | `ringAt` |
| through the ring | the ring grows past the frame while the next level grows inside it from a point | one level down in scale | camera `z` rising in log space, `circleClip` for the inner world |
| ribbon summary | the corner ribbon lights its stops one after another and fills | how far, the whole route | `ribbon` with `cur`, `p`, `tLock` |
| pull back from the lens | the frame starts on the eye and opens to the scene | who is looking, and at what | `zoomLog` from a high `z`, parallax layers |
| inside the lens | the view dives into the guide's own eye; the next world is in the glass | a closer look | camera centred on `orbiLens`, `circleClip` |
| true size | the guide shown once small beside an everyday thing | the real scale | `orbi` at a small `s` |
| lit stop | a dim disc takes its colour with a small bounce when reached | arrived, done | `shaded` in `n3`/`n2`, then in colour with `wob` |

## Camera

One camera for everything; whatever follows a subject (line ends, rings, labels) goes through `layerOf(cam, f).at`. Zoom runs in log space. Moves: a dolly through a ring or lens, a pull back from a close-up, a slow 2 to 5 % creep while a label is read, tracking while pulling out, a circular inset for a detail. The title, the ribbon and its readout are in screen space and never move once placed. No crossfades.

## Motion numbers

- Ring lock: spring `spr(t, t0, 15, 8.5)`, falling in from 3.6 times its radius; the dashed ring follows 0.08 s later, the label 0.3 s later.
- Sight line: 17 to 19 px between dots, each pops 0, 1.3, 1; a leg takes 0.6 to 1 s; afterwards it streams at about 14 px/s.
- Blink 0.22 s. Squash about 0.07 for 0.2 s before a release. Panels and antenna follow with `wob` (12 to 13 rad/s, damping 4 to 5), the antenna about 0.08 s late.
- Sparkles breathe 16 % at about 0.3 Hz; dots never flicker.
- Parallax: stars take 0.18 of the zoom, the subject 0.75, the guide all of it.

## What breaks it

A gradient, blur, transparency, outline or drop shadow; grey, pure black or pure white; sun yellow as a background; a soft glow instead of two hard discs; things in one frame drawn at different scales; a colour block over the eye for a smile (bend the iris with `smile`); stars under the title or the ribbon (pass `avoid`); a pose switched instead of eased.

## Fonts

`"URW Gothic"` (400 and 600, standing in for the demo's Jost) for Latin and numerals, `"Noto Sans KR"` 700 for Korean.
