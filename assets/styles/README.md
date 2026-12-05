# Style index

`index.json` lists every film style of the lemo-opuscar style library (https://github.com/lemomo-ai/lemo-opuscar) (99 styles; the `_template` folder is not a style) so a program can shortlist styles for a product without opening each `STYLE.md`.

Top level: `source` (library root), `count`, `categories` (library order), `styles`.

Fields per style:
- `slug`, `name`, `path`: folder name, the title in `STYLE.md` (original language kept), path relative to `source`.
- `category`: the library's own group, read from `styles/<slug>/style.json` (`category_en`), the same grouping as `styles/README.md`.
- `summary`: one sentence on the look. `type`, `motion`, `texture`: a few words each.
- `palette`: up to 6 colours, hex where the file states them, colour words otherwise. `ground`: light, dark or mixed.
- `energy`: calm, measured, lively or intense. `register`: tags the file supports.
- `needs`: real material the style depends on (footage, data, CAD, an image generator); `[]` when none.
- `ui_fit`: high, medium or low, how well the style can carry flat software screenshots and short interface text, judged only from what the file says it is built to show; `ui_fit_reason` says why.
- `demo`: poster image in the style folder relative to `source`, or null.

How it was made: `slug`, `name`, `category`, `path` and `demo` were extracted by script; every other field was written after reading each `STYLE.md` in full, in our own words (the library text is CC BY-NC 4.0 and is not copied). Fields a file does not state are null or `[]`.

Styles per category: Edit & Documentary 8, Painting & Illustration 5, Sketch & Board 7, Traditional Crafts 7, Print & Printmaking 8, Graphic & Type 8, Line Diagrams 8, Cartoons 6, Games 4, Film & Tape 5, Screens & Interfaces 6, Light & Lines 5, 3D & Miniature 8, Instruments & Evidence 8, Data & Maps 6.
