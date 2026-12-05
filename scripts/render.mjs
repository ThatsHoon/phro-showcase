import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { evaluate, findBrowser, launch } from "./browser.mjs";
import { openTab } from "./capture.mjs";

export const WIDTHS = [1440, 1024, 400];
export const THEMES = ["light", "dark"];

function inspectScript() {
  return async () => {
    const pause = (ms) => new Promise((r) => setTimeout(r, ms));
    await document.fonts.ready;
    for (const img of document.images) img.loading = "eager";
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
      scrollTo(0, y);
      await pause(60);
    }
    await Promise.all([...document.images].map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; setTimeout(r, 5000); }))));
    await Promise.all([...document.images].map((img) => img.decode().catch(() => null)));
    scrollTo(0, 0);
    await pause(200);
    const doc = document.documentElement;
    return {
      overflow: doc.scrollWidth - doc.clientWidth,
      height: doc.scrollHeight,
      broken: [...document.images].filter((img) => img.getClientRects().length > 0 && (!img.complete || img.naturalWidth === 0)).map((img) => img.getAttribute("src")),
    };
  };
}

export async function renderCheck(url, outDir) {
  const browserPath = findBrowser();
  if (!browserPath) throw new Error("no Chrome or Edge found; set SHOWCASE_BROWSER");
  mkdirSync(outDir, { recursive: true });
  const problems = [];
  const { cdp, close } = await launch(browserPath);
  try {
    const tab = await openTab(cdp, 1);
    const errors = [];
    cdp.ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.sessionId !== tab) return;
      if (msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails.exception?.description?.split("\n")[0] ?? msg.params.exceptionDetails.text);
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") errors.push(msg.params.args.map((a) => a.value ?? a.description).join(" "));
    });
    await cdp.send("Runtime.enable", {}, tab);
    for (const width of WIDTHS) {
      for (const theme of THEMES) {
        const label = `${width}-${theme}`;
        errors.length = 0;
        await cdp.send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 }, tab);
        await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] }, tab);
        const target = new URL(url);
        target.searchParams.set("theme", theme);
        const loaded = cdp.once("Page.loadEventFired", tab, 20000);
        await cdp.send("Page.navigate", { url: target.href }, tab);
        await loaded;
        const state = await evaluate(cdp, tab, inspectScript(), null);
        if (state.overflow > 1) problems.push(`${label}: horizontal overflow ${state.overflow}px`);
        for (const src of state.broken) problems.push(`${label}: image did not load ${src}`);
        for (const e of errors) problems.push(`${label}: script error ${e}`);
        const { data } = await cdp.send("Page.captureScreenshot", {
          format: "jpeg", quality: 60, captureBeyondViewport: true,
          clip: { x: 0, y: 0, width, height: Math.min(state.height, 16000), scale: 1 },
        }, tab);
        writeFileSync(join(outDir, `${label}.jpg`), Buffer.from(data, "base64"));
      }
    }
  } finally {
    await close();
  }
  return { gate: "G5", ok: problems.length === 0, problems };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [url, out] = process.argv.slice(2);
  if (!url || !out) {
    console.error("usage: render.mjs <site url> <out dir>");
    process.exitCode = 2;
  } else {
    renderCheck(url, resolve(out)).then((r) => {
      console.log(`${r.gate}\t${r.ok ? "OK" : "FAIL"}`);
      for (const p of r.problems) console.log(`\t${p}`);
      process.exitCode = r.ok ? 0 : 1;
    }, (err) => { console.error(err.message); process.exitCode = 1; });
  }
}
