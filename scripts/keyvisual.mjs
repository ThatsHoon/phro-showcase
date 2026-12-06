import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { evaluate, launch } from "./browser.mjs";
import { openTab } from "./capture.mjs";
import { directionProblems } from "./direction.mjs";
import { FORMATS } from "./spec.mjs";

// A key visual is one picture that stands for the whole project in a layout slot: pieces that already
// exist in the run (captured UI parts, stills of footage, a flow's poster) overlapped and tilted on a
// dark ground in the project's tone. It carries no words, because the slot's own page puts the name
// and the line beside it, and it fills the slot, so the slot may crop its edges.
// `references/keyvisual.md` says when one is made instead of a frame and how to compose it.
//
// <run>/keyvisual.json:
//   tone      the project's colour (the glow behind the pieces)
//   pieces    { id: { file, cut, ratio, pos } }
//               file   a path inside the run
//               cut    [x, y, w, h] in 0..1 of the file: the region to show (a panel of a screenshot)
//               ratio  width / height of the visible window when it should be narrower than the region
//               pos    where the window sits on the region, as "x% y%" (default "50% 50%")
//   formats   { wide | square | portrait | tall | banner: { stage, at } }
//               stage  a CSS transform of the whole collage (a tilt, a perspective)
//               at     { id: [centre x %, centre y %, width %, rotation deg] }, drawn in this order

const GROUND = "#0a0b10";
// The usual start: the lead large on top, two pieces overlapping its lower edge.
const START = {
  wide: { stage: "perspective(2600px) rotateX(12deg) rotateY(-14deg) rotateZ(3deg) scale(1.05)", at: { lead: [50, 38, 84, 0], a: [72, 80, 44, 0], b: [26, 84, 36, 0] } },
  square: { stage: "none", at: { lead: [50, 40, 92, -3], a: [70, 77, 54, 5], b: [27, 82, 42, -6] } },
  portrait: { stage: "none", at: { lead: [50, 28, 120, -3], a: [60, 62, 92, 4], b: [36, 90, 76, -5] } },
  tall: { stage: "none", at: { lead: [50, 24, 130, -3], a: [60, 56, 96, 4], b: [38, 86, 84, -5] } },
  banner: { stage: "perspective(2600px) rotateY(-12deg) rotateZ(2deg)", at: { lead: [42, 50, 52, 0], a: [78, 44, 30, 0], b: [14, 60, 22, 0] } },
};

export function initKeyvisual(run, formats) {
  for (const f of formats) if (!FORMATS[f]) throw new Error(`no format ${f}; one of ${Object.keys(FORMATS).join(", ")}`);
  const path = join(run, "keyvisual.json");
  if (existsSync(path)) throw new Error(`${path} is already there; edit it`);
  const piece = (file) => ({ file, cut: null, ratio: null, pos: "50% 50%" });
  writeFileSync(path, JSON.stringify({
    tone: "#8B6CFF",
    pieces: { lead: piece("shots/<the piece that shows the payoff>.png"), a: piece("shots/<a piece that explains it>.png"), b: piece("shots/<a second one, or delete b>.png") },
    formats: Object.fromEntries(formats.map((f) => [f, START[f]])),
  }, null, 2));
  return path;
}

