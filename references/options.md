# Options

Four options. None is on by default. (A key visual is not an option: `keyvisual.md` says when one is made.) Ask once, after the storyboard is approved and before capture, with a recommendation for each drawn from the run; the user picks any, all or none.

| Option | What the viewer gets | Recommend when | Turn on |
|---|---|---|---|
| Tilted hero | the hero screen stands in a 3D pose, its labels float above it and follow the pointer | the hero is a dense screen with 1 or 2 marked regions | `case.json`: `"hero": "tilt"`; the hero shot needs `annotations` with `label` |
| Mobile section | a row of phone frames after the workflow | the service is used on phones and its mobile layout differs from desktop | shots with `"section": "mobile"`, `"viewport": "mobile"`; `case.json`: `"mobile_title"` |
| Frames | each chosen scene composed again for a layout slot: 16:9, 1:1, 4:5, 2:3, 3:1, as a still or a 3 to 5 second loop | the work will be placed on a site with tiles, shelves or banners (a portfolio index, a landing page) | after capture: `references/frames.md`, then `node S/frames.mjs collect <run>`, written to `site/frames/` with `frames.json` |
| SNS cards | PNG cards of each scene in 16:9 (1600x900), 1:1 (1080x1080) and 4:5 (1080x1350) | the user will post the work on social channels or in a deck | after build: `node S/cards.mjs <run> [--only id,id] [--ratios wide,square,tall]`, written to `site/cards/` |

Rules:

- A tilted hero only on the hero, and only for a capture; a drawn flow plays flat.
- Mobile shots repeat core appeal points, at most 3.
- A card crops around the shot's first annotation, so a shot without one is cropped from the top left; add an annotation before making its card.
- Open what each option produced before reporting it.
