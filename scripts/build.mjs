import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { join, resolve, basename } from "node:path";
import { pathToFileURL } from "node:url";
import { checkRun, imageSize } from "./check.mjs";
import { MIN_SCALE, MOBILE_SCALE } from "./spec.mjs";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function address(url) {
  try {
    const u = new URL(url);
    return u.host + (u.pathname === "/" ? "" : u.pathname);
  } catch {
    return "";
  }
}

function frame(shot, img, { eager = false } = {}) {
  const notes = (shot.annotations ?? []).map((a) => `
          <div class="note-box" style="left:${+a.x}%;top:${+a.y}%;width:${+a.w}%;height:${+a.h}%"><span class="note-label">${esc(a.label)}</span></div>`).join("");
  const mobile = shot.viewport === "mobile";
  return `
      <figure class="frame${mobile ? " phone" : ""}" data-theme-shot="${esc(shot.theme ?? "light")}">${mobile ? "" : `
        <div class="chrome" aria-hidden="true"><span class="dots"><i></i><i></i><i></i></span><span class="addr">${esc(shot.label ?? address(shot.url))}</span></div>`}
        <div class="screen">
          <img src="shots/${esc(img.name)}" alt="${esc(shot.claim)}" width="${img.width}" height="${img.height}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">${shot.scene ? `<iframe class="scene" data-scene="${esc(shot.scene)}" title="${esc(shot.claim)}" tabindex="-1" aria-hidden="true"></iframe>` : ""}${notes}
        </div>
      </figure>`;
}

function styleBlock(style) {
  if (!style?.theme) return "";
  const t = style.theme;
  const dark = t.ground === "dark";
  return `
:root[data-theme] {
  --bg: ${esc(t.bg)}; --bg-2: ${esc(t["bg-2"])}; --fg: ${esc(t.ink)}; --muted: ${esc(t.muted)}; --faint: color-mix(in oklab, ${esc(t.muted)} 60%, ${esc(t.bg)});
  --line: ${esc(t.line)}; --chrome: ${esc(t["bg-2"])}; --accent: ${esc(t.accent)}; --shadow-hue: ${dark ? "230 30% 2%" : "230 20% 30%"};
  --font: ${t.font};
}`;
}

function page(caseData, shots, images, capturedAt, style) {
  const hero = shots.find((s) => s.section === "hero");
  const flow = shots.filter((s) => s.section === "workflow");
  const meta = (caseData.meta ?? []).map((m) => `<div><dt>${esc(m.label)}</dt><dd>${esc(m.value)}</dd></div>`).join("");
  const outcomes = (caseData.outcomes ?? []).map((o) => `
        <li><strong>${esc(o.value)}</strong><span>${esc(o.label)}</span><small>출처: ${esc(o.source)}</small></li>`).join("");
  const takeaways = (caseData.takeaways ?? []).map((t, i) => `
        <li><span class="num">${String(i + 1).padStart(2, "0")}</span><p>${esc(t)}</p></li>`).join("");
  const steps = flow.map((s, i) => `
        <article class="step" data-step="${i}">
          <span class="num">${String(i + 1).padStart(2, "0")}</span>
          <h3>${esc(s.caption)}</h3>
          <p>${esc(s.body ?? s.claim)}</p>
          <div class="inline-frame">${frame(s, images.get(s.id))}</div>
        </article>`).join("");
  const stage = flow.map((s, i) => `<div class="slide${i === 0 ? " is-active" : ""}" data-slide="${i}">${frame(s, images.get(s.id))}</div>`).join("");

  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(caseData.title)} — ${esc(caseData.tagline)}</title>
