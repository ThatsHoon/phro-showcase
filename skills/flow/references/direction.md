# Directing a 3 to 5 second flow

A flow has time for one idea. The viewer sees it in a column of a page, often 960 px wide or less, looping, with no sound.

## Shape

| Part | Share of the duration | What happens |
|---|---|---|
| Stage | first 10 to 15% | The stage settles. Frame 0 already shows it, dimmer or a little lower, never empty. |
| Travel | to about 45% | The one focal move: a pulse runs a wire, a marker draws an arrow, a piece rides a route. The camera leans the way it goes. |
| Turn | about 45 to 60% | It arrives and the result appears. This is the frame someone would screenshot. |
| Ripple | to about 85% | The consequence spreads: the rest of the list ticks, the answer returns to where the travel began. |
| Settle | the rest | Small motion only (the camera eases, a glow fades). The last frame is the finished state and the poster. |

The render holds the last frame for 1.2 s and loops, so the first frame has to be a calm version of the same stage: same layout, nothing yet resolved.

## One focal move

- At any moment the eye has one thing to follow. Everything else supports it or waits.
- Travel with `eio`, arrive with `eo`, pop with `back` or `spring` (all in `/core/lib.js`). No linear moves. Stagger a group by 0.15 to 0.25 s.
- A fast scroll or flight gets motion blur where the engine offers it.
- Nothing stands still for 0.75 s before the last half second. If a part has nothing to do, the flow is too long.

## Frame

- Fill it. The focal elements span at least 70% of the width; a margin of about 80 px stays clear.
- The camera moves at most 8% in zoom and never pushes a needed element out of the frame. Check the left and right edges at the furthest point of the move.
- Depth comes from the theme (shadow, glow, paper, isometric height), not from added effects.

## Words

- At most four strings the viewer must read. Each Korean string at most 14 characters, each Latin string at most 28.
- At least 28 px for anything that must be read, at least 44 px for the main line. Smaller text is texture and is not registered.
- Draw must-read text with `say(g, read, id, text, x, y)` from `/core/flow.js`, or register its box with `read(id, text, x, y, w, h)`. Text that is still on screen at the end also counts the 1.2 s hold.
- Use the tool's real names (its file names, commands, fields). Lines the viewer need not read are bars, not placeholder sentences.

## Colour

- One accent, used only for the thing that matters and what it touches. The theme's `THEME.md` says how to set it.
- When the flow sits on a page, take the page's accent if the theme allows another hue.

## Looking

- `sheet` shows rhythm: each of the twelve frames should differ from its neighbour, and frames 5 to 7 should hold the turn.
- `still <t>` at the turn and at the end shows quality: edges inside the frame, no text over a line, no label covering the focal move.
- A flow that only passes the check is not done. It is done when the full-size frames look like the theme's starter in finish.
