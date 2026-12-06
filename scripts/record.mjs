import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { launch } from "./browser.mjs";
import { open, openTab } from "./capture.mjs";
import { directionProblems } from "./direction.mjs";
import { findFfmpeg, findGst } from "./flow.mjs";

// A clip of the real service doing its thing: the key visual of a point that is a motion
// (cards being shuffled, a result arriving), which no still shows.
// record: runs a storyboard shot's actions with motion left on (capture.mjs turns it off for stills)
//   and keeps Chrome's screencast frames with their timestamps in <run>/clips/<shot id>/.
// cut: joins parts of that recording, each at its own speed, into site/keyvisual/<name>.mp4 at 30 fps,
//   with <name>.jpg as its poster. The waiting between the moments is what gets sped up or left out.

const FPS = 30;
const pad = (i) => String(i).padStart(5, "0");

export async function record(run, id, { width = 1280, height = 720 } = {}) {
  const board = JSON.parse(readFileSync(join(run, "storyboard.json"), "utf8")), shot = (board.shots ?? []).find((s) => s.id === id);
  if (!shot) throw new Error(`no shot ${id} in storyboard.json`);
  if (!shot.url) throw new Error(`${id} has no url; only a shot of the live service can be recorded`);
  const out = join(run, "clips", id);
  rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  const { cdp, close } = await launch(undefined, ["--enable-gpu", "--ignore-gpu-blocklist"]);
  const frames = []; let t0 = null, failed = null;
  try {
    const tab = await openTab(cdp, 1);
    await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false }, tab);
    await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: shot.theme ?? "light" }] }, tab);
    cdp.listeners.push((m) => {
      if (m.method !== "Page.screencastFrame" || m.sessionId !== tab) return;
      cdp.send("Page.screencastFrameAck", { sessionId: m.params.sessionId }, tab).catch(() => {});
      t0 ??= m.params.metadata.timestamp;
      const file = `r${String(frames.length).padStart(6, "0")}.jpg`;
      writeFileSync(join(out, file), Buffer.from(m.params.data, "base64"));
      frames.push({ t: m.params.metadata.timestamp - t0, file });
    });
    await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: width, maxHeight: height, everyNthFrame: 1 }, tab);
    // A recording that stopped early still shows where it stopped, so the frames are kept either way.
    try { await open(cdp, tab, shot, board); } catch (err) { failed = err.message; }
    await new Promise((r) => setTimeout(r, 4000));
    await cdp.send("Page.stopScreencast", {}, tab);
  } finally { await close(); }
  writeFileSync(join(out, "frames.json"), JSON.stringify(frames));
  return { out, frames: frames.length, seconds: frames.at(-1)?.t ?? 0, failed };
}

// "29-32.5" or "32.5-42.5@3": from, to, and how many times faster that part plays.
export function parsePart(text) {
  const m = String(text).match(/^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)(?:@(\d+(?:\.\d+)?))?$/);
  if (!m) throw new Error(`a part is from-to or from-to@speed, in seconds: ${text}`);
  const [from, to, speed] = [Number(m[1]), Number(m[2]), Number(m[3] ?? 1)];
  if (to <= from || speed <= 0) throw new Error(`a part ends after it starts and plays forward: ${text}`);
  return { from, to, speed };
}

// The recorded frame shown at each output frame: the last one at or before that moment.
export function pick(frames, parts, fps = FPS) {
  const picked = [];
  for (const { from, to, speed } of parts) {
    for (let t = from, k = 0; t < to; t += speed / fps) {
      while (k + 1 < frames.length && frames[k + 1].t <= t) k++;
      picked.push(frames[k].file);
    }
  }
  return picked;
}

export function cut(run, id, name, parts, { poster = null, kbps = 1400 } = {}) {
  const unconfirmed = directionProblems(run);
  if (unconfirmed.length) throw new Error(unconfirmed.join("\n"));
  const dir = join(run, "clips", id);
  if (!existsSync(join(dir, "frames.json"))) throw new Error(`no recording of ${id}; run record.mjs record <run> ${id} first`);
  const ffmpeg = findFfmpeg(), gst = ffmpeg ? null : findGst();
  if (!ffmpeg && !gst) throw new Error("no encoder found; install ffmpeg (or set SHOWCASE_FFMPEG), or GStreamer with x264enc");
  const frames = JSON.parse(readFileSync(join(dir, "frames.json"), "utf8")), picked = pick(frames, parts.map(parsePart));
  const tmp = join(dir, "cut"), out = join(run, "site", "keyvisual");
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp); mkdirSync(out, { recursive: true });
  picked.forEach((file, i) => copyFileSync(join(dir, file), join(tmp, `f${pad(i)}.jpg`)));
  const video = join(out, `${name}.mp4`), seq = join(tmp, "f%05d.jpg");
  const made = ffmpeg
    ? spawnSync(ffmpeg, ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", seq, "-c:v", "libx264", "-preset", "slow", "-b:v", `${kbps}k`, "-pix_fmt", "yuv420p", "-movflags", "+faststart", video], { encoding: "utf8" })
    : spawnSync(gst, ["-q", "multifilesrc", `location=${seq}`, "index=0", `stop-index=${picked.length - 1}`, `caps=image/jpeg,framerate=${FPS}/1`,
      "!", "jpegdec", "!", "videoconvert", "!", "video/x-raw,format=I420", "!", "x264enc", `bitrate=${kbps}`, "speed-preset=slow",
      "!", "video/x-h264,profile=high", "!", "mp4mux", "faststart=true", "!", "filesink", `location=${video}`], { encoding: "utf8" });
  rmSync(tmp, { recursive: true, force: true });
  if (made.status !== 0 || !existsSync(video)) throw new Error(`the encoder failed: ${(made.stderr || made.error?.message || "").trim().split("\n").at(-1)}`);
  // The poster is the frame a viewer sees before the clip plays: the moment named, or the last one.
  const at = poster ?? frames.at(-1).t, still = frames.filter((f) => f.t <= at).at(-1) ?? frames[0];
  copyFileSync(join(dir, still.file), join(out, `${name}.jpg`));
  return { video, poster: join(out, `${name}.jpg`), frames: picked.length, seconds: picked.length / FPS };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [mode, runArg, id, ...rest] = process.argv.slice(2);
  const num = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? Number(process.argv[i + 1]) : undefined; };
  const usage = "usage: record.mjs record <run> <shot id> [--width 1280 --height 720]\n       record.mjs cut <run> <shot id> <name> <from-to[@speed]> ... [--poster seconds] [--kbps 1400]";
  try {
    if (mode === "record" && runArg && id) {
      const r = await record(resolve(runArg), id, { width: num("width") ?? 1280, height: num("height") ?? 720 });
      console.log(`${r.failed ? "FAIL" : "OK"}\t${r.frames} frames\t${r.seconds.toFixed(1)} s\t${r.out}`);
      if (r.failed) { console.log(`\t${r.failed}`); process.exitCode = 1; }
    } else if (mode === "cut" && runArg && id && rest.length >= 2) {
      const parts = rest.slice(1).filter((a, i, all) => !a.startsWith("--") && !(all[i - 1] ?? "").startsWith("--"));
      const r = cut(resolve(runArg), id, rest[0], parts, { poster: num("poster") ?? null, kbps: num("kbps") ?? 1400 });
      console.log(`OK\t${r.frames} frames\t${r.seconds.toFixed(1)} s\t${r.video}`);
    } else { console.error(usage); process.exitCode = 2; }
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
