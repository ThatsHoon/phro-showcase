# Mid-century Cartoon

A 1950s classroom film that shows how to do something. Flat printed colour sits a few pixels off a thin, broken ink line and re-registers twelve times a second, so the picture shimmers like hand-painted cels. A presenter's body is a held drawing; only arms, hands, eyes and mouth move. A room is one colour plane, a darker floor band and a horizon line with gaps. Steps are numbered medallions, close-ups are round call-outs, and the payoff is a sunburst. Full style rules: [STYLE.md](STYLE.md).

A flow imports from `/themes/midcentury-toon/toon.js`, `chars.js`, `icons.js` and `parts.js`. Call `setClock(t)` once per frame before drawing and `paperFinish(g, W, H)` last. Everything draws in the current canvas transform, in frame pixels (1920x1080 in `wide`).

## Engine

| File | What it gives |
|---|---|
| `toon.js` | The style, copied from the demo (fonts changed only). `PAL`, `FONT`, `setClock`, `REG` (the register offset), `shape(ctx, pts, { fill, line, grain, breaks, shade, seed })` for any shape as an off-register fill plus a broken ink line, `ink` (a pressure ribbon, `upto` draws it on), `plane` (lineless ground), `text` (two-plate lettering: `fill` over an offset `plate`), `measure`, `fit`, `arrow` (the manual's curved arrow: `u` draws it on, `bob` bounces it, `dashedShaft`), `dashed`, ornaments `star`, `sparkle`, `rays`, `atom`, `boomerang`, `kidney`, point builders `ellipse`, `rect`, `rrect`, `spline`, `starPts`, `xform`, `move`, eases `back`, `eo`, `eio`, `ss`, `seg`, `twos`, and `textures`, `paperFinish`. |
| `chars.js` | The presenter and the four-finger glove. `drawOwner(ctx, pose, t)` with `pose = { x, y, s, dir, view ('q', 'front', 'side', 'back'), face ('neutral', 'happy', 'wow', 'focus', 'wink'), armF / armB { a1, a2 }, handF / handB ('open', 'flat', 'point', 'grip'), kneel, blink, look, prop { kind: 'phone' or 'cable' } }`; feet at `(x, y)`, about 560 units tall. `drawHand(ctx, x, y, angle, kind, side, scale)`, `armJoints`, `toScreen`. The demo's product and dock are left out. |
| `icons.js` | `icon(ctx, name, cx, cy, size, { main, light, dark })`: dock, phone, start, cable, wifi, plug, water, beans, cup, filter, box, clock, check, leaf, key, bulb, spark, gear. Unchanged. |
| `parts.js` | Cut out of the demo's film file. `cam(ctx, { cx, cy, z, r })`, `w2s`, `pop(t, t0, d)` (the back-ease pop-in), `ground(ctx, col, floorY)`, `medallion(ctx, x, y, r, k, { n, fill, icon })`, `label(ctx, read, id, str, x, y, k, { px, plate, align })` (two-plate text that reports itself to the check once landed), `tag` (detail card), `callout` (round detail view with a dashed leader), `stepHeader`, `iris`, `wipe`, `tint`, `shade`, `mix`. |

## Words

Titles and step names are heavy letters in ink over an offset colour plate (`label` or `text` with `plate`). Body and detail text is a geometric sans, 36 to 40 px, on a paper tag with a star bullet. A numeral lives in an ink disc or fills a medallion. Data lands on the picture next to what it explains, on the action beat; it is never a slide of text. One clause per card. The demo's caption card for narration is not part of a flow.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| `hand is the step` | The presenter's body holds still; one hand pulls back, acts fast, recoils, on a beat | This one action is the step | `drawOwner` with arm angles changed on `twos`, one in-between; `drawHand` for a close-up |
| `numbered medallion` | A numbered colour disc on a white starburst stamps onto the subject | First this, then that; hierarchy | `medallion` with `pop`, `arrow` with `dashedShaft` between two of them |
| `iris through the number` | The medallion's circle opens until the next scene fills the frame | The number is the door to the step | `iris` with r from the medallion's radius to 1250 |
| `round call-out` | A circle with a dashed leader shows the hands or a small part close up; the step's data lands in it | Context and detail at once | `callout`, `tag` |
| `off-register card` | A list, a rule or a screen as flat colour slipping off its line | Hand-made, friendly information | `shape`, `label`, `REG` |
| `function into ornament` | A real route or schedule draws itself region by region and, whole, reads as a 1950s textile | The job done, seen from above | `ink` with `upto`, `dashed`, `sparkle`, `kidney`, `boomerang` |
| `colour-block wipe` | The next card slides in as a colour block behind an ink edge | Turning the manual's page | `wipe` |
| `split frame` | Two colour blocks side by side, the same thing done right and wrong | Do and don't, before and after | two `plane`s, `shape`, one `label` each |
| `sunburst payoff` | Rays and sparkles open behind the finished thing | Done, and it worked | `rays`, `sparkle`, `star` |

The starter shows `numbered medallion` with `hand is the step` (the pointing arm changes pose once per step) and ends on `sunburst payoff`.

## Camera

The camera is a stand, never handheld: a slow push of a few percent to collect the eye, an iris through a medallion or a round object, a round call-out instead of a zoom (zooming the world thickens the ink), a tilt that follows a pointing finger, a pull-back with a counter-rotation from one detail to a plan, a colour-block wipe, a split frame, an iris-out onto one object, and a dead-still hold for the frame to screenshot. No dissolves. Key subjects are at least a third of the frame height.

## Motion numbers

- Poses, hand shapes and the register jitter change on twos (12 a second); camera, iris, arrows and rays move every frame.
- Register offset (6, 4) px, re-rolled within 1.6 px.
- Ink 3 to 5 px, width breathing by up to 40 %, 12 to 25 % of it broken; characters about 4 px.
- A hand action: anticipation, the action in 0.15 to 0.25 s eased out, a recoil; it lands on a beat.
- Pop-ins (medallions, tags, labels) about 0.25 s with a strong overshoot; an iris about 0.4 s; a colour-block wipe 0.2 to 0.3 s.
- A pose change takes one in-between. The demo runs at 132 BPM; the starter uses a 0.5 s beat.
- A wall is the ground colour tinted 45 % to white, a floor is it shaded 16 % to ink.

## What breaks it

Gradients inside a shape, soft shadows, glow; pure or neon colours; a drawn room with furniture and perspective; a body that sways or bounces while the hand acts; a closed, even outline; the product on its own colour or the presenter on her own accent; zooming the world instead of opening a call-out; dissolves; a paragraph of text; a route that crosses itself or ignores what stands in its way.

## Fonts

`FONT` in `toon.js`: `FONT.ko` is `"Noto Sans KR"` (900 for titles and step names, 500 for details), `FONT.slab` is `"URW Bookman"` 600 for numerals and Latin titles, `FONT.sans` is `"URW Gothic"` for Latin body text, `FONT.script` is `"Z003"` for a Latin kicker. The demo's Oleo Script, Alfa Slab One and Jost are not installed; there is no Korean script or slab face, so Korean titles are the heavy gothic with a colour plate.
