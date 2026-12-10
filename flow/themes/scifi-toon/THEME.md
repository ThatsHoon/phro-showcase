# scifi-toon

A grown-up TV cartoon about science fiction used for small chores. Every outline is thick, near black and never still; fills are flat with one hard shadow shape; faces are two big white eyes with tiny pupils and a rubber mouth; one portal glows and nothing else does. Ported from Lemo-Opuscar `styles/scifi-toon/demo` (MIT): `toon.js` is the demo's vector engine, `engine.js` holds the parts cut out of the film's cast, worlds and shot files. The film's characters, worlds, voices, subtitles, title and score are not here. The style's own document is `STYLE.md` beside this file: read §2 (line and fill), §5 (twos and ones) and §6 (camera) before drawing.

## Engine

| File | What it gives |
|---|---|
| `toon.js` | `init(canvas)` once, `frame(t)` at the top of every draw (sets the boil drawing, resets the matrix). Its own matrix stack: `push`, `pop`, `translate`, `rotate`, `scale`, `tx(x, y)` (world to screen). Point makers: `ell`, `arc`, `spline`, `rr`, `rect`, `quad`, `noodle` (a tapered limb). `shape(pts, { fill, lw, line, shade, boil, alpha })` fills, runs `shade()` clipped inside, then strokes at a constant screen width; `stroke`, `fillOnly`, `dot`, `text`, `bands` (flat sky bands), `screenRect` (a flat wash), `INK` |
| `engine.js` | `cam(cx, cy, zoom, roll, shake, t)`; `q12(t)` and `pop12(t, t0, d)` for anything on twos; `popOpen`, `landSq`, `arcPos`, `sucked` for the portal's physics; face parts `eye`, `mouth`, `hand`, `sweat`; `critter(P)`, a neutral body to dress with `wear`; `portal(cx, cy, r, t, { open, sx, spin, pal })`, `GLOW`; `swirlWipe(t, tc, hw)`; `tag(t, a, id, desc, bg, fg)` (terminal readout, Latin); `caption(read, id, text, wx, wy, p)` (outlined caption at a world point); `star` |

World units are frame pixels at zoom 1 (1920x1080); the floor of the starter is y = 900. Draw back to front. A shape's shadow goes in its `shade` callback so it is clipped by the outline.

## Words

Captions are the cartoon's own: heavy white type with a 12 px ink outline, popped in on 12 fps steps, drawn by `caption()` in `"Noto Sans KR"` 900 at a point of the world so they follow the camera. `caption` registers the text with `read()` once its pop has settled. The demo's rounded caption face and terminal face are not installed; `tag()` uses `"Ubuntu Mono"` and is for short Latin readouts that are texture.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| hardware as junk | a world-bending device does a small chore: the mess is thrown into the portal, the tidy thing is spat out | the tool makes the dull job trivial | `portal`, `arcPos`, `sucked`, `landSq` |
| duo contrast | two characters face the same event; one sweats, one barely blinks | two users, two stakes; before and after in one frame | two `critter` poses, `nerv`, `lid`, `sweat` |
| parallel worlds | the same framing, the palette and the creature change at every jump | versions, options, environments | one world function per palette, `swirlWipe` between them |
| rule of three, then faster | two slow wrong answers, then one-second worlds cut on the beat with the same reaction | tries that fail before one works | hard cuts by `t`, the same pose reused |
| the normal world | after loud palettes, a beige room where nothing happens | the plain answer that works | a bland palette, held poses, only the boil |
| dead-air reversal | everything stops but the line boil while the camera creeps in | the catch, the price, the pause before the answer | held poses, `cam` zoom rising a few percent |
| reaction close-up | after the absurd image, a hard cut to a face | how to feel about what just happened | `cam` at zoom 2 or more on a head; lines stay 7 px |
| callback | the last frame repeats the first framing with one thing changed | the loop closes | the first `cam` again |

## Camera

Medium two-shot for the relation, hard cut to a close-up for an interruption, insert on an object for the absurd detail, a tight close-up with a few frames of shake for panic, a rush into the portal and a swirl wipe to leave a world, a very slow push on a still two-shot for a cold pause, a wide with the device and everyone in frame for the whole situation. Changes of framing are hard cuts or swirl wipes, never dissolves. The camera runs on ones; zoom is interpolated in log space.

## Motion numbers

- Characters, mouths, blinks and the boil step at 12 fps (`q12`); the camera, the portal's spiral, flying props and wipes run on every frame.
- Line: 7 px for characters and props, 4 to 6 px for background detail, constant on screen at any zoom. Boil: resampled every 7 px, about 1.7 px of drift, three drawings cycling.
- The portal opens in 0.32 s with a back ease and about 12 % overshoot. A springier opening covers the actors.
- A landing squashes 22 % and rings out in half a second (`landSq`); a thing in flight is stretched and shrinks toward the portal centre as it is taken (`sucked`).
- Nervous jitter: 3 to 6 px at 12 fps, pupils trembling at 24. Idle breathing: about 1 % squash.
- Pop-ins: 0.16 to 0.25 s on 12 fps steps with one overshoot.

## What breaks it

A gradient, a soft shadow or a blur. A line that gets thicker in a close-up, or a held frame whose outline stops boiling. A second thing that glows, or a world that uses the portal's colour. Sparkly eyes, or pupils large enough to look cute. A dissolve. A face under a caption. A cast, a portal gun or a title that looks like an existing show's: the cast and the device are invented per flow.

## Fonts

`"Noto Sans KR"` 900 for captions and for `text()` in the world. `"Ubuntu Mono"` for the terminal readout.
