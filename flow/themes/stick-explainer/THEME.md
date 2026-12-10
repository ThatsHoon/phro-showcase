# stick-explainer

Plain stick people on warm paper with one accent colour. The people are the diagram: they stand on a ground line, react to each other and hold hands, and a held hand is one continuous curve from shoulder to shoulder, so a row of people is a single line that a red run can travel through. Ported from Lemo-Opuscar `styles/stick-explainer/demo` (MIT). The demo keeps its rig in `index.html` and its general engine in `full.js`, both mixed with the film; the helpers were cut out into `engine.js`. The film's worlds, voice, subtitles, end card and sound are not here, nor the two other figure drawings the style does not use. The style's own document is `STYLE.md` beside this file: read §2 (materials), §5 (motion) and §9 (pitfalls) before drawing.

Load it as `import * as K from '/themes/stick-explainer/engine.js'`. The frame is 1920x1080 (`wide`). The engine draws on the page's canvas `#c`.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | everything below |

| Export | Use |
|---|---|
| `C`, `EN`, `KR`, `FONTS`, `LW` | Colours (`paper`, `ink`, `mute`, `tint`, `sig` the accent, `globe`), font stacks, the list for `defineFlow({ fonts })`, the ground line's weight. |
| `paper()` | The ground with its fine grain. Draw first. |
| `cam(cx, cy, z)`, `screen()`, `toScreen(x, y)`, `CAM`, `lerpZ(a, b, u)` | World camera (centre, zoom; zoom in log space), back to screen space for page text, a world point on screen. |
| `rest()`, `UP`, `idle(seed, t)` | A pose (angles: 0 down, PI/2 right), the arms-up values, breathing with a phase per person. |
| `joints(f, p)`, `figure(f, p)` | The skeleton and the even-hose drawing of one figure `f = { x, gy, S, col, fill, lws, noL, noR }`. |
| `popS(tau, w, z)`, `bell(t, a, b)` | A spring step with one overshoot (pop-in, lift); a 0-1-0 bump (anticipation). |
| `simulate(n, target, t0, t1)`, `SPR`, `rowTarget(N, s, T0, STEP)` | Damped springs chasing target poses, run once in `setup` from a pre-roll; `sim.at(t)` gives the poses. `rowTarget` is the ripple. |
| `ground(x0, x1, y, a, b)`, `node(x, y, on, pop)`, `wire(xs, y, s, T0, STEP, t)` | The system line, with the accent from `a` to `b`; a node that fills; the ripple's line with its two-way pulse. |
| `drawGroup(P, Ls, T, { alpha })` | People `P` and handshakes `Ls`: links behind, accent runs over them, then the figures. Returns `{ J, G }` (world joints, link geometry). |
| `wJ(e, T)` | World joints of one person `{ x, y, rot, S, appear, col(T), fill(T), pose(T), lws }`. |
| `alongLink(geo, u)`, `envelope(x, y, w, ang, grey)` | A point along joined arms; the one prop, greyed when dropped. |
| `text(s, x, y, o)`, `hud(t, s, x, y, o, tin, tout, dy)` | Text in the current transform (returns its box); page text that slides up and fades in. |
| `mix(a, b, t)` | Colour mix, for a head or a node turning accent. |

A link is `{ a, b, c, rel, sag(T), over }`: person `a`'s right hand takes person `b`'s left hand at time `c` (the reach starts 0.3 s before), lets go at `rel`; `sag` is how far the joined hands hang below the shoulders in figure heights (0.17 hanging, negative lifted); `over: [{ t0, t1, f0, f1, rev }]` runs the accent along the joined arms. Two people can hold hands only if their shoulders are closer than about 0.6 of their height.

## Words

Canvas text through `text()`: `"URW Gothic"` for Latin (600 for statements and numbers, small caps labels with +3 tracking), `"Noto Sans KR"` 700 for Korean. Left-aligned at a 124 px margin; the exception is a label that belongs to one figure, centred under its node. Text drawn under the camera is registered with a box from `toScreen` and `CAM.z`, only while it is inside the frame and at alpha 0.9 or more. One statement or number, one line of meaning; never text on a figure.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| join the hands | two people reach, clasp, and their arms become one curve | a deal, a hand-off, a link | one link in `drawGroup` |
| the chain | people pop up one by one and clasp, faster each time, then the accent runs end to end | a process passing through people | `appear` and `c` staggered, `over` on each link, `ground` + `node` |
| the ripple | one figure dips and jumps; a pulse runs along the line and each person reacts as it arrives; all turn to the source | a change that spreads | `simulate(rowTarget(...))`, `wire` |
| let go | a hand drops, the arm swings back, what was carried falls and greys | a broken link, a lost message | `rel` on a link, `envelope(..., true)` |
| rings | people stand on a circle, feet in, heads out, and close it; rings nest under a pull-back | compounding, orders of magnitude | `rot` per person, links around the circle, `lws: S / 380`, `cam` with `lerpZ` |
| bar chart of people | chains whose lengths are the values | counts, steps, ranking | several groups of different length |
| the whole shape | a line bends onto an arc and grows round a form until the last two hands meet | everyone, a closed loop | `rot` and positions interpolated from a row to a circle |
| lift | joined hands rise as a wave along the chain | done, together | `sag` going negative through `popS(t - t0 - 0.06 * k, 19, 0.5)` |

The starter shows the chain: three people, an envelope passed through the joined arms with the accent run, then the lift.

## Camera

Locked while rules are set up or a verdict is read; pull back when one case becomes many; push in to single one person out; a fractal pull-back for growth by a constant factor; a dive through a head or a ring to another place; a match transform (a row bending into a ring); a slow drift on data. The subject stays in the upper 85 % of the frame, text beside the figures. No wipes, no page turns.

## Motion numbers

- Pop-in: `popS` with w = 17, z = 0.45, about 20 % overshoot, the line weight growing with the figure.
- Reach starts 0.3 s before the clasp with a small pull-back first; the clasp point rebounds once (decay 6 /s); the two control points line up over 0.14 s.
- Accent run: about 0.45 s per link in the starter; the demo runs six links in 0.75 s.
- Lift: a stiff spring (w = 19 or more), each clasp 0.06 s after the last.
- Springs: hip fast (w 20 to 24), upper arm 13, forearm 9.5, head 9. Crouches no deeper than 0.02 of the height.
- Type slides up 12 to 22 px while fading in over 0.4 s.

## What breaks it

Limbs drawn as straight segments with a corner; a head that floats off the neck; clasped hands drawn as two arms meeting at an angle; a second accent colour or the accent used as decoration; faces, hands, props on heads; hands resting on the body; header bars, centred stacks of text; more than one idea on screen; line weight left on the square-root rule under a long pull-back, where crowds vanish; people too far apart to reach each other.

## Fonts

`"URW Gothic"` (a geometric sans, in place of the demo's Jost) for Latin and numerals; `"Noto Sans KR"` / `"Noto Sans CJK KR"` for Korean.
