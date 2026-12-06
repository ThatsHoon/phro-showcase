import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { checkRun } from "../scripts/check.mjs";
import { evidenceOf, lookOf } from "../scripts/review.mjs";
import { baseline, pngHeader, writeRun } from "./helpers.mjs";

const gate = (dir, name) => checkRun(dir).find((r) => r.gate === name);
const said = (dir, name) => gate(dir, name).problems.join(" ");
const put = (dir, name, data) => writeFileSync(join(dir, name), JSON.stringify(data));

function repoRun(edit = () => {}) {
  const spec = baseline();
  spec.storyboard.shots[1].evidence = ["skills/add/SKILL.md:2"];
  edit(spec);
  const dir = writeRun(spec);
  mkdirSync(join(dir, "repo", "skills", "add"), { recursive: true });
  writeFileSync(join(dir, "repo", "skills", "add", "SKILL.md"), "# add\nOne call puts the task on the board.\nlast\n");
  return dir;
}

test("G12 fails while lines are listed as unreviewed", () => {
  const spec = baseline();
  spec.review = { unreviewed: ["02-add.flow.0"] };
  assert.match(said(writeRun(spec), "G12"), /1 line not read by a reviewer: 02-add\.flow\.0/);
});

test("G2 refuses text marked as temporary", () => {
  const spec = baseline();
  spec.case.origin.title = "(임시) 만든 계기";
  assert.match(said(writeRun(spec), "G2"), /placeholder text/);
});

test("G13 wants a reviewer's pass on every shot image as it is now", () => {
  const spec = baseline();
  spec.look = false;
  const dir = writeRun(spec);
  assert.match(said(dir, "G13"), /no visual-review\.json/);
  const { hash, items } = lookOf(dir);
  assert.deepEqual(items.map((i) => i.id), ["01-hero", "02-add", "03-move", "04-done"]);
  const all = items.map((i) => ({ id: i.id, verdict: "pass" }));
  put(dir, "visual-review.json", { hash, shots: all });
  assert.deepEqual(gate(dir, "G13").problems, []);
  put(dir, "visual-review.json", { hash, shots: [...all.slice(1), { id: "01-hero", verdict: "fail", why: "text overlaps the wire" }] });
  assert.match(said(dir, "G13"), /01-hero: the reviewer did not pass it \(text overlaps the wire\)/);
  put(dir, "visual-review.json", { hash, shots: all.slice(1) });
  assert.match(said(dir, "G13"), /01-hero: no verdict/);
  put(dir, "visual-review.json", { hash, shots: all });
  writeFileSync(join(dir, "shots", "02-add.png"), pngHeader(2881, 1800));
  assert.match(said(dir, "G13"), /an image changed since the review/);
});

test("G14 wants a reviewer to confirm that each cited line backs its claim", () => {
  assert.deepEqual(gate(writeRun(baseline()), "G14").problems, []);
  const dir = repoRun();
  assert.match(said(dir, "G14"), /no evidence-review\.json/);
  const { hash, items } = evidenceOf(dir);
  assert.deepEqual(items, [{ id: "02-add", claim: "작업 추가가 한 번에 끝남", cites: [{ cite: "skills/add/SKILL.md:2", text: "One call puts the task on the board." }] }]);
  put(dir, "evidence-review.json", { hash, shots: [{ id: "02-add", verdict: "supports" }] });
  assert.deepEqual(gate(dir, "G14").problems, []);
  put(dir, "evidence-review.json", { hash, shots: [{ id: "02-add", verdict: "not", why: "the line is a heading" }] });
  assert.match(said(dir, "G14"), /02-add: the cited lines do not back the claim \(the line is a heading\)/);
  put(dir, "evidence-review.json", { hash, shots: [{ id: "02-add", verdict: "supports" }] });
  writeFileSync(join(dir, "repo", "skills", "add", "SKILL.md"), "# add\nchanged\nlast\n");
  assert.match(said(dir, "G14"), /a claim or a cited line changed since the review/);
});

test("G15 wants one shot of real output from running the tool in a repository run", () => {
  assert.deepEqual(gate(writeRun(baseline()), "G15").problems, []);
  assert.match(said(repoRun(), "G15"), /no shot shows real output/);
  const real = (extra) => repoRun((spec) => Object.assign(spec.storyboard.shots[3], { output: "output/report.md", ran: "/search report ...", ...extra }));
  const missing = real();
  assert.match(said(missing, "G15"), /04-done: no file at output\/report\.md/);
  mkdirSync(join(missing, "output"));
  writeFileSync(join(missing, "output", "report.md"), "# report");
  assert.deepEqual(gate(missing, "G15").problems, []);
  const drawn = real({ flow: "flows/04-done" });
  mkdirSync(join(drawn, "output"));
  writeFileSync(join(drawn, "output", "report.md"), "# report");
  assert.match(said(drawn, "G15"), /04-done: a drawn flow is not real output/);
  const unsaid = real({ ran: "" });
  assert.match(said(unsaid, "G15"), /04-done: "ran" does not say what was run/);
});

test("a shot with parts is looked at as its parts, and a changed part asks for a new look", () => {
  const spec = baseline();
  spec.look = false;
  spec.storyboard.shots[1].parts = [{ id: "panel", crop: "#panel", label: "패널" }];
  spec.parts = { "02-add": [["panel", 1200, 800]] };
  const dir = writeRun(spec);
  const { hash, items } = lookOf(dir);
  assert.deepEqual(items[1].parts, ["shots/02-add--panel.png"]);
  assert.deepEqual(items[0].parts, []);
  put(dir, "visual-review.json", { hash, shots: items.map((i) => ({ id: i.id, verdict: "pass" })) });
  assert.deepEqual(gate(dir, "G13").problems, []);
  writeFileSync(join(dir, "shots", "02-add--panel.png"), pngHeader(1201, 800));
  assert.match(said(dir, "G13"), /an image changed since the review/);
});
