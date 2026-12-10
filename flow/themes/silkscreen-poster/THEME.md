# silkscreen-poster

A travel poster printed while you watch. Each colour is an opaque flat ink pulled through a screen by a squeegee, later inks cover earlier ones, edges are hard, skies are stepped bands and never gradients, every layer sits a pixel or two out of register, and bare paper is the brightest thing on the sheet. Ported from Lemo-Opuscar `styles/silkscreen-poster/demo` (MIT): `silk.js` is the demo's print engine unchanged, `engine.js` holds the layer printer, the blade, the re-ink sweep and the contrast picker cut out of the film's poster and timeline files. The film's five cities, its ticket stub, end card, voice and subtitles are not here. The style's own document is `STYLE.md` beside this file: read §1 (what makes it read as a screen print), §3 (ink roles) and §9 (pitfalls) before drawing.

## Engine

| File | What it gives |
|---|---|
| `silk.js` | How to print: `makeTextures(paper)` once; `ink(ctx, { path, knock, paint }, { color, reg, clip, sheen, trap })` one ink layer from a `Path2D`; `wipeRegion(box, dir, p, seed)` and `wipeFront` the ragged edge of a pull; `squeegee` (blade and ink bead, several colours for a split fountain); `screenFrame`; `paperSheet`, `inkFinish`; `bandSteps` (thinning stripes, the stand-in for a gradient); shapes `polyPath`, `rectPath`, `circlePath`, `ringPath`, `unionPath`, `ridgeLine`; colour `mix`, `shade` |
| `engine.js` | What to print with it on a 1920x1080 full-bleed sheet: `printParts(ctx, parts, { pal, T, prog, angle, seed, cache, sep, off })` prints parts in order, each revealed by its named pull; `pullBlade(ctx, u, angle, color, { dry })` the blade and the wet sheen behind it; `sweep(ctx, p, angle, drawA, drawB, beads)` a re-ink behind a wide blade; `screenBar` the lifting screen; `printText(ctx, read, id, text, x, y, p, o)` words as an ink layer; `pickInk(under, candidates, need)` and `contrast`; `cam(ctx, cx, cy, z)`; `reg(seed, amp)`; `tiltRegion`, `tiltFront`; shapes `sunParts`, `pine`, `dashes`, `dashCount`; `finish`; `PALS`, `PAPER`, `AW`, `AH` |

A part is `{ pull, ink, path, knock?, cut?, lit? }`: `ink` is a palette key (`sky1`, `sky2`, `far`, `mid`, `near`, `sun`, `glow`), `knock` is a hole in this ink, `cut` keeps this ink out of an area so paper stays bare there, `lit` marks a lit face. Parts are listed light to dark, far to near. Give `printParts` a `Map` as `cache` and finished layers are printed once and reused. Call `finish` after the last ink and draw the blades over it.

## Words

Text is ink: `printText` prints a string left to right behind a short pull, in a colour chosen with `pickInk` against the ink underneath, and registers it with `read()` when the pull is complete. Must-read words belong in the dark band or panel printed last, or in the sky as a header. Korean uses `"Noto Sans KR"` 900; numerals and Latin use `"Liberation Sans Narrow"` 700 in place of the demo's condensed display face, which is not installed.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| one ink, one beat | the picture stacks up a colour at a time; facts are printed last | an order of steps, a build | `printParts` with one pull per part, `pullBlade` |
| the route as a layer | accent dashes stamped one by one between pinned stops | a path, a pipeline, progress | `dashes` with a growing count, small stamps with `ink` + `wipeRegion` |
| paper as a colour | an area left unprinted reads as snow, light, the bright thing | the result, the thing kept clean | `knock` in an ink, `cut` in the inks under it |
| split fountain | several inks side by side in one bead, one pull fills the frame | many variants at once | `ink: 'fountain'` parts, `pullBlade` with a list of colours |
| palette re-ink | a wide blade crosses and the same shapes come out in other inks | another time, mode or variant | `sweep` with two `printParts` calls on two palettes |
| slip, then snap | layers float apart with paper gaps, then lock into register on one hit | the moment things line up | `sep` and `off` falling to zero in one frame |
| the screen lifts | the frame's bar sweeps up and the finished layer is seen clean | this stage is done | `screenBar` with a rising edge |
| info band | a dark band at the foot takes a rule, numerals and words left to right | the facts, read in order | the `near` ink, `printText`, `pickInk` |

## Camera

It never leaves the print (zoom 1 or more, view inside the sheet). Start close inside the art and step back as the layers stack; stay locked on the full sheet while a picture builds; push and tilt to the band to read; truck with the blade for a pull seen close; crane through loose layers for depth; push into the mesh for a quiet beat. Layers change by squeegee, prints change by a sweep or a foreground silhouette crossing the frame. No dissolves and no bare cuts.

## Motion numbers

- A pull moves at constant speed, never eased; a full-sheet pull takes 0.35 to 0.5 s. Its wet sheen dries in about 0.6 s.
- An accent ink starts half a beat after the main ink of its layer. Info items print left to right in 0.15 to 0.3 s each, on subdivisions of the beat.
- Registration offset 1 to 3 px per layer. The overprint edge sits about 2 px off under each ink.
- A re-ink sweep crosses the frame in about 0.35 to 0.6 s. The screen hinges up in about 0.4 s.
- Faster is made by subdividing the beat, not by changing tempo.
- No fade anywhere.

## What breaks it

A gradient, a blur, a soft shadow, a translucent ink or halftone dots. An outline drawn as a line. More than six inks, or the accent used for more than the light source, the route and the key figure. Perfect register everywhere. A pull that eases. Text in a fixed colour that sinks into the ink below. A full rectangle of screen shadow over the print. Too much grain, which turns it into risograph. A real poster's layout or lettering.

## Fonts

`"Noto Sans KR"` 900 for Korean. `"Liberation Sans Narrow"` 700 for numerals and Latin.
