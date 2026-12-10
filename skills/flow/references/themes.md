# Choosing and adding a theme

## Choosing

`node S/flow.mjs themes` prints each theme's slug, category, ground and what it fits. `flow/themes/index.json` also holds `avoid`.

A theme is chosen for this page's story, not for what the tool is made of. Every plugin is made of files and commands; if the subject decided, every page would look the same.

1. Read the scenario and write three words for it: the voice (dry, warm, playful, urgent, ceremonial), the pace (calm, measured, lively), and the viewer (a developer, a buyer, someone new). The theme has to fit those three.
2. List what the same site already used: the `slug` in `style.json` of every other run beside this one (`<run>/../*/style.json`). A theme on that list is not recommended again unless the user names it.
3. Drop any theme whose `avoid` names the subject, and any theme that cannot draw what the flows must show (text that has to be read needs a theme that sets type; a route needs one that draws paths).
4. From what is left, take three candidates from three different categories (`category` in the index). One is the safe fit, one is a different medium (drawn, printed, physical), one is the bold choice that would make this page unlike any other. Say which is which.
5. Ground. A dark flow on a light page is fine when the page frames it as a panel; a light flow on a dark page is not.
6. Recommend the one that fits the three words of step 1 best. A tie goes to the theme the site has used least, never to the first in the index.
7. All flows of one page use one theme.

## Showing the candidates

The user chooses the theme; you recommend. Every time, before any flow is started:

1. Render the starter frame of each of the three candidates (`node S/flow.mjs still T/<slug>/starter`) and show the images, the recommended theme first, each with one line: why it fits this story and what it costs (ground, formats it lacks).
2. Wait for the user's choice. A theme the user named beforehand is used as it is; show its starter frame and go on. When the user asks for other candidates, show three more from categories not shown yet.
3. In a run with a `direction.md`, write the chosen theme and the candidates shown under `Theme` before the direction is confirmed. `direction.mjs` (G16) fails a run that has flows and no `Theme`.

Nobody can be asked (an unattended run): take the recommendation, say so in the report, and write under `Theme` that no one chose it.

## Adding a theme

A theme is a drawing engine ported from a Lemo-Opuscar style (`styles/<slug>/demo` in the library, MIT code).

1. Get the style's demo source: in the library clone run `git sparse-checkout add /styles/<slug>/demo/ /styles/<slug>/poster.jpg`. This is a download; ask the user first.
2. Copy the engine files into `flow/themes/<slug>/`. Change imports to absolute URLs (`/core/lib.js`, `/themes/<slug>/...`). Replace the demo's font files with fonts installed on the machine that can draw the user's language. Drop only what belongs to the demo film's subject.
3. Write `flow/themes/<slug>/starter/` (`index.html`, `flow.js`): a complete 4 second flow of a three-step workflow in the style's own manner. It must pass `check` and look finished at full size.
4. Write `flow/themes/<slug>/THEME.md`: the engine's exports with one line each, a `Moves` table (a name for each of the style's native moves from its `STYLE.md` §8, the picture, what it says, what it is built with), the camera vocabulary, motion numbers from its `DEMO.md`, what breaks the style, the fonts. Copy the style's `STYLE.md` beside it.
5. Add the entry to `flow/themes/index.json` (`slug`, `name`, `category` (the style's `category_en`), `ground`, `fits`, `avoid`, `engine`, `from`, `needs` when it applies, and `formats`: `["wide"]` unless the engine takes its size from `W` and `H` of `/core/flow.js` and has a `starter-frame/` that passes `check` in each format listed). `npm test` checks every theme's starter.

A flow has to render with one headless browser and nothing installed.

- WebGL is allowed: the render browser draws in software, so keep a scene small. three.js 0.170.0 is in `flow/vendor/three/` (`three.module.js` and, in `jsm/`, only the add-ons the themes import; see its `README.md` to add one); a starter that uses it declares an import map for `three` and `three/addons/`. The WebGL picture is printed into the flow's 2D canvas each frame, and text is drawn on that canvas.
- A style made of real footage, photographs or scans is ported with its material as a parameter: the flow loads the project's own captures from its `assets/`, and the index entry carries `"needs": ["captures"]`. Such a theme is a candidate only for a run that has captures.
- A style that stands a real structure on the stage (a white model lit by data) takes that structure as a parameter, and its entry carries `"needs": ["model"]`: the flow is given the project's own parts with a real measure each (one box per module, package, table or service). Such a theme is a candidate only when the run has those parts and their measures; it never draws an invented structure.
- A style that needs generated characters or stock footage is not ported. A style whose film was rendered with Python is ported only when its look can be drawn in the browser from its `STYLE.md`; the flow never runs Python.

Every theme also has a `PLAYBOOK.md` for the director: its sensibility, what it tells well and badly, three storyboard archetypes, how a developer tool's ideas become things it can show, and the obvious pictures to refuse.
