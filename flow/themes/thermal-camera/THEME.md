# thermal-camera

The scene is seen through a radiometric thermal camera. three.js renders the world twice from one camera: once as an ordinary picture with real lights, once with every material writing its apparent temperature in °C into a float target. That temperature passes through a simulated detector (a coarse grid, optics blur, temporal noise, column stripes, lens shading), is read back to the CPU, and is coloured with one iron palette on one scale. The camera's own screen sits on top: colour scale, spot meters, leader labels, isotherm legend, time stamp, and every number on it is read from the same buffer that was coloured. Ported from Lemo-Opuscar `styles/thermal-camera/demo` (MIT). The demo's engine is tangled with its film, so the reusable parts of `glsl.js`, `thermal.js`, `post.js`, `film.js` and `hud.js` are cut into one `engine.js` (its header says what came from where). The building, street, cat, retrofit report, words, timeline and sound are not here. Read `STYLE.md` §2 (radiometry and the sensor) and §9 (pitfalls) before drawing.

## Engine

| File | What it gives |
|---|---|
| `engine.js` (materials) | `U` shared uniforms (`uTime`, reflected surroundings `uEnvH`, `uEnvZ`, `uEnvG` in °C); `TM({ T, eps, hot, grad, top, noise })` a generic thermal material; `TMC(body, extra)` a custom one from GLSL that sets `T` and `eps` (and `A` for see-through heat); `add(parent, geo, photoMat, thermMat)` registers a mesh for both passes (null leaves it out of one) |
| `engine.js` (passes) | `makePost(renderer, w, h, { w, h } sensor)` render targets, sensor, bloom and composite; its `F` holds the composite uniforms (`uLo`, `uHi`, `uIso`, `uIsoOn`, `uDde`, `uMsx`, `uBloom`); `shoot(renderer, scene, camera, post, t, sp)` renders one frame where `sp` is `'photo'`, `'therm'` or a split `[A, B, glow]` in GL pixels |
| `engine.js` (screen) | `makeHud(g, W, H, post)` returns `scale`, `scalePointer`, `cross`, `leader`, `boxFrame`, `isoLegend`, `stamp`, `txt`, `say` (draws and registers), `measure`, and the read-back `sensorAt(x, y)` and `boxStat(x0, y0, x1, y1)`; `proj(camera, v, W, H)`; `fmt`, `jit` (the meter's 6 Hz ±0.1 flicker); `IRON`, `IRON_STOPS`, `ironCss`, `ISO` |

Each frame: move things from `t`, `shoot(...)`, copy the GL canvas into `g`, then draw the screen with the HUD. Render at 960×540 with a 320×180 sensor (a 320×240 class core cropped to 16:9) and scale up into the frame; the picture is soft by nature. Keep the rendered frame and its sensor buffer by time: `check` asks for the same times more than once.

## Words

Readings are a Korean name in `"Noto Sans KR"` 700 at 36 px beside a value in `"DejaVu Sans Mono"` at 32 px, white with a dark halo, on a leader line from a crosshair on the measured point. While the value rolls up it shows the live buffer; once it lands it shows the measured median with the meter's flicker, and the median is what is registered with `read()`. Scale ends, the isotherm legend and the time stamp are instrument texture at 20 to 24 px and are not registered. Readings never cover the spot they measure, and stay clear of the scale on the right and the stamp at bottom left.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| scan line | a white line crosses the frame at a steady pace; behind it the world is heat | the hidden part made visible | `shoot(..., [A, B, 1])` with A, B moving |
| travelling split | a fixed split while the camera trucks: what the eye sees beside what the camera sees | structure behind a surface | a fixed `[A, B]`, camera moving |
| level and span | the scale narrows until faint structure appears | a small difference that matters | animate `F.uLo`, `F.uHi` and the `scale` drawing together |
| isotherm alarm | everything above a threshold turns green at once | over the limit, done, ready | `F.uIsoOn`, `F.uIso`, `isoLegend` |
| hot-spot tracker | a max marker sits on the hottest point and leaps when something new warms | where the work is now | `boxStat` once, then pin the marker to a world point with `proj` |
| same scale, two times | before and after side by side, locked | a judgement | two renders into halves, one `scale` |
| ghost | heat left where something was | it was here, and not long ago | a `TM` hot spot that decays after the object leaves |
| warm output | a fresh product slides out hot, its far end already cooling | something just made | a `TMC` whose `T` falls with distance from where it was made |

## Camera

Locked frames and slow pushes; a crane or tilt for extent; a low push onto a living or working thing. The scale bar and time stamp never move. No cross-dissolve between the picture and heat: the change is a scan line, a split, a level/span change or a cut.

## Motion numbers

- Scan line: 1 to 3 s across the frame at a steady pace (the starter: 1.35 s), tilted about 6°, a thin white edge and a faint warm glow on the heat side.
- Meters: crosshair collapses in 0.45 s, the value rolls up from room temperature with an ease-out and lands, then flickers ±0.1 at 6 Hz.
- Sensor noise about 0.1 °C, new every frame (frame number = `t × 30`).
- Heating eases in (cube) and cooling is slow; a fresh page cools about 1 °C per 4 cm of travel.

## What breaks it

Colour without a scale, two palettes, numbers that do not match the colours, comparing two images on different scales, glass or polished metal measured as if it showed its own temperature, a clean gradient with no sensor noise (reads as CG), a tracker that chatters between two equal spots, labels over the reading they explain, a cross-dissolve from picture to heat.

## Fonts

`"Noto Sans KR"` 700 (falls back to `"Noto Sans CJK KR"` here) for Korean names; `"DejaVu Sans Mono"` for readings, scale ends and the stamp; `"Noto Sans"` for Latin labels. The demo's IBM Plex Mono, Noto Sans SC and Inter files are not used.
