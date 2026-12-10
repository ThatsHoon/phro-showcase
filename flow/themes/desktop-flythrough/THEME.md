# desktop-flythrough

A sunlit desk seen through one unbroken camera. Apps and tools are printed paper cards lying on a dotted mat; small pixel characters, built as bevelled voxel toys, carry the work from card to card, and every action lands on the beat with a squash and a long, soft shadow. Ported from Lemo-Opuscar `styles/desktop-flythrough/demo/src` (MIT) as three.js: the world, card print, voxel cast, motion helpers, camera rig and post chain are the demo's; the film's cards, cast, shots, voice-over, score and sign-off are not here. The style's own document is `STYLE.md` beside this file: read §2 (materials and scale), §5 (motion), §8 (native moves) and §9 (pitfalls) before drawing.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `makeStage({ mat, haze, size, shadow, n, shutter, dof, taps, samples, lift })` → `{ world, ctx, post, keys(KEYS, SHAKES), frame(t), project(p), box(corners) }`; set `ctx.update = t => …` to pose the film, `ctx.late = t => …` to turn pills to the placed camera, and `ctx.subj[name] = t => Vector3` for live camera targets; `frame(t)` renders and returns the canvas to print with `drawImage`; `pillCorners(m)` for `box()`; `subtitle(g, read, id, line, sub, a)` the voice-over bar |
| `world.js` | `makeWorld(opt)` (used by the stage), `card(world, canvas, w, h, thick)` a printed slab, `pill(world, text, o)` a camera-facing tag (`.face(camera)` each frame), `rbox(w, h, d, r)`, `dotPatch` (superseded by a flat ring, §9) |
| `cards.js` | `COL` the palette, `MONO` / `SANS` / `CJK` font stacks, `canvas(w, h, scale)`, `txt`, `tag`, `cardBase(c, w, h, en, other)`, `grain`, `tick`, `cross`, `dotTile` |
| `voxel.js` | `makeMonster({ w, h, cells }, cell, name, depthK)` → `.set({ pos, yaw, e, hinge, sq, tiltX, tiltZ, spinX, spinZ, scale, vis })`, `.blink(on)`, `.width`, `.height`; pure black cells are eyes |
| `anim.js` | `BEAT` / `BAR` (120 BPM), `V`, `arc`, `hops`, `squash`, `beatBounce`, `pop`, `yawTo`, and the easing from `/core/lib.js` |
| `camera.js` | `makeRig(ctx, camera, KEYS, SHAKES)`; a key is `[t, target, dist, az, el, fov, offset?, { ease: 1 }?]`, target a `Vector3` or a `ctx.subj` name; shakes `[t, amplitude, decay]` |
| `post.js` | `makePost(renderer, scene, camera, w, h, { taps, samples })`: sub-frame accumulation, background-only depth of field, bloom, grade |

Space: 1 unit = 1000 canvas px; the mat's top is y = 0; a card's top is at its thickness. Card print reads upright from the +z side (`az` 0).

## Words

Words in the world are keywords and numbers on pills and card print; a camera-facing pill is registered by projecting its corners (`box(pillCorners(m))`) and passing the box to `read()`. Card print is registered the same way from its four world corners. A voice-over line goes in `subtitle()` on the 2D frame. Korean uses `"Noto Sans KR"` through the font stacks; flat print reads only from 55–70° down.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| sticker pop | a flat pixel sticker on a card stands up and extrudes into a toy, with a small jump | something new appears or switches on | `pop(t, t0)` into `set({ e, hinge, sq })` |
| reverse pop | a toy lies back down into a print | stored, delivered, archived | `set({ e, hinge })` run backwards |
| press | a heavy plate drops on the downbeat, debris bursts and rolls, the same toy pops out at half resolution | compressed, summarised, processed | a plate group, instanced debris, a half-size `makeMonster`, `SHAKES` |
| card hop | the toy hops card to card with squash and stretch, followers a 16th behind | a hand-off, a route | `hops()` and `squash()` |
| messenger | a small voxel object arcs between cards leaving a dotted trail, taps twice, a banner drops | a notification | `hops` with a high `h`, instanced trail dots |
| data run | bright small cubes run along a route between stations | a sync, a download | an `InstancedMesh` placed along a curve |
| drawer | a slab of a tower slides out, the toy hops in, it closes, one window lights | storing, a queue | grouped `rbox` slabs, an emissive face |
| blurry, then sharp | a picture printed blurred on a screen card snaps sharp as the toy lands in it | loading, a draft made final | redraw the card canvas, `userData.redraw()` |
| UI rises | part of the print grows into 3D from its printed shape | progress, a metric | extruded shapes scaled on 16ths |
| curtain call | the camera pulls back over every stop; each hops once, left to right | the whole pipeline | one long key to a wide, `beatBounce` per station |

## Camera

One take, no cuts: macro glide with a slow orbit (20–45° down), whip card to card (0.3–0.5 s, banking, arcing up over bare paper), rise to near top-down (55–70°) to read, ride along low behind a hopping toy, pull back over the desk, hold with a shake on an impact. A key with `{ ease: 1 }` rests the target, so a whip starts clean.

## Motion numbers

- 120 BPM: a beat is 0.5 s; actions on 16ths (0.125 s), big moments on downbeats.
- Hop: stretch about 14 % in the air, squash about 30 % for 0.2 s on landing, a small squash before take-off.
- Pop: 0.25–0.5 s, hinge up with overshoot, cells extrude from the centre.
- Slam: ease-in drop, lands on a downbeat, shake about 0.006 decaying at 8, an accent ring spreading over about a second.
- Blink every couple of seconds; nothing idle longer than about 1.5 s.

## What breaks it

A screen recording or real app chrome, a cursor, flat motion graphics with no thickness or shadow, text read from a low angle, a standing toy hiding the print behind it, pills that cast shadows over print, a character too small to show its eyes, toys seen edge-on, whips over bare paper, a dead station where only one thing moves, red used for anything but trouble, green for anything but success.

## Fonts

`"Liberation Mono"` for labels and numbers, `"Liberation Sans"` for pills and titles, both falling back to `"Noto Sans KR"` / `"Noto Sans Mono CJK KR"` for Korean (the demo's IBM Plex Mono, Instrument Sans and Noto Sans SC are not installed). Pixels belong to the cast: no pixel font on the print.

## Speed

Software WebGL is slow here, so the stage trades finish for time (each a default of `makeStage`): render 896 × 504 printed up to the frame, a 1024 shadow map, one sub-frame (no motion blur or jitter; the demo averaged 20), depth of field off (`dof: true` turns on a 24-tap gather; the demo: 64 taps, always on), no MSAA. On a 4-core machine shared with other renders (load average 12–19) one frame took about 3 s and the first about 13–16 s (shader compile); one `check` took 2 min 20 s. Raise `size`, `shadow`, `n` and `taps` where a GPU renders.
