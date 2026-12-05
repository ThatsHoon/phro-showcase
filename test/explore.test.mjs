import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { exploreRun } from "../scripts/explore.mjs";
import { findBrowser } from "../scripts/browser.mjs";
import { captureRun } from "../scripts/capture.mjs";

const browser = findBrowser();
let server, base;

const page = `<!doctype html><html><body style="margin:0;font:16px sans-serif"><main id="app">불러오는 중…</main>
<div class="promo" style="position:fixed;bottom:0;left:0"><button id="promo-close">닫기</button></div>
<script>setTimeout(() => { document.getElementById("app").innerHTML = \`
<h1 id="ready">Board</h1>
<button id="open" onclick="document.getElementById('panel').hidden=false">Open panel</button>
<button id="noop">Nothing</button>
<a href="/other">Other page</a>
<div class="node" style="cursor:pointer;width:160px;height:80px;background:#ddd"><span>Node A</span></div>
<p id="h"></p>
<div id="graph" style="width:400px;height:200px;background:#eef"></div>
<section id="panel" hidden style="position:fixed;right:0;top:0;width:500px;height:100%;background:#222;color:#fff">Panel details</section>\`;
document.querySelector(".node").addEventListener("pointerdown", (e) => { e.currentTarget.style.background = "#f00"; document.getElementById("h").textContent = "Selected node"; });
const g = document.getElementById("graph");
const node = (id, label, parent, x, y) => ({ id: () => id, data: (k) => (k === "label" ? label : undefined), isParent: () => parent, visible: () => true, renderedPosition: () => ({ x, y }) });
g._cyreg = { cy: { nodes: () => [node("band", "Band", true, 200, 100), node("patience", "Patience", false, 300, 150)] } };
g.addEventListener("pointerdown", (e) => { const r = g.getBoundingClientRect(); if (Math.abs(e.clientX - r.left - 300) < 8 && Math.abs(e.clientY - r.top - 150) < 8) { g.style.background = "#c00"; document.getElementById("h").textContent = "Patience chain"; } });
}, 500);</script></body></html>`;

before(async () => {
  server = createServer((req, res) => {
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.end(page);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server?.close());

function run() {
  const dir = mkdtempSync(join(tmpdir(), "showcase-explore-"));
  writeFileSync(join(dir, "storyboard.json"), JSON.stringify({ hide: [".promo"], shots: [] }));
  return dir;
}

test("explore clicks every control and ranks them by what changed on screen", { skip: !browser && "no Chrome or Edge" }, async () => {
  const dir = run();
  const result = await exploreRun(dir, { name: "board", url: `${base}/`, ready: "#ready" });
  const byText = (t) => result.effects.find((e) => e.text === t);

  const panel = byText("Open panel");
  assert.ok(panel, JSON.stringify(result.effects.map((e) => e.text)));
  assert.equal(panel.selector, "#open");
  assert.ok(panel.change > 0.1, `panel change ${panel.change}`);
  assert.ok(panel.box.x > 60, `panel box ${JSON.stringify(panel.box)}`);
  assert.ok(existsSync(join(dir, "explore", "board", panel.thumb)));

  const node = byText("Node A");
  assert.ok(node, "a cursor:pointer element reacting to pointerdown is found and pressed");
  assert.ok(node.new_text.includes("Selected node"));

  assert.equal(result.effects[0].text, "Open panel");
  assert.equal(byText("Nothing"), undefined);
  assert.ok(result.quiet.includes("Nothing"));
  assert.ok(result.nav.some((n) => n.text === "Other page" && n.to.endsWith("/other")));
  assert.ok(!JSON.stringify(result).includes("닫기"), "hidden selectors are not explored");

  const graphNode = result.effects.find((e) => e.node === "Patience");
  assert.ok(graphNode, "a canvas graph node is found through its cytoscape instance and pressed");
  assert.ok(graphNode.new_text.includes("Patience chain"));
  assert.ok(!JSON.stringify(result).includes("Band"), "compound parent nodes are not explored");

  const saved = JSON.parse(readFileSync(join(dir, "explore", "board", "candidates.json"), "utf8"));
  assert.equal(saved.effects.length, result.effects.length);
  assert.ok(existsSync(join(dir, "explore", "board", "contact.jpg")));
});

test("press_node clicks a canvas graph node by its label", { skip: !browser && "no Chrome or Edge" }, async () => {
  const dir = run();
  writeFileSync(join(dir, "storyboard.json"), JSON.stringify({ hide: [".promo"], shots: [{ id: "01-node", url: `${base}/`, ready: "#ready", actions: [{ press_node: "Patience" }] }] }));
  const result = await captureRun(dir);
  assert.equal(result.failed.length, 0, JSON.stringify(result.failed));
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  assert.ok(manifest.shots[0].text_sample.includes("Patience chain"));
});
