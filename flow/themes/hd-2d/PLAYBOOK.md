# hd-2d: playbook

## Sensibility

A storybook night in a model town: quiet, warm against cold, a little solemn and very tender. It feels like the opening of a role-playing game, where one small named figure stands in a big lit world and the light does the telling. The viewer expects to lean in and watch something switch on, so it asks for slow, patient attention: find the figure, see the light change, read one line.

## Tells well

- Something switching on (a service starting, a feature enabled): a lamp catches and the shadows swing; nothing explains it better than light arriving.
- A result spreading (deploy to many nodes, users joining): windows light one by one outward from the first light.
- A request handed to a worker: a named figure in a dialogue box takes the job, which gives the tool a person and a voice.
- Stages of a longer process: chapter labels and changing sets (night street, workshop, harbour) mark each stage.
- One item in a large system: a far, high frame with the focus strip on one tiny sprite.

## Tells badly

- Numbers, tables, code: pixel textures and a soft tilt-shift blur turn detail into mush; one word or one count at most.
- Fast or busy work (many parallel tasks, rapid streams): sprites step slowly and the camera glides; speed reads as jitter.
- A plain bright business mood: the look is night, fog and lamplight; daylight scenes lose the practicals that carry the story.

## Storyboards

**The lamplighter's round.** Motif: one keeper sprite with a taper and the same street lamp design. The first flow opens on a dark street and a dialogue box giving the job. Each turn is a lamp catching and its shadows swinging, then nearby windows answering. The last flow ends on a very high, far frame of the whole town lit, the keeper a speck in the focus strip. Camera arc: medium-high three-quarter shots that rise a little more each flow.

**Chapters of a journey.** Motif: a chapter label in spaced capitals and a different set per stage (street, forge, harbour). The first flow opens on the label over a dark set. Each turn is the stage's own light (forge fire, harbour beacon) coming on and showing what changed. The last flow ends back on the first set, now lit, the same framing as the opening. Camera arc: lateral travel from set to set, ending on a return shot that rhymes with the first.

**The carried light.** Motif: one small lantern held by the hero, its glow the only warm light. The first flow opens with the lantern weak in the fog. Each turn makes the lantern grow as the work makes progress, and the sprite's shadow lengthens across the stones. The last flow ends with the lantern full and the set lit by it alone. Camera arc: close, low dives that pull back as the light grows.

## A developer tool in this theme

- Queue: sprites standing along a lit street, each stepping forward one drawing at a time.
- Check: a lamp catching above the finished item, with its shadow jump.
- Graph: lamps on a map, a chain of them lighting along the route.
- Rule: a gate or a guard sprite in a dialogue box who lets one through.
- Search: a very high frame with the focus strip sliding to one lit window.
- Count: windows lit one by one, the subtitle giving the total.

## Refuse

- A lone sprite on a black void: the set and its light are the subject; build at least a street corner.
- Eye-level or straight-on frames: always look down on the model.
- The titles, names or menus of the games that made the look, or their old name for it as a title.

## Needs

Fonts installed here (`Noto Serif CJK KR`, `Liberation Serif`). No material: sets, sprites and textures are drawn in code; a new character means a new pose table in `chars.js`. Give the renderer time: two to four seconds a frame in software WebGL.
