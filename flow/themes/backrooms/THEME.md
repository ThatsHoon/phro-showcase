# backrooms

A tape found later: one handheld camcorder take through an empty office floor that repeats, mustard wallpaper and damp carpet under a ceiling of humming fluorescent panels, no people. The camera's machinery tells the story: the OSD clock, the battery, focus that hunts, a tracking tear that removes time. Ported from Lemo-Opuscar `styles/backrooms/demo` (MIT) as three.js: the lighting shaders, textures, VHS pass, OSD and figures are the demo's; the film's route, rules, voices, sound and end card are not here. The style's own document is `STYLE.md` beside this file: read §2 (space and light), §5 (motion) and §8 (native moves) before drawing.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `camcorder({ sw, sh, out, ao })` builds renderer, scene, camera, post chain and VHS pass; `cam.shot(o)` renders one frame from t (pose, fov, focus, light, tape, OSD) and returns its canvas; `pillar(g, pic, W, H)` prints it 4:3 in black bars; `project(camera, box, x, y, z)`; `handheld(t, base, { walk, dist, fear, hold })`; `flicker(t, at)`; `darkMem(t, light)` (auto-exposure lag); `hunt(t, a, b, from, to)` (autofocus); `tape(t, { rollIn, tear, recOff })`; `caption(g, read, id, rows, box)` (608 captions, registered) |
| `world.js` | `wx` / `wz` hand-placed walls, `plan(o)` fills partitions, pillars and the light grid from seeds; `buildWorld(scene)`; `sheet(scene, map, { at, ry, y })` paper taped to a wall; `sign(scene, map, { at, ry })` the one emissive signal; `paint(o)` lit material; `U` shader uniforms (`uExitPos`, `uExitI` = the red signal light) |
| `tex.js` | canvas textures: `wallpaper`, `carpet`, `ceiling`, `troffer`, `cork`, `outlet`, `exitSign(word)`, `notice({ head, title, sub, items, big, footer, after })` |
| `vhs.js` | `VHS`, the camcorder ShaderPass (jitter, head switch, tracking tear, luma ringing, chroma smear, AGC noise, dropouts, barrel and vignette on the picture only) |
| `osd.js` | 5×7 bitmap font `text`, `width`, `drawOSD(canvas, { rec, clock, date, bat, batBlink, title, titleN, counter })` |
| `post.js` | the library's `makePost`: depth of field with spiral gather, optional GTAO, bloom, grade |
| `figures.js` | `makeLegs(scene)` the operator's shoes, `makeThing(scene)` the silhouette billboard |
| `thing2d.js` | `drawThing(ctx, px, { wave, ph, tilt })`, the wrong-by-a-third silhouette |

World units are metres, x east, z south; yaw 0 looks north (−z), +π/2 west. The light grid is 2.4 m; the corridor light row runs at x = 0.1.

## Words

Must-read words are closed captions drawn by `caption()` on the 2D frame after the picture: white `"Noto Sans Mono CJK KR"` 700 at 42 px on one black box per row, `[PA]` for announcements, brackets for sounds. The TV decodes them, so they stay sharp and hold through a tear. Words printed on notices are picture: they pass through the lens and the tape, are not registered, and a flow says the same thing in a caption when it matters.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| tracking tear | the picture tears and rolls for half a second, then comes back in the identical framing with the clock jumped and one thing changed | the work happened while nobody watched | `tape({ tear })`, swap a map or a light after the tear, new `osd.clock` |
| OSD as evidence | the clock, date and battery bars are the numbers of the story | how long, when, how much is left | `osd: { clock, date, bat, batBlink }` |
| focus hunt | focus pulls near, overshoots, slips, locks; a thing is there only while it is sharp | found, or not quite | `hunt()` into `focus`, zoom with `fov` 52 → 27 and `aper` up |
| rule sheet | a printed notice held long enough to read, lens parallel to the page | a procedure, a rule, a form | `notice()` + `sheet()`, a caption that says it |
| flicker | three 0.1 s blackouts, exposure catches up late and the noise pumps | something went wrong, briefly | `flicker(t, at)`, `darkMem` into `dark` |
| repetition | the same notice in another place, the same corridor with one light dead | the endless, a loop, a copy | two `sheet()`s with the same map, `extra(L)` |
| walk the corridor | handheld POV down partitions, lights receding into dark fog | routine, distance, scale | `handheld({ walk, dist })` along a `track` |
| hole in the light | a silhouette far off in a stretch of dead tubes, seen as a darker patch | a presence, a doubt | `makeThing`, `plan({ lights: { kind } })` with a dead zone |
| set down | the camera rests still and keeps recording an empty floor | waiting, abandoned, left running | `hold: 0` and a fixed pose |

## Camera

First person and continuous. Walk, turn a corner and hold, crouch so the lens is square to a page, glance down at the shoes, zoom and hunt down a corridor, back away. Cuts happen only where the tape breaks: roll-in from black, a tracking tear, REC off. No fades and no orbiting views.

## Motion numbers

- Stride 0.72 m; head bob 3 cm, sway 1.8 cm, roll about ±0.8°; breathing 0.27 Hz; tremor near 1, 3.5 and 9 Hz scaled by fear. A held breath freezes all of it.
- Flicker: 0.1 s blackouts, restrike over 0.1 s, auto-exposure lag about 0.45 s.
- Zoom 52° → 27° horizontal with aperture about ×5. Focus overshoot: near first, then past, then lock, about 0.8 s.
- A tear lasts about 0.5 s; the noise steps at 30 frames a second. Doors and other things that move on their own take more than a second, eased.
- Tape picture 480 × 360 (the demo: 720 × 540), VHS pass at 640 × 480 (the demo: full frame), printed 1440 × 1080 between black bars. The OSD canvas stays 720 × 540.

## What breaks it

A floor lit evenly everywhere (it turns into a hospital), a bright block at the end of a corridor (background is fog × 0.15), fog that greys a silhouette, more than one saturated colour, the camera pitched down at a page (the words slant), text in the tape layer that must be read, cuts that are not tape events, a monster close-up, ruin and grime instead of clean wrongness.

## Fonts

Captions `"Noto Sans Mono CJK KR"` 700. Notices `"Liberation Sans Narrow"` 700 headers, `"Liberation Sans"` body, Korean falls back to `"Noto Sans KR"` (the demo's IBM Plex is not installed). OSD and titles are the bitmap font in `osd.js` (Latin capitals, digits, a few signs; no Korean).

## Speed

Software WebGL is slow here, so the engine trades a little finish for time, each marked `ponytail:` in the code: tape picture 480 × 360, VHS pass 640 × 480, no MSAA, a 24-tap focus gather (the demo: 96), and each fragment sums the nearest 3 × 3 ceiling panels (`LR = 1` in `world.js`; the demo: 5 × 5). On a 4-core machine shared with other renders (load average 17) one frame took 2.5–3.5 s and one `check` took 3 min 15 s (not measured on an idle machine). Keep `ao` off; raise the sizes and `LR` where a GPU renders.
