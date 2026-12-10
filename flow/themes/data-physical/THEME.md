# data-physical

Numbers built as objects. One plate is one stated quantity; plates are stacked to exact count on a round wooden base and photographed like a product: a warm low key light with long shadows, cool rims, shallow focus. Data grows by plates being placed, the camera reads a figure at the edge of a stack and then pulls back until the chart is a thing on a table. Ported from Lemo-Opuscar `styles/data-physical/demo` (MIT): the set, the landing schedule and the reading kit are cut out of the film into `engine.js`; the film's energy data, spiral layout, timeline, voice and end card are not here. The style's own document is `STYLE.md` beside this file: read §1 (the unit is an object, every number has a source), §4 (readings) and §6 (camera) before drawing. The picture is WebGL (three.js) printed into the flow's canvas; readings are drawn on the canvas.

Two things the film loaded from files are made in code, because the files are not in the library clone: the studio HDRI (three's `RoomEnvironment` stands in, for reflections only) and the walnut veneer photo texture (a drawn grain). The look is close to the film's poster but flatter in the wood.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `makeStage(w, h, { frame, ao })` → `{ scene, camera, post, look(pos, target, focus, aper), proj(v), render() }`; `cyl(az, r, y)`; `buildSet(stage, { R, inlay, shadow })`: lights, sweep, base with its inlaid marks, `materials` (`alu`, `acrylic`, `brass`); `makeStacks(stage, set, stacks, { every })` → `update(t)`, `landed(stack, t)`, `top(stack, t)`, `corner(stack, k, u, v)`; `makePuck(stage, set, { r, x, z, engrave })` → `update(t, land, yaw)`, `top`; on the 2D canvas `reading`, `verdict`, `bracket`, `source`, `text`, `plate`, `line`, `dot`, `swatch`; colours `BG`, `INK`, `INK2`, `ACC`; sizes `DISC_H`, `TH`, `SW`, `SD` |
| `post.js` | `makePost`: MSAA scene, optional ambient occlusion, physical depth of field, bloom, vignette. The library's `core/three/post.js`, unchanged |

A stack is `{ x, z, a, n, mat, cascade: { at, len, n }, feed: { at, step, fall } }`: the first plates assemble bottom to top (or are already there when `at` is negative), the rest are fed one by one. Every tenth plate is brass in every stack. A plate's place depends on `t` alone.

Software rendering: the starter draws WebGL at half size, without ambient occlusion, with a 2048 shadow map, and keeps each rendered picture by its time.

## Words

The rule is said once ("1장 = 1건"). A reading is a dot on the object, a leader, a swatch of the material, the category, then the value, on a pale plate (`reading`); it is pinned through `stage.proj` and clamped to a safe box. A counter shows the plates landed and registers its landing value only. One verdict per screen, upper-left, in the one accent, with a rule that grows (`verdict`). The source line sits small in a corner the whole time (`source`): where the figures come from, or that they are an example. Ink is near-black; nothing glows.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| the feed | new plates arrive one by one onto the level already there, each placed with an unwinding turn | this period's increase; work coming in | `feed` in a stack, a counter on `landed` |
| crane with the top | the camera rises as the stack rises | accumulation | camera keys following `top(stack, t)` |
| unit close-up | the side of a stack fills the frame; a bracket clamps one plate | one piece is this much | `bracket` on `corner` points, shallow focus |
| the last object | one brass puck falls, bounces once, its shadow tightens; the final figure is engraved on it | a total, a result, a target met | `makePuck`, `update(t, land)` |
| chart to installation | pull back to a near top view: stacks and inlaid marks become one object | the whole; a summary | camera keys, the `inlay` callback |
| paired climb | two stacks of two materials built side by side, held still together | A against B; a crossover | two stacks, `alu` and `acrylic`, two readings in one column |
| cascade | a whole stack assembles bottom to top in under a second | a level that was already known | `cascade` in a stack |
| orbit of the base | a slow turn round the finished table piece | a breath, a title | `cyl` camera keys |

## Camera

One continuous take inside one set: no cuts. Macro along a stack's edge with shallow focus; a low track along several stacks; a locked three-quarter frame for a comparison (creeping 2 to 5 %); a crane rising with a top; a pull-back to near top view; a slow orbit. The camera never stops completely. The subject fills at least a third of the frame height at the key moment; readings sit over empty background.

## Motion numbers

- Cascade: a stack assembles in 0.5 to 1 s, each plate dropping 0.12 with an ease-out over 0.11 s, landing times following `(k/n)^0.85`.
- Feed: 8 to 16 plates a second; each takes 0.3 to 0.4 s, quintic ease-out, from 1.0 above, with a yaw of 0.35 to 0.6 rad that unwinds.
- The puck falls for 0.5 s from 2.6 above with gravity, then one bounce of 0.012 that dies in about 0.3 s.
- Plate jitter ±3.5 mm, yaw ±0.008 rad, value ±7 %.
- Readings fade in with a 16 px rise and draw their leader; they leave by fading. A verdict comes only after the readings it judges are still.
- Aperture 18 to 28 close, 6 to 10 wide (the film's units).

## What breaks it

Invented or rounded-up numbers, or no source line. A stack that scales or morphs in place of plates arriving. A counter that rolls by time. Two materials too alike to tell apart at thumbnail size. Colour coding by paint, rainbow palettes, glow, outlines, a dark stage. A second accent. Readings over the subject. Icons or characters on the base.

## Fonts

`"Noto Sans KR"`: 300 for values, 500 for labels and verdicts, 400 for the source line. The film used Inter, Noto Sans SC and JetBrains Mono, which are not installed.
