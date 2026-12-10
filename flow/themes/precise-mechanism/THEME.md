# precise-mechanism

A real mechanism built in 3D and coloured like an anatomy plate: a warm off-white ground, every part not under discussion in one light neutral, each subsystem in its own muted hue (yellow for the energy source, grey-green for the transmission, grey-violet for control) and a single red-orange for the part that matters at its moment. Shading is soft two-tone cel with no reflections; every part is ringed in a darker shade of its own colour. The machine runs truthfully: wheels turn by their tooth counts. Ported from Lemo-Opuscar `styles/precise-mechanism/demo` (MIT) on three.js 0.170 (`/vendor/three`): `gears.js` is the demo's file with a credit line, `outline.js` is its `film-outline.js` (the URL-query overrides removed), and `engine.js` holds the material, the wedge cuts, the part registry, the camera and the frame printer cut out of `film.js`. The pocket watch, its physics, timeline, HTML overlay, subtitles and sound are not here. The style's own document is `STYLE.md` beside this file: read §1 to §3 and §9 before drawing.

## Engine

| File | What it gives |
|---|---|
| `gears.js` | 2D profiles in mm: `involute(z, m)` (true spur gears; returns `pts`, `rp`, `ra`, `rf`), `clubWheel`, `windows` (spoke cut-outs), `hull` (rounded bridges), `circle`, `chaikin`; `slab(outline, holes, h, bevel)` extrudes a profile into the XZ plane, `spiralStrip` for springs |
| `outline.js` | `makeOutline(renderer, scene, cam, w, h, PAL, parts)`: colour pass, a normals + depth pass, and a composite that rings each part in its own colour × 0.52 mixed with 28 % ink |
| `engine.js` | `PAL`, `SYS`; `mechanism(W, H, { scale, fov })` → `{ add(geo, sys, y, [x, z], rotY, { g, cut, hex, parent }), dye(g), shadow(outline, y), orbit(el, az, d, target), scr(p), print(g) }`; `cutSet(hatch)` and `setWedge(cut, axis, centre, open)`; `meshPhase` (teeth in the gaps); `W2S`; `label(g, read, id, text, from, to, p, { hue, back, note, size })` |

Parts are added once in `setup`, each to a system (`frame`, `power`, `trans`, `reg`) and a dye group. In `draw` a flow turns the arbors from one master angle through the tooth ratios, sets each dye group's front radius `dye(g).R.value`, sets the wedge, places the camera with `orbit`, calls `print(g)`, then draws its labels on `g`.

## Words

Labels grow out of the part: a leader draws from a dot on the part, a dot in the system's hue pops at its end, the name slides in (`label`). One primary label at a time in ink; a label already explained steps back to mid grey (`back: 1`). Korean names in `"Noto Sans CJK KR"` 700 at 40 px; a small reading under the name in `"DejaVu Sans Mono"`; the figure line (`FIG. 1 · …`) in mono grey at the bottom left. Labels sit in clear space, never on a part. Every label is registered with `read()` once it has landed.

## Moves

| Move | The picture | What it says | Built with |
|---|---|---|---|
| dye by system | a grey machine takes its colours in the order the energy flows | how the parts are organised | `dye(g).O` at the entry point, `R` growing from `t` |
| section with hatching | a wedge cuts the housing; the cut faces are hatched in world units | the inside of a closed thing | `cutSet`, `setWedge`, `{ cut }` on the housing parts |
| follow the force | a low camera skims along the train while the dye front travels with it | a path, a chain of calls | `orbit` keyed low along the parts, staggered dye groups |
| true ratio | wheels turn by tooth count; the readout is computed from the model | a multiplier, an exact relation | one master angle, `ZA / ZB`, `meshPhase` |
| explode by system | the layers lift apart by system; one is removed and the rest misbehaves | what one component does | per-system `position.y` from `t` |
| true slow motion of one contact | the speed curve drops into one interaction, then its moment | the single critical step | a smooth speed curve integrated into the master angle |
| parameter drag | one control in the accent moves, readings recompute | cause and effect, a trade-off | a control part in `PAL.accent`, a label whose `note` is computed |
| whole object, still cut open | the housing back on, the wedge kept, the systems running inside | the answer in context | `setWedge` held open, a pull-out `orbit` |

## Camera

A perspective camera that moves through the object: a fast pull back from a detail to the whole, a slow orbit, a crane down through the cut, a low tracking shot along the force, a locked overhead for reading a ratio, a push-in to one contact. The subject fills at least 60 % of the frame width while explaining; text keeps to the clear third. Transitions happen inside the object (a cut opening, a lid lifting, layers landing); no dissolves.

## Motion numbers

- One master clock: a smooth speed curve whose integral drives every wheel; speed never jumps.
- A free run ends on a whole number of teeth (the starter turns the crank exactly 3 times).
- Dye fronts spread over 0.35 to 0.7 s with a pale wet edge; the next system starts as the previous one is half covered.
- Tooth pitch at least 12 px on screen; do not spin fine teeth faster than about 45° a frame.
- Outline: `rD` 2.6, `rN` 1.6, `kD` 0.0022 (the demo's values).

## What breaks it

Rainbow parts (colour by system, never by part), reflections, transparency or specular highlights, black outlines, two accents, a fade-in of a whole object (things arrive by dye, cut or lift), hatching in screen space, labels on parts or several primaries at once, a housing that moves through the parts, meshing that drifts.

## Fonts

`"Noto Sans CJK KR"` for Korean labels, `"Liberation Sans"` as the grotesk, `"DejaVu Sans Mono"` for readings and the figure line. The demo's Inter, IBM Plex Mono and Noto Sans SC are not installed here.

## Rendering cost

Software WebGL; the outline pass renders the scene twice a frame. The starter renders at 2/3 of the frame (`mechanism(W, H, { scale: 2 / 3 })`), drawn up to the frame, so the own-colour lines come out about 1.5 px; the demo rendered at 2x. There are no shadows or other per-frame work to cache: the cel material needs no lights.
