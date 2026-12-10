# ascii-crt

One monochrome terminal tube. Everything on it is a character sitting in a cell of a monospace grid, glowing amber on dark curved glass with scanlines; pictures are made by choosing glyphs for their ink density, and the only camera is the size of the cell. Ported from Lemo-Opuscar `styles/ascii-crt/demo` (MIT): `crt.js` is the demo's file, `term.js` is its grid engine adapted to fonts installed here; the film's scenes, voice, subtitles and sound are not here. The style's own document is `STYLE.md` beside this file: read §2 (density ramp, the negative), §5 (what may move) and §9 (pitfalls) before drawing.

## Engine

| File | What it gives |
|---|---|
| `term.js` | `initTerm()` once in `setup` (builds the glyph atlas); `begin(g)` starts a frame on the scene canvas (opaque black, additive); `glyph`, `text(g, str, col, row, view, a, chan)`, `inverse`, `cursor` stamp cells, where `view = { ox, oy, cw }` and a cell is `cw` × `2cw`; `width(str)` in cells; `makeRamp(chars)` and `pick(ramp, L, i, j)` turn brightness into a glyph of a given set; `Art` is the negative (paint grayscale, get per-cell brightness with `cells()`); `onGlass(box, W, H)` gives where a scene box lands on the curved glass; `decay(t, tOff)` is the afterglow |
| `crt.js` | `makeCRT(canvas)` (WebGL2) then `crt.render(sceneCanvas, frame, overrides)`: phosphor colour ramp, four-level bloom and halo, scanlines, barrel curvature, rounded mask, glass tint, noise, flicker, `power` and `off` for switching the tube on and off |

The scene canvas is a plain 2D canvas, opaque black. Its red channel is amber intensity and its green channel is the second colour (`chan` 1, ice blue by default; change `earth` in `crt.params`). A flow draws the scene from `t`, calls `crt.render(scene, Math.round(t * 30))` and prints the CRT canvas into `g` with `drawImage`.

## Words

Words are cells. `text` stamps ASCII from the atlas and full-width characters (Hangul) over two cells each from `"Noto Sans KR"` 700, in the same phosphor channel, so Korean goes through the same glass, scanlines and glow as everything else. This is a deliberate difference from other WebGL themes, which draw text on `g` after the picture: text laid over the glass would not belong to the tube. Register the string with `read(id, str, ...onGlass(box, W, H))`, where `box` is what `text` returned. At 80 columns (`cw` 21) a Hangul glyph is about 38 px; use `cw` 24 or more for a main line. A very large word can be a picture made of small glyphs (the starter's 결과): register the box of the mask.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| words become picture | the letters of a typed line leave it and land, cell by cell, as an image made only of those letters | this text is that thing | `makeRamp(line)`, `Art`, `pick`, one particle per target cell from a random point in a source glyph |
| cell size is the camera | cells grow until one line fills the tube, or shrink until a line is one of hundreds | attention, or scale | one `view` whose `cw` is interpolated in log space |
| glyph made of text | a push into one character shows it is built from rows of small text | what a symbol is made of | `ATLAS.thin[ch]` as a mask over a sub-grid |
| typing as performance | even fast machine output against slow uneven human keys; a cursor that waits | who is acting, and hesitation | per-character times, `cursor` |
| the log | timestamps, codes and a bar filling cell by cell tell the event | a procedure, progress | `text`, a counter that jumps, lines that scroll by whole rows |
| one colour change | everything amber, then one object turns ice blue once | the thing that matters | `chan` 1 from a single instant, with a short over-bright pop |
| tube physics | a dot opens to a line and to the frame; switching off collapses it; text that leaves decays | waking, ending, a cut | `power`, `off`, `expo` in `crt.render`; `decay` |
| clear and redraw | the screen empties and a new state is stamped at once | a new chapter | `begin`, afterglow of the old cells for 0.1 s |
| inverse tag | a solid block with knocked-out letters heads a line | a status, a name | `inverse` |

## Camera

There is no camera but the grid. Hold a static 80-column terminal; push in by growing `cw`; pull out by shrinking it; push into a single glyph; scroll the buffer by whole rows; clear the screen as a cut; power the tube on or off. Characters stay on the grid: only the grid scale, the tube and particles in a transformation move continuously. No crossfades, no drifting panels, no vector lines.

## Motion numbers

- Machine typing 12 to 40 ms per character, even. A dramatic line 120 to 150 ms per character. Human typing is hand-timed with pauses.
- Afterglow time constant 0.12 s; a moving glyph gets one trail sample 35 ms behind at 0.3.
- Letter fall: hold the line, 0.4 s of jitter with a falling ghost, then flights of 0.45 to 0.65 s, x eased with a smoothstep, y as `u(0.6 + 0.4u)`; glyphs shrink from the line's cell to the picture's cell in the first half and fade in over 0.3 s. Landing flash 1.9 times brightness, decaying in 0.12 s. The picture fills from the bottom up.
- Brightness attributes dim, normal, bold are 0.42, 0.7, 1. Cells darker than 0.05 to 0.08 stay blank.
- Tube: curvature 0.045, scanlines 3 px at 0.3, bloom 0.55, halo 0.22, flicker 1.2 %.
- Grids: about 20 columns for a title, 80 for a terminal, 190 to 240 for a picture.

## What breaks it

A picture run through an "ASCII filter" instead of stamped glyphs; a negative that is not aligned to the grid; every dark cell filled (no negative space); noise-textured subjects instead of silhouettes; particles leaving from the centres of letters, which stack into bright bars; characters sliding between cells; a second hue used as decoration; green rain, HUD lines, free-floating panels; text in the outer 100 px, where the glass curves away.

## Fonts

`"Ubuntu Mono"` 700 for the atlas (the demo's VT323 is not installed; Ubuntu Mono has the 1:2 cell). `"Noto Sans KR"` 700 and 900 for Hangul. One `check` renders through the CRT pass in software and takes one to two minutes.
