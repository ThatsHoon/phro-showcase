# isometric-picture-book

One real place drawn in true isometric with flat paper colours, running off every edge of the frame. Small faceless people seen from behind do the thing in order, serif words lie painted on the floor and land one character at a time, and whatever hides the action is cut low or lifts off like a paper flap. Ported from Lemo-Opuscar `styles/isometric-picture-book/demo` (MIT): `engine.js` is unchanged, `kit.js` has other font families and no subtitle bars; the demo's aircraft, gate, film, voice and motion-check tool are not here. The style's own document is `STYLE.md` beside this file: read §2 (how solids and people are sorted), §9 (what a raised object hides) and §10 (the kit) before drawing.

## Engine

| File | What it gives |
|---|---|
| `kit.js` | Import everything from here. `iso` (one shared scene: set `iso.g = g` and `iso.cam = { x, y, z, k }` each frame, `k` is pixels per metre); `C` palette, `TOPS`, `LEGS`, `tri(colour)` warm three-tone shading; `onPlane`, `quad`, `rect`, `fillPoly`, `tracePath` for markings on the floor and on walls; `facet` for any flat polygon in metres (lids, curved bodies); `phraseLayout`, `floorType`, `phraseBox`, `phraseWorld` for words on the floor; `drawPerson`, `drawSeated`, `caseBox` for people; easing `ss`, `eo`, `eio`, `ei`, `seg`, `lerp`, colour `mix`, `hex`, `css` |
| `engine.js` | The `Iso` class behind `iso`: queued solids `box`, `prism`, `cyl`, `cone`, `roof`, `flat`, `line3`, `bill` (a billboard in metres anchored at a floor point), drawn back to front by `iso.flush()`; `*Now` versions draw at once; `iso.add(depth, fn, layer)` puts any drawing into the sort; `iso.P(x, y, z)` world to screen |

World units are metres: x runs down-right on screen, y down-left, z up. Things nearer the viewer have a larger x + y + z. Solids sort by the centre of their box and people by their feet, so give a solid `bias: -(z + h / 2)` to sort it by its footprint, or `layer: 0` when nobody ever stands behind it. Always pass `tri(colour)` from `kit.js`, not a bare hex string (the engine's own shading goes violet).

## Words

Floor type is a canvas font laid on the ground plane, so Korean works as it is: `phraseLayout({ x, y, z, t0, t1, lines: [[[text, kind]]] })` once in `setup`, then `floorType(g, t, P, L)` every frame. Kinds: `B` big ink (1.5 m), `A` big accent, `s` small (0.82 m), `n` / `na` / `ns` numerals and `e` / `en` Latin in the Latin serif. The baseline lies along x = `P.x` and reads from `P.y` toward smaller y (up and to the right); glyphs fill `P.x - size` to `P.x`. Register a phrase with `read()` and the box from `phraseBox(P, L)` once its last character has landed (`L.at(-1).tc + 0.3`). One word or number per beat, on clear ground on the camera side of anything raised.

## Moves

| Move | The picture | What it says | Built with |
|---|---|---|---|
| floor type | the key word lands on the ground beside the action, character by character | this is the step, the rule | `phraseLayout`, `floorType` |
| lid off | a roof flips open on its far hinge, paper side up, and glides away while the view opens | what happens inside | `facet` quads turned about the hinge and queued with `iso.add`; near walls cut low |
| order arrows | a flat accent arrow grows on the floor ahead of the walkers | who goes where, in which order | `fillPoly(quad(rect(...)))` with a moving tip |
| domino stand-up | a group leaves its places one by one from the near end into a lane | released in order | `iso.bill` + `drawPerson`, each person 0.06 to 0.14 s after the last |
| weave fill | seats fill in a pattern until the room is an even four-colour grid | done, complete, capacity | seat boxes with a footprint `bias`, `drawSeated`, `TOPS` |
| order lighting | places light one by one in the order they will be used, before anyone moves | the plan | seat `tri()` mixed toward `C.accent` per place |
| bars on the ground | two amounts painted as strips on the floor in proportion | a comparison | `fillPoly` strips, `tracePath` for a dashed bracket |
| people as the sample | people stand on the ground in the shape of the thing counted | how many | a generated grid of `iso.bill` people |
| stand here | an accent outline or a lit stretch of floor marks the spot that matters | this place | `tracePath` over `quad(rect(...))` |

The starter shows `lid off` with `floor type`, `order arrows` and a `weave fill` at the end: one lane through a counter, a booth and six seats, eighteen people each moving one stop.

## Camera

The angle never changes. The camera only translates and zooms (`iso.cam`), zoom interpolated in log space. Its moves: a slow drift and push of 6 to 8 %, following the head of a line, travelling along the ground at the walkers' pace, rising to wide while a lid opens, a locked frame for reading, a step back to hold one incident, a scale jump out to the building. No fades, wipes or blank frames; a change of place is a continuous move, a lid opening or a cut at the same angle.

## Motion numbers

- Floor characters land 0.14 s apart: 0.3 s fade, scale 1.22 to 1, pale ghost to ink over about 0.4 s.
- People walk at about 1.5 m/s and never faster than about 3 m/s on screen (the starter's time-lapse peaks near that); a queue keeps 0.75 m between feet. Leg phase follows distance walked.
- Sitting: step into the row's legroom, walk sideways, then a 0.3 s cross-fade into the seated figure.
- A lid turns about 2.6 to 2.75 rad on an ease-in-out in roughly the first half of its time, then glides up and away on an ease-in.
- Everything eases; nothing pops. Judge crowds at 30 fps.

## What breaks it

A floating board, a frame line or a vignette; shadows, gradients, outlines or highlights on solids; shading toward grey or violet; faces, hands or people walking toward the camera; a crowd folded into a block instead of one straight line; a path that zigzags; type with something standing on it or behind a raised object; the accent used as decoration; people passing through walls, seats or each other; a tall wall left standing between the camera and the people who matter.

## Fonts

`"Noto Serif CJK KR"` 700 and 500 for floor type (Korean and Chinese), `"Noto Serif"` for numerals and Latin. The demo's Noto Serif SC and Newsreader files are not used. `engine.js` still names `Jost` for its own `text3` and pin labels, which this theme does not use; pass `font` if you call them.
