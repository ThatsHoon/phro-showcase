import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { join, resolve, basename } from "node:path";
import { pathToFileURL } from "node:url";
import { checkRun, imageSize } from "./check.mjs";
import { MIN_SCALE, MOBILE_SCALE } from "./spec.mjs";
import { contrast } from "./styles.mjs";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function address(url) {
  try {
    const u = new URL(url);
    return u.host + (u.pathname === "/" ? "" : u.pathname);
  } catch {
    return "";
  }
}

function frame(shot, img, { eager = false, floats = false } = {}) {
  const marks = shot.annotations ?? [];
  const notes = floats ? "" : marks.map((a) => `
          <div class="note-box" style="left:${+a.x}%;top:${+a.y}%;width:${+a.w}%;height:${+a.h}%"><span class="note-label">${esc(a.label)}</span></div>`).join("");
  const labels = floats ? marks.map((a) => `
        <span class="float" style="left:${+a.x}%;top:${+a.y}%">${esc(a.label)}</span>`).join("") : "";
  const mobile = shot.viewport === "mobile";
  if (img.parts?.length) {
    return `
      <figure class="frame compose n${img.parts.length}" data-theme-shot="${esc(shot.theme ?? "light")}" style="aspect-ratio:${img.width}/${img.height}" role="img" aria-label="${esc(shot.claim)}">
        <div class="parts">${img.parts.map((p) => `
          <div class="part"><img src="shots/${esc(p.name)}" alt="${esc(p.label ?? "")}" width="${p.width}" height="${p.height}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">${p.label ? `<span class="part-label">${esc(p.label)}</span>` : ""}</div>`).join("")}
        </div>
      </figure>`;
  }
  return `
      <figure class="frame${mobile ? " phone" : ""}" data-theme-shot="${esc(shot.theme ?? "light")}">${mobile ? "" : `
        <div class="chrome" aria-hidden="true"><span class="dots"><i></i><i></i><i></i></span><span class="addr">${esc(shot.label ?? address(shot.url))}</span></div>`}
        <div class="screen">
          <img src="shots/${esc(img.name)}" alt="${esc(shot.claim)}" width="${img.width}" height="${img.height}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">${!shot.scene || shot.play === "still" ? "" : shot.play === "gif" ? `<img class="scene-gif" src="scenes/out/${esc(basename(shot.scene, ".html"))}.gif" alt="" loading="lazy" decoding="async">` : `<iframe class="scene" data-scene="${esc(shot.scene)}" title="${esc(shot.claim)}" tabindex="-1" aria-hidden="true"></iframe>`}${notes}
        </div>${labels}
      </figure>`;
}

function styleBlock(style) {
  if (!style?.theme) return "";
  const t = style.theme;
  return `
:root[data-theme] {
  --accent: ${esc(t.accent)}; --on-accent: ${contrast("#111111", t.accent) >= contrast("#ffffff", t.accent) ? "#111" : "#fff"};
  --font: ${t.font};
}`;
}

