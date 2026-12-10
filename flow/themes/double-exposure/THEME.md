# double-exposure

A dark animal silhouette works as a window. Inside it sits a second photograph, the place the animal carries; outside it is a simple, light world drawn in code. The inside moves more slowly than the outline and bends with the body, so the two images slide past each other. Everything is black and white except warm lamps, which live only inside the window. The strongest moment is register: the place inside slides into line with the place outside and the outline loosens to a veil and a thin warm line. Ported from Lemo-Opuscar `styles/double-exposure/demo` (MIT). The demo is a set of WebGL2 shaders; `engine.js` is written again on the 2D canvas from the style document and the demo's code (fish skeleton, depth factor, rim and halo, lamps, develop, register, grade). The demo's photographs, PhyloPic silhouettes, scenes, title, voice and score are not here. The style's own document is `STYLE.md` beside this file; read §2 (materials), §5 and §8.

This theme is made of material. The fill is a photograph; in a flow it is the project's own capture (a screen, a still, a video frame) loaded with `loadImage` from `/core/flow.js` in `setup` and printed with `print(img)`. The starter has no capture, so it prints `placeholderScreen()`, a plain grey interface of bars marked `PLACEHOLDER`; it shows where the capture goes and is not to be shipped. The silhouette is a fish drawn in code; other animals would need their own outline function built the same way (an outline in body coordinates `(s, v)`, mapped through `P`).

Load it as `import * as D from '/themes/double-exposure/engine.js'`. Units are frame pixels (1920x1080, `wide`).

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `print(img, 'inside' / 'outside')`: a capture printed black and white as a W x H layer, darker inside, lighter outside |
| | `fish({ O, L, Hm, ph, amp, yaw, tilt })`: a fish heading right, head at `O`; carangiform wave, yaw foreshortening; returns `outline` (Path2D), `P(s, v)`, `frame(s)`, `inside(s, v)` |
| | `phase(hz, t)`: the beat phase integrated over time, so a change of rhythm never jumps |
| | `fill(g, fsh, layer, Q)`: the layer sampled through the body field in strips perpendicular to the bent spine; `Q` is the layer point under the head, `Q = O` is register. `fillAlpha` for partial opacity |
| | `throughBody(fsh, Q, x, y)`: where a point of the capture sits on screen and whether it is inside the window (for lamps) |
| | `shape` (dark silhouette and outer halo), `rim` (inner rim darkening), `develop(g, fsh, draw, p, tmp)` (the print rising from the bottom), `lamp(g, x, y, r, p)` |
| | `underwater(g, t, cam)`: the light first exposure; `grade(g, t, grains)` with `makeGrain()`; `subtitle(g, read, id, text, x, y, a, en)` |
| | `placeholderScreen()`: the starter's stand-in capture and its row anchors |

## Words

Very little type. Subtitles are a serif (`"Noto Serif CJK KR"` 600, 46 px) in pale warm white with a soft shadow, no box, set in the empty part of the outside world and never across the fill; an optional small italic English line under them is texture. One subtitle at a time, registered with `read()`.

## Moves

| Move | The picture | What it says | Built with |
|---|---|---|---|
| the window | a silhouette filled with its place, the fill sliding slower than the outline | this thing carries that place | `fill` with `Q` moving at a depth factor of about 0.7 |
| develop the second exposure | the dark shape stands first; on a click the photo prints into it from the bottom | it arrives, it shows what it is for | `shape`, then `develop` |
| lamps inside | warm points come on one by one inside the fill, head to tail | members joining, a list counted without numbers | `lamp` at `throughBody` points |
| register | the place inside slides into line with the outside; the outline loosens to a veil and a warm line | the plan met the real thing; home | `Q -> O` with an ease-out, `print(..., 'outside')` fading in, warm `stroke(outline)` |
| through the window | the view pushes into the shape until the fill is the frame | entering it; a chapter hand-over | scale the whole frame about a point in the body until the outline leaves |
| superimpose, don't morph | a second whole silhouette fades in over the first at the same size, fills blended with `screen` | one thing becoming another | two `fish`-like outlines, `globalCompositeOperation = 'screen'` |
| cross the surface | one move through a waterline, above and below one world | a launch, a breakthrough | split the frame at a moving line, two first exposures |

## Camera

Track with the animal, the fill slower than the outline; push into the shape until its edge leaves the frame; pull back from inside to reveal the outline; lock the frame while only the inner layer and the light move (waiting for register). A new shot starts with the whole animal readable. No wipes, slides, page turns or white flashes; dissolves blend with `screen`.

## Motion numbers

- Fill depth factor 0.6 to 0.85 of the outline's motion.
- Fish: wave amplitude grows with the square of the distance from the head (`0.03 + 0.97 s^2`); tail beat about 1.1 Hz slowing toward 0.3 Hz as it settles; two surges of forward speed per beat.
- Develop: about 0.9 s from the click, rising from the bottom with an 18% soft edge.
- Lamps: one by one, about 0.1 s apart in the starter, each swelling for 0.35 s.
- Register: about 1.2 s with an ease-out, the last pixels slowest; the veil and warm line about 0.7 s after it starts.
- Inner rim darkening at about 0.4 to 0.6 at the edge; grain at 24 changes a second.

## What breaks it

Two busy pictures overlaid (mush: keep the outside simple and lighter); a hard shape sliding at constant speed (a sticker); shearing the whole shape with a sine instead of bending along the spine; morphing one outline into another; a bright part of the capture sitting on the head or a fin; any warm colour outside the lamps; a capture too detailed to read inside a moving body; placeholder screens left in a shipped flow.

## Fonts

`"Noto Serif CJK KR"` 600 for Korean subtitles, `"DejaVu Serif"` italic for the small English line, `"DejaVu Sans Mono"` only for the placeholder mark.
