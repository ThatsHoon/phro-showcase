# Scenes

A scene is one HTML file in `scenes/` that draws any moment of itself from the time alone. That is what lets it be checked, captured as a poster and played in the page.

## Skeleton

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="kit.css">
<link rel="stylesheet" href="theme.css">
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
