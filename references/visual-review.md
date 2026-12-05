# Visual review

Whoever made a shot does not grade it. Every image on the page is looked at by a reviewer who knows nothing about the run, and the build waits for that reviewer's pass (G13).

## Loop

1. `node S/review.mjs look <run>` writes `look.md` (each shot's claim, caption, image path and, for a flow, the path of its frames in order) and prints the hash of the images.
2. Spawn a clean reviewer: a fresh subagent that inherits no conversation. Its brief is the block below and the path of `look.md`, nothing else. Do not say which shots you like or doubt.
3. Fix every shot it failed: redraw or retake, render and capture again. Do not answer a finding by editing the verdict.
4. Run `review.mjs look` again and send the new `look.md` to a new clean reviewer. Stop when every shot passes, or after 3 rounds; shots still failing after the third go to the user with the reviewer's reasons.
5. Write `visual-review.json` from the last reviewer's reply, unchanged:

```json
{ "hash": "<from review.mjs look>", "shots": [{ "id": "01-hero", "verdict": "pass" }, { "id": "02-add", "verdict": "fail", "why": "..." }] }
```

Any new capture or render changes the hash, and the shots are looked at again.

## Reviewer brief

Send this text as it is, with the file path in place of `<look.md>`.

> Read `<look.md>`. It lists the images of a web page that shows off a product. For each shot open the image at full size and, where frames in order are given, that image too. You have no other information and need none.
>
> Judge each shot as a stranger who sees the page for two seconds. Fail a shot when any of these holds:
>
> 1. Without reading the caption you cannot say what happens in it, or it does not show what its claim says.
> 2. Text is clipped, overlaps something, runs off the frame, or cannot be read when the image is a third of its size.
> 3. More than a third of the frame is empty, or everything is crowded into one corner.
> 4. Nothing draws the eye first, or several things compete for it.
> 5. A colour reads as the opposite of what it marks (a blocked step drawn like a success).
> 6. It looks unfinished: placeholder bars where the content should be, default styling, uneven spacing, a half-loaded state.
> 7. For frames in order: neighbours that look the same, a jump with nothing in between, or an ending that is not the finished state.
> 8. Two shots share framing and layout so closely that they read as one.
>
> Do not fail a shot for a style you would not have chosen.
>
> Reply with one row per shot and nothing else: the id, `pass` or `fail`, and for a fail the number of the reason and what you saw in one sentence.
