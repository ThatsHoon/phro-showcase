# telestrator: playbook

## Sensibility

Loud, quick and sure of itself. It is the half-time show: the viewer has just seen something happen and the pundit stops the tape to say exactly why. The freeze promises an explanation and the play-on promises proof, so attention snaps to one ring and one line at a time. It feels like expertise performed with enthusiasm, not a lecture.

## Tells well

- A decisive moment in a recording: the freeze on the exact frame makes "this is where it was won" physical.
- Speed, measured: the stopwatch counted from frames says "1.85 s" with the authority of a replay.
- Something going from A to B on a real screen: a dashed line drawn ahead of time, then the comet proving it.
- What a tool catches that people miss: the red patch shows the gap before the tool fills it.
- Before and after on the same screen: two windows side by side freezing on the same beat.

## Tells badly

- Anything without a recording: the style is drawing on real pixels; on a drawn diagram it is only stickers.
- Quiet, reflective or sad subjects: the packaging and the flash are a show's energy and will sound cheap.
- Big structures (architecture, a whole system): a freeze explains one moment; it cannot hold a map.

## Storyboards

**The match report.** Motif: the score bar, one count per flow, flipping on its frame. Opens on live play with the bar at zero and the corner bug saying LIVE. Turn of a typical flow: freeze on the frame before the count changes, ring and line, then play on and the bar flips. Ends on the last flow flipping the final count and a held board page listing each moment. Camera arc: full-frame recording throughout, the last flow flattening into the board.

**One moment, three angles.** Motif: the same few seconds of one recording, seen deeper each time. Opens on the moment at full speed, no marks. Turn: each flow freezes the same moment from a new capture (the list, the log, the result screen) with one new finding. Ends on two angles side by side freezing together, answering the first flow's unmarked play. Camera arc: wide, then tighter crops of the capture, then the split screen.

**What went wrong.** Motif: the red patch. Opens on the bad case: a recording where an item falls through, frozen on the gap, the space drawn red. Turn of a typical flow: rewind, play again with the tool on, the ring holds the item where it used to fall. Ends with the patch gone on the same frame the first flow froze, and the stopwatch locked yellow. Camera arc: rewinds and replays, the punch getting tighter each time.

## A developer tool in this theme

- A queue: a list on the capture; the new item drops in live, and the ring takes it at the freeze.
- A check: a freeze on the offending line, a red patch on it, then play-on to the line turning green.
- A graph: a chart on the capture frozen at the spike, a marker tracing the real curve.
- A rule: a cyan ring on the blocker, a block arrow, the item's dashed line bending around it.
- A search: the recording scrolls fast, freezes, and one row is ringed among many dimmed by the spotlight.
- A count: the score bar flipping on the exact frame, or the stopwatch locking on the last one.

## Refuse

- A cursor sliding over a screenshot with a magnifier: the telestrator freezes and draws; it does not hunt.
- A drawn tactics board with circles and arrows on green: the board appears only once, reached by flattening a real picture.
- Rings and labels everywhere at once: one finding per freeze, at most two groups of lines.

## Needs

- Captures: a screen recording exported as frames (PNG or JPEG, 1920 wide) or a few stills of consecutive moments, in the flow's `assets/`. Marks are placed in the capture's own pixel coordinates.
- Fonts: `"Noto Sans CJK KR"`, `"Liberation Sans Narrow"`, `"DejaVu Sans Mono"`.
- Real numbers only: times come from frame counts of the recording, not from guesses.
