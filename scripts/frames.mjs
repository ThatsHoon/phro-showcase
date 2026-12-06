import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { directionProblems } from "./direction.mjs";
import { findFfmpeg, flowHash, initFlow } from "./flow.mjs";
import { FORMATS } from "./spec.mjs";

// Frames are the same scene composed for a layout slot: 16:9, 1:1, 4:5, 2:3, 3:1.
// One scene (a storyboard shot, or a point from the appeal table) lives in <run>/frames/<id>/,
// with one flow folder per format and one brief, frame.md, shared by all of them.
// `references/frames.md` says which pieces to compose for which kind of content.

export const KINDS = ["service-result", "service-made", "service-board", "tool-workflow", "material"];

const BRIEF = (id, kind, formats) => `# ${id}

- kind: ${kind}
- claim: (one line, the caption of this scene: a verb and what the viewer gets)
- value: (the one real value the eye should land on, with its source)
- lead: (the piece that shows the payoff: file, and the region of it that holds the value)
- side: (the piece that explains the lead: file; a second side only for tall and banner)
- words: (at most 4 strings the viewer reads, each with its source)
- accent: (the page's accent, from style.json or the project's tone)
- motion: loop | still

## Per format

${formats.map((f) => `- ${f} (${FORMATS[f].ratio}, ${FORMATS[f].slot}): (which pieces, what is cropped away)`).join("\n")}
`;

export function initFrames(run, id, formats, { theme = "dark-keynote", kind = "service-result" } = {}) {
  if (!KINDS.includes(kind)) throw new Error(`no kind ${kind}; one of ${KINDS.join(", ")}`);
  for (const f of formats) if (!FORMATS[f]) throw new Error(`no format ${f}; one of ${Object.keys(FORMATS).join(", ")}`);
  const base = join(run, "frames", id);
  mkdirSync(base, { recursive: true });
  const brief = join(base, "frame.md");
  if (!existsSync(brief)) writeFileSync(brief, BRIEF(id, kind, formats));
  const made = [];
  for (const f of formats) {
    const dir = join(base, f);
    if (existsSync(join(dir, "flow.js"))) continue;
    initFlow(dir, theme, { format: f, kind: "frame" });
    mkdirSync(join(dir, "assets"), { recursive: true });
    made.push(dir);
  }
  return { brief, made };
}

// One still out of footage or a deck export, at the moment the action is visible.
export function grab(input, at, out) {
  const ffmpeg = findFfmpeg();
  if (!ffmpeg) throw new Error("no ffmpeg found; install it or set SHOWCASE_FFMPEG to its path");
  if (!existsSync(input)) throw new Error(`no file ${input}`);
  const made = spawnSync(ffmpeg, ["-y", "-loglevel", "error", "-ss", String(at), "-i", input, "-frames:v", "1", "-q:v", "1", out], { encoding: "utf8" });
  if (made.status !== 0 || !existsSync(out)) throw new Error(`ffmpeg could not take a frame at ${at} s: ${(made.stderr || "").trim().split("\n").at(-1)}`);
  return out;
}

// Gathers every checked frame into site/frames/ and writes frames.json, the list a site reads to
// fill its slots. A frame whose files changed after its check is left out and named.
export function collect(run) {
  const unconfirmed = directionProblems(run);
  if (unconfirmed.length) throw new Error(unconfirmed.join("\n"));
  const base = join(run, "frames");
  if (!existsSync(base)) throw new Error(`no frames/ in ${run}; start one with frames.mjs init <run> <id> <formats>`);
  const boardPath = join(run, "storyboard.json");
  const shots = existsSync(boardPath) ? JSON.parse(readFileSync(boardPath, "utf8")).shots ?? [] : [];
  const out = join(run, "site", "frames");
  mkdirSync(out, { recursive: true });
  const frames = [], problems = [];
  for (const id of readdirSync(base, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()) {
    for (const format of Object.keys(FORMATS)) {
      const dir = join(base, id, format);
      if (!existsSync(join(dir, "flow.js"))) continue;
      const checkPath = join(dir, "out", "check.json");
      const check = existsSync(checkPath) ? JSON.parse(readFileSync(checkPath, "utf8")) : null;
      if (!check?.ok || check.hash !== flowHash(dir)) { problems.push(`${id}/${format}: no passing check for its current files; run flow.mjs check ${dir}`); continue; }
      if (check.format !== format) { problems.push(`${id}/${format}: the canvas is ${check.width}x${check.height} (${check.format}), not ${format}`); continue; }
      const poster = join(dir, "out", "poster.png");
      if (!existsSync(poster)) { problems.push(`${id}/${format}: no poster; run flow.mjs still ${dir} or flow.mjs render ${dir}`); continue; }
      const name = `${id}-${format}`;
      copyFileSync(poster, join(out, `${name}.png`));
      const video = join(dir, "out", "flow.mp4");
      if (existsSync(video)) copyFileSync(video, join(out, `${name}.mp4`));
      const shot = shots.find((s) => s.id === id);
      frames.push({
        id, format, ratio: FORMATS[format].ratio, width: check.width, height: check.height,
        poster: `frames/${name}.png`, video: existsSync(video) ? `frames/${name}.mp4` : null,
        claim: shot?.claim ?? null, caption: shot?.caption ?? null, appeal: shot?.appeal ?? null, texts: check.texts.map((t) => t.text),
      });
    }
  }
  writeFileSync(join(out, "frames.json"), JSON.stringify({ made: new Date().toISOString(), frames }, null, 2));
  return { frames, problems, file: join(out, "frames.json") };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [mode, a, b, c] = process.argv.slice(2);
  const word = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : undefined; };
  try {
    if (mode === "init" && a && b && c) {
      const { brief, made } = initFrames(resolve(a), b, c.split(","), { ...(word("theme") ? { theme: word("theme") } : {}), ...(word("kind") ? { kind: word("kind") } : {}) });
      console.log(brief);
      for (const d of made) console.log(d);
    } else if (mode === "grab" && a && b && c) console.log(grab(resolve(a), Number(b), resolve(c)));
    else if (mode === "collect" && a) {
      const r = collect(resolve(a));
      console.log(`${r.problems.length ? "WARN" : "OK"}\t${r.frames.length} frames\t${r.file}`);
      for (const p of r.problems) console.log(`\t${p}`);
      process.exitCode = r.problems.length ? 1 : 0;
    } else {
      console.error(`usage: frames.mjs init <run> <id> <format,format> [--kind ${KINDS.join("|")}] [--theme dark-keynote]\n       frames.mjs grab <video or image> <seconds> <out.png>\n       frames.mjs collect <run>`);
      process.exitCode = 2;
    }
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
