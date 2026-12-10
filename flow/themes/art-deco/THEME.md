# art-deco

A 1930s poster that moves: gold keylines engraved on warm black, hard-edged shapes with an airbrushed inside, everything built on one vertical axis. Ornament is the picture, not decoration on it: the sunburst is the background, the stepped arch is the frame, the plaque is the label. Things open from the centre and light arrives in counted order. Ported from Lemo-Opuscar `styles/art-deco/demo/engine` (MIT); the four engine files are unchanged except for the font names in `type.js` and the default font of `bulbs.js`. The demo's hotel, characters, scenes, shots, score and subtitles data are not here. The style's own document is `STYLE.md` beside this file: read §2 (materials), §5 (motion) and §6 (camera) before drawing.

## Engine

| File | What it gives |
|---|---|
| `deco.js` | `C` the palette; `goldGrad` the banded metal gradient (move `sheen` for a light sweep); `gline(g, pts, { w, part, double, glow, sheen, color })` the engraved gold line, `part` 0..1 draws it on; `airbrush` a hard-edged shaded fill; `sunburst` (`lines`, `wedges`, `both`, half or full circle, `part`); `stepArchPts` and `archFrame` ziggurat arches; `fan`, `fishScale`, `chevrons`, `sparkle`, `speedLines`, `glow`, `beam`; `ground` and `vignette`; `drawShape(g, pts, { color, halo, trail, glints })` any outline in the deco manner; `starPts`; path helpers `arcPts`, `rectPts`, `polyPart`, `offsetPoly`; easings `seg`, `ss`, `eio`, `eo`, `back` |
| `type.js` | `FONTS`; `goldText`; `titleBar(g, text, cx, cy, { p, out, size, sub, pad, wings })` the plaque that unfolds from a point; `decoDigits`; `yearBadge`; `floorMedallion`; `dial` (a half-circle indicator, value 0..1); `clockFace`; `subtitleCard`; `measure` |
| `bulbs.js` | `buildSign(text, { font, size, spacing })` turns any text into a sign of bulbs (glyphs thinned to a skeleton, bulbs spaced along it); `drawSign(g, sign, x, y, scale, { lit, color })`; `litAll(v)`; `litSequence(t, times, { chaseFrom })` letter i switches on at `times[i]` |
| `cam.js` | `makeCam({ x, y, z, f, yaw, pitch })` a pinhole camera returning `P(X, Y, Z)` and `scaleAt`; `cardTransform` maps a flat card onto a quad in space |

Every function takes the canvas context first and keeps no state. A frame is: `ground`, a sunburst, the frame ornament, the moving thing, plaques, `vignette`.

## Words

`titleBar`, `goldText` and the numerals take Korean as they are: every stack in `FONTS` ends in a Korean face, so a Korean label is set in gold like any other. `titleBar` does not report to the check; register the label with `read()` once its letters have risen (`p` above about 0.8), with the box from `measure(g, text, size, FONTS.title, 6)`. Small tracked Latin under a label (`sub`) is texture. A bulb sign takes Korean too (pass a Korean face as `font`); it was tried with `결과` at 260 px, and denser syllables will crowd the bulbs.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| counted light | a sign of bulbs lights one letter per beat, then a chase runs across it | a count the viewer can follow, a name revealed | `buildSign`, `drawSign` with `litSequence` |
| unfold from the centre | a point becomes a hairline, the hairline opens into a plaque, the letters rise, wings and a glint follow | a stage begins, a name is given | `titleBar` with `p` |
| threshold doors | the frame splits along its centre seam and two leaves swing or slide away | a new place, the next chapter | two clipped halves of the frame moved apart; leaves drawn with `gline` and `fishScale` |
| machine kaleidoscope | fans or figures mirrored around the centre open in turn and lock into one symbol | many parts becoming one thing | `fan` repeated under `g.rotate`, opened with `open` |
| dials carry the plot | a needle, a clock hand or a medallion number moves instead of a caption | progress, a deadline, a level reached | `dial`, `clockFace`, `floorMedallion`, `decoDigits` |
| architectural cutaway | a building seen in section; the subject is one coloured light climbing it with speed lines | a process in stages, rising | `stepArchPts`, `gline` with `part`, `drawShape` with `trail` or `speedLines` |
| sheen sweep and draw-on | a gold line engraves itself, then light crosses the finished object | an unveiling, a route, a signature | `gline` with `part`, `sheen` moved from -0.2 to 1.2 |
| the one colour | one element keeps its own hue in a gold world | the thing the story follows | `color` on `drawShape`, `gline`, `drawSign` |

The starter is the cutaway: one burgundy light rides the centre shaft of a stepped tower, each floor unfolds from the point where it stops, and it ends as the crown.

## Camera

The centre axis does not move. A split along the seam for a change of place; a steep low angle for height (`makeCam` with `pitch`); a pull out to the section of the whole building; straight overhead and mirrored for the kaleidoscope; a push in on a dial or a medallion when the number is the plot; a low oblique along a sign while it lights; a match on shape (circle to circle, ray to ray). No dissolve and no slide.

## Motion numbers

- A plaque unfolds in about 0.7 s: hairline in the first third, opening from 22% to 60%, letters from 42% to 85%, wings last with a small overshoot.
- A bulb flashes to about 1.6 times its level when it switches on and settles in 0.18 s; the chase after a lit sign runs at about 14 bulbs a second.
- Doors, hands and lifts move with a firm ease in and out and stop dead; the light in the starter stops a quarter second on each floor.
- A sheen sweep takes about half a second per object. Lines draw on at the speed of the move they lead.
- Figures step on twos (12 fps); camera, light and draw-on run on every frame.

## What breaks it

An off-centre composition that never resolves to the axis; a line that draws on from one side only; neutral grey-black instead of warm black; a second large saturated area; black outlines; curves that whip like Art Nouveau; a fade or a slide between scenes; flat gold with no band of light; ornament added as stickers on an empty frame; three-digit hex colours (the colour mixing reads them wrongly).

## Fonts

The demo's Limelight, Poiret One, Josefin Sans and Italiana are not shipped. `FONTS` uses `"URW Gothic"` (a geometric sans close to the period) for titles, numerals and small tracked labels, `"P052"` for Roman numerals on a clock, and `"Noto Sans KR"` or `"Noto Serif KR"` (installed here under the name `Noto Sans CJK KR`, which the stacks also list) for Korean.
