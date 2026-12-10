# colored-pencil: playbook

## Sensibility

A picture-book science plate being drawn in front of you. It is patient and warm: blank paper fills with pencil, layer after layer, and the viewer feels a hidden half of something being explained by someone who has looked closely. It promises "here is what is underneath, and it makes sense". It asks for the calm attention of reading a plate in a book: one thing at a time, discovered rather than announced.

## Tells well

- What happens out of sight: the cutaway puts the hidden half on the same page as the visible one.
- Something that grows or spreads: growth drawn outward and white threads make extension the native gesture.
- One item carried through a system: a grain on a thread, followed by a trucking camera, reads as a journey with a destination.
- Layers, levels, stacks: the horizon sweep colours one band after another, so an order of layers explains itself.
- A change of scale: the magnifier goes from the whole to one detail and back without a cut.

## Tells badly

- Speed, urgency, failure under pressure: drawing-in takes about a second per surface; the medium cannot hurry.
- Dense interfaces, numbers, many labels: one tag per subject, and small text turns into hatching.
- Abstract logic with no physical place (state machines, permissions): the style needs a body to cut through.

## Storyboards

**1. The dig.** Motif: one cutaway, deeper each flow. The first flow opens on the blank half (a meadow over paper). Each flow sinks a level and colours one horizon; its turn is the thing found in that horizon being drawn in full. The last flow pulls back over the whole profile, every horizon drawn: the blank half of the first flow is now the plate. Camera: down a little more each flow, then one long rise at the end.

**2. The grain.** Motif: one amber grain. The first flow opens already inside the magnifier, close on the grain at its source. Each flow follows it one stretch along a different structure (root, pipe, thread); the turn is the handoff where it passes from one to the next. The last flow closes the magnifier and shows the whole route drawn in white over the wide cutaway. Camera: trucks sideways in every flow; only the last one leaves the grain.

**3. Focus moves.** Motif: one fixed wide plate. The first flow shows the whole plate as a pale wash. Each flow brings one part to full drawing while the rest stays wash; its turn is the focus passing from one part to the next. The last flow brings everything to full at once, the plate finished. Camera: almost locked, one small push per flow, back to the opening framing at the end.

## A developer tool in this theme

- A queue: grains lined up along one thread, the front one entering the root.
- A check: a magnifier on one joint; inside, the detail is drawn in, or stays a wash if it fails.
- A graph: white threads spreading from one node to the roots of several others.
- A rule: a horizon line; what sits above it is drawn, what sits below stays paper.
- A search: the camera sinking through layers until one buried thing is drawn in full.
- A count: pebbles or seeds drawn in one by one along a horizon, each a stroke group.

## Refuse

- A tree with roots as "the system": the demo's own picture. Pick another body: a pipe under a street, a seed, a riverbed, a section through a wall.
- A tag on every part, like a textbook worksheet: one tag per subject, the rest is drawing.
- A magnifier used as decoration on a static frame: it is a change of scale and must carry the camera in or out.

## Needs

- `"Noto Sans KR"` for tags.
- three.js and WebGL (in the plugin); software rendering at 2/3 size, about four G-buffer passes and one pencil pass per view, so keep one view at a time except during a magnifier.
- No material: the world is built from primitives in code.
