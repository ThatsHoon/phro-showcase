import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { evaluate, findBrowser, launch } from "./browser.mjs";
import { MOUNT, serve } from "./flow-serve.mjs";
import { FORMATS } from "./spec.mjs";

export { FORMATS };

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "flow");
export const W = 1920, H = 1080;
export const MIN_DURATION = 3, MAX_DURATION = 5;
export const HOLD = 1.2;
// textsMs: the reading-time pass redraws every step of the flow inside one page call, so it gets a longer limit.
export const LIMITS = { evaluateMs: 30000, textsMs: 180000 };
// Flows render in software. With the GPU on, the same canvas frame came out with different pixels from one render to
// the next (stacked shadows, clipped fills), which fails "draws the same frame twice". SwiftShader keeps WebGL available.
const GPU = ["--font-render-hinting=none", "--disable-gpu", "--enable-unsafe-swiftshader"];

const ask = (cdp, tab, fn, arg) => evaluate(cdp, tab, fn, arg, LIMITS.evaluateMs);

async function openTab(cdp) {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  for (const domain of ["Page", "Runtime", "Network"]) await cdp.send(`${domain}.enable`, {}, sessionId);
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false }, sessionId);
  return sessionId;
}

export function themes() {
  return JSON.parse(readFileSync(join(ROOT, "themes", "index.json"), "utf8"));
}

export const formatOf = (width, height) => Object.keys(FORMATS).find((k) => FORMATS[k].width === width && FORMATS[k].height === height) ?? null;

// kind "flow" is the theme's drawn workflow (16:9). kind "frame" composes captured screens, stills or
// video frames from the flow's `assets/` and lays itself out for the format it was started in.
export function initFlow(dir, theme, { format = "wide", kind = format === "wide" ? "flow" : "frame" } = {}) {
  const entry = themes().find((t) => t.slug === theme);
  if (!entry) throw new Error(`no theme ${theme}; run flow.mjs themes`);
  const size = FORMATS[format];
  if (!size) throw new Error(`no format ${format}; one of ${Object.keys(FORMATS).join(", ")}`);
  if (!(entry.formats ?? ["wide"]).includes(format)) throw new Error(`theme ${theme} is drawn for ${(entry.formats ?? ["wide"]).join(", ")} only; use dark-keynote for ${format}`);
  const starter = join(ROOT, "themes", theme, kind === "frame" ? "starter-frame" : "starter");
  if (!existsSync(starter)) throw new Error(`theme ${theme} has no ${kind} starter`);
  if (kind === "flow" && format !== "wide") throw new Error(`a ${theme} flow starter is laid out for wide; start a frame (--kind frame) for ${format}`);
  if (existsSync(join(dir, "flow.js"))) throw new Error(`${dir} already has flow.js`);
  mkdirSync(dir, { recursive: true });
  cpSync(starter, dir, { recursive: true, filter: (src) => src !== join(starter, "out") });
  const page = join(dir, "index.html");
  writeFileSync(page, readFileSync(page, "utf8").replace(/width="\d+" height="\d+"/, `width="${size.width}" height="${size.height}"`));
  return dir;
}

function sourceFiles(dir, base = dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return e.name === "out" ? [] : sourceFiles(path, base);
    return [relative(base, path).replaceAll("\\", "/")];
  }).sort();
}

export function flowHash(dir) {
  const hash = createHash("sha256");
  for (const name of sourceFiles(dir)) hash.update(name).update("\0").update(readFileSync(join(dir, name))).update("\0");
  return hash.digest("hex").slice(0, 16);
}

export function readNeed(text) {
  let cjk = 0, other = 0;
  for (const ch of text) {
    if (/\s/.test(ch)) continue;
    if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(ch)) cjk++; else other++;
  }
  return Math.max(1, cjk / 5 + other / 18 + 0.8);
}

export function findFfmpeg() {
  const named = process.env.SHOWCASE_FFMPEG;
  if (named) return existsSync(named) ? named : null;
  return spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0 ? "ffmpeg" : null;
}

