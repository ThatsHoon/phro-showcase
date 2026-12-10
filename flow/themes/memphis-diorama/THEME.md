# memphis-diorama

A place built as a tabletop model on warm white paper. Inside a rounded frame whose edge dissolves into grain there is a small town in flat Memphis colours: saturated primaries beside pastels, a deep-indigo ink outline, hard purple shadows printed with halftone dots, small patterns on every surface. The camera looks at a place, never at a person, and the place is full of small motions. Ported from Lemo-Opuscar `styles/memphis-diorama/demo` (MIT), drawn with three.js. The style's own document is `STYLE.md` beside this file: read §2 (rendering rules), §3 (colour by area, night as a violet shift) and §10 (the engine's switches, night by area, how to build a cutaway) before drawing.

What changed in the port: `memphis.js` and `people.js` are the demo's engine files. `memphis.js` was changed only so that software WebGL can run it: no 2× supersampling, the 3D picture rendered at two thirds of the frame and printed up, a 2048 shadow map, and Noto Sans KR in place of the demo's fonts. The price is an outline about one and a half times heavier than the demo's and a softer grain. The demo's place, seasons and timeline (`main.js`) are not here. One real fault was fixed in the shader: the halftone dot took a screen derivative inside a per-pixel branch, which is undefined and made software WebGL draw the same frame differently twice. The `win` facade windows have the same construction and were not exercised here: if a flow uses `win` and `check` reports a frame that is not drawn the same twice, that is where to look.

## Engine

| File | What it gives |
|---|---|
| `memphis.js` | `new Diorama(glCanvas, ctx2d, { scale, shadow })` with `.scene`, `.cam` (perspective, fov 30), `.fitShadow(target, radius)`, `.render(t, frame, { grow, text, textAlpha })`: flat colour, outline pass, grainy frame, printed into the 2D canvas |
| | `flat(hex, o)`: the only material. `pat` 1 dots, 2 diagonal stripes, 3 zigzag, 4 stripes, 5 section hatching, 6 planks; `patCol`, `patScale`; `col2` / `patCol2` the next state for a wave; `lit` (no face tones), `emit`, `shadow: false`, `win` (facade windows), `nightCol` |
| | switches for the whole picture: `setSeason(x, z, r)` (the wave ring), `setHalftone(1)`, `setNight`, `setDusk`, `setLamps`, `setWave`, `setZone`, `setFlash` |
| | `mesh(geo, mat, x, y, z, parent)`, `box(w, h, d)` (sits on y = 0), `rng`, `ease`, `drawText(g, [l1, l2, l3], alpha)`, `FRAME`, `INK`, `PAPER`, `SUN` |
| `people.js` | `person(world, { col, hat })`, `walk(p, x, z, angle, phase)`: a distant walker. `limb` lays a thin cylinder between two points |

Units are metres. A flow builds the place once in `setup(g)` (the `Diorama` takes its own off-screen canvas and the flow's 2D context), and in `draw` moves things from `t`, sets the ring, places `dio.cam`, calls `dio.fitShadow` and `dio.render(t, Math.round(t * 60))`, then draws the type. An object with `userData.noOutline = true` gets no ink: use it for decals on the ground, light pools, particles, thin stems, and small facade details. The page needs the import map for `three` (see `starter/index.html`).

## Words

Under the frame, centred, never moving: three small marks (yellow dot, pink triangle, blue zigzag) and up to three lines. The library's sizes (25, 18, 15 px) are too small for a flow's must-read words, so the starter draws the type itself in the same place: one line, 600 weight, 32 px, ink `#2B2840`, the marks at `FRAME.cy + FRAME.hh + 64` and the baseline 42 px under them. When the word changes the old one fades out and the new one fades in over a tenth of a second; the marks stay. `drawText` remains for a title with small data under it. Nothing is written inside the frame except a callout: a rounded pill with a leader line and a dot.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| wave | a ring spreads from one point; ground, crowns, roofs, water take their next colours as it passes | a change reaching everything; coverage; before and after in one frame | `flat(a, { col2: b })` on every changing material, `setSeason(x, z, r(t))` |
| squash and spring | one landmark squats for half a second and springs back, and the change starts from it | this caused that, with no person | scale the landmark's group: y down to 0.7, then a damped overshoot |
| acts as the ring arrives | parasols open, things pop up, lights come on, each when the ring reaches it | the change doing its work place by place | time each object from its distance to the centre; `back` ease on scale |
| arrival by vehicle | a boat or van eases in along a route, brakes, nods | something delivered; a route joining places | position from an ease-out, a small pitch on stopping |
| grow the frame | the grainy frame opens from the centre, or draws back in | a beginning, a chapter, an end | `render(t, f, { grow })`: radius in pixels, about 0 to 1100 |
| night by area | the dark lifts or falls street by street; windows and lamp pools belong to the night side | power coming back; a day beginning from one place | the wave with night and day colour pairs (`STYLE.md` §10), `setNight(0)` |
| cutaway | a lid rises and slides, or a slab of ground sinks, and the section is drawn with hatching | how it works inside | build the near part as its own group; cut faces `pat: 5` (`STYLE.md` §10) |
| living loop | water squiggles drift, a walker crosses, a crown sways, each on its own phase | the place is alive while nothing happens | periodic functions of `t` |

## Camera

A model-maker's eye: high three-quarter, slowly orbiting or drifting; straight down for a map; a locked frame for a comparison; a slow push to one detail. One continuous take. The camera never drops to eye level, never passes through anything and never cuts fast. The demo's orbit is about 90 m out and 70 m up at fov 30; the starter is 80 m out and 58 m up.

## Motion numbers

- Every frame moves, everything eases; only the frame's grain steps (every fifth frame at 60 fps).
- Squash: down over about 0.4 s to 70 % height (wider to keep the volume), then back through 120 % with a damped swing.
- Ring: fast at first, slowing as it widens; 90 m in 1.6 s here, the demo takes about 3 s for a whole town.
- An object answering the ring grows over 0.35 s with a back ease.
- A word change: 0.1 s out, 0.1 s in here (the style's own is 0.4 s each, too slow for 4 seconds).

## What breaks it

Gradients, soft shadows, bloom, depth of field. Grey shade (it is purple, with dots). Colours sprinkled at random instead of clustered by area. Small or thin things with an outline (they become ink scribble: give them `noOutline`). A person close up or acting. A change that happens by itself with no squash before it. A crowded frame with no large calm area of one colour. Anything drawn on the paper outside the frame except the type.

## Fonts

`"Noto Sans KR"` 600 (falls back to `"Noto Sans CJK KR"`), 32 px for the word; `"Noto Sans Mono"` for small data. The demo's Inter Tight, Noto Sans SC and IBM Plex Mono are not installed.
