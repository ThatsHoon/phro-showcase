# Key visual

A key visual is the one picture that stands for the whole project in a slot of another site: a hero slide, a card tile, a shelf card. It is a collage of pieces the run already holds, overlapped and tilted on a dark ground in the project's tone. It carries no words and it fills its slot.

A frame (`frames.md`) explains one scene: a claim, a value, a mark. A key visual explains nothing. It shows what the product looks like at its best, in the second before the visitor reads the name beside it.

## 1. When one is made

This is decided for every project whose scenes will sit in a site's slots: when the direction is written (`confirm.md`) if it can be seen by then, and again after the visual review. A key visual is made, not offered as an option, when any of these holds:

1. The slot shows its own words. The site prints the project's name and line beside or under the image (a card, a split section, a banner with a text column). A frame's claim would be said twice, or cut by the slot.
2. No single capture carries the point. The appeal is spread over several screens (a set of tools, a board and the card it opens), or the strongest capture is a plain screen: a form, a table of text, an empty or one-row state, a result that is one number in a wide panel.
3. A capture cropped to the slot fails. Open the hero capture at the slot's ratio and a third of its size: the product cannot be told apart from any other dashboard, or the reviewer failed it for reasons 3, 4 or 6 of `visual-review.md`.
4. The point is a motion. What persuades is something happening (cards shuffled into a spread, a result arriving, a robot's view changing). Record it (section 5) instead of composing a still.

Keep the frame, and make no key visual, when the slot has no words of its own and one scene with one value is the message (a landing section about a single result).

A tool with no screen has its flow as the key visual: the `wide` flow rendered as a clip, and for the other shapes a collage of its real output and the flow's poster.

Write which condition held and what will be made into `direction.md` under `What will be made`. When that happens after the direction was confirmed, the file has changed: show the change and get the user's word again (`confirm.md`); `keyvisual.mjs` and `record.mjs cut` refuse until then.

## 2. Pieces

Only what exists in the run: `shots/` (captures and their `parts`), `material/` (stills of footage, exported diagrams), `output/` (a tool's real output), a flow's `out/poster.png`. `keyvisual.mjs` refuses a file outside the run. Nothing is redrawn, and no mock-up is a piece.

Choose three to five, in this order:

- The product's own face: the screen its users open first, or the part of it that no other product has (tiles with the product's art, a map, a deck of cards). When that screen was not a scene of the storyboard, capture it now as `parts` of one extra shot; it needs no caption.
- The payoff: the result with its real value.
- One piece that differs in colour or shape from the first two (a portrait row, a diagram, a phone-width panel), so the collage does not read as three tables.

Rules for a piece:

- Cut at a boundary the UI has. `parts` with a selector does this at capture time; `cut: [x, y, w, h]` does it afterwards for a file that holds more than the panel (a screenshot with a white page around two dark panels becomes two pieces, one per panel).
- No navigation, ads, cookie bars or footers.
- An empty state is not a piece. When the only screens are empty, operate the product to a filled state and capture again, or tell the user the material is thin and what would fix it.
- A piece from someone else's work in a team project is not the lead.

## 3. Compose

`node S/keyvisual.mjs init <run> <format,format>` writes `keyvisual.json` with a start for each format; choose the formats from the slots the site has (`node S/flow.mjs formats`). Then fill it:

- `tone`: the project's own colour, not the page's style accent.
- `pieces`: `{ id: { file, cut, ratio, pos } }`. `ratio` narrows the window (a row of portraits cut above its name labels), `pos` says which part stays.
- `formats.<format>.at`: `{ id: [centre x %, centre y %, width %, rotation deg] }`, drawn in the order written, so later pieces lie on top.
- `formats.<format>.stage`: a CSS transform of the whole collage. A perspective tilt suits `wide` and `banner`; a rotation of 3 or 4 degrees suits `square`, `portrait` and `tall`.

How to lay it out:

- The slot crops. Keep what matters inside the middle 80% of the frame; let pieces run off the edges on purpose, so the collage reads as larger than the frame.
- One piece leads: the widest, highest in the stack of attention. In `wide` the pieces may form one tilted wall; in the upright shapes the lead is on top and the others overlap its lower edge.
- Overlap where nothing is read. A piece may cover another's margin or its repeated rows, never the middle of a word or a value. Move the piece or narrow it with `ratio` until no text is cut by another piece.
- Text inside a piece stays as captured. It is not expected to be read at card size; the product's art, colour and shape are what show.

`node S/keyvisual.mjs <run> [--only format,format]` draws each format to `site/keyvisual/<format>.png` and lists them in `site/keyvisual/keyvisual.json`. A piece whose image did not load, or that sits with less than a quarter inside the frame, fails its format.

## 4. Look

Open every PNG at full size, then at the size of its slot. Fix and draw again until all of these hold:

- No word or value is cut by another piece, and no stray strip of page background shows at a piece's edge.
- At slot size the product is recognisable and one piece is seen first.
- The formats of one project read as one picture: the same pieces, the same tone.
- Next to the other projects on the site, it is not mistaken for one of them.

Then it goes through the visual review with the other images (`visual-review.md`); reasons 1 and 2 of the brief do not apply to a picture without a claim, so tell the reviewer only that these are cover images with no caption.

## 5. A clip as the key visual

When condition 4 held:

1. The storyboard already has the shot whose actions reach the moment. `node S/record.mjs record <run> <shot id>` runs them with motion on and keeps the frames with their timestamps in `clips/<shot id>/`. A service that limits how often it computes is recorded once; do not retry in a loop.
2. Find the moments. Look at a frame every second or two and write down where the motion starts, where it turns, and where the result is on screen.
3. `node S/record.mjs cut <run> <shot id> <name> <from-to[@speed]> ... [--poster seconds]` joins the parts into `site/keyvisual/<name>.mp4` and `<name>.jpg`. Play the moments at speed 1; speed up the waiting between them (3 to 5 times), or leave it out. Aim for 8 to 25 seconds and under 4 MB. The poster is the most striking still of the motion, not the first frame.
4. Watch the clip once from the file before using it.

A clip of a drawn flow is the flow's own `out/flow.mp4`.

## 6. Hand over

A site takes each slot's picture from `site/keyvisual/keyvisual.json` and the clip beside it, and shows it filling the slot (`object-fit: cover`). For phro-net: `projects.js` `media: { wide, square, portrait, banner }`, each `{ img }`, `{ vid }` or both.

Report the files with full paths, which condition of section 1 held, and what the material could not show.
