import { copyFileSync, existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { evaluate, findBrowser, launch } from "./browser.mjs";

export const VIEWPORT = { width: 1440, height: 900, scale: 2 };
export const MOBILE = { width: 390, height: 844, scale: 3 };
const LOADING = ["불러오는 중", "Loading…", "Loading..."];

function readyScript() {
  return async ({ ready, timeout, loading }) => {
    const t0 = performance.now();
    const pause = (ms) => new Promise((r) => setTimeout(r, ms));
    const visible = (el) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
    };
    const inView = (el) => {
      const r = el.getBoundingClientRect();
      return visible(el) && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    };
    const blocker = () => {
      if (document.readyState !== "complete") return "document still loading";
      const text = document.body?.innerText ?? "";
      if (ready && typeof ready === "object") {
        if (!text.includes(ready.text)) return `ready text "${ready.text}" not on the page`;
      } else if (ready && !visible(document.querySelector(ready))) return `ready element ${ready} not visible`;
      const phrase = loading.find((p) => text.includes(p));
      if (phrase) return `loading text "${phrase}"`;
      const busy = [...document.querySelectorAll('[class*="skeleton" i],[class*="animate-pulse"],[aria-busy="true"]')].find(inView);
      if (busy) return `placeholder <${busy.tagName.toLowerCase()} class="${String(busy.className).slice(0, 60)}">`;
      const img = [...document.images].find((i) => !i.complete && inView(i));
      if (img) return `image not loaded ${img.currentSrc || img.src}`;
      return null;
    };
    let why = null;
    while (performance.now() - t0 < timeout) {
      why = blocker();
      if (!why) {
        await document.fonts.ready;
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        await pause(400);
        why = blocker();
        if (!why) return { ok: true, ms: Math.round(performance.now() - t0) };
      }
      await pause(100);
    }
    return { ok: false, ms: Math.round(performance.now() - t0), why };
  };
}

function actionScript() {
  return async (action) => {
    const el = (sel) => {
      const found = document.querySelector(sel);
      if (!found) throw new Error(`no element ${sel}`);
      return found;
    };
    if (action.click) {
      const target = el(action.click);
      target.scrollIntoView({ block: "center" });
      target.click();
    } else if (action.click_text) {
      const scope = action.within ? el(action.within) : document;
      const all = [...scope.querySelectorAll("button,a,[role=button],[role=radio],[role=tab]")];
      const label = (n) => n.textContent.trim();
      const target = all.find((n) => label(n) === action.click_text) ?? all.find((n) => label(n).startsWith(action.click_text)) ?? all.find((n) => label(n).includes(action.click_text));
      if (!target) throw new Error(`no clickable text ${action.click_text}`);
      target.scrollIntoView({ block: "center" });
      target.click();
    } else if (action.fill) {
      const [sel, value] = action.fill;
      const input = el(sel);
      const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value").set.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    } else if (action.focus) {
      el(action.focus).focus();
    } else if (action.scroll_to) {
      el(action.scroll_to).scrollIntoView({ block: "start" });
    } else if (action.scroll_text) {
      const hits = [...document.querySelectorAll("h1,h2,h3,h4,h5,[role=heading],summary,legend")].filter((n) => n.textContent.trim().startsWith(action.scroll_text));
      if (!hits.length) throw new Error(`no heading text ${action.scroll_text}`);
      scrollTo(0, hits[0].getBoundingClientRect().top + scrollY - (action.offset ?? 96));
    } else if (action.wait) {
      await new Promise((r) => setTimeout(r, action.wait));
    }
    return true;
  };
}

function styleScript(hide) {
  const css = `*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important;caret-color:transparent!important}${hide.length ? `${hide.join(",")}{display:none!important}` : ""}`;
  return `(() => { const add = () => { if (document.getElementById("__showcase_style")) return; const s = document.createElement("style"); s.id = "__showcase_style"; s.textContent = ${JSON.stringify(css)}; (document.head || document.documentElement).appendChild(s); }; if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", add); else add(); new MutationObserver(add).observe(document, { childList: true, subtree: true }); })();`;
}