export function readSpec(run) {
  const path = join(run, "keyvisual.json");
  if (!existsSync(path)) throw new Error(`no keyvisual.json in ${run}; start one with keyvisual.mjs init <run> <formats>`);
  const spec = JSON.parse(readFileSync(path, "utf8")), problems = [];
  if (!/^#[0-9a-f]{6}$/i.test(spec.tone ?? "")) problems.push("tone must be a colour like #8B6CFF");
  const pieces = spec.pieces ?? {}, formats = spec.formats ?? {};
  for (const [id, p] of Object.entries(pieces)) {
    const file = resolve(run, p.file ?? "");
    // Pieces are what the run already holds. A file from elsewhere has no capture, source or review behind it.
    if (isAbsolute(p.file ?? "") || relative(run, file).startsWith("..")) problems.push(`${id}: ${p.file} is outside the run; copy the piece into the run first`);
    else if (!existsSync(file)) problems.push(`${id}: no file ${p.file}`);
    if (p.cut && !(p.cut.length === 4 && p.cut.every((n) => n >= 0 && n <= 1) && p.cut[0] + p.cut[2] <= 1.0001 && p.cut[1] + p.cut[3] <= 1.0001 && p.cut[2] > 0 && p.cut[3] > 0)) problems.push(`${id}: cut is [x, y, w, h] in 0..1 inside the file`);
  }
  if (!Object.keys(formats).length) problems.push("no formats");
  for (const [f, lay] of Object.entries(formats)) {
    if (!FORMATS[f]) { problems.push(`no format ${f}; one of ${Object.keys(FORMATS).join(", ")}`); continue; }
    const at = Object.entries(lay.at ?? {});
    if (!at.length) problems.push(`${f}: no pieces placed`);
    for (const [id, pos] of at) {
      if (!pieces[id]) problems.push(`${f}: ${id} is not in pieces`);
      if (!(Array.isArray(pos) && pos.length === 4 && pos.every((n) => typeof n === "number"))) problems.push(`${f}: ${id} is placed as [centre x %, centre y %, width %, rotation deg]`);
    }
  }
  if (problems.length) throw new Error(problems.join("\n"));
  return spec;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function pageOf(run, spec, format) {
  const { width: w, height: h } = FORMATS[format], lay = spec.formats[format], tone = spec.tone;
  const css = `*{box-sizing:border-box}html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:${GROUND}}
.bg{position:absolute;inset:0;background:radial-gradient(60% 70% at 78% 18%,color-mix(in oklab,${tone} 34%,transparent),transparent 70%),radial-gradient(55% 60% at 12% 92%,color-mix(in oklab,${tone} 20%,transparent),transparent 70%)}
.stage{position:absolute;inset:0;transform-origin:50% 50%}
.p{position:absolute;transform:translate(-50%,-50%) rotate(var(--r));border-radius:${Math.round(Math.min(w, h) * 0.016)}px;overflow:hidden;box-shadow:0 0 0 1px rgb(255 255 255/.16),0 ${Math.round(h * 0.03)}px ${Math.round(h * 0.08)}px rgb(0 0 0/.6)}
.c{position:absolute;overflow:hidden}.c img{position:absolute;display:block;max-width:none}
.shade{position:absolute;inset:0;background:radial-gradient(120% 120% at 50% 45%,transparent 55%,rgb(5 6 10/.55))}`;
  const pieces = Object.entries(lay.at).map(([id, [x, y, pw, rot]]) => {
    const p = spec.pieces[id];
    return `<div class="p" data-id="${esc(id)}" data-cut="${esc(JSON.stringify(p.cut ?? [0, 0, 1, 1]))}" data-ratio="${p.ratio ?? ""}" data-pos="${esc(p.pos ?? "50% 50%")}" style="left:${x}%;top:${y}%;width:${pw}%;--r:${rot}deg"><div class="c"><img src="${esc(pathToFileURL(resolve(run, p.file)).href)}"></div></div>`;
  });
  return `<!doctype html><meta charset="utf-8"><style>${css}</style><div class="bg"></div><div class="stage" style="transform:${esc(lay.stage ?? "none")}">${pieces.join("")}</div><div class="shade"></div>`;
}

// Runs in the page: sizes each window from its image, then reports what a viewer would not see.
function settle() {
  return Promise.all([...document.images].map((i) => i.decode().catch(() => {}))).then(() => {
    const problems = [], pct = (v) => `${v * 100}%`;
    for (const el of document.querySelectorAll(".p")) {
      const img = el.querySelector("img"), c = el.querySelector(".c"), id = el.dataset.id;
      if (!img.naturalWidth) { problems.push(`${id}: the image did not load`); continue; }
      const [cx, cy, cw, ch] = JSON.parse(el.dataset.cut), region = (cw * img.naturalWidth) / (ch * img.naturalHeight);
      const ratio = Number(el.dataset.ratio) || region, [px, py] = el.dataset.pos.split(/\s+/).map((v) => parseFloat(v) / 100);
      el.style.aspectRatio = String(ratio);
      // The region covers the window; pos says which part of it stays when the window is narrower.
      const rw = Math.max(1, region / ratio), rh = Math.max(1, ratio / region);
      Object.assign(c.style, { width: pct(rw), height: pct(rh), left: pct((1 - rw) * (px || 0)), top: pct((1 - rh) * (py || 0)) });
      Object.assign(img.style, { width: pct(1 / cw), height: pct(1 / ch), left: pct(-cx / cw), top: pct(-cy / ch) });
      const b = el.getBoundingClientRect(), seen = Math.max(0, Math.min(b.right, innerWidth) - Math.max(b.left, 0)) * Math.max(0, Math.min(b.bottom, innerHeight) - Math.max(b.top, 0));
      if (seen < b.width * b.height * 0.25) problems.push(`${id}: less than a quarter of it is inside the frame`);
    }
    return problems;
  });
}

export async function renderKeyvisual(run, { only = null } = {}) {
  const unconfirmed = directionProblems(run);
  if (unconfirmed.length) throw new Error(unconfirmed.join("\n"));
  const spec = readSpec(run), out = join(run, "site", "keyvisual"), page = join(run, "keyvisual-page.html");
  mkdirSync(out, { recursive: true });
  const { cdp, close } = await launch();
  const made = [], problems = [];
  try {
    const tab = await openTab(cdp, 1);
    for (const format of Object.keys(FORMATS).filter((f) => spec.formats[f] && (!only || only.includes(f)))) {
      const { width, height, ratio } = FORMATS[format];
      writeFileSync(page, pageOf(run, spec, format));
      await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false }, tab);
      const loaded = cdp.once("Page.loadEventFired", tab, 20000);
      await cdp.send("Page.navigate", { url: pathToFileURL(page).href }, tab);
      await loaded;
      const found = await evaluate(cdp, tab, settle, null, 20000);
      if (found.length) { problems.push(...found.map((p) => `${format}: ${p}`)); continue; }
      const { data } = await cdp.send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width, height, scale: 1 } }, tab);
      writeFileSync(join(out, `${format}.png`), Buffer.from(data, "base64"));
      made.push({ format, ratio, width, height, file: `keyvisual/${format}.png`, pieces: Object.keys(spec.formats[format].at).map((id) => spec.pieces[id].file) });
    }
  } finally {
    await close();
    rmSync(page, { force: true });
  }
  // A site reads this list to fill its slots. Only what was drawn in this call is listed again; the rest keeps its entry.
  const listPath = join(out, "keyvisual.json");
  const kept = existsSync(listPath) ? JSON.parse(readFileSync(listPath, "utf8")).filter((k) => !made.some((m) => m.format === k.format) && existsSync(join(run, "site", k.file))) : [];
  writeFileSync(listPath, JSON.stringify([...kept, ...made], null, 2));
  return { made, problems, out };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [mode, a, b] = process.argv.slice(2);
  const usage = "usage: keyvisual.mjs init <run> <format,format>\n       keyvisual.mjs <run> [--only format,format]";
  try {
    if (mode === "init" && a && b) console.log(initKeyvisual(resolve(a), b.split(",")));
    else if (mode && mode !== "init") {
      const i = process.argv.indexOf("--only");
      const { made, problems, out } = await renderKeyvisual(resolve(mode), { only: i > 0 ? process.argv[i + 1].split(",") : null });
      for (const m of made) console.log(`OK\t${m.format}\t${join(out, `${m.format}.png`)}`);
      for (const p of problems) console.log(`FAIL\t${p}`);
      if (problems.length) process.exitCode = 1;
    } else { console.error(usage); process.exitCode = 2; }
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
