# ascii-crt: playbook

## Sensibility

An old amber tube in a dark room, patient and machine-calm. The viewer expects output: lines that arrive, a cursor that waits, a status that changes. It asks for reading attention, so little happens at once, and when a picture finally appears out of characters it lands as a surprise. Silence and waiting are part of it; the blink of a cursor is acting.

## Tells well

- A procedure with a log (a deploy, a migration, a rescue): timestamps, codes and bars are the native way to say what happened.
- Text that turns into the thing it describes: the letters of a line can physically rebuild as a picture.
- Scale hidden inside one item: growing a cell until a glyph shows the rows of text it is made of.
- Something that acts only by typing (an agent, a daemon, a remote operator): typing rhythm is its whole performance.
- Waiting and a single answer: an empty screen, a cursor, then one line, and one object in the second colour.

## Tells badly

- Many things in parallel: one tube reads one line at a time, a busy screen is noise.
- Spatial systems with routes and connections: there are no lines here, only cells; a diagram becomes box-drawing clutter.
- Warm, human, colourful subjects (people, brands with a palette): one phosphor and one extra colour cannot carry them.

## Storyboards

**1. One day of a machine.** Motif: the status tag in the top-left corner, whose word changes from flow to flow. Opens with the tube switching on, dot to line to frame, and the first job typed. A typical turn is a bar reaching its end and the line under it being stamped. The last flow ends with the same tag reading idle and the tube collapsing to a dot, answering the power-on. Camera: static 80 columns throughout, one push-in on the line that matters in the middle of the page, power states at both ends.

**2. The sentence that became a picture.** Motif: one sentence the tool says about itself, typed in the first flow and reused as the only alphabet of every picture after it. Opens on the sentence being typed large, slowly. A typical turn is letters leaving a line and landing as an image. The last flow pulls out until all the earlier pictures are cells of one final picture, in the second colour, and the sentence is typed again under it. Camera: from 20 columns down to 240, each flow a step further out.

**3. Inside the glyph.** Motif: a single character (a count, a `#`, the tool's initial) that every flow enters. Opens mid-scroll on a buffer racing past that stops on that character. A typical turn is the push through it: the outside dims to a few percent and its inner text becomes readable. The last flow snaps back out to the stopped buffer, now with that one character in the second colour. Camera: deep push-ins and hard snaps back, nothing lateral.

## A developer tool in this theme

- A queue: lines waiting above the prompt, consumed one row per beat as the buffer scrolls.
- A check: a line retyped with `OK` or an inverse `FAIL` tag stamped at its end, with a beep-like flash.
- A graph: a density picture of its silhouette built from the names of its nodes.
- A rule: one inverse-video line that stays fixed while the buffer scrolls under it.
- A search: the buffer racing, then stopping dead on one line while the rest decays to dim.
- A count: a roller that flips digits cell by cell, fast then slowing, until it locks.

## Refuse

- Green code rain: use one amber screen with real, readable lines of the tool's own output.
- A photo or logo pushed through an ASCII filter: paint a silhouette for the grid and build it from letters that mean something.
- A fake boot sequence of invented system names: open on the tool's first real line, or on the cursor waiting.

## Needs

`"Ubuntu Mono"` and `"Noto Sans KR"` installed. WebGL2 (software is enough). No captures or images. Real strings from the tool: command names, file names, counts.
