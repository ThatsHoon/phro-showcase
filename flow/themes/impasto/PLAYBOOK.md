# impasto: playbook

For whoever decides what a page shows. How to draw it is in `THEME.md`.

## Sensibility

Thick oil paint, put down in few decisions. It feels warm, physical and slow, like standing in front of a canvas while the light changes. A viewer expects mood and one clear idea, not information. It asks to be looked at rather than read: big calm planes, one sharp subject, and colour that means something when it arrives.

## Tells well

- A change from dull to alive: every stroke holds a grey and a colour version, so the turn is the paint itself being re-laid.
- One thing that matters among many: a single object at full chroma in a grey painting cannot be missed.
- A route or a history: a moving thing leaves dabs along its path and the path stays as paint.
- A moment of recognition: dropping the light to a grazing angle makes the same picture suddenly deeper.
- A new version over an old one: a paint-over sweep lays the next picture across the last.

## Tells badly

- Anything with labels, values or interface detail: the knife carries letters only at title size.
- Many small independent motions: paint that moves everywhere boils, and the medium's rule is that still paint stays still.
- Quick lists and fast cuts: a plate takes time to read and each one is expensive to lay.

## Storyboards

**The grey room.** Motif: one room, grey; in each flow one object receives colour and keeps it. First flow: the whole room in grey, one warm object entering. A typical turn: the object touches something and the colour wave spreads only as far as that thing. Last flow: the wave is allowed to cross the entire room, the light rakes once, and the first frame is back in full colour. Camera: the same wide every time, then one slow push at the end.

**One object, many hands.** Motif: a single made thing (a bowl, a boat) carried through the stations that shape it, one painted plate per station. First flow: a macro slide along ridges of paint that pulls back to show they are the object. A typical turn: a paint-over sweep lays the next station across the last while the object stays where it is. Last flow: the object alone on a calm plane, finished, the title knifed in beside it. Camera: macro, then medium shots, ending locked.

**From above.** Motif: an overhead plan of a place where every moving thing trails its colour. First flow: an empty grey ground and the first dab. A typical turn: two trails meet and their crossing becomes a new colour. Last flow: the camera cranes out and the trails together are one legible figure. Camera: straight down throughout, rotating slowly, one crane-out.

## A developer tool in this theme

- A queue: grey fruit in a row on a table; the one being served is in colour.
- A check: the light. What passes catches the raking light on its ridges, what fails stays flat and grey.
- A graph: trails of dabs between objects on a plan seen from above.
- A rule: the edge between two shape groups, which no stroke is allowed to cross.
- A search: a colour wave spreading from one point until it reaches the thing looked for.
- A count: dabs laid one per beat in a row, the total knifed in as a title.

## Refuse

- A rainy street with lamps reflected in wet stone: the demo's set and the genre's postcard. Paint an interior, a table, a plan.
- Swirling skies and strokes that crawl: that is a filter, and it breaks the rule that still paint is still.
- A sunset gradient behind a silhouette: gradients here are steps between strokes, and the chroma belongs to the subject.

## Needs

- Fonts: `"Noto Serif KR"` 900 and 600 (installed). Titles of 150 px and more are knifed; anything smaller is a crisp caption.
- No captures or photographs. Each place is a flat reference illustration drawn in code (`Ref`), three values at least, then turned into strokes.
- WebGL2 with float render targets. Use `makeKnife({ ss: .5 })` and `lay(key, fn)`; keep a reveal or paint-over under about 1.5 s per flow, since those frames are the slow ones.
- One subject colour per flow, decided before the plate is drawn.
