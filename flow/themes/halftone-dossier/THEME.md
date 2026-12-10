# halftone-dossier

An old printed case file on warm cream paper. Tone is never a gradient: it is halftone dots in a few flat inks, overprinted so they multiply, crowding the edges when things get tense and blooming outward when they resolve. Headlines are a black serif that pops in glyph by glyph with a misregistered pink shadow, a navy caption bar carries one line with its keyword in yellow, a case number and a chapter chip sit in the corner, and every verdict is a red rubber stamp that slams with a shake. Ported from Lemo-Opuscar `styles/halftone-dossier/demo/index.html` (MIT). The demo drew an SVG scene graph; its helpers were rewritten in `engine.js` to draw on the flow's 2D canvas from `t`. The film's scenes, the cat rig, the score and its web fonts are not here. The style's own document is `STYLE.md` beside this file.

## Engine

| File | What it gives |
|---|---|
| `engine.js` | `C` palette (paper, navy, blue, pink, yellow, cream, red, night), `F` font roles, `FONTS` to preload, `seg`, `lerp`, `E` (out, in, io, back), `pop(t, t0, d)`, seeded `rng` |
| | `halftone(g, { step, angle, color, f, maxK })` with density fields `radial`, `edge`, `ramp`; `plate(o)` bakes a static layer. Draw a second layer with `globalCompositeOperation = 'multiply'` to overprint |
| | `paper()` once in setup; `finish(g, sheet, t)` last in draw: the paper multiplied over everything, then dust specks reseeded every two frames |
| | `chars(g, read, id, str, t, t0, { x, y, size, shadow })`: per-glyph pop with squash and the misregistration shadow; `text(...)` for plain lines |
| | `caption(g, read, id, parts, t, t0)`: the navy pill with its pink offset shadow, keyword parts in a highlight ink |
| | `stamp(str)` once, `slam(g, read, id, s, t, t0, x, y, rot)`: 2.6× to 1× in 0.09 s, damped bounce, rough mottled ink |
| | `numeral(g, str, x, y, size)`: a giant flat numeral overprinted with dots clipped to the glyph |
| | `hud(g, read, t, { caseNo, section, title, date })`: case number, chip, blinking REC dot and date |
| | `camera(g, t, shakes, { groove })`, `flash(g, t, t0, d, peak)`, `wipe(g, t, tc, color)`, `squash(t, t0)`, `outline(g, path, fill)` |

The stamp's rough edge is a speckle mask (destination-out) baked once, in place of the demo's SVG turbulence filter. Line boil on characters is not ported: the starter has no character, and a canvas displacement per frame was not worth its cost here. Draw props as flat fills with `outline`.

## Words

Headlines in `"Noto Serif CJK KR"` 900, 100 to 230 px, top-left, with the pink shadow. Captions, chips and stamps in `"Noto Sans CJK KR"` 900. Case numbers, file names and dates in `"Ubuntu Sans Mono"` 800 (English, decoration). Keep a stamp to one or two Korean words, a caption to one line of 14 characters at most.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| the stamp | a red bordered word slams onto the exhibit, shake 22 px, flash at half strength | the verdict, approved or rejected | `stamp`, `slam`, `camera` shakes, `flash` |
| the accusation frame | a headline names the case, the chip reads the count | this is the matter under review | `chars`, `hud` |
| numbered exhibits | a giant halftone numeral bleeds off the edge behind the beat | the nth item of a list | `numeral` |
| evidence ticked | an exhibit card pinned in place, its lines ticked one by one with a pop | checking, item by item | `outline`, `pop` |
| dot density = emotion | dots crowd the edges while it is tense, a radial bloom opens on the release | pressure and relief | `halftone` with `edge` and `radial` fields that change with `t` |
| the mugshot | a frontal subject before a height chart, a name plate, two flashes | introducing the subject | `halftone`, `outline`, `flash` peak 0.95 |
| redaction | black bars print over lines and lift one by one | what was hidden, now shown | navy `roundRect`s with `pop` |
| dot wipe | a grid of dots grows to cover the page and shrinks back on the cut | next file | `wipe` |

## Camera

A flat frontal page. Locked with a 0.6% beat pulse in groove passages, a slow push-in for scrutiny, a shake with quadratic decay on every impact, a capped flash for a revelation, a pan across a pinned board, a snap zoom into dots. Cuts are dot wipes or hard cuts; never dissolves.

## Motion numbers

- Everything enters with a back ease (overshoot 1.9) over 0.3 to 0.45 s, rising from below or scaling from zero. Nothing fades in.
- Glyphs drop 60 px and squash in, stagger 0.05 to 0.08 s.
- Stamp: 0.09 s from 2.6× (ease in), then a 5% bounce decaying at 9/s; ink at 93%; shake 14 to 26 px over 0.3 to 0.45 s.
- Caption bar pops 0.4 s about a second after the headline and stays to the end of the beat.
- Dot wipe 0.44 s on an 80 px grid; dots 20 to 26 px apart, radius up to 0.6 to 0.72 of the step.
- Flash capped at 0.5 on a hit, 0.95 for a photograph.

## What breaks it

A gradient anywhere, more than five inks, dots under 14 px apart (moiré), text faded in instead of popped, a stamp without a shake, a full white flash, several ideas on one card, a frame without paper, dots or a stamp-like mark.

## Fonts

`"Noto Serif CJK KR"` 900 for headlines, `"Noto Sans CJK KR"` 900 for captions, chips, stamps and numerals (no fat rounded display face is installed), `"Ubuntu Sans Mono"` 800 for case data.
