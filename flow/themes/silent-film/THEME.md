# silent-film

A 1920s one-reel picture as it looks projected: a 4:3 print in a gate between velvet curtains, painted in grey values, inked by a redraw pass (contours on the dark side of edges, five wash steps, boiling hatch in the darks), then printed on silver stock that flickers, weaves, scratches and burns. Nobody speaks; objects and bodies act in locked-off wide shots, motion is hand-cranked at 16 fps while the print changes at 24. At most one thing keeps a colour. Ported from Lemo-Opuscar `styles/silent-film/demo` (MIT); the engine files are unchanged except the card fonts, the demo's cast, sets, shots, cue sheet, cards and score are not here. The style's own document is `STYLE.md` beside this file: read §2 (materials), §5 (motion), §6 (camera) and §9 (pitfalls) before drawing.

Everything is drawn in code; no footage or photographs are needed. A flow may still pass a real video frame or capture through `Redraw` (the "redrawn footage" move), loaded from its `assets/` with `loadImage`.

## Engine

`import { Projector } from '/themes/silent-film/projector.js'` and the drawing helpers from `/themes/silent-film/ink.js`. Film units are pixels of the 1440x1080 print; the gate sits at x 240 of the 1920x1080 frame.

| File | What it gives |
|---|---|
| `projector.js` | `new Projector({ scale })` in `setup`; `proj.frame(g, t, { paint, colour, iris, look, fps, curtain, redraw })` runs the whole pipeline for one frame (tonal paint, Redraw, iris, FilmPost with the one-colour mask, theatre, gate, dust) and caches it by 24 fps frame; `proj.toScreen(p)` maps a film point to the frame riding the weave; `curtainsOver`, `curtainOpen` for the drapes. Cut from the demo's `film.js` and `stage.js` |
| `ink.js` | the tonal drawing kit: `form(g, pts, { v, grad, line, shade, cyl })` (a washed, outlined shape in grey value `v`), `stroke`, `ink`, `wash`, `hatch`, `drawShape`, `rectPts`, `ellipsePts`, `catmull`, `bez`, `mottle`, `shade`, `cylShade`, `grey(v)`, `V` (the five wash values), `setFrame` |
| `redraw.js` | `new Redraw(w, h).render(src, { frame, sigma, gap, lines, tone, hatch, levels, bilateral, p, eps })`: a tonal painting or a real frame turned into the ink drawing |
| `film.js` | `new FilmPost(w, h).render(src, { frame, strength, sepia, crank, grain, flicker, weave, scratches, burn, vignette, halation, exposure, jump }, colourMask)`, `weaveAt`, `flickerAt`; `damage(g, x, y, w, h, frame, strength)` for dust, hair and blotch |
| `cards.js` | `intertitle(g, W, H, { level, lines, shake }, t)`, `decoBorder` (level 0 shout, 1 narration, 2 tender), `iris(g, W, H, cx, cy, r)`, `theatre(g, W, H, gate, spill, open)` |
| `figure.js`, `heads.js` | the 2.5D human rig: `drawFigure(g, character, { x, ground, scale, yaw, pose, t, props })`, `P0`, `mixPose`, `runPose`, `walkPose`, `solve`, `projector`; `drawHead`. A character is a spec object (body, skin, leg, shoe, arm, torso, head shapes); the demo's cast in the library's `demo/chars.js` shows the full shape and is not copied here |

`paint(g, ta)` draws in grey values only (ink 0.07, dark cloth 0.15 to 0.3, wood 0.45 to 0.6, skin 0.8, linen 0.9 to 0.95) with `form` in its default tonal mode; Redraw inks it. `colour(g, ta)` draws the one coloured element into the mask; it keeps its hue through the print. Pass `shade` to `form` as an object (`{ off, a }`): the number form blurs with a canvas filter, which costs much in software rendering.

## Words

The print takes no type of its own, so must-read words are either an intertitle card (`intertitle`, Korean in `"Noto Serif CJK KR"`, titles in `"C059"`) or lettering on a prop. Lettering is painted as a blank board or seal in the scene, then the words are drawn after the print at full size with `globalCompositeOperation = 'multiply'`, at `proj.toScreen(...)` so they ride the weave, in ink `#2B2218` (or the one colour), 44 px or more, and registered with `say()` or `read()`. Hide a word the iris covers and do not register it.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| chain in one take | A trips B, B leaves the frame, the shot waits, B comes back and hits C | cause and effect, a process seen whole | one locked `paint`, eased keyframes, a held gap |
| near-miss | a hand or a part closes exactly where the object was a frame ago | timing, a race just lost or won | keyframes with the contact on one 16 fps step |
| intertitle twist | a black deco card with a few words, then the shot it reframes | "meanwhile", the punchline figure | `intertitle` painted into the print, held 2.5 s or more |
| undercranked chaos | motion sampled at 18 fps, faster flicker, more damage | rush, overload, panic | `fps: 18`, `look.crank` 1.3, `look.strength` up |
| iris on the look | the iris closes and stops half-way on one thing | this one; a wink to the audience | `iris` in `proj.frame`, held radius |
| one colour | a single element keeps its hue in the silver print | the one thing the film is about | `colour(g, ta)` mask |
| redrawn footage | a real frame passed through Redraw takes the drawn hand | the project's own record, in period | `Redraw.render(img, { bilateral: 3, p: 34, eps: 0.24 })` |
| curtain | velvet drapes part on the screen or close over it | beginning, the end | `curtain` in `proj.frame` |
| mood by print | colder, harsher, more damaged when it goes wrong; warmer, cleaner when it turns right | the turn, without a word | `look.sepia`, `look.strength` |

## Camera

Heavy and mostly locked: an extreme wide where the gag happens whole, a locked full shot for the premise, a slow motivated push-in for a tender moment, a tracking shot with foreground passing for a chase, masks (iris, keyhole) for attention. Transitions are the iris, a fade to black, a straight cut or the curtain; no dissolves inside a scene, no whip pans.

## Motion numbers

- Objects and camera are sampled at 16 fps (18 to undercrank); flicker, weave, grain and scratches change at 24 fps; ink boils at 12.
- An iris opens or closes over about 0.6 s with smoothstep and can hold at a radius.
- An impact gets two squashed frames and a splice jump of 4 to 7 px (`look.jump`); a wobble before a fall, a ritardando to rest.
- Print looks used by the demo: trouble 0.8 to 0.85 strength, 0.1 sepia, crank 1.3; normal 0.5 to 0.6 and 0.14; tender 0.3 and 0.34 to 0.36.
- An intertitle holds 2.5 to 3.75 s.

## What breaks it

Too much in one shot (a many-step chain at small scale is noise); modern camera moves; colour on more than one thing; type set flat on top of the print that ignores the weave; a sepia filter over clean vector drawing without the ink pass; puppet arms and pose pops on figures; props floating instead of held; the Tramp look or any real film's gags.

## Fonts

`"Noto Serif CJK KR"` (700) for Korean cards and lettering, `"C059"` for Latin titles in period serif. The demo's Old Standard TT and Playfair Display SC are not installed.

## Performance

The print is processed at 2/3 size (960x720) and scaled into the gate; Redraw's `sigma` and `gap` are scaled with it. One `check` of the starter took about 70 s on the shared render machine (over two minutes while `form` shades used the blur filter).