// GStreamer encodes the MP4 where ffmpeg is not installed (no GIF on that path).
export function findGst() {
  const ok = (bin, args) => spawnSync(bin, args, { stdio: "ignore" }).status === 0;
  return ok("gst-launch-1.0", ["--version"]) && ok("gst-inspect-1.0", ["x264enc"]) ? "gst-launch-1.0" : null;
}
export function gstMp4(gst, frames, fps, count, out) {
  const made = spawnSync(gst, ["-q", "multifilesrc", `location=${join(frames, "f%05d.png")}`, "index=0", `stop-index=${count - 1}`, `caps=image/png,framerate=${fps}/1`,
    "!", "pngdec", "!", "videoconvert", "!", "video/x-raw,format=I420", "!", "x264enc", "pass=quant", "quantizer=18", "speed-preset=slow",
    "!", "video/x-h264,profile=high", "!", "mp4mux", "faststart=true", "!", "filesink", `location=${out}`], { encoding: "utf8" });
  if (made.status !== 0 || !existsSync(out)) throw new Error(`gstreamer failed: ${(made.stderr || made.error?.message || "").trim().split("\n").at(-1)}`);
}

async function withFlow(dir, fn) {
  if (!existsSync(join(dir, "index.html"))) throw new Error(`no index.html in ${dir}; start one with flow.mjs init <dir> <theme>`);
  const { server, port } = await serve(ROOT, dir);
  const { cdp, close } = await launch(findBrowser(), GPU);
  try {
    const tab = await openTab(cdp);
    const errors = [];
    cdp.listeners.push((msg) => {
      if (msg.sessionId !== tab) return;
      if (msg.method === "Runtime.exceptionThrown") errors.push(`script error ${msg.params.exceptionDetails.exception?.description?.split("\n")[0] ?? msg.params.exceptionDetails.text}`);
      if (msg.method === "Network.responseReceived" && msg.params.response.status >= 400 && !msg.params.response.url.endsWith("/favicon.ico")) errors.push(`${msg.params.response.status} ${new URL(msg.params.response.url).pathname}`);
    });
    const loaded = cdp.once("Page.loadEventFired", tab, 20000);
    await cdp.send("Page.navigate", { url: `http://127.0.0.1:${port}${MOUNT}index.html` }, tab);
    await loaded;
    const state = await ask(cdp, tab, async () => {
      for (let i = 0; i < 200 && !window.READY; i++) await new Promise((r) => setTimeout(r, 100));
      const c = document.getElementById("c");
      return { ready: window.READY === true, dur: window.DUR, poster: window.POSTER, render: typeof window.render, texts: typeof window.TEXTS, w: c?.width ?? 0, h: c?.height ?? 0 };
    });
    state.format = formatOf(state.w, state.h);
    if (state.format) await cdp.send("Emulation.setDeviceMetricsOverride", { width: state.w, height: state.h, deviceScaleFactor: 1, mobile: false }, tab);
    const frame = async (t, format = "png") => {
      await ask(cdp, tab, async (time) => {
        window.render(time);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        return true;
      }, t);
      const { data } = await cdp.send("Page.captureScreenshot", format === "png" ? { format } : { format, quality: 80 }, tab);
      return data;
    };
    return await fn({ cdp, tab, state, errors, frame });
  } finally {
    await close();
    server.close();
  }
}

function contactScript() {
  return async ({ items, columns }) => {
    document.body.style.cssText = "margin:0;background:#111;font:14px sans-serif;color:#eee";
    document.body.innerHTML = `<div style="display:grid;grid-template-columns:repeat(${columns},1fr);gap:8px;padding:8px">${items.map((it) =>
      `<figure style="margin:0"><img style="width:100%;display:block" src="data:image/jpeg;base64,${it.jpg}"><figcaption style="padding:4px 2px">${it.label}</figcaption></figure>`).join("")}</div>`;
    await Promise.all([...document.images].map((img) => img.decode()));
    return { width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight };
  };
}

