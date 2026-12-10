# white-model

A plain white massing model stands on a dark plinth in a dark room, and a projector paints data onto it as light, one layer at a time. The model never changes; only the light on it does. Colour is never in the material: it is added in the shader as projected light, brighter on faces that look at the projector, cut off at the edge of the throw. Ported from Lemo-Opuscar `styles/white-model/demo` (MIT): the showroom file is copied with a few parameters opened, the camera, light states and the 2D kit are cut out of the film into `engine.js`; the film's Rotterdam model, its statistics, sun table, voice and end card are not here. The style's own document is `STYLE.md` beside this file: read §1 (the model is real, data is light), §5 (light is the actor) and §8 before drawing. The picture is WebGL (three.js) printed into the flow's canvas; readouts and pins are drawn on the canvas.

**The model is material from the project.** The film's model was real building data of a real city, which is not in the library clone and which a software project does not have. Here the model is a parameter in the film's format, and `modelFromBoxes` builds one from plain boxes, so a flow can stand its own real structure on the plinth (one box per module, package, table or service, with a real measure as its height). The starter's model is a placeholder: boxes on a grid from a seed, labelled as such on screen. Do not ship a flow on the placeholder, and do not draw an invented city.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `modelFromBoxes(size, boxes)`; `makeRoom(w, h, model, { frame, pick, ssaa, ao, shadow })` → `orbit(tx, ty, tz, az, el, d)`, `proj(x, y, z)`, `room(k)` (house lights), `projector(on, now)`, `strike(t, at)`, the layers `wash(r, rim, cx, cz, dim)`, `grow(layers)`, `level(y, on, band)`, `pick(on, t0, dt)`, `sun(alt, az, k)`, `render()`, and `U` (every shader uniform); on the 2D canvas `readout`, `pin`, `rangeLine`, `scrim`, `txt`, `font`, `env`; `PAL` |
| `studio.js` | `makeStudio(W, H, model, { ssaa, ao, shadow })`: renderer, room, plinth and plate, the city mesh (outward wall normals, shared walls removed), the projection material, house light and sun. The film's file; the year bands and the height ramp's stops became uniforms (`U.uBandY`, `U.uHgtK`), and `build()` works without a water mask |
| `post.js` | `makePost`: MSAA scene, optional ambient occlusion, depth of field, bloom, vignette. The library's `core/three/post.js`, unchanged |

Each building carries `[band year, value]`. Band 0 is what the wash lights (in `PAL.bands[0]`, amber); bands 1 to 4 switch on in `grow`; `value` is what the height ramp colours in `level`. Change the colours through `U.cBand` and `U.cH`. Model units: the plate is about 2.6 wide, a tall block 0.2 to 0.3.

Software rendering: the starter draws WebGL at half size, without ambient occlusion, with 2048 shadow maps, and keeps each rendered picture by its time.

## Words

One readout per layer in the left third over a soft dark field: a small index, the layer's name, one figure, one label, one source line, a legend bar in the layer's colour (`readout`). A figure rolls while the light moves and lands when it lands; it is registered at its landing value. A pin is a hairline from a roof up to a tag on a dark plate (`pin`), anchored through `proj` on the tallest part of the block. A quiet identity line sits top-left: what the model is and its scale. Every figure is counted from the model on the table.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| lights out, lamp on | house light, a relay cut, darkness, the lamp flickers on | now look closer | `room(k)` falling in 0.25 s, `projector(strike(t, at))` |
| the wash and the hole | soft light spreads from the projector's axis; only one set takes colour, and what stays dark draws a shape | what is covered, and what is not | `wash(r, rim, cx, cz)`, band 0 against the rest |
| layers switching on | blocks light one by one with a short flash, a counter rolling | growth, phases, order of arrival | `grow([{ band, t, spread }])`, `projector(on, now)` |
| the rising level | a line of light climbs every facade; low blocks finish first, the tallest last | size, depth, a limit being tested | `level(y, 1, band)`, a reading riding up with it |
| the pick-out | one block lights alone, the rest stay dark, with a pin | this one | `pick(on, t0, dt)` with a `pick` map, `pin` |
| the measured line | a line grows across the plate with ticks and a reading at its tip | a distance, a span | `rangeLine` on points from `proj` |
| the sun clock | a real directional light sweeps shadows over the white model | time passing, shade | `sun(alt, az, k)` |
| lights up | the data stops, the white model comes back as the camera pulls away | the object remains; an ending | `projector(0)`, `room(k)` rising over 1 s |

## Camera

Continuous and slow, on an orbit round a target on the plate; it changes speed with the layers and never stops dead. A macro glide at rooftop height with shallow focus; a crane up and back for a pattern only seen from above; a slow orbit with a rise; a boom down against black for height; a side-on track along a measured line; a pull-back as the house lights return. Changes are light changes within one take: no cuts, fades or wipes.

## Motion numbers

- House lights cut in 0.25 s and return in 1 s. The lamp comes up in 0.12 s with a flicker for 0.25 s.
- A wash spreads over 1.2 to 3 s with an ease-out; its warm rim fades in the last 0.6 s.
- A block switching on rises in 0.22 s with a flash that decays in 0.16 s. A picked block starts at 2.2 times and settles in 0.25 s.
- Aperture falls from 5.5 at distance 0.5 to 2.0 at 2.2 (the film's units).
- A pin's hairline grows in 0.45 s; a readout rises 22 px in 0.5 s.

## What breaks it

A model that is invented, or the placeholder left in. Colour in the house light, or colour painted on the model. A hard line of light sweeping the table (it reads as a laser scan): keep fronts wide and soft, or switch blocks one by one. More than two layer palettes at once. Wireframes, icons, a glowing hologram look. A cut or a fade between framings. A pin over the readout, or anchored on a footprint's centre. A figure not counted from the model.

## Fonts

`"Noto Sans KR"` 300 for the figure, 500 for names and pins; `"Noto Sans Mono CJK KR"` for the index. The film used Inter Tight, Noto Sans SC and IBM Plex Mono, which are not installed. Layer names are drawn at 34 px where the film had 24.
