# pip-simulation

A crowd of small flocked characters, the Pips, stands on a warm paper lab board, and each one is one real individual of a deterministic run: its colour is the trait being studied, its fate is decided by the rule, and the count on screen is counted from the run. The camera drops to one Pip's face and rises to the whole board; charts are printed on the board or made of the Pips themselves; type sits on clean haze beside it. Ported from Lemo-Opuscar `styles/pip-simulation/demo` (MIT): the Pip (`blob.js`), the palette and the post are copied unchanged, the stage lost only its page wiring, and the lab, camera, acting and type helpers are cut out of the film into `engine.js`. The film's simulation (speed against energy over 20 generations), its story, voice, subtitles, sound events, histogram and end card are not here. The style's own document is `STYLE.md` beside this file: read §1 (the simulation is real), §5 (acting) and §8 before drawing. The picture is WebGL (three.js) printed into the flow's canvas; type is drawn on the canvas.

A flow brings its own run: a seeded population and a rule (`mulberry` from `/core/lib.js`), and places every Pip from that record each frame. Nothing is placed by hand to make a point.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `makeLab(w, h, { frame, board, cap, beans, shadow, ssaa, dof, detail, post })` → `look(shot)`, `proj(x, y, z)`, `begin()`, `crowd.add(pip)`, `ring(col)` + `ringAt(...)` (verdict rings), `band(p, a, dir)` (the mint line or wave), `puff`, `fluffBall`, `bean`, `render()`; camera `shot`, `sph`, `blend` (spherical, log distance); acting `relax`, `gait` (hop by distance), `breathe`, `blink`, `popUp`, `goAway`; type `text`, `plate`, `underline`, `tag`, `fadeIn`, `vignette`, `FONT`; `SC`, `RB`, `SPENT`, `hex`, and the palette re-exported |
| `blob.js` | the Pip: lathe body, tuft, feet, expressions (neutral, happy, eat, sleepy, surprised, keen, sad, determined), flock material with tinted sheen and fibre edge glow, `Crowd` (one InstancedMesh per part, contact shadows), `geneColor(v)` (the OKLab ramp). The film's file; the tuft's block became `tuftGeo`, and `setDetail(k)` was added to rebuild the parts with fewer segments |
| `stage.js` | renderer, lights (warm key with fixed shadow camera, cool rim, room environment), the shader-gridded board, the floor, `decal` (canvas printed on the board). The film's file; `makeStage` takes its size and no longer touches the page |
| `palette.js` | every colour (five team colours that are also the ramp, mint accent, ink, board, haze, spent grey). Unchanged |
| `post.js` | the library's `core/three/post.js` (MSAA, depth of field, bloom, vignette). Unchanged |

A Pip is `{ x, z, yaw, s, color, expr, faceK, hop, squash, lean, tilt }`; `s` is its scale (`SC` = 0.62 is the film's), `color` a three.js colour (`geneColor(v)` for a ramp value, a team colour otherwise). Board units: one grid square is 1, a Pip is about 0.66 wide.

Software rendering is the limit. The starter draws WebGL at 2/3 size with `detail: .3` (low-poly Pips), `post: false` (straight to the canvas: no MSAA, depth of field or bloom; `vignette` redraws the grade's vignette in 2D), a 1024 shadow map in which only bodies cast (feet and tufts rely on their contact blobs), and keeps each rendered picture by its time, because `check` asks for the same times more than once. Resolution is what costs most: 640 × 360 rendered about three times faster than 960 × 540. With full post and depth of field one frame took over a minute here; keep a crowd to a few dozen Pips.

## Words

One largest piece of type per frame, and it is the result: a head count in Quicksand, a mint underline drawn under it when it locks. A short Korean line names what came in and the rule, at 40 to 44 px, with a small spaced eyebrow above it (the step word). Type lives only on clean ground: the hazy band above the board (the camera's `shift` pushes the picture down to make it) or a faint board-coloured plate (`plate`). A rolling counter is not registered until it lands. A tag (`tag`) travels beside the head of the one or two Pips the story follows, never on the crowd.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| arrivals in rings | Pips pop up out of the board in rings spreading from the one we follow | items arriving, a set being gathered | `popUp(t, t0)` with t0 from distance, `surprised` then `neutral` |
| the verdict sweep | a mint line crosses the board; the ones that fail the rule stretch up and shrink away, a grey ring stays | a check, a filter, a selection | `band`, `goAway`, `ring(PALETTE.spent)` + `ringAt`, `puff` |
| the morning wave | a mint band sweeps diagonally; behind it a new round pops up, ahead of it the old sinks | a new round, a version, a generation | `band` with a diagonal direction, `popUp` behind the front |
| running dry | slow motion as one Pip's colour drains to spent grey and it slumps | a resource running out | colour lerped to `SPENT`, squash falling, `sad` through a `blink` |
| the race | a low tracking shot of one Pip hopping by distance, fluff kicked up, its tag's bar draining | one item under load | `gait`, `fluffBall`, `tag` |
| Pips into the chart | every Pip walks into its slot in bars printed on the board | a distribution, a count by kind | `decal` for the bars, `gait` on the walk, slot positions from the run |
| the cast on a number line | a few Pips standing on a ramp printed on the board, each at its value | the few cases the story follows | `decal` with the ramp, `geneColor` |
| one to all | the camera drops from a single face to the whole board, or rises from it | this one, and everyone like it | `shot` close and wide, `blend` |

## Camera

Low close-up on one Pip (camera about 1.3 high, 3 to 4.6 away, dense fog so the far crowd melts) rising along a spherical blend to an overhead or oblique board-wide view; overhead for rules and rounds, slowly orbiting so it never sits dead; tracking at Pip height for a race; a focus pull to hand the story to another Pip. The blend never pans across bare board. When a result lands the picture and camera stop; the key light never follows the camera.

## Motion numbers

- Hop phase = distance ÷ stride (0.2 + 0.1 × speed); hop height 0.17 × scale; squash ±8%; lean 0.12 to 0.22 rad.
- Idle breathing ±2.2% squash on each Pip's own phase; the final hold is perfectly still.
- Expressions change through a blink closed about 0.15 s.
- A Pip popping up takes 0.38 s with one overshoot; one going stretches 16% and shrinks away in 0.42 s; its ring opens and fades in 0.6 s.
- The film's verdict swept the board in 0.9 s; its waves took 0.44 s, then 0.25 s as rounds sped up.
- A result holds at least 2.5 s in the film; in a 4 s flow, lock it before the last second.

## What breaks it

Pips placed by hand to make a point, or a count not counted from the run. Glossy, translucent or jelly bodies. A chart as a floating card, or more than one main chart. Type over the crowd. The mint accent inside the trait ramp, or used for a team. Pips crossing each other (always `relax`). A key light or shadow that follows the camera. Three Pips standing for three steps.

## Fonts

`Quicksand` 700 for numbers and Latin eyebrows (the film's Fredoka is not installed; Quicksand is the closest rounded face here), `"Noto Sans KR"` 500 for Korean lines and 600 for eyebrows. The film's Inter and Noto Sans SC are not used.
