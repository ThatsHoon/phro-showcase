# watercolor

A page of a naturalist's journal that paints itself. Warm fibrous paper lies under everything; every form is made of single translucent brush strokes whose bristles break into dry streaks; things appear stroke by stroke, structure before detail, and a hand-written note with a pen leader names what was painted. No vector outline anywhere. Ported from Lemo-Opuscar `styles/watercolor/demo` (MIT): `engine.js` and `plants.js` are the demo's files turned into ES modules, `page.js` was cut out of the demo's scene and film files. The film's world (zones, long camera walk, animals, fire, rain gauge), its map and the coastline data are not here. The style's own document is `STYLE.md` beside this file: read §2 (stroke and wash), §3 (colour) and §5 (motion) before drawing.

**The paper is generated.** The demo loads a pre-made paper image that is not in the library clone, so `makePaper()` builds the sheet in canvas from the style's recipe. It is close to the poster's paper, not the same file.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `mk(pts, w, col, o)` builds a stroke (profiles `brush`, `leaf`, `even`, `tip`, `trunk`; `nb` bristle tracks); `drawS(c, s, p)` paints it up to fraction `p`; `drawList(c, L, p)` paints a list in order; `sprite(L)` caches a list; `clump` leaf dabs; `edgeOf` an ink edge along a stroke; `qcurve`, `qctrl`, `polar` centre lines; `withSeed(seed, fn)`, `rnd`, `pick`; `monotone` keyframe track; `mixc`, `rgba`; `PAPER`, `INK`, `INK2`; easing and noise |
| `plants.js` | generators with the root at (0,0), up negative, returning `{ S, ... }`: `gum` (also `woody`, `leaves`, `shoots`, `fork`), `ash`, `rfTree`, `mulga`, `desertOak`, `treeFern`, `groundFern`, `fanPalm`, `vine`, `shrub`, `wattle`, `tussock`, `spinifex`, `saltbush`, `farTree`, `cloud`, `uluru`; `COL` leaf palettes |
| `page.js` | `makePaper()` the sheet; `layer()` and `washPoly` for washes painted once; `wipe(c, p, fn)` brush-edge reveal; `mist(c, paper, p, t)` and `mistBand`; `thing(gen, seed)` and `paint(c, th, x, y, p, { t, sway, list })` for an object that paints in and then sways; `hand`, `leader`, `note` for annotations that report their text to the check; `rain`; `SERIF`, `TITLE`, `HAND`, `MONO`, `FONTS` |

Strokes consume the engine's random generator. Build every stroke in `setup` under `withSeed`, or wrap anything built inside `draw` in `withSeed`, or two renders of the same `t` differ and `check` fails.

## Words

Words are written on the paper, never boxed: a quiet title at the top left with a small dab of the accent, and notes beside what they name. `note` grows a pen leader to the specimen and writes the text left to right over a paper-coloured halo; it is reported once fully written. Korean is set in `"Noto Serif CJK KR"` in ink, because no Korean handwriting face is installed. Labels never cover the subject.

## Moves

| Move | The picture | What it says | Built with |
|---|---|---|---|
| painting-in | a thing appears stroke by stroke, trunk before branches before leaves | being built, stage by stage | `paint` with `p < 1`, or `drawList` on a part (`woody`, `leaves`) |
| burst | a whole group paints in within a second | the peak, the yield | many `paint` calls sharing one short span |
| specimen + note | one hero object, a written label, a leader line | this part, named | `note` |
| palette as data | sky, ground and hills blend with a measured value | more or less of something across the page | `mixc` between palette stops, quantised to 4 to 6 bands |
| brush-edge wipe | a wavy edge crosses the sheet and leaves the washes behind it | the scene arrives | `wipe` over a `layer` |
| mist erase | paper rises over the picture behind a wavy edge | ended, forgotten, a clean page | `mist` |
| painted transformation | an object cross-fades to a repainted sprite and regrows | burnt, aged, restored | `sprite(L, col)` for the changed state, `paint` with `alpha` |
| the accent lands | one small element in the single accent colour arrives last | the result, the thing that matters | a few `leaf` strokes in the accent, painted after the rest |

## Camera

A locked sheet with things painted in; a long lateral walk over one continuous world; a tilt along one tall object; a slow push into a detail; a pull-back to a diagram; a mist wash to blank paper; a new sheet sliding over. Cuts are rare and there are no dissolves between unrelated pictures. Leave generous paper margins and one hero subject per view.

## Motion numbers

- A stroke list paints in order; each stroke takes between 12 and 50% of the list's span, so structure is visible first.
- A burst lasts at most about 1 s (0.9 s in the demo).
- Sway starts only when an object is finished: skew `a*sin(1.15t + ph) + 0.4a*sin(2.7t + 2ph)` with `a` about 0.006 for trees and 0.01 to 0.03 for grass.
- A leader grows in 0.4 to 0.6 s; its text is written over 0.6 to 1 s, starting a little after the leader.
- A wash is 3 passes at a third of the opacity with vertices jittered about 5 px.
- Easing is smooth (`ss`, `eio`, `eo`); nothing jitters or snaps.

## What breaks it

A vector outline or a flat fill; pure white paint (light is bare paper); opaque dark colour laid on top instead of more passes; more than five hues plus ink; a continuous colour ramp (it reads as software); text in a box; a hard cut or a dissolve; anything swaying before it is finished; strokes built in `draw` without `withSeed`.

## Fonts

`"Noto Serif CJK KR"` (the stack names `"Noto Serif KR"` first) for Korean titles and notes. `"P052"` for Latin titles and italics, `"Z003"` for Latin hand notes, `"Liberation Mono"` for small measured labels. The demo's Cormorant Garamond, Caveat and IBM Plex Mono are not installed.
