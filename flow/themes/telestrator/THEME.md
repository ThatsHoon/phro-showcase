# telestrator

A sports-analysis segment pointed at software. The project's own screen recording plays at full speed, then the picture freezes with a white flash and a small punch, greys down, and a pundit's marker goes over it: a ring around the thing to follow, a glowing line for where it went (dashed if it has not gone there yet), a red patch for the gap nobody covers, one black label with the finding. Then it plays on in slow motion and the line is proved. A studio show's packaging (corner bug, score bar, source clock, stopwatch) sits in the corners from the first frame. Ported from Lemo-Opuscar `styles/telestrator/demo` (MIT); its drawing helpers were cut out of `demo/index.html` into `engine.js`, its match footage, tracking, voice and sound are not here. The style's own document is `STYLE.md` beside this file.

**Material.** The picture is the project's: captured screens or video frames in the flow's `assets/`, loaded with `loadImage` in `setup` and drawn with `footage(g, frames, f)`. The starter draws a plain stand-in interface marked PLACEHOLDER CAPTURE; a real flow passes real captures and puts its marks on the real pixels.

## Engine

`import * as T from '/themes/telestrator/engine.js'`. Frame pixels, 1920x1080.

| Export | What it gives |
|---|---|
| `COL`, `FONT`, `FONTS` | The three roles (`ink` yellow: what we follow; `def` cyan: what stands against it; `space` red: the gap), `chalk`, `board`, `card`; font families; the list for `defineFlow({ fonts })` |
| `footage(g, frames, f)` | The capture at frame `f`; a fractional `f` cross-blends neighbours (slow motion without stutter) |
| `freezeView(t, t0, {cx, cy, creep})` | The freeze camera: punch 1.035 to 1 in 0.35 s, then a 1.2 % creep. `apply(g)` puts the picture and its marks under it, `map(p)` places cards and `read()` boxes |
| `grade(g, freeze)` | The one grade; `freeze` 0..1 desaturates 42 %, cools and deepens the vignette |
| `spot(g, cx, cy, rx, ry, k)` | Everything outside an ellipse darkens to 0.42 |
| `flash(g, t, t0)` | The white flash of a freeze |
| `marker(g, pts, k, col, w, {dash, arrow})` | The marker line drawn along its length: outline, glowing core, highlight, popping arrowhead |
| `ring(g, x, y, r, col, k, t, {ry, beam})` | A ring drawn clockwise with an outer dashed ring turning at 60 px/s; `ry` for a flat screen, `beam` for a moving subject |
| `space(g, cx, cy, rx, ry, rot, k)` | The red patch with its dashed edge |
| `comet(g, pts, col, w)` | A glowing trail with a white head, for something travelling a line |
| `tag(g, read, id, x, y, ko, en, col, k)` | The label card: coloured bar, big Korean line, small spaced English line; registered once landed |
| `bug(g, mode, {mark, name})` | Corner bug top right: show name and mode `live`, `ana`, `rep` |
| `scoreBar(g, {left, right, a, b, fa, fb, time, read})` | Score bar bottom right; `fa`, `fb` roll a count up on its frame |
| `clock(g, sec, fps, mode)` | Source clock top left: `❚❚`, `▶ ½`, `◀◀`, seconds and frame number |
| `stopwatch(g, x, y, sec, {label, hold})` | Counted from source frames; white while running, yellow when it stops |
| `wipe(g, t, t0)` | The slanted yellow band between segments |
| `rewind(g, t)` | Tracking bars, a big `◀◀` and the word, over footage played backwards |
| `wob`, `bez`, `partial`, `plen` | Hand wobble, a bent curve, the first part of a path, its length |

## Words

Labels are `tag` cards: one finding each, a Korean line of 14 characters at most at 40 px (30 px for a name) and an optional English line in the role colour. They sit in empty parts of the screen, never on the thing they describe. Packaging numbers are condensed bold italic; clock and frame numbers mono. Must-read strings go through `tag` or `scoreBar` with `read`; freeze labels need about a second on screen.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| freeze and draw | the recording stops with a flash and a punch, greys, a ring and a line appear | look here, this is the moment | `freezeView`, `flash`, `grade`, `spot`, `ring`, `marker`, `tag` |
| freeze in play | play at 1x to the decisive frame, freeze, draw, play on slow to the payoff | this is what made the result | the above, then `footage` with a fractional frame |
| tracked ring | a ring stays under an item while the screen scrolls | follow this one | `ring` at keyframed points, linear between them |
| frame-counted stopwatch | a time card counts from the frame something arrives and locks yellow when it is done | how long it took, measured | `stopwatch` with source time |
| score flip | the corner bar rolls a count up on the exact frame | it happened, now | `scoreBar` `fa`/`fb` |
| empty space | a red patch on the part of the screen nothing handles | the gap, the miss | `space` |
| rewind | the recording runs backwards with tracking bars | look again | `rewind`, `footage` with falling `f`, ±13 px jitter |
| dual-angle freeze | two captures side by side reach the same moment and freeze together | the same event in two places | two clipped `footage` windows, a 6 px yellow divider |
| packaging wipe | a yellow slanted band crosses the frame | next segment | `wipe` |

## Camera

The picture is the camera: it plays, stops, punches in 3.5 % and creeps. No pans or zooms beyond that, no dissolves; a change of shot is a hard cut or the yellow wipe. Overlays live under the same transform as the picture, cards are placed through `map`.

## Motion numbers

- Freeze: flash 0.1 s at 0.55, punch 1.035 to 1 in 0.35 s ease-out, then 1.2 % creep. Desaturate 42 %.
- Draw order in a freeze: ring, then line or patch, then label, 0.3 to 0.6 s apart. A line draws in about 0.45 s; its arrowhead pops over the last 10 %.
- Slow play at 0.6 to 0.85x, frames cross-blended. A rewind is 0.6 s.
- Outer ring dashes turn at 60 px/s. Score flip is a 0.5 s roll with a yellow flash.
- In the film a freeze holds 1.8 to 2.4 s; a 4 s flow has room for one freeze of about 0.8 s and a slow payoff.

## What breaks it

Explaining before playing (the freeze must follow motion), more than one finding per freeze, marks that do not sit on the real pixels, invented numbers the recording cannot show, packaging that fades in late, a handwriting font, dissolves, and drawn stand-ins passed off as real captures.

## Fonts

`"Noto Sans CJK KR"` 900/500 for Korean, `"Liberation Sans Narrow"` bold italic for packaging numbers and English lines, `"DejaVu Sans Mono"` for the clock.
