# pen-plotter: playbook

## Sensibility

A machine making a document at night, honestly. Every mark costs time and is laid down where you can watch it, so the drawing order becomes the argument and the finished sheet feels earned. It promises precision with a pulse: the stepper's patience, the small drama of a pen change. It asks for the attention of watching someone careful at work: the eye follows the nib and waits for the next colour.

## Tells well

- A result built from many small steps: jump-cut time-lapse shows the work piling up without faking speed.
- Evidence first, verdict after: the pen change makes the answer arrive in a new ink.
- A route or a sequence: a long lens following one line reads the order of stops.
- One number that matters: the hero number in single line gives a figure weight by retracing.
- Measurement and comparison: rulers, axes and an enlarged scale are native marks on a sheet.

## Tells badly

- Interfaces and screens: the sheet is paper; a UI drawn by a plotter is a wireframe, not the product.
- Instant events (a click, an alert): the machine has to travel and drop; it cannot be instantaneous.
- Large text or many words: every word is pen time and the carriage hides what it writes.

## Storyboards

**1. One sheet, layer by layer.** Motif: one sheet, one pen per layer. The first flow opens on a blank sheet and the first pen drop, seen low. Each flow is one layer in its own ink; its turn is the pen change at the rack. The last flow writes the result in the accent ink and pulls back to the desk, the sheet full. Camera: low in the first, overhead in the middle, a pull-back to the room at the end.

**2. Two sheets compared.** Motif: two plots side by side, before and after. The first flow opens on the finished "before" sheet, then rewinds to its first line. Each flow draws the same element on both; its turn is the moment the difference shows. The last flow rings the difference in red and holds on it. Camera: locked three-quarter, a slow lateral move across the pair.

**3. The long line.** Motif: one line followed end to end. The first flow opens close on the nib already moving. Each flow follows the line through one more region, a mark at each stop; its turn is a stop. The last flow lifts away overhead to reveal the whole line and parks the pen. Camera: long lens following the pen, the only overhead shot at the end.

## A developer tool in this theme

- A queue: tick marks plotted along an axis one per item, the pen moving from one to the next.
- A check: a red ring drawn round the one value that passed or failed.
- A graph: nodes as small circles, edges plotted in the order a traversal visits them.
- A rule: a dashed threshold line; hatching only on the side that breaks it.
- A search: the pen travelling pen-up across the sheet and dropping on one spot.
- A count: the hero number written last, after the bars it sums.

## Refuse

- A mountain of contours: the demo's own sheet. Plot what the tool really produces (a chart of its runs, a route through its steps).
- A plotter drawing a logo: decoration hides the machine's honesty; plot information.
- Speeding the pen to fit four seconds: jump machine time instead.

## Needs

- `"Noto Sans KR"` for words (canvas text, revealed by the pen).
- three.js and WebGL; RoundedBoxGeometry from `three/addons`. Real data for any sheet that looks like a measurement.
- No material: the machine and the sheet are built in code.
