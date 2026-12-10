# satellite-briefing

An analyst's look at evidence from above. The project's own captures lie on the ground as plates, graded down to a cool grey; thin white hairlines with dark halos are what the analyst measured on them, and one amber reading is what was found. A soft scan pass swaps one capture for the next, the camera dives from an oblique look to a locked frame straight down, and colour comes back only where the story turns. Ported from Lemo-Opuscar `styles/satellite-briefing/demo` (MIT); the style's own document is `STYLE.md` beside this file (read §2, §5 and §8). The demo's Earth, Landsat plates, printed atlas page, score and subtitles are not here.

**Material.** In the library the ground is real satellite imagery. In a flow the ground is the project's own captures (screens, stills, frames), loaded from the flow's `assets/` with `loadImage` from `/core/flow.js` in `setup` and given to `plates.upload(name, img)`. The starter has no captures, so it paints a plain stand-in interface in code and says so on its own title bar; a real flow replaces `standIn()` with its captures and never draws a fake screen. Nothing on a plate is drawn by the flow: marks go on the overlay.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `makeCamera({ x, y, d, tilt, heading, roll, fov, sx, sy }, W, H)`: a camera over a flat ground in plate pixels (x right, y down); `project(cam, x, y)` → `[x, y, visible]`, `unproject(cam, px, py)`, `pxPerUnit(cam)`; `new Plates(canvas)` on a WebGL2 canvas of its own, `plates.upload(name, img)`, `plates.draw(S)` renders the ground (plate pairs with a scan front, analyst grade, colour return, whip blur, vignette) and returns the canvas to print into `g` |
| `overlay.js` | `C` (ink, amber, halo, claim blue), `F` font roles (`bc`, `pm`, `kr`, `serif`), `text(...)` with `read`/`id`, `hair(path)`, `pathG(ctx, cam, pts, { keep, frac })`, `boxLine(box)`, `brackets`, `reticle(ctx, cam, box)`, `tick`, `leader`, `readout(...)`, `scaleBar(...)` |

`plates.draw(S)` takes `{ cam, base, detail, grey, levels, colour: { box, a }, contrast, expo, detail, clarity, blur, blurVec, dim }`. `base` and `detail` are plate pairs `{ a, b, box, boxB, alpha, scan, dir, glow, claim }`: `a` shows where the scan front has not passed, `b` where it has; `scan` is a ground y, `dir` 1 runs it down (forward), -1 up (a rewind); `detail` is a finer capture nested inside the base and feathered in as the camera comes down. `levels` sets the captures' black and white points before the grade: about `[0.02, 0.42]` for a dark interface, `[0.3, 1]` for a light one. `grey` runs from true colour (0) to the analyst grade (1).

WebGL renders at two thirds of the frame (1280x720 in `wide`) and is printed up with `drawImage`; everything that is read is drawn on `g` at full size. The draw keeps the last rendered `t` and skips the GL pass when the check asks for the same `t` again.

## Words

Labels attach to the ground through `project`, with a leader or a tick; the reading sits in the right third beside what it measures, label above, value below, a source line under it in the monospace (small, not registered). Instruments (which capture, the zoom, a scale bar) stay fixed in the corners in the monospace at 20 to 22 px and are texture, not must-read. Korean must-read labels are `"Noto Sans CJK KR"` 700 at 44 px or the readout's 32 px label; register them with `read` through `text` or `readout`. A rolling counter passes `rep` (its landing value) so the check reads the final number.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| one pass | a soft swath crosses the locked frame and the before capture becomes the after capture behind it | the job ran, here is what it changed | a `base` pair with `scan` eased over about 1 s, `glow` on while it runs |
| colour returns | everything stays grey but the one region that changed, which gets its true colour back | this, and only this, is the result | `colour: { box, a }` after the pass |
| the reticle becomes the frame | lock-on brackets snap onto an item with an overshoot, then open out to frame the result | from the thing that came in to what it became | `reticle` on a box interpolated with `back` |
| the claim torn away | a flat plan or promise lies over the ground; the scan tears it and the capture underneath is what is real; its label stays | the plan against what shipped | a `base` pair with `claim: true`, the claim drawn as a plate; label on the overlay |
| time rings | a locked frame; dated captures scan in one by one, faster and faster, each leaving its outline | how something grew or shrank over versions | successive `base` pairs, one `pathG` outline per date kept on screen |
| the range line | a ticked hairline grows from A to B on the ground, the camera chases the tip, a counter lands on the distance | how far apart two things are | `hair` + `pathG` with `frac`, `readout` with `rep` |
| the dive | an oblique look across a whole capture falls to a locked frame straight down on one part | going to look for yourself | camera track in log distance, tilt to 0; a `detail` plate fades in |
| the whip pan | the ground streaks sideways at the same height to a second subject | meanwhile, the counter-example | `blur`, `blurVec` for about 0.6 s between two camera keys |

## Camera

Oblique look across the plate (tilt 40 to 55°, heading turned a little) for openings and returns; the dive (log distance, tilt to straight down, accelerate then brake); a locked nadir frame with a 2 to 5 % creep or a slow turn for evidence; a push-in on a point; a track along a line; the whip pan; the climb back out. The camera never stops dead. There is no globe and no horizon: keep the plate under the whole frame at the furthest point of the move, or let the uncaptured ground stay as the dark `space` colour at the top of an oblique view.

## Motion numbers

- The reticle searches, then locks in about 0.2 s with one overshoot (`back`, 2 to 2.5).
- A pass crosses the frame in 0.8 to 1.2 s on an ease; a tear of a claim is faster (about 0.35 s).
- Time rings: spacing that shortens (the demo ran 1.8, 1.2, 0.9, 0.6 s), the camera accelerating with them and braking in 0.3 s on the last.
- A reading rolls in about 0.5 s, dimmed while it rolls, bright with a small pop when it lands.
- Holds keep a 2 to 5 % creep; nothing frozen for more than a second.
- Grade: true colour while looking from far, grey (`grey` 1) once the analysis starts, colour only at the turn.

## What breaks it

Drawing on the plate itself (the ground is evidence: marks go on the overlay), more than one amber thing, thick or glowing lines (hairlines 1.2 to 2.6 px with a halo), a scan drawn as a hard line, crossfades between unrelated captures, white in the ground (lower `levels` until the brightest part of the capture sits below the marks), text on a hairline, a fake screen passed off as a capture.

## Fonts

`"Ubuntu Sans"` light with `stretch: 'condensed'` for the reading (`F.bc`), `"DejaVu Sans Mono"` for instruments and dates (`F.pm`), `"Noto Sans CJK KR"` for Korean labels (`F.kr`), `"Noto Serif CJK KR"` only for a claim layer or a title (`F.serif`).
