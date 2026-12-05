# Options

Three page options. None is on by default. Ask once, after the storyboard is approved and before capture, with a recommendation for each drawn from the run; the user picks any, all or none.

| Option | What the viewer gets | Recommend when | Turn on |
|---|---|---|---|
| Tilted hero | the hero screen stands in a 3D pose, its labels float above it and follow the pointer | the hero is a dense screen with 1 or 2 marked regions | `case.json`: `"hero": "tilt"`; the hero shot needs `annotations` with `label` |
| Mobile section | a row of phone frames after the workflow | the service is used on phones and its mobile layout differs from desktop | shots with `"section": "mobile"`, `"viewport": "mobile"`; `case.json`: `"mobile_title"` |
| SNS cards | PNG cards of each scene in 16:9 (1600x900), 1:1 (1080x1080) and 4:5 (1080x1350) | the user will post the work on social channels or in a deck | after build: `node S/cards.mjs <run> [--only id,id] [--ratios wide,square,tall]`, written to `site/cards/` |

Rules:

- A tilted hero only on the hero, and only for a capture; a drawn scene plays flat.
- Mobile shots repeat core appeal points, at most 3.
- A card crops around the shot's first annotation, so a shot without one is cropped from the top left; add an annotation before making its card.
- Open what each option produced before reporting it.
