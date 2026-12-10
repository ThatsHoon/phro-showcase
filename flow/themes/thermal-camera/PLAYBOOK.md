# thermal-camera: playbook

## Sensibility

An inspection at night: a quiet room, a camera that sees what eyes cannot, and an instrument that only states numbers. It feels forensic and calm; the drama is that something ordinary turns out to be warm. Viewers expect a reveal and then a measurement, and they trust the screen because it shows its scale. It asks for the attention of someone reading a gauge: look where the crosshair is, read the value, compare.

## Tells well

- Work that is invisible from outside: heat shows the part that is busy while the case looks idle.
- Something just made: a fresh output is warm and visibly cooling, so "new" is a temperature.
- A threshold crossed: the isotherm turns everything over the limit one colour at once.
- Before and after: two images on one locked scale make a fair, legible comparison.
- Where something was: heat ghosts on a surface show recent presence without showing the thing.

## Tells badly

- Abstract structure with no physical body (a type system, a config file): nothing in it has a temperature.
- Many parallel items to read: labels are few and sparse by the style's own rules.
- Bright, cheerful colour stories: the palette is fixed and means temperature, not brand.

## Storyboards

**The night inspection.** Motif: one crosshair walking through a building or machine. Flow one opens on the visible scene with a scan line painting it into heat. A typical turn is the isotherm firing on one part. The last flow ends with a scan line back to the ordinary picture, the same scene, now understood. Camera arc: wide locked frames, then pushes onto single readings, then a pull back to the first framing.

**The warm thing in the cold.** Motif: a cold landscape and one warm subject. Flow one opens on near-black, uniform cold. Turns are the hot-spot tracker leaping to whatever just woke up. The last flow ends with the tracker settling on the last warm thing while everything else cools. Camera arc: crane and tilt over large areas first, closing to a low push onto the subject.

**Repair report.** Motif: the same view on one locked scale. Flow one opens on the faulty state with a box measurement. Turns are level and span narrowing until the fault shows. The last flow ends on the same-scale comparison, after beside before, with one green verdict. Camera arc: locked throughout; the only movement is the scale, the split and the heat itself.

## A developer tool in this theme

- A queue: sheets in a tray at room temperature, each warming as it is taken.
- A check: an isotherm threshold; what passes turns green, what fails stays in the palette.
- A graph: heat spreading through connected parts, warmest where traffic is.
- A rule: a fixed scale and threshold, shown on the screen's edge.
- A search: the hot-spot tracker jumping to the one warm item in a cold field.
- A count: a box measurement whose maximum and average are the numbers.

## Refuse

- A glowing human silhouette: show a machine or an object warming instead; people are rarely needed.
- Neon false-colour with no scale: keep one palette and the scale bar always on screen.
- A sci-fi targeting HUD with brackets everywhere: use the few instruments a real camera has, one crosshair at a time.

## Needs

Nothing external: every object is modelled in code and given a temperature model. Korean in `"Noto Sans KR"` 700 and a monospace for values. WebGL2 with float render targets and read-back; one check took 1 min 42 s on a busy machine.
