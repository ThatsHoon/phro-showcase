# spreadsheet

One spreadsheet window fills the frame and never leaves it. Cells are wide pixels (64 x 22 at 100 %), every painted cell holds a small value and the value decides its fill, so a close view is a table and a far view is a picture. The formula bar carries the line of the scene, the selected cell is the hero, and the camera is the sheet's own zoom and scroll. Ported from Lemo-Opuscar `styles/spreadsheet/demo` (MIT). The demo is one `index.html` in which the helpers are mixed with its film; the helpers were cut out into `engine.js`, and the film's data, scenes, subtitles and sound are not here. The style's own document is `STYLE.md` beside this file: read §2 (materials), §5 (motion) and §6 (camera) before drawing.

Load it as `import * as S from '/themes/spreadsheet/engine.js'`. The frame is 1920x1080 (`wide`).

## Engine

| File | What it gives |
|---|---|
| `engine.js` | everything below |

| Export | Use |
|---|---|
| `C`, `UI` | The palette (`ink`, `amber`, `ok`/`okInk`, `no`/`noInk`, `big`/`bigInk`, `small`, `refA`, `refB`, `note`, `pastel[6]`) and the font stack. |
| `RH`, `CWID`, `SHEET_B`, `ROWH_W` | Row height and column width at 100 %, the sheet's bottom edge, the row-header width. |
| `camera(keys, t)` | Keys `{ t, at: [col, row], z, e }` to `{ c, r, z }`. Log zoom; `e` is `eio`, `ss`, `eo` or linear. |
| `view(cam, { cols, widths })` | The frame's world-to-screen object `V`: `V.XC(i)`, `V.YR(j)`, `V.box([c0, c1, r0, r1])`, `V.z`, `V.SHEET_Y`. `widths(i)` gives each of the first `cols` columns its width; 0 hides a column and everything to its right reflows. The camera is clamped at row 1 and column A. |
| `sheet(g, V, cell, inside)` | Paints the visible cells and the grid. `cell(i, j)` returns `null` or `{ fill, val, ink, flash }`. Values vanish under 6.5 px. `inside(g)` draws things that live in the sheet, clipped to it. |
| `merged(g, V, range, { fill, border, lw })` | A merged range with a cell border; returns `[x, y, w, h]` for its text. All layout is merged ranges. |
| `selection(g, V, range, t)`, `trail(g, V, range, a)` | The selected cell (ink border, marching ants, fill handle) and the amber afterimage of a hop. |
| `hop(a, b, n, t0, t1, t)` | The cell after whole-cell hops from `a` to `b`. Nothing in the sheet slides. |
| `refBox(g, V, range, colour)` | A reference box, in the colour its name has in the formula. |
| `comment(g, V, c, r, w, h, k, draw)` | A cell comment hanging off a cell. |
| `headers(g, V, { sel, all, clue })` | Column letters and row numbers; folded columns show a double line that `clue` turns red. |
| `chrome(g, V, t, o)` | The shell: title bar, toolbar, name box, formula bar, tabs, status bar, zoom slider. `o` holds `file`, `about`, `name`, `formula`, `caret`, `after`, `rule`, `pressed`, `tabs`, `mode`, `msg`. Draw it last. |
| `cursor(g, x, y, kind, down)` | The mouse: a cross over cells, an arrow over the shell. |
| `typed`, `typedParts(parts, t, a, b)`, `flat(parts)` | Letter-by-letter text; a formula is `[[text, colour], ...]`. |
| `ringD(i, j, c, r)` | Ring distance from a cell, for the order of a sweep. |
| `popK(t, t0)` | The 30 % pop of a value on Enter. |
| `hash2(i, j)`, `mix(a, b, t)`, `colName(i)`, `rect`, `text`, `line` | Seeded cell noise, colour mix, column letters, small drawing helpers. |

Draw order in a frame: `view`, `sheet` (with merged cells, reference boxes and the selection in `inside`), `headers`, `chrome`, then `cursor`.

## Words

Words that must be read sit in merged cells, sized in world pixels times `V.z`, and are registered with `read()` only while their box is inside the sheet viewport (`y >= V.SHEET_Y`, `y + h <= SHEET_B`). Choose the size for the zoom of the last frame: 38 world px at 104 % is 40 px on screen. The formula bar is 26 px and fixed; it is the scene's line but is not registered, like cell values, headers and the status bar, which are texture. Formulas use real spreadsheet syntax in English.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| pull out from a formula cell | close on one cell being typed, then the zoom falls until the values are a picture | one item among all of them; data becomes an image | `camera` keys from z 2 to z 1 or less, `cell` values that draw a shape |
| conditional format sweep | a rule fires and paint runs out in rings from one cell, each cell flashing white, the status bar counting | raw numbers judged all at once | `ringD` for each cell's paint time, `flash`, `chrome` `mode: 'Recalc'` |
| hidden columns | header letters skip, a double line marks the fold; the columns open and show `#`, `##`, then values | what was left out; the fine print | `view` `widths` easing from 0, `headers` `clue` |
| cells that move | cells lift and hop to new places, rows first, then columns; bars grow as they land | a sort, a filter, a regrouping | per-cell start and landing times, positions snapped to whole cells, drawn in `inside` |
| a count drawn as cells | a row of cells filled in proportion beside its number | a share, a quota | `cell` fills up to a column index |
| reference boxes as pointers | each name in the formula has a colour and a box of that colour around its range | where a number comes from | `typedParts` colours, `refBox` |
| merged cell as stage | a range merges open and is typed into | a title, a verdict | `merged` with a growing range, `typed` |
| `####` gag | a column too narrow shows hashes; widening it shows the number | a value too big to believe | `view` `widths`; `sheet` prints hashes by itself |

The starter shows a conditional format sweep inside a pull-out, with the selected cell hopping between three results.

## Camera

Only zoom and scroll, and never above row 1 or left of column A. Pull out from one cell (the part becomes the whole), push into a cell (this number), follow the selected cell hop by hop, whip up to the headers (look at the structure), track along a row or column, hold a locked wide frame for a comparison. The shell does not zoom; only the column header grows a little. No fades: a change of view is a hop, a zoom, a column opening or cells moving.

## Motion numbers

- A formula is typed in 0.8 to 1.4 s whatever its length (about 14 to 30 characters a second); the caret blinks at 4 Hz. In a 4 s flow the starter types one in 0.55 s.
- Enter is a hard cut: the value appears at once and pops 30 % for 0.2 s.
- A painted cell flashes white for 0.12 s. A sweep moves about 0.03 to 0.05 s per ring.
- A hop of the selected cell takes about 0.06 s per cell and leaves an amber afterimage for 0.22 s.
- A column opens in about 0.55 s, each one 0.08 s after its neighbour.
- A compared result stays in frame, whole, for 2.5 s in a film; in a flow it is the last frame.

## What breaks it

Values drawn at 3 to 5 px (grey mush: let them vanish), text too small for the zoom it is shown at, the selection border over a small cell's value, cells sliding between grid positions, a new formula every second, gradients, shadows, glows or floating text outside a cell, more than five working hues, a fill that stands for no rule, a shell that copies a real product.

## Fonts

`"Noto Sans"` for the interface and numbers (the demo used Inter), `"Noto Sans KR"` / `"Noto Sans CJK KR"` for Korean, all through `UI`.
