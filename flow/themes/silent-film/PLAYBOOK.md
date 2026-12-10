# silent-film: playbook

## Sensibility

A flickering print in a dark picture house: warm, a little comic, a little fragile. The viewer expects to understand everything from action alone and enjoys being made to wait for the payoff. It asks for patient, wide attention: the whole gag is in one frame, and the pleasure is watching cause become effect. The age of the print carries mood; the drawing stays deadpan.

## Tells well

- A process as a chain of cause and effect: the locked wide shot lets the viewer watch each step trigger the next.
- A wait that pays off (a queue, a build, a retry): the held, empty moment is native comedy here.
- Before and after a fix: the print itself turns from harsh and scratched to warm and clean.
- One thing that matters among many: the single coloured element is unmistakable in a silver frame.
- A small human act around a tool: the rig and the deadpan body make a gesture read without words.

## Tells badly

- Dense data or dashboards: there is no room for many figures, and type fights the print.
- Exact technical detail (code, config, logs): the ink pass and the grain eat small text.
- Fast real-time UI interaction: the period camera and the 16 fps motion make it feel slow and remote.

## Storyboards

**The machine shop.** Motif: one contraption on one locked stage that grows a part per flow. Opens on the curtain parting on the bare machine. Turn of a typical flow: an input trips the chain, something leaves the frame, the shot waits, it returns and lands. Ends on the full contraption running once in a single take, then the curtain closes, answering the opening. Camera arc: locked wide throughout; only the last flow pulls the iris all the way open.

**Newsreel bulletins.** Motif: a headline intertitle before each flow ("속보", a number). Opens mid-scene, already scratched, no title. Turn: the card's claim is shown happening in one shot. Ends with a final card that addresses the audience directly. Camera arc: a different locked shot per flow (wide, full, a keyhole mask), the last one a slow push-in.

**From storm to calm.** Motif: the print's condition. The first flows are undercranked, cold and damaged; each fix in the tool makes the next flow cleaner and warmer. Opens on chaos at 18 fps. Turn: one action stops the chaos; the flicker settles. Ends in a warm, quiet shot with the one colour held in an iris. Camera arc: from tracking shots to locked shots to a closing iris.

## A developer tool in this theme

- A queue: parcels lined on a chute, each sliding down on its beat.
- A check: a rubber stamp that comes down and leaves the one-colour seal.
- A graph: a pinboard of cards and string, the iris travelling along it.
- A rule: a lever that trips only for the right weight; the wrong one bounces off.
- A search: a detective's keyhole mask sweeping a cluttered room, stopping on one object.
- A count: a hand-cranked counter with flipping number plates, read on an intertitle after.

## Refuse

- The Tramp look (bowler, cane, toothbrush moustache): use a plain clerk, a baker, a machinist.
- A sepia filter on modern flat graphics: draw in grey values and let the ink pass and the print do the age.
- An old film-reel frame with sprocket holes around a screenshot: the medium is the projected picture, not the strip.

## Needs

- Fonts: `"Noto Serif CJK KR"` for Korean cards and lettering, `"C059"` for Latin titles.
- Nothing else: sets, props and figures are drawn in code. Optional: a real frame from the project's `assets/` for the redrawn-footage move.
- WebGL2 (software rendering is enough at the default 2/3 scale).