function problemsOfState(state, errors) {
  const problems = errors.map((e) => `page: ${e}`);
  if (!state.format) problems.push(`the canvas is ${state.w}x${state.h}, which is no format (${Object.entries(FORMATS).map(([k, f]) => `${k} ${f.width}x${f.height}`).join(", ")}); set it with flow.mjs init <dir> <theme> <format>`);
  if (!state.ready || state.render !== "function" || state.texts !== "function") problems.push("page never set READY with render(t) and TEXTS(t); define it with defineFlow from /core/flow.js");
  else if (!(state.dur >= MIN_DURATION && state.dur <= MAX_DURATION)) problems.push(`duration ${state.dur} s is outside ${MIN_DURATION} to ${MAX_DURATION} s; one flow shows one workflow, split a longer one`);
  else if (!(state.poster >= 0 && state.poster <= state.dur)) problems.push(`poster time ${state.poster} is outside 0 to ${state.dur} s`);
  return problems;
}

/** A brief (`flow.md`) names the picture and its move before anything is drawn; a flow without a brief file is not held to it. */
export function readBrief(dir) {
  const file = join(dir, "flow.md");
  if (!existsSync(file)) return null;
  const field = (name) => (readFileSync(file, "utf8").match(new RegExp(`^- ${name}:[ \\t]*(.+)$`, "m"))?.[1] ?? "").trim();
  return { concept: field("concept"), move: field("move").toLowerCase() };
}

function briefProblems(dir) {
  const brief = readBrief(dir);
  if (!brief) return [];
  return ["concept", "move"].filter((k) => !brief[k]).map((k) => `flow.md has no "${k}": write the picture and its move before drawing (skills/flow/references/direction.md, "Concept")`);
}

export async function checkFlow(dir, { hold = HOLD } = {}) {
  const result = await withFlow(dir, async ({ cdp, tab, state, errors, frame }) => {
    const problems = problemsOfState(state, errors);
    if (problems.length) return { problems, dur: state.dur ?? null, texts: [], state };
    for (const at of [0.37, 0.71]) {
      const first = await frame(state.dur * at);
      await frame(state.dur * 0.05);
      if (first !== await frame(state.dur * at)) problems.push(`t=${(state.dur * at).toFixed(2)}s does not draw the same frame twice; render(t) must depend on t alone`);
    }
    const step = 0.25, shots = [];
    for (let t = 0; t <= state.dur + 1e-9; t += step) shots.push([t, await frame(t, "jpeg")]);
    let still = null;
    const report = (a, b) => { if (b - a >= 0.75) problems.push(`nothing moves from ${a.toFixed(2)} to ${b.toFixed(2)} s; a flow keeps moving until its last half second`); };
    for (let i = 1; i < shots.length; i++) {
      const same = shots[i][1] === shots[i - 1][1] && shots[i][0] <= state.dur - 0.5 + 1e-9;
      if (same && still === null) still = shots[i - 1][0];
      if (!same && still !== null) { report(still, shots[i - 1][0]); still = null; }
    }
    if (still !== null) report(still, state.dur - 0.5);
    if (shots[0][1] === shots.at(-1)[1]) problems.push("the first and the last frame are the same; the flow has to end in a finished state that differs from its start");
    const texts = await evaluate(cdp, tab, ({ step, w, h }) => {
      const seen = new Map();
      for (let t = 0; t <= window.DUR + 1e-9; t += step) {
        const visible = new Set();
        for (const b of window.TEXTS(t)) {
          const key = `${b.id}\u0000${b.text}`;
          visible.add(key);
          const s = seen.get(key) ?? { id: b.id, text: b.text, t0: t, run: 0, done: false, inside: b.x0 >= -0.5 && b.y0 >= -0.5 && b.x1 <= w + 0.5 && b.y1 <= h + 0.5 };
          if (!s.done) { s.run = Math.min(t + step, window.DUR) - s.t0; s.last = t; }
          seen.set(key, s);
        }
        for (const [key, s] of seen) if (!visible.has(key)) s.done = true;
      }
      return [...seen.values()].map((s) => ({ ...s, toEnd: !s.done }));
    }, { step: 0.1, w: state.w, h: state.h }, LIMITS.textsMs);
    if (texts.length === 0) problems.push("no text was registered with read(...), so reading time was not checked; a flow with no words still registers its labels");
    for (const s of texts) {
      const need = readNeed(s.text), stay = s.run + (s.toEnd ? hold : 0);
      if (!s.inside) problems.push(`text "${s.id}" runs outside the ${state.w}x${state.h} frame`);
      else if (stay < need - 0.05) problems.push(`text "${s.id}" stays ${stay.toFixed(1)} s, needs ${need.toFixed(1)} s to read; shorten it or show it earlier`);
    }
    return { problems, dur: state.dur, state, texts: texts.map((s) => ({ id: s.id, text: s.text, from: s.t0, stay: s.run + (s.toEnd ? hold : 0) })) };
  });
  result.problems.push(...briefProblems(dir));
  const report = { ok: result.problems.length === 0, problems: result.problems, duration: result.dur, format: result.state.format, width: result.state.w, height: result.state.h, hash: flowHash(dir), texts: result.texts };
  mkdirSync(join(dir, "out"), { recursive: true });
  writeFileSync(join(dir, "out", "check.json"), JSON.stringify(report, null, 2));
  return report;
}

