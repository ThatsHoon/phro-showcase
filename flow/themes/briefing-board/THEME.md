# briefing-board

A real whiteboard on a wall, filmed. Window light falls across the enamel, old marker work shows through as ghosts, and physical things are pinned to it: magnetic tags, round magnets, a steel ruler, printed cards, a rubber stamp. Marker ink draws itself in three colours that each mean one thing. The camera stays close and travels along the lines, and only the last move steps back far enough to see the whole wall with its frame and tray. Ported from Lemo-Opuscar `styles/briefing-board/demo/kit/board.js` (MIT). The cut-out photo prints of the original are not here (a theme carries no photographs): what a photo would show is drawn as a card, a prop or a marker sketch. The style's own document is `STYLE.md` beside this file: read §3 (what each ink colour means), §6 (camera) and §8 (native moves) before drawing.

## Engine

| File | What it gives |
|---|---|
| `board.js` | `setScene(scene)` once in `setup`; `renderScene(canvas, t)` draws one frame (board, ink, shadows, props, tray, light, motion blur); `sceneTexts(t)` returns the boxes of every tag, marker word, stamp and card line on screen, to hand to `read()`; `camAt(t)`, `toScreen(p, z, t)`, `toWorld(p, t)`; `bease(u, a, b)` the camera ease; `writeBox(e)`; `THEME` colours; `FONT`, `FONTS` (pass `FONTS` to `defineFlow`) |

A scene is a plain object: `board { w, h, seed, ghosts }` in board pixels (zoom 1 shows 1920 of them across), `cam`, `elements`, and optionally `tray` (markers and an eraser), `hand` (hand-held breath, 0 to 1), `light`, `shade`, `mb`. Elements, in list order:

- `tag { text, xy, size, color, magnetColor, strike { t } }`: a magnetic label; `xy` is its magnet.
- `magnet { xy, r, color }`, `ruler { from, to, w }`, `card { xy, w, h, lines, magnets }` (a line is `{ text, x, y, size, font }` or a bar `{ rule, x, y, w, h, color }`).
- `ink` with `kind`: `line` (`points`, `dash`, `arrow`), `dim` (`from`, `to`, `ext`), `write` (`text`, `xy`, `size`, `align`), `ring`, `arc`, `hatch` (`strokes`). Each takes `color` (graphite, blue, red, grey, water), `lw`, `t`, `d`, and `erase { t }` to wipe it to a ghost.
- `stamp { text, xy, size, rot, t }`.
- Any pinned thing takes `arrive { t, kind }` (`drop`, `swing`, `snap`, `slide`, `fade`), `leave { t, kind: 'pop' }`, `moves`, `jolts`, and a height `z` that sets its shadow and parallax.

The camera is `cam { x, y, z, roll, moves: [{ t, d, dx, dy, dl, dr, a, b }], shakes: [{ t, amp }] }`: moves overlap and add up, `dl` is a change of log zoom. Added in this port: `cam.at(t)` may return `{ x, y, z, roll }` when the flow computes the camera itself (to hold one edge of the view still, for example).

## Words

Tags, cards and stamps are printed labels and take Korean directly. The original writes marker words in a marker typeface; no marker face with Korean is installed here, so `ink` `write` sets `"Noto Sans KR"` 500 in the ink colour, glyph by glyph, with the kit's seeded tilt and baseline jitter. Every text element is reported by `sceneTexts(t)`; pass each box to `read()`. A tag holds one to three words. At the widest framing keep tags at size 60 or more and marker words at 100 or more, so they stay above 28 px.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| ride the dimension line | a blue arrowed line grows across the wall, the view travelling with its tip | how far, how long, how much | `ink` `dim` with `ease: 'linear'`, camera `moves` or `cam.at` |
| whole-wall reveal | every shot was a crop; the last move pulls back to the frame and the tray | all of it at once, the summary | board sized 16:9, one long `dl < 0` move |
| magnets as units | round magnets clack on one per beat, or pop off toward the lens | a count; items added or removed by a rule | `magnet` with `arrive: snap`, `leave: pop` |
| the stamp | a pitted red impression lands and the view jolts | passed, refused, done | `stamp` and a `cam.shakes` entry at the same `t` |
| erase to a ghost | a soft band wipes ink away, leaving a faint trace | the rejected plan, last year's version | `erase { t }` on any `ink` |
| leader to the verdict | a thin arrow rises from the deciding figure to the conclusion | this is why | `ink` `line` with `arrow`, then a red `ring` |
| projection lines | dashed lines carry an edge from one drawing down to another | the same quantity, another view | `ink` `line` with `dash`, colour grey or blue |
| the physical answer | a ruler or a card is laid on the board as the solution | one real thing instead of many | `ruler` or `card` with `arrive: drop` or `slide` |
| struck tag | a red marker stroke crosses a label | this option is out | `tag` with `strike { t }` |

## Camera

Close, off-centre, cropped; the board's side edges stay out of frame until the end. Ride a line with its tip; tilt along projection lines; step back and sideways so a new item is framed with the one before it; hold a judgement frame (the whole item, the limit, the verdict) before the stamp; one long pull-back to the whole wall as the last move. No cuts, no fades, no zoom-to-fit. A hand-held breath of a few pixels runs underneath; a shake only on an impact.

## Motion numbers

- Camera moves use `bease(u, a, b)`, velocity proportional to u^a (1-u)^b with a and b from 1.5 to 4; b larger than a gives a quick start and a long settle. Zoom is added in log space.
- Motion blur is a 1/48 s shutter, sampled up to 6 times (`setMotionSamples(n)` changes the cap; the film used 24) when the view moves more than 2 px in that time. Words are read only where the camera rests.
- A tag swings about 12° about its magnet and settles in 0.6 s; a magnet snaps on from 80 px above the board; a dropped card lands at 55% of its arrival and bounces once.
- A stamp arrives in 0.07 s, from 118% to 100%; pair it with a shake of about 7 px.
- An erased mark keeps about 7% of its ink.
- Ink is flat colour at about 90% with a lighter core and a wet dot on the tip while it is being drawn.

## What breaks it

Red on more than two or three marks in a frame, or red for anything but the decision. Blue for anything but a measure. Text passed in a blur and never rested on. The whole wall shown before the end, or a final wall with an empty middle. Flat vector boxes with no shadow, no height, no pin. A generated or stock picture presented as the real object. Page turns, headers, centred bullet lists, text that fades in.

## Fonts

`"Noto Sans KR"` 700 for tags and cards, 900 for the stamp, 500 for marker words. `"Liberation Sans"` and `"Liberation Mono"` for Latin card lines.
