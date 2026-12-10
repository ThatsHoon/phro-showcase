# caption-news

Social-video news made to be understood with the sound off. The caption is the lead: one huge line, slammed in two or three chunks, with a single keyword on a honey-yellow block and a small second line under it. Numbers roll to their value in fixed-width digits and never appear without a source tag. Data sits on a dark ruled ledger sheet with a red double margin. Ported from Lemo-Opuscar `styles/caption-news/demo/main.js` (MIT). In the original most shots are real footage under the caption; a theme carries no footage, so this port keeps the caption system and the ledger data card, and a flow that has its own captured screen or still can put it under the caption with `plate`. The style's own document is `STYLE.md` beside this file: read §2 (the zones of the frame), §4 (the caption card) and §5 (colour meaning) before drawing.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `C` colours, `F` families, `FONTS` (pass to `defineFlow`), `CAP` caption layout, `GRADE`; grounds: `ground`, `ledger` (ruled sheet, whole frame or a box), `plate` (a picture of the flow's own, graded); `veil`, `shade`, `topShade`, `flash`, `camPush`; words: `capCard` (the caption), `block` (a word on a block that wipes in), `lowerThird`, `bug`, `sourceTag`, `credit`, `text`, `tw`; numbers: `num` (fixed-width digits), `counter` (rolls and turns colour on arrival), `fmt`; marks: `slam`, `bar`, `ping`, `lit`, `divider`, `brackets`, `timecode` |

Every helper takes the canvas context first. Load it as `import * as N from '/themes/caption-news/engine.js'`. The draw order of a shot is: ground or picture, graphics inside `g.save(); N.camPush(...)`, `g.restore()`, `veil`, then `bug`, `sourceTag`, `capCard` on top in frame pixels.

## Words

`capCard(g, read, { a, text, sub }, t)` draws the caption and reports it once its last chunk has landed. `text` is one line: `|` splits it into chunks, `{...}` marks the one keyword. Keep it to 14 Korean characters; if it would wrap, make two captions. `sub` is the small line (Latin or Korean). Labels inside a graphic go through `block` (register the box it returns the width of with `read`) or `lowerThird`. The bug, the source tag and the credit are texture, set small, and are not registered. Colour carries meaning: honey is the point, red is the loss, ivory is everything else, grey is labels and units.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| chunk slam | the sentence hits in two or three pieces, a yellow block wiping in behind one word | this is the line; this word is the point | `capCard` |
| hook number | a kicker, then a giant figure on a yellow block rolling to its value in under half a second | the one number of the story | `slam`, a filled rect, `counter` |
| lit grid | three panels rise one after another; each lights on its beat | three ways, three causes, three steps | boxed `ledger` or `plate`, `block`, `lit` |
| ledger split | two columns either side of a yellow divider, two counters racing, the difference stamped after | this against that | `divider`, `block`, `counter`, `slam` |
| proportion by darkness | a yellow line sweeps to the percentage; what it passed goes grey and dark | this share of the whole | `plate` twice with a clip, a yellow rect |
| the long bar | one bar grows slowly in honey, the rest quickly in grey | one cause dwarfs the others | `ledger`, `bar`, `num` |
| key point | a line draws segment by segment; one dot gets a ring and a block label | the moment that matters | canvas path, `ping`, `block` |
| freeze and question | the picture stops, a white flash, brackets close on the subject, a timecode chip | wait: look at this | `plate`, `flash`, `brackets`, `timecode` |
| source arrives | a tag slides in under the bug as the figure appears | where the number comes from | `sourceTag` |

## Camera

Hard cuts on a half-beat grid (multiples of 0.5 s). Inside a shot only a slow push: 2.5 to 3% over the shot on a data card (`camPush`), up to 5% on a picture. One punch-in of 0.3 s to about 1.25 on the culprit. A card arrives by sliding in from the right in 0.18 s with speed streaks. No dissolves, no page turns, no 3D.

## Motion numbers

- A chunk slams from 130% to 100% in 0.13 s with one overshoot, opaque after 0.04 s; chunks follow 0.12 s apart; the keyword block wipes in 0.12 s.
- The small line fades and rises 10 px in 0.18 s, 0.1 s after the first chunk.
- A counter rolls with ease-out (0.45 s for a hook, up to 1.5 s for a race) and turns its colour when it lands.
- Panels rise 0.1 s apart over 0.28 s; a lit border is brightest on the hit and settles in 0.3 s.
- The source tag and a lower third slide in over 0.2 s. A flash lasts 0.1 to 0.14 s.
- Start a shot's arrival 0.1 to 0.15 s before its cut so its first frame already has picture. Nothing is flat for more than a second.

## What breaks it

A caption on two lines. Two keywords in one caption. A figure with no source tag. Centred titles, bullet lists, a dashboard of several charts. Honey used for decoration instead of the point. Dissolves and bouncy interface easing. Text stretched from a picture instead of set in type. Small type as the main line.

## Fonts

`"Noto Sans KR"` 900 for captions, blocks and numbers, 500 for tags and credits. `"Liberation Sans"` for the second line and Latin labels. The original's condensed Latin face is not installed; digits are set in the Korean face at weight 900.