<meta name="description" content="${esc(caseData.tagline)}">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<script>
(function () {
  var forced = ${style?.theme ? JSON.stringify(style.theme.ground) : "null"};
  var q = new URLSearchParams(location.search).get("theme");
  var t = forced || (q === "light" || q === "dark" ? q : (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"));
  document.documentElement.dataset.theme = t;
  document.documentElement.classList.add("js");
})();
</script>
<style>
:root {
  --accent: ${esc(caseData.accent ?? "#6d5dfc")};
  --font: "Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Segoe UI", sans-serif;
  --ease-out: cubic-bezier(.2, 1, .2, 1);
  --max: 1200px;
}
[data-theme="dark"] {
  --bg: #0b0c0f; --bg-2: #121318; --fg: #f3f4f6; --muted: #9aa0ab; --faint: #5d626c;
  --line: rgba(255,255,255,.08); --chrome: #1a1c22; --shadow-hue: 230 30% 2%;
}
[data-theme="light"] {
  --bg: #f6f6f4; --bg-2: #ffffff; --fg: #111214; --muted: #5b5f66; --faint: #9a9ea6;
  --line: rgba(17,18,20,.09); --chrome: #ecebe8; --shadow-hue: 230 20% 30%;
}
${styleBlock(style)}
* { box-sizing: border-box; }
html { background: var(--bg); color: var(--fg); font-family: var(--font); -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }
body { margin: 0; overflow-x: clip; }
.wrap { width: min(100% - 48px, var(--max)); margin-inline: auto; }
.eyebrow { font-size: 13px; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); font-weight: 600; }
.eyebrow::before { content: ""; display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--accent); margin-right: 10px; vertical-align: 1px; }

#hero { padding-top: clamp(72px, 12vh, 140px); position: relative; }
#hero h1 { font-size: clamp(48px, 8.4vw, 120px); line-height: .95; letter-spacing: -.045em; font-weight: 750; margin: 20px 0 0; }
.tagline { font-size: clamp(19px, 1.9vw, 26px); line-height: 1.45; color: var(--muted); max-width: 34ch; margin: 22px 0 0; letter-spacing: -.01em; }
.facts { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 48px; align-items: end; margin-top: 56px; padding-top: 28px; border-top: 1px solid var(--line); }
.meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, max-content)); gap: 12px 40px; margin: 0; }
.meta dt { font-size: 12px; color: var(--faint); letter-spacing: .04em; }
.meta dd { margin: 4px 0 0; font-size: 15px; font-weight: 550; }
.outcomes { list-style: none; margin: 0; padding: 0; display: flex; gap: 40px; }
.outcomes li { display: grid; gap: 2px; }
.outcomes strong { font-size: clamp(32px, 3.4vw, 48px); letter-spacing: -.035em; font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1; }
.outcomes span { font-size: 14px; color: var(--muted); }
.outcomes small { font-size: 11px; color: var(--faint); }

.hero-stage { perspective: 1400px; margin-top: clamp(56px, 9vh, 96px); position: relative; }
.hero-stage::before { content: ""; position: absolute; inset: 8% 10% -6%; background: radial-gradient(60% 60% at 50% 40%, color-mix(in oklab, var(--accent) 22%, transparent), transparent 70%); filter: blur(40px); z-index: 0; pointer-events: none; }
.hero-stage .frame { position: relative; z-index: 1; transform-origin: 50% 0; }

.frame { margin: 0; border-radius: 14px; overflow: hidden; background: var(--bg-2); border: 1px solid var(--line);
  box-shadow: 0 1px 1px hsl(var(--shadow-hue) / .06), 0 2px 2px hsl(var(--shadow-hue) / .06), 0 4px 4px hsl(var(--shadow-hue) / .06),
              0 8px 8px hsl(var(--shadow-hue) / .06), 0 16px 16px hsl(var(--shadow-hue) / .06), 0 32px 32px hsl(var(--shadow-hue) / .08); }
