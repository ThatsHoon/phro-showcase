# Swiss Motion Graphics

Flat paper, black type and bars, light greys and one signal colour on a twelve-column grid. Giant numerals stand beside small notes, and every element snaps into place on a beat. Full style rules: [STYLE.md](STYLE.md).

Load it as `import * as S from '/themes/swiss-motion/engine.js'`. Units are frame pixels (1920x1080 in `wide`).

Fonts: `"Liberation Sans"` (a neo-grotesque with Helvetica's metrics) for Latin and numerals, `"Noto Sans KR"` for Korean. `font(g, weight, size)` sets the family; Latin has weights 400 and 700.

## Engine exports

| Export | Use |
|---|---|
| `C`, `setSignal(hex)` | The palette: `page`, `paper`, `ink`, `signal`, greys. Call `setSignal` once; one thing carries the signal colour. |
| `E` | The one ease, `cubic-bezier(.7, 0, .2, 1)`. Everything else is linear. |
| `BPM`, `BEAT`, `E8`, `E16` | The tempo (120) and its note values in seconds. Durations are note values. |
| `snap(t, t1, d)` | 0..1, landing exactly at `t1` and starting `d` earlier. Put `t1` on a beat. |
| `lin(t, a, b)` | A linear segment: lines being drawn, a playhead, the exception. |
| `steps(t, a, b, n)` | A rise in `n` eased steps, for a numeral that climbs one module at a time. |
| `track(keys)` | Snap track of `[t_arrive, value, dur]` keys; values are numbers or arrays (a camera). |
| `M`, `GUT`, `COLW`, `col(i)`, `span(n)` | The frame grid: margin, gutter, column width, the left edge of column `i`, the width of `n` columns. Every x comes from these. |
| `font(g, weight, size)` | Sets the family, flush left; sizes of 90 px and more are tracked in 2%. Measure after it. |
| `page(g)` | The ground. Draw first. |
| `columns(g, p, {color, from, to})` | The frame's column lines growing down the page. |
| `paper(g, x, y, w, h, p, {cols, rows, lines})` | A sheet that arrives by a wipe, with an optional module grid. |
| `bar(g, x, y, w, h, p, {color, from})` | A flat bar growing from its left edge or its bottom. |
| `rule(g, x, y, w, p, color)` | A 1 px rule growing along its length. |
| `stroke(g, x0, y0, x1, y1, p, {color, width})` | A straight line drawn linearly; the playhead. |
| `disc(g, cx, cy, r, p, color)` | The signal disc, the one element allowed off the grid. |
| `reveal(g, read, id, text, x, y, p, q, color)` | Text rising out of a clip with `p`, leaving upward with `q`. With `read` and an `id` it is reported to the check once landed. Every must-read label goes through this. |
| `numeral(g, text, x, base, size, up, down, color)` | A giant numeral, optically flush left, climbing with `up` and dropping with `down`. |
| `caption(g, x, y, w, notes, p, q)` | A rule and small notes `[[x, text], ...]`. Notes are texture. |
| `cut(g, x, y, w, h, p, draw)` | Knife cut: a line crosses the box, then the box folds to its midline. |
| `cam(g, [cx, cy, zoom, rot])` | 2D camera; `g.restore()` after. |

## Moves

Names for the brief's `move` (the style's own, `STYLE.md` §8; its camera table is §6).

| Move | The picture | It says |
|---|---|---|
| `grid as quantity` | Columns and rows stand for a count and fill module by module. | The amount is the layout. |
| `snap on the beat` | Every arrival lands on a beat, a group rippling nearest first. | A list, a countdown. |
| `programme` | Rules applied one by one to one artifact, then to many. | A method, not a result. |
| `scale contrast` | A giant numeral or word beside tiny notes. | The one figure. |
| `exception` | One element in the signal colour moves linearly and leaves the grid. | The outlier, the thing that matters. |
| `knife cut` | A line crosses an element and it collapses to its midline. | Removed, refused. |
| `re-flow` | Everything rearranges around a change, nearest first. | The system adapts. |

## How the moves are done

- The frame is a spread: a left page with the programme (the numeral, the rule, notes) and a right page with the artifact.
- Every arrival is a `snap` landing on a beat (0.5 s at 120 BPM); a group ripples one sixteenth apart, nearest first.
- Entrances are wipes and clip-reveals. A numeral climbs in steps; a bar grows from an edge; paper wipes in.
- One linear move runs through the whole flow (a playhead, a line being drawn), so the frame never stands still.
- A deletion is a knife cut. A rejected item is cut, not faded.
- The exception: one element in the signal colour moves linearly and may leave the grid.

## Breaks the style

- A fade, an overshoot, a spring or a bounce. A second colour. A gradient, a shadow, a glow, grain.
- Text centred or justified; a label off a grid line; two families.
- Many thin columns, which read as a chart. Use fewer, wider modules so the bars have mass.
- Rotating and labelling at once. Rotate, hold, then label.
- A real product interface or a photograph.
