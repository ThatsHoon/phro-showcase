# Storyboard and look

Done after the appeal table is agreed and a style is applied, before any scene is drawn in full. It carries the chosen style's texture, motion and composition into the scenes, so a style changes how a scene is built and not only its colours.

## 1. Read the style

`styles.mjs apply` copies the chosen style's document to `styles/STYLE.md` and writes `style.json` (`texture`, `motion`, `theme`). Read these before writing a shot list.

| Read | Take from it |
|---|---|
| `styles/STYLE.md` §2 Materials & rendering | what a surface is made of: edges, grain, line weight, shadow or none |
| §3 Colour logic | which colour carries meaning, how many accents a frame may hold |
| §4 Type | title size against the frame, weight, where text sits |
| §5 Motion quality | how things start and stop; the preset in `--motion` already follows it |
| §6 Camera grammar | framing and moves this style uses, and the ones it refuses |
| §8 Native moves | the transitions that belong to this medium; use at least 2 of them |
| §9 Pitfalls | what makes this style look fake |
| `${CLAUDE_PLUGIN_ROOT}/assets/styles/library/DIRECTOR.md` §3, §8, §10 | story shape, a reason for every move, the common failures |
| `${CLAUDE_PLUGIN_ROOT}/assets/styles/library/TECHNIQUE.md` | how a look is drawn in code |

Sections on sound, music, voices and film length do not apply: a scene here is silent and at most 60 s.

## 2. Shot list

Written to `shots.md` in the run. One row per scene or capture:

| # | id | appeal point | framing | move | native move | seconds | why this frame |
|---|----|--------------|---------|------|-------------|---------|----------------|

- Framing: wide (the whole surface), medium (one panel), close (one value or one control). Three wides in a row is a slideshow; change the framing between neighbours.
- Move: push, pull, pan, parallax, focus pull, a frame within a frame, or hold. Each has a reason in the last column. At least 3 different moves across the set.
- One signature shot: the frame a viewer remembers, built on the strongest core point.
- At the key moment the subject fills at least a third of the stage height.
- A capture of a live service has no camera of its own; its framing is the crop and its move is the page's own (the tilted hero, the scroll-linked step).

## 3. Texture and motion in a scene

- `theme.css` sets `--motion` and the stage overlay. Do not override them per scene.
- `Scene.seg(t, a, b)` with no easing uses the style's motion: `ease`, `glide`, `cut`, `spring`, or `twos` (drawn on twos, 12 frames a second). Pass an easing only where the shot list gives the reason.
- Texture is one of `flat`, `grain`, `paper`, `halftone`, `scanlines`, `grid`, `glow`. Shapes follow it: paper and grain take soft edges and no neon; glow takes thin bright lines on a deep ground; halftone takes flat fills and hard outlines.

## 4. Board

`node S/scene.mjs board <run>` writes `scenes/review/_board.jpg`: three key frames of every scene on one sheet, in order. For a service run the captured shots are the board; open them side by side.

Check it against `styles/STYLE.md` §9 and these:

- Read left to right, do the frames tell the appeal points in order without the captions?
- Does any frame leave more than a third of the stage empty?
- Do two neighbours share framing and layout?

Send the board with the shot list and the one thing you are least sure of, and wait for the user's word before finishing the scenes.
