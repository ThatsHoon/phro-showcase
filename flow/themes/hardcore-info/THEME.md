# hardcore-info

A technical cutaway drawing. A real model, built in millimetres from boxes, slabs and cylinders, is traced every frame into black line art on warm gridded paper: a heavy silhouette, medium lines where one part hides another, thin grey creases, light grey values only to separate planes, and 45° hatching on anything cut by a section plane. One saturated orange belongs to the one path the flow explains. Labels hang from dots on parts and write on like a plotter. Ported from Lemo-Opuscar `styles/hardcore-info/demo` (MIT): the demo is one film file, and `engine.js` is its drawing machinery cut out of it; the phone, the hand, the cameras, voice and subtitles are not here. Read `STYLE.md` §2 (line tiers), §3 (one accent) and §6 (camera) before drawing.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `createLines({ frameW, frameH, scale, jit, lines })` makes the tracer (GL picture at 2/3 of the frame, 3 jittered passes, transparent where there is no model); `lines.mat(hex, kind, { hex0, ctl })`; `lines.render(t, pose, insets)` returns the GL canvas, reused while the 24 fps frame repeats; `pose(ts)` poses the scene and returns `{ camera: { az, el, dist, target, ox, oy, fov }, clip: [planes] }`; `lines.view(rect, setup, { circle })` an extra traced view (a magnifier); `lines.proj(v)` world to frame pixels; `fastTexts(defineFlow(...), lines)` lets `TEXTS` skip the traced passes |
| | Model: `rr`, `rrHole`, `circHole`, `slab(shape, depth, y0)` (shape x, y to world x, -z), `box`, `cyl`, `ring`, `add(group, geos, mat)` (merged mesh), `setS(geo, fn)` (path parameter per vertex), `polyParam`, `trace(pts, s0, s1, y)` (a flat board trace on the path), `pathCtl(split)` (`uPath` lights the route up to `split`, `uUmax` floods the end part from `split` to 1) |
| | 2D on paper: `paper` (grid and crosses), `wipeText` (writes on and wipes off left to right; registers with `read` once written), `tag` (dot, leader, name, one mono spec), `badge`, `dot`, `polyGrow`, `arcs`, `dimLine`, `hatchFill`, `titleBlock`, `textW`; `PAL`, `FONT` |

Material kinds: 0 plain grey, 1 glass sheen, 3 the accent path (`hex0` is its unlit grey), 4 a second material hatched, 5 the diagram tier (hands, tools; traced lighter). Draw `paper` on `g` first, then the GL canvas, then the 2D marks.

## Words

Korean names in `"Noto Sans KR"` 700 at 34 px or more through `tag` or `wipeText`, which register them with `read()`. Spec lines and units in a mono face at 15 to 20 px are texture and are not registered. Text writes on left to right and wipes off left to right; nothing fades or bounces. A name stays only while its part is the subject; the dot sits on a visible face.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| section sweep | a clipping plane runs along the closed object; behind it the drawing exists, the cut faces hatched | here is the thing, built from a cut | a `THREE.Plane` in `clip`, a dashed outline of the plane on `g` |
| lift on the beat | layers separate one per eighth note, settling with a 2.5 % overshoot | what is inside, in order | group `position.y` from a settle curve, staggered 0.3 s |
| the one-colour path | a pulse at the source, orange runs along the route at a steady speed, the end part floods outward | this is the flow the story is about | `setS` on the route, `pathCtl`, arcs when it floods |
| dive through a gap | the camera pushes into a slit until hatching fills the frame, then a circle opens on the next view | going inside, a change of scale | camera `dist` in log space, `hatchFill` with a growing round hole |
| magnifier cross-section | a circle inset re-traces the same model from another camera with a cut, a dashed line to its spot | a detail measured or compared | `lines.view(rect, setup, { circle: true })` in `insets` |
| ruler at model scale | a dimension line with ticks projected in the model's own millimetres | how big, literally | `dimLine` between two `proj` points |
| title block | an engineering title block ruled cell by cell | the name of the whole, an end card | `titleBlock` |

The starter: a section sweep reveals a closed module, a pulse at its socket, the layers lift on the beat, then the one-colour path runs through the chip and floods the output lens.

## Camera

One continuous move per flow: slow push to a detail, orbit around or under, crane up while layers lift, track the accent's head, dive into a gap, locked top-down with a magnifier, pull back with a slow orbit. Distance in log space; a frame offset (`ox`) keeps the object off-centre so names have paper. A cut happens only through a shape (the hatched gap and its circle). The subject fills a third of the frame height at the turn.

## Motion numbers

- Section sweep about 1.4 s along the object, eased in and out.
- Layers lift about 0.17 to 0.3 s apart, each taking about 0.8 to 1 s with a 2.5 % overshoot at the end.
- The accent's head runs the route in about 1 to 3 s (part linear, part smooth); the end part floods in about 0.45 to 0.9 s.
- Labels and dimension lines draw in over 0.3 to 0.6 s; text wipes off in 0.4 s.
- Everything on ones at 24 fps; nothing boils.

## What breaks it

A second use of the accent (a title bar, a button, decoration), uniform line width, colour backgrounds or panels, shadows, reflections or depth of field, labels that outlive their part's moment, a dot on a hidden part, coplanar touching parts that draw no line (recess one), hard cuts between unrelated angles.

## Fonts

`"Noto Sans KR"` 700 for Korean names; `"Ubuntu Sans"` for Latin names and `"Ubuntu Sans Mono"` (or `"DejaVu Sans Mono"`) for specs and units, in place of IBM Plex Sans and Plex Mono, which are not installed.