.frame.phone { width: min(100%, 320px); margin-inline: auto; border-radius: 34px; border-width: 6px; border-color: color-mix(in oklab, var(--fg) 82%, var(--bg)); }
.chrome { height: 36px; display: flex; align-items: center; gap: 14px; padding: 0 14px; background: var(--chrome); border-bottom: 1px solid var(--line); }
.dots { display: flex; gap: 6px; }
.dots i { width: 10px; height: 10px; border-radius: 50%; background: var(--faint); opacity: .45; }
.addr { flex: 1; max-width: 420px; margin-inline: auto; text-align: center; font-size: 12px; color: var(--muted); background: color-mix(in oklab, var(--bg-2) 70%, transparent); border-radius: 6px; padding: 4px 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.screen { position: relative; line-height: 0; }
.screen img { width: 100%; height: auto; display: block; }
.screen iframe.scene { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; opacity: 0; transition: opacity .4s var(--ease-out); pointer-events: none; }
.screen iframe.scene.is-on { opacity: 1; }
.note-box { position: absolute; border: 2px solid var(--accent); border-radius: 8px; box-shadow: 0 0 0 4px color-mix(in oklab, var(--accent) 18%, transparent); pointer-events: none; }
.note-label { position: absolute; left: -2px; bottom: calc(100% + 8px); line-height: 1; white-space: nowrap; font-size: 12px; font-weight: 600; color: #fff; background: var(--accent); padding: 6px 9px; border-radius: 6px; }

#takeaways { padding: clamp(96px, 16vh, 180px) 0 0; }
#takeaways ol { list-style: none; margin: 28px 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
#takeaways li { border-top: 1px solid var(--line); padding-top: 20px; }
#takeaways p { margin: 10px 0 0; font-size: 19px; line-height: 1.5; letter-spacing: -.01em; }
.num { font-size: 13px; font-weight: 600; color: var(--accent); font-variant-numeric: tabular-nums; }

#workflow { padding: clamp(96px, 16vh, 180px) 0 clamp(96px, 16vh, 160px); }
#workflow h2 { font-size: clamp(32px, 4vw, 56px); letter-spacing: -.035em; line-height: 1.05; margin: 18px 0 0; font-weight: 700; max-width: 18ch; }
.flow { display: grid; grid-template-columns: minmax(260px, 340px) minmax(0, 1fr); gap: 64px; margin-top: 48px; }
.steps { position: relative; }
.step { min-height: 78vh; display: flex; flex-direction: column; justify-content: center; transition: opacity .5s var(--ease-out); }
.js .step { opacity: .32; }
.js .step.is-active { opacity: 1; }
.step h3 { font-size: 26px; letter-spacing: -.025em; margin: 12px 0 0; font-weight: 680; }
.step p { font-size: 17px; line-height: 1.6; color: var(--muted); margin: 12px 0 0; }
.step .inline-frame { display: none; }
.stage { position: sticky; top: 12vh; height: 76vh; display: grid; align-items: center; }
.slide { grid-area: 1 / 1; opacity: 0; transform: translateY(16px) scale(.985); transition: opacity .6s var(--ease-out), transform .8s var(--ease-out); }
.slide.is-active { opacity: 1; transform: none; }

footer { border-top: 1px solid var(--line); padding: 28px 0 48px; color: var(--faint); font-size: 13px; display: flex; justify-content: space-between; gap: 16px; }
footer a { color: var(--muted); }

@supports (animation-timeline: view()) {
  .hero-stage .frame { animation: settle linear both; animation-timeline: view(); animation-range: entry 0% cover 42%; }
  @keyframes settle { from { transform: rotateX(16deg) scale(.9) translateY(48px); opacity: .55; } to { transform: none; opacity: 1; } }
}

@media (max-width: 900px) {
  .facts { grid-template-columns: 1fr; gap: 28px; }
  .outcomes { flex-wrap: wrap; gap: 24px; }
  #takeaways ol { grid-template-columns: 1fr; }
  .flow { grid-template-columns: 1fr; gap: 0; }
  .stage { display: none; }
  .step, .js .step { min-height: 0; opacity: 1; padding: 36px 0; }
  .step .inline-frame { display: block; margin-top: 20px; }
  .hero-stage .frame { animation: none; }
  .chrome { height: 28px; }
  .note-label { font-size: 11px; padding: 5px 7px; }
}
html:not(.js) .stage { display: none; }
html:not(.js) .flow { grid-template-columns: 1fr; }
html:not(.js) .step { min-height: 0; padding: 36px 0; }
html:not(.js) .step .inline-frame { display: block; margin-top: 20px; }

@media (prefers-reduced-motion: reduce) {
  .hero-stage .frame { animation: none !important; }
  .slide, .step { transition: none !important; }
  .slide { transform: none !important; }
  .screen iframe.scene { display: none; }
}
</style>
</head>
<body>
<main>
  <section id="hero">
    <div class="wrap">
      <p class="eyebrow">${esc(address(caseData.url))}</p>
      <h1>${esc(caseData.title)}</h1>
      <p class="tagline">${esc(caseData.tagline)}</p>
      <div class="facts">
        <dl class="meta">${meta}</dl>
        <ul class="outcomes">${outcomes}
        </ul>
      </div>
      <div class="hero-stage">${frame(hero, images.get(hero.id), { eager: true })}
      </div>
    </div>
  </section>

  <section id="takeaways">
    <div class="wrap">
      <p class="eyebrow">핵심</p>
      <ol>${takeaways}
      </ol>
    </div>
  </section>

  <section id="workflow">
    <div class="wrap">
      <p class="eyebrow">Workflow</p>
      <h2>${esc(caseData.workflow_title ?? "이렇게 씁니다")}</h2>
      <div class="flow">
        <div class="steps">${steps}
        </div>
        <div class="stage" aria-hidden="true">${stage}</div>
      </div>
    </div>
  </section>
</main>
<footer class="wrap">
  <span>화면 캡처 ${esc(capturedAt)}</span>
  <a href="${esc(caseData.url)}" rel="noopener">${esc(address(caseData.url))} ↗</a>
</footer>
<script>
(function () {
  var scenes = Array.prototype.slice.call(document.querySelectorAll("iframe.scene"));
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var seen = new Set();
  function sync() {
    scenes.forEach(function (f) {
      var slide = f.closest(".slide");
      var on = !still && seen.has(f) && f.offsetParent !== null && (!slide || slide.classList.contains("is-active"));
      if (on && !f.getAttribute("src")) {
        f.onload = function () { f.classList.add("is-on"); };
        f.src = f.dataset.scene + "?embed=1&theme=" + document.documentElement.dataset.theme;
      } else if (!on && f.getAttribute("src")) {
        f.classList.remove("is-on");
        f.removeAttribute("src");
      }
    });
  }
  window.syncScenes = sync;
  if (scenes.length && "IntersectionObserver" in window) {
    var sceneIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
      sync();
    }, { threshold: 0.25 });
    scenes.forEach(function (f) { sceneIo.observe(f); });
  }
})();
(function () {
  var steps = Array.prototype.slice.call(document.querySelectorAll(".step"));
  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  if (!steps.length || !("IntersectionObserver" in window)) return;
  function show(i) {
    steps.forEach(function (s, k) { s.classList.toggle("is-active", k === i); });
    slides.forEach(function (s, k) { s.classList.toggle("is-active", k === i); });
    window.syncScenes();
  }
  show(0);
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) show(+e.target.dataset.step); });
  }, { rootMargin: "-45% 0px -45% 0px" });
  steps.forEach(function (s) { io.observe(s); });
})();
</script>
</body>
</html>
`;
}

export function buildRun(dir) {
  const results = checkRun(dir);
  const failing = results.filter((r) => !r.ok);
  if (failing.length) {
    throw new Error(failing.map((r) => `${r.gate}: ${r.problems.join("; ")}`).join("\n"));
  }
  const caseData = JSON.parse(readFileSync(join(dir, "case.json"), "utf8"));
  const board = JSON.parse(readFileSync(join(dir, "storyboard.json"), "utf8"));
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  const site = join(dir, "site");
  mkdirSync(join(site, "shots"), { recursive: true });

  const images = new Map();
  const used = new Set(board.shots.map((s) => s.id));
  for (const entry of manifest.shots.filter((e) => used.has(e.id))) {
    const src = join(dir, entry.file);
    const name = basename(entry.file);
    copyFileSync(src, join(site, "shots", name));
    const size = imageSize(readFileSync(src));
    const scale = board.shots.find((s) => s.id === entry.id).viewport === "mobile" ? MOBILE_SCALE : MIN_SCALE;
    images.set(entry.id, { name, width: Math.round(size.width / scale), height: Math.round(size.height / scale) });
  }
  const scenes = join(dir, "scenes");
  if (board.shots.some((s) => s.scene) && existsSync(scenes)) {
    mkdirSync(join(site, "scenes"), { recursive: true });
    for (const name of readdirSync(scenes)) {
      if (statSync(join(scenes, name)).isFile()) copyFileSync(join(scenes, name), join(site, "scenes", name));
    }
  }
  const capturedAt = (manifest.shots.map((s) => s.captured_at).sort().at(-1) ?? "").slice(0, 10);
  const out = join(site, "index.html");
  const stylePath = join(dir, "style.json");
  const style = existsSync(stylePath) ? JSON.parse(readFileSync(stylePath, "utf8")) : null;
  writeFileSync(out, page(caseData, board.shots, images, capturedAt, style));
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    console.log(buildRun(resolve(process.argv[2] ?? ".")));
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
