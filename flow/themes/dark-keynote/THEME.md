# dark-keynote

Near-black ground, thin grid, soft top-lit panels and one accent colour that glows. Ported from the Lemo-Opuscar style `dark-keynote` (`STYLE.md` beside this file is the style's own document).

Fonts: `"Noto Sans KR"` for interface and display text, `Consolas` for mono. `font(px, weight, 'ui' | 'disp' | 'mono')` builds the canvas font string.

## Engine (`/themes/dark-keynote/engine.js`)

| Export | Use |
|---|---|
| `PAL`, `setAccent(hex)` | The palette. Call `setAccent` once at the top of the flow; the accent is the only colour. |
| `rgba(hex, a)`, `mix(hex1, hex2, t)` | Colour helpers. |
| `bg(g, {lift, cool, dark, cx, cy})` | The ground: gradient, cool light patch. Draw first, in screen space. |
| `grid(g, {ox, oy, scale, module, alpha})` | The thin grid. Pass the camera's offset and zoom so it moves with the world. |
| `glow(g, x, y, r, color, a)` | A soft light. Put one behind the focal element and let it travel with it. |
| `vignette(g, a)` | Draw last, in screen space. |
| `panel(g, x, y, w, h, {r, fill, shadow, cheap})` | A rounded surface with shadow and top highlight. |
| `windowBox(g, x, y, w, h, {title, app, bar})` | A window with a title bar; returns the content rectangle. |
| `windowContent(g, rect, kind, o)` | Filler content: `inbox`, `browser`, `sheet`, `chat`, `viewer`, `code`, `note`. |
| `litShape(g, path, {accent, color, glowR, sweep, bbox})` | Any `Path2D` in this style. `accent: true` is the glowing accent fill; `sweep` 0..1 runs a light band across it. |
| `trail(g, pts, {color, width, caretH})` | A fading light band along recent positions of a moving point. |
| `caret(g, x, y, h, {on, sx, sy})` | The accent caret. |
| `lightReveal(g, src, dx, dy, dw, dh, p)` | Reveals an offscreen canvas (`buf(name)`) with a light sweep. |
| `scramble(g, text, x, y, t, locks, o)` | Digits roll and lock into a number. |
| `motionBlur(p, span, n, draw)` | Draws `draw(pSample, alpha)` several times for a fast move. |
| `flyPose(from, to, p)`, `snapGrid`, `assignSlots` | Many items snapping into a grid. |
| `perspective(g, src, cx, cy, w, h, rotY)` | Tilts an offscreen canvas about the Y axis. |
| `camera({x, y, zoom, rot})` | 2.5D camera: `cam.apply(g, z)` then draw in world coordinates. |
| `toast(g, text, a)` | A caption pill at the bottom. |
| `appIcon`, `fileIcon`, `photo`, `notif`, `badge`, `storageBar` | Small interface pieces. |

## Parts (`/themes/dark-keynote/parts.js`)

Ready pieces built on the engine, one look each. A flow imports them as `P` and composes them; it draws by hand only what no part covers. Colours follow `setAccent`.

| Export | Use |
|---|---|
| `stage(g, [x, y, zoom], lx, ly)` | Opens a frame: ground, the travelling light at `lx, ly`, grid, camera. Pass the camera track's value. |
| `finish(g, kicker)` | Closes a frame: back to screen space, vignette, the small spaced mono label at the top left. |
| `rise(g, t, at, draw)` | Runs `draw` settling in from `at`: half dim and 24 px low to full over 0.45 s. |
| `wire(g, path, p, lit)` | A 2 px line along `path` up to `p`. `lit` 0 is the dim wire, above 0 the glowing accent at that strength. |
| `pulse(g, path, p)` | The point of light at `p` on `path` with its tail. Draws nothing at 0 and 1. |
| `dot(g, x, y, on)` | A wire's end point, grey to accent with `on`. |
| `tick(g, cx, cy, s, p, color)` | A check mark drawn to `p`; ink by default, pass the accent on a dark surface. |
| `ring(g, x, y, w, h, r, p)` | One outline that grows 26 px off a box and fades, for the moment something lands. |
| `block(g, x, y, w, h, r, sweep)` | A raised rounded surface for a request, a node or a chip; `sweep` 0..1 runs a light band once. |
| `lit(g, x, y, w, h, r, on)` | The accent outline, glow and faint tint over a surface that matters now. |
| `chip(g, x, y, w, h, r, on)` | An outlined box: a thin grey line that turns into `lit` with `on`. |
| `slot(g, x, y, w, h, r, a)` | A dashed placeholder where something will arrive. |
| `bar(g, x, y, w, h, a)` | A rounded bar standing for a line the viewer need not read. |
| `rowOn(g, x, y, w, h, r, p)` | A row lighting from the left: accent tint and a 5 px accent bar. |
| `tag(g, read, id, text, x, y, h, right)` | A small grey outlined label such as "예시"; returns its width. `right` makes `x` the right edge, `id` null leaves it unregistered. |
| `pill(g, read, id, text, x, y, h, {pop, sweep, tick, right})` | The accent result pill with ink text: rises with `pop`, `sweep` runs the light band, `tick` adds a check drawn to that value; returns its width. |
| `INK` | The dark text colour on an accent fill. |

## Frame starter (`starter-frame/`)

`flow.mjs init <dir> dark-keynote <format> --kind frame` starts a frame: one to three captured pieces in windows, wired toward the lead, with the value marked and repeated in a pill. It lays itself out for any of the five formats with `zones()`. Set the words, the assets and the `mark` at the top of its `flow.js`; `SIDES` takes zero, one or two entries.

## Moves

Names for the brief's `move`. They are the style's own (`STYLE.md` §8). One flow, one move; the others may support it.

| Move | The picture | It says | Built with |
|---|---|---|---|
| `accumulation` | Items spawned by rule, faster and faster, until there are too many to read. | The problem: too much, no order. | a seeded loop (`mulberry`), `notif`, `fileIcon`, `windowBox` with `cheap`, a continuous pull-back |
| `snap grid` | Everything scattered flies into a grid in one beat; the grid was invisible until then. | The promise in one motion. | `snapGrid`, `assignSlots` or typed rows, `flyPose`, `motionBlur` |
| `type streams` | Mixed items fly to their own rows along curved trails, so kinds read as streams. | Sorting, routing, each thing to its owner. | `flyPose`, `trail`, one bend per kind |
| `living element` | One small live thing (a caret, a dot, a ticket) acts: blinks, is shoved, winds up, presses. | Someone decides; an agent at work. | `caret` with `sx`, `sy`, `trail`, a camera that rides it |
| `freeze` | Everything in motion stops mid-air; the camera pushes through to one thing. | Caught before it happens. | time clamped for the world, `K.camera` push-in, `lit` on the one thing |
| `light reveal` | A band of light crosses and only what it has passed turns on. | Now it can be seen: a result, a reading. | `buf`, `lightReveal`, `litShape` with `sweep` |
| `number` | Digits roll out of glyph noise and lock one by one. The number has the frame to itself. | The one figure that is the point. | `scramble` |
| `put-away` | The interface takes itself apart, one piece per beat, until one tile is left lit. | Less: what is not needed goes. | staggered collapses, `ring`, the last `litShape` |
| `turn` | A surface tilts in depth to show its side or what is behind it. | The same thing seen another way. | `buf`, `perspective` (rotY up to about 24 degrees) |
| `route` | A point of light travels a wire between a few stops. | A real path with three or more stops. At most two flows on a page. | `wire`, `pulse`, `dot`, `rowOn`, `pill` |

## Camera

`K.camera({x, y, zoom, rot})` is the one world-to-screen function: `apply(g, z)` to draw in world coordinates, `proj(x, y, z)` for anything placed in screen space that follows the world. Interpolate zoom in log space (`Math.exp(lerp(Math.log(a), Math.log(b), p))`). `stage()` takes the same three numbers.

| Camera | It says |
|---|---|
| Locked close-up on one small element | One thing alive on the screen |
| Continuous pull-back | It keeps growing; scale out of one point |
| Push-in through a frozen frame | Time stopped; this one |
| Whip pull-out in one beat | Cause and effect seen at once |
| Dive into a small element | Inside the detail that matters |
| Lateral track across a plane | An order read by the eye |
| Top-down plan over the grid | The system, its structure |
| Return to the first framing | What changed |

A 1 to 2 degree tilt and a small wobble are for disorder only.

## Motion numbers

Starting values, from the style's demo; tune them to the flow.

- Spawns: a file drops 34 px with a 6 px bounce in 0.22 s; a card slides 90 px in 0.24 s; a window pops from 0.94 to 1 in 0.22 s; a photo flings in with rotation in 0.3 s. A mess trembles by 2 to 3 px in its last second.
- Flights to a grid: 0.26 to 0.40 s by distance, morph into the uniform tile in the first third, overshoot along the final tangent, a 9-segment trail. A ring that sets them off expands at about 2600 px/s, and slots light just behind its front.
- The living element: blink 0.5 s on, 0.5 s off. Shoved: 8 px and a 10% squash, a 0.25 s wobble. Wind-up: height x1.35, width x0.8 over 12 frames. Press: 2 frames at height x0.3, width x2.4. Follow-through: a spring over 0.6 s.
- Light reveal: about 1.3 s across; the lit area trails the front, a soft glint of at most 20% rides it, unlit areas stay at a few percent.
- Number: glyphs cycle every frame; digits lock right to left about 0.12 s apart, each with a small damped bounce.
- Put-away: one part per beat (0.5 s at 120 BPM), then the last surface collapses vertically in 0.22 s into the element that stays.

## Colour

- The accent is for the one thing the tool is or does in this flow. If two things carry it, one is wrong.
- `K.PAL.red` is the problem colour: badges and warnings while the problem exists, never after the turn.
- Category hues exist only as trails in motion, desaturated (`#C9D3E6`, `#F2A65A`, `#7E95FF`), never on a surface at rest.

## First and last frames

Far from the starter: the number first, alone on the stage; a plan view of an empty grid that fills; a storm of inserts that calms. Endings: one tile left lit on an empty grid; the product running quietly in a wide shot; a single confirmation, then nearly nothing.

## Breaks the style

- A second hue, a gradient in the accent, or the accent on something that does not matter.
- Pure black or pure white surfaces; borders heavier than 1.5 px.
- Traffic-light window buttons, real product logos, emoji.
- Text under 28 px that the viewer is meant to read.
