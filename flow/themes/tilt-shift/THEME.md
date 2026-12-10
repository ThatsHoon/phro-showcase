# tilt-shift

A real-looking place filmed from high above through a tilted lens and a time-lapse camera, so it reads as a tabletop model. three.js renders a sunny, saturated town; a depth-of-field pass keeps one horizontal strip sharp and melts everything above and below it; a grade pushes saturation and contrast. The world moves in time-lapse steps (it holds each position for several frames) while the camera glides smoothly on every frame, and the strongest moment is time dropping to real speed. Ported from Lemo-Opuscar `styles/tilt-shift/demo` (MIT): `post.js` and `geo.js` are unchanged, `sky.js` only takes its shared uniforms from `town.js`, and `town.js` holds the parts of the demo's `city.js`, `story.js` and `main.js` that are the style rather than the film (its header lists them). The demo's town layout, traffic simulation, train, ducks, neon sign, words, voice and score are not here. Read `STYLE.md` §2 (vantage, the band, the grade) and §5 (the stutter) before drawing.

## Engine

| File | What it gives |
|---|---|
| `post.js` | `makePost(renderer, scene, camera, w, h, { ssaa, msaa, ao })` returns `{ composer, dof, bloom, grade }`; `dof.band = { y, w, amp, mix, tilt, pow }` the sharp strip, `dof.focus`, `dof.aper`, `dof.maxCoc`; `grade.uniforms` (`sat`, `contrast`, `warm`, `expo`, `amt` vignette); `composer.render()` |
| `geo.js` | `GB`: merges boxes, quads, gables, cylinders, discs, rings and stadium tracks into one geometry with vertex colours and facade coordinates; `box(..., { facade: true, wp: [bay, storey, type*1000+seed] })` |
| `sky.js` | `makeSky(scene, renderer)` returns `{ sun, hemi, dome, apply(clock, focus, span, { az, sunMul, fog }) }`: sun, sky gradient, fog, hemisphere fill and an environment map from a clock in seconds since 06:00; `skyState`, `sunElev`, `sunAz` |
| `town.js` | `buildingMaterial()` shader windows, grime and darker bases for `GB` facades; `U` (night, sky, lit); palettes `FACADE`, `TOWER`, `ROOF`, `TILE`; `CURB`; `rateClock(rate, t0, t1)` the city clock from a speed curve; `stepped(t, rate)` the 8 Hz stutter; `bandOn(dof, camera, point, band)` puts the sharp strip and focus on a world point |

Set up: tone mapping `NeutralToneMapping`, PCF soft shadows; the composer renders into its own WebGL canvas, which is copied into `g` every frame, then words are drawn on `g`. The starter renders 640×360 without supersampling or MSAA (the software renderer cannot afford more inside `check`'s limits; the blur hides most of the loss) and keeps frames by time. On a GPU, 1920×1080 with `ssaa: 2` is the demo's setting.

## Words

Words are the place's own signage: the step sits on a green road-sign panel (`"Noto Sans KR"` 700, 54 px, white on #0b6b3a with a white inner border) in the lower blur band, flipping over when it changes. The speed readout (`×40 TIME-LAPSE`, `×1 REAL TIME`) in `"DejaVu Sans Mono"` 700 at 30 px sits top left on a dark rounded plate; the ramp values between them and the clock line are texture and are not registered. Titles belong in the world (a roof, a sign, a field), never floating over the band.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| speed drop | the jittery ×40 world slows into smooth real time on one detail | this moment matters | `rate(t)` into `rateClock`, `stepped` turning itself off below ×2, readout |
| band as pointer | the sharp strip slides or narrows onto one small actor | this one | `bandOn` with a moving point and a shrinking `w` |
| god's-eye system | straight top-down, slowly rotating, everything moving in rows | a system working like a machine | camera pitch 90°, rotate the azimuth |
| quantity filling | lots, pallets, cars appear one by one on a grid in time-lapse | work piling up, done | instanced boxes with appearance times on the city clock |
| long-exposure light | at dusk, vehicle lights draw trails | flow over time | `sky.apply` near sunset, emissive trails along paths |
| scale reveal | a logarithmic rise until the place becomes a pattern | the whole, at last | camera height keyed on log distance |
| cloud shadows | shadows sweep over the model | change passing through | moving soft shadow casters above the town |
| actor-height drop | a dive from high to a close shot with a blurred foreground | the small thing that matters, up close | camera path, small `near`, band narrowed |

## Camera

Always high: oblique at 45 to 55° pitch, 27 to 30° vertical field of view, roughly 100 to 200 m from the subject, or straight down. Slow slides and pushes, a rack of the band, a rise with logarithmic height, a dive with a speed ramp. The camera moves smoothly on every frame even while the world steps. Avoid dissolves; cut on the beat.

## Motion numbers

- Time-lapse stutter: 8 Hz while the rate is ×6 or more, 12 Hz between ×2 and ×6, smooth below ×2.
- The drop: ×40 to ×1 over 0.5 s with a smoothstep; the starter's turn at 2.0 to 2.5 s.
- Band: `w` 0.11 wide, 0.045 on the one actor; `amp` 11 and `maxCoc` 10 at 640×360 (30 at 1920×1080), `mix` 0.55.
- Grade: saturation 1.55, contrast 0.42, warm 0.38.

## What breaks it

A low camera (it becomes a toy render), a band in the wrong place or on nothing, grey shade and backlit facades (cheat the sun azimuth per shot with `apply(..., { az })`), tall buildings hiding the ground, flat colour without facade detail, a camera that steps with the world, real landmarks or logos, captions floating over the picture.

## Fonts

`"Noto Sans KR"` 700 (falls back to `"Noto Sans CJK KR"` here) for signs; `"DejaVu Sans Mono"` for the readout. The demo's Overpass sign font is not available; use a plain bold sans for Latin sign text.
