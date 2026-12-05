import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { evaluate, findBrowser, launch, openTab } from "./capture.mjs";
import { contactScript } from "./explore.mjs";

const KIT = join(dirname(fileURLToPath(import.meta.url)), "..", "assets", "scene");
const MAX_DURATION = 60;

export function initScenes(run) {
  const dir = join(run, "scenes");
  mkdirSync(dir, { recursive: true });
  for (const name of ["kit.js", "kit.css"]) copyFileSync(join(KIT, name), join(dir, name));
  for (const name of ["theme.css", "native.css"]) if (!existsSync(join(dir, name))) writeFileSync(join(dir, name), "");
  return dir;
}

function sceneIds(run) {
  const dir = join(run, "scenes");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5)).sort();
}

function readScript() {
  return ({ step }) => {
    const need = (text) => {
      let cjk = 0, other = 0;
      for (const ch of text) {
        if (/\s/.test(ch)) continue;
        if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(ch)) cjk++; else other++;
      }
      return Math.max(1.5, cjk / 4.5 + other / 15 + 1.5);
    };
    const seen = new Map();
    for (let t = 0; t <= window.DUR + 1e-9; t += step) {
      const visible = new Set();
      for (const b of window.TEXTS(t)) {
        const key = `${b.id}\u0000${b.text}`;
        visible.add(key);
        const s = seen.get(key) ?? { id: b.id, text: b.text, t0: t, run: 0, done: false, inside: b.x0 >= 0 && b.y0 >= 0 && b.x1 <= 1440.5 && b.y1 <= 900.5 };
        if (!s.done) s.run = Math.min(t + step, window.DUR) - s.t0;
        seen.set(key, s);
      }
      for (const [key, s] of seen) if (!visible.has(key)) s.done = true;
    }
    return [...seen.values()].map((s) => ({ ...s, need: need(s.text) }));
  };
}

function ground(run) {
  const path = join(run, "style.json");
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")).theme?.ground ?? "light" : "light";
}

export function findFfmpeg() {
  const named = process.env.SHOWCASE_FFMPEG;
  if (named) return existsSync(named) ? named : null;
  return spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0 ? "ffmpeg" : null;
}

async function openScene(cdp, tab, run, id, t) {
  if (!existsSync(join(run, "scenes", `${id}.html`))) throw new Error(`no scene ${id} in scenes/`);
  const url = `${pathToFileURL(join(run, "scenes", `${id}.html`)).href}?t=${t}&theme=${ground(run)}`;
  const loaded = cdp.once("Page.loadEventFired", tab, 20000);
  await cdp.send("Page.navigate", { url }, tab);
  await loaded;
  const ready = await evaluate(cdp, tab, async () => {
    for (let i = 0; i < 100 && !window.READY; i++) await new Promise((r) => setTimeout(r, 100));
    return { ready: window.READY === true, dur: window.DUR, render: typeof window.render, texts: typeof window.TEXTS };
  }, null);
  return ready;
}

async function frame(cdp, tab, t, format = "png", scale = 1) {
  await evaluate(cdp, tab, async (time) => {
    const paint = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const root = document.documentElement;
    root.style.display = "none";
    await paint();
    window.render(time);
    root.style.display = "";
    await paint();
    return true;
  }, t);
  const clip = scale === 1 ? {} : { clip: { x: 0, y: 0, width: 1440, height: 900, scale } };
  const { data } = await cdp.send("Page.captureScreenshot", format === "png" ? { format, ...clip } : { format, quality: 70, ...clip }, tab);
  return data;
}

async function withBrowser(fn) {
  const browserPath = findBrowser();
  if (!browserPath) throw new Error("no Chrome or Edge found; set SHOWCASE_BROWSER");
  const { cdp, close } = await launch(browserPath);
  try {
    const tab = await openTab(cdp, 1);
    const errors = [];
    cdp.ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.sessionId === tab && msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails.exception?.description?.split("\n")[0] ?? msg.params.exceptionDetails.text);
    });
    await cdp.send("Runtime.enable", {}, tab);
    return await fn(cdp, tab, errors);
  } finally {
    await close();
  }
}

