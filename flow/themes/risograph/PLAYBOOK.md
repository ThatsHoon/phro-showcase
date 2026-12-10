# risograph: playbook

## Sensibility

A risograph print feels made by hand in a small room: cheap, warm, a little wrong, and proud of it. The viewer expects few colours, big flat shapes and a lot of paper, and reads every extra ink as an event. It asks for slow, forgiving attention: nothing is sharp, so the picture must be simple enough to read through dots and grain. Its feeling is friendly and everyday, never urgent or technical.

## Tells well

- A thing that gains parts over time: each stage is a new plate, so "more" is literally another ink.
- Two things whose meeting is the point: two inks make a third colour only where they overlap.
- Something missing that later arrives: a bare-paper shape waits in a printed field for its plate.
- A moment of doubt that resolves: plates drift apart during a hold and snap into register.
- One of many: the frame turns out to be a sheet on a stack, so a single run becomes a series.

## Tells badly

- Dense or exact information (tables, code, real UI): dots and misregistration eat small type and thin lines.
- Speed, alarm, failure states: three soft inks have no red-alert colour and nothing here is abrupt except a cut.
- Many separate categories: there are only three inks; a fourth category has no colour left.

## Storyboards

**One sheet, three passes.** Motif: the same scene printed again with one more ink in each flow. First flow opens in one ink, the scene complete as a silhouette with one bare-paper hole. A typical turn is a roller sweep crossing the frame and changing every colour it passes. The last flow lands the third plate; the bare hole from the first flow is finally filled. Camera: locked for the whole page, then one pull back at the very end to show the paper edge.

**Two inks in dialogue.** Motif: one subject is only blue, another only pink; they never share a frame until the end. First flow opens on the blue subject alone crossing a wide empty sheet. A typical turn is a hard cut on a matching flat shape from one subject's world to the other's. The last flow puts them over each other and the overlap, a colour seen nowhere before, is the answer to the first flow's lone ink. Camera: lateral tracking in opposite directions for the two subjects, locked when they meet.

**Subtraction.** Motif: the page starts at full overprint, crowded and dark, and loses a plate in each flow. First flow opens on the densest frame of the page. A typical turn is a plate lifting off (its gate closes on a beat with a kick) and the picture getting lighter and clearer. The last flow ends in one ink: a single line or shape, which was inside the first frame all along. Camera: starts close inside the dots, ends wide on mostly paper.

## A developer tool in this theme

- A queue: sheets waiting in a feed tray, one drawn in at a time under the roller.
- A check: registration. Plates out of line is "not yet"; the snap into line is "passed".
- A graph: flat shapes whose overlaps are the edges; the overlap colour shows what two nodes share.
- A rule: a stencil. A bare-paper cut-out that only lets ink through in its own shape.
- A search: a push into a halftone field until one dot, the match, is the size of the subject.
- A count: a stack of printed sheets growing at the frame's edge, one per pass.

## Refuse

- A sun disc over a horizon with a small figure: the library's own poster. Use the flow's real subject as the big flat shape.
- A noise filter over ordinary flat graphics: every colour must come from plate densities, or it is not a print.
- CMYK-style colour separations sliding together as a logo sting: use plates to say something (a stage, a meeting, a lack), not as an entrance effect.

## Needs

No material. Fonts: a heavy Korean sans (`"Noto Sans KR"` 900). WebGL2 (the print shader); one print pass per frame at frame size. Choose the three inks and what each one means before drawing; decide what the one-ink frame looks like first.
