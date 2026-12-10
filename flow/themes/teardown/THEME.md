# teardown

A real product, built from its own engineering files, sits on a dark graphite seamless lit like a studio packshot and comes apart in front of the camera: its layers lift on one axis, top first, with even gaps, the camera travels between them, thin leaders land on the parts with the numbers the files give, and it closes again into one object. Ported from Lemo-Opuscar `styles/teardown/demo` (MIT): `parts.js`, `pcbtex.js` and `comps.js` are copied unchanged, `post.js` is the library's `core/three/post.js`, and the studio, the layer lift, the camera keys and the label and dimension marks are cut out of the film's `main.js` and `overlay.js` into `engine.js`. The film's keyboard, its KiCad data, case mesh, studio HDRI, timeline, voice, subtitles and end card are not here. The style's own document is `STYLE.md` beside this file: read §1 (the object is real and exact), §2 (where the geometry comes from) and §8 before drawing. The picture is WebGL (three.js) printed into the flow's canvas; labels and dimensions are drawn on the canvas.

**The model is material from the project.** The style exists only for a real product with real files (STEP, KiCad, BOM, datasheets). `parts.js` extrudes KiCad outlines (`shapeFrom`, `inset`) and builds generic parts, `pcbtex.js` paints a board from extracted layout data, `comps.js` places package bodies at footprint positions. The starter's module is a placeholder made of plain shapes (rounded slabs, a hex spacer, a screw, small boxes), says so on screen, and shows no numbers. Do not ship a flow on the placeholder, and do not invent a product or a dimension.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `makeStudio(w, h, { frame, post, shadow, ssaa, ao })` → `look(key)`, `proj(x, y, z)`, `render()`, `root`, `M` (plastics, case metal, board mask and edge, gold, brass, screw, steel, rubber, mould, ceramic, an emitter), `shadowy`; motion `lift(t, { up, upDur, wave, down, downDur, waveDown }, rank)`, `float`, `stroke`; `camTrack(keys)` (orbit `'o'` or eye/target `'l'` keys, monotone, no overshoot); 2D `label`, `dimension`, `vignette`, `glow`; `INK`, `DIM`, `ACC`, `SANS`, `MONO` |
| `parts.js` | `rrect`, `loft`, `dishedCap`, `keycapGeometry`, `switchGeometries`, `clean`, `shapeFrom(outline, holes, circles)`, `inset`, `hexSpacer`, `screwGeometry`. The film's file, unchanged |
| `pcbtex.js` | `paintPCB(data, side, outline, box, ppm)`: colour, roughness/metalness and bump maps from layout data. Unchanged; needs the project's extracted board data |
| `comps.js` | `buildBackParts(data, group, y, materials)`: package bodies at footprint positions, returns anchors. Unchanged; written for the film's board, a guide for another |
| `post.js` | the library's `core/three/post.js` (MSAA, AO, depth of field, bloom, vignette). Unchanged |

Units are millimetres, y up. The film's HDRI is not in the clone; `RoomEnvironment` stands in for the reflections.

Software rendering: the starter draws WebGL at 2/3 size with `post: false` (straight to the canvas; `vignette` and `glow` redraw the grade and the emitter's bloom in 2D), a 1024 shadow map, and keeps each rendered picture by its time. One frame took about 0.6 s here; `check` took 41 s.

## Words

A label has a fixed shape: an anchor dot on the part, a thin leader (diagonal, then horizontal) to a column on the free side, a two-digit index in the accent, the name in the sans (34 px Korean), one spec line in the mono with its unit. The column's x never moves; the object is shifted away from it with the camera's view offset. One fact per label, and only facts the files give. Dimension text sits on a small dark plate along its line, never upside down. A quiet line says what the model is (here, that it is a placeholder).

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| the wave lift | repeated parts (screws, keys, cells) rise in a wave from one corner, then the layers top first | the whole and its order of assembly | `lift(t, …, rank)` with rank by distance from a corner |
| the orbit while apart | the camera circles while the layers separate and float a millimetre | the structure, read in one move | `camTrack` orbit keys, `float` |
| inside the gap | the camera enters the space between two lifted layers to see a hidden face | how it is inside | eye/target keys between layer heights, layers held still |
| the leader that lands on the part | a macro label whose line ends on the component | the part that matters | `label` with `a` from `proj` of the part |
| lights on inside | an emitter switches on while the product is apart | it works; the signal reaches its end | emissive intensity, `glow` |
| one real motion | a part performs its true stroke once (a press, a latch) | how it is used | `stroke(u, depth)` |
| closing | layers return bottom first, about 1 s each, the last landing with its real stroke | back to one object | `lift` with `down` |
| dimensions drawn on the thing | dimension lines in the scene's perspective on the closed object | its true size | `dimension` on `proj` points |

## Camera

One continuous take: a grazing macro dolly over a surface, an orbit while the layers separate, a dive between layers, a slow push on one still part, a rise through the stack, a fast pull back to the whole, a high three-quarter drift for dimensions. Keys go through `camTrack`, monotone per component, so a held macro really holds. Transitions are camera moves through the object; no cuts or fades. The key light and rim follow the camera's azimuth; the floor never moves.

## Motion numbers

- Layers leave top first 0.15 to 0.2 s apart, each over about 1.25 s (smooth start, fast middle, long settle); repeated parts fan out over a 0.45 s wave.
- Closing is bottom first and quicker, about 1 s per layer, the wave 0.36 s; a key travels its 4 mm stroke and returns.
- Held apart, layers float ±1.3 mm; during macro stops they hold still.
- Labels draw in over 0.38 s (dot, leader, text sliding 10 px) and fade out in 0.3 s before parts move again.
- The film's macro stops lasted about three seconds; in a 4 s flow labels land before the camera settles.

## What breaks it

An invented product or number, or the placeholder left in. Parts from different revisions. Zero-length outline edges (black flecks). Overshooting camera splines. Labels on a busy bright part without backing, or a table beside the object instead of leaders on it. Over-bright light sweeps. Brand marks on parts. Black plastics lost on the black ground (lift them to dark grey; the rim separates them).

## Fonts

`"Noto Sans KR"` 500 for part names (the film's Noto Sans SC), `"DejaVu Sans Mono"` for indices, specs and dimensions (the film's JetBrains Mono and Inter are not installed). Names are 34 px where the film had 30.