export async function checkScenes(run, only = null) {
  const ids = sceneIds(run).filter((id) => !only || only.includes(id));
  const problems = [];
  if (ids.length === 0) problems.push("no scenes in scenes/");
  else await withBrowser(async (cdp, tab, errors) => {
    for (const id of ids) {
      errors.length = 0;
      const state = await openScene(cdp, tab, run, id, 0);
      for (const e of errors) problems.push(`${id}: script error ${e}`);
      if (!state.ready || state.render !== "function" || state.texts !== "function") { problems.push(`${id}: page never set READY with render(t) and TEXTS(t); define it with Scene.define`); continue; }
      if (!(state.dur > 0 && state.dur <= MAX_DURATION)) { problems.push(`${id}: duration ${state.dur} is not between 0 and ${MAX_DURATION} s`); continue; }
      for (const at of [0.37, 0.71]) {
        const first = await frame(cdp, tab, state.dur * at);
        await frame(cdp, tab, state.dur * 0.05);
        const again = await frame(cdp, tab, state.dur * at);
        if (first !== again) problems.push(`${id}: t=${(state.dur * at).toFixed(2)}s does not draw the same frame twice; render(t) must depend on t alone`);
      }
      const texts = await evaluate(cdp, tab, readScript(), { step: 0.1 });
      if (texts.length === 0) problems.push(`${id}: no text marked data-read, so reading time was not checked`);
      for (const s of texts) {
        if (!s.inside) problems.push(`${id}: text "${s.id}" runs outside the 1440x900 frame`);
        else if (s.run < s.need - 0.05) problems.push(`${id}: text "${s.id}" stays ${s.run.toFixed(1)}s, needs ${s.need.toFixed(1)}s to read`);
      }
    }
  });
  return { gate: "G10", ok: problems.length === 0, problems };
}

export async function sheetScene(run, id, count = 12) {
  const out = join(run, "scenes", "review");
  mkdirSync(out, { recursive: true });
  const file = join(out, `${id}.jpg`);
  await withBrowser(async (cdp, tab) => {
    const state = await openScene(cdp, tab, run, id, 0);
    if (!state.ready) throw new Error(`${id}: scene never became READY`);
    const thumbs = [];
    for (let i = 0; i < count; i++) {
      const t = (state.dur * i) / (count - 1);
      thumbs.push({ label: `${t.toFixed(1)}s`, jpg: await frame(cdp, tab, t, "jpeg") });
    }
    await cdp.send("Page.navigate", { url: "about:blank" }, tab);
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 2160, height: 1200, deviceScaleFactor: 1, mobile: false }, tab);
    const size = await evaluate(cdp, tab, contactScript(), { items: thumbs, columns: 3 });
    const { data } = await cdp.send("Page.captureScreenshot", {
      format: "jpeg", quality: 75, captureBeyondViewport: true, clip: { x: 0, y: 0, width: size.width, height: size.height, scale: 1 },
    }, tab);
    writeFileSync(file, Buffer.from(data, "base64"));
  });
  return file;
}

function outDir(run) {
  const out = join(run, "scenes", "out");
  mkdirSync(out, { recursive: true });
  return out;
}

export async function stillScene(run, id, at = null) {
  const file = join(outDir(run), at === null ? `${id}.png` : `${id}@${at}.png`);
  await withBrowser(async (cdp, tab) => {
    const state = await openScene(cdp, tab, run, id, 0);
    if (!state.ready) throw new Error(`${id}: scene never became READY`);
    const t = at === null ? await evaluate(cdp, tab, () => window.POSTER, null) : Number(at);
    if (!(t >= 0 && t <= state.dur)) throw new Error(`${id}: t=${at} is outside 0 to ${state.dur} s`);
    writeFileSync(file, Buffer.from(await frame(cdp, tab, t, "png", 2), "base64"));
  });
  return file;
}

