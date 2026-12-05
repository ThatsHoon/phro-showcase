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
  assert.equal((html.match(/class="note-box"/g) ?? []).length, 1);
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

test("an applied style gives the page its accent and font, and the page keeps its own light ground", () => {
  const dir = writeRun(baseline());
  writeFileSync(join(dir, "style.json"), JSON.stringify({ slug: "blueprint", theme: { ground: "dark", bg: "#101018", "bg-2": "#1c1c26", ink: "#f4f1e8", muted: "#9a988f", line: "#2e2e3a", accent: "#ff5a36", "accent-soft": "#3a1d18", font: "Georgia, serif" } }));
  const html = readFileSync(buildRun(dir), "utf8");
  assert.doesNotMatch(html, /--bg: #101018/);
  assert.match(html, /dataset\.theme = q === "dark" \? "dark" : "light"/);
  assert.match(html, /--accent: #ff5a36/);
  assert.match(html, /--font: Georgia, serif/);
});

test("a label on a light accent is dark, on a dark accent light", () => {
  const theme = { ground: "dark", bg: "#0d0e11", "bg-2": "#1d1e21", ink: "#f5f4f0", muted: "#949392", line: "#323335", "accent-soft": "#2f3c1c", font: "sans-serif" };
  const dir = writeRun(baseline());
  writeFileSync(join(dir, "style.json"), JSON.stringify({ slug: "a", theme: { ...theme, accent: "#b7f34a" } }));
  assert.match(readFileSync(buildRun(dir), "utf8"), /--on-accent: #111/);
  writeFileSync(join(dir, "style.json"), JSON.stringify({ slug: "a", theme: { ...theme, accent: "#3b2bd6" } }));
  assert.match(readFileSync(buildRun(dir), "utf8"), /--on-accent: #fff/);
});

test("shots in the mobile section stand side by side in phone frames after the workflow", () => {
  const spec = baseline();
  for (const id of ["m1", "m2"]) {
    spec.storyboard.shots.push({ id, section: "mobile", viewport: "mobile", claim: `${id} 화면`, caption: `${id} 캡션`, url: "https://example.test/", theme: "light", annotations: [], qa: { grade: "Great", visual: "board" } });
    spec.images[id] = [1170, 2532];
  }
  const { html } = built(spec);
  const mobile = html.slice(html.indexOf('<section id="mobile">'));
  assert.ok(html.indexOf('<section id="mobile">') > html.indexOf('<section id="workflow">'));
  assert.equal((mobile.match(/<figure class="frame phone"/g) ?? []).length, 2);
  assert.match(mobile, /m1 캡션/);
  assert.ok(!built().html.includes('<section id="mobile">'));
});

test("a tilted hero starts in a pose with its labels floating above the screen", () => {
  const spec = baseline();
  spec.case.hero = "tilt";
  spec.storyboard.shots[0].annotations = [{ x: 10, y: 20, w: 30, h: 20, label: "보드" }];
  const { html } = built(spec);
  assert.match(html, /<div class="hero-stage tilt">/);
  assert.match(html, /<span class="float" style="left:10%;top:20%">보드<\/span>/);
  assert.ok(!html.slice(0, html.indexOf('<section id="takeaways">')).includes('class="note-box"'));
  assert.match(built().html, /<div class="hero-stage">/);
});

test("a shot with parts is composed from its parts and not shown as one screenshot", () => {
  const spec = baseline();
  spec.storyboard.shots[1].parts = [{ id: "result", crop: "#r", label: "계산 결과" }, { id: "chart", crop: "#c", label: "비중" }];
  spec.parts = { "02-add": [["result", 1200, 800], ["chart", 700, 500]] };
  const { dir, html } = built(spec);
  const figure = html.match(/<figure class="frame compose[^"]*"[\s\S]*?<\/figure>\s*<\/figure>/)?.[0] ?? html.match(/<figure class="frame compose[\s\S]*?<\/div>\s*<\/figure>/)?.[0];
  assert.ok(figure, "no composed frame");
  assert.ok(figure.includes('shots/02-add--result.png') && figure.includes('shots/02-add--chart.png'));
  assert.ok(figure.includes('width="600" height="400"'));
  assert.ok(figure.includes("계산 결과") && figure.includes("비중"));
  assert.ok(!figure.includes('shots/02-add.png'));
  assert.ok(existsSync(join(dir, "site", "shots", "02-add--chart.png")));
});

function sceneRun(play, withGif = true) {
  const spec = baseline();
  spec.storyboard.shots[1].scene = "scenes/flow.html";
  if (play) spec.storyboard.shots[1].play = play;
  const dir = writeRun(spec);
  mkdirSync(join(dir, "scenes", "out"), { recursive: true });
  for (const name of ["flow.html", "kit.js", "kit.css"]) writeFileSync(join(dir, "scenes", name), name);
  if (withGif) writeFileSync(join(dir, "scenes", "out", "flow.gif"), "GIF89a");
  return dir;
}

test("a scene shot with play gif shows the GIF over its poster and ships no live frame", () => {
  const dir = sceneRun("gif");
  const html = readFileSync(buildRun(dir), "utf8");
  assert.match(html, /<img class="scene-gif" src="scenes\/out\/flow\.gif"/);
  assert.doesNotMatch(html, /<iframe[^>]+data-scene="scenes\/flow\.html"/);
  assert.ok(existsSync(join(dir, "site", "scenes", "out", "flow.gif")));
});

test("a scene shot with play still shows only its poster", () => {
  const html = readFileSync(buildRun(sceneRun("still")), "utf8");
  assert.doesNotMatch(html, /<iframe[^>]+data-scene=/);
  assert.doesNotMatch(html, /<img class="scene-gif"/);
});

test("build refuses play gif without the GIF and an unknown play value", () => {
  assert.throws(() => buildRun(sceneRun("gif", false)), /scene\.mjs gif/);
  assert.throws(() => buildRun(sceneRun("loop")), /play/);
});

test("the page says why it was made right after the hero, in the maker's words", () => {
  const { html } = built();
  const at = html.indexOf('<section id="origin">');
  assert.ok(at > html.indexOf('<section id="hero">') && at < html.indexOf('<section id="takeaways">'));
  const cut = html.slice(at, html.indexOf('<section id="takeaways">'));
  assert.ok(cut.includes("회의 때마다 누가 뭘 하는지 다시 물었습니다."));
  assert.ok(cut.includes("그래서 보드 한 장에 다 올려 두기로 했습니다."));
  assert.ok(cut.includes("만든 사람"));
  assert.ok(!cut.includes("<img"), "the origin cut is words only");
});

test("each workflow step is one card with its frame, and the page closes with a link to the product", () => {
  const { html } = built();
  assert.equal((html.match(/<article class="step"/g) ?? []).length, 3);
  assert.equal((html.match(/shots\/02-add\.png/g) ?? []).length, 1);
  const closing = html.slice(html.indexOf('<section id="closing">'));
  assert.match(closing, /href="https:\/\/example\.test"/);
});
