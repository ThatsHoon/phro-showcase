# pictogram-motion

A broadcast identity made of three things: a square grid of discs, half-discs and small patterned cells in five tones of one hue, whose rows slide past each other; flat pictograms built from round-capped bars, discs and rings; and very large type that rises out of a mask. Everything lands on a beat. Ported from Lemo-Opuscar `styles/pictogram-motion/demo` (MIT): `engine.js` is the demo's engine turned into a module, `card.js` holds the card helpers cut out of the film file. The film's shots, bus, shelf, voice, captions and score are not here. The style's own document is `STYLE.md` beside this file: read §2 (pattern and pictogram model), §3 (colour) and §5 (motion) before drawing.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `G`: easings `G.E.{o3,io3,oExp,ioExp,oBack,...}`, `G.inv(a, b, x)` for every timing, `G.rng`, `G.mix`, `G.rgba`; the palette `G.PAL[navy|teal|sky|coral|yellow|ink]` (`t[0..4]`, `fg`, `far`), `G.CREAM`, `G.INK`, `G.UMB`; `G.pattern(hue, seed, { spread, density, set })` and `G.drawPattern(ctx, pat, offs)` with a per-row offset; `G.motif`; primitives `G.disc`, `G.seg`, `G.ring`, `G.poly`, `G.rrect`, `G.hair`; pictograms `G.umbrella`, `G.drop`, `G.cloud`, `G.sunIcon`, `G.moon`, `G.bolt`, `G.foot`, `G.item`; type `G.F.{en,zh,mono}`, `G.maskText`, `G.typeText`; `G.CELL` (180) |
| `card.js` | `rowDrift(t, seed)` rows drifting in alternating directions; `stageDisc` the hero's disc with one light sweep; `title(ctx, read, id, ...)` a masked title that registers itself; `chip` a mono tag; `hud(ctx, fg, { left, right, n, cur })` corner text and the tick bar; `composite(ctx, type, p, A, B)` grid transitions `rows`, `cols`, `slide`, `split`, `quarter`, `flip` between two canvases; pictograms `tray`, `gear`, `check` |

A new pictogram is a function of `(ctx, x, y, size, colour)` made only of `G.seg`, `G.disc`, `G.ring` and `G.poly`, in at most two tones.

## Words

The title is the big line: Korean in `G.F.zh(900, px)`, 150 px or more, in the hue's `fg`, entered with `title()` so it is registered once it has landed. A second line in Latin capitals sits under it, small mono text (index `02 / 03`, HUD) is texture and is not registered. Text has its own column or band; a pictogram never crosses it.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| one card, one item | a pictogram on its stage disc, a huge title, an index | this is item k of N | `stageDisc`, `title`, `hud` |
| chapter is colour | each family of cards takes one hue of the set | where we are | `G.PAL`, `G.pattern(hue, ...)` |
| one verb | the pictogram does a single action that lands on a beat | what this item does | a pose function of `t`, `G.E.oExp`, one `oBack` |
| pace ladder | cards at half length, dropping in as columns | sub-steps, a quick run | columns clipped and translated, or `composite('cols')` |
| long take | stations one screen apart, a one-screen whip per beat | a route, steps in order | one world x offset with `G.E.ioExp` |
| count-up slam | a large number rolls to its value on a bar | how many | `G.maskText` on a number from `t` |
| icon wall | all pictograms return as a grid and turn one colour | the whole set | a loop over cells, colour sweep by row |
| split along a grid line | two halves, each its own hue | before and after, versus | two clips, `composite('split')` |
| rows stop | the drifting rows halt one after another | the end | `offs(row)` with a clamped time per row |

## Camera

Locked and flat most of the time. When it moves it moves along the grid: a lateral whip of one screen, a scroll by rows, a push into one motif cell, a pull back to a wall of tiles. Changes of picture are grid transitions (sliding rows, dropping columns, quarter-discs, tile flip). No dissolve, no perspective, no shake.

## Motion numbers

- One tempo: 120 BPM, beat 0.5 s. Every card starts on a beat and every landing is on a beat or an eighth.
- Entrances use an exponential ease-out, whips and wipes an exponential in-out over about 0.3 s. One back ease per flow.
- Title rises in about 0.4 to 0.5 s, the second line 0.08 s later; the mono index types on in 0.3 s.
- Rows drift about 26 to 30 px/s in alternating directions and jump a quarter cell (45 px) on beats.
- Under type the pattern runs at `spread` near 0.4; on a chapter card at 1.

## What breaks it

Outlines, gradients (other than the one sweep), faces or expressions on a figure, a pictogram that does not read at 60 px, cream type on a light hue (sky and yellow take dark type), a pictogram over the title, a move that lands off the beat, a pattern that stands still, more than one warm accent.

## Fonts

`"Noto Sans KR"` 900 (falls back to `"Noto Sans CJK KR"`) for Korean titles, `"Liberation Sans"` 700 for Latin, `"DejaVu Sans Mono"` 700 for the HUD. The demo's Inter Tight, Noto Sans SC and DM Mono are not shipped.
