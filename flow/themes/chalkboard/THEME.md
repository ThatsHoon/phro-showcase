# chalkboard

A real classroom blackboard, clean and dark green, on which chalk writes by itself: every stroke grows along its centre line in writing order, with pressure, and the slate's grain decides which grains take the chalk. One question per board; it moves forward by writing a claim, wiping it with one pass and writing again in the same place. Ported from Lemo-Opuscar `styles/chalkboard/demo` (MIT): the chalk, hand, grain, stage and post files are the demo's, `board.js` is cut out of the film's compositor, `hangul.js` is new. The film's story, its old character forms, voice, subtitles and sound are not here. The style's own document is `STYLE.md` beside this file: read §2, §5 (chalk speed) and §9 before drawing.

## Engine

| File | What it gives |
|---|---|
| `board.js` | `makeBoard(W, H)` in `setup` builds the room once and returns `{ bake(strokes), frame({ t, cam, prev, strokes, slide, wipe }), box(cam, [x0, y0, x1, y1], slide) }`. `frame` draws wall, slates, chalk, the wipe, grain, window light and the chalk front, runs the post pass and returns a canvas to print into `g`. Board units: slate x 0..6400, y 0..1700, the front panel is x 0..`PW` (3200) |
| `chalk.js` | `Stroke` (points, `{ w, color, wob, taper }`, then set `t0`, `t1`), `bake`, `drawStroke`; builders `line`, `curve`, `poly`, `arc`, `zigzag`, `head` (an arrow head); `COLORS` |
| `hand.js` | `writeChar(ch, cx, cy, size, clock, o)` and `writeLine(text, x, cy, size, clock, o)` turn stroke data into timed `Stroke[]` with `.end`; `o = { color, speed, gap, hand: 'child' }`. `writeLatin` needs a single-line SVG font, which is not shipped |
| `hangul.js` | `addHangul(text)` adds every Hangul syllable of the text to the stroke table, built from its jamo; `hangul(ch)` returns one syllable's strokes |
| `hz.js` | the stroke table: the demo's Chinese characters, the digits 0 1 2 8 and the signs ？ + ← → · ✓ |
| `r2d.js` | the slate's grain and the deposit rule (installed by `makeBoard`) |
| `stage.js` | `bakeWall`, `bakeSlate`, `paintGrid`, the room's sizes |
| `props.js` | `drawFront` (grains at the writing point), `Wipe`, `Dust`, `Track` |
| `post.js` | the WebGL2 pass: camera motion blur, vignette, grade, dither. The only WebGL in the theme |

Strokes are built and baked once in `setup` (baking is the slow part: about 20 ms a stroke). A stroke has `layer`: `'FL'` front panel (default), `'FR'` right panel, `'BK'` the back board seen when the front panel slides (`slide` > 0), `'WORLD'` on top. A front-panel stroke with `wiped: true` is removed by `wipe = { t0, t1, w, path }`.

## Words

Korean is written by the chalk like everything else: call `addHangul('…')` with the strings, then `writeLine`. The Hangul is plain block lettering from jamo templates, not a calligrapher's hand; check a new word in a still, because a crowded syllable (a double final under a compound vowel) can close up at small sizes. Latin letters have no stroke data here (the demo's SVG font is not in the library clone): keep board words Korean, with the digits and signs of `hz.js`, or add strokes to `hz.js` in its format. Register a word when its last stroke ends: `read(id, text, ...board.box(cam, [x, cy - size * .52, x + size * 1.04 * n, cy + size * .52]))`. Sizes in board units times `cam.s`: labels 200 or more, the tracked word 400 to 600.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| write, wipe, rewrite | a rough or wrong line is written, one pass takes it off, the right one is written in the same place from the same frame | this, not that | strokes with `wiped: true`, `wipe`, then new strokes after `wipe.t1` |
| tracked part in accent chalk | one word or part keeps the orange chalk wherever it appears | follow this one | `color: 'orange'` on those strokes only |
| sliding panel | the front panel rolls right and a clean back board is there, already written or being written | before that; the hidden step | `slide` 0 to `PW`, strokes on `'BK'` |
| line across the seam | one line leaves a word, crosses the join between panels and circles its match | these two are the same | a `curve` on `'WORLD'` |
| second hand | a pale yellow, wobbly hand writes a question in a corner | someone else asks | `hand: 'child'` |
| chalk as a ruler | an accent bar is laid along a white line and ticked off | how many of this fit that | `line` strokes with short ticks, one per beat |
| worked line by line | a derivation grows downward, each line under the last | a proof, a procedure | `writeLine` chained through `.end` |
| final underline | one firm stroke under the answer | this is it | `line` with `w` 9 |
| the wall | the frame opens until both panels, the tray and the wall are in view | the whole lesson | `cam.s` down to 0.3 |

## Camera

Always flat to the board. Close on the writing; a slow pan along a line; a pull back to a fixed medium frame; the same frame again later for the verdict; a locked frame while a panel slides; a whip of half a second with motion blur to another board; the whole wall once. Eased with a cubic, no bounce. Nothing fades: things are written, wiped or uncovered. No empty board for more than half a second, and no block cut by the frame while it is read.

## Motion numbers

- A big character takes about 0.1 s a stroke including the air between strokes; labels about 0.04 s. Faster than 0.07 s a stroke stops looking like a hand. `speed` 7 to 9 gives that at these sizes.
- One wipe takes about 0.45 s, a band 600 to 800 units wide on a slightly wavy path; it leaves a thin even haze.
- A panel slides in about 1 s and ends on a stop. A whip is 0.5 s at most.
- The pull back in the starter is 0.95 s, zoom in log space, 0.72 to 0.585.
- Write the next block while the last is still being read; hold the frame instead of moving on.

## What breaks it

A dirty board (old swirls, ghosts, dust); equal-width plotted lines for writing; typeset text or anything fading in; accent chalk on arrows and decoration; small writing in thin chalk; glow at the chalk's front; writing while the camera leaves; more than one wipe in a short flow; a rainbow of chalks.

## Fonts

None. Every mark is stroke data; no canvas font is used.
