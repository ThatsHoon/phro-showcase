import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { initScenes, checkScenes, sheetScene, boardScenes, stillScene, gifScene, findFfmpeg } from "../scripts/scene.mjs";
import { captureRun, evaluate, findBrowser, launch, openTab } from "../scripts/capture.mjs";
import { pathToFileURL } from "node:url";
import { imageSize } from "../scripts/check.mjs";

const browser = findBrowser();

const good = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><link rel="stylesheet" href="kit.css"><script src="kit.js"></script></head>
<body><div class="stage"><h1 id="title" data-read>용어를 모읍니다</h1><p id="line" data-read>Collected automatically</p></div>
<script>
Scene.define({
  duration: 8,
  poster: 6,
  render(t, $) {
    Scene.show($("#title"), Scene.seg(t, 0.2, 0.8));
    Scene.show($("#line"), Scene.seg(t, 3, 3.6));
  },
});
</script></body></html>`;

const bad = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="kit.css"><script src="kit.js"></script></head>
<body><div class="stage"><h1 id="flash" data-read>This line leaves far too quickly to read</h1><div id="dot" style="position:absolute;width:40px;height:40px;background:#f00"></div></div>
<script>
Scene.define({
  duration: 4,
  render(t, $) {
    $("#flash").style.opacity = t > 1 && t < 1.4 ? 1 : 0;
    $("#dot").style.left = Math.round(Math.random() * 1000) + "px";
  },
});
</script></body></html>`;

function run(scenes) {
  const dir = mkdtempSync(join(tmpdir(), "showcase-scene-"));
  initScenes(dir);
  for (const [name, html] of Object.entries(scenes)) writeFileSync(join(dir, "scenes", name), html);
  return dir;
}

test("initScenes puts the kit into the run without touching existing scenes", () => {
  const dir = run({ "01-good.html": good });
  initScenes(dir);
  assert.ok(existsSync(join(dir, "scenes", "kit.js")));
  assert.ok(existsSync(join(dir, "scenes", "kit.css")));
  assert.equal(readFileSync(join(dir, "scenes", "native.css"), "utf8"), "");
  writeFileSync(join(dir, "scenes", "native.css"), ".stage{}");
  initScenes(dir);
  assert.equal(readFileSync(join(dir, "scenes", "native.css"), "utf8"), ".stage{}");
  assert.equal(readFileSync(join(dir, "scenes", "01-good.html"), "utf8"), good);
});

test("G10 passes a deterministic scene whose text stays long enough to read", { skip: !browser && "no Chrome or Edge" }, async () => {
  const result = await checkScenes(run({ "01-good.html": good }));
  assert.equal(result.gate, "G10");
  assert.deepEqual(result.problems, []);
});

test("G10 fails a scene that draws from Math.random or flashes its text", { skip: !browser && "no Chrome or Edge" }, async () => {
  const result = await checkScenes(run({ "02-bad.html": bad }));
  const text = result.problems.join("\n");
  assert.match(text, /02-bad.*same frame/);
  assert.match(text, /02-bad.*flash.*read/);
});

test("G10 fails a run with no scenes", { skip: !browser && "no Chrome or Edge" }, async () => {
  const result = await checkScenes(run({}));
  assert.equal(result.ok, false);
});

test("sheetScene tiles frames across the scene into one review image", { skip: !browser && "no Chrome or Edge" }, async () => {
  const dir = run({ "01-good.html": good });
  const file = await sheetScene(dir, "01-good", 6);
  assert.ok(imageSize(readFileSync(file)).width >= 1000);
});

test("a scene shot is captured at its poster time at 2x", { skip: !browser && "no Chrome or Edge" }, async () => {
  const dir = run({ "01-good.html": good });
  writeFileSync(join(dir, "storyboard.json"), JSON.stringify({ shots: [{ id: "01-good", scene: "scenes/01-good.html", at: 6 }] }));
  const result = await captureRun(dir);
  assert.equal(result.failed.length, 0, JSON.stringify(result.failed));
  const entry = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")).shots[0];
  assert.deepEqual(imageSize(readFileSync(join(dir, entry.file))), { width: 2880, height: 1800 });
  assert.ok(entry.text_sample.includes("Collected automatically"));
  assert.equal(entry.scene, "scenes/01-good.html");
});

test("an imported image shot is copied into shots without a browser visit", async () => {
  const dir = run({});
  const png = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png, 0);
  png.writeUInt32BE(2880, 16);
  png.writeUInt32BE(1800, 20);
  writeFileSync(join(dir, "app-home.png"), png);
  writeFileSync(join(dir, "storyboard.json"), JSON.stringify({ shots: [{ id: "01-app", image: "app-home.png" }] }));
  const result = await captureRun(dir);
  assert.deepEqual(result.ok, ["01-app"]);
  const entry = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")).shots[0];
  assert.equal(entry.file, "shots/01-app.png");
  assert.ok(existsSync(join(dir, "shots", "01-app.png")));
});

