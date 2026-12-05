import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { captureRun, findBrowser } from "../scripts/capture.mjs";
import { imageSize } from "../scripts/check.mjs";

const browser = findBrowser();
let server, base, otherBase, other;

const slowPage = `<!doctype html><html><body><main id="app">불러오는 중…</main>
<script>setTimeout(() => { document.getElementById("app").innerHTML = '<h1 id="ready">Board</h1><button id="go" onclick="document.body.dataset.clicked=1;document.getElementById(\\'ready\\').textContent=\\'Clicked\\'">Go</button>'; document.getElementById("ready").addEventListener("pointerdown", (e) => { e.currentTarget.textContent = "Pressed"; }); }, 700);</script></body></html>`;

before(async () => {
  other = createServer((req, res) => res.end("<!doctype html><h1>elsewhere</h1>"));
  await new Promise((r) => other.listen(0, "localhost", r));
  otherBase = `http://localhost:${other.address().port}`;
  server = createServer((req, res) => {
    if (req.url.startsWith("/away")) { res.writeHead(302, { Location: `${otherBase}/` }); return res.end(); }
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.end(slowPage);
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
