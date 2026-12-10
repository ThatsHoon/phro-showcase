# crayon-book

One page of a children's picture book being drawn while you watch: wax crayon on warm toothy paper, about a dozen crayons, colour that runs past its outline, lines that tremble because every drawing is a new one, and at most one watercolour wash that the wax pushes away. The look is physics, not a filter: wax sticks only where pressure reaches the paper's tooth. Ported from Lemo-Opuscar `styles/crayon-book/demo` (MIT). The film's page, its girl, moon and sheep, the book-on-a-desk ending, voice and score are not here. The style's own document is `STYLE.md` beside this file: read §2 (wax, wash, knock-out), §5 (what steps at 12 fps) and §9 (wash pitfalls).

The compositor is WebGL2 (`gl.js`) on its own canvas, printed into the flow's 2D canvas each frame. No three.js.

## Engine

| File | What it gives |
|---|---|
| `crayon.js` | font of `text()` changed. Draws into pressure layers (RGB colour, alpha pressure). `layer()`, `clear(L)`, `line(L, pts, o)` (ribbon with wobble, taper, streaks, `draw` 0..1 to draw it on), `fill(L, poly, o)` (zig-zag hatching past the outline, `draw`, `cross`), `dab`, `text(L, str, x, y, o)` (screen px, `reveal` writes it letter by letter), shapes `ellipse`, `handCircle`, `bez`, `smooth`, `xf`; `CAM`, `BOIL`, `sx`, `sy`, `FONT` |
| `rig.js` | unchanged. `group()` (knock-out, fill and line layers), `clearGroup`, `part(C, poly, fill, line, o)` (a part hides what was drawn before it; pass the polygon closed, first point repeated), `erase`, `knock`, `tube` (limbs), `curve` |
| `gl.js` | tooth cached for speed. `makeComp(canvas)` → `paperCam`, `begin()`, `crayon(canvas, o)`, `group(G, o)`, `knock(canvas)`, `wash(canvas, o)`, `image(canvas)`, `finish(o)`. Passes run in the order the page is made |
| `pal.js` | unchanged. `PAL.crayon` (the box: ink, yellow, orange, red, pink, peach, brown, ochre, green, sky, violet, white), `PAL.paper`, `PAL.wash` (ultramarine) |
| `engine.js` | cut out of the film's files. `makePage()` → `{ comp, step(t, amp), cam(x, y, s), print(out) }`; `star(L, x, y, r, seed, rot, o)`; `washBand(LW, band, u)` and `bandFront(band, u)`; `printed(PK, PT, read, id, str, rv, o)`; `K`, `pr`, `FONTS` |

A frame is: `page.cam()`, `page.step(t)`, clear the layers that change, draw, then `comp.begin()`, `comp.crayon(...)` for what lies under the wash, `comp.wash(...)`, `comp.group(...)` for figures that must stay clean, the printed words, `comp.finish()`, `page.print(out)`. Draw what never boils (white wax, background colouring) once in `setup` with `boil: 0`.

Speed: each `crayon`, `knock`, `wash` call is one full-frame pass, and in the software renderer an empty layer costs as much as a full one. Put things that do not overlap on one layer and skip a pass whose layer is empty. A layer drawn with a grain offset (`goff`) takes the slow uncached path.

## Words

The book's printed words are one line at the bottom on a patch of bare paper, written left to right, in the outline colour, 56 px (`printed`). The demo's handwriting faces are not shipped, so they are set in `"Noto Sans KR"` 700 through `text()`, which tilts and jitters each glyph. A big word on the page is better hand-lettered with `line()`, as the starter does for the white-wax result; a font at that size looks typeset. Register hand-lettered words with `read(id, text, x, y, w, h)` over their box, from the moment the wash has uncovered them.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| wax resist | white crayon nearly invisible on the paper from the first frame; a wash passes and it is there | it was here all along | white `line` / `star` / `dab` at pressure about .8 under `comp.wash` |
| drawn live | outlines grow along their length just ahead of the story | being made, step by step | `line` with `draw`, `part` |
| colouring is an action | hatching fills a shape row by row, past the outline | work being done, a state changing | `fill` with `draw`, `cross` |
| the held wash | camera locked wide while a wet band crosses the page | the turn; night, weather, time | `washBand` on a density layer, two overlapping bands |
| boil | a held drawing trembles on twos; calmer when the story rests | alive, then quiet | `page.step(t, amp)` |
| child logic | faces on objects, wrong perspective, numbers in the sky | warmth, a joke | `dab` eyes, `handCircle`, a new drawing per pose |
| substitution | one drawing replaced by another on the beat, no in-between | a reaction | draw pose A before the beat, pose B after |
| glint | a small yellow cross on each star as the brush reaches it | a count, one by one | `line` on the top layer, timed from `bandFront` |

The starter shows wax resist: a parcel is drawn and coloured, then the wash uncovers the result.

## Camera

Locked full page; a push toward one figure; a tight follow while the world draws itself ahead; a slow truck that reads left to right; held wide while the brush moves. The camera runs on ones, drawings on twos. A change of place is drawing on, colouring over, the wash or a pan. Nothing fades. The demo's pull-back to a book and its page turn are not ported.

## Motion numbers

- Drawn things step at 12 fps; the brush front, glints and camera at 24.
- A line draws on in 0.4 to 0.9 s; hatching fills a shape in about half a second; a printed line is written in 0.2 to 0.35 s.
- One wash band crosses the page in about 1 s, slow at both ends; a second band starts a quarter second later from the other side and overlaps the first by 70 px.
- Outline 8 px on things with faces, 4 to 5 on fine objects; hatching gap about 10 px; pressure .9 with a cross pass wherever a wash will cross.
- Wax threshold, paper colour and emboss are the demo's (`gl.js` defaults).

## What breaks it

A dissolve or a fade; black outlines; more than one wash colour, or a wash painted over a figure (draw figures after it, in a `group`); light-pressure colouring under a wash (it turns muddy); a gap between wash bands (a white stripe); small text or exact numbers; tidy fills that stop at the line; more than about a dozen colours; a dark box behind the printed words.

## Fonts

`"Noto Sans KR"` 700 for printed words (no handwriting face is installed). Big words are hand-lettered in crayon strokes.
