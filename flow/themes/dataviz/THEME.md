# dataviz

A chart that tells a story. Warm cream paper with fibres and a faint dot grid, dark ink axes, data dots coloured by their value with a thin ink ring, and a red and blue pencil that taps every mark and writes notes pinned to the numbers. The chart is the camera, the rhythm and the plot: each movement is a chart operation (a mark lands, an axis grows, the scale changes, a series morphs, a note is pinned). Ported from Lemo-Opuscar `styles/dataviz/demo/engine.js` (MIT); the engine is unchanged except for its fonts, and the demo film, its data, voice and score are not here. The style's own document is `STYLE.md` beside this file: read §1 (which chart the data asks for), §3 (colour means the value, and the two leads) and §6 (camera) before drawing.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | paper and camera: `drawPaper(g, cam)`, `applyCam`, `w2s`, `s2w`, `viewRect`; colour: `P`, `valueColor(v, { center, half })`, `rampRGB`; pencil: `pencilStroke` (any polyline, drawn on with `progress`), `inkShape` (any closed shape: fill, hatching, hand outline), `leader`, `ringPath`, `bracketPath`, `quadPath`, `wavePath`, `heartPath`, `sparklePath`, `dashedCell`; marks: `dataDot` (pop and ripple from `fresh`), `inkLine`, `stripe`, `morphMark` (dot to stripe), `plotShape`, `stripesFill`, `dotTrail`; words: `handText` (written on, returns the tip), `measureHand`, `setType` (printed, letter by letter), `caption`; the performer: `drawPencil({ tip, s, lift, flip, ang })`; `FONT`, `FONTS` (pass `FONTS` to `defineFlow`) |

World units are chart pixels at zoom 1; the camera is `{ x, y, zoom, roll, sx, sy }`. `drawPaper` applies the camera, so world drawing follows it directly; `drawPencil` works in screen pixels, so give it `w2s(cam, x, y)`. Pin every note to its mark in data space (the mark's position plus an offset) so a rescale keeps the layout.

## Words

Notes are pencil handwriting in the original. No handwriting face with Korean is installed, so `handText` sets `"Noto Sans KR"` 500 in the lead's colour; the per-glyph jitter, the graphite grain and the left-to-right write-on are kept. The headline is a serif (`FONT.serif`) set above the plot with `setType`; ticks and units are mono. `handText` and `setType` do not report to the check: register each must-read string yourself with `read(id, text, ...w2s(cam, left, top), width * zoom, size * zoom)` once its progress reaches 1. At the widest view keep notes at size 42 or more.

The starter's series is generated. A real flow plots real numbers from the tool and never changes them; only the framing changes.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| one mark, one fact | a single dot lands, close, and a note is written beside it | this one case | `dataDot` with `fresh`, `handText`, `leader`, `ringPath` |
| axes grow | the baseline, then the value axis and its ticks, drawn as the view opens | the unit arrives with the frame | `pencilStroke` with `progress`, `setType` |
| pinned notes | handwritten words tied to marks by a curved leader and an open ring | where it began, where it turned, where it ended | `handText`, `leader`, `ringPath`, data-space offsets |
| the lead flips | the pencil turns end over end from blue to red before a mark | a turn: from the ordinary to the record | `drawPencil` `flip` 0 to 1 |
| breaking the frame | a mark lands above the top of the plot; the axis rescales in steps | more than the chart expected | a stepped value range, a camera jolt (`sx`, `sy`) |
| encoding morph | each dot falls and widens into a stripe, in a staggered sweep | the same data, seen whole | `morphMark` with a per-mark `u`, `stripe` |
| scale switch | the view pulls back and more of the record is added on the left | one value inside the long series | camera pull and pan, more points |
| the empty next cell | a dashed slot after the last mark | the value nobody knows yet | `dashedCell` with `progress` |
| any shape as data | a logo or an object drawn as a filled pencil shape, a dot series or stripes | the thing measured, in the chart's own hand | `inkShape`, `plotShape`, `stripesFill` |

## Camera

One sheet of paper, one take. Start close on one mark and follow its leader; pull back as the axes grow; track the pencil with the newest mark at about 60% of the width; rise with rising data, a slight roll creeping in; punch in over two frames with a decaying shake for a surprise; lock off while a morph happens; hold on one mark, then pull back to the whole. No fades and no cuts: a change of framing is a chart operation.

## Motion numbers

- A dot lands with a pop of 0.25 s (to 155%) and a ripple of 0.6 s; switch the ripple off when marks arrive less than about 0.1 s apart.
- To speed up, halve the gap between marks instead of moving faster: quarters, eighths, sixteenths.
- The pencil lifts before each tap (`lift` 0.15 to 0.35), lands as its shadow meets the tip, and hovers higher (0.6 to 0.7) when it hesitates before a key mark.
- A rescale goes in four eased steps; a calm one is smooth. Hold a pierced frame at least half a beat.
- Lines: axes 1.4 to 1.6 px, the series 2.4 px, grid 1 px. Dots 6 to 7 px radius with a 1.5 px ink ring.
- Zoom from about 2 on a single mark to about 1 for the whole chart, interpolated in log space.

## What breaks it

Colour used for anything but the value (the one exception is a single accent mark). A ramp stretched to make a change look larger. Invented or extrapolated numbers. Several charts at once, a dashboard, a slide with a chart on it. Notes that float free of a mark. Marks that appear without the pencil. A fade to blank or a dissolve. Red lead for an ordinary note.

## Fonts

`"Noto Sans KR"` 500 for pencil notes, `"Noto Serif KR"` for the headline and caption, `"Liberation Mono"` for ticks and units.
