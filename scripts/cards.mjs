import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { evaluate, findBrowser, launch } from "./browser.mjs";
import { openTab } from "./capture.mjs";
import { contrast } from "./styles.mjs";

export const RATIOS = {
  wide: { width: 1600, height: 900 },
  square: { width: 1080, height: 1080 },
  tall: { width: 1080, height: 1350 },
};

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function focus(shot) {
  const a = (shot.annotations ?? [])[0];
  if (!a) return "0% 0%";
  const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));
  return `${clamp(a.x + a.w / 2)}% ${clamp(a.y + a.h / 2)}%`;
}

export function cardHtml(caseData, shot, image, ratio, theme) {
  const { width, height } = RATIOS[ratio];
  const t = theme ?? { bg: "#0f1013", "bg-2": "#191a1f", ink: "#f2f1ec", muted: "#9a9993", line: "#2c2d33", accent: caseData.accent ?? "#8b7cff", font: '"Pretendard Variable", Pretendard, "Segoe UI", "Malgun Gothic", sans-serif' };
  const row = ratio === "wide";
  const onAccent = contrast("#111111", t.accent) >= contrast("#ffffff", t.accent) ? "#111" : "#fff";
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>
* { box-sizing: border-box; margin: 0; }
html, body { width: ${width}px; height: ${height}px; overflow: hidden; }
body { background: ${t.bg}; color: ${t.ink}; font-family: ${t.font}; display: flex; flex-direction: ${row ? "row" : "column"}; padding: ${row ? "72px 0 72px 80px" : "80px 72px 0"}; gap: ${row ? 56 : 48}px; }
.txt { flex: none; width: ${row ? "520px" : "auto"}; display: flex; flex-direction: column; justify-content: ${row ? "center" : "flex-start"}; }
.tag { align-self: flex-start; font-size: 22px; font-weight: 700; letter-spacing: .04em; padding: 8px 16px; border-radius: 99px; background: ${t.accent}; color: ${onAccent}; }
h1 { font-size: ${row ? 68 : 76}px; line-height: 1.16; letter-spacing: -0.03em; font-weight: 800; margin-top: 28px; word-break: keep-all; }
p { font-size: 28px; line-height: 1.5; color: ${t.muted}; margin-top: 22px; word-break: keep-all; }
.shot { flex: 1; min-width: 0; min-height: 0; border: 1px solid ${t.line}; border-radius: ${row ? "20px 0 0 20px" : "20px 20px 0 0"}; overflow: hidden; background: ${t["bg-2"]}; box-shadow: 0 30px 80px rgba(0,0,0,.45); ${row ? "border-right: 0;" : "border-bottom: 0;"} }
.shot img { width: 100%; height: 100%; object-fit: cover; object-position: ${focus(shot)}; display: block; }
</style></head><body>
<div class="txt"><span class="tag">${esc(caseData.title)}</span><h1>${esc(shot.caption)}</h1>${shot.body && ratio !== "square" ? `<p>${esc(shot.body)}</p>` : ""}</div>
<div class="shot"><img src="${esc(image)}" alt=""></div>
</body></html>`;
}

export async function makeCards(dir, { only = null, ratios = Object.keys(RATIOS) } = {}) {
  const caseData = JSON.parse(readFileSync(join(dir, "case.json"), "utf8"));
  const board = JSON.parse(readFileSync(join(dir, "storyboard.json"), "utf8"));
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  const stylePath = join(dir, "style.json");
  const theme = existsSync(stylePath) ? JSON.parse(readFileSync(stylePath, "utf8")).theme : null;
  const out = join(dir, "site", "cards");
  mkdirSync(out, { recursive: true });
  const shots = board.shots.filter((s) => (s.section === "hero" || s.section === "workflow") && s.viewport !== "mobile" && (!only || only.includes(s.id)));
  const { cdp, close } = await launch(findBrowser());
  const made = [];
  try {
    const tab = await openTab(cdp, 1);
    for (const shot of shots) {
      const entry = manifest.shots.find((e) => e.id === shot.id);
      if (!entry) throw new Error(`${shot.id}: not captured`);
      for (const ratio of ratios) {
        const { width, height } = RATIOS[ratio];
        const page = join(out, `${shot.id}-${ratio}.html`);
        writeFileSync(page, cardHtml(caseData, shot, pathToFileURL(resolve(dir, entry.file)).href, ratio, theme));
        await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false }, tab);
        const loaded = cdp.once("Page.loadEventFired", tab, 30000);
        await cdp.send("Page.navigate", { url: pathToFileURL(page).href }, tab);
        await loaded;
        await evaluate(cdp, tab, async () => {
          await document.fonts.ready;
          await Promise.all([...document.images].map((i) => i.decode().catch(() => null)));
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          return true;
        });
        const { data } = await cdp.send("Page.captureScreenshot", { format: "png" }, tab);
        const file = join(out, `${shot.id}-${ratio}.png`);
        writeFileSync(file, Buffer.from(data, "base64"));
        made.push(file);
      }
    }
  } finally {
    await close();
  }
  return made;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [dir, ...rest] = process.argv.slice(2);
  if (!dir) {
    console.error("usage: cards.mjs <run> [--only id,id] [--ratios wide,square,tall]");
    process.exit(2);
  }
  const arg = (name) => (rest.includes(name) ? rest[rest.indexOf(name) + 1].split(",") : undefined);
  const made = await makeCards(resolve(dir), { only: arg("--only") ?? null, ratios: arg("--ratios") });
  for (const file of made) console.log(file);
}