export async function stillFlow(dir, at = null) {
  const out = join(dir, "out");
  mkdirSync(out, { recursive: true });
  return withFlow(dir, async ({ state, errors, frame }) => {
    const problems = problemsOfState(state, errors).filter((p) => !p.startsWith("duration"));
    if (problems.length) throw new Error(problems.join("\n"));
    const t = at === null ? state.poster : Number(at);
    if (!(t >= 0 && t <= state.dur)) throw new Error(`t=${at} is outside 0 to ${state.dur} s`);
    const file = join(out, at === null ? "poster.png" : `t${t.toFixed(2)}.png`);
    writeFileSync(file, Buffer.from(await frame(t), "base64"));
    return file;
  });
}

export async function sheetFlow(dir, count = 12) {
  const out = join(dir, "out");
  mkdirSync(out, { recursive: true });
  const file = join(out, "sheet.jpg");
  await withFlow(dir, async ({ cdp, tab, state, errors, frame }) => {
    const problems = problemsOfState(state, errors).filter((p) => !p.startsWith("duration"));
    if (problems.length) throw new Error(problems.join("\n"));
    const items = [];
    for (let i = 0; i < count; i++) {
      const t = (state.dur * i) / (count - 1);
      items.push({ label: `${t.toFixed(2)} s`, jpg: await frame(t, "jpeg") });
    }
    const loaded = cdp.once("Page.loadEventFired", tab, 20000);
    await cdp.send("Page.navigate", { url: "about:blank" }, tab);
    await loaded;
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 2400, height: 1200, deviceScaleFactor: 1, mobile: false }, tab);
    const size = await ask(cdp, tab, contactScript(), { items, columns: 4 });
    const { data } = await cdp.send("Page.captureScreenshot", {
      format: "jpeg", quality: 82, captureBeyondViewport: true, clip: { x: 0, y: 0, width: size.width, height: size.height, scale: 1 },
    }, tab);
    writeFileSync(file, Buffer.from(data, "base64"));
  });
  return file;
}

function run(ffmpeg, args) {
  const made = spawnSync(ffmpeg, ["-y", "-loglevel", "error", ...args], { encoding: "utf8" });
  if (made.status !== 0) throw new Error(`ffmpeg failed: ${(made.stderr || made.error?.message || "").trim().split("\n").at(-1)}`);
}

