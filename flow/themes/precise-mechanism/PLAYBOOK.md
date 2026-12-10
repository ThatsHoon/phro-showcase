# precise-mechanism: playbook

## Sensibility

An engineering plate that runs: a real machine built in 3D, matte and flat-shaded on a pale ground, each subsystem in its own muted colour and one red-orange for the part that matters now. It feels calm, exact and honest; nothing is decoration, and every turn of a wheel is the true ratio. The viewer expects to understand how something works and to be able to trust the numbers. It asks for focused, almost studious attention, one label at a time.

## Tells well

- **How a pipeline is wired.** Colour by system makes the organisation readable before a word: input, transformation, control.
- **Where the force goes.** The dye travels from where energy enters, part to part, so a data path or a call chain becomes visible flow.
- **A ratio or a multiplier.** Gears turn by their true tooth counts; "1 turn in, 7.5 out" is shown, not claimed.
- **What one component does.** Explode by system and pull one layer out: the machine misbehaves without it, which says its job.
- **The single critical moment.** True slow motion into one contact (a latch, a pawl) is the place to show a lock, a gate or a check.

## Tells badly

- **Feelings and people.** There is no face and no warmth in the plate; a story about users or teams comes out cold.
- **Things with no structure.** A flat list of features or a loose idea has no mechanism to cut open, and inventing one misleads.
- **Fast, busy screens.** Fine teeth flicker if spun fast; the medium needs slow, legible motion and few labels.

## Storyboards

**1. The fault hunt.** Motif: one machine that misbehaves, cut open a little more each flow. Flow one opens on the closed housing, something visibly wrong (a pointer that overshoots). Each flow's turn removes one system or cuts one more wedge until the culprit shows in the accent. The last flow puts everything back with the cut kept and the pointer landing true, answering the opening fault. Camera: an orbit that tightens flow by flow, then the big pull-out to the whole object at the end.

**2. Follow the force.** Motif: the dye front, picked up where the last flow left it. Flow one opens on the input part already yellow. Each flow's turn hands the colour on through one stage (a mesh, a shaft, a clutch). The last flow reaches the output and the accent, and the camera rises to show the whole coloured path at once. Camera: one long low tracking move broken into flows, skimming the parts, rising only at the end.

**3. One parameter, swept.** Motif: a single control in the accent and a small readout computed from the model. Flow one opens with the control at one extreme and the machine behaving badly. Each flow moves the control a step; the turn is the moment the readout changes character. The last flow leaves the control at its best value with the verdict held. Camera: locked overhead, the reading frame; a short push-in only on the step that matters.

## A developer tool in this theme

- **Queue** → an escapement: work is let through one tooth per beat, the wheel stepping only in its impulse window.
- **Check / test** → a latch or pawl that drops into a notch; in slow motion it either catches or skips.
- **Graph / dependencies** → a gear train: each wheel turns only because the one before it does, coloured as the force passes.
- **Rule / policy** → a cam profile: the follower's path is the rule, every input forced into the same shape.
- **Search** → an indexing table turning stop by stop until the pointer lands on the marked station.
- **Count** → a counter wheel advanced by a pin once per turn of the driver; the ratio is the count, printed as a large number.

## Refuse

- **The pocket watch.** It is the library demo's film. Pick the machine your tool resembles: a gearbox, a lock, a press, a valve.
- **Rainbow gears.** Colouring each part differently destroys the legend. Three system colours, one accent, the rest neutral.
- **Labels on every part.** One primary label, the rest stepped back to grey or gone; text in clear space with a leader, never on a part.

## Needs

Fonts: `"Noto Sans CJK KR"` for Korean labels, `"Liberation Sans"` as the grotesk, `"DejaVu Sans Mono"` for figure lines and readings (the demo's Inter and IBM Plex Mono are not installed). Material: none; the machine is geometry built in code. Rendering: three.js in software WebGL with an outline pass, so a flow keeps the parts few and the teeth coarse enough to stay sharp.
