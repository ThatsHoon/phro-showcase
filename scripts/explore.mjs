import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { evaluate, findBrowser, launch } from "./browser.mjs";
import { VIEWPORT, graphScript, open, openTab, prepare, press, waitReady } from "./capture.mjs";

const MIN_CHANGE = 0.002;

function listScript() {
  return ({ hide, limit }) => {
    const hidden = hide.length ? [...document.querySelectorAll(hide.join(","))] : [];
    const unique = (sel) => { try { return document.querySelectorAll(sel).length === 1; } catch { return false; } };
    const selectorOf = (el) => {
      const tag = el.tagName.toLowerCase();
      if (el.id && unique(`#${CSS.escape(el.id)}`)) return `#${CSS.escape(el.id)}`;
      for (const attr of ["data-id", "data-testid", "aria-label", "data-value", "href", "name", "title"]) {
        const v = el.getAttribute(attr);
        const sel = v && `${tag}[${attr}="${CSS.escape(v)}"]`;
        if (sel && unique(sel)) return sel;
      }
      const parts = [];
      for (let n = el; n && n !== document.body; n = n.parentElement) {
        parts.unshift(`${n.tagName.toLowerCase()}:nth-child(${[...n.parentElement.children].indexOf(n) + 1})`);
      }
      return `body > ${parts.join(" > ")}`;
    };
    const interactive = 'a[href],button,summary,input[type=checkbox],input[type=radio],[role=button],[role=tab],[role=link],[role=switch],[role=checkbox],[role=radio],[role=menuitem],[role=option],[onclick],[tabindex]:not([tabindex="-1"])';
    const pointer = (el) => getComputedStyle(el).cursor === "pointer";
    const picked = [...document.querySelectorAll("body *")].filter((el) => {
      if (hidden.some((h) => h.contains(el))) return false;
      if (el.closest("[disabled],[aria-disabled=true]")) return false;
      if (!(el.matches(interactive) || (pointer(el) && !(el.parentElement && pointer(el.parentElement))))) return false;
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      if (r.width < 6 || r.height < 6 || s.visibility === "hidden" || +s.opacity === 0) return false;
      const inView = r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
      if (inView) {
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (!hit || !(el.contains(hit) || hit.contains(el))) return false;
      }
      return true;
    });
    const same = (a, b) => Math.abs(a.left - b.left) < 3 && Math.abs(a.top - b.top) < 3 && Math.abs(a.width - b.width) < 3 && Math.abs(a.height - b.height) < 3;
    const kept = picked.filter((el) => !picked.some((p) => p !== el && p.contains(el) && same(p.getBoundingClientRect(), el.getBoundingClientRect())));
    const seen = new Set();
    const out = [];
    for (const el of kept) {
      const selector = selectorOf(el);
      if (seen.has(selector)) continue;
      seen.add(selector);
      const text = (el.getAttribute("aria-label") || el.innerText || el.textContent || el.getAttribute("title") || "").trim().replace(/\s+/g, " ").slice(0, 60);
      const href = el.closest("a[href]")?.href ?? null;
      out.push({ selector, text, tag: el.tagName.toLowerCase(), href });
      if (out.length >= limit) break;
    }
    return out;
  };
}

