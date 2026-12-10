# hologram-hud

An object made of glowing lines stands over a round projector pad on a near-black stage. It is scanned into being, target boxes lock onto its parts, a part opens to show what does the work, and each number rolls from garbage glyphs into its real value. Once, at most, the whole thing lights up into a solid hologram. Ported from Lemo-Opuscar `styles/hologram-hud/demo` (MIT): the three engine files are copied as they are (one font line changed in `hud.js`, `mkmodel.mjs` renamed); the demo's film, its bike and drone models, voice, subtitles and score are not here. The style's own document is `STYLE.md` beside this file: read §2 (materials), §5 (motion), §6 (camera) and §9 (pitfalls) before drawing.

## Engine

| File | What it gives |
|---|---|
| `holo.js` | `new Holo(W, H)` then `holo.draw(g, model, cam, opts)`: the wireframe with depth fog and glow. opts: `hue`, `scan: {y}` (grown up to y), `scanDown: {y}`, `explode: {partOrPiece: 0..1}`, `angle: {piece: rad}`, `solid` 0..1, `wave: {y, w}`, `focus` + `dim`, `flash: {part: 0..1}`, `keep: {piece: '#hex'}`, `spin`, `lineWidth`, `gain`. Returns `{ bbox, anchor, project }` in screen pixels. Also `prepModel`, `normalizeModel(m, diag)`, `modelFromPath(pts, {depth, id})`, `makeCamera`, `drawPad`, `drawScanPlane`, `loadModel(url)` |
| `hud.js` | `theme(hue, accent)`, `background`, `vignette`, `chrome` (corner brackets, rulers, four status texts), `plate` (the dark panel every text sits on), `targetBox`, `leader`, `rollText`, `monoText`, `specCard`, `chip`, `marker`, `beam`, `subtitle`, `glitch`, `fitFont`, `wrap`, `FONT` |
| `mkmodel.js` | `new Model(name)` with `part`, `piece`, and primitives `tube`, `polyTube`, `ring`, `circle`, `disc`, `box`, `wheel`, `cells`, `stator`, `rotor` and others; `toJSON()` gives the model format `prepModel` reads |

A model is parts (what a callout can target, each with an `anchor`) made of pieces (what moves on its own: an `explode` vector, an optional spin `axis`, `internal`, `hot`, `box: false`). An internal piece shows only when its part's id is in `explode`, so open a part with `explode: { partId: k }`. Normalise to a diagonal near 2.3 and the camera numbers below fit any object. The camera is `{ target, yaw, pitch, dist, fov, cx, cy }`; `cx, cy` is where the target sits on screen.

## Words

`specCard` and `chip` set their labels in Latin capitals at 21 to 30 px and roll them through Latin glyphs, so they are furniture. Korean that must be read is drawn by the flow on its own `plate`: `"Noto Sans KR"` 500 in `T.hi`, 44 px or larger, wiped in with the plate and registered with `say()`. Numbers stay in `FONT.ui` light through `rollText` and `monoText`, and take the accent colour at the frame they lock. Nothing is written on the wireframe.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| scan growth | a bright plane rises and the lines exist only below it | this is measured data | `scan: {y}`, `drawScanPlane` |
| target lock | an oversized tilted box snaps onto a part and flashes | look here now | `targetBox(g, T, info.bbox[part], k, {flash, tag})` |
| local explode | the shell slides along its own axis; what stays inside glows white | why the number is true | `explode: {part: k}` with a `hot`, `internal` piece |
| rolling digits | glyphs settle right to left, then turn accent with a one-frame flash | the payoff | `rollText`, `monoText`, `T.acc` |
| leader | a ring on the part, a diagonal, a run to the card | this value belongs to that part | `leader(g, T, from, elbow, to, p)` |
| chip dock | read values stay as small panels until the end, numbered markers on the parts | several facts kept in view | `chip` or a plate, `marker` |
| loupe | the wide view and an enlarged circle at once | where it is and what it is | a second `holo.draw` clipped to a circle |
| solid hologram | faces fill, lines thicken, a wave of light climbs, a beam rises from the pad | the whole is ready; once | `solid`, `wave`, `beam` |
| scan erase | the plane comes down and takes the object with it | power down, replaced | `scanDown: {y}` |

The starter uses scan growth, three target locks with one local explode, rolling digits, and ends on the solid hologram with markers.

## Camera

An orbit camera. High three-quarter view craning down, top-down plan, locked profile, push in and drift, a whip that follows the target box, an orbit around a part's axis, a turntable. The subject is a third of the frame height or more at each key moment; cards on one edge, never over the lines. No cuts or fades inside the scene: the scan plane is the only way in and out.

## Motion numbers

- Everything on ones at 24 fps: derive `frame = Math.floor(t * 24)` and pass it to `rollText`.
- Target box: starts 1.9 times too large, turned 45 degrees and faint, fits in 0.22 s, white for about 0.12 s.
- Leader 0.3 to 0.5 s; value roll about 0.4 s; the lock flash is one or two frames.
- Explode opens over a beat (0.35 s here) and closes in half that.
- Ignition: `solid` 0 to 1 in 0.4 s with the line width up by half, a wave climbing in 0.5 s.
- Whip between parts about 0.5 s, started before the next lock.

## What breaks it

A rendered or shaded object instead of lines; a piece that floats unconnected; the accent colour on anything but a locked value; text laid over the wireframe without a plate; an exploded piece flying into a card (shorten the vector); two boxes sliding apart with nothing glowing inside; a second ignition; fades or cuts.

## Fonts

`"Ubuntu Sans"` (300, 500, 600) and `"Ubuntu Sans Mono"` stand in for the demo's Rajdhani and Share Tech Mono, which are not installed; `"Noto Sans KR"` for Korean.
