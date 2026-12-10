# brick-toy

A stop-motion film of plastic bricks on a desk, shot close with a shallow lens. Everything in the world is a rigid studded piece; things are told by building them, piece by piece, and by what the built thing turns out to be. Ported from Lemo-Opuscar `styles/brick-toy/demo` (MIT), drawn with three.js. The style's own document is `STYLE.md` beside this file: read §2 (materials and light), §5 (what steps at 12 fps and what does not) and §6 (camera) before drawing.

What changed in the port, and why: the demo's set is a photographed HDRI, a scanned wood veneer and scanned props (teapot, lamp), none of which are here. `stage.js` rebuilds the set in code: a drawn wood desk, a pencil and a stack of books (both already code-built in the demo), a soft backdrop. Flows render in software WebGL, where the demo's clearcoat plastic with area lights takes about half a minute to compile and seconds per frame, so the stage runs `lite` by default: Phong plastic that mirrors a small cube map of softboxes, half-size 3D picture printed up, 12-sided studs, one lens pass. `lite: false` keeps the demo's materials, area lights and composer (`post.js`) for a machine with a GPU; it was seen in one still only and never through `check`. Ambient occlusion and 2× supersampling, which the style asks for, are off in `lite`.

## Engine

| File | What it gives |
|---|---|
| `bricks.js` | units (`BRICK` 1.2, `PLATE` 0.4, one stud = 1), `COL`, `brick(w, d, color, { h, tile })`, `plate`, `mesh(geo, color)`, `brickGeo`, `roundGeo(r, h)`, `coneGeo(r, h)`, `slopeGeo(len, h, d)`, `plastic(color, { trans })`, `DETAIL` (stud roundness) |
| `actors.js` | `makeAstro()` → `{ root, pose(P) }`: a figure built of bricks. `P` has `x y z ry`, `legs`, `armL`/`armR` as `[swing, raise]`, `nod look tilt lean sit bob blink`. `walkPose(phase)` |
| `stage.js` | `makeStage({ w, h })` → `{ scene, camera, key, shoot(g, { focus, aper, maxCoc }) }`; `baseplate(w, d)`, `pencil()`, `books()`; `flyIn(mesh, t, { from, slot, land })`, `arc`, `snap`; `twos(t)`; `shake(t, t0)`; `liteMaterial` |
| `post.js` | the library's composer (depth of field, GTAO, bloom, grade). Used only with `lite: false` |

A flow builds its scene once in `setup`, and in `draw` poses everything from `t`, places the camera, and calls `stage.shoot(g, lens)`, which prints the 3D picture into the flow's canvas. Words go on `g` after that. The page needs the import map for `three` (see `starter/index.html`).

## Words

Words do not live in the 3D world. They sit on a toy element drawn on the canvas: a dark rounded pill low in the frame with a small brick icon whose colour marks the step, white text, at most two lines. A word arrives like a piece being placed: stepped on twos, a small scale pop. Register it with `read()`.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| snap-together | loose pieces leave the pile on arcs and click onto a stack that grows | work done step by step, each step visible | `flyIn` per piece with staggered `land`, `twos(t)` |
| the last piece | the final piece lands and the stack becomes a named thing (a lamp lights, a roof closes) | the result, and that it is finished | a piece with its own material; `emissive` or a `PointLight` switched on a step |
| rebuild | a finished thing comes apart and the same pieces land in other slots as a different thing | one input, another shape; a migration, a refactor | each piece has two slots; `flyIn` twice |
| break without harm | a stack tips, scatters, lies still; the scattered pieces are the next build's supply | a failure that leaves usable parts | pre-computed positions per piece (no live physics), `shake` on the camera |
| the builder acts | a brick figure throws, hops, raises a V of arms, bows its head | who does the work and how it went | `makeAstro().pose`, poses held for several drawings |
| effects are bricks | light, fire, smoke are translucent or coloured round plates, jittered per drawing | energy, activity, without leaving the toy world | small `roundGeo` plates repositioned from a seeded hash of `twos(t)` |
| scale reveal | the camera pulls up and back until pencil and books show how small the build is | this was small all along; a summary | camera keys only; lower `aper` as the shot widens |
| plan view | straight down on a baseplate filling in | a layout, a map, sorting | camera above, `aper` near 0 |

## Camera

Macro, low, close: start among the parts at stud height and let the room be a blur. Low angle at the figure's eye level makes it heroic; a pull up and back is the summing-up. Focus is always on the piece in the air or the figure's head, never on the room. The camera moves on ones (use `t`), bricks and figures on twos (use `twos(t)`): stepping the camera reads as judder. A landing may knock the camera (`shake`). No fades. Keep piles of parts off the frame edges, where they block the lens.

## Motion numbers

- Bricks and figures step at 12 fps; camera and focus are continuous.
- A piece flies about 0.45 s on an arc 3 to 5 studs high, lands 0.35 stud proud and settles in 0.17 s.
- A walk swings the legs ±0.55 rad with a 0.18 stud bob.
- Lens: `aper` 450 to 700 for close shots, about 400 for a wide; `maxCoc` 14 to 16 px at 1080p.
- A fall, if you stage one, reads better at about a third of true gravity (420 studs/s²) with restitution 0.3.

## What breaks it

Bricks that stretch, squash, fade or morph. Smooth 24 fps motion on pieces. Soft glows, gradients or particles for effects. A brand name or a minifigure silhouette (figures are built from plain bricks; studs carry no lettering). A glossy baseplate (it mirrors the lights as a wash: `baseplate` is matte). No depth of field (it stops looking small). Tinted warm light that turns white bricks cream. A piece that flies out of the frame on its way.

## Fonts

`"Noto Sans KR"` 700 (falls back to `"Noto Sans CJK KR"`) in white on the pill, 50 px. The demo's rounded face (Fredoka) is not installed and has no Korean.
