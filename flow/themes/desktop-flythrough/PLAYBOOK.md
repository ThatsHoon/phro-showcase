# desktop-flythrough: playbook

## Sensibility

A bright, warm morning on a tidy desk where software has become paper and toys. It feels like a launch film's guided tour: friendly, precise, a little playful, never technical-looking. The viewer expects to follow one small thing from place to place and to understand what happens at each stop, so it asks for easy, forward-leaning attention: watch the hero, catch the beat, read one word.

## Tells well

- A process with a few stations (upload, convert, deliver): the cards are the stations and one toy travels between them, so the order explains itself.
- What happens behind one click (a send, a sync, a build): the camera follows the item the user never sees, inside a single take.
- Transformation of one item (compression, summarising, formatting): the press and the half-resolution copy show before and after as the same character.
- Hand-offs between tools or people (notifications, approvals): the messenger arcs from one card to another and taps it.
- Something new appearing (a user joins, a feature switches on): the sticker pop is an entrance with weight and a sound-shaped beat.

## Tells badly

- Dense data, long tables or code: print is read only from above and only in a few words; a dashboard on a card turns to mush.
- Danger, failure at scale, anything grave: the sunlit toy desk makes it cute; red is allowed only as a small mark of trouble.
- Abstract architecture without an item that moves: with no toy to follow, the camera has no reason and the desk is just paper.

## Storyboards

**One item's journey.** Motif: the same pixel character in every flow, changed a little at each stop (smaller, stamped, filed). The first flow opens on a sticker lying flat on the first card, popping up on beat one. Each turn is the station's machine acting on it (a press, a drawer, a stamp) while the camera holds with a shake. The last flow ends with a curtain-call pull-back over every card from the page, the character back where it started but changed. Camera arc: close macro shots that drift right card by card, then one rise over the whole desk.

**Slow desk, fast desk.** Motif: the mat split in two halves, the same job done by hand on the left and by the tool on the right. The first flow opens on the left half: a pile of stickers waiting. Each turn cuts the camera across with a whip: the right half finishes the same work on a single beat. The last flow ends top-down on both halves, the left still busy, the right empty and tidy. Camera arc: lateral whips that grow longer, ending at the highest view on the page.

**Zoom out of a detail.** Motif: one tiny printed mark (a tick, a dot) that grows into a card, then a desk. The first flow opens extremely close on a single print detail. Each turn is a pull-back that reveals the thing the detail belonged to, with a pop. The last flow ends with the camera so high that the cards read as dots in the mat's pattern. Camera arc: each flow starts where the last one ended and pulls further back.

## A developer tool in this theme

- Queue: toys standing in a line on a card, hopping forward one 16th apart.
- Check: a voxel tick pops up beside the item, green only on success.
- Graph: a dotted accent route between cards, lit as a data run passes along it.
- Rule: a stamp or gate prop on the route that lets one toy through and bounces another back.
- Search: the camera rises to top-down over many cards and one card's print lights in the accent colour.
- Count: digits on a card ticking on 16ths with an overshoot, or cubes dropping into a tray.

## Refuse

- A cat or mascot photo hopping between two phones: that is the demo; choose the tool's own item and stations.
- Three cards in a row with a straight line between them: put the stations where the desk gives depth and let one machine act.
- A screenshot of the real app laid on a card: print the few words and shapes that matter instead.

## Needs

Fonts installed here (`Liberation Mono`, `Liberation Sans`, `Noto Sans KR`). No material: cards, cast and desk are drawn in code, and a real app's interface is redrawn as simple print rather than captured. The pixel art for the hero must be written as rows of letters. Give the renderer time: three to four seconds a frame in software WebGL.
