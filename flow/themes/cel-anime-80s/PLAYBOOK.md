# cel-anime-80s: playbook

For whoever decides what a page shows. How to draw it is in `THEME.md`.

## Sensibility

A rented tape of a show nobody quite remembers: a painted night city, a few flat bright figures, neon that glows through the picture, scanlines over all of it. It promises a small hero with one thing to do and not much time, and it promises feeling before explanation. It asks the viewer to watch a moment rather than read a diagram: speed, then a held breath. It is nostalgic and a little grand, so whatever it shows becomes an adventure.

## Tells well

- A job racing a deadline: looping plates, speed lines and a light trail make urgency without a single number.
- The instant something lands or passes: the impact frame and white flash give one beat the weight of an event.
- One small thing in a very large system: a few flat colours against a wide airbrushed city is the medium's basic contrast.
- Something being read or scanned while it waits: light bands crossing a held drawing show attention without moving the subject.
- Before and after in the same place: the same composition repainted in another hour's colour model shows what changed.

## Tells badly

- Anything with many words or figures: scanlines and bloom soften small type, and the bottom of the frame belongs to one subtitle.
- A real interface or a screenshot: a capture is neither painted plate nor cel, and it breaks the tape at once.
- A calm, even, step-by-step procedure: the medium has two speeds, rush and stillness, and nothing for a steady middle.

## Storyboards

**The night run.** Motif: one cel object (a disk, a letter, a key) with one accent colour, carried across the city. First flow: a crane down a tall plate to the street, the object already in motion. A typical turn: the plates rush, the picture freezes into an impact frame, the object is held under a lit sign. Last flow: the opening street repainted at dawn, the object delivered, no speed lines. Camera: down into the city, sideways through it, then locked and slowly pushing in.

**Opening credits.** Motif: a roster. Each flow introduces one part of the tool as a cast member with a pose and a backlit name card. First flow: the tape switches on from a line and the title flickers up. A typical turn: a held cel, light bands crossing it, then the name card lights. Last flow: every card on one skyline at once, the title returns, the tape runs out to blue. Camera: locked close shots and inserts, one slow pan across a painted still at the end.

**One window, four hours.** Motif: a single room or rooftop seen from one fixed place, repainted per flow: dusk, night, storm, dawn. First flow: mid-action, no establishing shot. A typical turn: nothing moves but a ribbon and the light; tracking noise marks a jump in time and the colour model has changed. Last flow: the first hour again with one thing different, held. Camera: never moves except a truck-in through the window once.

## A developer tool in this theme

- A queue: tail lights on a highway plate, each a light trail waiting at a red lamp.
- A check: a gate or a raised bridge; passing it is the impact frame, failing it is the lamp staying red.
- A graph: lit windows across a skyline, strings of them switching on along a route.
- A rule: a neon sign that is either lit or dark, flickering on at 12 fps when it applies.
- A search: light bands sweeping a row of held cels until one answers with a star glint.
- A count: units arriving one per beat as cels, the number as a red italic figure beside the title.

## Refuse

- The title card on a starfield with a skyline silhouette: it is the demo's poster. Put the title over the place the story happened.
- A character riding something through neon rain: the demo's whole film. Carry the job as an object, or hold on a face.
- A grid floor and a sunset sun: that is synthwave clip art, not painted-plate anime. Paint a street, a harbour, a room.

## Needs

- Fonts: `"Noto Sans KR"` 900 and 700, `"Ubuntu Sans"` italic 800 and 600 (installed). No font files are shipped.
- No captures and no photographs. Every plate and cel is drawn in code; a new subject needs its own cel drawn with `cel.js`, and a new place its own plate.
- WebGL2 for the tape pass. Use `makeTape({ scale: .5 })` in flows so a check stays short.
- At most one subtitle and one title on screen; sign words on plates are decoration and stay generic.
