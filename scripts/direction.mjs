import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// The direction of a run, confirmed by the user before anything is made: which flow of the product
// the content is built around, how the scenes are ordered and why, and what will be produced.
// <run>/direction.md holds it; <run>/direction.json records the user's word for exactly that text.
// Editing direction.md afterwards (a new key flow, a key visual added) asks for their word again.
// `references/confirm.md` says what to write and how to ask.

export const SECTIONS = ["Key flow", "Direction", "What will be made", "Theme", "Left out", "Not sure"];
const REQUIRED = SECTIONS.slice(0, 3);

const TEMPLATE = `# Direction

## Key flow

(The one path through the product this content is built around: where the user starts, what they do, what they hold at the end, with the real value. One line on why this flow and not the runner-up.)

## Direction

(The order of the scenes and the reason for it, in one line each. Who the viewer is and what should have changed in their mind by the last scene.)

## What will be made

(The page, the frames with their formats, a key visual and which condition calls for it, a clip. Name the piece or the scene each one is built from.)

## Theme

(For drawn flows: the theme the user chose, and the candidates whose starter frames they were shown, the recommended one first. "None" when the run draws no flow.)

## Left out

(What the product does that this content will not show, and why.)

## Not sure

(The one or two things you would decide differently if the user said so. "None" when there is none.)
`;

export const directionHash = (run) => createHash("sha256").update(readFileSync(join(run, "direction.md"), "utf8").replace(/\r\n/g, "\n").trim()).digest("hex").slice(0, 16);

export function sectionsOf(text) {
  const out = {};
  let name = null;
  for (const line of text.split(/\r?\n/)) {
    const h = line.match(/^##\s+(.+?)\s*$/);
    if (h) { name = h[1]; out[name] = ""; } else if (name) out[name] += `${line}\n`;
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.trim()]));
}

const hasFlows = (run) => existsSync(join(run, "flows")) && readdirSync(join(run, "flows")).some((d) => existsSync(join(run, "flows", d, "flow.js")));

// What still stands between this run and making anything. Empty when the user confirmed the text as it is now.
export function directionProblems(run) {
  if (!existsSync(join(run, "direction.md"))) return ["no direction.md: write the key flow and the direction (direction.mjs init), show it to the user and record their word (direction.mjs confirm)"];
  const sections = sectionsOf(readFileSync(join(run, "direction.md"), "utf8")), problems = [];
  for (const name of REQUIRED) {
    const body = sections[name];
    if (!body) problems.push(`direction.md: "${name}" is empty`);
    else if (/^\(.*\)$/s.test(body)) problems.push(`direction.md: "${name}" still holds the template's note`);
  }
  // A run that draws flows names the theme the user picked from the candidates they were shown.
  const theme = sections.Theme;
  if (theme !== undefined && /^\(.*\)$/s.test(theme)) problems.push(`direction.md: "Theme" still holds the template's note`);
  else if (!theme && hasFlows(run)) problems.push('direction.md: "Theme" is empty: show the candidate themes\' starter frames, write the one the user chose and the ones shown, and confirm again');
  if (problems.length) return problems;
  if (!existsSync(join(run, "direction.json"))) return ["the direction is not confirmed: show direction.md to the user, then direction.mjs confirm <run> \"<their words>\""];
  let record;
  try { record = JSON.parse(readFileSync(join(run, "direction.json"), "utf8")); } catch { return ["direction.json cannot be read"]; }
  if (!String(record.said ?? "").trim()) problems.push("direction.json has no `said`: the user's own words of approval");
  if (record.hash !== directionHash(run)) problems.push("direction.md changed after the user confirmed it: show the new text and confirm again");
  return problems;
}

export function initDirection(run) {
  const path = join(run, "direction.md");
  if (existsSync(path)) throw new Error(`${path} is already there; edit it`);
  writeFileSync(path, TEMPLATE);
  return path;
}

export function confirmDirection(run, said) {
  if (!String(said ?? "").trim()) throw new Error("give the user's words of approval; a direction nobody confirmed is not confirmed");
  const before = directionProblems(run).filter((p) => p.startsWith("direction.md:") || p.startsWith("no direction.md"));
  if (before.length) throw new Error(before.join("\n"));
  const record = { hash: directionHash(run), said: String(said).trim(), at: new Date().toISOString() };
  writeFileSync(join(run, "direction.json"), JSON.stringify(record, null, 2));
  return record;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [mode, runArg, ...words] = process.argv.slice(2);
  const usage = "usage: direction.mjs init <run>\n       direction.mjs confirm <run> \"<the user's words>\"\n       direction.mjs check <run>";
  try {
    if (mode === "init" && runArg) console.log(initDirection(resolve(runArg)));
    else if (mode === "confirm" && runArg) console.log(`OK\t${confirmDirection(resolve(runArg), words.join(" ")).hash}`);
    else if (mode === "check" && runArg) {
      const problems = directionProblems(resolve(runArg));
      console.log(problems.length ? "FAIL" : "OK");
      for (const p of problems) console.log(`\t${p}`);
      if (problems.length) process.exitCode = 1;
    } else { console.error(usage); process.exitCode = 2; }
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
