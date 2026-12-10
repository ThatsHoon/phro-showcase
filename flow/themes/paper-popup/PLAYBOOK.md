# paper-popup: playbook

## Sensibility

A pop-up book open on a real desk: flat, saturated paper cut-outs with thick white borders standing on the page, lit by a real lamp and seen through a macro lens. It feels playful and handmade, a children's book that turns out to be a small working machine. The viewer expects pieces to spring up, fold away and be pulled by tabs, and watches for the next trick. It asks for light, curious attention: every change is a physical event with a snap.

## Tells well

- **Before and after.** A page turn is a scene change the viewer feels in their hands; old pieces fold down as new ones spring up.
- **Something built up step by step.** Pieces rising back to front, one after another, show assembly without a single arrow.
- **A switch with a visible effect.** A pull-tab, a hinged door, flipping slats: the mechanism itself is the event, cause and effect in one frame.
- **A rough draft becoming finished.** A pencil-grey page turning into a coloured one says "this got done" at a glance.
- **Product meets real life.** The edge of the page: a paper thing stepping onto the real desk, or a real object entering the story.

## Tells badly

- **Precise data.** Charts, numbers, tables: paper pieces wobble and blur at the macro lens, and nothing in the medium has a scale.
- **Serious or technical tone.** Security incidents, outages, legal terms: the cheerful book undermines the gravity.
- **Long, continuous processes.** Streaming, gradual change: the medium speaks in snaps and turns, not in smooth curves.

## Storyboards

**1. The almanac.** Motif: one spread per stage, every flow ending with its mechanism left running. Flow one opens with the book closed on the desk, then the cover swings up. A typical turn is a page turn: old pieces fold, new ones rise. The last flow shows a page full of running tabs and closes the book slowly, answering the opening. Camera: starts high over the desk, drops to eye level with the paper for the middle flows, and rises back to the desk at the end.

**2. One spread, pulled again and again.** Motif: the same scene and the same pull-tab; each flow pulls it one more step. Flow one opens on the bare spread with a tab sticking out of the page edge. The turn of each flow is a pull: slats flip, a door opens, a piece slides into place. The last flow pulls the tab all the way and every mechanism moves at once. Camera: locked three-quarter view of the whole spread, moving closer by a little each flow.

**3. Out of the book.** Motif: one small paper character or object that travels through the pages. Flow one opens close at its height on the first spread. The turn is that it crosses something: a gap, a gutter, a turning page. The last flow brings it over the page edge onto the real desk under the lamp. Camera: eye-level macro tracking inside the book, then a reverse shot past the page edge to the blurred room for the ending.

## A developer tool in this theme

- **Queue** → paper cards standing in a row along a path, each folding down as the front one is handled.
- **Check / test** → a hinged door or flap: it opens on a pass, stays shut with a red tab on a fail.
- **Graph / dependencies** → pop-up pieces joined by paper strings hung from the backdrop; pulling one lifts the others.
- **Rule / policy** → a cut-out gate on the path; a piece that fits its shape slides through, one that does not bumps and stops.
- **Search** → a sliding strip behind a window in the page; it slides until the matching picture shows through.
- **Count** → stars or flowers popping up one by one on the page, each with a snap, the total held on a paper sign.

## Refuse

- **The enchanted forest with a sprite.** It is the library demo's film. Use the tool's own world: a workshop, a post office, a kitchen.
- **A pop-up book that just opens and sits there.** Opening is a ritual, not the content; something must change on the page after it.
- **Text printed on the page as paragraphs.** Words belong in speech bubbles, a paper sign or a banner; one short line, never a block.

## Needs

Fonts: `"Noto Sans CJK KR"` for bubbles and signs (the demo's rounded faces are not installed). Material: none required; the room is a code-drawn desk and three's `RoomEnvironment`, not a photo. A flow can put a project's own capture on a paper card or a page with `loadImage`, as a picture inside the book, but nothing in the theme depends on it. Rendering: three.js and software WebGL, so a flow renders at 2/3 size, keeps one shadow-casting light and about twenty pieces, and passes print() a key of its casters' state.
