# dark-documentary

A night-time science documentary told by an instrument. The world is black until a scan passes: a plane of light sweeps over the ground and the structures on it, what it touches flares, then settles into cold echoes (contour lines, range rings round the subject, a survey grid, ghost copies of the front) that fade at their own rates. Facts are readings beside their objects, written on by the same scan, in thin type. One warm colour is kept for the thing being looked for. Ported from Lemo-Opuscar `styles/dark-documentary/demo` (MIT): the scan functions, the echo shaders, the post chain and the overlay kit are cut out of the film's `main.js` and `scenes2.js` into `engine.js`; the film's Parkes terrain and telescope, Moon, globe, control room, TV picture, storm, voice, subtitles, score and end card are not here. The style's own document is `STYLE.md` beside this file: read §1, §2 (one scan function), §3 and §8 before drawing. The picture is WebGL (three.js with EffectComposer and bloom) printed into the flow's canvas; every word is drawn on the canvas.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `scanUniforms({ dir, centre, light, scale })` one set per space: `S` the front along `D`, `SP` the previous scan behind it, `BI` the front's brightness, `PR`/`PA`/`PL` a radial ping round `C` (radius, strength, trail), `RL` the subject's cold rim, `WARM` the one warm accent, `camPos`; materials `groundMat(u, { contour, ring, grid, ghost, glow, trail, fog })`, `surfMat(u, { base, gain, panel, warm })`, `lineMat(u, k, { warm })`, `edges(mesh, mat)`; `stars(n, seed)` revealed left of `skyX` (behind the beam); `makeView(w, h, { fov, bloom })` → `{ camera, frame(scene) }` (render, bloom, grade: vignette, soft shoulder, static dither); on the flow canvas `scanWrite` (text written on by a bar with a bright leading edge, registered once written), `leaderTag` (dot, leader, title, sub line), `quiet` (a soft dark patch for night frames), `spaced`, `project`, `rgba`, `COL`, `SANS`, `MONO` |

Everything is closed-form in `t`: set `S`, `PR`, `PA`, `RL`, `WARM` and the camera from `t` each frame, then `view.frame(scene)`. Anything a scan or a ping has passed counts as seen; the rest stays black. World units in the starter are metres (`scale` 1 suits a place a few hundred metres across; the film's was kilometres).

Software rendering: the starter renders at two thirds of the frame size with bloom and scales up.

## Words

One thin title (`"Noto Sans CJK KR"` 200, about 60 px) top left, never centred. Labels sit beside their object on a thin leader (`leaderTag`), numbers on the instrument; each is written on by a scan bar with a 1 px bright edge, never typed or faded in. Korean labels are 30 px light; small Latin readings (ranges, codes) are monospace texture and are not registered. A label can ride a moving instrument (the ping's front) and is wiped when the reading ends.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| the scan reveal | black; a light plane surges across; the subject exists, then settles into echoes | here is the thing, measured | `S` with eased surges plus a drift, `BI`, `RL` rising after the hit |
| sky behind the beam | stars appear only where the scan has passed | the world opens as it is surveyed | `stars`, `skyX` |
| scan rewrites time | a second scan passes and the same place is another state behind it, old labels erased | before and after, in one shot | `SP` (the old scan keeps ageing ahead of the new front) |
| radial ping | the subject becomes the source; a ring runs out over the ground, range rings flash | a search, a broadcast, a reach | `PR`, `PA`, `PL` round `C` |
| the find | the ping reaches one thing that no scan has touched, and it is the only warm thing | the answer | `surfMat`/`lineMat` with `warm`, `WARM` |
| motion echo | a moving part leaves wireframe after-images | change over time, under load | copies of `edges` with a fading `lineMat` |
| readouts written by the scan | an angle counting on an arc, a trace crossing one threshold, two quantities side by side | the measured fact | `scanWrite`, 2D arcs and traces on the flow canvas |
| pull back and up | the camera rises until the subject sits in its field of rings | scale, the summary | the camera track |

## Camera

A slow dolly with fixed orientation for a survey; low near the ground with a slow push for a machine's weight; a side medium with a slow orbit for a mechanism; a handheld close-up only for stress; a pull back and up for the summary. Keep the ground, horizon and the subject's base in frame, the camera above the terrain, and the subject at a third of the frame height at key moments. Transitions are scans: a scan that rewrites the scene, a scan wipe with a 1 px edge, a hard cut on an impact. No dissolves.

## Motion numbers

- The scan advances in eased surges on the beat (the film: 96 bpm) mixed with a steady drift, so it never stops dead.
- Echoes decay as `exp(−d/L)`; in the starter the glow length is about 40 m, the trail 170 m, the ping trail 60 m; the beam's half width a few metres.
- A ping expands as `R(1 − e^{−t/τ})` with τ about 0.6 s; its strength falls to about a third and stays.
- Text is written on in 0.25 to 0.45 s per line; lines in a block start 0.18 s apart.

## What breaks it

Ambient light (anything visible before a scan reaches it). More than one warm element in a frame, or warm used for decoration. A scan front passing right in front of the lens. Subject and labels sinking into black (give the subject its rim). Stars that flicker: sub-pixel points or a rotating camera on a star shot. Centred title pages, header strips, panels and glowing chrome (that is a HUD, not an instrument). Invented numbers on a gauge: label only real values.

## Fonts

`"Noto Sans CJK KR"` 200 for the title and 300 for labels, `"Noto Sans Mono CJK KR"` for small readings. The film used IBM Plex Sans, JetBrains Mono and Noto Sans SC, which are not installed.
