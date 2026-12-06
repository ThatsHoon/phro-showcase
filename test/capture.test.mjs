import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findBrowser } from "../scripts/browser.mjs";
import { captureRun, keyInfo } from "../scripts/capture.mjs";
import { imageSize } from "../scripts/check.mjs";

const browser = findBrowser();
let server, base, otherBase, other;

const slowPage = `<!doctype html><html><body><main id="app">불러오는 중…</main>
<script>setTimeout(() => { document.getElementById("app").innerHTML = '<h1 id="ready">Board</h1><button id="go" onclick="document.body.dataset.clicked=1;document.getElementById(\\'ready\\').textContent=\\'Clicked\\'">Go</button>'; document.getElementById("ready").addEventListener("pointerdown", (e) => { e.currentTarget.textContent = "Pressed"; }); }, 700);</script></body></html>`;

const resultPage = `<!doctype html><html><body><nav><button onclick="document.body.dataset.nav=1">계산기</button></nav>
<main><button onclick="setTimeout(() => { document.getElementById('out').textContent = '계산 결과 7,538'; }, 600)">계산 쿨다운</button><p id="out">대기</p><div style="height:3000px"></div><h2>계산 분석</h2></main></body></html>`;

const keyPage = `<!doctype html><html><body><h1 id="ready">Village</h1><p id="pos">0</p><p id="log"></p>
<script>const held = new Set(); let x = 0;
addEventListener("keydown", (e) => { held.add(e.key); if (e.key === "Enter") document.getElementById("log").textContent = "Booth open"; });
addEventListener("keyup", (e) => held.delete(e.key));
setInterval(() => { if (held.has("ArrowRight")) x += 10; document.getElementById("pos").textContent = x; if (x >= 200) document.getElementById("log").textContent ||= "Arrived"; }, 20);</script></body></html>`;

