# ukiyoe

An Edo woodblock print that is being printed and looked at: a sheet of washi inside a double ink border, flat colours each from its own block and a little out of register, a black key line on top, wiped gradients in the sky, a vertical title slip and a red seal. The picture is flat and mostly still; the camera travels over the sheet and its mount. Ported from Lemo-Opuscar `styles/ukiyoe/demo` (MIT): `print.js`, `nature.js`, `wave.js` and `traveler.js` are the demo's files (only the lettering font of `print.js` changed), `sheet.js` was cut out of the demo's film file. The film's five views, its timeline, voice, subtitles and score are not here. The style's own document is `STYLE.md` beside this file: read §2 (how a block is made), §5 (what moves) and §6 (camera) before drawing.

## Engine

| File | What it gives |
|---|---|
| `print.js` | `buildTextures()` once in `setup`; `PAL` the pigment set; `FR` the border rectangle; `bokashi` (wiped gradient, per pixel), `kasumi` (mist band), `carve` (tapered key line), `wob`, `line`, `fillPath`, `smooth`, `dense`; `inkify` (grain, baren, specks on a block); `stampLayer`, `stampFn` (printing reveal); `cartouche`, `vtext`, `drawSeal`, `sealCanvas`; `printTex` for big live fills; `mix`, `rgba`, `mk` |
| `sheet.js` | `sheet(ctx, M, view, t, rev, o)` draws one print from its cached blocks; `mount(ctx, M)` the scroll under it; `camMatrix({cx, cy, z, rot})`, `at(M, x0)` for a sheet further along the scroll; `printed(t, t0)` block progress; `slip` (vertical title slip) and `hslip` (one horizontal line) that report their words to the check; `seal`; `q8`, `q12` stepped time; `REG`, `SHIFT`, `REVEAL`; `FONTS` |
| `nature.js` | `mountain` (body, snow drips, glow, key lines), `pine`, `rock`, `rain`, `goose`, `claw` |
| `wave.js` | `sea(x, tq)` rows of swell under a horizon at y 612; `wave`, `waveGeo`, `foam`, `fclaw` the standing wave and its fractal claws |
| `traveler.js` | `traveler(x, px, py, size, { mode })` a small flat figure: walk, stand, sit, back view, hat off; `kasa` the hat |

A view is `{ id, layers, paint }`. Each layer is `{ g, grain, draw(x) }`: `g` is the block it belongs to (0 key line, 1 blues, 2 greens and secondary, 3 reds and figures), drawn once into its own canvas and textured. `paint(x, t, R)` composes the frame: `R.L(name)` a cached block, `R.D(g, fn)` live drawing in block `g`, `R.free(fn)` drawing that leaves the border, `R.border()`. `rev(g)` tells `sheet` how far block `g` has printed.

## Words

Words live on the print as objects: a vertical slip (`slip`) with a pale tab, a horizontal slip (`hslip`) near the bottom, a seal. Never floating type. Korean is set in `"Noto Serif CJK KR"` 700 in sumi; the slip prints in and reports its text once it has landed. Call `slip`, `hslip` and `seal` inside `o.over` of `sheet`, in sheet coordinates, so they follow the camera. A horizontal slip covers the bottom 150 px: keep figures above it.

## Moves

| Move | The picture | What it says | Built with |
|---|---|---|---|
| printing, block by block | key line on bare paper, then each colour lands a few pixels off and slides into register | something being made, stage by stage | `rev(g)` from `printed(t, t0)` with a different `t0` per block |
| the handscroll | the camera slides right to left across the mount and the next sheet arrives | the next station, a sequence of steps | several `sheet` calls with `at(M, x0)`, `cx` eased between them |
| a series of views | one subject placed differently on each sheet | the same thing at each stage; a journey | one helper drawn in every view at another size and place |
| paper is the white | foam, snow, mist or a blank sky are bare paper, which can take the whole sheet back | a clean start, erasing | leave it unprinted; `ctx.drawImage(TX.paper, ...)` over the frame; `o.blank` |
| the frame is an object | something grows past the border into the mount | too big to contain | `R.free` and `R.border` in `paint` |
| alternate impressions | the same key block under other colour blocks | before and after, day and night | two views sharing the `key` layer's drawing, cross-printed with `rev` |
| the triptych | three sheets side by side that join into one scene | three parts of one whole | three `sheet` calls 1920 apart, the camera pulled back or panning |
| slip and seal | a title slip drops in, a red seal stamps | this stage is named, this sheet is finished | `slip`, `seal` |

## Camera

It moves over the print and between prints, never into them. A locked frame; a very slow push toward one thing; a slide along the scroll (shorter slides read as urgency); a tilt past the border into the mount; a pull-back from one sheet to all of them; a crash into the texture; a hard cut to a blank sheet. No rotation in depth, no cross-dissolve. The camera moves on every frame while everything inside the print is stepped.

## Motion numbers

- A block prints in about 0.34 s behind a diagonal noisy edge and slides 5 to 6 px into place. Registration offsets stay at 1.5 to 2.5 px.
- Figures and nature step at 8 fps (`q8`), rain and fast water at 12 fps (`q12`).
- The demo's slides take 1.0, 0.9, then 0.6 s; its push goes from 1.00 to 1.065.
- A slip drops in over 0.35 s (prints in, slides 14 px). A seal goes from 1.35 to 1 in about 0.2 s.
- A big move needs a held beat of about a second to be read.
- Most of the frame stays still: one or two small actions per view.

## What breaks it

Perspective, lighting or shading on forms; gradients other than bokashi; white paint where paper should show; a block with no grain, rubbing or specks (it reads as vector art); a stepped camera; converging field lines; floating captions; a cross-dissolve; more than a handful of pigments; copying a famous print.

## Fonts

`"Noto Serif CJK KR"` 700 (the stack names `"Noto Serif KR"` first) for slips and seals, in place of the demo's brush and Mincho fonts, which are not installed. Hangul in a seal is cut out of the red like the demo's kanji.
