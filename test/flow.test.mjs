import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { test } from "node:test";
import { LIMITS, ROOT, checkFlow, findFfmpeg, flowHash, initFlow, readBrief, readNeed, renderFlow, themes } from "../scripts/flow.mjs";
import { resolveRequest } from "../scripts/flow-serve.mjs";

const PAGE = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><canvas id="c" width="1920" height="1080"></canvas><script type="module" src="flow.js"></script></body></html>`;

function makeFlow(body, dur = 3) {
  const dir = mkdtempSync(join(tmpdir(), "flow-test-"));
  writeFileSync(join(dir, "index.html"), PAGE);
  writeFileSync(join(dir, "flow.js"), `import { defineFlow, say } from '/core/flow.js';
defineFlow({ dur: ${dur}, draw(g, t, read) {
  g.fillStyle = '#111'; g.fillRect(0, 0, 1920, 1080); g.fillStyle = '#fff'; g.font = '60px sans-serif';
  ${body}
} });`);
  return dir;
}

const MOVING = "g.fillRect(100 + t * 300, 500, 80, 80); say(g, read, 'label', '완료', 200, 200);";

test("a request stays inside the plugin folder or the mounted flow folder", () => {
  const root = resolve("/plugin"), flow = resolve("/work/flow");
  assert.equal(resolveRequest(root, flow, "/core/lib.js?x=1").path, join(root, "core", "lib.js"));
  assert.equal(resolveRequest(root, flow, "/@flow/flow.js").path, join(flow, "flow.js"));
  assert.equal(resolveRequest(root, flow, "/@flow/../secret.txt").status, 403);
  assert.equal(resolveRequest(root, flow, "/%2e%2e/secret.txt").status, 403);
  assert.equal(resolveRequest(root, flow, "/%zz").status, 400);
  assert.ok(resolveRequest(root, flow, "/themes/a/engine.js").path.startsWith(root + sep));
});

test("reading time grows with the text and never drops under a second", () => {
  assert.equal(readNeed("OK"), 1);
  assert.ok(readNeed("주장마다 원문 줄 번호를 단다") > readNeed("인용 일치"));
  assert.ok(Math.abs(readNeed("가나다라마") - 1.8) < 1e-9);
});

test("the hash follows the flow's files and ignores its output", () => {
  const dir = makeFlow(MOVING);
  const before = flowHash(dir);
  mkdirSync(join(dir, "out"));
  writeFileSync(join(dir, "out", "poster.png"), "x");
  assert.equal(flowHash(dir), before);
  writeFileSync(join(dir, "flow.js"), readFileSync(join(dir, "flow.js"), "utf8") + "\n");
  assert.notEqual(flowHash(dir), before);
});

test("init copies a theme's starter and never overwrites a flow", () => {
  const dir = join(mkdtempSync(join(tmpdir(), "flow-test-")), "one");
  mkdirSync(join(ROOT, "themes", "dark-keynote", "starter", "out"), { recursive: true });
  initFlow(dir, "dark-keynote");
  assert.ok(existsSync(join(dir, "index.html")) && existsSync(join(dir, "flow.js")));
  assert.ok(!existsSync(join(dir, "out")), "the starter's own renders are not copied");
  assert.throws(() => initFlow(dir, "dark-keynote"), /already has flow\.js/);
  assert.throws(() => initFlow(join(dir, "two"), "no-such-theme"), /no theme no-such-theme/);
});

test("check passes a moving 3 second flow and records the hash it checked", async () => {
  const dir = makeFlow(MOVING);
  const r = await checkFlow(dir);
  assert.deepEqual(r.problems, []);
  const saved = JSON.parse(readFileSync(join(dir, "out", "check.json"), "utf8"));
  assert.equal(saved.ok, true);
  assert.equal(saved.hash, flowHash(dir));
  assert.deepEqual(saved.texts.map((t) => t.text), ["완료"]);
});

test("check refuses a brief with no concept or move, and accepts one that names both", async () => {
  const dir = makeFlow(MOVING);
  writeFileSync(join(dir, "flow.md"), "# x\n- in: a file\n- move: route\n");
  assert.match((await checkFlow(dir)).problems.join(" "), /flow\.md has no "concept"/);
  writeFileSync(join(dir, "flow.md"), "# x\n- concept: tiles snap into a grid\n- move: Snap grid\n");
  assert.deepEqual((await checkFlow(dir)).problems, []);
  assert.equal(readBrief(dir).move, "snap grid");
});

test("check refuses a flow longer than 5 seconds", async () => {
  const r = await checkFlow(makeFlow(MOVING, 8));
  assert.match(r.problems.join("\n"), /duration 8 s is outside 3 to 5 s/);
});

test("check refuses a frame that depends on anything but t", async () => {
  const r = await checkFlow(makeFlow(`${MOVING} g.fillRect(Math.random() * 1800, 900, 40, 40);`));
  assert.match(r.problems.join("\n"), /does not draw the same frame twice/);
});

test("check refuses a flow that stops moving early", async () => {
  const r = await checkFlow(makeFlow("g.fillRect(100 + Math.min(t, 1) * 300, 500, 80, 80); say(g, read, 'label', '완료', 200, 200);"));
  assert.match(r.problems.join("\n"), /nothing moves from 1\.00 to 2\.50 s/);
});

test("check refuses text off the frame and text shown too briefly", async () => {
  const off = await checkFlow(makeFlow(`${MOVING} say(g, read, 'far', '밖으로 나간 글', 1850, 300);`));
  assert.match(off.problems.join("\n"), /text "far" runs outside/);
  const brief = await checkFlow(makeFlow(`${MOVING} if (t > 1 && t < 1.6) say(g, read, 'blink', '주장마다 원문 줄 번호를 단다', 200, 400);`));
  assert.match(brief.problems.join("\n"), /text "blink" stays 0\.\d s, needs/);
});

test("check reports a page that never becomes ready", async () => {
  const dir = makeFlow(MOVING);
  writeFileSync(join(dir, "flow.js"), "import '/core/missing.js';");
  const r = await checkFlow(dir);
  assert.match(r.problems.join("\n"), /404 \/core\/missing\.js/);
  assert.match(r.problems.join("\n"), /never set READY/);
});

test("render needs a passing check of the current files, then writes the poster, MP4 and GIF", { skip: !findFfmpeg() }, async () => {
  const dir = makeFlow(MOVING);
  await assert.rejects(renderFlow(dir), /no passing check/);
  await checkFlow(dir);
  writeFileSync(join(dir, "flow.js"), readFileSync(join(dir, "flow.js"), "utf8").replace("300", "320"));
  await assert.rejects(renderFlow(dir), /no passing check/);
  await checkFlow(dir);
  await renderFlow(dir, { fps: 10, gifFps: 5, gifWidth: 320 });
  for (const name of ["poster.png", "flow.mp4", "flow.gif"]) assert.ok(statSync(join(dir, "out", name)).size > 1000, name);
  assert.equal(readFileSync(join(dir, "out", "poster.png")).subarray(1, 4).toString(), "PNG");
  assert.deepEqual(JSON.parse(readFileSync(join(dir, "out", "texts.json"), "utf8")), ["완료"]);
});

test("every theme ships an engine and a starter that passes the check", async () => {
  for (const theme of themes()) {
    for (const file of theme.engine) assert.ok(existsSync(join(ROOT, file)), file);
    const r = await checkFlow(join(ROOT, "themes", theme.slug, "starter"));
    assert.deepEqual(r.problems, [], theme.slug);
  }
});

test("a render that never returns fails the check instead of hanging the tool", async () => {
  LIMITS.evaluateMs = 3000;
  try {
    await assert.rejects(checkFlow(makeFlow(`${MOVING} while (t > 1) {}`)), /the page did not answer in 3 s/);
  } finally {
    LIMITS.evaluateMs = 30000;
  }
});
