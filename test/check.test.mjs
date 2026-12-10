import { test } from "node:test";
import { copyOf } from "../scripts/copy.mjs";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { checkRun, imageSize } from "../scripts/check.mjs";
import { addFlow, baseline, writeRun, pngHeader, jpegHeader, withFeatures } from "./helpers.mjs";
import { utimesSync } from "node:fs";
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

const g11 = (spec) => checkRun(writeRun(spec)).find((r) => r.gate === "G11");

test("G11 fails without an appeal analysis or with fewer than two core points", () => {
  const none = baseline();
  delete none.appeal;
  assert.match(g11(none).problems.join(" "), /appeal\.json/);
  const thin = baseline();
  thin.appeal.points[1].kind = "support";
  assert.match(g11(thin).problems.join(" "), /core/);
});

test("G11 fails on a core point with no by-hand cost, payoff or proof", () => {
  const spec = baseline();
  spec.appeal.points[0].by_hand = "";
  assert.match(g11(spec).problems.join(" "), /board: no by_hand/);
});

test("G11 fails when the hero or the first workflow shot shows a supporting point", () => {
  const spec = baseline();
  spec.storyboard.shots[1].appeal = "move";
  spec.storyboard.shots[2].appeal = "board";
  spec.storyboard.shots[2].actions = [{ click: "#a" }];
  assert.match(g11(spec).problems.join(" "), /02-add: the first workflow shot/);
});

test("G11 fails on a shot with no point, an unknown point, or a core point no shot shows", () => {
  const spec = baseline();
  delete spec.storyboard.shots[1].appeal;
  spec.storyboard.shots[3].appeal = "nope";
  const text = g11(spec).problems.join(" ");
  assert.match(text, /02-add: names no appeal point/);
  assert.match(text, /04-done: unknown appeal point nope/);
  assert.match(text, /summary: no shot shows this core point/);
});

test("G11 fails on a core point photographed without operating the service", () => {
  const spec = baseline();
  delete spec.storyboard.shots[3].actions;
  assert.match(g11(spec).problems.join(" "), /04-done: shows a core point but has no actions/);
  spec.appeal.points[1].static = "요약 화면은 주소만으로 완성된 상태가 열림";
  assert.equal(g11(spec).ok, true);
});

test("G11 fails when supporting points take more than a third of the workflow", () => {
  const spec = baseline();
  spec.storyboard.shots[3].appeal = "move";
  spec.storyboard.shots.push({ ...spec.storyboard.shots[1], id: "05-sum", appeal: "summary" });
  spec.images["05-sum"] = [2880, 1800];
  assert.match(g11(spec).problems.join(" "), /supporting/);
});

test("G1 fails on a part that was not captured, is too small, or when a shot has more than four", () => {
  const g1 = (spec) => checkRun(writeRun(spec)).find((r) => r.gate === "G1");
  const ok = baseline();
  ok.storyboard.shots[1].parts = [{ id: "a", crop: "#a" }];
  ok.parts = { "02-add": [["a", 900, 600]] };
  assert.equal(g1(ok).ok, true, g1(ok).problems.join(" "));
  const missing = baseline();
  missing.storyboard.shots[1].parts = [{ id: "a", crop: "#a" }, { id: "b", crop: "#b" }];
  missing.parts = { "02-add": [["a", 300, 200]] };
  const text = g1(missing).problems.join(" ");
  assert.match(text, /02-add: part b not captured/);
  assert.match(text, /02-add: part a is 300px wide/);
  const many = baseline();
  many.storyboard.shots[1].parts = ["a", "b", "c", "d", "e"].map((id) => ({ id, crop: `#${id}` }));
  many.parts = { "02-add": ["a", "b", "c", "d", "e"].map((id) => [id, 900, 600]) };
  assert.match(g1(many).problems.join(" "), /02-add: 5 parts/);
});

const g12 = (spec) => checkRun(writeRun(spec)).find((r) => r.gate === "G12");

test("G12 passes when the copy was reviewed as it stands and nothing is left open", () => {
  assert.equal(g12(baseline()).ok, true, g12(baseline()).problems.join(" "));
});

test("G12 fails without a review, after the text changed, or with a finding left open", () => {
  const none = baseline();
  none.review = false;
  assert.match(g12(none).problems.join(" "), /copy-review\.json/);
  const stale = baseline();
  stale.review = { hash: "0000", rounds: [{ findings: 2, fixed: 2 }], open: [] };
  assert.match(g12(stale).problems.join(" "), /changed since the review/);
  const open = baseline();
  open.review = { rounds: [{ findings: 1, fixed: 0 }], open: [{ key: "tagline", why: "번역투" }] };
  assert.match(g12(open).problems.join(" "), /tagline/);
  const kept = baseline();
  kept.review = { rounds: [{ findings: 1, fixed: 0 }], open: [{ key: "tagline", why: "번역투", kept: "서비스가 쓰는 문구 그대로" }] };
  assert.equal(g12(kept).ok, true);
});

