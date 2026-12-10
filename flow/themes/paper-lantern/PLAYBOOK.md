# paper-lantern: playbook

## Sensibility

A lamp someone keeps on a shelf: cut card in a shallow box, glowing from behind. It is slow, warm and quiet, closer to a bedtime story than a demo. The viewer expects a small world to wake up, and watches the light rather than the shapes, because the light is the only thing that really changes. It asks for patient attention and rewards it with one moment where something comes on.

## Tells well

- **Something wakes up.** A service starting, a first request, a build going green: the lamp turning on is this medium's native event.
- **One reaching many.** A single action that spreads (a broadcast, a sync, a deploy to many hosts): windows lighting outward from one house read at once.
- **Far and near.** Distance, layers of a system, a request travelling through tiers: the stack of sheets is depth you can see.
- **Something carried.** An input brought from outside and taken in: a lantern on a road needs no label to be understood.
- **Calm, finished state.** Work that winds down cleanly: windows going out one by one, the last light left on, says "done" without a checkmark.

## Tells badly

- **Numbers and comparisons.** A table, a benchmark, a count in digits: the medium has no grid and no precise scale, and glow blurs small marks.
- **Speed and volume.** Thousands of events per second or a busy dashboard: paper moves slowly and a crowded box reads as noise.
- **Exact interfaces.** Screens, code, forms: anything that must be read character by character fights the grain, the blur and the warmth.

## Storyboards

**1. One village, one evening.** Motif: the same village box, seen at different hours. The first flow opens dark with one lit window. A typical turn: a lantern or a cart arrives and the light passes from it into a house, then spreads. The last flow ends with every window lit and then, one by one, all but one going out: the work is done, one light stays on for the next request. Camera: from a wide frontal view of the box in flow one, slowly closer each flow, to a macro of the last window, then a pull back to the whole lamp.

**2. Down the stack.** Motif: a vertical stack of places (sky, roofs, street, cellar), one per flow. Flow one opens on the sky with a moon. The turn of each flow is a light that drops to the layer below (a lamp lowered on a rope, a beam through a hole). The last flow ends at the bottom, where the light pools on the floor and lights the whole box from beneath, answering the moon of the first. Camera: a tilt downward across the page, one sheet per flow, never back up.

**3. Relay of boxes.** Motif: one small lit object (a lantern, a letter with a glowing seal) handed from box to box, each box a different colour ladder (blue night, amber desert, green forest). Flow one opens with the object being lit. The turn is the hand-off: the object leaves one box at its edge and enters the next. The last flow brings it into a box where every ladder colour appears in one stack, the object set down in the middle. Camera: lateral travel throughout, left to right, faster in the middle flows and settling at the end.

## A developer tool in this theme

- **Queue** → lanterns waiting on a road outside a house, entering one at a time through the door.
- **Check / test** → a window that lights warm when it passes; one that stays dark is the failure, no red needed.
- **Graph / dependencies** → houses on several sheets joined by paths; a light runs from house to house and each lights in turn.
- **Rule / policy** → a cut-out gate or arch on the front sheet; only what fits through its shape passes the light.
- **Search** → a lantern moving across a dark village, windows lighting briefly as it passes, one staying lit where it stops.
- **Count** → windows lit in a row of houses; the number is how many are warm, shown once as a paper strip.

## Refuse

- **The moonlit village postcard with nothing happening.** Pretty and empty. Make a light change in every flow, and make that change the point.
- **The night train with lit windows.** It is the library demo's film. Carry light some other way (a lantern, a boat, a kite, a bucket of embers).
- **Labels floating over glows.** Words over a lamp wash out and look pasted on. Make words paper strips on the dark front band or in a dark sky, away from every light.

## Needs

Fonts: `"Noto Serif CJK KR"` (installed) for Korean strips. Material: none; every sheet is drawn in code. Rendering: three.js from `/vendor/three` and a software WebGL browser, so a flow keeps about eight sheets, renders the box at 2/3 size, and expects `check` to take minutes, not seconds.
