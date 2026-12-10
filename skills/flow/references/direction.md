# Directing a 3 to 5 second flow

A flow is a short scene with one turn, not a diagram that moves. The viewer sees it in a column of a page, often 960 px wide or less, looping, with no sound. It is judged in this order: the idea, the rhythm, the camera, then the finish of the frames. Good-looking frames are only where it starts.

The method follows the Lemo-Opuscar library's directing guide (`${CLAUDE_PLUGIN_ROOT}/assets/styles/library/DIRECTOR.md`) cut down to one silent scene, and each theme's own style document (`STYLE.md` beside its `THEME.md`).

## 1. Concept

Decide the picture before the layout. Write it in the brief before any code.

1. **Find the verb.** One word for what the tool does in this beat: sorts, catches, remembers, refuses, measures. The flow shows that verb happening, or what the screen looks like without it.
2. **Say it as an event.** Something a person could watch with the labels covered: a pile grows until one line is lost; scattered things snap into rows; everything stops and one item is picked out; the view pulls back from one tile to hundreds. "A sends B to C" is a diagram, not an event.
3. **Write three candidates of different kinds**: a change of amount (few to many, many to one), a change of scale or viewpoint (inside to above, one to all), a change of state (moving to frozen, dark to lit, mixed to sorted). The first picture that comes to mind for a theme is its cliché: write it down as a fourth line and do not take it.
4. **Choose** the one that still reads with every label removed. Write why in one line.
5. **Name the move and the camera.** The move comes from the theme's list (`THEME.md`, "Moves"), the camera from its camera table. They go in the brief as `move` (the move's name, then the camera after a comma) and `concept`. `flow.mjs check` refuses a brief without them.
6. **Choose the first and the last frame from the topic**, not from the starter: the theme's `STYLE.md` §11 lists openings and endings far from its demo (the number first, an empty grid filling, one tile left lit).

A benchmark helps more than any rule: name one piece of motion work that does this kind of picture well, and write what to learn from it (pacing, how the camera carries the idea) and what not to take (its shapes, its marks, its shots).

## 2. Not the starter again

The theme's starter shows the engine's finish. It is not a layout to copy.

- Compare the flow with the starter on five points: layout, first frame, the move, the camera path, the last frame. At least three differ.
- On a page, neighbours differ on the same five points, and no move is used by more than two flows (G10). `route` (a point of light on a wire between boxes) is one move, for a real route with three or more stops.
- A page of several flows uses at least three different camera behaviours.

## 3. Shape

A flow has time for one turn. These are the common shapes; take the one the picture needs.

| Shape | First part | Turn | After |
|---|---|---|---|
| Problem to order | The mess builds, faster and faster | One action | Everything lands; empty space |
| Reveal | One small thing, close | The view opens or the light crosses | The whole, readable |
| Catch | Things in motion | Everything stops | One item picked out, the rest released or greyed |
| Count | Units arrive one per beat | The last one lands | The number locks |

- Frame 0 is never empty: it already shows the stage or the first element. The render holds the last frame 1.2 s and loops, so the cut from last to first must read as "again", not as a glitch.
- The turn sits between 45 and 65% of the duration. It is the frame someone would screenshot.
- **Vary the pace.** One clear acceleration, or one stop. A flow that moves at one even speed has failed. Fast is made with fewer things to read, not by cutting before they are read.
- Nothing stands still for 0.75 s before the last half second, except a freeze that is the turn itself, and then the camera moves through it.

## 4. Performance

Things act; they do not slide.

- **Anticipation, action, follow-through** on the move that matters: a wind-up of at least 8 frames, a contact of 2 frames, a spring back that overshoots once.
- **Arrivals are short and typed**: 0.2 to 0.3 s, one kind of entrance per kind of element (files drop and bounce, cards slide, windows pop). Arrivals land with one small overshoot and settle at once.
- **Leaving is designed.** An element retracts, collapses to a line, shrinks into the thing that replaces it, or is cut. Nothing only fades.
- **Flights curve.** Elements of one kind bend the same way and do not cross; a fast flight gets motion blur or a trail.
- **Quantity is generated, not drawn.** Dozens or hundreds of items come from a rule and a seed (`mulberry`), then are trimmed or padded to fill the grid exactly: a grid with holes reads as a mistake.
- **One living element** may carry the scene (a caret, a dot, a ticket): it blinks, hesitates, winds up, presses.

## 5. Camera

- The camera has a reason, and the reason is the idea: a pull-back shows how much there is, a push-in says "this one", a dive goes inside a detail, a lateral track reads an order, a top-down plan shows a system, a return to the first framing shows what changed.
- Move it as far as the idea needs, in one direction, eased, zoom interpolated in log space. A camera that drifts a few percent adds nothing: lock it.
- Everything that follows a subject goes through one world-to-screen function (the engine's camera): never type screen coordinates for something that lives in the world.
- At the turn the subject fills at least a third of the frame height.
- The last frame holds the whole finished state, readable, nothing needed outside it. Check the edges at the furthest point of the move.
- No fades between framings and no blank frames. A change of framing is something on screen growing to fill the frame, or the frame shrinking into it.

## 6. Frame, words, colour

- Fill the frame at the turn; a margin of about 80 px stays clear. Generous empty space is right before and after the turn, when one thing is the subject.
- At most four strings the viewer must read. Each Korean string at most 14 characters, each Latin string at most 28. At least 28 px for anything read, at least 44 px for the main line. Smaller text is texture and is not registered.
- Draw must-read text with `say(g, read, id, text, x, y)` from `/core/flow.js`, or register its box with `read(id, text, x, y, w, h)`. Text still on screen at the end also counts the 1.2 s hold.
- Use the tool's real names. Lines the viewer need not read are bars, not placeholder sentences.
- One accent, on what the tool is or does at this moment. If two things carry the accent, one is wrong. A problem colour, where the theme has one, exists only while the problem does and never returns after the turn.
- When the flow sits on a page, take the page's accent if the theme allows another hue.

## 7. Looking

Never judge a flow from its code.

- `sheet` shows rhythm: the twelve frames differ from their neighbours, and the pace changes somewhere.
- `still <t>` every 0.2 s across the turn shows the performance: the wind-up is visible, the landing overshoots, nothing teleports.
- `still` at the turn and at the end shows finish: edges inside the frame, no text over a line, no label covering the move.
- Put the last frame beside the theme's starter poster and beside its neighbours on the page. If it looks like either, go back to section 2.

The failures seen most: the subject too small or against an edge; too dark to read, or a colour on the same colour; a label over the subject; a turn too fast to understand; a follow effect that does not track after the camera moved; every flow on the page with the same boxes.
