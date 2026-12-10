# crayon-book: playbook

For whoever decides what a page shows. How to draw it is in `THEME.md`.

## Sensibility

A page somebody is drawing for you, slowly, with a small box of crayons. It feels safe and handmade, and it makes a viewer expect a story with a kind ending rather than an argument. Nothing is precise: the lines wobble, the colour goes over the edge, and that is why it is trusted. It asks for patient attention, because the drawing itself is what happens.

## Tells well

- Something that was there all along: white wax is on the page from the first frame and only the wash shows it.
- A thing being made step by step: outlines grow ahead of the story, so building is the picture.
- A change of state: colouring a shape in is the action (ripe, awake, done), with no arrow needed.
- A small brave act by a small character: child logic and faces on objects make anything a someone.
- A before and after of one place: the same page, then the wash, reads as night falling or a season turning.

## Tells badly

- Speed, load or scale: a crayon cannot hurry, and hundreds of items become scribble.
- Exact values, code or interface text: wax breaks up small letters and the paper has room for one printed line.
- Conflict, warnings or failure taken seriously: everything here is gentle, so an alarm looks like a joke.

## Storyboards

**The colouring book.** Motif: every outline of the finished page is already there in ink from the first flow; each flow colours one area. First flow: the bare outlined page, one crayon starts on the smallest shape. A typical turn: the last row of hatching closes a shape and its face changes drawing. Last flow: the wash goes behind everything and the white-wax word shows what the page was a picture of. Camera: close on each area in turn, then the whole page, locked.

**The path.** Motif: one small character walking left to right across one wide page that draws itself a step ahead. First flow: the character and a blank page with one line of ground. A typical turn: the thing it needs (a bridge, a rung, a door) is drawn under its hand just in time. Last flow: a slow truck back along everything that now exists, ending where the first flow began. Camera: tight follow, then one long truck.

**Two crayons.** Motif: two colours that each draw their own version of the same thing and get in each other's way. First flow: mid-scribble, one colour already covering half the frame. A typical turn: the two overlap and the overlap becomes the useful third colour. Last flow: both step back, one wash crosses, and the shared drawing is what the wax resisted. Camera: locked medium shots, one push at the overlap, held wide for the wash.

## A developer tool in this theme

- A queue: things waiting in a row along the grass, each with a face, coloured in when its turn comes.
- A check: a shape that takes colour (passes) or stays an outline (not yet).
- A graph: houses joined by paths that draw themselves from one door to the next.
- A rule: a fence or a line on the ground the crayon will not colour past.
- A search: the wash, sweeping the page until the white-wax answer appears.
- A count: numbers written in the sky one at a time, a glint on each star uncovered.

## Refuse

- A night sky of stars around a moon with a face: the demo's page. Hide something that belongs to this story in the wax.
- A stick-figure child explaining things: this is a picture book, not a whiteboard. Let an object with a face act.
- A filled rainbow or sun in the corner: the first crayon cliché. Leave most of the paper bare and spend colour on one thing.

## Needs

- Fonts: `"Noto Sans KR"` 700 (installed) for the printed line. No handwriting face is installed; hand-letter big words in strokes.
- No captures, photographs or models. Everything is drawn in code with `line`, `fill` and `part`.
- WebGL2 for the paper and wax. Keep to about six layer passes a frame so a check stays short.
- A crayon box of about twelve colours with one dark outline colour, and at most one wash colour chosen for what it reveals.
