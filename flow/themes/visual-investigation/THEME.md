# visual-investigation

A cold investigation desk on near-black. Several independent sources from one event (a screen capture, a log, a metric) sit in hard-edged grey frames on one shared clock, and the clock is read inside the picture: a big `T+` readout, a red playhead on a chart. When the sources agree on one instant the picture freezes with a white flash, a thin red circle is drawn on the evidence, a loupe opens on the same pixels, the decisive log line is highlighted, and red dashed links from every source converge on that second, each confirmed by a small ticked badge. Red is the only colour and it only points. Ported from Lemo-Opuscar `styles/visual-investigation/demo` (MIT); the page's drawing primitives were cut out of `demo/index.html` into `engine.js` and the chart, loupe, highlight, link and readout helpers were written from `STYLE.md` §8. The demo's archive footage, maps and sound are not here. The style's own document is `STYLE.md` beside this file.

**Material.** The evidence is the project's: captured screens (or frames of a screen recording), its real log lines, its measured series. Load captures with `loadImage` in `setup` and pass them to `cover`; typeset logs with `docCard` (they are transcriptions, so the tag says so); feed real numbers to `chart`. The starter's screen is a stand-in marked PLACEHOLDER CAPTURE and its log and series are invented placeholders; a real flow never shows invented evidence.

## Engine

`import * as I from '/themes/visual-investigation/engine.js'`. Frame pixels, 1920x1080, 60 px margins.

| Export | What it gives |
|---|---|
| `C`, `F`, `FONTS`, `FPS` | Ground, panel, hairline, text, dim, faint, the one accent; paper and ink for typeset cards; fonts |
| `makeGrain()` | Six grain tiles; call in `setup` |
| `ground(g)` | The near-black ground |
| `plate(g, img, sx, sy, sw, sh, X, Y, w, h, {doc, frame, flash})` | An evidence frame: the one grade, grain on sources only, a 1 px frame |
| `cover(g, img, X, Y, w, h, o)` | Fill a panel without stretching; returns `map(px, py)` from source pixels to the frame, for circles |
| `flashRect(g, t, at, ...)`, `cutIn(t, at)` | The 3 to 4 frame white flash and the ≤ 0.1 s cut-in of a source |
| `ring(g, cx, cy, r, k, label, {side, id, read})` | Red circle drawn clockwise; at 60 % a leader and a bold label on a dark chip |
| `loupe(g, img, sx, sy, sw, sh, X, Y, w, h, k)` | A magnified crop of the same source pixels, opening downward |
| `docCard(g, X, Y, w, lines, ks)` | A typeset transcription (logs, messages) with each line typed by its own `k`; returns line boxes |
| `highlight(g, X, Y, w, h, k)` | The decisive line wiped red in multiply |
| `link(g, a, b, k)`, `badge(g, X, Y, t, at)` | Red dashed link drawn to `k`; the ticked corroboration badge |
| `chart(g, {X, Y, w, h, t0, t1, step, series, upTo, now})` | A data chart with a time axis, a series up to the clock and the red playhead; returns `ax(sec)` |
| `readout(g, sec, X, Y, {frozen})` | The big `T+` clock, red while running |
| `tag(g, s, X, Y)` | Source tag above a frame: chip and `type · source` in mono |
| `lowerThird(g, name, code, X, Y)` | Red bar, a bold name, one mono line |
| `txt`, `hair`, `rect`, `fill` | Text (registers with `read` and `id`), hairline, frame, fill |

## Words

Few words per frame: one finding as a heading (Korean `"Noto Sans CJK KR"` 700, 44 px), the highlighted original line, short labels on chart events and circles (30 to 32 px, must-read, registered), and small source tags (texture, not registered). Counters and tick labels are exempt from reading time. No page headers, no English twin under every label.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| hard sync point | the clock stops on one instant every source shows | this is when it happened | `readout`, `chart` `now`, a red dashed line, `flashRect` |
| freeze, circle, magnify | a frozen capture, a red circle drawn, a loupe on the same pixels | look at exactly this | `cover` map, `ring`, `loupe` |
| evidence links | red dashed links from each source converge, badges land 0.12 s apart | the sources agree | `link`, `badge` |
| highlight on the page | the one log line wiped red on its card | the record says so | `docCard`, `highlight` |
| data chart with a playhead | a metric runs under a red playhead with event bands and pins | what the system did meanwhile | `chart`, `fill`, `txt` |
| messages on the clock | log lines or messages type in at their timestamps | the order of events | `docCard` with per-line `k` |
| three-column sync grid | log, capture and chart in columns, each cutting in when its source begins | which source saw it first | `plate` per column, `cutIn`, one `readout` |
| known / unresolved | two columns, ticked items and dashed boxes | what is proven and what is not | `rect` dashed, `badge`, `txt` |
| readouts change scale | the clock changes form between flows (time of day, `T+` seconds, dates) | the story narrows or widens | `readout` with a prefix, cuts |

## Camera

The camera never moves. Layouts change on cuts; inside a frame only a slow push on a capture (≤ 1.06×) is allowed. Things that are drawn draw progressively (circles 0.5 s, links 0.4 to 0.8 s, highlights wiped); everything else cuts in with a white flash.

## Motion numbers

- Cut-in ≤ 0.1 s plus a 0.12 s white flash. Circles 0.5 s ease-out, label at 60 %. Loupe 0.3 s. Links 0.4 to 0.8 s. Badges 0.12 s apart, each settling 1.3 to 1 in 0.18 s.
- The event clock moves at constant speed inside a timed run and stops dead on the sync point.
- Something changes at least every second; only the verdict holds.

## What breaks it

Colour anywhere but the red that points, red used as decoration, empty "no footage" boxes, a reserved timeline band at the bottom, invented evidence presented as real, numbers the sources do not show, more than one finding per layout, centred title slides, dissolves, flying or bouncing elements.

## Fonts

`"Noto Sans CJK KR"` for Korean headings and labels, `"Noto Serif CJK KR"` for quoted translations, `"DejaVu Sans Mono"` (Korean falls back to Noto Sans CJK KR) for tags, timecodes and logs.
