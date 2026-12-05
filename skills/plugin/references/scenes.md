# Scenes

A scene is one HTML file in `scenes/` that draws any moment of itself from the time alone. That is what lets it be checked, captured as a poster, exported as a still or a GIF, and played in the page.

## Skeleton

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="kit.css">
<link rel="stylesheet" href="theme.css">
<link rel="stylesheet" href="native.css">
<script src="kit.js"></script>
<style>
  #title { left: 90px; top: 110px; }
</style>
</head>
<body>
<div class="stage">
  <h1 class="title" id="title" data-read>검색 전에, 필요부터 좁힙니다</h1>
</div>
<script>
Scene.define({
  duration: 12,
  poster: 10.5,
  render(t, $, $$) {
    Scene.show($("#title"), Scene.seg(t, 0.2, 0.9));
  },
});
</script>
</body>
</html>
```

## Contract

- The stage is 1440x900. Its children are absolutely positioned; give each a `left` and `top`.
- `render(t, $, $$)` sets every animated property from `t`. No timers, no `Math.random`, no `Date`, no CSS transitions or animations, no state kept between calls.
- `duration` is in seconds, 60 at most. `poster` is the moment that stands for the scene as a still: late enough that everything is on screen.
- Mark text a viewer must read with `data-read`. The check measures how long each stays fully visible.
- `?t=<seconds|poster>` freezes the scene; without it the scene loops with a short hold. `?theme=light|dark` picks the kit's ground; `theme.css` from the chosen style overrides it.

## Kit

| Call | Does |
|---|---|
| `Scene.seg(t, a, b, ease?)` | progress 0 to 1 between seconds `a` and `b` |
| `Scene.between(t, a, b, fade?)` | 1 while inside `a..b`, fading at both ends |
| `Scene.show(el, p, { x, y, scale })` | opacity and an offset that settles as `p` reaches 1 |
| `Scene.type(el, text, p)` | types `text`; the full text counts for reading time |
| `Scene.draw(path, p)` | draws an SVG path from its start |
| `Scene.count(el, from, to, p)` | counts a number up |
| `Scene.ease.out / inOut / back / linear` | easings |

Classes: `.eyebrow`, `.title`, `.sub`, `.card` (`.on` for the active one), `.chip` (`.plain`, `.good`, `.warn`), `.num`, `.term` (a terminal with `.line`, `.dim`, `.hi`, `.ok`), `svg.wires` with `path` (`.soft` for inactive routes).

## Craft

- One idea per scene, said in the title. The picture then proves the title.
- Things arrive in the order they happen in the tool. A wire is drawn before the card it leads to lights up.
- Show the decision: several options appear, one is chosen, the rest dim.
- Keep text short enough to read in its time. If the check says a line needs longer, shorten the line before lengthening the scene.
- Leave the last second still.
- Colours come from the theme variables (`--bg`, `--bg-2`, `--ink`, `--muted`, `--line`, `--accent`, `--accent-soft`, `--good`, `--warn`). No hard-coded colours outside `.term`.

## What a scene is for

A scene explains one thing about the tool. It is not a film: no voice, music, sound, subtitles or cuts between scenes. Each beat ends as one of three outputs, set by `play` on its shot:

| `play` | Output | Use when |
|---|---|---|
| `still` | one frame, `scene.mjs still <run> <id> [t]` writes `scenes/out/<id>.png` at 2880x1800 | the beat is a state: a structure, a result, a before and after side by side. Nothing is gained by watching it arrive |
| `gif` | a loop, `scene.mjs gif <run> <id> [--fps 12] [--width 960] [--hold 1.5] [--from s] [--to s]` writes `scenes/out/<id>.gif` | the beat is a workflow: an order of steps, a choice among options, something passed from one part to the next. The order is the point |
| `live` (default) | the scene itself, played in the page over its poster | the page is the only place it is shown and sharp text at any size matters |

Rules for a GIF:

- One workflow per GIF, 6 to 14 s. Cut a longer scene with `--from` and `--to` or split the beat.
- It loops without a player. The file opens on the finished state, held for `--hold` seconds, then plays the workflow from the start, so a paused GIF, a thumbnail and a link preview all show the result and not an empty stage. End the scene on the finished state.
- Text must be readable at 960 px wide: nothing under 22 px on the 1440 stage.
- Keep it under 3 MB. Flat grounds and few moving parts compress well; grain, gradients and full-frame moves do not. Lower `--fps` to 8 before lowering the width.
- Needs ffmpeg on PATH, or its path in `SHOWCASE_FFMPEG`.

A still or a GIF is also a file to hand over as it is (README, a post, a slide). Open each one before it ships.

## Draw in the style, not only in its colours

`theme.css` gives the kit classes the style's colours, font, texture and motion. That alone makes every style look like the same cards in another colour. The style's own drawing is in `styles/STYLE.md` §2 (materials) and §10 (how it is built), and in `${CLAUDE_PLUGIN_ROOT}/assets/styles/library/TECHNIQUE.md`. Before writing the beats:

1. Name the style's native mark from those sections: a brushed edge, a halftone dot, a blueprint line with dimension ticks, a paper cut with a drop shadow.
2. Draw that mark in real code (SVG filter, canvas, CSS mask) in one scene and export a still. If the still could belong to another style once the colours are swapped, the mark is not there yet.
3. Put it in `scenes/native.css` (created empty by `scene.mjs init`, never overwritten) and link it after `theme.css` in every scene: the stage, the frames around terminals, the wires, the highlights. Kit classes stay for text and layout.
4. Check the kit against the style's "not" list. The kit's terminal has traffic-light dots and a second highlight hue; a style that forbids them overrides them in `native.css`.

Canvas and SVG drawn in `render(t)` obey the same contract: the frame depends on `t` alone, and any noise is seeded.
