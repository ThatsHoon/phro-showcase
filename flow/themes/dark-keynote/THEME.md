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

## Native moves

- A point of light travels a thin wire and the camera leans after it.
- A row or panel lights up from the left with an accent bar when the light arrives.
- A pill pops in with `back`, a light band sweeps across it once.
- A list ticks in a stagger after the main result.
- A fast scroll is blurred with `motionBlur`.

## Breaks the style

- A second hue, a gradient in the accent, or the accent on something that does not matter.
- Pure black or pure white surfaces; borders heavier than 1.5 px.
- Traffic-light window buttons, real product logos, emoji.
- Text under 28 px that the viewer is meant to read.
