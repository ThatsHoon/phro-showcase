# oscilloscope-math

Mathematics drawn by an electron beam on a phosphor screen. Thin green lines of light on near black, a dotted graticule that refines in steps of five as the camera zooms, monospace readouts that are computed every frame, a serif formula, and an amber second channel kept for measurements. The screen is glass in front of a larger world: the formula and readouts stay on the glass, the curves and circles move behind it. The library's demo was rendered with Manim and a Python phosphor pass, neither of which is in the clone; `engine.js` was written for this plugin on the 2D canvas from `STYLE.md` and `DEMO.md` (credit: adapted from Lemo-Opuscar styles/oscilloscope-math/demo, MIT). The style's own document is `STYLE.md` beside this file.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `C` phosphor palette (screen, ambient, beam, text, hot, amber), `F` fonts, `FONTS`, easing and `seg` |
| | `w2s(cam, x, y)` and `flyTo(a, p, z1, s1, u)`: a world camera `{ cx, cy, z }`, zoom in log space, the target kept on its screen path |
| | `scope()` once in setup; `begin(S)` first in draw; `compose(g, S, { power, collapse })` last: screen, ambient falloff, bloom (1/2, 1/4, 1/8 blurred and added), text, vignette, dither; `collapse` squeezes the picture to a line for a power-off |
| | `graticule(S, cam, { div, axisY })`: dotted divisions refined by 5 as `z` grows, centre axis with 0.2-division ticks; returns the current division |
| | `beam`, `ring`, `spot`: light in constant screen widths; `trace(S, cam, f, u0, u1, X, { age })`: a curve sampled at screen resolution, dimmer where steep, older parts fading |
| | `joints(terms, t)` and `chain(S, cam, terms, t, { born, ghosts })`: an epicycle chain with drawn afterglow ghosts and white flashes on newborn circles |
| | `mono`, `readouts` (aligned on `=`), `written(...)`: text traced by the beam, then filled, then a white-hot flash |
| | `vcursor`, `hcursor`, `arrow`: the amber channel; `scales(div)`: TIME/DIV and V/DIV from world units; `powerOn(S, p)` |

Draw beams, hot cores and amber on `S.lx` (they bloom) and type on `S.tx` (no bloom), or pass `channel: 'light'` for an amber reading that should glow. The phosphor pass of the demo (shoulder toward white where light piles up) is approximated by additive bloom layers.

## Words

Korean titles and readings are drawn with `written` in `"Noto Serif CJK KR"` 500, 44 to 56 px, traced by the beam (never faded). Readouts, scales, labels on objects in `"Ubuntu Sans Mono"`, live, not registered. The formula uses `"Noto Serif"` italic built from text runs: there is no TeX here, so a flow sets its own formula as fractions of text.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| epicycle chain | circles on circles, the tip carried to the trace by a dashed line, ghosts behind | a result built from parts that each turn at their own speed | `chain`, `joints`, `trace` |
| additions accelerate | one circle, then a few, then too fast to count, each flashing white as it grows from its parent's tip | work piling up toward a result | `born` flashes, birth times on a shrinking gap |
| live readouts | N, t, f(t), scales, RUN/STOP, all computed from the drawn state | the picture is honest | `readouts`, `scales` |
| STOP and knob zoom | the signal freezes, the camera dives ×5 into one corner, the graticule refines, ms/div drops | look closer: the twist is in the detail | `flyTo`, `graticule` |
| cursor measurement | two amber dashed cursors, a double arrow, the difference and its share | the verdict, in a number | `hcursor`, `vcursor`, `arrow`, `written` in amber |
| text into geometry | a title traced by the beam, its letters then becoming the next object | naming a thing before it appears | `written`, then the object grown where the text was |
| match cut | an arc of the tip cut to the same arc on the trace | this is that | two cameras on equal shapes |
| power-on and power-off | a dot ignites, opens into a line; at the end the picture collapses to a line, then a dot | beginning and end of a session | `powerOn`, `compose({ collapse })` |

## Camera

Lives in the world: centre and zoom, log zoom, the target held on its screen path while zooming. Follow the writing point, push onto a rotation, ride a point, pull back over the whole curve, dive into a detail ×5 or more, lock with cursors. Line widths and the glass never scale. Transitions come from the medium (letters morphing, STOP and a dive, a power-off), never crossfades.

## Motion numbers

- Rotation uniform at the maths' own frequencies (the starter: 1 Hz fundamental, odd harmonics).
- A new circle grows from its parent's tip in 0.45 s, flashing white.
- Gaps between additions shrink by about 0.7 each time.
- Afterglow: 8 ghosts 4 ms apart, fading by a power of 2.2; steep trace segments at about 58% light.
- Beam-written text: outline 60% of the write, fill to 85%, then a flash; 0.3 s for a short Korean word.
- A measured verdict is held at least 1 s plus reading time.

## What breaks it

Numbers typed instead of computed, filled shapes or flat colour, a hue other than green and amber, amber used for decoration, glow on type, scanlines or a character grid, a chain that leaves the graticule, labels over a trace, a camera that cuts or dissolves.

## Fonts

`"Ubuntu Sans Mono"` for the instrument, `"Noto Serif"` (italic) for the formula, `"Noto Serif CJK KR"` for Korean titles and readings.