test("G3 fails without the reason it was made, without its source, or when it runs long", () => {
  const g3 = (spec) => checkRun(writeRun(spec)).find((r) => r.gate === "G3");
  assert.equal(g3(baseline()).ok, true, g3(baseline()).problems.join(" "));
  const none = baseline();
  delete none.case.origin;
  assert.match(g3(none).problems.join(" "), /origin/);
  const unsourced = baseline();
  unsourced.case.origin.source = "";
  assert.match(g3(unsourced).problems.join(" "), /origin: no source/);
  const long = baseline();
  long.case.origin.body = ["가", "나", "다", "라", "마", "바"];
  assert.match(g3(long).problems.join(" "), /origin: 6 paragraphs/);
});

test("text drawn inside a flow is part of the copy, so editing it makes the review stale", () => {
  const spec = baseline();
  spec.storyboard.shots[1].flow = "flows/02-add";
  const dir = writeRun(spec);
  const texts = join(addFlow(dir, "02-add"), "out", "texts.json");
  writeFileSync(texts, JSON.stringify(["작업이 보드에 올라갑니다", "board.json", "둘째 줄입니다"]));
  const before = copyOf(dir);
  assert.deepEqual(before.items.filter((i) => i.key.startsWith("02-add.flow.")).map((i) => i.text), ["작업이 보드에 올라갑니다", "둘째 줄입니다"]);
  writeFileSync(texts, JSON.stringify(["작업이 보드에 바로 올라갑니다", "board.json", "둘째 줄입니다"]));
  assert.notEqual(copyOf(dir).hash, before.hash);
});

test("G10 fails a page where three flows use the same move", () => {
  const spec = baseline();
  const ids = spec.storyboard.shots.slice(1, 4).map((s) => s.id);
  spec.storyboard.shots.slice(1, 4).forEach((s) => { s.flow = `flows/${s.id}`; });
  const dir = writeRun(spec);
  ids.forEach((id, i) => { const base = addFlow(dir, id); writeFileSync(join(base, "flow.md"), `- concept: x\n- move: ${i < 2 ? "route" : "snap grid"}\n`); utimesSync(join(base, "flow.md"), 1000, 1000); });
  const g10 = () => checkRun(dir).find((r) => r.gate === "G10").problems.join(" ");
  assert.doesNotMatch(g10(), /use the move/);
  writeFileSync(join(dir, "flows", ids[2], "flow.md"), "- concept: x\n- move: Route\n"); utimesSync(join(dir, "flows", ids[2], "flow.md"), 1000, 1000);
  assert.match(g10(), /3 flows use the move "route"/);
});

test("G10 passes a checked and rendered flow and fails one that is unchecked, edited since, unrendered or misnamed", () => {
  const g10 = (dir) => checkRun(dir).find((r) => r.gate === "G10");
  const make = (play, opts) => {
    const spec = baseline();
    spec.storyboard.shots[1].flow = "flows/02-add";
    if (play) spec.storyboard.shots[1].play = play;
    const dir = writeRun(spec);
    addFlow(dir, "02-add", opts);
    return dir;
  };
  assert.equal(g10(writeRun(baseline())).ok, true);
  assert.deepEqual(g10(make()).problems, []);
  assert.match(g10(make("loop", { checked: false })).problems.join(" "), /02-add: the flow has no passing check/);
  assert.match(g10(make("loop", { video: false })).problems.join(" "), /02-add: flow\.mp4 is missing or older than the check/);
  assert.deepEqual(g10(make("still", { video: false })).problems, []);
  assert.match(g10(make("gif")).problems.join(" "), /02-add: play is "gif", use loop or still/);
  const edited = make();
  utimesSync(join(edited, "flows", "02-add", "flow.js"), 2500, 2500);
  assert.match(g10(edited).problems.join(" "), /02-add: flow\.js changed after the flow was checked/);
  const gone = baseline();
  gone.storyboard.shots[1].flow = "flows/none";
  assert.match(g10(writeRun(gone)).problems.join(" "), /02-add: no flow at flows\/none/);
});

test("G1 takes a flow poster at the flow's own 1920 px and still wants 2400 px from a capture", () => {
  const spec = baseline();
  spec.storyboard.shots[1].flow = "flows/02-add";
  const dir = writeRun(spec);
  addFlow(dir, "02-add");
  writeFileSync(join(dir, "shots", "02-add.png"), pngHeader(1920, 1080));
  const g1 = (d) => checkRun(d).find((r) => r.gate === "G1").problems.join(" ");
  assert.doesNotMatch(g1(dir), /02-add: 1920px wide/);
  writeFileSync(join(dir, "shots", "02-add.png"), pngHeader(1280, 720));
  assert.match(g1(dir), /02-add: 1280px wide, needs 1920px/);
  const plain = writeRun(baseline());
  writeFileSync(join(plain, "shots", "02-add.png"), pngHeader(1920, 1080));
  assert.match(g1(plain), /02-add: 1920px wide, needs 2400px/);
});
