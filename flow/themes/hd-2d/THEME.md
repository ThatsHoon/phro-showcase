# hd-2d

A miniature set seen from high up through a tilt-shift lens: boxes and gables wrapped in dithered pixel textures, flat pixel sprites standing in it like paper cut-outs, and real lamps throwing real shadows through blue fog. The sprites step at a few frames a second while light, camera, dust and focus glide every frame; light carries the story. Ported from Lemo-Opuscar `styles/hd-2d/demo` (MIT) as three.js: the pixel canvas, set kit, effects, sprite cast and post chain are the demo's; its harbour, forest and cliff sets, its script, voice and score are not here. The style's own document is `STYLE.md` beside this file: read §2 (materials and light rig), §5 (motion), §8 (native moves) and §9 (pitfalls) before drawing. Do not put the old name of the look in a film's title.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `diorama({ size, taps, samples, tilt })` → `{ renderer, camera, shot(scene, { focus, aper, maxCoc, band, fade, exposure, bloom }), project(v3), post }`; `shot` renders the scene through the post chain and returns the canvas to print with `drawImage`; `band` is a world point the tilt-shift strip follows. UI on the 2D frame: `dialog(g, read, id, t, { who, text, t0, t1, type })` the framed speech box (typed, registers the name and the finished line), `subtitle(g, read, id, t, { text, t0, t1 })` narration, `ornament(g, cx, y, w, a)`, `spaced(g, text, x, y, gap)`, font stacks `SERIF` and `CAPS` |
| `px.js` | `PX` pixel canvas, `bayer`, `ramp`, noise (`h2`, `vn2`, `fbm`), `mulberry`; surfaces `cobbles`, `woodPlanks`, `rock`, `plaster`, `shingles`, `ground`; `billboard` (lit sprite quad), `glow(col, size, i)` additive halo, `blob` contact shadow, `texOf` |
| `kit.js` | `mats()` the shared material set, `mat(canvas)`, `mesh`, `box(w, h, d, m)`, `worldUV`, `house({ x, z, w, d, h, wall, roof, door, windows, upper, side })` with `userData.windows`, `windowQuad`, `crate`, `barrel`, `fire(size)` a pixel flame (`userData.update(t, cam, level)`), `ridge` distant silhouettes |
| `fx.js` | `sky({ top, mid, hor, moonDir })`, `stars(n, seed)`, `sea(size)`, `particles(n, fn)` (`fn(i, t, o)` sets position, size, colour, alpha), `rain(n, box)`, `shaft`, `beamCard`, `flick(t, seed)` the flame breath |
| `chars.js` | `makeChar('keeper' | 'wren', extraFrames)` → `{ root, mesh, frame(name), face(cam), lanternPos(name) }`; poses are table rows (`KEEP`, `WREN`), `SPX` metres per sprite pixel |
| `post_ts.js` | `makePost(renderer, scene, camera, w, h, { taps, samples })`: depth of field and tilt-shift in one signed circle of confusion, bloom, vignette and grade |

Space: 1 unit = 1 metre; the street is at y = 0; a house faces +z. Sprites are about 1.7 m tall (about 50 sprite pixels).

## Words

Speech goes in `dialog()` with the speaker's name on its plate; narration in `subtitle()`; a chapter label (`spaced()` capitals over an `ornament()`) is decoration and is not registered. Words in the set (a sign, a banner) are pixel print on a canvas texture: keep them to a word and register the projected corners. Korean uses `"Noto Serif CJK KR"`.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| shadows jump | a lamp catches beside the sprites and every shadow swings round it, with a short exposure burst | something switches on; the work starts | a shadow-casting `PointLight` whose level drives intensity, `glow`, `fire`; `exposure` in `shot` |
| lights one by one | windows or lamps light on a steady cadence outward from the first light | each part answers; users join; a result spreads | per-window cloned materials, `emissiveIntensity` and `color` from dark to white, a `glow` each |
| carried light as meter | the light one sprite carries grows and dims with the measured thing | a level, a battery, progress | `lanternPos()`, a `PointLight` and a `glow` on it |
| tilt-shift preciousness | a very far, very high frame with the sharp strip on one tiny sprite | one item in a large system | `shot({ band: sprite position })`, long `focus` |
| rising pull-back | the camera rises and backs away while focus passes from the sprite to the set | the act spreads; consequence | camera `track()`, `band` lerped from figure to place |
| dialogue box | a named character's line typed into a gold-framed plate | a request, a reply, a person's view | `dialog()` |
| chapter card | spaced capitals and a thin gold ornament | a stage of a process | `spaced()`, `ornament()` |
| weather passes | rain slants across the set, a flash lifts the whole frame | a hard moment, a failure | `rain()`, a flash curve on `exposure` and the fill lights |

## Camera

Always looking down, never at eye level: medium-high three-quarter drift for a handover, very high and far for scale, a rising pull-back after the turn, top-down for a plan. Paths are a few monotone keys (`track` from `/core/lib.js`), never overshooting. Focus is recomputed every frame from the camera to the subject, and the tilt-shift strip follows the subject's projected height.

## Motion numbers

- Sprites step: idles alternate two drawings at about 1.4 Hz, pose changes are instant cuts, walks 4 frames at 6–10 fps.
- Light breathes about ±20 % (`flick`); one level drives the point light (intensity ∝ level^1.3), the glow and the flame.
- Ignition: about 0.25 s to full, an exposure burst of about +0.55 decaying over about 0.2 s.
- Windows: one every 0.15–0.25 s, each easing in over about 0.12 s.
- The set never moves; only the camera, the light and what lives in it.

## What breaks it

Eye-level shots; a lamp with no shadow; a sprite with nothing lighting it from the front (it goes black: use a front fill about 2 m before it); a light inside a sprite burning it white (move the light about 0.45 m toward the camera); smooth sprite tweening; pure black; more than one saturated costume colour; a dark scene that is dark everywhere instead of in one beat; tilt done as a separate blur pass; brand names of the games that made the look.

## Fonts

`"Noto Serif CJK KR"` for Korean dialogue and subtitles, `"Liberation Serif"` for Latin capitals (the demo's Cinzel and Cormorant are not installed). Load them through `fonts` in `defineFlow`.

## Speed

Software WebGL is slow here, so `diorama` defaults to 1280 × 720 (2/3 of the frame) printed up with smoothing, a 32-tap gather (the starter passes 24; the demo: 96), no MSAA and no supersampling (the demo: 2×); the starter uses a 1024 moon shadow and a 256 lamp shadow. At 1280 × 720 a frame took 2–3 s at load average 10–14 and about 1 s at 960 × 540, so the cost is the pixel count: drop `size` to 960 × 540 first if `check` times out. Sprite poses are pre-drawn into one atlas and picked by a texture offset, and the flame atlas the same, so work that depends on a stepped time costs nothing per frame. On a 4-core machine shared with other renders one `check` took 2 min 58 s (load average about 10). Raise `size`, `taps` and `samples` where a GPU renders.
