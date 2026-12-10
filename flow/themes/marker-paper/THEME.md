# Marker on Paper

A sheet of warm matte white paper fills the frame and one thick felt marker works a problem on it, stroke by stroke, with no hand in sight. Black draws everything; blue is only for what is given, red only for what is wanted and, at the end, for the answer. One question per sheet; a new step is a new sheet, reached by a peel or by pushing through a drawn mark. Full style rules: [STYLE.md](STYLE.md).

A flow imports `/themes/marker-paper/pen.js` (shapes) and `/themes/marker-paper/sheet.js` (the sheet). The paper is 1920x1080 world units; the engine is fixed to that size, so the format is `wide` only.

## Engine

| File | What it gives |
|---|---|
| `pen.js` | The brush, copied from the demo with three small changes named in its header. `Stroke` and the shapes that return strokes: `line`, `poly`, `curve`, `arc`, `circle`, `rect` (four strokes, corners overshot), `arrow`, `arrow2`, `wavy`, `dashed`, `hatch`. Options: `color` (`'black'`, `'red'`, `'blue'`), `w`, `jitter`, `over`, `bow`. `Ink` (density layers per colour, `stroke`, `layout`, `write`, `setCamera`), `makePaper`, `paperCanvas`, `composeOn`, `INK`, `PAPER`, `FONT`, `reseed`, `setBoil`. |
| `sheet.js` | Cut out of the demo's film file. `makeSheet({ build, keys, seed })`: `build(E)` registers pen actions `E(t0, t1, items)` in drawing order, `keys` are camera keys `[t, cx, cy, zoom, rot?, ease?]`. `T(text, x, y, { size, color, align, id })`: lettering as an item; with `id` it is reported to the check once fully written. `drawSheet(g, sheet, t, read)`: one frame, drawing on twos with three boil drawings, camera smooth. `peel(g, A, tA, B, tB, u, read)`: sheet A pulled off over sheet B. `camAt`, `matrix`. |

A pen action draws its items one after another across `[t0, t1]`; an action that started before 0 is already on the paper in frame 0. Draw in the order black, blue, red.

## Words

Lettering goes through `T(...)` and is written left to right, glyph by glyph (a wipe across each glyph, since the demo's hand font and its stroke-order data are not here). Each glyph keeps a small fixed tilt and size drift; letters never boil. Sizes at full frame: a question or an answer 92 to 120 px, labels 40 to 60 px, never under 34 px. Colour follows meaning: a blue label names a given, a red one the unknown or the answer. No typeset, centred, faded-in text; no subtitle slip in a flow.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| `unknown in red` | The situation in black, the givens labelled in blue, then one red arrow or mark with the thing asked for | This is what we are after | shapes in `black`, `T(..., { color: 'blue' })`, a last action in `red` |
| `same colour, same quantity` | A line of algebra or a list written in the colours of the drawing above it | This term is that line in the picture | several `T` items in one action, each with its colour |
| `scribble out` | A black back-and-forth scribble over a term or a wrong guess, a small note beside it | Negligible, ruled out, wrong | `curve` over a zigzag of points, `T` at 30 to 40 px |
| `push through a shape` | The camera pushes into a small drawn mark until it fills the frame; the next sheet starts with the same mark at the same place and size, then pulls out | Look closer; one cell becomes a table | camera keys up to 7x with `'ei'`, a second `makeSheet` drawn from the cut |
| `bars to scale` | Quantities as thick red strokes at true scale, the tiny one left as a dot | The real proportion | `line` in `red` with a large `w` |
| `peel` | The corner lifts, a fold line sweeps from bottom right to top left, a fresh sheet lies below | A new question, the next case | `peel` over 0.8 s |
| `last red circle` | The final stroke circles the rule or the number on the whole sheet | This is the one thing to keep | `circle(..., { color: 'red' })` as the last action |
| `follow the pen` | Leaned in, the frame travels with the line being made | The line itself is the subject | camera keys along the stroke at 1.5x |

The starter shows `unknown in red` turned around for a job (blue for what came in, red for what comes out) and ends on `last red circle`.

## Camera

Straight down on the paper; it only travels over the sheet and never shows past its edge (`matrix` clamps it). Follow the pen, lean in (2x at most) on the part that matters, pull back to read the whole sheet, push through a mark as a cut, peel. Strokes are redrawn through the camera, so a push-in stays crisp. A text is wholly in frame or wholly out, never cut by the edge: choose the zoom from the text boxes.

## Motion numbers

- Drawings change on twos (12 a second) and cycle three boil drawings; the camera moves every frame.
- A long arc is one sweep of 0.4 to 0.6 s; hatch flicks about 10 ms each; dashes one by one; an arrow is a shaft, then two head strokes.
- Lettering about 12 characters a second for a question, 8 to 10 for labels.
- The red stroke lands last and is held; a finished sheet only boils.
- Line width 6 to 10 px at full frame, a touch denser at touch-down, lifting over the last two widths.
- Peel 0.8 s. Push-through accelerates to about 7x, then cuts.

## What breaks it

Red used twice on a sheet or used for structure; grey, yellow or filled areas; shadows, vignettes, glow or dirt on the paper (only the peel casts a shade); letters that flicker; a text cut by the frame edge; a zoomed bitmap instead of redrawn strokes; equations set in type and faded in; several questions on one sheet; a desk, a hand or a pen in frame; fades, wipes or slides between sheets.

## Fonts

`"Noto Sans KR"` 700 for all lettering, Korean and Latin (`FONT` in `pen.js`). The demo's Kalam and LXGW Marker Gothic are not installed, so the lettering is a clean gothic with the per-glyph hand drift, not a marker hand; its ink goes through the same density layers as the strokes.
