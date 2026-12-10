# microgame: playbook

## Sensibility

A loud, quick party game where every few seconds the whole world is redrawn in another medium. It promises the viewer a rule they can grasp in under a second, a result right after, and a joke in the jolt between looks. It asks for bright, twitchy attention, the kind you give a game you might lose, and it rewards it with speed that keeps building. Its warmth comes from the host and the hero, who survive every change of medium.

## Tells well

- A workflow of short verbs (take, check, ship): each verb is a command word and a game, so steps are felt instead of listed.
- One object passed through several kinds of work: the medium switch shows a change of kind while the object stays recognisable.
- Retries and limits (rate limits, attempts, budgets): the lives board carries the stakes without a single sentence.
- Anything that gets faster or busier (a deadline, a queue at peak): the speed ladder is built into the format.
- A playful onboarding or a feature tour: one game per feature, each in its own look, back to the same stage.

## Tells badly

- A careful, sober or trust-heavy subject (security, money, health): the format laughs at everything and the result looks flippant.
- A process that needs to be read in detail: each game gives one verb and two seconds, nothing more.
- Real product screens: the media are hand-drawn re-drawings; a screenshot breaks the joke and the screen loses its detail.

## Storyboards

**The relay.** Motif: one parcel, handed from game to game, redrawn in each medium.
- First flow opens inside a game, command already slamming, the parcel arriving.
- A typical turn: the screen shrinks into the TV, stamped, and pushes into a new medium where the same parcel waits.
- The last flow ends on the stage with the parcel in the hero's hands, the first game's medium on the TV again.
- Camera arc: locked inside games, out through the TV a little further each flow, the full stage at the end.

**Last life.** Motif: the lives board, counting down across the page.
- First flow opens on the lives board alone, three helmets, the host ticking.
- A typical turn: a game fails in a performed way, a helmet cracks and falls.
- The last flow is played under one top spot with one blinking helmet and is won; the lights come back.
- Camera arc: wide home frame, then games, then tighter on the board each flow, a snap back to wide at the end.

**Speed run.** Motif: the fuse and the tempo, shorter each flow.
- First flow opens on a slow, generous game with a long fuse.
- A typical turn: SPEED UP; the next games halve, characters step faster, commands barely hold.
- The last flow is a boss game built from pieces of every earlier medium, answering the first one.
- Camera arc: steady at first, then quicker pushes and shrinks, one long held frame before the boss.

## A developer tool in this theme

- A queue: a conveyor game, CATCH! in pixel art, items arriving faster each beat.
- A check: a STAMP! game in blueprint; the stamp lands OK or ✗ on a drawing.
- A graph: a CONNECT! game in crayon, the hero drawing lines between dots before the fuse ends.
- A rule: a Swiss-type game where one element breaks the grid and gets the red ✗.
- A search: FIND! in risograph, one item in a crowd of overprinted shapes.
- A count: the lives board or a terminal progress bar filling to 100 %.

## Refuse

- A game-show stage with no games, only the host talking: the format is the games. Always go inside the TV.
- Every game in the same flat cartoon style: without the medium switch it is just a cartoon. Change medium each time.
- A scoreboard with points piling up: use lives and stamps, which carry stakes, not scores.

## Needs

Fonts: `fonts.css` beside the engine (link it from `index.html`) maps the demo's faces to Noto Sans CJK KR, DejaVu Sans Mono and Liberation Sans; Korean command words use the heavy face. No captures, models or photographs. WebGL2 for the material passes (crayon, terminal, ink, riso, blueprint), run at 2/3 of the frame.