export async function setViewport(cdp, session, name = "desktop", scale = null) {
  const mobile = name === "mobile";
  const size = mobile ? MOBILE : VIEWPORT;
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: size.width, height: size.height, deviceScaleFactor: scale ?? size.scale, mobile,
  }, session);
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: mobile }, session);
}

export async function openTab(cdp, scale = VIEWPORT.scale) {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  await cdp.send("Page.enable", {}, sessionId);
  await setViewport(cdp, sessionId, "desktop", scale);
  return sessionId;
}

export async function prepare(cdp, session, { theme = "light", hide = [] }) {
  await cdp.send("Emulation.setEmulatedMedia", {
    features: [
      { name: "prefers-color-scheme", value: theme },
      { name: "prefers-reduced-motion", value: "reduce" },
    ],
  }, session);
  const { identifier } = await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: styleScript(hide) }, session);
  return () => cdp.send("Page.removeScriptToEvaluateOnNewDocument", { identifier }, session);
}

export async function waitReady(cdp, session, board, ready = null, timeout = 20000) {
  const state = await evaluate(cdp, session, readyScript(), { ready, timeout, loading: board.loading ?? LOADING });
  if (!state.ok) throw new Error(`not ready after ${state.ms}ms: ${state.why}`);
  return state.ms;
}

export function graphScript() {
  return (label) => {
    const found = [];
    for (const el of document.querySelectorAll("div")) {
      const cy = el._cyreg?.cy;
      if (!cy) continue;
      const r = el.getBoundingClientRect();
      for (const node of Array.from(cy.nodes())) {
        if (node.isParent() || !node.visible()) continue;
        const name = String(node.data("label") ?? node.data("name") ?? node.id());
        if (label !== null && name !== label && node.id() !== label) continue;
        const p = node.renderedPosition();
        if (p.x < 0 || p.y < 0 || p.x > r.width || p.y > r.height) continue;
        found.push({ label: name, el, x: p.x, y: p.y });
      }
    }
    if (label === null) return found.map(({ label: name }) => name);
    const hit = found[0];
    if (!hit) return null;
    hit.el.scrollIntoView({ block: "center", inline: "center" });
    const r = hit.el.getBoundingClientRect();
    return { x: r.left + hit.x, y: r.top + hit.y };
  };
}

export async function press(cdp, session, target) {
  const point = typeof target === "string"
    ? await evaluate(cdp, session, (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      el.scrollIntoView({ block: "center", inline: "center" });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }, target)
    : await evaluate(cdp, session, graphScript(), target.node);
  if (!point) throw new Error(`no element ${typeof target === "string" ? target : `graph node ${target.node}`}`);
  const mouse = (type, extra = {}) => cdp.send("Input.dispatchMouseEvent", { type, ...point, button: "left", ...extra }, session);
  await mouse("mouseMoved", { button: "none" });
  await mouse("mousePressed", { clickCount: 1, buttons: 1 });
  await mouse("mouseReleased", { clickCount: 1 });
}

const NAMED_KEYS = {
  ArrowUp: ["ArrowUp", 38], ArrowDown: ["ArrowDown", 40], ArrowLeft: ["ArrowLeft", 37], ArrowRight: ["ArrowRight", 39],
  Enter: ["Enter", 13, "\r"], Escape: ["Escape", 27], Tab: ["Tab", 9], Backspace: ["Backspace", 8],
  Space: ["Space", 32, " "],
};

export function keyInfo(name) {
  if (NAMED_KEYS[name]) {
    const [code, vk, text] = NAMED_KEYS[name];
    return { key: name === "Space" ? " " : name, code, windowsVirtualKeyCode: vk, text };
  }
  if (/^[a-zA-Z0-9]$/.test(String(name))) {
    const up = name.toUpperCase();
    return { key: name, code: /\d/.test(name) ? `Digit${name}` : `Key${up}`, windowsVirtualKeyCode: up.charCodeAt(0), text: name };
  }
  throw new Error(`unknown key ${name}; use ${Object.keys(NAMED_KEYS).join(", ")}, a letter or a digit`);
}

