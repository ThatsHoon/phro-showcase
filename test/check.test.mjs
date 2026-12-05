import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { checkRun, imageSize } from "../scripts/check.mjs";
import { baseline, writeRun, pngHeader, jpegHeader, withFeatures } from "./helpers.mjs";
import { readFeatures } from "../scripts/check.mjs";

const failed = (results) => results.filter((r) => !r.ok).map((r) => r.gate);

test("imageSize reads PNG and JPEG headers", () => {
  assert.deepEqual(imageSize(pngHeader(2880, 1800)), { width: 2880, height: 1800 });
  assert.deepEqual(imageSize(jpegHeader(2560, 1600)), { width: 2560, height: 1600 });
});

test("a valid run passes every gate", () => {
  const results = checkRun(writeRun(baseline()));
  assert.deepEqual(failed(results), []);
});

test("G1 fails on a 1x capture", () => {
  const spec = baseline();
  spec.images["03-move"] = [1440, 900];
  assert.ok(failed(checkRun(writeRun(spec))).includes("G1"));
});

test("G1 fails when aspect ratios differ within the set", () => {
  const spec = baseline();
  spec.images["04-done"] = [2880, 2400];
  assert.ok(failed(checkRun(writeRun(spec))).includes("G1"));
});

test("G1 fails when a storyboard shot has no captured file", () => {
  const spec = baseline();
  delete spec.images["04-done"];
  assert.ok(failed(checkRun(writeRun(spec))).includes("G1"));
});

test("G1 fails on zero shots", () => {
  const spec = baseline();
  spec.storyboard.shots = [];
  spec.images = {};
  assert.ok(failed(checkRun(writeRun(spec))).includes("G1"));
});

test("G2 fails on a Retake grade or missing grade", () => {
  const spec = baseline();
  spec.storyboard.shots[1].qa = { grade: "Retake" };
  assert.ok(failed(checkRun(writeRun(spec))).includes("G2"));
  const spec2 = baseline();
  delete spec2.storyboard.shots[2].qa;
  assert.ok(failed(checkRun(writeRun(spec2))).includes("G2"));
});

test("G2 fails on a visually weak screen or one with no visual named", () => {
  const spec = baseline();
  spec.storyboard.shots[2].qa.visual = "text-list";
  assert.ok(failed(checkRun(writeRun(spec))).includes("G2"));
  const spec2 = baseline();
  delete spec2.storyboard.shots[3].qa.visual;
  assert.ok(failed(checkRun(writeRun(spec2))).includes("G2"));
});

test("G2 fails on placeholder words in visible text", () => {
  const spec = baseline();
  spec.storyboard.shots[2].body = "Lorem ipsum dolor";
  assert.ok(failed(checkRun(writeRun(spec))).includes("G2"));
});

test("G3 fails on three annotations", () => {
  const spec = baseline();
  const a = { x: 1, y: 1, w: 5, h: 5, label: "x" };
  spec.storyboard.shots[1].annotations = [a, a, a];
  assert.ok(failed(checkRun(writeRun(spec))).includes("G3"));
});

test("G3 fails on a caption joining two ideas or running long", () => {
  const spec = baseline();
  spec.storyboard.shots[1].caption = "작업 추가 및 상태 이동";
  assert.ok(failed(checkRun(writeRun(spec))).includes("G3"));
  const spec2 = baseline();
  spec2.storyboard.shots[1].caption = "가".repeat(31);
  assert.ok(failed(checkRun(writeRun(spec2))).includes("G3"));
});

test("G3 fails without exactly one hero and at least three workflow shots", () => {
  const spec = baseline();
  spec.storyboard.shots[0].section = "workflow";
  assert.ok(failed(checkRun(writeRun(spec))).includes("G3"));
  const spec2 = baseline();
  spec2.storyboard.shots.pop();
  delete spec2.images["04-done"];
  assert.ok(failed(checkRun(writeRun(spec2))).includes("G3"));
});

test("G4 fails on a metric without a source", () => {
  const spec = baseline();
  spec.case.outcomes[0].source = " ";
  assert.ok(failed(checkRun(writeRun(spec))).includes("G4"));
});

test("G4 fails without exactly three takeaways", () => {
  const spec = baseline();
  spec.case.takeaways.pop();
  assert.ok(failed(checkRun(writeRun(spec))).includes("G4"));
});

test("a broken JSON file is reported, not thrown", () => {
  const dir = writeRun(baseline());
  writeFileSync(join(dir, "case.json"), "{");
  const results = checkRun(dir);
  assert.ok(results.some((r) => !r.ok));
});

test("readFeatures parses ids, sections and text from a feature list", () => {
  const dir = writeRun(withFeatures(baseline()));
  const features = readFeatures(dir);
  assert.equal(features.length, 5);
  assert.deepEqual(features[0], { id: "A-01", section: "A. 보드", text: "보드에서 모든 작업을 본다" });
  assert.equal(readFeatures(writeRun(baseline())), null);
});

test("G8 passes when every listed feature is shown or skipped with a reason", () => {
  assert.deepEqual(failed(checkRun(writeRun(withFeatures(baseline())))), []);
});

test("G8 fails on a listed feature that is neither shown nor skipped", () => {
  const spec = withFeatures(baseline());
  spec.storyboard.skip = [];
  const results = checkRun(writeRun(spec));
  assert.ok(failed(results).includes("G8"));
  assert.ok(results.find((r) => r.gate === "G8").problems.some((p) => p.includes("B-02")));
});

test("G8 fails on a skip without a reason or an id not in the list", () => {
  const spec = withFeatures(baseline());
  spec.storyboard.skip = [{ ids: ["B-02"], reason: " " }];
  assert.ok(failed(checkRun(writeRun(spec))).includes("G8"));
  const spec2 = withFeatures(baseline());
  spec2.storyboard.shots[1].features = ["A-02", "Z-99"];
  assert.ok(failed(checkRun(writeRun(spec2))).includes("G8"));
});

test("G8 fails on a workflow shot that cites no feature when a list exists", () => {
  const spec = withFeatures(baseline());
  delete spec.storyboard.shots[2].features;
  spec.storyboard.skip = [{ ids: ["A-03", "B-02"], reason: "다른 장면과 겹침" }];
  assert.ok(failed(checkRun(writeRun(spec))).includes("G8"));
});

test("G1 judges mobile shots against the mobile size and their own aspect", () => {
  const spec = baseline();
  spec.storyboard.shots[2].viewport = "mobile";
  spec.images["03-move"] = [1170, 2532];
  const ok = checkRun(writeRun(spec)).find((r) => r.gate === "G1");
  assert.deepEqual(ok.problems, []);
  spec.images["03-move"] = [780, 1688];
  const small = checkRun(writeRun(spec)).find((r) => r.gate === "G1");
  assert.match(small.problems.join("\n"), /03-move: 780px wide, needs 1170px/);
});
