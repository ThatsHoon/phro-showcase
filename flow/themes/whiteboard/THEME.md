# Whiteboard

One glossy dry-erase board. Everything is marker ink drawn in front of the viewer by floating pens; the only things that move are magnets, the eraser and the camera. Full style rules: [STYLE.md](STYLE.md). Start from `starter/`.

Load it as `import * as B from '/themes/whiteboard/engine.js'`. World units are screen pixels at zoom 1 (1920x1080).

## Engine exports

| Export | Use |
|---|---|
| `INK` | The marker colours: `black`, `blue`, `orange`, `red`, `green`. Pick three at most. |
| `Stroke` | One hand stroke from flat points; every shape below returns one or an array of them. |
| `line(x0, y0, x1, y1, o)` | A straight stroke with a slight bow. |
| `poly(pts, o)` | A stroke through points with sharp corners (icons, ticks). |
| `curve(pts, o)` | A smoothed stroke through points. |
| `arc(cx, cy, r, a0, a1, o)` | Part of a circle; `o.ry` makes it an ellipse. |
| `circle(cx, cy, r, o)` | A hand circle that overlaps past closure; `o.ry` for an oval around a word. |
| `rect(x, y, w, h, o)` | Four strokes with corner overshoot. |
| `roundRect(x, y, w, h, r, o)` | A rounded box in one continuous stroke. |
| `arrow(x0, y0, x1, y1, o)` | A shaft and two head strokes; `o.curve` bends it through a point. |
| `dashed(pts, o)` | A dashed path, one stroke per dash. |
| `hatch(polygon, o)` | A zig-zag scribble fill. |
| `text(str, x, y, o)` | Handwriting, one stroke per glyph in writing order; `o.h` size, `o.align`, `o.color`. Returns the strokes with `.width`, `.text`, `.box`. |
| `Pen(id, color, {park, len})` | A floating marker; `park` is its off-frame rest point in screen pixels. |
| `Timeline` | `draw(pen, shapes, t, {by})` schedules strokes and solves hand speed so they finish at `by`; `erase(path, t, dur)`; `cue(t, type)`; call `end()` once. |
| `zigzag(x, y, w, h, n)` | An eraser path that covers a box. |
| `penPose(pen, t, cam)` | Where a pen is at `t` (drawing, hopping, flying in or out, or `null` when parked). |
| `Camera(keys)` | Keyed 2D camera, `[t, x, y, zoom, rot, ease]`; `at(t)`, `toWorld(sx, sy, t)`. |
| `applyCam(ctx, c)`, `toScreen(c, x, y)` | World to screen transform for your own props. |
| `Board(tl, {W, H, ghosts})` | The renderer. `render(g, t, cam, read)` draws board, ghosts, ink, dry texture, sheen, then `objs` and `overlays`. |
| `board.label(id, strokes, until)` | Registers a `text()` result so `render` reports it to `read` once fully written. Every label a viewer must read goes through this. |
| `board.objs`, `board.overlays` | `{draw(g, t, c, cam)}` lists for props (world) and screen-space layers. |
| `drawMarker(g, pen, pose, c, t)` | Draws a pen with its cast shadow. |
| `drawMagnet(g, x, y, c, {r, lift, color})` | A round glossy magnet; `lift` grows its shadow. |
| `drawEraser(g, eraser, t, c)` | The felt eraser riding an entry of `tl.erasers`. |
| `ribbon`, `resample`, `chaikin` | Low-level stroke fill and path helpers. |

## Moves

Names for the brief's `move` (the style's own, `STYLE.md` §8; its camera table is §6).

| Move | The picture | It says |
|---|---|---|
| `stroke order` | A formula or a figure written part by part, in the order it is explained. | The reveal is the explanation. |
| `pen leads` | The pen draws a line and the camera rides it to the next region. | One idea leads to the next. |
| `magnet` | One magnet carries the subject: it slides, lifts, drops, sinks. | The one thing that moves through the system. |
| `eraser rewind` | The eraser wipes a trail backwards; a ghost stays. | Undo; what if it had not happened. |
| `two pens` | Two pens draw two quantities at once. | A comparison, live. |
| `ghost` | A faint earlier drawing becomes the point. | What was replaced; the first draft. |
| `full board` | The camera pulls back until every region is one picture. | The whole system. |

## How the moves are done

- Put the stage on the board before t=0: draw it with a pen you never render, at a negative time. Frame 0 then shows a lesson already begun.
- Write labels and draw arrows live, each in a `{by}` window, in the order the workflow runs. The reveal is the explanation.
- Give the item that travels to a magnet: slide it with a small `lift`, land it with none.
- One colour per meaning: dark ink for things, a second for process, the accent for the result only.
- End on the answer circled or ticked, pens parked (a pen needs 0.4 s after its last stroke to leave).
- Rewind with the eraser; compare with two pens at once; let a ghost mark become relevant.
- Move the camera a little or ride the pen. No cuts.

## What breaks the style

- Text set with `fillText`, fades, slides, scaling boxes, glows, gradients on ink. Ink only appears under a pen.
- A hand, an arm, a cursor.
- More than three ink colours, or the accent on anything that is not the point.
- Perfect geometry: closed circles, mitred rectangles, straight ruled lines.
- A pen with overlapping jobs (the console warns `pen ... late`); give the second job to another pen.
- Labels under 44 px, or half out of frame after a camera push.
- An eraser path that crosses a label still registered (pass `until` to `board.label`).

## Lettering on this machine

`text()` draws glyphs from installed fonts instead of the source's single-line font: Hangul from Noto Sans KR at weight 100 thickened with a round marker stroke, Latin and digits from Ink Free. Each glyph gets its own tilt, lean and size, and is uncovered along a pen trace, so it reads as written but not in true stroke order.
