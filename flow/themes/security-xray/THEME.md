# security-xray

The frame is a baggage-screening console. Objects are never shown as themselves, only as their dual-energy X-ray image: every pixel is the path length of the beam through matter, split into organic (orange), mixed (green) and metal (blue), with black where nothing gets through; walls glow at their edges because that is where the path is longest. The operator is never drawn and exists only as actions on the screen: a box dragged open, a zoom, a label, a stamp. Ported from Lemo-Opuscar `styles/security-xray/demo` (MIT): the X-ray engine `xr.js` is copied with one change (it makes its own WebGL canvas), and the console, chrome and operator marks are cut out of the film into `engine.js`. The film's bags, crabs, CT shot, booth and night window, its clock table, voice, subtitles and sound events are not here. The style's own document is `STYLE.md` beside this file: read §1, §2 (closed solids), §3 (colours reserved for matter) and §8 before drawing. The X-ray image is WebGL (three.js) printed into the flow's canvas; all chrome and marks are 2D.

Objects are built in code at real sizes (metres) with `xr.js` solids, so the theme needs no captures. The starter's parcel (cardboard, paper, a paperback, a cable, coins, a power bank) is a stand-in: a real flow builds what its own story holds and keeps every material class true (§9).

## Engine

| File | What it gives |
|---|---|
| `xr.js` | the thickness pass and the dual-energy colouriser: `X(geometry, class, density, parent, { weave, lump, seed })`, `item`, `shell`, `boxShell`, `cylShell`, `rbox`, `tube` (capped), `lathe`, `flat`, `instanced`, `spring`; classes `ORG`, `INO`, `MET`, `ALU`, `PVC`, `GLASS`, `CELL`, `PCB`, `SHELL`, `EGG`; `makeEngine(W, H, canvas?)` → `makeView`, `renderView`, `drawView` (`split` curtain, `hot` operator box, `strip`/`front` organic strip wipe, `clipFrom` for a sweep or rescan, `mode` 1 for a CT glow). The film's file; `makeEngine` takes its canvas |
| `engine.js` | `makeConsole(W, H, { main, halfW })` → `zoom(fx, fz, Z)`, `toU`/`toD` (world → view → frame), `draw(items, opts)`, `print(g, glow)` (with the screen bloom); 2D `ground`, `chrome` (top bar, view frame, curtain markers, clock, counter, legend, keys, status), `glass` (scanlines, sheen, vignette), `markBox`, `brackets`, `leader`, `bi` (Korean label over its English line), `panel`, `stamp`, `logPlate`, `txt`, `line`, `clockStr`, `decel`; colours `C`; fonts `MONO`, `SANS`. Re-exports `xr.js` |

Frame of the belt: x along it (the belt runs towards −x, right to left on screen), z across it, y up. At zoom 1 the view shows `halfW` metres either side of its centre (0.5 in the starter, so a 0.44 m parcel fills about half the view).

## Words

Two voices, never mixed. The machine speaks English in a monospace, upper case for states and keys, 15 to 22 px for chrome and 32 px for the status word; it is texture and is not registered. The operator speaks Korean in bold sans at 36 to 40 px with the English line under it in the monospace, registered as one string (`bi`, `stamp`, `logPlate`). A label sits above the operator's box or in a panel beside the image, never over the object. The operator's log plate is fixed to the frame's bottom left. Verdicts are stamps that land after the reading; one verdict colour per screen (green cleared, red refused, amber under review).

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| the scan curtain | a sealed thing crosses a fixed line; behind it the grey preview turns into colour column by column | revealing what is inside something sealed | `draw(items, { split: .8 })`, the item moved along x |
| box, zoom, read | the belt brakes, the operator drags a box over one object, the image zooms, a label lands, a stamp | one item checked against a rule | `markBox`, `draw({ hot })`, `zoom`, `bi`, `stamp` |
| measure against a rule | rulers on the image and a same-scale dashed outline of the limit beside the object | a size or amount against a limit | `line`, `toD` on the object's real bounds, dashed `strokeRect` |
| material filter | a wipe strips one class away (organic strip) and what remains stands out | finding the one part that matters | `draw({ strip: 1, front })` |
| rescan | the same item again behind a sweep line, without the removed part; a dashed outline where it was | before and after, a fix verified | two `draw` calls, the second with `clipFrom` |
| into CT | a dim digital tear into a rotating glowing volume in the same colours | what the flat image could not tell | a second view, `drawView({ mode: 1, noise })` |
| the shift | clock and counter carry hours; a summary table revealed row by row behind a scan line | time passing, a total | `chrome` clock and count, rows revealed with a moving line |

## Camera

Two cameras. Inside the X-ray: the operator's zoom (`zoom`), eased in and out, held still while something is judged, and a CT orbit when a volume is shown. Outside the screen (the film's booth and window, not ported): a wide booth, a push into the screen, a pull back. Transitions come from the machine: a scan sweep right to left between items (0.2 s on a beat, 0.3 to 0.6 s for a new judgement), wipes for filters, a dim tear into CT. No crossfades, no flash frames.

## Motion numbers

- Belt 0.2 m/s on the chrome; it brakes to rest over 0.2 to 0.5 s (`decel`), never stopping dead.
- A box is dragged open from its top-left corner in 0.25 to 0.3 s; the operator's highlight follows 0.1 s later.
- The operator zoom eases over 0.5 to 1.0 s (the film went ×1 to ×2.9); a judged frame is then locked.
- A stamp lands from 1.25× in about 0.25 s; it stays at least 1.5 s.
- The film held 2.5 s on a judged frame before its verdict; a 4 s flow can only hold about 0.5 s, so the label lands first.
- Chrome never moves; the status word blinks at 4 Hz while under review.

## What breaks it

Wrong colours for a material (aluminium is green-blue, steel blue, cells blue-green, glass green, food and paper orange). Open or mirrored meshes, which leave flecks. More than about eight objects, which turn to mud. Orange or blue used for interface decoration. Text over the object. Korean in the chrome, or chrome under 15 px. A crossfade or a white flash between images. Brand names or logos. Canvas `shadowBlur` in the chrome: it did not draw the same pixels twice in the render browser, so glows are drawn as wider translucent plates.

## Fonts

`"DejaVu Sans Mono"` for the machine voice and the English lines (the film's IBM Plex Mono is not installed), `"Noto Sans KR"` 700 for the operator's labels and stamps, 500 for the log (the film used Noto Sans SC). Korean must-read text is at least 36 px.