function diffScript() {
  return async ({ a, b }) => {
    const load = async (s) => createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob());
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const W = ia.width, H = ia.height;
    const pixels = (img) => {
      const c = new OffscreenCanvas(W, H);
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0);
      return g.getImageData(0, 0, W, H).data;
    };
    const da = pixels(ia), db = pixels(ib);
    const C = 40, cw = Math.ceil(W / C), ch = Math.ceil(H / C);
    const cells = new Uint32Array(cw * ch);
    let n = 0;
    for (let i = 0; i < da.length; i += 4) {
      if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 48) {
        n++;
        const p = i / 4;
        cells[(((p / W) | 0) / C | 0) * cw + ((p % W) / C | 0)]++;
      }
    }
    const hot = (k) => cells[k] > C * C * 0.02;
    const seen = new Uint8Array(cells.length);
    let best = null;
    for (let k = 0; k < cells.length; k++) {
      if (seen[k] || !hot(k)) continue;
      const stack = [k];
      seen[k] = 1;
      const comp = { size: 0, x0: cw, y0: ch, x1: -1, y1: -1 };
      while (stack.length) {
        const c = stack.pop(), x = c % cw, y = (c / cw) | 0;
        comp.size += cells[c];
        comp.x0 = Math.min(comp.x0, x); comp.x1 = Math.max(comp.x1, x);
        comp.y0 = Math.min(comp.y0, y); comp.y1 = Math.max(comp.y1, y);
        for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
          const nk = ny * cw + nx;
          if (nx >= 0 && ny >= 0 && nx < cw && ny < ch && !seen[nk] && hot(nk)) { seen[nk] = 1; stack.push(nk); }
        }
      }
      if (!best || comp.size > best.size) best = comp;
    }
    const pct = (v, of) => Math.round((Math.min(v, of) / of) * 1000) / 10;
    const box = best && { x: pct(best.x0 * C, W), y: pct(best.y0 * C, H), w: pct((best.x1 - best.x0 + 1) * C, W), h: pct((best.y1 - best.y0 + 1) * C, H) };
    return { change: n / (W * H), box };
  };
}

export function contactScript() {
  return async (arg) => {
    const items = Array.isArray(arg) ? arg : arg.items;
    const columns = Array.isArray(arg) ? 4 : arg.columns;
    document.body.style.cssText = "margin:0;background:#111;font:13px sans-serif;color:#eee";
    document.body.innerHTML = `<div style="display:grid;grid-template-columns:repeat(${columns},1fr);gap:8px;padding:8px">${items.map((it) =>
      `<figure style="margin:0"><img style="width:100%;display:block" src="data:image/jpeg;base64,${it.jpg}"><figcaption style="padding:4px 2px">${it.label.replace(/</g, "&lt;")}</figcaption></figure>`).join("")}</div>`;
    await Promise.all([...document.images].map((img) => img.decode()));
    return { width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight };
  };
}

const lines = (text) => new Set(text.split("\n").map((l) => l.trim()).filter(Boolean));

async function snap(cdp, session, format) {
  const { data } = await cdp.send("Page.captureScreenshot", format === "jpeg" ? { format, quality: 70 } : { format }, session);
  return data;
}