function page(caseData, shots, images, capturedAt, style) {
  const hero = shots.find((s) => s.section === "hero");
  const tilt = caseData.hero === "tilt";
  const flow = shots.filter((s) => s.section === "workflow");
  const site = address(caseData.url);
  const meta = (caseData.meta ?? []).map((m) => `<div><dt>${esc(m.label)}</dt><dd>${esc(m.value)}</dd></div>`).join("");
  const origin = caseData.origin;
  const outcomes = (caseData.outcomes ?? []).map((o) => `
        <li class="cell"><strong>${esc(o.value)}</strong><span>${esc(o.label)}</span><small>출처: ${esc(o.source)}</small></li>`).join("");
  const takeaways = (caseData.takeaways ?? []).map((t, i) => `
        <li class="card"><span class="num">${String(i + 1).padStart(2, "0")}</span><p>${esc(t)}</p></li>`).join("");
  const steps = flow.map((s, i) => `
        <article class="step" data-step="${i}">
          <div class="say">
            <span class="num">${String(i + 1).padStart(2, "0")}</span>
            <h3>${esc(s.caption)}</h3>
            <p>${esc(s.body ?? s.claim)}</p>
          </div>
          <div class="see">${frame(s, images.get(s.id))}</div>
        </article>`).join("");
  const phones = shots.filter((s) => s.section === "mobile");
  const mobile = phones.length ? `
  <section id="mobile">
    <div class="wrap">
      <p class="eyebrow">Mobile</p>
      <h2>${esc(caseData.mobile_title ?? "모바일에서도 그대로")}</h2>
      <div class="phones">${phones.map((s) => `
        <div class="phone-item">${frame(s, images.get(s.id))}
          <p>${esc(s.caption)}</p>
        </div>`).join("")}
      </div>
    </div>
  </section>` : "";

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
  var q = new URLSearchParams(location.search).get("theme");
  document.documentElement.dataset.theme = q === "dark" ? "dark" : "light";
  document.documentElement.classList.add("js");
})();
</script>
<style>
:root {
  --accent: ${esc(caseData.accent ?? "#6d5dfc")};
  --font: "Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Segoe UI", sans-serif;
  --ease-out: cubic-bezier(.2, 1, .2, 1);
  --max: 1120px;
}
[data-theme="dark"] {
  --bg: #0c0b12; --bg-2: #16141f; --fg: #f4f2fa; --muted: #a39fb3; --faint: #6b677a;
  --line: rgba(255,255,255,.09); --chrome: #1d1b28; --shadow-hue: 250 40% 2%;
}
[data-theme="light"] {
  --bg: #fbfaff; --bg-2: #ffffff; --fg: #16141f; --muted: #5e5a6b; --faint: #9c98a8;
  --line: rgba(22,20,31,.08); --chrome: #f1eff7; --shadow-hue: 250 30% 40%;
}
${styleBlock(style)}
html {
  --accent-2: color-mix(in oklch, var(--accent), #ff6fae 60%);
  --accent-ink: color-mix(in oklab, var(--accent) 58%, var(--fg));
  --tint: color-mix(in oklab, var(--accent) 11%, var(--bg-2));
  --tint-2: color-mix(in oklab, var(--accent-2) 12%, var(--bg-2));
  --panel: #14121c; --panel-fg: #f4f2fa; --panel-muted: #a8a4b8; --panel-line: rgba(255,255,255,.1);
}
* { box-sizing: border-box; }
html { background: var(--bg); color: var(--fg); font-family: var(--font); -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; scroll-behavior: smooth; }
body { margin: 0; overflow-x: clip; word-break: keep-all; }
a { color: inherit; }
.wrap { width: min(100% - 40px, var(--max)); margin-inline: auto; }
section { padding: clamp(72px, 12vh, 136px) 0 0; }
h2 { font-size: clamp(28px, 3.6vw, 46px); letter-spacing: -.035em; line-height: 1.18; font-weight: 750; margin: 14px auto 0; max-width: 20ch; }
.eyebrow { display: inline-block; margin: 0; font-size: 13px; font-weight: 650; color: var(--accent-ink); background: var(--tint); border-radius: 99px; padding: 7px 13px; letter-spacing: -.005em; }
.num { font-size: 13px; font-weight: 700; color: var(--accent-ink); font-variant-numeric: tabular-nums; }
.btn { display: inline-flex; align-items: center; gap: 6px; text-decoration: none; font-size: 15px; font-weight: 650; padding: 13px 20px; border-radius: 99px; border: 1px solid var(--line); background: var(--bg-2); }
.btn.primary { background: var(--accent); border-color: transparent; color: var(--on-accent, #fff); box-shadow: 0 12px 28px -10px color-mix(in oklab, var(--accent) 70%, transparent); }

.nav { display: flex; align-items: center; justify-content: space-between; padding: 18px 0; position: relative; z-index: 2; }
.brand { font-weight: 750; letter-spacing: -.02em; text-decoration: none; font-size: 17px; }
.nav .btn { padding: 8px 14px; font-size: 13px; }

#hero { padding-top: clamp(40px, 8vh, 88px); text-align: center; position: relative; }
#hero::before { content: ""; position: absolute; inset: -90px 0 0; z-index: -1; pointer-events: none;
  background: radial-gradient(55% 46% at 12% 78%, color-mix(in oklab, var(--accent-2) 34%, transparent), transparent 70%),
              radial-gradient(60% 50% at 88% 82%, color-mix(in oklab, var(--accent) 36%, transparent), transparent 70%),
              linear-gradient(to bottom, var(--bg) 0%, var(--tint) 62%, var(--bg) 100%); }
#hero h1 { font-size: clamp(42px, 7vw, 92px); line-height: 1.04; letter-spacing: -.045em; font-weight: 800; margin: 20px 0 0;
  background: linear-gradient(100deg, var(--fg) 25%, var(--accent-ink) 100%); -webkit-background-clip: text; background-clip: text; color: transparent; }
.tagline { font-size: clamp(17px, 1.7vw, 21px); line-height: 1.55; color: var(--muted); max-width: 30ch; margin: 18px auto 0; letter-spacing: -.01em; }
.cta { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; margin: 28px 0 0; }
.hero-stage { perspective: 1400px; margin: clamp(40px, 7vh, 72px) auto 0; position: relative; max-width: 980px; }
.hero-stage .frame { position: relative; z-index: 1; transform-origin: 50% 0; border-radius: 18px; border: 8px solid var(--panel); }
.hero-stage.tilt .frame { --rx: 7deg; --ry: -16deg; transform: rotateX(var(--rx)) rotateY(var(--ry)) rotateZ(1deg); transform-origin: 50% 50%; transform-style: preserve-3d; animation: none; transition: transform .25s var(--ease-out); }
.float { position: absolute; transform: translateZ(70px); white-space: nowrap; font-size: 14px; font-weight: 700; line-height: 1; padding: 9px 13px; border-radius: 99px; color: var(--on-accent, #fff); background: var(--accent); box-shadow: 0 14px 30px hsl(var(--shadow-hue) / .45); }
.meta { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px 44px; margin: clamp(36px, 6vh, 56px) 0 0; }
.meta dt { font-size: 12px; color: var(--faint); }
.meta dd { margin: 4px 0 0; font-size: 15px; font-weight: 600; }

#origin .wrap { max-width: 640px; }
#origin .label { font-size: 13px; font-weight: 650; color: var(--faint); margin: 0; }
#origin h2 { margin: 12px 0 0; max-width: none; font-size: clamp(24px, 2.6vw, 32px); font-weight: 680; line-height: 1.35; letter-spacing: -.025em; }
#origin .words p { font-size: clamp(17px, 1.5vw, 19px); line-height: 1.85; margin: 22px 0 0; color: var(--fg); letter-spacing: -.005em; }
#origin .by { font-size: 14px; color: var(--muted); margin: 30px 0 0; padding-top: 18px; border-top: 1px solid var(--line); }

#takeaways { text-align: center; }
#takeaways ol { list-style: none; margin: 44px 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; text-align: left; }
.card { background: var(--bg-2); border: 1px solid var(--line); border-radius: 24px; padding: 26px 26px 30px; min-height: 190px; box-shadow: 0 24px 48px -28px hsl(var(--shadow-hue) / .45); transition: transform .4s var(--ease-out); }
.card:nth-child(1) { transform: rotate(-4deg) translateY(10px); background: var(--tint); }
.card:nth-child(3) { transform: rotate(4deg) translateY(10px); background: var(--tint-2); }
.card:hover { transform: none; }
.card p { margin: 34px 0 0; font-size: 19px; line-height: 1.5; letter-spacing: -.015em; font-weight: 600; }

.frame { margin: 0; border-radius: 14px; overflow: hidden; background: var(--bg-2); border: 1px solid var(--line);
  box-shadow: 0 2px 4px hsl(var(--shadow-hue) / .06), 0 12px 24px -8px hsl(var(--shadow-hue) / .14), 0 40px 64px -32px hsl(var(--shadow-hue) / .3); }
.frame.phone { width: min(100%, 300px); margin-inline: auto; border-radius: 36px; border: 7px solid var(--panel); }
.chrome { height: 34px; display: flex; align-items: center; gap: 14px; padding: 0 14px; background: var(--chrome); border-bottom: 1px solid var(--line); }
.dots { display: flex; gap: 6px; }
.dots i { width: 9px; height: 9px; border-radius: 50%; background: var(--faint); opacity: .45; }
.addr { flex: 1; max-width: 420px; margin-inline: auto; text-align: center; font-size: 12px; color: var(--muted); background: color-mix(in oklab, var(--bg-2) 70%, transparent); border-radius: 6px; padding: 4px 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.frame.compose { background: radial-gradient(120% 90% at 20% 0%, color-mix(in oklab, var(--accent) 16%, var(--bg-2)), var(--bg-2) 62%); padding: clamp(12px, 2.2vw, 28px); }
.parts { height: 100%; display: grid; gap: clamp(8px, 1.4vw, 18px); grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr); grid-auto-rows: minmax(0, 1fr); }
.compose.n1 .parts { grid-template-columns: minmax(0, 1fr); }
.compose.n3 .part:first-child { grid-row: span 2; }
.compose.n4 .part:first-child { grid-row: span 3; }
.part { position: relative; min-width: 0; min-height: 0; display: flex; align-items: flex-start; justify-content: flex-start; }
.part img { display: block; max-width: 100%; max-height: 100%; width: auto; height: auto; border-radius: 10px; border: 1px solid var(--line); box-shadow: 0 18px 40px -18px hsl(var(--shadow-hue) / .7); }
.part-label { position: absolute; left: -6px; top: -10px; font-size: 12px; font-weight: 700; line-height: 1; padding: 6px 9px; border-radius: 99px; background: var(--accent); color: var(--on-accent, #fff); }
.screen { position: relative; line-height: 0; }
.screen img { width: 100%; height: auto; display: block; }
.screen iframe.scene { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; opacity: 0; transition: opacity .4s var(--ease-out); pointer-events: none; }
.screen iframe.scene.is-on { opacity: 1; }
.screen img.scene-gif { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.note-box { position: absolute; border: 2px solid var(--accent); border-radius: 8px; box-shadow: 0 0 0 4px color-mix(in oklab, var(--accent) 18%, transparent); pointer-events: none; }
.note-label { position: absolute; left: -2px; bottom: calc(100% + 8px); line-height: 1; white-space: nowrap; font-size: 12px; font-weight: 600; color: var(--on-accent, #fff); background: var(--accent); padding: 6px 9px; border-radius: 6px; }

#workflow { text-align: center; }
.steps { display: grid; gap: 22px; margin-top: 48px; text-align: left; }
.step { display: grid; grid-template-columns: minmax(0, .72fr) minmax(0, 1.28fr); gap: clamp(24px, 4vw, 56px); align-items: center; padding: clamp(24px, 3.6vw, 48px); border-radius: 32px; background: var(--bg-2); border: 1px solid var(--line); box-shadow: 0 30px 60px -44px hsl(var(--shadow-hue) / .5); }
.step:nth-child(3n+2) { background: linear-gradient(135deg, var(--tint), var(--tint-2)); }
.step:nth-child(3n) { background: var(--panel); color: var(--panel-fg); border-color: var(--panel-line); }
.step:nth-child(3n) .say p { color: var(--panel-muted); }
.step:nth-child(even) { grid-template-columns: minmax(0, 1.28fr) minmax(0, .72fr); }
.step:nth-child(even) .say { order: 2; }
.step:nth-child(3n) .num { color: var(--accent); }
.step h3 { font-size: clamp(22px, 2.3vw, 30px); letter-spacing: -.03em; line-height: 1.25; margin: 14px 0 0; font-weight: 720; }
.step .say p { font-size: 16px; line-height: 1.7; color: var(--muted); margin: 12px 0 0; }

#outcomes { text-align: center; }
.bento { list-style: none; margin: 40px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px; text-align: left; }
.cell { display: grid; gap: 6px; align-content: end; min-height: 200px; padding: 26px; border-radius: 28px; background: var(--bg-2); border: 1px solid var(--line); }
.cell:first-child { background: linear-gradient(140deg, var(--accent), var(--accent-2)); color: var(--on-accent, #fff); border-color: transparent; }
.cell:nth-child(3n) { background: var(--panel); color: var(--panel-fg); border-color: var(--panel-line); }
.cell strong { font-size: clamp(40px, 4.6vw, 64px); letter-spacing: -.04em; font-weight: 780; font-variant-numeric: tabular-nums; line-height: 1; }
.cell span { font-size: 16px; font-weight: 600; }
.cell small { font-size: 12px; opacity: .65; }

#mobile { text-align: center; }
.phones { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: clamp(20px, 4vw, 48px); margin-top: 44px; align-items: start; padding: clamp(28px, 5vw, 64px); border-radius: 36px; background: linear-gradient(160deg, var(--tint), var(--tint-2)); }
.phone-item p { margin: 18px 0 0; color: var(--muted); font-size: 15px; }

#closing { margin-top: clamp(88px, 14vh, 150px); padding: clamp(80px, 13vh, 140px) 0 0; background: var(--panel); color: var(--panel-fg); border-radius: 44px 44px 0 0; text-align: center; position: relative; overflow: hidden; }
#closing::before { content: ""; position: absolute; left: 50%; top: -40px; width: 420px; height: 260px; translate: -50% 0; pointer-events: none;
  background: linear-gradient(var(--accent), var(--accent-2)); filter: blur(90px); opacity: .5; }
#closing .wrap { position: relative; }
#closing h2 { color: var(--panel-fg); }
#closing .tagline { color: var(--panel-muted); }
footer { margin-top: clamp(64px, 10vh, 110px); border-top: 1px solid var(--panel-line); padding: 24px 0 40px; color: var(--panel-muted); font-size: 13px; display: flex; justify-content: space-between; gap: 16px; text-align: left; }

@supports (animation-timeline: view()) {
  .step, .card, .cell, .hero-stage:not(.tilt) .frame { animation: rise linear both; animation-timeline: view(); animation-range: entry 0% entry 55%; }
  @keyframes rise { from { translate: 0 44px; } to { translate: 0 0; } }
}

@media (max-width: 860px) {
  #takeaways ol { grid-template-columns: 1fr; }
  .card, .card:nth-child(1), .card:nth-child(3) { transform: none; min-height: 0; }
  .step, .step:nth-child(even) { grid-template-columns: 1fr; border-radius: 24px; }
  .step:nth-child(even) .say { order: 0; }
  .chrome { height: 28px; }
  .frame.compose { aspect-ratio: auto !important; }
  .parts, .compose.n1 .parts { height: auto; grid-template-columns: minmax(0, 1fr); grid-auto-rows: auto; gap: 18px; }
  .part img { max-height: none; width: 100%; }
  .note-label { font-size: 11px; padding: 5px 7px; }
  .hero-stage .frame { border-width: 4px; }
  footer { flex-direction: column; }
}

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .step, .card, .cell, .hero-stage .frame { animation: none !important; transition: none !important; }
  .screen iframe.scene, .screen img.scene-gif { display: none; }
}
</style>
</head>
<body>
<header class="nav wrap">
  <a class="brand" href="#hero">${esc(caseData.title)}</a>
  <a class="btn" href="${esc(caseData.url)}" rel="noopener">${esc(site)} ↗</a>
</header>
<main>
  <section id="hero">
    <div class="wrap">
      <p class="eyebrow">${esc(site)}</p>
      <h1>${esc(caseData.title)}</h1>
      <p class="tagline">${esc(caseData.tagline)}</p>
      <p class="cta"><a class="btn" href="#workflow">어떻게 쓰는지 보기</a><a class="btn primary" href="${esc(caseData.url)}" rel="noopener">열어 보기 ↗</a></p>
      <div class="hero-stage${tilt ? " tilt" : ""}">${frame(hero, images.get(hero.id), { eager: true, floats: tilt })}
      </div>
      <dl class="meta">${meta}</dl>
    </div>
  </section>

  <section id="origin">
    <div class="wrap">
      <p class="label">만든 이유</p>${origin.title ? `
      <h2>${esc(origin.title)}</h2>` : ""}
      <div class="words">${origin.body.map((p) => `
        <p>${esc(p)}</p>`).join("")}
      </div>${origin.by ? `
      <p class="by">${esc(origin.by)}</p>` : ""}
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
      <div class="steps">${steps}
      </div>
    </div>
  </section>${outcomes ? `

  <section id="outcomes">
    <div class="wrap">
      <p class="eyebrow">숫자</p>
      <ul class="bento">${outcomes}
      </ul>
    </div>
  </section>` : ""}${mobile}
</main>
<section id="closing">
  <div class="wrap">
    <h2>${esc(caseData.title)}</h2>
    <p class="tagline">${esc(caseData.tagline)}</p>
    <p class="cta"><a class="btn primary" href="${esc(caseData.url)}" rel="noopener">열어 보기 ↗</a></p>
    <footer>
      <span>${shots.every((s) => s.scene) ? "장면 제작" : "화면 캡처"} ${esc(capturedAt)}${caseData.credit ? ` · ${esc(caseData.credit)}` : ""}</span>
      <a href="${esc(caseData.url)}" rel="noopener">${esc(site)} ↗</a>
    </footer>
  </div>
</section>
<script>
(function () {
  var scenes = Array.prototype.slice.call(document.querySelectorAll("iframe.scene"));
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || !scenes.length || !("IntersectionObserver" in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var f = e.target;
      if (e.isIntersecting && !f.getAttribute("src")) {
        f.onload = function () { f.classList.add("is-on"); };
        f.src = f.dataset.scene + "?embed=1&theme=" + document.documentElement.dataset.theme;
      } else if (!e.isIntersecting && f.getAttribute("src")) {
        f.classList.remove("is-on");
        f.removeAttribute("src");
      }
    });
  }, { threshold: 0.25 });
  scenes.forEach(function (f) { io.observe(f); });
})();
(function () {
  var stage = document.querySelector(".hero-stage.tilt");
  if (!stage || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var frame = stage.querySelector(".frame");
  stage.addEventListener("pointermove", function (e) {
    var r = stage.getBoundingClientRect();
    frame.style.setProperty("--ry", (-16 + ((e.clientX - r.left) / r.width - 0.5) * 14).toFixed(2) + "deg");
    frame.style.setProperty("--rx", (7 - ((e.clientY - r.top) / r.height - 0.5) * 10).toFixed(2) + "deg");
  });
  stage.addEventListener("pointerleave", function () { frame.style.removeProperty("--rx"); frame.style.removeProperty("--ry"); });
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
    const shotSpec = board.shots.find((s) => s.id === entry.id);
    const parts = (shotSpec.parts ?? []).map((part) => {
      const partFile = (entry.parts ?? []).find((p) => p.id === part.id).file;
      copyFileSync(join(dir, partFile), join(site, "shots", basename(partFile)));
      const partSize = imageSize(readFileSync(join(dir, partFile)));
      return { name: basename(partFile), label: part.label, width: Math.round(partSize.width / scale), height: Math.round(partSize.height / scale) };
    });
    images.set(entry.id, { name, width: Math.round(size.width / scale), height: Math.round(size.height / scale), parts });
  }
  const scenes = join(dir, "scenes");
  for (const shot of board.shots.filter((s) => s.scene)) {
    if (!["live", "gif", "still"].includes(shot.play ?? "live")) throw new Error(`${shot.id}: play is "${shot.play}", use still, gif or live`);
    if (shot.play !== "gif") continue;
    const gif = join(scenes, "out", `${basename(shot.scene, ".html")}.gif`);
    if (!existsSync(gif)) throw new Error(`${shot.id}: no ${basename(gif)}; run scene.mjs gif <run> ${basename(shot.scene, ".html")}`);
    mkdirSync(join(site, "scenes", "out"), { recursive: true });
    copyFileSync(gif, join(site, "scenes", "out", basename(gif)));
  }
  if (board.shots.some((s) => s.scene && (s.play ?? "live") === "live") && existsSync(scenes)) {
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
