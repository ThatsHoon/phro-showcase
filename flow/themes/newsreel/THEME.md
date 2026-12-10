# newsreel

A late-1920s sound newsreel. Real material sits inside a projected 1.37 gate with rounded corners and black on both sides; everything in the gate shares one warm silver print, flicker, weave, scratches and dust. News objects (a page, a screen, a document) are spun into the lens, slammed on a desk, pushed in on and marked in white grease pencil, while a sharp, steady type layer carries place cards and subtitles. Ported from Lemo-Opuscar `styles/newsreel/demo` (MIT): the demo is one canvas page whose helpers were cut out into `engine.js`; its archive films, newspaper scans, map, voice, band and 78 record are not here. The style's own document is `STYLE.md` beside this file (§5 editing, §6 camera on stills, §8 moves, §10 pitfalls).

**Material.** This theme is made of real material. A flow loads the project's own captures (screens, stills, video frames) from its `assets/` with `loadImage` in `setup` and passes each through `grade()` once; a screen shown as a news object takes the print settings `{ lo: 0.3, black: 28, white: 196 }` so it reads like newsprint and the white pencil stays visible on it. The starter has no captures, so it paints a plain stand-in interface in code, labelled `STAND-IN SCREEN` on its title bar; it is a placeholder, never a fake capture. Its index entry carries `"needs": ["captures"]`.

Load it as `import * as N from '/themes/newsreel/engine.js'`. Units are frame pixels (1920x1080, `wide` only). The picture is drawn in gate units (`GW` x `GH`, 1480 x 1080) on the picture layer `P`, then `project()` prints it into the gate.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `GX`, `GW`, `GH`, `GR` (the gate), `FPS` 24, `C` colours, `F` and `FONTS` (font stacks and what to load), `tempo(bpm)` (beat and bar) |
| | `makeReel()`: the picture layer `P` and two spare layers (`F1`, `T2`) for transitions; make once in `setup` |
| | `grade(img, {lo, hi, black, white, levels})`: the base silver grade; one level set per moving clip |
| | `place`, `coverScale`, `clipFrame`, `desk`: fit a still, play a graded frame sequence, the desk under a news object |
| | `spinPaper(c, img, t, t0, tSlam, sFit)`, `paper(c, img, s, rot, fx, fy)`, `jolt(t, tHit)`: the spinning paper, an object on the desk, the slam's damped jolt |
| | `pencil(c, pts, u)`, `ring(...)`, `lineP(...)`, `arrow(...)`, `pencilDark(...)`: grease pencil loops and arrows; soft-lead underlines on print |
| | `globe`, `sunburst`, `beams`, `silverText`, `decoTitle`, `decoFrame`: the ident and the item card packaging |
| | `transition(P, type, u, from, to)` for `wipe`, `flip`, `blinds`, `clock`, `irisopen`; `iris(P, r)` to close |
| | `filmLook(P, frame, strength)`, `project(g, pic, t, footage)`: the projection look on the picture layer, then gate, flicker and weave |
| | `placeCard(g, read, id, en, ko, u, o)`, `subBand(g, a)`, `subtitle(g, read, id, ko, en, a)`: the type layer, registered once complete |

## Words

The type layer is sharp and never weaves. A place card (`PLACE · DATE` in condensed capitals over one Korean line) sits top left of the gate, pulls out in 0.22 s and holds until read. Subtitles are one Korean line (optionally one Latin line under it) centred on the dark strip at the bottom of the gate, never wrapped. Ident and item-card names use `silverText` (geometric display, silver, black outline); their Korean line is `F.SERIF` 900 in cream. Text inside a capture is part of the picture: never retype it as a caption; point at it with pencil.

## Moves

| Move | The picture | What it says | Built with |
|---|---|---|---|
| spinning paper | a capture spins in from a dot, 2.5 turns, ghosts behind it, slams with a jolt, then pushes and punches in on the beat | this just came in, it is news | `spinPaper`, `paper`, `jolt` |
| grease-pencil freeze | the telling frame stops with a jolt, a white loop rings the detail, an arrow points at it | look here: the evidence | `paper` or `place`, `pencil` + `ring`, `arrow` |
| document underline | a page slams, turns, the camera pushes to the paragraph, soft lead underlines the exact words | the rule, in its own words | `paper`, `pencilDark` with multiply |
| ident ritual | searchlights snap on with a flash, the globe grows and turns, the name lands with an overshoot, the iris closes | the show begins (or ends) | `sunburst`, `beams`, `globe`, `decoTitle`, `iris` |
| item card | black, a double deco frame draws itself, the item title lands, a sheen sweeps across | a new story starts | `decoFrame`, `silverText`, `blinds` into it |
| grid deal to flip-book | stills land one per beat, then the camera dives into the first and they play on the beat as stop motion | the steps of a process | `place` per cell, beat timing, a zoom into cell one |
| split-screen duel | two panels slide in, each labelled, trade the frame, the winner pushes the loser out | old against new, A against B | two panels on the picture layer, place cards per panel |
| place card | a dark box with a cream rule pulls out: where and when, then one Korean line | the dateline of the item | `placeCard` |
| transition punctuation | an iris, a diagonal wipe with a bright edge, a flip, blinds or a clock wipe, each used once | a new story, a change of state | `transition` |

## Camera

On stills and captures the camera always has a reason: a spin-and-slam to bring the object in, a slow push then a punch-in on a beat from the whole to the one detail, a pan across a wide capture, a tilt to reveal, a dive into a grid cell. Archive footage keeps its own camera; added moves on it stay under about 6 %. A freeze is held with a slow push (1.00 to 1.07). The gate never moves; only the weave (±1.6 / ±2.2 px) and flicker live in it.

## Motion numbers

- A hot band: 190 to 220 BPM (the demo and the starter use 200: beat 0.3 s, bar 1.2 s). Cuts, slams and card entrances land on beats, most cuts on bar lines.
- Spinning paper: scale `0.06 + 0.94·u^2.3`, rotation `-(1-u)^1.25 · 2.5 turns`, ghosts 18 ms apart at 22 %; slam jolt 16 px damped by exp(-14·Δt), 3 % bounce.
- Grease pencil: a ring in about 0.28 s, an arrow shaft then two barbs in about 0.3 s, lines 7 to 11 px.
- Place card: pulled out in 0.22 s, faded in 0.15 s, held at least the reading time once complete.
- Transitions 0.3 s (blinds 0.32, flip 0.28); iris close to the end of a section.
- Film look: flicker ±3.5 % per frame plus a 3 Hz drift; scratches live 9 frames; 0 to 4 dust specks per frame.

## What breaks it

- Colour, a sepia wash over the silver, a coloured accent, a modern lower third or a slide with bullets.
- A cross-dissolve between stories, a whip pan, a zoom blur; the same transition twice in a flow.
- Anything drawn outside the gate, or the type layer weaving with the picture.
- A screen shown flat and clean without the grade and the projection look; a slow Ken Burns drift with no beat.
- A grim subject told with the jaunty grammar (disasters, deaths).

## Fonts

- `"URW Gothic"` 600 for ident and item-card names (stands in for Limelight; a geometric face of the period).
- `"Liberation Sans Narrow"` 700 and 400 for place cards and the Latin subtitle line (stands in for Oswald).
- `"Noto Sans CJK KR"` 500 and 700 for Korean cards and subtitles; `"Noto Serif CJK KR"` 900 for Korean display (stand in for Noto Sans SC / Noto Serif SC).
All installed on this machine; nothing is downloaded. Load them through `N.FONTS` in `defineFlow`.
