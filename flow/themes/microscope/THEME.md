# microscope

A capture lies on a graphite bench under a slow pool of light, and one unbroken camera dives into it the way a microscope moves from the slide in the hand to a single cell. Focus is soft at the start, breathes at every change of objective and sweeps across the frame as a tilted plane when the camera lands. Marks are made in front of the viewer and stay pinned to the picture: a circle drawn as an arc, a scan front that counts pixels, a reading in a frosted panel that rolls up and springs as it lands. Ported from Lemo-Opuscar `styles/microscope/demo/film.js` (MIT); the drawing kit was cut out of the film into `engine.js`, the slide scan, its pyramid, its measurements, the voice and the subtitles are not here. The original specimen was a real whole-slide scan. Here the specimen is the project's own capture: a real flow passes real screens from its `assets/` (`loadImage` from `/core/flow.js`), and the starter uses a plain placeholder interface drawn in code, labelled as one. The style's own document is `STYLE.md` beside this file.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `key(t, p, s, fov, roll, ease)` and `camera(keys)` → `camAt(t)`: similarity keys joined as log spirals (the dive). `toS`, `toW`, `fovOf` |
| | `scope()` once in setup: the offscreen bench, focus and snapshot canvases |
| | `specimen(S, c, t, plates, masks)`: bench, shadow, plates in world units (capture px), counted-pixel masks clipped to a circle behind a scan front |
| | `objectives(camAt, dur, fov0)` and `magOf`: objective changes (1×, 2×, 4×, 8×) sampled from the camera, for clicks, breaths and the flash |
| | `focus(t, OBJ, { rack, rackEnd, land, sweep })` and `composite(g, S, f)`: rack-in, breaths, focal-plane sweep, vignette |
| | `count(img, plate, centre, r, test, { th, inside })`: counts the picture's own pixels in a circle, returns the share, a running curve for the scan and the mask; `shareAt(cnt, f)` |
| | `ring`, `scanFront`, `line`, `text` (halo, reports to `read`), `panel` (frosted glass), `pop` (the landing spring) |
| | `instruments(g, S, camAt, t, OBJ, fov0, { source })`: scale bar jumping in 1-2-5, field of view, objective with a turning nosepiece, the new magnification said large, the source credit |
| | `C` colours, `F` font roles, `FONTS` to preload |

World units are pixels of the capture. A 2x capture lets the camera end near 1.5 screen px per capture px; going further shows upsampling, so stop there.

## Words

Korean labels in `"Noto Sans CJK KR"` (`F.label`). On a light capture they are ink with a light halo; on dark or saturated ground they sit in a frosted panel in warm white. Numbers in the narrow grotesk (`F.reading`), raw counts and instruments in mono (`F.mono`, English, not must-read). A rolling reading is registered with `read()` only after it lands, with its landing value.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| the dive | the whole capture on the bench, then one continuous log-spiral push with roll into one region; the objective clicks 2×, 4× | going to look for yourself | `camera` keys, `objectives`, `instruments` |
| counting the colour | a circle drawn as an arc, a mint front crosses it, every counted pixel lights behind it, the share rolls and springs | how much of this is done, measured, not claimed | `ring`, `scanFront`, `count`, masks in `specimen`, `pop` |
| two circles, one verdict | measure one place, truck at the same magnification to another, pull back to frame both | before and after; here against there | two `count`s, a key at equal fov, a pull-back key |
| the focal sweep and the ring | the frame softens, a sharp plane crosses it, one element is ringed and given its size | arriving at the one thing that matters | `focus({ land })`, `ring`, a dimension line with `line` |
| dimension line | a line grows from its centre, end ticks, the value in the accent beside it | how big, in real pixels | `line`, `text` |
| the climb back | a reverse dive, the scale bar jumping back up, the whole capture again on the bench | consequence; where this sits in the whole | a key back to the opening fov |
| leader label | a hairline with one elbow from a structure to its name | this is what you are looking at | `line`, `text` with halo |

## Camera

A similarity transform: zoom, roll and position move together as a log spiral, so every push is a true dive to one point. Ease between keys, creep 2 to 5% during holds. Dive, locked creep, truck at one magnification, pull back to frame two marks, focal sweep on landing, climb back. No cuts and no crossfades between pictures; two different captures never zoom into each other.

## Motion numbers

- Rack-in from about 6 px of blur over 0.7 to 0.95 s.
- A breath of 2.4 px blur with a 0.075 s Gaussian at each objective change; the new magnification flashes for 0.6 s.
- Focal sweep: the frame softens 2.4 px over 0.3 s, the sharp front crosses in about 1 s at 12°.
- Circle arc 0.35 s; scan front about 0.9 s; the reading springs (6%, decay 9/s) as it lands and is held at least 0.8 s.
- Plates are full below 1.45 screen px per capture px and gone above 2.2.

## What breaks it

A specimen that is invented (a stand-in passed off as a real screen), numbers that are not counted from the picture, two different captures zoomed into each other, more than one reading per screen, glowing crosshairs or HUD frames, the accent used for anything but the measured reading and counted pixels, upsampling past about 1.6×, cuts.

## Fonts

`"Liberation Sans Narrow"` for readings and the scale bar, `"Ubuntu Sans Mono"` for instruments and counts, `"Noto Sans CJK KR"` for Korean labels, `"Noto Serif CJK KR"` for a title written on the glass.