test("an embedded scene opens on its poster before it plays from the start", { skip: !findBrowser() && "no Chrome or Edge" }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "scene-embed-"));
  initScenes(dir);
  writeFileSync(join(dir, "scenes", "a.html"), good);
  const { cdp, close } = await launch(findBrowser());
  try {
    const tab = await openTab(cdp, 1);
    const loaded = cdp.once("Page.loadEventFired", tab, 20000);
    await cdp.send("Page.navigate", { url: `${pathToFileURL(join(dir, "scenes", "a.html")).href}?embed=1` }, tab);
    await loaded;
    const seen = await evaluate(cdp, tab, async () => {
      for (let i = 0; i < 50 && !window.READY; i++) await new Promise((r) => setTimeout(r, 50));
      await new Promise((r) => setTimeout(r, 300));
      const early = Number(getComputedStyle(document.querySelector("#line")).opacity);
      await new Promise((r) => setTimeout(r, 1500));
      const later = Number(getComputedStyle(document.querySelector("#line")).opacity);
      return { early, later };
    }, null);
    assert.equal(seen.early, 1, "the late line is visible while the poster holds");
    assert.equal(seen.later, 0, "then the scene restarts from its beginning");
  } finally {
    await close();
  }
});

test("a style that moves on twos holds each drawing for a twelfth of a second", async () => {
  const dir = mkdtempSync(join(tmpdir(), "scene-twos-"));
  initScenes(dir);
  const html = good.replace('<script src="kit.js">', '<link rel="stylesheet" href="theme.css"><script src="kit.js">');
  writeFileSync(join(dir, "scenes", "a.html"), html);
  const { cdp, close } = await launch(browser);
  try {
    const tab = await openTab(cdp, 1);
    const sample = async () => {
      const loaded = cdp.once("Page.loadEventFired", tab, 30000);
      await cdp.send("Page.navigate", { url: pathToFileURL(join(dir, "scenes", "a.html")).href + "?t=0" }, tab);
      await loaded;
      return evaluate(cdp, tab, async () => {
        while (!window.READY) await new Promise((r) => setTimeout(r, 20));
        const at = (t) => { window.render(t); return document.querySelector("#title").style.opacity; };
        return [at(0.43), at(0.49), at(0.51)];
      });
    };
    const smooth = await sample();
    assert.notEqual(smooth[0], smooth[1]);
    writeFileSync(join(dir, "scenes", "theme.css"), ":root { --motion: twos; }");
    const twos = await sample();
    assert.equal(twos[0], twos[1]);
    assert.notEqual(twos[1], twos[2]);
  } finally {
    await close();
  }
});

test("boardScenes tiles three key frames of every scene into one sheet wide enough to read", { skip: !browser && "no Chrome or Edge" }, async () => {
  const dir = run({ "01-good.html": good, "02-good.html": good });
  const file = await boardScenes(dir);
  const size = imageSize(readFileSync(file));
  assert.ok(size.width >= 2100, String(size.width));
  assert.ok(size.height >= 2 * 400, String(size.height));
});

test("a text without an id keeps its id while another text is hidden", { skip: !browser && "no Chrome or Edge" }, async () => {
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><link rel="stylesheet" href="kit.css"><script src="kit.js"></script></head>
<body><div class="stage"><p class="sub" data-read style="left:90px;top:100px" id="a">첫째 줄</p><p class="sub" data-read style="left:90px;top:300px">둘째 줄은 계속 보인다</p></div>
<script>Scene.define({ duration: 8, poster: 7, render(t, $) { Scene.show($("#a"), Scene.seg(t, 3, 3.4)); } });</script></body></html>`;
  const result = await checkScenes(run({ "01-ids.html": html }));
  assert.equal(result.ok, true, result.problems.join(" "));
});

const ffmpeg = findFfmpeg();

test("stillScene writes one frame of a scene as a 2x PNG, at the poster time by default", { skip: !browser && "no Chrome or Edge" }, async () => {
  const dir = run({ "01-good.html": good });
  const early = await stillScene(dir, "01-good", 1);
  const poster = await stillScene(dir, "01-good");
  assert.ok(poster.endsWith(join("scenes", "out", "01-good.png")));
  assert.ok(early.endsWith(join("scenes", "out", "01-good@1.png")));
  assert.deepEqual(imageSize(readFileSync(poster)), { width: 2880, height: 1800 });
  assert.notEqual(readFileSync(early).length, readFileSync(poster).length);
});

test("gifScene writes a looping GIF of the scene at the asked width", { skip: (!browser && "no Chrome or Edge") || (!ffmpeg && "no ffmpeg") }, async () => {
  const dir = run({ "01-good.html": good });
  const file = await gifScene(dir, "01-good", { fps: 5, width: 480, hold: 1 });
  const bytes = readFileSync(file);
  assert.ok(file.endsWith(join("scenes", "out", "01-good.gif")));
  assert.equal(bytes.subarray(0, 6).toString("latin1"), "GIF89a");
  assert.equal(bytes.readUInt16LE(6), 480);
  assert.equal(bytes.readUInt16LE(8), 300);
  assert.ok(bytes.includes(Buffer.from("NETSCAPE2.0")), "no loop block");
});

test("gifScene says what is missing when ffmpeg cannot be found", { skip: !browser && "no Chrome or Edge" }, async () => {
  const dir = run({ "01-good.html": good });
  const before = process.env.SHOWCASE_FFMPEG;
  process.env.SHOWCASE_FFMPEG = join(dir, "no-ffmpeg");
  try {
    await assert.rejects(gifScene(dir, "01-good"), /ffmpeg/);
  } finally {
    if (before === undefined) delete process.env.SHOWCASE_FFMPEG; else process.env.SHOWCASE_FFMPEG = before;
  }
});
