# rubber-hose

A hand-inked black-and-white cartoon from the early sound years, seen as a worn print in a 4:3 gate. Characters are objects with noodle limbs, white gloves, pie eyes and big shoes; the painted set is soft grey and never boils; everything alive squashes and stretches on the beat. Ported from Lemo-Opuscar `styles/rubber-hose/demo` (MIT): five engine files are copied unchanged (so they carry no port header), `ui.js` is adapted for installed fonts, `stage.js` holds helpers cut out of the film's shot file. The film's shots, story grid, subtitles, voice and score are not here. The style's own document is `STYLE.md` beside this file: read §2 (anatomy kit, film damage), §5 (twos, breathing, anticipation) and §9 (pitfalls) before drawing.

## Engine

| File | What it gives |
|---|---|
| `toon.js` | ink that keeps its width at any zoom, line boil in three drawings at 12 fps, an affine stack (`push`, `pop`, `translate`, `rotate`, `scale`, `setM`), shapes as point lists (`ell`, `arc`, `rr`, `rect`, `spline`, `quad`, `noodle`), `shape(pts, { fill, shade, lw })`, `stroke`, `init(canvas)`, `frame(t)`, `BASE` (the camera matrix) |
| `film.js` | `makeFilm(canvas)` gives `{ scene, sg }`, the offscreen scene; `post(F, t, { jump, clean })` composites it through the 4:3 gate with weave, flicker, scratches, dust and vignette; `GATE` |
| `chars.js` | the grey ramp `P`; parts `pieEye`, `brow`, `mouth`, `glove`, `shoe`, `hose`, `steam`, `ribbon`, `union`; two rigs, `mug(p)` and `cube(p)` (pose object: turn, squash `sx` `sy`, `armL` `armR` with a target and a hand type, legs, eyes, mouth, steam) |
| `cast.js` | living props that take a breathing phase: `clock`, `toaster`, `faucet`, `shaker`, `plateStair`, `plate`, `hanging`, `sugarBowl`, `windowCurtain` |
| `bg.js` | `wash` (watercolour fill), `paintKitchen()` and `paintCupboard()` painted once into a cached canvas, `drawBG`, `camBase`, `COUNTER_Y`, `FLOOR_Y` |
| `ui.js` | `fatTitle` (white letters, heavy ink outline, drop shadow, letters can hop), `subPlate` (the period title card), `songCard` (several words with a lane for the bouncing ball), `mic`, `FONT` |
| `stage.js` | `q(t)` time on twos, `breath(t, beat)`, `setCam(sg, t, bg, cam, squash)`, `pulse`, `hop`, `star`, `puff`, `speedLines` |

A frame is: fill the scene black, `setCam` (paints the background and aims the ink), draw props and characters in world coordinates with time on twos, draw the card in screen coordinates on `F.sg`, then `post(F, t)`. Call `T.init(F.scene)` before painting a background and again after it.

## Words

Words live on a title card in the scene layer, so they weave and flicker with the film: paper white on a near-black plaque with a double rule and corner ornaments, popped on and off without fades. The demo's lettering fonts are not shipped and have no Korean, so the card uses `"Noto Serif KR"` 700 at 56 px or more. Register each word with the box `songCard` returns (or the plate `subPlate` returns). No text on the characters.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| everything breathes | every prop squashes and stretches on the beat; at the peak the painted set does too | the place is alive and glad | `breath`, the `b` argument of `cast.js`, `setCam` squash |
| hose stretch | an arm reaches any distance in one unbroken shot | fetch, hand over, reach | `mug` `armR: { x, y, hand, front }` with a far target |
| wind-up, hold, snap | a crouch, a stop, then the action with a spring back | the moment it happens | `sx` `sy` on the rig, `pulse`, freeze while the band stops |
| bouncing ball | a ball hops from word to word on a title card | steps in order, a line to remember | `songCard`, `hop`, a white `T.ell` in screen space |
| prop as machine | a living appliance strains, puffs and pops its result | work being done | `toaster` with `lever`, a growing breathing amplitude, `puff` |
| reaction cut | a hard cut to a face close-up | the result judged | `setCam` with a large `z` on a face, `post` with `jump: 3` |
| trucking pan | the camera eases beside a runner, legs as a windmill | a delivery, a chase | `setCam` x from an eased track, `speedLines` |
| fat title | letters hop in a travelling wave | a name, a brand | `fatTitle` with `bounce(i)` |
| iris | a black disc closes on one detail | the end, a scene change | an even-odd circle on `F.sg` before `post` |

## Camera

A theatre camera: a locked stage shot at eye level most of the time, a hard cut to a close-up for a reaction, a trucking pan beside a runner, a tilt with a fall, a pull-back when one feeling spreads to everyone. Characters fill a quarter to a third of the frame height. The camera moves on ones while characters move on twos. Cuts, an iris, a card rolling up; no dissolves.

## Motion numbers

- Characters on twos (12 fps): pass `q(t)` to everything that acts. Line boil ±1.2 px, three drawings.
- One beat is a whole even number of frames at 24 fps: 0.5 s (12 frames) in the starter; the demo runs 10 frames.
- Breathing is `cos(2π · beats)`, 5 to 7 % in height, all props in phase; joy can triple it and squash the set about 2 %.
- Anticipation squashes to about 0.8 and holds for a quarter second while the music stops; an impact springs back with an exponential decay (`pulse` with k from 7 to 12).
- A hop takes about 0.3 s. Gate weave ±1.2 px, flicker ±4 %, a 3 px jump on every cut.

## What breaks it

Any hue, gradients on characters, elbows or knees, a far-wide shot for a gag, background greys as bright or dark as the characters, a stepped camera, text that fades, a move with no wind-up, props that stand still, a shot that leaves the 4:3 gate (keep the action between x 240 and 1680).

## Fonts

`"Noto Serif KR"` 700 and 900 (falls back to `"Noto Serif CJK KR"`) for cards and titles, replacing the demo's Shrikhand, Limelight and IM Fell English SC. `toon.js` `text()` still names the demo's default font: pass `font` when using it.
