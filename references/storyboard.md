# Storyboard and look

Done after the appeal table is agreed and the look is chosen, before any shot is captured or drawn in full.

## 1. Read the style

`styles.mjs apply` copies the chosen style's document to `styles/STYLE.md` and writes `style.json` (`theme`: the accent and font the page takes). Read these before writing a shot list.

| Read | Take from it |
|---|---|
| `styles/STYLE.md` §2 Materials & rendering | what a surface is made of: edges, grain, line weight, shadow or none |
| §3 Colour logic | which colour carries meaning, how many accents a frame may hold |
| §4 Type | title size against the frame, weight, where text sits |
| §8 Native moves | the transitions that belong to this medium |
| §9 Pitfalls | what makes this style look fake |
| `${CLAUDE_PLUGIN_ROOT}/assets/styles/library/DIRECTOR.md` §3, §8, §10 | story shape, a reason for every move, the common failures |

Sections on sound, music, voices and film length do not apply.

## 2. Shot list

Written to `shots.md` in the run. One row per capture or flow:

| # | id | appeal point | concept | move | framing | seconds | why this frame |
|---|----|--------------|---------|------|---------|---------|----------------|

- Framing: wide (the whole surface), medium (one panel), close (one value or one control). Three wides in a row is a slideshow; change the framing between neighbours.
- Concept: the picture in a few words, an event and not a diagram (`${CLAUDE_PLUGIN_ROOT}/skills/flow/references/direction.md`, "Concept"). Move: the theme's move that carries it.
- No move appears more than twice on a page, and neighbours differ in move, layout and camera. Read the `move` column down: a column of one word is a page of one diagram.
- Across the page the pace changes too: a busy flow next to a quiet one, one flow that is a single number or a single tile. A page of five or more flows uses at least three camera behaviours.
- One signature shot: the frame a viewer remembers, built on the strongest core point.
- At the key moment the subject fills at least a third of the frame height.
- A capture of a live service has no camera of its own; its framing is the crop and its move is the page's own (the tilted hero, the scroll-linked step).

## 3. Flows (a repository run)

A drawn shot is a flow: one workflow in 3 to 5 seconds, made with the `phro-showcase:flow` skill.

1. From the beat sheet take the workflows worth drawing: every core appeal point's workflow, then the need. A beat that is only a state (the finished report, a list of modes) is still a flow, shown with `play: "still"` when its motion adds nothing.
2. Write one brief per flow to `flows/<shot id>/flow.md`, in the form the `phro-showcase:flow` skill asks for (`concept`, `move`, `in`, `beats`, `end`, `notice`, `words`, `shown`). `words` come from the repository, each with its `path:line`. `end` is the payoff named in `appeal.json`.
3. A workflow with more than three beats is two shots.
4. One theme for the whole page. The same accent in every flow, the one in `style.json`.

## 4. Board

For a service run the captured shots are the board; open them side by side. For a repository run the board is the briefs and the theme's starter frame, then each flow's `out/sheet.jpg` as it is made.

Check against `styles/STYLE.md` §9 and these:

- Read in order, do the frames tell the appeal points without the captions?
- Does any frame leave more than a third of itself empty?
- Do two neighbours share framing and layout?

Send the board with the shot list and the one thing you are least sure of, and wait for the user's word before finishing.
