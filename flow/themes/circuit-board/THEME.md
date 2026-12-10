# circuit-board

A printed circuit board seen from straight above. The world is copper under green solder mask, routes are traces, places are pads, and what flows is light running along the copper. Ported from Lemo-Opuscar `styles/circuit-board/demo/src` (MIT); the engine files are unchanged, the demo's worlds, voice and subtitles are not here. The style's own document is `STYLE.md` beside this file: read §5 (kinds of light), §6 (camera) and §10 (the world module and the scene object) before drawing.

## Engine

| File | What it gives |
|---|---|
| `render.js` | `setSize(W, H)` once; `new Board(canvas, world, { unit })`; `board.frame(cam, scene)` draws one frame; `camFor(worldPt, screenPt, z)` builds a camera; `toScreen(camMatrix(cam), p)` |
| `geo.js` | `octi` (0/45/90° routing), `measure`, `at`, `sub`, `offset` |
| `parts.js` | footprints that return `{ pads, silk, keep }`: `chip`, `ecap`, `xfmr`, `bridge`, `ground`, `tag`, `box` |
| `post.js` | `makePost(W, H)` then `post(g, { t, dof, motes, px, py })`: key light, depth of field, motes, vignette |
| `palette.js` | `PAL`, every colour |
| `font.js` | the routed stroke font: capitals, digits, a few signs. No Korean |
| `levels.js` | boards nested in boards, for a zoom through scales |

A world is a plain object: `BOARD`, `TRACES` (give `m: measure(pts)` to a trace that carries light), `PADS`, and optionally `SILK`, `KEEP`, `VIAS`, `LABELS`. A scene is `{ t, dc, ac, glow, flashes, labels, after }`, built again each frame from `t`.

## Words

The stroke font has no Korean. Korean that must be read is drawn in `scene.after(ctx, M)` with `"Noto Sans KR"` 700 in `PAL.silk`, placed with `toScreen`, revealed left to right like a plot, and registered with `read()`. English designators and values use the stroke font through `LABELS`.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| pulse path | one trace through several parts; the light changes at each | a process, stage by stage | `dc` with a moving `head`, `flashes` on arrival |
| flow becomes current | silver enters a row of pads, amber leaves | input turned into output | `glow` in `PAL.water`, then `dc` |
| alternating to direct | rocking dashes become a steady stream after one part | something unstable made steady | `ac` before the part, `dc` after |
| step-down | the trace thins and the dashes shrink at each part | narrowing, filtering | traces of falling `w` |
| detail callout | a circle shows another place of the board, enlarged | this, compared with that | a second `board.frame` clipped to a circle in `after` |
| nested boards | a footprint is a whole board; the view goes in or pulls out | one level inside another | `levels.js` |
| timestamp tags | two silk frames print times at two stations | how long it took | `tag` from `parts.js` |
| lit grid | a field of pads lights one by one | coverage, a count | `TPADS` with `scene.lit` |

## Camera

Always straight down. Ride the head (the light on a third of the frame), rise while following until both ends are in frame, crash onto a pad, hold a macro, whip along a trace, plunge through a via. No fades and no perspective.

## Motion numbers

- A head pauses about 0.45 s in a part, then runs on with a smoothstep.
- A pad flashes on arrival: full for two frames, decays with a 0.14 s time constant to a steady 0.28.
- Zoom is interpolated in log space. A plunge through a hole takes at least 0.6 s.
- Depth of field 0.3 to 0.5 where text is read, up to 1 in a macro with no text.

## What breaks it

Traces that stand for nothing, two traces crossing on one layer, a flat pour with no vias or parts, light so wide it turns into a white bar, text in the blurred top or bottom band, the board edge in frame by accident (keep the view well inside `BOARD`).

## Fonts

`"Noto Sans KR"` 700 for Korean. The stroke font for everything else.
