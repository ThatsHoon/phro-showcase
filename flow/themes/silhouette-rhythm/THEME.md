# silhouette-rhythm

Flat black figures against a huge sinking sun over still water. Everything readable is in the outline; poses snap into place on the beat and hold between beats; on the key beat the figures, droplets and ripples freeze while the sky keeps sinking toward violet. The water is a second canvas: reflections, rings left by footfalls, back-lit droplets. Ported from Lemo-Opuscar `styles/silhouette-rhythm/demo` (MIT); the film's flamingo story, shot list, sound cues and end card are not here. The style's own document is `STYLE.md` beside this file: read §2 (the shader), §5 (motion) and §8 (native moves) before drawing.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | the stage and every helper the film used, cut out of its `film.js`: `makeStage(w, h)` once (returns the WebGL canvas), `clear()` at the start of a frame, `frame(o)` to composite; camera `project`, `place`, `both` (a shape and its mirrored reflection); poses `POSE`, `poseAt`, `yawAt`, `mixPose`, `juvP`, `stand`, `fly`; planted walking `gait`, `walkBird`; running and take-off `makeRunner`, `runnerState`, `drawRunner`, `flapPhi`; water light `ring`, `ripple`, `runwayRing`, `droplets`, `fallDrops`, `crown`; `sunAt`, `motionBlur`, `layers()`; easing `seg`, `env`, `eback`, `eio`, `ss`, `beats` |
| `shapes.js` | parametric silhouettes in local metres, y up: `flamingo` (standing, walking, a young bird), `flyer` (flight, run, take-off, planted feet by IK), `gull`, `palm`, `reeds`, `boat`, `fluffEdge` |
| `sky.js` | the fragment shader: two sky ramps blended by `ph`, perspective cloud streaks, the sun disc and glow, reflected water with glitter, reflections wobbled, rays marched toward the sun and occluded by the figures, rim and halo |

A camera is `{ f, hor, ch, cx, cz, yaw }`: focal length in frame heights (4 to 5 makes the sun huge), horizon as a fraction of the height, camera height in metres, lateral position, yaw. `frame({ cam, T, ph, sun, sunR, pulse, flash, rays, vs })`: `T` is the noise time (hold it to freeze the water), `ph` 0 gold to 1 violet, `pulse` a beat glow, `flash` the hit, `vs` compresses the sky gradient for long lenses.

Make the stage at two thirds of the frame (`makeStage(W * 2 / 3, H * 2 / 3)`) and print it up with `g.drawImage(canvas, 0, 0, W, H)`; line widths follow the stage height.

## Words

Cream `#FFF3E4` on the lower water, left-aligned in the lower third, never over the sun, no stroke or shadow. One word per beat: it drops in about 46 px with ease-out-back over 0.22 s and a faint ring spreads on the water under it. Korean in `"Noto Sans CJK KR"` 900 at 56 to 64 px, drawn on the flow's canvas after the composite and registered with `say()`.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| the freeze with the sky still moving | on the hit everything stops, droplets in the air, the camera slides around the moment while the colour sinks | this is the moment that counts | subject time `min(t, tHit)`, `T` held, `ph` and the sun still moving, `flash` |
| the beat in unison | a row of figures changes pose on the same beat; one member does not | a team, a standard, the odd one out | `poseAt` with one schedule, one offset schedule |
| the cascade | the same action runs along a line, one figure per beat or half beat | a relay, a domino, a sequence | one schedule shifted by `B` per figure |
| the beat written on the water | footfalls leave rings evenly spaced; each lights as it lands | a trail, a plan, progress made visible | `makeRunner` landings, `runwayRing` with `glow` |
| the comic freeze | a fall or a slip stops mid-air | a failed first try, a bug | the freeze on a mistake pose |
| the line across the sun | a row crosses the disc, doubled in the water | a migration, a team leaving together | `fly` along x at one z, long lens |
| the black wipe | a near figure crosses the lens and becomes the cut | a change of place or time | a figure at small z sweeping across |

## Camera

Telephoto with the sun filling half the frame (f 4 to 5), a low lateral track at water level, a side pan along a line, a locked medium for a count, a high wide pull-back for solitude, an orbit inside a freeze (move `cx` and counter-yaw by `-dx / z` so the subject holds and the sun slides), a whip pan with `motionBlur`. The horizon never tilts and the sun never moves in the world.

## Motion numbers

- 120 BPM: a beat is 0.5 s, footfalls on eighths (0.25 s) for a run.
- A pose lands in 0.13 s with ease-out-back and holds to the next beat.
- Wing tops on the beat: `flapPhi(t, 0.5, beatOffset, mid, amp)`.
- The hit: `flash = exp(-(t - tHit) / 0.18)`; the beat glow `pulse = exp(-phase / 0.12) * 0.7`, off in a freeze.
- Rings: a fresh splash lasts 1.8 s; runway rings grow over 0.7 s and fade over tens of seconds; a lit ring decays in 0.3 s.

## What breaks it

Detail inside a figure, a figure over dark water or a violet zenith, two figures overlapping into one blob at a key moment, wings or limbs seen face-on, sliding feet, cool colours (blue, green, grey), white type or centred type, a dissolve, a blur made by scaling the frame down, cutting on every beat.

## Fonts

`"Noto Sans CJK KR"` 900 for Korean (the demo's Anton, Barlow Condensed and Noto Sans SC are not installed). For Latin, a heavy condensed sans would match; none is installed, so use the same family.