export async function gifScene(run, id, { fps = 12, width = 960, hold = 1.5, from = 0, to = null } = {}) {
  const ffmpeg = findFfmpeg();
  if (!ffmpeg) throw new Error("no ffmpeg found; install it or set SHOWCASE_FFMPEG to its path");
  const file = join(outDir(run), `${id}.gif`);
  const frames = mkdtempSync(join(tmpdir(), "showcase-gif-"));
  try {
    await withBrowser(async (cdp, tab) => {
      const state = await openScene(cdp, tab, run, id, 0);
      if (!state.ready) throw new Error(`${id}: scene never became READY`);
      const end = to === null ? state.dur : Number(to);
      if (!(from >= 0 && end > from && end <= state.dur)) throw new Error(`${id}: ${from} to ${end} s is not inside 0 to ${state.dur} s`);
      const moving = Math.round((end - from) * fps);
      const held = Math.round(hold * fps);
      const done = Buffer.from(await frame(cdp, tab, end), "base64");
      const put = (i, png) => writeFileSync(join(frames, `f${String(i).padStart(5, "0")}.png`), png);
      for (let i = 0; i < held; i++) put(i, done);
      for (let i = 0; i <= moving; i++) put(held + i, Buffer.from(await frame(cdp, tab, Math.min(from + i / fps, end)), "base64"));
    });
    const filter = `scale=${width}:-2:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`;
    const made = spawnSync(ffmpeg, ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", join(frames, "f%05d.png"), "-filter_complex", filter, "-loop", "0", file], { encoding: "utf8" });
    if (made.status !== 0) throw new Error(`ffmpeg failed: ${(made.stderr || made.error?.message || "").trim().split("\n").at(-1)}`);
  } finally {
    rmSync(frames, { recursive: true, force: true });
  }
  return file;
}

export async function boardScenes(run) {
  const out = join(run, "scenes", "review");
  mkdirSync(out, { recursive: true });
  const file = join(out, "_board.jpg");
  await withBrowser(async (cdp, tab) => {
    const thumbs = [];
    for (const id of sceneIds(run)) {
      const state = await openScene(cdp, tab, run, id, 0);
      if (!state.ready) throw new Error(`${id}: scene never became READY`);
      for (const at of [0.25, 0.6, 0.97]) {
        const t = state.dur * at;
        thumbs.push({ label: `${id}  ${t.toFixed(1)}s of ${state.dur}s`, jpg: await frame(cdp, tab, t, "jpeg") });
      }
    }
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 2160, height: 1200, deviceScaleFactor: 1, mobile: false }, tab);
    await cdp.send("Page.navigate", { url: "about:blank" }, tab);
    const size = await evaluate(cdp, tab, contactScript(), { items: thumbs, columns: 3 });
    const { data } = await cdp.send("Page.captureScreenshot", {
      format: "jpeg", quality: 80, captureBeyondViewport: true, clip: { x: 0, y: 0, width: size.width, height: size.height, scale: 1 },
    }, tab);
    writeFileSync(file, Buffer.from(data, "base64"));
  });
  return file;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [mode, runArg, id, count] = process.argv.slice(2);
  const flag = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? Number(process.argv[i + 1]) : undefined; };
  const run = runArg && resolve(runArg);
  const fail = (err) => { console.error(err.message); process.exitCode = 1; };
  if (mode === "init" && run) console.log(initScenes(run));
  else if (mode === "check" && run) {
    checkScenes(run, id ? id.split(",") : null).then((r) => {
      console.log(`${r.gate}\t${r.ok ? "OK" : "FAIL"}`);
      for (const p of r.problems) console.log(`\t${p}`);
      process.exitCode = r.ok ? 0 : 1;
    }, fail);
  } else if (mode === "board" && run) boardScenes(run).then((f) => console.log(f), fail);
  else if (mode === "still" && run && id) stillScene(run, id, count ?? null).then((f) => console.log(f), fail);
  else if (mode === "gif" && run && id) {
    const opts = Object.fromEntries(["fps", "width", "hold", "from", "to"].map((k) => [k, flag(k)]).filter(([, v]) => v !== undefined));
    gifScene(run, id, opts).then((f) => console.log(f), fail);
  } else if (mode === "sheet" && run && id) sheetScene(run, id, Number(count ?? 12)).then((f) => console.log(f), fail);
  else {
    console.error("usage: scene.mjs init <run>\n       scene.mjs check <run> [id,id]\n       scene.mjs sheet <run> <id> [frames]\n       scene.mjs board <run>\n       scene.mjs still <run> <id> [t]\n       scene.mjs gif <run> <id> [--fps 12] [--width 960] [--hold 1.5] [--from s] [--to s]");
    process.exitCode = 2;
  }
}
