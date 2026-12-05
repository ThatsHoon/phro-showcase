import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildRun } from "../scripts/build.mjs";
import { baseline, writeRun } from "./helpers.mjs";

function built(spec = baseline()) {
  const dir = writeRun(spec);
  const out = buildRun(dir);
  return { dir, out, html: readFileSync(out, "utf8") };
}

test("build writes a self-contained site with copied shots", () => {
  const { dir, html } = built();
  for (const id of ["01-hero", "02-add", "03-move", "04-done"]) {
    assert.ok(existsSync(join(dir, "site", "shots", `${id}.png`)), id);
    assert.ok(html.includes(`shots/${id}.png`), id);
  }
});

test("hero comes first, then workflow steps in storyboard order", () => {
  const { html } = built();
  const hero = html.indexOf('id="hero"');
  const order = ["작업 추가", "상태 옮기기", "주간 요약"].map((c) => html.indexOf(c, hero));
  assert.ok(hero >= 0);
  assert.ok(order.every((i) => i > hero));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
});

test("images carry the claim as alt text and their CSS size", () => {
  const { html } = built();
  assert.match(html, /alt="작업 추가가 한 번에 끝남"/);
  assert.match(html, /width="1440" height="900"/);
});

test("every outcome shows its source", () => {
  const { html } = built();
  assert.ok(html.includes("운영 DB 집계 2026-11"));
});

test("annotations render one overlay box each", () => {
  const { html } = built();
  assert.equal((html.match(/class="note-box"/g) ?? []).length, 2);
  assert.ok(html.includes("추가 버튼"));
});

test("text from the run is escaped", () => {
  const spec = baseline();
  spec.case.tagline = '<script>alert(1)</script> & "q"';
  const { html } = built(spec);
  assert.ok(!html.includes("<script>alert(1)</script>"));
  assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;q&quot;"));
});

test("motion is scroll-linked and switched off for reduced motion", () => {
  const { html } = built();
  assert.match(html, /animation-timeline:\s*view\(\)/);
  assert.match(html, /prefers-reduced-motion:\s*reduce/);
});

test("build refuses a run that fails the gates", () => {
  const spec = baseline();
  spec.case.outcomes[0].source = "";
  assert.throws(() => buildRun(writeRun(spec)), /G4/);
});

test("a scene shot plays in a frame over its poster and its files ship with the site", () => {
  const spec = baseline();
  const dir = writeRun(spec);
  mkdirSync(join(dir, "scenes"));
  for (const name of ["flow.html", "kit.js", "kit.css"]) writeFileSync(join(dir, "scenes", name), name);
  const board = JSON.parse(readFileSync(join(dir, "storyboard.json"), "utf8"));
  delete board.shots[1].url;
  board.shots[1].scene = "scenes/flow.html";
  board.shots[1].label = "설치 흐름";
  writeFileSync(join(dir, "storyboard.json"), JSON.stringify(board));
  const html = readFileSync(buildRun(dir), "utf8");
  for (const name of ["flow.html", "kit.js", "kit.css"]) assert.ok(existsSync(join(dir, "site", "scenes", name)), name);
  assert.match(html, /<iframe[^>]+data-scene="scenes\/flow\.html"/);
  assert.ok(!/<iframe[^>]+\ssrc=/.test(html), "the frame loads only when it scrolls into view");
  assert.ok(html.includes("shots/02-add.png"), "poster stays as the fallback");
  assert.ok(html.includes("설치 흐름"));
  assert.match(html, /prefers-reduced-motion/);
});

test("a mobile shot sits in a phone frame at its own size", () => {
  const spec = baseline();
  spec.storyboard.shots[2].viewport = "mobile";
  spec.images["03-move"] = [1170, 2532];
  const { html } = built(spec);
  assert.match(html, /<figure class="frame phone"[^>]*>\s*<div class="screen">\s*<img src="shots\/03-move\.png"[^>]+width="390" height="844"/);
});

test("an applied style sets the page's ground, colours and font", () => {
  const dir = writeRun(baseline());
  writeFileSync(join(dir, "style.json"), JSON.stringify({ slug: "blueprint", theme: { ground: "dark", bg: "#101018", "bg-2": "#1c1c26", ink: "#f4f1e8", muted: "#9a988f", line: "#2e2e3a", accent: "#ff5a36", "accent-soft": "#3a1d18", font: "Georgia, serif" } }));
  const html = readFileSync(buildRun(dir), "utf8");
  assert.match(html, /var forced = "dark"/);
  assert.match(html, /--bg: #101018/);
  assert.match(html, /--accent: #ff5a36/);
  assert.match(html, /--font: Georgia, serif/);
  assert.match(readFileSync(buildRun(writeRun(baseline())), "utf8"), /var forced = null/);
});
