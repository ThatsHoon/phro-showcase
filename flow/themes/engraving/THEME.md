# engraving

A copperplate print that cuts itself. Everything is warm black line on cream laid paper inside a pressed plate mark: shade is made only of parallel lines that swell and taper, darker shade is a second and third family crossing the first, and colour, if any, is a thin watercolour wash laid over the finished print. Ported from Lemo-Opuscar `styles/engraving/demo/engine` (MIT); the engine files are unchanged except the font names in `plate.js`. The demo film (`film.js`), its subjects (bee, scallop, detail roundels), voice, subtitles and sound are not here. The style's own document is `STYLE.md` beside this file: read §1 (the three rules), §2 (line widths, spacing) and §9 (pitfalls) before drawing.

## Engine

| File | What it gives |
|---|---|
| `index.js` | The entry: `B` (all of `burin.js`), everything of `plate.js`, `Wash`, `Copper`, and `engraveShape(svgPath, { at, light, spacing, wMax, outlineW, style, ink, g, seed })`, which turns any closed SVG path into an engraved figure and returns `{ ink, shape, tone }`. Ink groups are `<g>ol`, `<g>h1`, `<g>h2`, `<g>h3` |
| `burin.js` | The line engine. `Ink` (ordered strokes: `group`, `schedule(groups, t0, t1, { conc })`, `instant`, `build`, `draw(ctx, t)` which returns the tips being cut), `xf(x, y, scale, rot)`, `shape`, `ellipse`, `hatch`, `contourHatch`, `hatchAlong`, `outline`, `stroke`, `stipple`, `fur`, tone fields (`formTone`, `sphereTone`, `cylTone`, `linTone`, `blobTone`, `addT`, `maxT`, `mulT`) |
| `plate.js` | `drawSheet(ctx)` (paper, plate tone, bevelled plate mark), `borderInk(ink, rect)`, `engraveText` (letters cut one by one), `writeScript` (one written stroke), `measure`, `wrapLines`, `fitLines`, `roundelFrame`, `leader`, `PAL`, `FONTS` |
| `wash.js` | `new Wash({ scale })`, `add({ path, polys, color, origin, t0, dur, alpha })`, `draw(ctx, t)`: hand colouring that blooms from one point with a ragged wet front |
| `copper.js` | The copper side, for a close shot of the cutting: `drawCopper`, `copperLight`, `drawGrooves`, `drawBurin`, `drawSwarf` |

Everything draws in world units (the sheet is 1920x1080) under whatever transform the canvas has, so a camera is one `g.setTransform(z, 0, 0, z, W/2 - cx*z, H/2 - cy*z)` before `drawSheet`. Draw order: sheet, wash, ink, lettering. Build all ink once at module level (`schedule` every group, then `build`); `draw(g, t)` is then a pure function of `t`.

## Words

Lettering is part of the plate and is cut, never faded: `engraveText(g, str, x, y, { size, weight, track, italic, align, p })` with `p` running 0 to 1. Every font stack ends in a Korean serif, so Hangul is cut with the same call in the same ink. `engraveText` does not report to the check: register a must-read string yourself with `read(id, text, x, y, w, h)` in screen pixels once `p >= 1` (multiply world positions by the camera, as the starter does). Small English lines (figure numbers, italic names, credits) are texture.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| the cut | one long line being cut, the view riding its tip | the first mark, a beginning | one `stroke` in its own group, a long `schedule`, camera on the tip from `ink.draw` |
| three passes | a form gets its outline, then one family of lines, then crossing, then the darks | work adding up, a thing becoming solid | `engraveShape`, groups `ol`, `h1`, `h2`, `h3` scheduled in overlapping windows |
| states of the plate | the same figure several times, each worked further | stages of one job, before and after | one `engraveShape` per state, later groups left uncut with `instant(group, 99)` |
| magnification roundel | a ring is scribed round a part and flies to the margin with a hairline back to it | this detail, enlarged | `roundelFrame`, `leader`, a second `Ink` drawn scaled inside a circular clip |
| hand colouring | a wash blooms from one touch over the finished black print | the result, the one part that matters | `Wash.add` with `origin` and `t0`, drawn under the ink |
| natural size | a tiny true-size copy beside the big figure | how small or large it really is | the same path through `xf` at a small scale |
| the proof | a mirrored copper plate becomes a right-reading sheet | made final, revealed | `Copper.drawCopper` and `drawGrooves`, then the paper scene |
| the finished plate | title, figure numbers, names, credits, all cut, locked | a document, the summary | `borderInk`, `engraveText`, a still camera |

## Camera

A loupe over one sheet. It rides a tip, pulls out with the zoom interpolated in log space to show what the line belonged to, pushes in to a part, pans along labels at reading size, or locks. No dissolves, wipes or perspective; a change of picture is a printmaking act (a proof pulled, a region re-cut, a new sheet).

## Motion numbers

- Outlines: 2 strokes at once (`conc: 2`), about 0.5 to 1.1 s for a figure. Hatching: 40 at once, each family 0.5 to 1.4 s, the next family starting when the one before is about half done.
- A stroke that opens the flow is scheduled to start before `t = 0`, so frame 0 already shows part of it.
- A whole build stays under 3 s. Letters: 0.3 s for a short label, about 1 s for a title.
- A wash blooms in 0.5 to 1.3 s, regions staggered by 0.3 s; it starts only after the ink of that figure is done.
- Hatch spacing about 1/60 to 1/80 of the figure's height in world units (the starter uses 4.4 on a 400 unit figure); `wMax` near 2 for a large figure, less for small parts.

## What breaks it

A grey or flat fill in the ink; lines of even width; hatching that ignores the form; more than one light direction; colour on lettering, rules or bare paper; an opaque colour; text that fades or slides; a figure outside the plate mark; `Noto Serif Display` below about 26 px (its hairlines vanish, use `Noto Serif` there); spacing so tight that a small figure turns grey.

## Fonts

The demo's Bodoni Moda and Pinyon Script are not shipped. `FONTS.roman` is `"Noto Serif Display"` (600 for capitals, italic 400 for names), `FONTS.script` is `"Z003"`, `FONTS.korean` is `"Noto Serif CJK KR"` (600), which is the Korean fallback of every stack. `"Noto Serif"` 700 for capitals under 26 px.
