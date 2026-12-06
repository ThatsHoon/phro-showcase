# Frames

A site lays work out in slots of different shapes: a wide hero, a square tile, a portrait card, a banner strip. One capture cropped five ways is not five pictures. A frame is the same scene composed again for each shape: which pieces are in it, which is largest, what is cut away.

A frame carries a claim and a value. When the slot prints its own words beside the image, or no single scene can stand for the project, the slot takes a key visual instead (`keyvisual.md`).

Done after the appeal table is agreed and the scene's material exists (the captures of a service, the flows of a tool, the stills of a project that has only material). Frames are made with the `phro-showcase:flow` skill; this file says what goes into them.

## 1. Formats

`node S/flow.mjs formats` prints them.

| Format | Ratio | Canvas | Slot on a site |
|---|---|---|---|
| `wide` | 16:9 | 1920x1080 | hero slide, split section, detail gallery |
| `square` | 1:1 | 1080x1080 | card tile, thumbnail |
| `portrait` | 4:5 | 1080x1350 | shelf card, spotlight |
| `tall` | 2:3 | 1080x1620 | poster column, phone-height card |
| `banner` | 3:1 | 2400x800 | banner strip |

Not every scene needs every format. Decide from where the scene will sit:

- The strongest core point: `wide`, `square`, `portrait`. Add `banner` when the site has a strip.
- Each further core point: `square`, and `portrait` if the site shelves projects as cards.
- A supporting point: none, or `square` only.
- `tall` only when a slot of that shape exists.

## 2. One scene, one brief

`node S/frames.mjs init <run> <id> <format,format> --kind <kind>` makes `frames/<id>/frame.md` and one flow folder per format (`frames/<id>/<format>/`), each started from the theme's frame starter with the canvas of its format.

`frame.md` is filled before any drawing. It holds what all formats share:

- `kind`: one of the kinds in section 4.
- `claim`: the scene's caption. One line, a verb and what the viewer gets.
- `value`: the one real value the eye lands on, with where it came from (the capture, `facts.md`, a `path:line`).
- `lead`: the piece that shows the payoff, and the region of it that holds the value.
- `side`: the piece that explains the lead. A second side only for `tall` and `banner`.
- `words`: at most 4 strings the viewer reads, each with its source.
- `accent`: the page's accent (`style.json`), or the project's own colour when the frames go to another site.
- `motion`: `loop` when the composition's own motion explains something (a value arriving, a route travelled); `still` when the pieces already say it.

Then one line per format: which pieces are in, what is cropped away. Section 4 gives the default for each kind; write down only what differs and why.

## 3. Pieces

A frame is built from pieces that exist. Nothing is redrawn from memory.

| Piece | Where it comes from | Rule |
|---|---|---|
| A UI container | `capture.mjs` with `parts` on the shot: `{ "id", "crop": "<selector>" }`. The part PNG is in `shots/`. | Crop at a boundary the UI has (a card, a panel, a table), never mid-element. The site's navigation, ads and footers are not pieces. |
| A whole screen | the shot's own PNG | Only as a `wide` lead, and only once per project. |
| A video frame | `node S/frames.mjs grab <video> <seconds> <out.png>` | Take it at the turn of the action (the gripper closed on the object, the result on screen), not the first frame. Name the second in `frame.md`. |
| A diagram or photo from a deck | export the slide, then crop to the diagram | The slide's title, page number and logo are cut off. Slide text is retyped as one of the `words`, never shown as a picture of text. |
| A tool's real output | `output/<file>` of a plugin run (G15) | Shown as it is. A mock-up is not a piece. |
| A drawn flow | `flows/<id>/out/poster.png` or the flow itself | A tool's `wide` frame is its flow. Other formats take the flow's finished state, redrawn for the shape. |

Copy each piece into the format folder's `assets/` under the name the flow loads (`assets/lead.png`, `assets/side.png`). A frame whose asset is missing fails `flow.mjs check`.

Before composing, measure each piece against its zone: the value's text has to be at least 28 px tall in the frame. If it is not, crop the piece tighter around the value (a smaller `crop` selector, or `zoom` and `focus` in `picture`), and if that removes the context that makes the value mean something, the value goes into the pill and the piece shows the context.

## 4. Composition by kind

`zones(kind)` in `/core/flow.js` gives the rectangles for the format the folder was started in: `note` (the words), `lead`, `sides`. `solo` has no side, `pair` one, `trio` two. In `wide` the sides sit left of the lead; in `banner` everything is one row with the note first; in `square`, `portrait` and `tall` the lead sits under the note and the sides under the lead.

### service-result: the service works something out

A calculator, a simulator, a comparison, a ranking. Pieces: the input the user set (I), the result with its number (R), the breakdown that explains the number (B).

| Format | Zones | In the frame | Cut away |
|---|---|---|---|
| `wide` | `pair` | I at the side, R as lead. A wire runs I to R, the value is marked on R and repeated in the pill. | B, the page chrome |
| `square` | `solo` | R alone, cropped to the value and the labels beside it. The claim above. | I, B |
| `portrait` | `pair` | R as lead, B under it. On a card what the user gets matters more than what they typed. | I |
| `tall` | `trio` | R, then B, then I smallest. | nothing |
| `banner` | `trio` | I, B, then R as lead at the right end. No pill when the value is already 40 px or taller in R. | labels under 20 px |

- I shows only the controls that were changed from their defaults. A form of twenty fields is cropped to the three that mattered.
- The mark rectangle comes from the part's own geometry (`explore`'s `box`, or measured on the PNG), so it wraps the whole number and its unit.
- The value in the pill is the value in the capture, digit for digit.

### service-made: the service makes something

