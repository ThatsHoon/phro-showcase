# stained-glass

A leaded glass window in a dark stone wall, seen from inside. Glass has no light of its own: a pane is alive only while a band of sun crosses it, it throws a soft coloured copy of itself onto the flagstones, and its pieces move rigidly, in held steps, along the lead. Ported from Lemo-Opuscar `styles/stained-glass/demo` (MIT); the film's knight, dragon, castle, story timeline, subtitles and score are not here. The style's own document is `STYLE.md` beside this file: read §2 (the light formula), §5 (motion) and §8 (native moves) before drawing.

## Engine

| File | What it gives |
|---|---|
| `glass.js` | `Pass(g, s, mode)`: one transform mirrored onto the glass canvas and the lead/stone canvas; `piece(path, colour, o)` cuts a textured piece with lead, matting, `paint` callbacks for grisaille; `lead`, `leadLine`, `solder`, `surf`. Paths: `smooth` (Catmull-Rom, `[x,y,1]` is a hard corner), `poly`, `circle`, `ellipse`, `softPoly`. Brushes: `brush` (tapered trace), `line`. `COL`, `LEAD`, `INK`, `MAT`, `vary` |
| `window.js` | `setWindow({ lancets: [x...], rose })` once; `drawStone` (ashlar, splayed arch, sill, string course with `inscription` carving), `drawLancet(P, i, { after(P, base, cx), bars })`, `drawRose`, `drawTracery`; parts `roundel`, `sunDisc`, `hills`, `tree`, `lozenges`, `vineCurl`; constants `FLOOR`, `LW`, `BOT`, `APEX`, `ROSE`, `LX` |
| `scene.js` | `makeLayers(w, h)` builds the five layer canvases and the WebGL2 compositor; `renderScene(layers, state)` draws one frame into `layers.canvas`; `toFrame(cam, worldPt, W, H)` for text over the picture; `camMatrix`, `proj3`, `lancetLit` |
| `comp.js` | the WebGL2 compositor: backlit glass with hue-preserving tone mapping, stone lit by spill, perspective or top-down floor with the projected patch, shafts, bloom, grade |

A state is `{ cam: [x, y, zoom], time, sunU, bandW, skew, sunI, sunCol, sx, sz, skyI, skyCol, amb, ambCol, floorMode (0 none, 1 perspective, 2 top-down), floor: { camD, eyeH }, pm, topCam, lancets: [{ after, bars }], pts: [[x, y, radius, intensity, rgb]], inscription, gild, sweep }`, rebuilt from `t` every frame. `pts` are point lights in world units (a weld spark, a lamp, an ember).

Render at two thirds of the frame and print it up: `makeLayers(W * 2 / 3, H * 2 / 3)` then `g.drawImage(layers.canvas, 0, 0, W, H)`; the camera zoom is in frame units whatever the layer size. The lancet border and quarries are drawn once and reused (sharp up to about zoom 2); everything inside `after` is drawn live.

## Words

There is no lettering in the glass besides grisaille. Korean that must be read is painted on a white-glass scroll piece inside the lancet: `"Noto Serif CJK KR"` 700 in grisaille brown `rgba(44,26,12,.92)` with `multiply`, placed with `toFrame`, registered with `say()`. A word changes by swapping the scroll's text on a step, never by fading. Carved words in the string course (`inscription`) are texture unless the camera is close and the `sweep` light sits on them.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| light is the clock | the sun's band slides across the window; only the lit pane moves, the others hold their pose | this step is happening now; the rest wait | `sunU`, `bandW`; figures use `min(t, t_lightLeft)` |
| knife-thin ray | a dark window, one sliver of light widening over a pane | something begins, attention arrives | `bandW` 18 to 340 with `skew` .45 to .06 in about 1 s |
| re-leading | loose pieces slide along the lead into a new picture, a group per beat, a spark at each seat | taken apart and put together right | `after` with stepped offsets and turns, `pts` sparks |
| glass cracks | white lines race from an impact, a flash, two frames of shake, then mending leads stay as scars | a break, a failure, a turning point | strokes on the glass canvas, `lead` once mended |
| projection on stone | the pane's colours lie blurred and stretched on the flagstones | the result seen larger than its source | `floorMode` 1 or 2, `sx`, `sz`, `pm` |
| a pane with its own light | at night every pane is grey except one lit from a source inside the picture | the one thing still running | low `sunI`, a `pts` lamp inside the pane |
| piece swap | one piece (a face, a disc, a scroll) changes for another on a step | a state changes | a different colour or path on a step |
| window as diagram | lancets as columns, the rose as a dial | parts of a whole, a cycle | `setWindow`, `drawRose`, `roseI` |

## Camera

The camera is an affine view of the wall: `[x, y, zoom]`, zoom 1 = 1920 world units across. Locked close-up on one pane (zoom 1.3 to 2.3), truck sideways with the band of light, pull back to the whole window with its floor patch, tilt down the shafts to a top-down floor (`floorMode` 2), slow push toward a small light. Zoom interpolates in log space. No dissolves and no wipes: a change of framing goes through light, a crack or darkness.

## Motion numbers

- Glass steps at 8 fps (`Math.floor(t * 8) / 8`); light, camera, shafts and dust move on every frame.
- A re-leading group slides in 0.4 s with a 7-unit outward bump; its weld spark: radius 16, intensity 5, decays as `(1 - u)^2` over 0.45 s.
- The opening ray: `bandW` 18 (or 40) to 340, `skew` .45 to .06, 0.8 to 1 s. Lit-pane intensity 2.2 to 2.8.
- A crack draws in 0.28 s, the flash lasts 0.45 s, the shake two frames.
- Sun colour as the clock: dawn `[.7,.83,1]`, noon `[1,.97,.9]`, afternoon `[1,.84,.6]`, dusk `[1,.6,.34]`.

## What breaks it

Flat fills without texture (clip art), a Voronoi filter look, glass that fades in or bends, a pane that glows with no sun behind it, pastel colour from per-channel tone mapping on its own, a floor patch as sharp as a decal, religious imagery, text placed over the lead or the bars, the subject too small in the wide (stage it at the final zoom), more than two hues carrying the picture.

## Fonts

`"Noto Serif CJK KR"` 700 for Korean and for carving (the demo's Cinzel and IM Fell are not installed).

## Cost

One frame is about 0.5 to 1.5 s in the software renderer at two-thirds size. The compositor compiles the floor as its own shader variant and runs it only on the rows below the wall base, so a perspective floor out of frame costs nothing.
