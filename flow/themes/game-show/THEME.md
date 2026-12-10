# game-show

A rhythm-game variety show in flat vector. Toy-like contestants with one heavy ink outline stand on a candy-coloured set of stripes, dots or a sunburst; everything that happens lands on a beat of one fixed tempo, and a round ends with a big outlined word. Ported from Lemo-Opuscar `styles/game-show/demo` (MIT). The demo builds SVG nodes once per scene and updates their attributes; here the helpers were cut out of `frame_head.html`, `main_v1.js` and `main_b.js` into one module that redraws on the canvas from `t` alone. The film's rounds, named cast, props, sound events, score and voices are not here. The style's own document is `STYLE.md` beside this file: read §1, §3 (one set, one hue) and §5 before drawing.

Load it as `import * as G from '/themes/game-show/engine.js'`.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | Everything below |

| Export | Use |
|---|---|
| `K`, `SETS`, `OW` | Ink, white, cream and the candy hues; set triples `[ground, pattern, floor]` (`tangerine`, `teal`, `purple`, `sky`, `pink`, `navy`); the 8 px outline |
| `BPM`, `B`, `BARL`, `at(bar, beat)`, `frac(t)` | The grid: 150 BPM, a beat is 0.4 s. Every time in a flow is an `at(...)` |
| `hopY(t, h)`, `beatSq(t)`, `hitSq(t, t0, amt)`, `dropY(t, t0, y, h, d)`, `heyAt(times, t)`, `near` | Idle hop, the small squash on each beat, the wobble after a hit, a drop that lands exactly at `t0`, the half-beat shout window |
| `E`, `pop(t, t0, d)` | Eases (`out`, `in`, `io`, `back`); anything appearing pops with `back` |
| `punchZoom(t, punches)`, `stage(g, z, fn)`, `flash(g, t, cuts)` | The beat punch of the whole frame and the 0.08 s white flash on a cut |
| `stripes`, `dots`, `rays`, `floor(g, y, col)` | Sets: scrolling diagonal stripes, offset polka dots, a turning sunburst; the floor band with its ink line |
| `inked(g, path, fill, w)`, `sticker(g, x, y, w, h, r, fill, { off })` | Fill plus ink outline; a plate with a hard offset shadow |
| `gtext(g, s, x, y, size, o, read, id)`, `measure`, `font`, `ROUND`, `SANS` | Telop text: fill over an ink stroke of 14 % of the size |
| `bean(g, x, y, s, o, pose)` | A contestant: `color`, `belly`, `antenna` or `top` (`bolt`, `moon`, `cloud`, `sprout`, `q`, `star`), `name` tag; pose `hey`, `open`, `sq`, `lean`, `face`, `blink`. Returns the name tag's box for `read()` |
| `crowd(g, t, y, n, cols)` | A row of small contestants hopping on the off-beat |
| `burst(g, x, y, t, t0, col, size)` | The hit: star, white ring, speed lines, 0.3 s |
| `judge(g, read, id, word, x, y, t, t0, o)` | The judgement word popping at an angle; `dur: Infinity` keeps it |
| `banner(g, read, id, t, t0, t1, { tag, name, sub, col })` | The tilted corner sticker sliding in from the left |
| `card(g, read, id, t, t0, t1, { num, name, sub, col, icon })` | The round card flying across a full-bleed set |

## Words

The telops are the words: name tags, the banner, the card and the judgement word. Korean is `"Noto Sans KR"` 900, white or yellow with an ink stroke; Latin and numbers are the rounded face. `judge`, `banner`, `card` and `gtext` report to the check when given `read` and an id; `bean` returns its tag box to pass to `read()`. Keep a plate to about 12 Korean characters.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| crowd drop | contestants fall from the sky and land one per beat, each with a burst and a squash | these are the parts, in order | `dropY`, `hitSq`, `burst`, `bean` with a `name` |
| judgement word | on the last hit everyone shouts and a big word pops at an angle | done, and how well | `judge`, `heyAt`, a 0.045 punch, `flash` |
| round card | a cream card with a number tag flies in for one bar over scrolling stripes | a new step begins | `card`, `stripes` with `shift` |
| call and response | one side does a pattern, the other answers on the next beats; the pattern speeds up | a request and its answer | two `bean`s, `heyAt` on alternating beats, `burst` |
| stats as game UI | a counter, a bar or a price tag grows one notch per beat | a number being reached | `sticker`, `gtext`, `hitSq` on each notch |
| remix board | each item gets centre stage, then shrinks into a slot along the bottom; all slots bounce at the end | a recap, a list | `stage`-like scale per item, `hopY` |
| report card | a typed recap on a cream card with a stamp | the summary, the grade | `sticker`, `gtext` revealed by fractions of a beat, `pop` |
| split stage | two halves with two sets answer each other | a rivalry, before and after | two clipped `stripes`/`dots` sets |

## Camera

A locked, frontal, symmetrical stage. The only movement of the frame is the beat punch: 0.008 for a tick, 0.02 for a hit, 0.03 to 0.05 for a slam, each decaying in 0.16 s, sum under 0.06. A new set arrives by a hard cut on a bar line with the white flash. No pans, dissolves or perspective.

## Motion numbers

- 150 BPM: beat 0.4 s, bar 1.6 s. Events sit on beats or halves.
- Hop 8 to 30 px, one parabola per beat; neighbours half a beat apart.
- Hit squash: 30 rad/s, gone in 0.35 s, amount 0.2 to 0.3. Beat squash 0.06 to 0.1.
- Drops fall 500 to 900 px in 0.28 to 0.3 s with ease-in and land on the beat.
- Pops 0.25 to 0.35 s with back ease; exits ease-in over 0.2 s. Burst 0.3 s. Shout pose 0.24 s to half a beat.
- Stripes scroll about 120 px/s.

## What breaks it

A gradient, blur, soft shadow or texture; a thin or missing outline; anything fading in slowly; an event off the grid; a contestant in the hue of its set; two neighbouring sets of one hue; text without its ink stroke on a pattern; a moving camera; real product logos or names as characters.

## Fonts

`"Quicksand"` 700 (standing in for the demo's Fredoka) for Latin and numbers, `"Noto Sans KR"` 900 for Korean and for the judgement word when it is Korean.