export async function exploreRun(dir, { name, url, ready = null, pre = [], limit = 60 }) {
  const board = existsSync(join(dir, "storyboard.json")) ? JSON.parse(readFileSync(join(dir, "storyboard.json"), "utf8")) : {};
  const hide = board.hide ?? [];
  const out = join(dir, "explore", name);
  mkdirSync(out, { recursive: true });
  const browserPath = findBrowser();
  if (!browserPath) throw new Error("no Chrome or Edge found; set SHOWCASE_BROWSER");
  const page = { url, ready, actions: pre };
  const result = { url, pre, viewport: { ...VIEWPORT, scale: 1 }, explored_at: new Date().toISOString(), effects: [], nav: [], quiet: [], failed: [] };
  const { cdp, close } = await launch(browserPath);
  try {
    const lab = await openTab(cdp, 1);
    const tab = await openTab(cdp, 1);
    await prepare(cdp, tab, { hide });
    await open(cdp, tab, page, board);
    const origin = await evaluate(cdp, tab, () => location.href, null);
    writeFileSync(join(out, "00-base.jpg"), Buffer.from(await snap(cdp, tab, "jpeg"), "base64"));
    const items = await evaluate(cdp, tab, listScript(), { hide, limit });
    const nodes = await evaluate(cdp, tab, graphScript(), null);
    items.push(...nodes.slice(0, Math.max(0, limit - items.length)).map((label) => ({ node: label, text: label, selector: null })));
    const thumbs = [{ label: "base", jpg: readFileSync(join(out, "00-base.jpg")).toString("base64") }];
    let dirty = false;
    for (const item of items) {
      const target = item.href && new URL(item.href);
      if (target && (target.origin !== new URL(origin).origin || target.pathname !== new URL(origin).pathname)) {
        result.nav.push({ text: item.text, selector: item.selector, to: item.href });
        continue;
      }
      try {
        if (dirty) await open(cdp, tab, page, board);
        dirty = false;
        if (item.node) await evaluate(cdp, tab, graphScript(), item.node);
        else await evaluate(cdp, tab, (sel) => document.querySelector(sel)?.scrollIntoView({ block: "center", inline: "center" }), item.selector);
        const before = await snap(cdp, tab, "png");
        const beforeText = await evaluate(cdp, tab, () => document.body.innerText, null);
        await press(cdp, tab, item.node ? { node: item.node } : item.selector);
        await waitReady(cdp, tab, board);
        const now = await evaluate(cdp, tab, () => ({ href: location.href, text: document.body.innerText }), null);
        if (new URL(now.href).pathname !== new URL(origin).pathname || new URL(now.href).origin !== new URL(origin).origin) {
          result.nav.push({ text: item.text, selector: item.selector, to: now.href });
          dirty = true;
          continue;
        }
        const after = await snap(cdp, tab, "png");
        const { change, box } = await evaluate(cdp, lab, diffScript(), { a: before, b: after });
        if (change < MIN_CHANGE) { result.quiet.push(item.text); continue; }
        dirty = true;
        const old = lines(beforeText);
        const newText = [...lines(now.text)].filter((l) => !old.has(l)).slice(0, 6).map((l) => l.slice(0, 80));
        const thumb = `${String(result.effects.length + 1).padStart(2, "0")}.jpg`;
        const jpg = await snap(cdp, tab, "jpeg");
        writeFileSync(join(out, thumb), Buffer.from(jpg, "base64"));
        thumbs.push({ label: `${thumb} ${item.text} (${(change * 100).toFixed(1)}%)`, jpg });
        result.effects.push({ selector: item.selector, ...(item.node ? { node: item.node } : {}), text: item.text, change: Math.round(change * 10000) / 10000, box, new_text: newText, thumb });
      } catch (err) {
        result.failed.push({ text: item.text, selector: item.selector, reason: err.message });
        dirty = true;
      }
    }
    result.effects.sort((a, b) => b.change - a.change);
    await cdp.send("Page.navigate", { url: "about:blank" }, tab);
    const size = await evaluate(cdp, tab, contactScript(), thumbs);
    const { data } = await cdp.send("Page.captureScreenshot", {
      format: "jpeg", quality: 75, captureBeyondViewport: true, clip: { x: 0, y: 0, width: size.width, height: size.height, scale: 1 },
    }, tab);
    writeFileSync(join(out, "contact.jpg"), Buffer.from(data, "base64"));
  } finally {
    await close();
  }
  writeFileSync(join(out, "candidates.json"), JSON.stringify(result, null, 2));
  return result;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const arg = (flag) => { const i = process.argv.indexOf(flag); return i > 0 ? process.argv[i + 1] : undefined; };
  const dir = resolve(process.argv[2] ?? ".");
  const opts = { name: arg("--name"), url: arg("--url"), ready: arg("--ready") ?? null, pre: JSON.parse(arg("--pre") ?? "[]"), limit: Number(arg("--limit") ?? 60) };
  if (!opts.name || !opts.url) {
    console.error("usage: explore.mjs <run> --name <name> --url <url> [--ready <selector>] [--pre <json actions>] [--limit <n>]");
    process.exitCode = 2;
  } else {
    exploreRun(dir, opts).then((r) => {
      for (const e of r.effects) console.log(`EFFECT\t${(e.change * 100).toFixed(1)}%\t${e.thumb}\t${e.text}\t${e.node ? `press_node ${e.node}` : e.selector}`);
      for (const n of r.nav) console.log(`NAV\t${n.text}\t${n.to}`);
      for (const f of r.failed) console.log(`FAIL\t${f.text}\t${f.reason}`);
      console.log(`QUIET\t${r.quiet.length}`);
    }, (err) => { console.error(err.message); process.exitCode = 1; });
  }
}
