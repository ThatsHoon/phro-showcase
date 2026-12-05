import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { renderCheck } from "../scripts/render.mjs";
import { findBrowser } from "../scripts/capture.mjs";

const browser = findBrowser();
let server, base;

const good = `<!doctype html><html><body style="margin:0"><h1>ok</h1><div style="display:none"><img loading="lazy" src="/missing.png" alt="hidden"></div><script>document.body.dataset.theme = new URLSearchParams(location.search).get("theme");</script></body></html>`;
const bad = `<!doctype html><html><body style="margin:0"><div style="width:2000px">wide</div><img src="/missing.png" alt="x"><script>throw new Error("boom")</script></body></html>`;

before(async () => {
  server = createServer((req, res) => {
    if (req.url.startsWith("/missing")) { res.writeHead(404); return res.end(); }
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.end(req.url.startsWith("/bad") ? bad : good);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server?.close());

test("G5 passes a page that fits every width and theme", { skip: !browser && "no Chrome or Edge" }, async () => {
  const out = mkdtempSync(join(tmpdir(), "showcase-render-"));
  const result = await renderCheck(`${base}/`, out);
  assert.equal(result.gate, "G5");
  assert.deepEqual(result.problems, []);
  assert.ok(existsSync(join(out, "400-dark.jpg")));
  assert.ok(existsSync(join(out, "1440-light.jpg")));
});

test("G5 fails on horizontal overflow, a broken image or a script error", { skip: !browser && "no Chrome or Edge" }, async () => {
  const out = mkdtempSync(join(tmpdir(), "showcase-render-"));
  const result = await renderCheck(`${base}/bad`, out);
  assert.equal(result.ok, false);
  const text = result.problems.join("\n");
  assert.match(text, /overflow/);
  assert.match(text, /image/);
  assert.match(text, /boom/);
});
