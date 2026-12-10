# dark-documentary: playbook

## Sensibility

A night-time documentary where nothing exists until it is measured. The viewer watches a beam move across a black world and waits for what it will find; every reveal feels earned, and every number feels like evidence because it is written on by the same scan, beside the thing it describes. It promises seriousness and fact. It asks for quiet, focused attention, the kind given to an instrument whose needle is about to move.

## Tells well

- A search that finds one thing: the radial ping running out until one object answers in the only warm colour.
- A system being discovered or mapped: the scan reveals structure piece by piece, echoes keep what has been seen.
- A measurement against a limit: an angle counting to its stop, a trace crossing one threshold line.
- Before and after of the same place: a second scan rewrites the scene and erases the old labels as it passes.
- Scale and reach: a ring from one source crossing a whole field, range rings counting the distance.

## Tells badly

- Playful or casual stories: the medium is grave; a joke under a scan beam reads as a mistake.
- Many categories at once: there is one warm accent; everything else is cold echo.
- Dense interfaces and long text: readings are short, beside their objects; paragraphs and screens have no place in the dark.

## Storyboards

**1. The survey.** Motif: the scan front. The first flow opens on black and the first surge reveals the ground and one structure. Each flow scans a different part of the same system; the turn is the front reaching the part that matters, which keeps a cold rim afterwards. The last flow pulls back and up as a final scan crosses everything already found, and all the rims glow at once. Camera: dollies with fixed orientation, rising a little in each flow.

**2. The ping.** Motif: rings from one source. The first flow opens with a single ping from a dark subject as the first light. Each flow pings from a new source and finds something further away, in warm; the turn is the ring reaching it. The last flow pings from the first source again and every found thing answers in turn. Camera: low and close at the source, pulling back further each flow.

**3. Night into day.** Motif: two scans. The first flow scans a place at night with its first readings. Each flow sends a second scan that rewrites part of the place into another state (later, fixed, loaded), the old labels erased as it passes; the turn is the second front crossing the subject. The last flow lets the second scan cross the whole frame and holds the new state with one comparison reading. Camera: one locked framing per flow, the same framing in the first and last.

## A developer tool in this theme

- A queue: blips on a range ring, each arriving as the scan passes, the next one in line holding the rim.
- A check: a reading counting toward a threshold line on a trace; it stops below it, or crosses in red.
- A graph: structures on the ground joined by echo lines that light as the scan reaches each node.
- A rule: a range ring drawn as the limit; what lies inside is lit, what lies outside stays black.
- A search: the radial ping from the query, the one match turning warm.
- A count: the scan crossing a field of blips, a figure on the instrument counting the ones it has passed.

## Refuse

- A green radar screen with a rotating sweep line and a grid: the cliché of the medium. Put the scan in the world, on real ground, in 3D.
- A floating holographic dashboard: no panels, no chrome, no invented interfaces; readings belong beside their object.
- A world map with glowing arcs between cities: this is not a satellite briefing; build the place itself and scan it.

## Needs

- `"Noto Sans CJK KR"` (200, 300) and `"Noto Sans Mono CJK KR"`.
- three.js and WebGL with the postprocessing add-ons (in the plugin). The starter renders at two thirds of the frame size with bloom in software.
- No material: the ground and structures are built in code. Real values only on readings; the starter's range is measured from its own scene.
