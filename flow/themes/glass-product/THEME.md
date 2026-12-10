# glass-product

One fictional object of glass, metal and light, hanging in a black studio. Long light strips behind and beside it turn clear glass into a thin white outline with rainbow edges, the parts inside show through, and what the object does is shown as light travelling inside it. Ported from Lemo-Opuscar `styles/glass-product/demo` (MIT): the studio and the post chain are copied, the materials and the staging are cut out of the film into `engine.js`; the film's earbuds, case, shots, score cues, voice and subtitles are not here. The style's own document is `STYLE.md` beside this file: read §2 (studio and materials), §6 (camera) and §9 (what goes wrong) before drawing. The picture is WebGL (three.js) printed into the flow's canvas.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `makeStage(w, h, { accent, mirror, msaa, top, transmission })` → `{ canvas, scene, camera, studio, post, shoot }`; `shoot(s)` renders one frame (camera, strip levels, sweep, accent card, background, floor caustics and rings, bloom, optional depth of field) and returns the WebGL canvas. Materials `glass`, `frosted`, `metal`, `board`, `guideMat(wrap, a, b)` with `setPulses(mat, list, base)`; textures `brushed`, `boardTex`, `canvasTex`; `lathe`, `smooth`, `ell`; `assembly()` with `add(obj, y, off, rot)`, `explode(asm, e, spin)`, `pose(root, pos, dir, roll)`; on the 2D canvas `spaced`, `glintText`, `frostBar` |
| `studio.js` | `makeStudio(renderer, scene, { mirror, samples })`: the strip-light scene baked to an environment map every frame (`updateEnv`), the background sweep, the black gloss floor with a blurred mirror, caustics and spreading rings (`U`, `reflect`). The film's file with one added argument for the mirror's size |
| `post.js` | `makePost`: scene with MSAA, physical depth of field, bloom, vignette, tone mapping. The library's `core/three/post.js`, unchanged |

Units are millimetres, the floor is at y = -15, an object is about 20 to 30 across. A flow builds its own object: lathe profiles for glass, tubes and tori for light guides, anything opaque inside. Whatever sits inside transmissive glass must be opaque.

Software rendering: a frame of real transmission takes seconds. The starter draws WebGL at 640 x 360 without MSAA and prints it into the 1920 frame (edges are a little rough at full size), leaves depth of field and the area light off, gives dispersion to the thick cap only, keeps the glass out of the floor mirror (`hide`), and keeps each rendered picture by its time. One `check` takes about 1 min 40 s on a quiet machine. On a machine with a GPU, pass the full size to `makeStage`.

## Words

The words are title cards, not labels on parts: one line, centred in the upper third, light weight, very wide tracking, cut on the beat (no fade), with a glint that crosses the letters while the sweep crosses the object (`glintText`). A small tracked kicker under it is texture. A sentence goes in the frosted bar (`frostBar`), which blurs the live picture behind it. Register titles with `read()`; `glintText` returns the width.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| exploded view and snap | parts hang apart on a diagonal, drift a little further, rush shut in a quarter second | many parts, one thing; the moment it starts working | `assembly`, `explode` with e 1 → 1.03 → 0, two frames of camera shake |
| light travels inside | comets run along a ring or down a coil inside the glass | work passing through: a request, charge, data | `guideMat`, `setPulses` with a moving `p` |
| caustic rings | light leaves the object as coloured rings spreading over the floor | the result reaching outward | `waves` and `caustics` in `shoot` |
| contour sweep | a dark object; one strip of light crosses and draws its outline | an unknown thing, a before-state | `env` near zero, `sweep: { x, I }` |
| see-through macro | close on a dome, the part behind it magnified and bent | nothing hidden; this part does it | thick `glass`, a near camera, `focus` and `aper` |
| dispersion edge | the sweep crossing a thick edge splits into a moving spectrum | precision, range | `glass` with `dispersion`, a slow sweep |
| frost to clear | a milky shell clears and the inside appears | something opaque made plain | animate `roughness` and `transmission` of a `frosted` material, a bright thing inside |
| inner glow | a frosted base lit softly from inside | idle, charging, done | an opaque emissive disc inside `frosted`, cool white and dim |

## Camera

It always drifts: a slow orbit or a slow push, never locked, never handheld. Each shot is its own stage, so anything that does not serve it is hidden. An exploded view is seen with its axis about 40° off the line of sight; a profile is avoided (three-quarter views). After a snap the camera pushes in. A high view onto the floor shows the effect leaving the object. Framings change by a cut on the beat or by the sweep passing through black, never by a dissolve.

## Motion numbers

- Explode: a long ease-out apart, about 0.75 s of hover drifting 3 % further, a 0.25 s ease-in snap on the beat; the camera pushes in about 40 % over the next 0.9 s; shake decays in 0.08 s.
- Each exploded part tilts by `sin(i·1.7)·0.32` and `cos(i·2.3)·0.28` and spins in proportion to its offset.
- Orbits 0.2 to 0.4 rad per shot. A sweep takes 1 to 1.3 s, strength following a half sine, peak 5 to 7.
- A pulse: head width 0.03 to 0.05 of the guide, strength 8 to 12, hue drifting from the first accent to the second with age; a flash on an event decays in 0.12 s.
- Rings grow at about 55 mm/s and fade with a 0.6 to 0.7 s time constant. Bloom 0.16 to 0.3, only above 1.1.

## What breaks it

A real product's silhouette or name. A coloured emitter inside frosted glass (it tints everything). Frosted glass on black with nothing bright behind it. Mirror-smooth chrome (a white disc; keep roughness at 0.14 or more). An exploded view seen side-on. A painted 2D highlight in place of the moving strip. A second accent colour, or rainbow gradients on surfaces or type. A locked camera. A horizon line on the floor. Labels with arrows pinned to parts.

## Fonts

`"Noto Sans KR"` 300 for titles (the film used Inter Tight 200, which is not installed; the Korean face has no weight that thin worth reading at column width), 400 for the small tracked kicker.
