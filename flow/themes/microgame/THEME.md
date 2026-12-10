# microgame

A party game show of five-second games. A shouted command word, one action, one result; every game is drawn in a different medium (crayon, terminal, ink wash, risograph, pixel, blueprint, Swiss type), and between games the film returns through a gold TV to one loud home stage with a host, a lives board and a stage badge. Ported from Lemo-Opuscar `styles/microgame/demo` (MIT). The home look, characters and HUD are the demo's files unchanged; each medium module keeps its drawing helpers and hero translation with the demo's own microgame scene cut out; `glpass.js` renders at 2/3 size. The film's timeline, boss stage, reels, voices and score are not here. The style's own document is `STYLE.md` beside this file: read §1, §5 (the speed ladder) and §9 before drawing.

## Engine

| File | What it gives |
|---|---|
| `toon.js` | the home look: palette `P`, `K` and `setCtx(g)` (the canvas every toon helper draws on), `part(path, fill, shade)` with its hard shadow, `tube`, `line`, `dot`, path makers `circ`, `ell`, `rrect`, `poly`, `smooth`, `limb`, `outlined` text |
| `chars.js` | the host (stopwatch head) `drawTick(x, y, s, { pose, face, view })` and the hero (cadet 05) `drawDot(x, y, s, { pose, face, view, ant })`, `whiteGlove` |
| `stage.js` | `drawStage(g, t, { lives, stage, screen, marqueeText, tick, dot, dark, press })`, the TV rectangle `TV`, `tvCam(g, u)` (0 stage, 1 the screen fills the frame), `confetti` |
| `hud.js` | `command(g, word, lt, hold)` (slam, hold, shrink to a corner tag), `fuse(g, p, beats, t)` timer, `stamp(g, ok, x, y, lt, s)`, `livesBoard`, `lifeIcon`, `stageBadge`, `subtitle(g, text, lt, dur)` card |
| `glpass.js` | `pass(name, src, uniforms)` runs one WebGL2 material shader (`crayon`, `crt`, `ink`, `riso`, `blueprint`) at 2/3 of the frame and returns a full-size canvas; `canvas()`; `staticTex` |
| `g_crayon.js` | wax on paper tooth (RGB colour, A pressure): `clearCrayon(boil)`, `cline`, `cpoly`, `hatch`/`cfill`, `knock`, `ctext`, `print(g)`, `cadetCrayon` |
| `g_ascii.js` | amber terminal: `clearAscii`, `type(str, col, row, { inv, size })`, `rasterize` a grey negative into glyphs, `drawArt(lines, col, row, size)`, `DOT_ART`, `render({ time })`, `cadetAscii` |
| `g_ink.js` | ink wash (R wet, G dry): `clearInk`, `stroke`, `blot`, `splatter`, `vermilion`, `seal`, `brushText`, `print`, `cadetInk` |
| `g_riso.js` | three plates (R blue, G yellow, B pink): `clearRiso`, `shape(path, b, y, p)`, `withHalo`, `print`, `cadetRiso` |
| `g_pixel.js` | a 240 × 135 indexed buffer: `fill`, `rect`, `disc`, `pset`, `bayer`, `present(g)`, `cadetPix(x, y, pose)`, `meteor` |
| `g_blue.js` | blueprint: `paper`, `bl` lines in four weights, `dim`, `label`, `stamp`, `occlude`, `cadetBlue` |
| `g_swiss.js` | Swiss type: `page`, `GRID`/`colX`, `text`, `cadetSwiss`, colours `SW` |
| `fonts.css` | gives the demo's font names to installed fonts (link it from `index.html`) |

A game screen is a full 1920 × 1080 picture drawn by a medium module, then the HUD on top of it (call `setCtx` on that canvas first: the toon helpers draw on `K.g`). On the stage the screen goes into `drawStage({ screen })`; `tvCam(g, u)` pushes into it or shrinks back out. Game pictures depend only on stepped time (characters on 8 to 12 fps), so the starter keeps the last few in a small `Map` keyed by step; the HUD, transitions and the fuse spark run on every frame. One `check` takes about 30 s here.

## Words

The command word is the must-read line: `command()` draws it with `Titan`, which `fonts.css` maps to `Noto Sans CJK KR` Black, so Korean works; keep it to a verb and `!`, at most 5 characters (230 px). Register it with `read()` from its slam until its game shrinks into the TV, and keep the game at least 1.3 s so it is read (the starter computes its box with `commandBox`). The result line is a `subtitle` card (`Lilita`, mapped to Noto Sans CJK KR Bold, 50 px). Text inside a game uses that medium's own type (terminal, crayon hand, blueprint lettering) and is texture unless registered.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| command word | a verb slams in over three frames with a burst behind it, then shrinks into a corner tag | this is the one thing to do now | `command(g, word, lt, hold)` |
| style switch | the same job drawn again in a different medium for the next game | a new kind of work, the same thing being worked on | one `g_*.js` per game, hero translation `cadetX` |
| through the TV | the game shrinks back into the TV on a stage, stamped; the next one pushes in | it was one screen on a show; next round | `tvCam(g, u)` + `drawStage({ screen })` + `stamp` |
| lives as UI | three helmets; one cracks and falls, the last one blinks | chances left, tension without words | `livesBoard(g, n, x, y, { crack, blink })` |
| fuse timer | a braided rope with a knot per beat; the spark passes each on the beat | time running out, the tempo | `fuse(g, p, beats, t)` |
| speed up | the next games are shorter, the characters step faster, the command holds less | pressure, a rush | shorter game, `hold`, a higher step rate |
| failure performed | the action overshoots, splats or bonks, then a red ✗ stamp | a mistake that is funny and clear | the medium's own physics, `stamp(g, false, ...)` |
| lights out | the stage with one top spot, the host still | the last chance | `drawStage({ dark: true })` |

## Camera

Inside a game the frame is locked; the medium carries the picture. Between games: push into the TV screen (about 0.25 s, ease in), shrink back out of it (about 0.3 s, ease out) with the stamp slapped on, the locked frontal home frame where only the scoreboard changes, an extreme insert on the trigger button, a snap back to wide on a beat. No fades and no blank frames.

## Motion numbers

- Command: slams 1.9 → 0.92 over 0.12 s, settles to 1.0 in 0.08 s, holds 0.5 to 0.75 s, shrinks to 0.3 in 0.22 s.
- A game lasts 2.5 to 4 s in a film; in a 4 s flow 1.3 to 1.5 s each. Push into the TV 0.25 s, shrink out 0.33 s.
- Characters step on 8 fps early, 12 later, 24 at the climax; crayon line boil on 12; the terminal on 12; camera, transitions and the fuse spark on every frame.
- Stamps: 2.2 → 0.95 in 0.1 s, settle by 0.18 s. A white flash never above 60 %.

## What breaks it

Two games in the same medium, a medium tinted with the home palette, a command word still covering the action, tags piling up in the corner, a failure that is not seen (it has to hit something), a toon helper drawing on the wrong canvas because `setCtx` was not called, a luminance-ramp ASCII figure instead of hand-made glyph art, a game so short that its command cannot be read.

## Fonts

`fonts.css` maps the demo's names to installed fonts: `Titan` → Noto Sans CJK KR Black, `Lilita` → Noto Sans CJK KR Bold, `Gochi` → Noto Sans CJK KR Medium, `Arch` → Noto Sans CJK KR, `VT` → DejaVu Sans Mono (size-adjust 84 % to fit the 16 px cell), `Silk` → DejaVu Sans Mono, `Inter` → Liberation Sans. List the faces a flow uses in `defineFlow({ fonts })` so they load before the first frame.
