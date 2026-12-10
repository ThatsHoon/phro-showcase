# pip-simulation: playbook

## Sensibility

A warm paper lab board seen from above and up close, crowded with small soft characters that each stand for one real thing. The viewer reads it like a nature documentary about a rule: first one individual you can care about, then the whole population proving the point. It promises that nothing was arranged by hand, so it asks for the attention of someone watching an experiment come out, not someone being told a result.

## Tells well

- What a rule does to a population: the rule is applied to every Pip at once, and the board's colour shows the outcome.
- Filtering and selection: a line of judgement crosses the board, and the ones that go shrink away leaving grey rings.
- A distribution: Pips walk into bars printed on the board, so one Pip is one item and the count is visible.
- Change over rounds or versions: a mint wave each round; the colour of the board drifts as the population shifts.
- One case among many: the camera drops to one Pip's face and rises to the crowd, so a single item and the whole are one shot.

## Tells badly

- Sequences of steps or pipelines: Pips do not hand things on, and a chain of boxes has no crowd to show.
- Anything with fewer than a dozen items: the medium's force is the population; three Pips read as mascots.
- Exact text or code: type only sits on clean ground beside the board, one big number per frame.

## Storyboards

**1. One rule, one population.** Motif: the same 48 Pips. The first flow opens close on one Pip as the others pop up around it, then rises to the board. Each following flow applies one rule (a size limit, a missing test, an old dependency), and its turn is the line of judgement crossing. The last flow walks the survivors into printed bars and holds still: the crowd from the first flow, sorted. Camera: close to wide in the first flow, overhead for the rules, oblique and locked for the last.

**2. Generations.** Motif: the mint wave. The first flow opens overhead on a full board, mixed colours. Each flow is a round (a release, a week); the turn is the wave passing and the board's colour moving one step. The last flow ends on the board in one colour and the head count locked beside it, answering the mixed board of the first. Camera: overhead tilting slowly round, a little lower each flow, ending oblique.

**3. Follow one.** Motif: one named Pip with its tag. The first flow opens on its face, eyes closed, waking. Each flow puts it through one rule beside its neighbours; the turn is its expression changing through a blink as the rule bites (or misses) it. The last flow pulls back until it is one dot of colour in its bar. Camera: low tracking at Pip height, rising a little more each flow, a crane to the full board at the end.

## A developer tool in this theme

- A queue: Pips standing in a printed lane, the front one hopping off as each is served; the count on the floor.
- A check: the line of judgement; what fails shrinks away with a grey ring, what passes hops once.
- A graph: neighbouring Pips turning to look at the one they depend on; a ring printed under it.
- A rule: the colour ramp printed beside the board with a tick at the limit, everything past the tick greyed.
- A search: the camera from overhead dropping to the one Pip that matches, the rest melting into the fog.
- A count: Pips walking into bars printed on the board, one per item, the number above each bar.

## Refuse

- A bar chart floating in the air beside the board: print the bars on the board and let the Pips be the bars.
- Pips used as cute mascots holding signs or icons: they are data points; their colour and count carry meaning.
- Three Pips standing for "input, process, output": show a population and one rule acting on all of it.

## Needs

- A real deterministic run: a seeded population and a rule, every outcome on screen counted from it.
- three.js and WebGL (in the plugin). Software rendering is slow: keep the crowd to a few dozen Pips, render at 2/3 size without post.
- Fonts: `Quicksand` for numbers and Latin labels, `"Noto Sans KR"` for Korean.
