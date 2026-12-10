# archive-lighttable

Real material laid on a cool backlit light table and read through a loupe. The table glows near-white, the objects transmit its light, and the only colour is one signal orange for marks, rings and readings. In this plugin the objects are the project's own captures (screens, stills, video frames): a flow loads them from its `assets/` and puts them on the table as backlit prints, or as glass negatives when the point is a develop. The loupe drops on one capture, and inside the glass the capture changes state: a row lights while the rest dims, a figure lifts out into a reading card. Ported from Lemo-Opuscar `styles/archive-lighttable/demo` (MIT); the demo's Wright-brothers scans, photograph-space parallax, subtitles and index are not here. The style's own document is `STYLE.md` beside this file: read §2 (materials), §6 (camera) and §9 (pitfalls) before drawing.

The starter has no real capture, so it draws two plain stand-in screens marked `PLACEHOLDER CAPTURE`. A real flow passes real captures: `setup` does `await loadImage('assets/list.png')` (from `/core/flow.js`) and hands the image to `makeTable`. Never stand a drawn imitation in for a capture in a real flow.

## Engine

`import * as A from '/themes/archive-lighttable/engine.js'`. Frame units are pixels of the 1920x1080 frame; world units are texture pixels of an item with `k: 1`.

| Export | What it gives |
|---|---|
| `makeTable({ items, panel, W, H, scale })` | Builds the WebGL2 table once in `setup`. `items`: up to 4 `{ img, c, r, k, kind, level }` (bottom first; `kind` `'paper'` or `'negative'`), packed into one 2048 atlas. `panel`: the lit area `[x0, y0, x1, y1]` in world units. `scale` 2/3 by default. Returns `{ items, draw(st, key) }` |
| `table.draw(st, key)` | One picture: `st = { cam, t, light, lens, bands, dim, dev, enter, sceneDim }`. `bands`: up to 4 `{ item, box, p }` text lines lit left to right (box in texture px). `dim`: per item, the rest of the page dimming. `dev`: the develop front inside the lens (0 to 1.25, then 1.3 = all positive). Pictures are cached by `key` (pass the 24 fps step) |
| `print(g, pic)` | Prints the picture into the frame, scaled up |
| `camera(keys)` | `[t, [cx, cy], zoom, rollDeg]` keys on monotone curves, zoom in log space; returns `t => cam` |
| `w2s(w, cam)` | world to frame px; every table mark goes through it |
| `toW(item, p)`, `toT(item, w)` | texture px of an item to world and back |
| `loupe(d, cam)` | One dive: `{ lw, R, tDrop, tLift, S, C, k }` returns `(t) => lens` (screen centre `ls`, radius `R`, inside scale `S`, inside centre `ic`, pincushion `k`, alpha `A`, `lift`) |
| `int2s(w, lens)` | a world point seen inside the lens to frame px, for marks on what the glass shows |
| `lightOn(t, t0)` | the switch-on flicker: 0.55, 0.12, 0.8, 0.5, then steady 1 after 0.5 s |
| `ring`, `dot`, `line`, `plate`, `wipe` | the overlay marks: signal rings drawn round, anchor dots, hairlines, dark caption plates, a wipe clip |
| `lensClip(g, lens)` | clips the loupe and its skirt out, so table marks never draw over the glass |
| `PAL`, `setSignal(hex)`, `FONT`, `font(g, role, weight, size)` | colours (table `#F7F9FB`, ink `#15171A`, signal `#FF5A1F`, plate) and the three font roles |

Inside the shader: the light table with diffuser noise, aluminium frame and dark desk; paper as transmission with a warm edge glow and lit/dimmed lines; glass negatives as `T = 0.035 + 0.9 (1 - pos)^1.25` with a develop front; the loupe with 2.5x magnification, pincushion and RGB fringe near the rim, a black bevelled ring, a refracting acrylic skirt and a lift shadow; procedural dust fixed to the table; vignette and grain.

## Words

Korean goes on light ground in ink (`FONT.sans`, 700, 32 px or more), on a dark caption plate in paper white. Identifiers, magnification and figures are monospace (`FONT.mono`); a figure that is the reading is 100 px or more in signal orange. A label attaches to its object: an anchor dot or ring, a leader, then the text; a reading the viewer must finish sits in a plate held still on screen, not on the moving table. Register each with `say()` or `read()`.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| the line lights up | inside the lens one row of a capture brightens, the page dims, an underline draws | this entry, out of all of them | `bands`, `dim`, `line` clipped to the lens |
| reading lifts out | the row's figure is ringed and a leader pulls it into a dark card that counts up | the number the capture holds | `ring` at `int2s`, `plate`, `wipe` |
| loupe drops | the loupe falls onto a capture at 1.35x, shadow tightening, in 0.4 s | choosing one piece of evidence | `loupe` with `tDrop` |
| push into the glass | the camera zooms until the lens fills most of the frame while the view inside widens | look closer | `camera` keys + falling `S` keys |
| negative to positive | a capture laid as a negative develops from the lens centre with a warm front | the hidden state made visible | `kind: 'negative'`, `dev` |
| table switches on | the dark table flickers to full light, captures appear in transmission | the archive opens | `lightOn` |
| table glide | the camera glides and rolls over several captures in order | a sequence of evidence, a timeline | `camera` keys across items |
| two records side by side | two caption plates, each with a crop of its capture, held still, then one is struck | before against after, claim against fact | `plate`, `picture()` crops, `line` |
| pull back to the table | the camera rises to the whole table; each capture's tag flies into one list | everything at once, an index | `camera` to low zoom, tags lerped to a panel |

## Camera

One camera over one table, a 2D centre, zoom and roll; framing changes by zoom and by passing through the loupe, never by cuts or fades. Glide toward a capture with a small roll that levels it, slow while the loupe lands, push in until the lens is two thirds of the frame height, hold for reading, rise out and glide on, or pull back to the whole table at the end.

## Motion numbers

- 24 fps; the starter draws every frame from the 24 fps step and caches the picture by it.
- The light flickers on over 0.5 s (steps at 0.13, 0.25, 0.38, 0.5 s).
- The loupe lands and lifts in 0.4 s with an ease-out, scale 1.35 to 1.
- A push into the lens takes 0.75 to 1.3 s; zoom moves in log space on monotone curves, no overshoot.
- A line lights left to right in about 0.45 s (the demo used 1.2 s for a long telegram line); the underline follows 0.1 s behind.
- A ring draws round in 0.4 s; a reading card wipes in from its leader side in about 0.45 s, the figure counts up and lands.
- Keep the inside of the lens under about 1.5 frame px per capture px, or the capture goes soft.

## What breaks it

A drawn imitation standing in for a real capture; a sepia or aged grade; the loupe sliding over empty table instead of dropping onto an object; labels riding a moving table until they leave the frame; colour fills behind pictures (the signal colour is for marks only); magnifying a small capture until it blurs; marks drawn across the glass rim (clip them to the lens or out of it).

## Fonts

`"Noto Sans CJK KR"` 500/700 for Korean labels, `"Noto Sans Mono"` 400/500 for identifiers and figures, `"Noto Serif CJK KR"` for a title or the one name a capture carries.

## Performance

The picture renders in software WebGL at 2/3 of the frame (1280x720) and is scaled up; inside the lens the three-sample colour fringe is taken only near the rim. One `check` of the starter takes about two minutes on the shared render machine.