// Holds a key the way a person does: keyDown, auto-repeat every 50ms, keyUp. Without `hold` or `until` it is a tap.
// `hold` holds for a fixed number of ms; `until` (a selector or { text }) holds until it shows and fails after `max` ms.
export async function pressKey(cdp, session, action) {
  const { text, ...base } = keyInfo(action.key);
  const down = (extra = {}) => cdp.send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", ...base, ...(text ? { text } : {}), ...extra }, session);
  const reached = () => evaluate(cdp, session, (until) => {
    if (typeof until === "object") return document.body.innerText.includes(until.text);
    const r = document.querySelector(until)?.getBoundingClientRect();
    return Boolean(r && r.width > 0 && r.height > 0);
  }, action.until);
  if (action.until && await reached()) return;
  const limit = action.until ? action.max ?? 10000 : action.hold ?? 0;
  await down();
  try {
    const t0 = Date.now();
    while (Date.now() - t0 < limit) {
      await new Promise((r) => setTimeout(r, 50));
      if (action.until && await reached()) return;
      await down({ autoRepeat: true });
    }
    if (action.until) throw new Error(`held ${action.key} for ${limit}ms but ${JSON.stringify(action.until)} never showed`);
  } finally {
    await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", ...base }, session);
  }
}

export async function open(cdp, session, shot, board) {
  const timeout = shot.timeout_ms ?? 20000;
  const loaded = cdp.once("Page.loadEventFired", session, timeout);
  const nav = await cdp.send("Page.navigate", { url: shot.url }, session);
  if (nav.errorText) throw new Error(`navigation: ${nav.errorText}`);
  await loaded;
  const readyMs = await waitReady(cdp, session, board, shot.ready ?? null, timeout);
  for (const action of shot.actions ?? []) {
    if (action.press) await press(cdp, session, action.press);
    else if (action.press_node) await press(cdp, session, { node: action.press_node });
    else if (action.key) await pressKey(cdp, session, action);
    else await evaluate(cdp, session, actionScript(), action);
    try {
      await waitReady(cdp, session, board, action.ready ?? null, timeout);
    } catch {
      throw new Error(`not ready after action ${JSON.stringify(action)}`);
    }
  }
  return readyMs;
}

async function shoot(cdp, session, shot, board) {
  const unprepare = await prepare(cdp, session, { theme: shot.theme, hide: [...(board.hide ?? []), ...(shot.hide ?? [])] });
  await setViewport(cdp, session, shot.viewport);
  try {
    const readyMs = await open(cdp, session, shot, board);
    const where = await evaluate(cdp, session, () => ({ host: location.host, href: location.href, text: document.body.innerText.slice(0, 2000) }), null);
    if (where.host !== new URL(shot.url).host) throw new Error(`landed on another host ${where.host}`);
    const params = { format: "png", fromSurface: true };
    if (shot.crop) {
      const rect = await evaluate(cdp, session, (sel) => {
        const r = document.querySelector(sel)?.getBoundingClientRect();
        return r && { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height };
      }, shot.crop);
      if (!rect) throw new Error(`no crop element ${shot.crop}`);
      params.clip = { ...rect, scale: 1 };
    }
    const { data } = await cdp.send("Page.captureScreenshot", params, session);
    const parts = [];
    for (const part of shot.parts ?? []) {
      const rect = await evaluate(cdp, session, async (sel) => {
        const node = document.querySelector(sel);
        if (!node) return null;
        node.scrollIntoView({ block: "center" });
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const r = node.getBoundingClientRect();
        return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height };
      }, part.crop);
      if (!rect || rect.width < 1 || rect.height < 1) throw new Error(`no part element ${part.crop}`);
      // `rect` narrows the part to a region of its element (x, y, w, h in 0..1), for a canvas or a panel with no inner element to name.
      if (part.rect) {
        const [fx, fy, fw, fh] = part.rect;
        Object.assign(rect, { x: rect.x + fx * rect.width, y: rect.y + fy * rect.height, width: fw * rect.width, height: fh * rect.height });
      }
      const shotPart = await cdp.send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: true, clip: { ...rect, scale: 1 } }, session);
      parts.push({ id: part.id, data: shotPart.data });
    }
    return { data, parts, readyMs, finalUrl: where.href, text: where.text };
  } finally {
    await unprepare();
  }
}

