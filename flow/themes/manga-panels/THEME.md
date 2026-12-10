# manga-panels

A black-and-white manga page that moves: ink and warm paper only, every grey a pattern of dots, panels that ink in on the beat in reading order (right to left, top to bottom), hand-set sound effects slammed letter by letter, focus and speed lines that boil, and one spot colour for one subject. Ported from Lemo-Opuscar `styles/manga-panels/demo` (MIT): `kit.js` is the demo's engine with three changes (it draws on `#c`, `load()` takes a path, and `screenImage()` is added). The demo's film, beat grid, score and its generated drawings are not here. The style's own document is `STYLE.md` beside this file: read §1, §2, §5 and §11 before drawing.

**Material.** In the library the panel art comes from an image generator (characters, a product). This port does not draw stand-in characters. Its panels hold the project's own captures (screens, stills, video frames) printed as screentone in the page: a flow loads them from its `assets/` with `loadImage` from `/core/flow.js`, scales each to the size it will be shown and passes it through `screenImage()`. Paint the one subject pure red (`#FF0000`) in a capture, or mask it, to have it printed in the spot colour. The starter draws two plain placeholder interfaces in code (marked "placeholder") instead of real captures.

## Engine

| File | What it gives |
|---|---|
| `kit.js` | the page: `PAPER`, `INK`, `ACC`, the shared context `X`, `makeGrain()` once and `grain()` last; `panel(t, pts, tin, dir, draw, { dash, slam })` inks a panel in along the reading direction and clips its content; `frame`, `path`, `bbox` |
| `kit.js` | tone: `tone(key, w, h, fn, cell)` dot gradients and `lineTone(...)` cached by key; `screenImage(src, { cell, cap, edge })` prints a capture (detail to ink, flats to a 45° dot screen, pure red to `ACC`) |
| `kit.js` | effects: `focus(cx, cy, rx, ry, n, seed)` focus lines, `speed(x, y, w, h, ang, n, seed, t)` speed lines, `rings`, `star`, `afBox` brackets in the spot colour, `flash(t, at, inv)` impact frame |
| `kit.js` | lettering: `sfx(t, text, x, y, size, tin, o)` slammed sound effects, `shout(...)` the same engine for must-read lines, `text`, `narration` (vertical box), `balloon` (vertical); `shout`, `text`, `narration` and `balloon` register their box in `TX` |
| `kit.js` | images and camera: `load(name, src)`, `IMG`, `put`, `cover`, `coverPt`, `halo(img)` paper rim for things that break the frame; `cam(t, cx, cy, z, rot, fn)` with `HITS` (shake on each hit) and `shake` |
| `fonts.css` | gives the demo's font names to installed fonts (link it from `index.html`) |

`kit.js` draws on the module-level context `X`, which is the flow's own `#c` context. In `draw`, clear `TX` first and pass every entry to `read()` at the end, as the starter does. Draw a printed capture at 1:1 (crop with `drawImage(img, sx, sy, w, h, x, y, w, h)`) so the dots stay crisp; screen again for another display size. One `check` takes about 11 s.

## Words

Must-read lines are shouts (`shout`, `SansSC` 900 mapped to Noto Sans CJK KR Black, 110 to 190 px) with the ink, paper and ink triple stroke, set in screen space outside the camera so a push never cuts them. Korean runs horizontally; `narration` and `balloon` are vertical (good for short Korean or Japanese lines, one column per space). Sound effects (`sfx`) are texture, Korean or katakana, and are not registered. At most one shout per panel beat, placed where it does not cover the subject.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| panel = cut | a new panel inks in on the beat, wiped in the reading direction | the next moment | `panel(t, pts, tin, 'L', draw)` |
| burst | one panel splits 1 → 2 → 4 → 8 on consecutive beats, cells numbered in reading order, a flash per new cell | one fast action taken apart, work in progress | a grid of `panel` calls, number tags, an ink fill for two frames |
| merge to a spread | the gutters close to nothing and one big panel takes the page | everything comes together | gutter width to 0, then one `panel` |
| break the frame | a haloed object drawn over the border | this one thing is the subject | `halo(img)` + `put` above the frame |
| the empty panel | a dashed border waiting, then filled on the beat | next, a promise | `panel(..., { dash: [22, 14] })` or a dashed slot inside a capture |
| time stop | the boil stops, the spot-colour brackets hunt and lock | focus, the moment of a decision | `sfx(..., { frozen: true })`, `afBox` |
| sound effect slam | big outlined letters slam in one after another and boil | an impact, a click, a notification | `sfx` |
| impact frame | two frames of inverted focus lines | a hard cut, a hit | `flash(t, at, inv)` |

## Camera

Mostly a locked page while the panels change (the grid itself is the action). Also: pan along the reading direction across a page wider than the frame, glide through the gutters one beat per panel, push into a point inside a panel and cut on an impact frame, pull back from one panel to the whole page, a slow push on one big panel. Shake on every hit (`HITS`, decaying with τ 0.07 s, 6 to 40 px). No page-turn transitions.

## Motion numbers

- Panel ink-in: 0.1 s wipe; content slammed 40 to 110 px from the reading direction, settled in 0.22 s.
- Lettering: each glyph 1.6 to 1.9× → 1× over 0.13 s with overshoot, 0.03 to 0.09 s stagger, boiling ±1.5 px at 12 fps.
- Boil: focus lines, speed lines and lettering redraw 8 to 12 times a second; images stay still.
- Burst: one split per beat (0.3 to 0.4 s); cells ink in 0.03 s apart in reading order.
- Impact frame: 2 frames; a white flash never full.

## What breaks it

Any smooth grey (alpha over tone, a gradient, a capture drawn semi-transparent or scaled after screening), the spot colour on more than one subject, panels read left to right, lettering over the subject, text inside the camera transform that a push cuts, a panel standing still for more than a beat, page-turn transitions, stand-in characters drawn in code.

## Fonts

`fonts.css`: `SansSC` 900 and `Dela` → Noto Sans CJK KR Black, `SerifSC` 900 → Noto Serif CJK KR Black, `Barlow` 800 / 600 → Liberation Sans Narrow Bold / Regular. List them in `defineFlow({ fonts })`.
