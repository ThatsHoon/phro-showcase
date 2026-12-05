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