export async function renderFlow(dir, { fps = 30, hold = HOLD, gifWidth = null, gifFps = 15 } = {}) {
  const ffmpeg = findFfmpeg(), gst = ffmpeg ? null : findGst();
  if (!ffmpeg && !gst) throw new Error("no ffmpeg found; install it or set SHOWCASE_FFMPEG to its path");
  const check = existsSync(join(dir, "out", "check.json")) ? JSON.parse(readFileSync(join(dir, "out", "check.json"), "utf8")) : null;
  if (!check || !check.ok || check.hash !== flowHash(dir)) throw new Error("the flow has no passing check for its current files; run flow.mjs check <dir> first");
  const out = join(dir, "out");
  gifWidth ??= Math.min(960, check.width ?? W);
  const frames = mkdtempSync(join(tmpdir(), "flow-frames-"));
  try {
    const total = await withFlow(dir, async ({ state, frame }) => {
      const n = Math.round(state.dur * fps);
      for (let i = 0; i <= n; i++) writeFileSync(join(frames, `f${String(i).padStart(5, "0")}.png`), Buffer.from(await frame(Math.min(i / fps, state.dur)), "base64"));
      writeFileSync(join(out, "poster.png"), Buffer.from(await frame(state.poster), "base64"));
      return n;
    });
    if (gst) {
      const name = (i) => join(frames, `f${String(i).padStart(5, "0")}.png`), held = Math.round(hold * fps);
      for (let i = 1; i <= held; i++) copyFileSync(name(total), name(total + i));
      gstMp4(gst, frames, fps, total + held + 1, join(out, "flow.mp4"));
      writeFileSync(join(out, "texts.json"), JSON.stringify(check.texts.map((t) => t.text), null, 2));
      return ["poster.png", "flow.mp4"].map((f) => join(out, f));
    }
    const seq = ["-framerate", String(fps), "-i", join(frames, "f%05d.png")];
    run(ffmpeg, [...seq, "-vf", `tpad=stop_mode=clone:stop_duration=${hold}`, "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", join(out, "flow.mp4")]);
    const last = join(frames, `f${String(total).padStart(5, "0")}.png`);
    const palette = `fps=${gifFps},scale=${gifWidth}:-2:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`;
    run(ffmpeg, ["-loop", "1", "-framerate", String(fps), "-t", String(hold), "-i", last, ...seq, "-filter_complex", `[0:v][1:v]concat=n=2:v=1[c];[c]${palette}`, "-loop", "0", join(out, "flow.gif")]);
  } finally {
    rmSync(frames, { recursive: true, force: true });
  }
  writeFileSync(join(out, "texts.json"), JSON.stringify(check.texts.map((t) => t.text), null, 2));
  return ["poster.png", "flow.mp4", "flow.gif"].map((f) => join(out, f));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [mode, dirArg, extra, third] = process.argv.slice(2);
  const word = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : undefined; };
  const flag = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? Number(process.argv[i + 1]) : undefined; };
  const dir = dirArg && resolve(dirArg);
  const fail = (err) => { console.error(err.message); process.exitCode = 1; };
  if (mode === "themes") for (const t of themes()) console.log(`${t.slug}\t${t.category ?? ""}\t${t.ground}\t${(t.formats ?? ["wide"]).join(",")}\t${t.fits}`);
  else if (mode === "formats") for (const [k, f] of Object.entries(FORMATS)) console.log(`${k}\t${f.ratio}\t${f.width}x${f.height}\t${f.slot}`);
  else if (mode === "init" && dir && extra) {
    const format = third && !third.startsWith("--") ? third : "wide";
    try { console.log(initFlow(dir, extra, { format, ...(word("kind") ? { kind: word("kind") } : {}) })); } catch (err) { fail(err); }
  }
  else if (mode === "check" && dir) {
    checkFlow(dir).then((r) => {
      console.log(r.ok ? `OK\t${r.duration} s\t${r.texts.length} texts\t${r.format} ${r.width}x${r.height}` : "FAIL");
      for (const p of r.problems) console.log(`\t${p}`);
      process.exitCode = r.ok ? 0 : 1;
    }, fail);
  } else if (mode === "still" && dir) stillFlow(dir, extra && !extra.startsWith("--") ? extra : null).then((f) => console.log(f), fail);
  else if (mode === "sheet" && dir) sheetFlow(dir, Number(extra ?? 12)).then((f) => console.log(f), fail);
  else if (mode === "render" && dir) {
    const opts = Object.fromEntries([["fps", "fps"], ["hold", "hold"], ["gif-width", "gifWidth"], ["gif-fps", "gifFps"]].map(([k, name]) => [name, flag(k)]).filter(([, v]) => v !== undefined));
    renderFlow(dir, opts).then((files) => files.forEach((f) => console.log(f)), fail);
  } else {
    console.error("usage: flow.mjs themes\n       flow.mjs formats\n       flow.mjs init <dir> <theme> [format] [--kind flow|frame]\n       flow.mjs still <dir> [t]\n       flow.mjs sheet <dir> [frames]\n       flow.mjs check <dir>\n       flow.mjs render <dir> [--fps 30] [--hold 1.2] [--gif-width 960] [--gif-fps 15]");
    process.exitCode = 2;
  }
}
