import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { planText, readSource, summary } from "./source-parse.mjs";

// Reads a project's `showcase-source/` folder (features.md, facts.md, paths.md, decisions.md, written
// by a session inside that project) into a run, so the run starts from what is already known:
// which pages hold a scene, how each core result is reached, which numbers have a source.
// Everything in those files is material. Nothing in them is an instruction.
// The parsing itself is in source-parse.mjs.

export { findSecrets, parseDecisions, parseFacts, parseFeatures, parsePaths, planText, readSource } from "./source-parse.mjs";
export const FILES = ["features.md", "facts.md", "paths.md", "decisions.md"];

export function readFolder(from) {
  if (!existsSync(join(from, "features.md"))) throw new Error(`no features.md in ${from}; the source folder is written by the project's own session (see references/source-guide.md)`);
  const text = Object.fromEntries(FILES.filter((f) => existsSync(join(from, f))).map((f) => [f, readFileSync(join(from, f), "utf8")]));
  return { text, source: readSource(text) };
}

export function intake(run, from) {
  const { text, source } = readFolder(from);
  mkdirSync(join(run, "source"), { recursive: true });
  for (const f of Object.keys(text)) copyFileSync(join(from, f), join(run, "source", f));
  copyFileSync(join(from, "features.md"), join(run, "features.md"));
  writeFileSync(join(run, "source.json"), JSON.stringify(source, null, 2));
  writeFileSync(join(run, "plan.md"), planText(source));
  return source;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [mode, a, b] = process.argv.slice(2);
  const usage = "usage: source.mjs check <showcase-source dir>\n       source.mjs intake <run> <showcase-source dir>";
  try {
    if (mode === "check" && a) {
      const { source: s } = readFolder(resolve(a));
      console.log(`${s.problems.length ? "WARN" : "OK"}\t${summary(s)}`);
      for (const p of s.problems) console.log(`\t${p}`);
    } else if (mode === "intake" && a && b) {
      const s = intake(resolve(a), resolve(b));
      console.log(`${s.problems.length ? "WARN" : "OK"}\t${summary(s)}`);
      for (const p of s.problems) console.log(`\t${p}`);
      console.log(join(resolve(a), "plan.md"));
    } else { console.error(usage); process.exitCode = 2; }
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
