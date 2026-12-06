# Choosing and adding a theme

## Choosing

`node S/flow.mjs themes` prints each theme's slug, ground and what it fits. `flow/themes/index.json` also holds `avoid`.

1. Subject first. Take the theme whose `fits` names what the workflow is made of:
   - files, commands, panels, a check that passes or fails: a UI theme (`dark-keynote`)
   - a process explained in steps to someone new: a drawn theme (`whiteboard`)
   - things moving between places or stages of a pipeline: a spatial theme (`iso-infographic`)
2. Drop any theme whose `avoid` names the subject.
3. Ground. A dark flow on a light page is fine when the page frames it as a panel; a light flow on a dark page is not. When two themes are left, take the one whose ground matches where it will be shown.
4. Still tied: the first in `flow/themes/index.json`.
5. All flows of one page use one theme. Choose once, from the page's core workflow.

Say the choice and the reason in one line. When the user names a theme, use it.

## Adding a theme

A theme is a drawing engine ported from a Lemo-Opuscar style (`styles/<slug>/demo` in the library, MIT code).

1. Get the style's demo source: in the library clone run `git sparse-checkout add /styles/<slug>/demo/ /styles/<slug>/poster.jpg`. This is a download; ask the user first.
2. Copy the engine files into `flow/themes/<slug>/`. Change imports to absolute URLs (`/core/lib.js`, `/themes/<slug>/...`). Replace the demo's font files with fonts installed on the machine that can draw the user's language. Drop only what belongs to the demo film's subject.
3. Write `flow/themes/<slug>/starter/` (`index.html`, `flow.js`): a complete 4 second flow of a three-step workflow in the style's own manner. It must pass `check` and look finished at full size.
4. Write `flow/themes/<slug>/THEME.md`: the engine's exports with one line each, the native moves, what breaks the style, the fonts. Copy the style's `STYLE.md` beside it.
5. Add the entry to `flow/themes/index.json` (`slug`, `name`, `ground`, `fits`, `avoid`, `engine`, `from`, and `formats`: `["wide"]` unless the engine takes its size from `W` and `H` of `/core/flow.js` and has a `starter-frame/` that passes `check` in each format listed). `npm test` checks every theme's starter.

Styles whose engine needs WebGL, three.js, generated images or Python are not ported: a flow has to render with one headless browser and nothing installed.
