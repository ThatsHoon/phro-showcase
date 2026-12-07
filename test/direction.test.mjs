import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkRun } from "../scripts/check.mjs";
import { confirmDirection, directionProblems, initDirection } from "../scripts/direction.mjs";
import { baseline, writeRun } from "./helpers.mjs";

const TEXT = "# Direction\n\n## Key flow\n\nPick three members, read the team DPS 29.5K.\n\n## Direction\n\nThe result first, then how little it takes.\n\n## What will be made\n\nThe page and a key visual (the slot prints its own words).\n";
const fresh = () => mkdtempSync(join(tmpdir(), "direction-test-"));

test("a direction is confirmed only as written text with the user's words, and only for that text", () => {
  const run = fresh();
  assert.match(directionProblems(run)[0], /no direction\.md/);
  initDirection(run);
  assert.match(directionProblems(run).join("\n"), /"Key flow" still holds the template's note/);
  assert.throws(() => confirmDirection(run, "ok"), /still holds the template's note/);
  writeFileSync(join(run, "direction.md"), TEXT);
  assert.match(directionProblems(run)[0], /not confirmed/);
  assert.throws(() => confirmDirection(run, "  "), /user's words/);
  confirmDirection(run, "이 방향으로 진행해");
  assert.deepEqual(directionProblems(run), []);
  assert.equal(JSON.parse(readFileSync(join(run, "direction.json"), "utf8")).said, "이 방향으로 진행해");
  writeFileSync(join(run, "direction.md"), TEXT.replace("29.5K", "31.2K"));
  assert.match(directionProblems(run)[0], /changed after the user confirmed it/);
  writeFileSync(join(run, "direction.md"), TEXT.replace("## Direction\n\nThe result first, then how little it takes.", "## Direction\n"));
  assert.match(directionProblems(run)[0], /"Direction" is empty/);
});

test("a run that draws flows needs the theme the user chose in its direction", () => {
  const run = fresh();
  writeFileSync(join(run, "direction.md"), TEXT);
  confirmDirection(run, "ok, go");
  assert.deepEqual(directionProblems(run), []);
  mkdirSync(join(run, "flows", "need"), { recursive: true });
  writeFileSync(join(run, "flows", "need", "flow.js"), "");
  assert.match(directionProblems(run)[0], /"Theme" is empty/);
  writeFileSync(join(run, "direction.md"), `${TEXT}\n## Theme\n\nswiss-motion, chosen by the user. Shown: swiss-motion, dark-keynote.\n`);
  assert.match(directionProblems(run)[0], /changed after the user confirmed it/);
  confirmDirection(run, "Swiss로 진행");
  assert.deepEqual(directionProblems(run), []);
  const untouched = fresh();
  initDirection(untouched);
  assert.match(directionProblems(untouched).join("\n"), /"Theme" still holds the template's note/);
});

test("G16 stops the build of a run whose direction nobody confirmed", () => {
  const gate = (dir) => checkRun(dir).find((g) => g.gate === "G16");
  assert.equal(gate(writeRun(baseline())).ok, true);
  const unasked = gate(writeRun({ ...baseline(), direction: false }));
  assert.equal(unasked.ok, false);
  assert.match(unasked.problems[0], /no direction\.md/);
});
