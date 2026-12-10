# pixel-rpg

A mid-90s console role-playing game: a 320×180 framebuffer of palette indices shown at ×6, ordered dither instead of gradients, small rigged sprites, and a story told by the game's own systems (windows, menus, bars, messages). Colour is a lookup table, so the whole picture can fade, flash or regain its colours in one frame. Ported from Lemo-Opuscar `styles/pixel-rpg/demo` (MIT): seven engine files are copied unchanged (so they carry no port header), `fx.js` is added. The film's director (`main.js`), its memory scenes and child sprites, voice, subtitles and music are not here. The style's own document is `STYLE.md` beside this file: read §2 (framebuffer, tables, index lighting), §5 (frame rates) and §9 (pitfalls) before drawing.

## Engine

| File | What it gives |
|---|---|
| `px.js` | `W`, `H` (320×180), `SCALE` (6); `FB` the indexed framebuffer (`px`, `rect`, `line`, `disc`, `dither`, `gradV`, `blit`, `copy`, `clip`); the palette `C`; tables `LUT.full`, `faded`, `nes`, `gb4`, `c16`, `c8`, `c4`, `c2`; `darken(lut, f)`, `whiten(lut, f)` in four steps; `bayer`, `bayer8`; `sprFromRows`; `makeOut(canvas)` with `present(fb, lut, lutB, pick)`, `post(fn)`, `show()`; `mosaic` |
| `font.js` | the variable-width pixel font: `text(fb, s, x, y, col, shadow, scale)`, `textOutlined`, `textW`, `wrap`. Latin capitals, lower case, digits, a few signs. No Korean |
| `ui.js` | `win` (three skins), `dialog` with portrait and typing, `battleMsg` top window, `hand` cursor, `saveMenu`, `fileList`, `statusWin`, `savingWin`, `saveCompleteWin` |
| `sprites.js` | `drawChar(name, pose, opts)` from one rig (`CHARS` arlo and wren, `POSE` idle, walk0..3, ready, attack, hurt, lookup, push, cast, kneel, sit, front, back ...), `scarfTail`, `MAT`, `headSprite` |
| `portraits.js` | 32×32 portraits with expressions for the dialog box |
| `props.js` | `crystal(frame)` rotating in 8 frames, `halo`, `pedestal`, `door` |
| `scenes.js` | `corridor(fb, t, cam, hero)` a side-scrolling hall with parallax, torches and the crystal; `doorScene` for a tilt up a tall gate; index lighting `LIGHT`, `DARK`, `glow`, `shade`, `torch`, `shadowBlob`; `FLOOR`, `CORR`, `DOOR` |
| `fx.js` | `koText(fb, s, x, y, col, shadow, px)` and `koSprite`: Korean cut to 1 bit inside the framebuffer; `shake(u32, dx, dy)` |

A frame is: `fb.clear`, draw the scene and the windows into `fb`, `out.present(fb, lut)` (or two tables and a per-pixel choice), optional `out.post`, `out.show()`. Nothing is drawn on the canvas after `show()`.

## Words

The pixel font has no Korean. Korean that must be read goes through `koText`: an installed font drawn at 14 framebuffer pixels (84 px on screen) and thresholded, in a palette index (`C.white` live, `C.yellow` done, `C.steel` waiting) with a 1 px `C.night` shadow, so it sits in the framebuffer and follows every palette effect. Register it with `read(id, text, x * SCALE, y * SCALE, w * SCALE, h * SCALE)` using the returned sprite's size. English system words (QUEST, SAVE, numbers) use the pixel font.

## Moves

| Move | The picture | It says | Built with |
|---|---|---|---|
| colour flood | a grey world regains full colour through a dither ring that grows from one point | it worked; life returns | `present(fb, LUT.faded, LUT.full, pick)` with `bayer8` on the radius |
| palette collapse | the colours drop to 16, 8, 4, 2 on the beat | loss, overload, running out | `LUT.c16` to `LUT.c2`, one table per beat |
| quest log | a window on one third lists the steps; a hand cursor moves down as bars fill and boxes tick | progress as a system | `win`, `hand`, `koText`, `fb.rect` bars |
| system message | a thin top window types one line | the game speaks | `battleMsg` |
| dialog box | a portrait and a typed line in the bottom quarter | a character speaks | `dialog`, `portraits.js` |
| save file list | rows with a thumbnail, place and time; NEW FILE last | versions, history | `fileList`, `savingWin`, `saveCompleteWin` |
| protected colour | one or two colours keep their hue through every table | the thread through the story | indices 32 to 38 (`C.scarf`, `C.xc` ...) |
| hit | one white frame, then a shake of 3, 2, 1 px | impact, the turn | `whiten`, `shake` in `out.post` |
| mosaic cut | the frame breaks into growing blocks and the palette changes at the peak | entering a memory or a file | `mosaic` in `out.post` |

## Camera

Simple and legible: a side-scroll with parallax (each layer rounds its own offset), a locked frame with UI on one third, a tilt up something tall in whole pixels, a hold while the palette changes. The camera moves in integer framebuffer pixels only. No alpha fades, no smooth zoom.

## Motion numbers

- Sprites step at 8 fps (walk cycle of four poses), flames and blinks at 12 fps, the crystal turns at 8 frames per quarter.
- A window slides in over about 0.3 s with an ease-out, in whole pixels. The hand cursor bobs 1 px at 4 fps and stops when the choice is made.
- Text types at about 38 to 45 characters a second.
- Fades are palette steps: four levels over about 0.3 s. A hit is one white frame and a shake over 8 frames at 24 fps.
- The flood ring grows about 420 framebuffer px/s in the starter with a 34 px dither edge.

## What breaks it

Anything drawn on the canvas at full resolution (smooth text, anti-aliased shapes), alpha blending, sub-pixel camera moves, gradients without dither, scanlines or grain, a floor line hidden behind the dialog box, more than two protected colours, text smaller than the pixel font's own size.

## Fonts

The engine's pixel font for Latin. `"Noto Sans KR"` 700 (falls back to `"Noto Sans CJK KR"`) at 14 px, cut to 1 bit by `koText`, for Korean.
