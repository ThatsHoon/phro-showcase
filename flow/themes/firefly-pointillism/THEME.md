# firefly-pointillism

A night made of soft warm dots. Black covers most of the frame and every visible thing, grass, fireflies, a guiding light and the words themselves, is a point of the same kind, differing only in colour, focus and brightness. Nothing is cut or faded: the same points pour in, circle, swirl into a new form and flash. Ported from Lemo-Opuscar `styles/firefly-pointillism/demo` (MIT). That demo is a Python renderer which is not in the clone, so `engine.js` is written fresh on the 2D canvas from `STYLE.md` §2 to §8; the film's story, rigs, voice and score are not here. Read `STYLE.md` beside this file for the colour roles (§3) and the pitfalls (§9).

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `ground(g)` the black; `light(g)` additive light until `g.restore()`; `dot(g, x, y, role, blur, a)` one point with fractional focus (0 sharp to 4 bokeh) and a halo when bright; `streak` with `SHUTTER` for motion blur; `PAL` the roles (`hero`, `mate`, `fly`, `land`, `land2`, `weather`, `star`, `title`); `textPoints`, `formPoints`, `outlinePoints`, `fit` to make words and forms out of a fixed count of points; `drift`, `breathe`, `blink`, `flash`, `land`, `out` for the life of a point; `swirl`, `pour`, `gust` for the moves; `meadow(n, horizon)` a grass hill; `view(cam, x, y, depth)` the parallax camera; `subtitle(g, read, id, text, y)` the burned-in line; eases `sm`, `eo`, `seg` |

Every position is a function of `t` and of a seeded per-point record made in `setup`. Keep the count of points the same at every time: a point that is not needed sits at brightness 0, it is never removed.

## Words

Two kinds. The main word is made of points: `textPoints(text, '900 250px "Noto Sans CJK KR"', x, y)` samples it on a jittered grid; the flow gathers its points there, then registers `box` (passed through `view`) with `read()` once the last point has landed. Steps and short notes are burned-in subtitles in `PAL.title` cream, 44 px, centred near the bottom, through `subtitle()`. Point text sits left-aligned in empty sky, never over the subject.

## Moves

| Move | The picture | What it says | Built with |
|---|---|---|---|
| pour-in | a stream of light enters from off-frame and spreads over the scene | things arriving, input coming in | `pour(path, s, lane)` with per-point delays, `streak` |
| swirl gathering | loose points circle one centre while they pull into focus and land as a form or a word | many becoming one, a job being done | `swirl(from, to, c, p)`, blur 1.5 to 0.15, `land` |
| focus pull | a cloud of large faint discs turns into small sharp points | appearing, becoming real | `dot` blur level eased from 3 to 0 |
| guiding light | the single brightest point leads the eye, waits, settles as a mark | the one thing to follow, done | a `dot` with brightness 5 to 8 and a wide halo |
| synchronous flash | a ripple of brightness runs out from one point across the field | an answer, everything heard | `flash(t, t0, distance, v)` on grass and fireflies |
| gust change of scene | wind takes the points from one side first and streaks them away | moving on, a change of place | `gust(p0, p, wind)` then a new form |
| going out | a form blown apart, its points dim to embers | loss, a thing removed | `gust` plus `out(i, p)` |
| identity swap | the same points change role without a break (a stream becomes a word) | one thing turned into another | one pool, two target lists, `fit` |

## Camera

A 2D camera on the point world with parallax by depth (`view`): slow push towards what is forming, lateral track with parallax for travel, a locked wide shot for reading, a fast pull-back to reveal how many lights answer, a whole-scene re-forming instead of a cut. Transitions happen inside the medium (a pour, a swirl, a gust); never a cut or a dissolve.

## Motion numbers

- Floating points drift on slow sines, 0.3 to 1.4 rad/s; landing uses ease-out, everything else smootherstep.
- Breathing ±22%; about one point in twelve sparkles at twice the brightness. Fireflies blink with a narrow pulse, about a quarter lit at a time.
- Flash: `1 + 2.6 exp(-((t - t0 - d/v) / 0.08)^2)`, a front speed around 1,400 to 1,500 px/s. A point flashes on landing and settles within 0.25 s.
- Shutter 1/60 s: fast flight turns into streaks by itself.
- A 250 px two-syllable Korean word sampled every 3.6 px is several thousand points; the starter (that word, 2,600 grass points, 420 fireflies, 70 bokeh) passes `check` in about 25 s.
- Background bokeh at brightness 0.1 to 0.38; near blurred grass around 0.2.

## What breaks it

Green fog (too many blurred points, the black is lost); a stream so dense it becomes a white bar; points sampled at random so strokes stop reading; text that moves after landing; a uniform band of grass with a hard top edge (use the power-law `meadow`); cold blue, wireframes, flat fills or any solid surface; new points appearing from nothing.

## Fonts

`"Noto Sans CJK KR"` 900 for words made of points (the thick strokes hold enough samples), 500 for subtitles. The demo's brush-like face (LXGW WenKai) is not installed and was not downloaded.
