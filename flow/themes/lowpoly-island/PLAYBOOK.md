# lowpoly-island: playbook

## Sensibility

A model of a world held in the hand: calm, pastel, a little toy-like, with a lot of empty sea around it. The viewer expects things to appear one at a time and to enjoy each arrival for its bounce. It asks for unhurried attention to the whole shape as it fills in, and it rewards a change of light more than a change of place.

## Tells well

- Growth from nothing: a base, then structure, then detail. Each layer has its own arrival (rise, stack, pop), so the order is felt.
- Before and after in one place: the same island by day and by night. Light changes every facet without moving a thing.
- What is alive in a system: lights coming on one by one in the dark. Emissive blocks are the only colour at night, so "on" needs no label.
- One among many: a pure zoom takes a house to a speck. With no perspective, scale is the only thing that changes.
- A sequence laid out in space: tiles in a row with the camera trucking along. Each tile is a place a step can stand on.

## Tells badly

- Fast back-and-forth (requests, retries, messages): arrivals are slow and final; nothing here travels well.
- Text, code or numbers as the subject: the world has no surfaces to write on and the top of the frame is sky.
- Tension, failure, urgency: the palette and the bounce make every event pleasant.

## Storyboards

**One day.** Motif: a single island and the sun. Opens on empty sea with one tile up, morning. The turn of each flow is a change of light: something built in the day's light is shown again when the light has moved. The last flow is night; the windows of everything built in the earlier flows come on in the order they were built. Camera: a slow turntable through the page, a quarter turn per flow, sinking at the end so the stars rise.

**The archipelago.** Motif: a new small island per flow, each for one idea, each a different kind of ground (sand, grass, rock). Opens close on one tile. The turn of a flow is its last arrival, the piece that makes the island a place (a roof, a lamp). The last flow zooms out, pure orthographic, until all the islands are in frame as lit dots, the first one among them. Camera: close and fixed inside each flow; the zoom is saved for the end.

**Taking away.** Motif: a finished, crowded island that loses pieces. Opens on the full world at dusk. The turn of a flow is a removal: a piece sinks back and what it was hiding is seen. The last flow leaves one tile and one lit window, which answers the busy opening with the one thing that mattered. Camera: starts wide and high like a map, comes lower and closer with every flow.

## A developer tool in this theme

- A queue: tiles waiting under the surface in a row, rising one per slot.
- A check: a lamp beside a house; it lights, or stays dark while the others are lit.
- A graph: tiles that touch; a dependency is a tile that cannot rise until its neighbour is up.
- A rule: the ground kind. Houses stand only on grass, so a house on sand is the violation.
- A search: night, and one window lit far across the island; the zoom finds it.
- A count: floors of one house, or lit windows in a row.

## Refuse

- A city skyline of many houses as "scale". Use the zoom on one house instead.
- A lighthouse with a sweeping beam (the library's own demo, and there is no beam here). Use windows and lamps.
- Icons or logos standing on tiles like a board game. Build the place the idea lives in.

## Needs

Nothing from the project. Korean text in `"Noto Sans KR"`. three.js through the page's import map. Keep an island to a few dozen tiles and a handful of props.
