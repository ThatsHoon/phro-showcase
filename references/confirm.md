# Confirm the direction

Nothing is captured for the page, drawn, recorded or composed until the user has confirmed two things in writing: which flow of the product the content is built around, and how the scenes will tell it. A run that skipped this makes work the user then throws away.

The code holds this: `check.mjs` (G16) stops the build, and `keyvisual.mjs`, `record.mjs cut` and `frames.mjs collect` refuse to write, while `direction.md` is unconfirmed or was edited after the user's word.

## When

After the appeal table is agreed and the scenes are drafted as text (a service's storyboard, a tool's scenario, a material run's briefs), and before the first capture or drawing made for the content. Exploring the product to understand it comes before and needs no confirmation.

## What to write

`node S/direction.mjs init <run>` writes `direction.md`. Fill it in the user's language, short enough to read in a minute:

- `Key flow`: the one path through the product the content is built around. Where the user starts, what they do, what they hold at the end, with the real value you saw. Then one line on why this flow and not the runner-up, naming the runner-up.
- `Direction`: the scenes in order, one line each with why it sits there. Who the viewer is and what should have changed in their mind by the last scene.
- `What will be made`: the page, the frames and their formats, a key visual and which condition of `keyvisual.md` calls for it, a clip. For each, the scene or piece it is built from.
- `Theme`: for a run that draws flows, the theme the user chose and the candidates whose starter frames they were shown (`skills/flow/references/themes.md`). `None` when nothing is drawn. A run with flows and no `Theme` fails G16.
- `Left out`: what the product does that this content will not show, and why.
- `Not sure`: the one or two choices you would make differently on the user's word. This is what they should look at first.

Every line comes from what the run has seen or the source files say. A flow you have not operated to its result is not the key flow.

## How to ask

Show the text of `direction.md` to the user as it is, with the `Not sure` items first, and wait. Do not start the next step while waiting, and do not take silence, an earlier "go ahead" about something else, or your own judgment as their word.

- They agree: `node S/direction.mjs confirm <run> "<their words>"`. The words are theirs, quoted.
- They change something: edit `direction.md`, show the changed part, and confirm when they agree.
- Nobody can be asked (an unattended run): stop here and report `direction.md`. The exception is a user who said beforehand, about this run, to proceed without asking; then their words are the `said`.

## Afterwards

`direction.md` is the record of what was agreed. When the run later finds that the direction has to change (the key flow cannot be captured, the visual review calls for a key visual that was not listed, a scene is dropped), edit the file and ask again; the old confirmation no longer counts. A change that stays inside what was agreed (a retake of the same scene, a caption reworded) needs no new word.

`node S/direction.mjs check <run>` says whether the run may make things.
