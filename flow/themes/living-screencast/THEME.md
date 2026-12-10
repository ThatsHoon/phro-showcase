# living-screencast

A product walkthrough that looks like a screen recording but is drawn: a sharp, anti-aliased app window floating on a wallpaper, and inside it a mascot made of big square pixels that acts out what the software is doing. The cursor is the user, the mascot is the software, and the mascot stands only on the top edges of real interface elements. Ported from Lemo-Opuscar `styles/living-screencast/demo` (MIT). The demo draws to DOM and SVG with its helpers inside the film, so the reusable parts were cut out and redrawn for canvas in one `engine.js`. Not here: the demo's interface (the Claude app), its mascot sprite (Clawd, Anthropic's character; the sprite in this theme is an original one), DOM measuring, motion blur on whips, rack-focus blur, voice, captions and sound. The style's own document is `STYLE.md` beside this file: read §2 (the pixel grid and gravity), §5 (acting) and §6 (camera).

## Engine

Load it as `import * as L from '/themes/living-screencast/engine.js'`. World units are frame pixels at zoom 1.

| Export | What it gives |
|---|---|
| `C`, `setMascot(body, shade)` | The palette: wallpaper, window, lines, inks, `ok`, the overlay glass, the mascot's hue. The mascot takes one saturated colour the interface does not use. |
| `font(g, weight, size, family)`, `SANS`, `KEYS` | Sets the canvas font. |
| `camera(moves, t, start)` | The recorder camera `[cx, cy, zoom]`: moves `{ t0, d, to, e }` chained from wherever it is, zoom in log space, a tiny drift at rest, never below zoom 1 and never past the frame. Eases in `EASE`: `eio`, `ss`, `eo`, `lin`, `whip`, `spring`. |
| `view(g, cam)`, `toScreen(x, y)` | Enter world space (then `g.restore()`); world point to screen. |
| `text(g, read, id, str, x, y)` | Interface text in world space, registered with `read` only while its whole box is in frame. |
| `desktop(g, { app, menu, clock })` | Wallpaper and menu bar. Draw first, inside the view. |
| `appWindow(g, box, { title, side })` | The floating window with shadow, title bar and traffic lights; returns `{ bar, side, body }` boxes. |
| `panel`, `lines`, `button`, `progress`, `tick` | Interface parts: a card, grey bars for lines nobody reads, a button that pushes in on a click, a progress bar, a status ring that fills with a tick. |
| `top(box, fx, dx)` | A point on the top edge of a box: the only place the mascot stands. |
| `mascot(g, sprite)`, `grid(pose)`, `pixels(sprite)` | The 16 x 12 pixel sprite. Pose: `eyes` (n l r u d blink happy wide shut), `arms` (down up wave tuck), `legs` (stand walkA walkB tuck none); `sq` squash or stretch, `flip`, `rot`, `shadow`. |
| `Actor(px, beat)` | The mascot's timeline: `stand`, `walk`, `jump`, `hide`; `eval(t)` returns the sprite with crouch, stretch, landing squash, idle bob and blinks already in it. |
| `pixart`, `BANG`, `DOTS`, `PENCIL`, `SPARK`, `HEART`, `CHECK`, `SWEAT`, `dust`, `speedlines` | Props and effects on the same pixel grid. |
| `Cursor`, `drawCursor(g, c)` | The user: `show`, `move` on a shallow arc, `click`; `eval(t)` gives position, click shrink and ring; `down(t)` for the pressed element. |
| `keys`, `chapter`, `caption`, `ramp`, `spotlight`, `pixelWipe` | Overlays in screen space, drawn after `g.restore()`: keystroke display, chapter pill, caption pill (registers itself), time-lapse tag, vignette around one point, pixel-block chapter wipe. |

Build the interface from plain boxes and keep them: the mascot's places are `top(box, ...)` of those boxes, so it can never float.

## Words

All words are interface text in `"Noto Sans KR"`: step names, button labels, a window title. Draw must-read ones with `text()` so they are registered once in frame. A title is part of the interface (a heading, an empty state), never a card over it. Lines the viewer need not read are `lines()` bars. Use the product's real labels when drawing a real product.

## Moves

| Move | The picture | What it says | Built with |
|---|---|---|---|
| moving floor | the mascot rides the head of a progress bar, a caret or a sent message | the software is doing this, now | `Actor.walk` along `top()` with the same progress as `progress` |
| follow along a list | the mascot lands on each row in turn and the row changes state | working through items in order | `Actor.jump` between rows, `dust`, `tick`, camera following |
| cursor and mascot | the cursor clicks, pokes or drags; the mascot looks, startles and reacts | the user asks, the software answers | `Cursor`, `button({ down })`, `eyes` as a function of t, `keys` |
| diegetic title | the name is a real heading in the window and the mascot lands on it | this is the product | `text` at heading size, `Actor.jump` onto `top()` of its box |
| time-lapse with a tag | long work runs fast under a blinking tag | this takes a while; here it is, compressed | `ramp`, fast `progress` rows |
| spotlight freeze | push in and darken everything but one badge | the one promise to remember | `camera` push, `spotlight` |
| match-cut origin | the mascot climbs out of something already in the interface, leaving an outline | the helper was here all along | `pixels` for a burst or merge, `mascot` with `op` |
| cell division | the window splits in two and the mascot splits with a pixel burst | parallel work | two `appWindow` boxes, two `Actor`s, `pixels` |
| karaoke-ball words | the mascot hops from word to word of a line | a list of names, a slogan | `Actor.jump` between `top()` of measured words |

The starter shows `moving floor` inside `follow along a list`, started by `cursor and mascot`: one click on 실행, then the mascot walks each of three rows with the bar and jumps to the next.

## Camera

A recording-software camera: one continuous take inside the screen. Push in to the cursor or caret, drift slowly at rest, whip between panes, push in and freeze on one badge, pull back to the whole window, follow the mascot along a list, reframe on a split. Zoom never goes below 1 and the view never shows past the monitor. No dissolves; a chapter change is a pixel wipe.

## Motion numbers

- Jump: crouch for 0.14 s to squash 0.28, stretch 0.22 on take-off, legs tucked and arms up in the air, landing squash 0.34 with one damped bounce over 0.22 s, dust for about 0.4 s.
- Walk: legs alternate 9 times a second; the sprite flips to face its direction; its x snaps to half pixels so it moves in steps.
- Idle: a squash of 0.07 for 0.12 s on each beat (0.6 s), a 0.1 s blink about every 2.9 s.
- Cursor: eased arcs, shrinks to 0.82 for 0.1 s on a click with a ring that spreads for 0.45 s; a pressed button stays in for 0.18 s.
- Camera: zoom in log space; the starter goes from 1.4 down to 1. A keystroke pill slides in over 0.3 s and stays about 1.5 s.

## What breaks it

The mascot floating, drifting off its element or covering text; a hand or a finger instead of the cursor; smooth sub-pixel mascot motion or anti-aliased mascot edges; pixel art used for the interface itself; overlays other than the pills; a black stage or invented abstract panels; zooming out past the screen; blur on text that must be read; a mascot action that changes nothing in the interface.

## Fonts

`"Noto Sans KR"` 500 and 700 for the interface, `"DejaVu Sans"` for key caps (it has the ⌘ and ↵ signs). The demo's Inter, Newsreader and JetBrains Mono files are not used.
