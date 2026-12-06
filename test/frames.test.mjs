import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { FORMATS, checkFlow, formatOf, initFlow, stillFlow, themes } from "../scripts/flow.mjs";
import { collect, initFrames } from "../scripts/frames.mjs";
import { confirmed } from "./helpers.mjs";

const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAIAAABxZ0isAAAAEklEQVR4nGNgYGD4jwMzDEYJAFP9R7mCVNQsAAAAAElFTkSuQmCC", "base64");
const tmp = () => mkdtempSync(join(tmpdir(), "frames-test-"));
const size = (dir) => readFileSync(join(dir, "index.html"), "utf8").match(/width="(\d+)" height="(\d+)"/).slice(1).map(Number);

test("every format has even sides and a name the canvas size maps back to", () => {
  for (const [name, f] of Object.entries(FORMATS)) {
    assert.equal(f.width % 2 + f.height % 2, 0, `${name} must encode to H.264`);
    assert.equal(formatOf(f.width, f.height), name);
  }
  assert.equal(formatOf(1000, 1000), null);
});

test("init writes the format's canvas, and a theme refuses a format it is not drawn for", () => {
  const dir = join(tmp(), "a");
  initFlow(dir, "dark-keynote", { format: "portrait" });
  assert.deepEqual(size(dir), [1080, 1350]);
  assert.match(readFileSync(join(dir, "flow.js"), "utf8"), /zones\(/, "a non-wide start is a frame, laid out by zones");
  assert.throws(() => initFlow(join(tmp(), "b"), "whiteboard", { format: "square" }), /drawn for wide only/);
  assert.throws(() => initFlow(join(tmp(), "c"), "dark-keynote", { format: "cinema" }), /no format cinema/);
  assert.throws(() => initFlow(join(tmp(), "d"), "dark-keynote", { format: "square", kind: "flow" }), /laid out for wide/);
  assert.ok(themes().every((t) => t.formats.includes("wide")));
});

test("one scene gets a brief and a folder per format, and a second init keeps what is there", () => {
  const run = tmp();
  const first = initFrames(run, "01-result", ["wide", "square"], { kind: "service-result" });
  assert.equal(first.made.length, 2);
  assert.match(readFileSync(first.brief, "utf8"), /- square \(1:1/);
  writeFileSync(first.brief, "mine");
  const again = initFrames(run, "01-result", ["wide", "square", "tall"]);
  assert.equal(again.made.length, 1);
  assert.equal(readFileSync(first.brief, "utf8"), "mine");
  assert.throws(() => initFrames(run, "02", ["wide"], { kind: "poster" }), /no kind poster/);
});

test("a frame without its assets fails the check, and collect lists only frames checked as they are now", async () => {
  const run = tmp();
  initFrames(run, "01-result", ["square"]);
  const dir = join(run, "frames", "01-result", "square");
  const empty = await checkFlow(dir);
  assert.ok(!empty.ok && empty.problems.some((p) => /404 .*assets\/lead\.png/.test(p)), "a placeholder never ships");
  for (const name of ["lead.png", "side.png"]) writeFileSync(join(dir, "assets", name), PIXEL);
  const ok = await checkFlow(dir);
  assert.deepEqual(ok.problems, []);
  assert.deepEqual([ok.format, ok.width, ok.height], ["square", 1080, 1080]);
  await stillFlow(dir);
  mkdirSync(join(run, "site"), { recursive: true });
  writeFileSync(join(run, "storyboard.json"), JSON.stringify({ shots: [{ id: "01-result", claim: "결과가 바로 나온다", appeal: "dps" }] }));
  assert.throws(() => collect(run), /no direction\.md/, "nothing is handed over before the direction is confirmed");
  const got = collect(confirmed(run));
  assert.deepEqual(got.problems, []);
  assert.deepEqual(got.frames.map((f) => [f.id, f.format, f.ratio, f.appeal, f.video]), [["01-result", "square", "1:1", "dps", null]]);
  assert.ok(existsSync(join(run, "site", "frames", "01-result-square.png")));
  writeFileSync(join(dir, "flow.js"), readFileSync(join(dir, "flow.js"), "utf8") + "\n");
  assert.match(collect(run).problems[0], /no passing check for its current files/);
});
