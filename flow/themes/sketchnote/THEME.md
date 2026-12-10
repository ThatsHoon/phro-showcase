# sketchnote

One page of visual notes on warm dot-grid paper, made while you watch. Only three tools: a black fineliner that boils very slightly, a grey marker in three strengths for volume and shadow, and one yellow marker for the single thread that matters plus banners and fat arrows. Icons, boxes, banners and hand lettering grow stroke by stroke, the camera rides the pen across the page, and the last frame is a page you could print. Ported from Lemo-Opuscar `styles/sketchnote/demo/index.html` (MIT): its pen, marker, stroke timeline, parts, paper and camera are cut out of the film file into `engine.js`; the bee film's drawings, narration timeline, subtitles and sound events are not here. The style's own document is `STYLE.md` beside this file.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `init()` first in `setup`; the stroke timeline `INK_(pts, o, t0, d)` fineliner, `MRK(clips, o, t0, d)` marker fill (extra clips subtracted for shadows and crescents), `MST(pts, o, t0, d)` one marker stroke, `FILL(pts, t0)` paper fill that hides lines under it, `TXT(s, x, y, size, o, t0, d)` hand lettering; parts `box`, `ribbon`, `fatArrow`, `inkArrow`, `arrowHead`, `sparks`, `bullet`, `dropShadow`; `camera(keys, follow)` and `cam(t)`, `toScreen`; `frame(g, t)` draws the page; `texts(read, t)` registers finished lettering; colours `INK`, `INK2`, `GRY`, `GRY2`, `GRYD`, `YEL`, `YELD`, `YELS`, `PAPER`; geometry `ell`, `rrect`, `bez`, `hexPts`, `shift`, `line` |

Strokes are registered once in `setup`; registration order is layering, start time is separate. Each stroke has its own seed, so a half-drawn stroke is the same stroke as the finished one; only the fineliner's wobble phase boils, on twos at 24 fps. A stroke with a negative start is already on the page at frame 0. Camera keys are `[t, x, y, zoom, ease]` in page units (`'whip'` for a quintic whip; two keys at one time are a cut); `follow: { pts, t0, d, z, from, to }` makes the centre trail the pen tip along a stroke.

## Words

The demo wrote Kalam, Patrick Hand and ZCOOL KuaiLe along pre-built glyph skeletons, none of which are in the clone. Here `TXT` sets the word in `"Noto Sans CJK KR"` 700 and writes each glyph along a pen-order walk over the glyph's own ink (start top-left, always step to the nearest unwritten sample), so words are written, never wiped in. Each letter keeps the demo's small tilt and bob. Keywords 50 to 60 page units, banner labels 40 to 50; nothing below about 28 px at the final zoom.

## Moves

| Move | The picture | What it says | Built with |
|---|---|---|---|
| the page writes itself | outline, marker, then words, element by element | a process explained in order | `INK_` then `MRK` then `TXT` |
| one colour as the thread | a single yellow mark follows one thing through every block | follow this one item end to end | `MST` in `YEL` along the route |
| ride the pen | the camera trails the pen tip along a long line while a second pen fills nearby | travelling with the work | `camera(keys, follow)` |
| shape match cut | push into a round shape, cut to another shape of the same screen size elsewhere | this becomes that | two camera keys at one time |
| dive into an icon | zoom 10x and more into a drawing where a tiny note is written | the detail inside the thing | camera key at 10 to 15x, thin `INK_` and small `TXT` |
| whip | a quintic whip across empty dots to a banner | a jump, a question | camera key with `'whip'` |
| pull-back poster | the last strokes land in parallel while the camera pulls back to the whole page | it all adds up | a final camera key under 1x, overlapping strokes |
| circle the note | the pen loops round one note on the finished page | this is the takeaway | `MST` along an `ell` in `YELD` |

## Camera

One world-to-screen function over a flat page: ride the pen, slow push while words are written, pan along the page, whip across empty dots, dive into an icon, shape match cut, pull back to the whole page. Zoom moves in log space and the centre moves with 1/zoom on big zoom changes. No cuts to other pages, no fades, no page turns.

## Motion numbers

- Outlines take a quarter to half a second per element; words about as fast as a hand writes (about 0.3 to 0.4 s for a two-syllable word here).
- Inside one element: outline, paper fill, marker, shadow, label.
- Boil: a new drawing every 2 frames at 24 fps, a cycle of 3, a phase shift of 0.35 to 0.7 rad (about 1 to 2 px). Marker never boils.
- Box drop shadows 9 to 10 units down-right; dot grid 26 units, 1.3 unit dots.
- The starter checks in about 9 s.

## What breaks it

Yellow used for decoration; text that appears at once or wipes in; per-frame random numbers (flicker); big black fills or shadows falling different ways; an overcrowded page; a camera move that lands on empty paper; a desk, notebook edge, hand or pen prop; a dark background.

## Fonts

`"Noto Sans CJK KR"` 700 for every written word. It is a sans, not a hand; the pen-order writing, the tilt and bob carry the hand feeling. A hand-lettering Korean face would suit better if one is installed later.