before(async () => {
  other = createServer((req, res) => res.end("<!doctype html><h1>elsewhere</h1>"));
  await new Promise((r) => other.listen(0, "localhost", r));
  otherBase = `http://localhost:${other.address().port}`;
  server = createServer((req, res) => {
    if (req.url.startsWith("/away")) { res.writeHead(302, { Location: `${otherBase}/` }); return res.end(); }
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.end(req.url.startsWith("/calc") ? resultPage : req.url.startsWith("/keys") ? keyPage : slowPage);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => { server?.close(); other?.close(); });

function run(shots) {
  const dir = mkdtempSync(join(tmpdir(), "showcase-cap-"));
  writeFileSync(join(dir, "storyboard.json"), JSON.stringify({ shots }));
  return dir;
}

test("captures at 2x after the loading text is gone and actions ran", { skip: !browser && "no Chrome or Edge" }, async () => {
  const dir = run([{ id: "01-board", url: `${base}/`, ready: "#ready", actions: [{ click: "#go" }], theme: "dark" }]);
  const result = await captureRun(dir);
  assert.equal(result.failed.length, 0, JSON.stringify(result.failed));
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  const entry = manifest.shots[0];
  assert.deepEqual(imageSize(readFileSync(join(dir, entry.file))), { width: 2880, height: 1800 });
  assert.ok(entry.ready_ms >= 600, `ready after ${entry.ready_ms}ms`);
  assert.equal(entry.text_sample.includes("Clicked"), true);
});

test("press sends a real mouse click that pointer-only handlers see", { skip: !browser && "no Chrome or Edge" }, async () => {
  const dir = run([{ id: "01-press", url: `${base}/`, ready: "#ready", actions: [{ press: "#ready" }] }]);
  const result = await captureRun(dir);
  assert.equal(result.failed.length, 0, JSON.stringify(result.failed));
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  assert.equal(manifest.shots[0].text_sample.includes("Pressed"), true);
});

test("a redirect to another host fails the shot", { skip: !browser && "no Chrome or Edge" }, async () => {
  const dir = run([{ id: "01-away", url: `${base}/away` }]);
  const result = await captureRun(dir);
  assert.equal(result.failed.length, 1);
  assert.match(result.failed[0].reason, /host/);
});

test("a shot whose ready selector never appears fails instead of capturing", { skip: !browser && "no Chrome or Edge" }, async () => {
  const dir = run([{ id: "01-missing", url: `${base}/`, ready: "#never", timeout_ms: 2500 }]);
  const result = await captureRun(dir);
  assert.equal(result.failed.length, 1);
  assert.match(result.failed[0].reason, /ready/);
});

test("an action can click by text inside a scope, wait for a result text and scroll to a heading", { skip: !browser && "no Chrome or Edge" }, async () => {
  const dir = run([{ id: "01-calc", url: `${base}/calc`, actions: [{ click_text: "계산", within: "main", ready: { text: "계산 결과" } }, { scroll_text: "계산 분석" }] }]);
  const result = await captureRun(dir);
  assert.equal(result.failed.length, 0, JSON.stringify(result.failed));
  const entry = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")).shots[0];
  assert.ok(entry.text_sample.includes("계산 결과 7,538"));
  const late = run([{ id: "02-never", url: `${base}/calc`, timeout_ms: 1500, actions: [{ click_text: "계산", within: "nav", ready: { text: "계산 결과" } }] }]);
  const failed = await captureRun(late);
  assert.equal(failed.failed.length, 1);
  assert.match(failed.failed[0].error ?? JSON.stringify(failed.failed[0]), /not ready/);
});

test("a shot can also capture parts of the screen as separate images", { skip: !browser && "no Chrome or Edge" }, async () => {
  const dir = run([{ id: "01-calc", url: `${base}/calc`, actions: [{ click_text: "계산", within: "main", ready: { text: "계산 결과" } }], parts: [{ id: "out", crop: "#out", label: "결과" }, { id: "head", crop: "main h2" }] }]);
  const result = await captureRun(dir);
  assert.equal(result.failed.length, 0, JSON.stringify(result.failed));
  const entry = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")).shots[0];
  assert.deepEqual(entry.parts.map((p) => p.id), ["out", "head"]);
  const whole = imageSize(readFileSync(join(dir, entry.file)));
  for (const part of entry.parts) {
    const size = imageSize(readFileSync(join(dir, part.file)));
    assert.ok(size.width > 0 && size.height < whole.height, JSON.stringify(size));
  }
  const missing = run([{ id: "02-none", url: `${base}/calc`, parts: [{ id: "x", crop: "#nope" }] }]);
  const failed = await captureRun(missing);
  assert.match(failed.failed[0].reason, /no part element #nope/);
});

test("a flow shot takes the flow's rendered poster as its image, with no browser", async () => {
  const dir = run([{ id: "01-flow", flow: "flows/01-flow" }]);
  const missing = await captureRun(dir);
  assert.match(missing.failed[0].reason, /no poster in flows\/01-flow\/out; render the flow first/);
  mkdirSync(join(dir, "flows", "01-flow", "out"), { recursive: true });
  writeFileSync(join(dir, "flows", "01-flow", "out", "poster.png"), "poster");
  const result = await captureRun(dir);
  assert.deepEqual(result.ok, ["01-flow"]);
  assert.equal(readFileSync(join(dir, "shots", "01-flow.png"), "utf8"), "poster");
  assert.equal(JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")).shots[0].image, "flows/01-flow/out/poster.png");
});

test("key holds an arrow until a text shows, then taps Enter", { skip: !browser && "no Chrome or Edge" }, async () => {
  const dir = run([{ id: "01-walk", url: `${base}/keys`, ready: "#ready", actions: [{ key: "ArrowRight", until: { text: "Arrived" }, max: 5000 }, { key: "Enter", ready: { text: "Booth open" } }] }]);
  const result = await captureRun(dir);
  assert.equal(result.failed.length, 0, JSON.stringify(result.failed));
  const sample = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")).shots[0].text_sample;
  assert.ok(sample.includes("Booth open"), sample);
  const x = Number(sample.match(/Village\s+(\d+)/)[1]);
  assert.ok(x >= 200 && x < 400, `released near the goal, at ${x}`);
});

test("key fails when the until target never shows", { skip: !browser && "no Chrome or Edge" }, async () => {
  const dir = run([{ id: "01-lost", url: `${base}/keys`, ready: "#ready", actions: [{ key: "ArrowLeft", until: { text: "Arrived" }, max: 600 }] }]);
  const result = await captureRun(dir);
  assert.equal(result.failed.length, 1);
  assert.match(result.failed[0].reason, /ArrowLeft/);
});

test("keyInfo rejects keys it cannot send", () => {
  assert.equal(keyInfo("a").code, "KeyA");
  assert.equal(keyInfo("7").code, "Digit7");
  assert.throws(() => keyInfo("F13"), /unknown key/);
});
