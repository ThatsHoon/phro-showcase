# news-package

A television channel's on-air graphics, flat over ink: a brand plate that is also the corner bug, a rundown of numbered rows, a paper strap that stays at the bottom of the frame, split-flap tiles, tilted stamps, and one transition, a vertical band that brushes the old picture off. The look is the system of parts and the way they are cut, not a way of drawing. Ported from Lemo-Opuscar `styles/news-package/demo` (MIT): the helpers were cut out of the film's single `main.js` into `engine.js` and now take the context and their words as arguments; the film's four stories, its data, map, photo plates, voice, subtitles and sound are not here. The style's own document is `STYLE.md` beside this file: read §2 (zones), §3 (parts) and §7 (cutting) before drawing.

Load it as `import * as N from '/themes/news-package/engine.js'`. Units are frame pixels at 1920x1080; the strap, bug and source line sit at fixed places, so the theme is `wide` only.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `C` (palette) and `setAccent(base, light, dark)`; `F` (font strings `kr9`, `kr7`, `n8`, `n6`, `mono`) and `FONTS` for `defineFlow`; `text(g, s, x, y, font, color, align, tracking, { read, id })` and `tw`; `studioBg(g, t)` the drifting studio; `plate(g, cx, cy, s, name, glint, drop)` the brand plate; `bug(g, name, label)`; `tab(g, x, y, kr, en, open, h, flash)`; `strap(g, { tab, head, sub, end, flash, read, id })`; `source(g, en, kr)`; `cornerTag(g, en, kr)`; `row(g, x, y, { n, head, sub, date, k, sweep, tick, hl, w, h, read, id })` a rundown row; `tick(g, cx, cy, k)`; `flipTile(g, x, y, w, h, from, to, t0, t, font, col)`; `stamp(g, cx, cy, kr, en, k, ring, { rot, read, id })`; `wipeBand(g, x)` and `wipe(g, k, oldFn, newFn)` |

Not ported, because they are the film's content or need files that are not here: the threshold line chart, the falling bars, the Europe map with flying documents, the quote card, the spec card with proportion bars, the photo plates with their grade and grain. Build them from `text`, `tab`, `stamp` and plain canvas calls when a flow needs one; `STYLE.md` §3 gives their sizes.

## Words

Korean headlines are `F.kr9` (weight 900) in white on ink and in ink on paper or on the accent. A label is two lines of different rank: the Korean line, then a smaller Latin line in condensed caps (gold on ink, dark olive on paper). Datelines and sources are mono caps with wide tracking. Pass `{ read, id }` to `text`, `row`, `strap` or `stamp` for a line that must be read; `row` and `stamp` register only once they have landed. Nothing wraps.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| rundown ticked off | numbered rows flip in on the beat, then each gets its tick | these are the steps, and now they are done | `row` with `k`, `sweep`, then `tick`; `hl` frames the one on air |
| strap never leaves | one paper strap at the bottom; only its words and its tab change | what we are looking at right now | `strap`, a new `tab` with `flash` |
| tab is the category | the tab flashes white and names the new part | a new chapter starts | `strap({ tab, flash })` or `tab` |
| split-flap before and after | a tile's top half falls and shows the new value | a value changed, from this to that | `flipTile` with `from`, `to`, `t0` |
| sting becomes the bug | the plate slams in large, then flies to the top right and stays | the programme and its opening are one object | `plate` with `drop`, `glint`, interpolated to `BUG` |
| band wipe | an accent band crosses; the old picture and its strap are on its right, the new on its left | next item | `wipe(g, k, oldFn, newFn)` |
| verdict stamp | a tilted accent block lands from large with a ring | the conclusion, in one word | `stamp` |
| date in the eyebrow | a mono caps line over every graphic | when, and from whom | `text` with `F.mono`, `cornerTag`, `source` |

## Camera

There is no camera. The frame is a flat panel: at most a 2 to 4 percent slow push on the content block during a shot. Changes of picture are the band wipe (between items) or a hard cut (inside one). No dissolves, no perspective, no page turns.

## Motion numbers

- 120 BPM: every entrance, flip and cut sits on a beat (0.5 s) or a half beat.
- Rundown rows flip in 0.3 s with a back ease, 0.4 s apart; the light sweep on a row takes 0.4 s; a tick pops in 0.22 s with overshoot.
- A split-flap tile turns in 0.26 s; tiles of one board start 0.2 s apart.
- A stamp lands from 1.8x in 0.16 to 0.18 s; its ring expands for 0.45 s.
- The band wipe takes 0.3 s; the new picture starts moving about 0.3 s before the band shows it.
- A tab's white flash decays in 0.2 s. Something in the package acts every 0.5 to 1 s.

## What breaks it

A strap drawn once on top so a wipe changes the picture under the old headline; content placed below y 840 while the strap is up; more than one fact in a picture; a second accent colour (the orange is reserved for breaking news); gold text on paper; more than one stamp in a picture; centred title-and-bullets layouts; fades and 3D moves; a real broadcaster's logo, colours or name.

## Fonts

`"Noto Sans KR"` 900 and 700 for Korean and headlines. `"Liberation Sans Narrow"` 700 and 400 stands in for the demo's condensed face (numerals, the plate, Latin lines); it is lighter than the original's 800, so sizes are a little larger. `"Liberation Mono"` for datelines.