export async function captureRun(dir, { only = null } = {}) {
  const board = JSON.parse(readFileSync(join(dir, "storyboard.json"), "utf8"));
  const manifestPath = join(dir, "manifest.json");
  const previous = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")).shots ?? [] : [];
  const entries = new Map(previous.map((e) => [e.id, e]));
  const shots = (board.shots ?? []).filter((s) => !only || only.includes(s.id));
  const result = { ok: [], failed: [] };
  if (shots.length === 0) {
    result.failed.push({ id: "-", reason: "no shots to capture" });
    return result;
  }
  mkdirSync(join(dir, "shots"), { recursive: true });
  let browser = null;
  let sessionId = null;
  try {
    for (const shot of shots) {
      const file = `shots/${shot.id}.png`;
      try {
        const image = shot.flow ? `${shot.flow}/out/poster.png` : shot.image;
        if (image) {
          const source = join(dir, image);
          if (!existsSync(source)) throw new Error(shot.flow ? `no poster in ${shot.flow}/out; render the flow first` : `no image file ${image}`);
          copyFileSync(source, join(dir, file));
          entries.set(shot.id, { id: shot.id, file, image, captured_at: new Date().toISOString() });
          result.ok.push(shot.id);
          continue;
        }
        if (!browser) {
          const browserPath = findBrowser();
          if (!browserPath) throw new Error("no Chrome or Edge found; set SHOWCASE_BROWSER");
          browser = await launch(browserPath);
          sessionId = await openTab(browser.cdp);
        }
        const shotResult = await shoot(browser.cdp, sessionId, shot, board);
        writeFileSync(join(dir, file), Buffer.from(shotResult.data, "base64"));
        entries.set(shot.id, {
          id: shot.id, file, url: shot.url, final_url: shotResult.finalUrl,
          theme: shot.theme ?? "light", captured_at: new Date().toISOString(), ready_ms: shotResult.readyMs, text_sample: shotResult.text,
          ...(shotResult.parts.length ? { parts: shotResult.parts.map((p) => {
            const partFile = `shots/${shot.id}--${p.id}.png`;
            writeFileSync(join(dir, partFile), Buffer.from(p.data, "base64"));
            return { id: p.id, file: partFile };
          }) } : {}),
        });
        result.ok.push(shot.id);
      } catch (err) {
        result.failed.push({ id: shot.id, reason: err.message });
      }
    }
  } finally {
    if (browser) await browser.close();
  }
  const order = (board.shots ?? []).map((s) => s.id);
  const kept = [...entries.values()].filter((e) => order.includes(e.id)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  writeFileSync(manifestPath, JSON.stringify({ viewport: VIEWPORT, shots: kept }, null, 2));
  return result;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const dir = resolve(process.argv[2] ?? ".");
  const onlyArg = process.argv.indexOf("--only");
  const only = onlyArg > 0 ? process.argv[onlyArg + 1].split(",") : null;
  captureRun(dir, { only }).then((r) => {
    for (const id of r.ok) console.log(`OK\t${id}`);
    for (const f of r.failed) console.log(`FAIL\t${f.id}\t${f.reason}`);
    process.exitCode = r.failed.length || r.ok.length === 0 ? 1 : 0;
  }, (err) => { console.error(err.message); process.exitCode = 1; });
}
