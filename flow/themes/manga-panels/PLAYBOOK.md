# manga-panels: playbook

## Sensibility

A printed manga page that has come alive: ink, paper, dots and one red. It feels fast and loud on the beat and very still in between, and it makes the viewer read, panel by panel, in an order the page dictates. Its time is cut, not tweened: a new panel is a new moment. It asks for the attention of a reader turning pages, and it rewards it with a hit, a held breath and a spread.

## Tells well

- One decisive moment taken apart (a deploy, a merge, a click): the burst splits one second into numbered cells.
- A series of the same thing (runs, commits, screens): panels on the beat, or gutter travel through a page of them.
- A before and after on real screens: two panels, then a merge into a spread; the captures carry the facts, the page the drama.
- Waiting and then a release (a long job finishing): the empty dashed panel held, then filled on the hit.
- A launch of one thing: the subject in the spot colour breaking the frame, everything else ink.

## Tells badly

- Several equally important subjects: the medium has one spot colour and one subject; the rest becomes grey noise.
- A story with no captures: this port draws no characters; without real screens or stills the page is empty.
- Long readable text or data tables in the captures: screentone and the panel crop make small text unreadable.

## Storyboards

**One second, many panels.** Motif: the same capture, cut finer each flow.
- First flow opens on one wide panel of the capture, the subject in a dashed slot.
- A typical turn: the panel bursts into numbered cells on the beat, each a moment of the action.
- The last flow merges every cell into one spread with the subject breaking the frame, answering the first slot.
- Camera arc: locked page throughout, a single slow push on the final spread.

**The chapter.** Motif: page furniture of a printed book (a chapter title box, page numbers, a colophon).
- First flow opens on a cover being inked panel by panel, a single sound effect on an empty page.
- A typical turn: a push into one point inside a panel cut on an impact frame into the next page.
- The last flow ends on "to be continued" in a box on the last panel, or the colophon.
- Camera arc: pull back from a panel to the page, then gutter travel, then a held page at the end.

**The time stop.** Motif: boiling lines and lettering that freeze.
- First flow opens in motion: speed lines across a capture, sound effects boiling.
- A typical turn: everything stops dead, the spot-colour brackets hunt and lock on one detail.
- The last flow releases the freeze into one quiet panel with no lettering, the subject at rest.
- Camera arc: fast shakes and pans early, a locked frame at the freeze, a slow push at the end.

## A developer tool in this theme

- A queue: an empty dashed slot at the top of a captured list, the next item slamming into it.
- A check: spot-colour brackets hunting over a capture and locking on the line that passed.
- A graph: gutter travel through a page whose panels are the nodes, in reading order.
- A rule: a panel border the subject is not allowed to cross, and the one that breaks it.
- A search: focus lines converging on one cell among many numbered ones.
- A count: the burst, 1 → 2 → 4 → 8 numbered cells, each tagged with its number.

## Refuse

- A hero character drawn in code: the style needs real drawings; use the project's captures and make the screen the protagonist.
- Every panel full of speed lines and sound effects: noise everywhere means no hit. Keep one quiet panel.
- A colour comic: more than one spot colour, or grey gradients for shading. Keep ink, paper, dots and one red.

## Needs

Captures: the flow must be given the project's own screens or stills (`assets/`, loaded with `loadImage`), each printed with `screenImage()` at the size it is shown; mark the one subject in pure red to print it in the spot colour. Fonts: `fonts.css` maps the demo's faces to Noto Sans CJK KR Black, Noto Serif CJK KR Black and Liberation Sans Narrow. No WebGL.