A reading, a report, a generated image, a plan. Pieces: what the user chose or asked (Q), the thing made (M), one detail of M that shows its quality (D).

| Format | Zones | In the frame | Cut away |
|---|---|---|---|
| `wide` | `pair` | Q at the side, M as lead. | D |
| `square` | `solo` | M, cropped to its most telling part (a card spread, the report's first heading and paragraph). | Q |
| `portrait` | `pair` | M as lead filling the width, D under it. Long text shows its first screenful and fades at the bottom edge of its box. | Q |
| `tall` | `trio` | Q, M, D in the order they happen. | nothing |
| `banner` | `pair` | Q small, M wide. | D |

- The mark sits on what was made, not on a button. No pill unless M contains a value.
- Text inside M has to be readable (28 px) in at least one format; that format is the one linked from the project page.

### service-board: the service is a place to work

A board, a map, a deck of cards, a dashboard the user keeps open. Pieces: the board in a populated state (P), one item opened (O), the control that changes the view (C).

| Format | Zones | In the frame |
|---|---|---|
| `wide` | `pair` | O at the side, P as lead with the opened item marked. |
| `square` | `solo` | P cropped to a dense quarter that still reads as the whole. |
| `portrait` | `pair` | O as lead (it reads at card size), P under it. |
| `tall` | `trio` | P, O, C. |
| `banner` | `solo` | P across the full width, cropped to a horizontal band. |

- A populated state means real items with real values. An empty board is not a piece.

### tool-workflow: a plugin, a skill pack, a CLI

There is no screen. Pieces: the request as the user types it (IN), the steps decided by code (GATE), what the user holds at the end (END, the tool's real output).

| Format | What it is |
|---|---|
| `wide` | The scene's own flow, drawn in the page's theme (`flows/<id>`). Nothing new is made. |
| `square` | END alone: the report, the verdict, the generated file, with the one line that matters marked. Drawn as a frame with the real output as lead. |
| `portrait` | `pair`: IN as a one-line chip in the note zone, END as lead, GATE's verdict as the pill ("통과", "차단"). |
| `tall` | `trio` as a vertical route: IN, GATE, END, joined by one wire the pulse travels top to bottom. |
| `banner` | `trio` left to right: IN, GATE, END. The same wire, horizontal. |

- Theme: `dark-keynote` is the only theme drawn for every format. A page whose flows use `whiteboard` or `iso-infographic` keeps those for `wide` and uses `dark-keynote` frames for the other shapes only when the site's tiles are dark or neutral; otherwise make `wide` only and say so.
- Every word comes from the repository with its `path:line`. An illustrative output is tagged "예시" with `P.tag`.
- GATE is drawn as code deciding (a chip that lights, a tick or a block), never as a person or a chat bubble.

### material: only a deck, photos and footage exist

A robot, a hardware build, a finished team project. The product cannot be opened, so the frames are made from what was recorded. Pieces: footage of the thing working (F, a grabbed frame), the screen the operator saw (S), the system diagram (G), one measured number from `facts.md` (N).

| Format | Zones | In the frame | Cut away |
|---|---|---|---|
| `wide` | `pair` | S at the side, F as lead: what the operator sees, what the machine does. N in the pill, on the part of F it measures. | G |
| `square` | `solo` | F alone, cropped to the machine and the object it acts on. N in the pill. | S, G |
| `portrait` | `pair` | F as lead, G under it. | S |
| `tall` | `trio` | F, S, G. | nothing |
| `banner` | `trio` | G, S, then F as lead. | N if it has no place on F |

- F is a moment, chosen by second: the frame where the action is unmistakable. Motion blur, a hand in front of the lens or a subtitle burned into the footage rule a second out.
- N needs its condition (`facts.md` gives it). A number without one stays out of the frame.
- `motion: still` is the default. The site already loops the footage; the frame's job is to relate the pieces. Choose `loop` only when the wire from S to F explains a cause (a command sent, then the arm moves).
- A team project marks whose work the piece shows when it is not the maker's own.

## 5. Make each frame

For each format folder, follow the `phro-showcase:flow` skill from its step 3:

1. Put the pieces in `assets/`. Edit the top of `flow.js`: `KICKER`, `CLAIM`, `VALUE`, the `LEAD` and `SIDE` entries (`focus`, and `mark` as x, y, w, h in 0..1 of the lead image).
2. Change the `zones` kind and what is drawn in each zone to the row of section 4 for this kind and format. Keep the starter's structure.
3. `node S/flow.mjs still <dir>`: open the poster at full size. The value is readable, the mark wraps it, no piece is cut mid-element, the note does not touch a panel.
4. `node S/flow.mjs check <dir>`, then `node S/flow.mjs render <dir>` when `motion` is `loop`.
5. Put the posters of all formats of one scene side by side. They have to read as one scene: the same claim, the same value, the same accent.

Formats of one scene do not depend on each other; each may go to a clean subagent with `frame.md`, the format's row from section 4 and the skill's path. Look at every poster yourself before using it.

## 6. Hand over

`node S/frames.mjs collect <run>` copies each checked frame to `site/frames/<id>-<format>.png` (and `.mp4` when rendered) and writes `site/frames/frames.json`: id, format, ratio, size, files, the shot's claim and appeal point, the words drawn. A frame edited after its check is left out and named.

A site reads `frames.json` to fill its slots. For phro-net, each project in `projects.js` takes `media: { wide, square, portrait, banner }`, each `{ img }` or `{ vid }`, from the strongest core scene.

## Checks before reporting

- Every format of a scene shows the same value, and it is the value in the source.
- No frame contains a piece that section 3 rules out (navigation, a slide title, a mock-up).
- Text the viewer must read is at least 28 px in the frame, in every format it appears in.
- `collect` printed `OK`.
