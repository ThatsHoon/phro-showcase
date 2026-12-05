import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const INDEX = join(dirname(fileURLToPath(import.meta.url)), "..", "assets", "styles", "index.json");
const LIBRARY = join(dirname(fileURLToPath(import.meta.url)), "..", "assets", "styles", "library");
const ENERGY = ["calm", "measured", "lively", "intense"];
const FIT = { screens: { high: 5, medium: 3, low: -3 }, concept: { high: 2, medium: 1.5, low: 0 } };
const FONTS = {
  serif: '"Noto Serif KR", "Nanum Myeongjo", "Batang", Georgia, serif',
  mono: '"JetBrains Mono", "Cascadia Code", "D2Coding", Consolas, monospace',
  sans: '"Pretendard Variable", Pretendard, "Segoe UI", "Malgun Gothic", "Apple SD Gothic Neo", system-ui, sans-serif',
};

export function loadIndex(file = INDEX) {
  if (!existsSync(file)) throw new Error(`no style index at ${file}`);
  return JSON.parse(readFileSync(file, "utf8"));
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hexOf = (c) => `#${c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;
const mix = (a, b, p) => hexOf(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * p));
const luminance = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const chroma = (hex) => { const c = rgb(hex); return Math.max(...c) - Math.min(...c); };

export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function hexes(style) {
  return (style.palette ?? []).map((c) => String(c).trim().toLowerCase())
    .map((c) => (/^#[0-9a-f]{3}$/.test(c) ? `#${[...c.slice(1)].map((d) => d + d).join("")}` : c))
    .filter((c) => /^#[0-9a-f]{6}$/.test(c));
}

const WORDS = {
  vermilion: "#e34234", coral: "#ff6f61", red: "#d92b2b", orange: "#f2711c", amber: "#ffb000", gold: "#d4a017", ochre: "#c98a2b", yellow: "#f5c518",
  green: "#2e9e5b", cyan: "#19b5c8", sky: "#4aa8e8", cobalt: "#1f4fd8", blue: "#2f6fe4", indigo: "#3b3fa8", violet: "#7c4ddb", magenta: "#d6249f",
  pink: "#f06292", peach: "#f4a582", sepia: "#8a5a3c", brown: "#7a4e2d",
};
const GROUND = { dark: "#0d0e11", light: "#f4f2ec" };

function fontOf(type = "") {
  const words = String(type ?? "").toLowerCase();
  const at = (re) => { const m = re.exec(words); return m ? m.index : Infinity; };
  const first = [["sans", at(/sans|grotesque|grotesk|gothic/)], ["mono", at(/mono|typewriter|terminal/)], ["serif", at(/serif|roman|calligraph|brush|engrav|letterpress/)]]
    .sort((a, b) => a[1] - b[1])[0];
  return first[1] === Infinity ? FONTS.sans : FONTS[first[0]];
}

export function themeOf(style) {
  const colours = hexes(style);
  const words = (style.palette ?? []).join(" ").toLowerCase();
  const dark = style.ground === "dark" || (style.ground !== "light" && (colours.length ? luminance(colours[0]) < 0.3 : /black|dark|night/.test(words)));
  const grounds = colours.filter((c) => (dark ? luminance(c) < 0.08 : luminance(c) > 0.7));
  const stated = grounds.sort((a, b) => (dark ? luminance(a) - luminance(b) : luminance(b) - luminance(a)))[0];
  const bg = stated ?? GROUND[dark ? "dark" : "light"];
  const best = colours.filter((c) => c !== bg).sort((a, b) => contrast(b, bg) - contrast(a, bg))[0];
  const ink = best && contrast(best, bg) >= 7 && chroma(best) < 60 ? best : (dark ? "#f5f4f0" : "#121214");
  const statedAccent = colours.find((c) => c !== bg && c !== ink && contrast(c, bg) >= 3 && chroma(c) >= 60);
  const word = Object.keys(WORDS).map((w) => [w, words.indexOf(w)]).filter(([, at]) => at >= 0).sort((a, b) => a[1] - b[1])[0];
  const accent = statedAccent ?? (word ? WORDS[word[0]] : ink);
  return {
    ground: dark ? "dark" : "light", approx: !stated || !statedAccent, bg, "bg-2": mix(bg, ink, dark ? 0.07 : 0.04), ink, muted: mix(ink, bg, 0.42), line: mix(bg, ink, 0.16),
    accent, "accent-soft": mix(bg, accent, 0.2), font: fontOf(style.type),
  };
}

const stated = (text) => String(text ?? "").toLowerCase().replace(/\b(no|without|never)\b[^,;.]*/g, "");
const first = (text, table, fallback) => (table.find(([, re]) => re.test(text)) ?? [fallback])[0];

const TEXTURES = [
  ["scanlines", /scanline|crt|phosphor|raster lines|interlace/],
  ["halftone", /halftone|ben-day|dot screen|newsprint/],
  ["grid", /drafting grid|graph paper|blueprint|grid pattern|grid lines/],
  ["paper", /paper|tooth|fibre|fiber|parchment|canvas|cardboard|mottl|riso/],
  ["grain", /grain|noise|speckle|dust/],
  ["glow", /glow|bloom|neon|haze/],
];
const MOTIONS = [
  ["twos", /on twos|12 times a second|12 fps|stop-motion|stop motion|stepped|replaced \d+ times/],
  ["spring", /overshoot|spring|bounce|squash|elastic/],
  ["cut", /hard cut|cuts|slam|snap|stamp|stopping dead/],
  ["glide", /smooth|glide|drift|slow|float|ease/],
];

export const textureOf = (style) => first(stated(style.texture), TEXTURES, "flat");
export const motionOf = (style) => first(stated(style.motion), MOTIONS, "ease");

const noise = (freq, alpha) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='2' seed='7' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 ${alpha} 0'/></filter><rect width='240' height='240' filter='url(%23n)'/></svg>`).replace(/%2523/g, "%23")}")`;

const OVERLAYS = {
  flat: null,
  grain: `background-image: ${noise(0.9, 0.55)}; mix-blend-mode: overlay; opacity: .5;`,
  paper: `background-image: ${noise(0.035, 0.5)}, ${noise(0.8, 0.4)}; mix-blend-mode: soft-light; opacity: .7;`,
  halftone: `background-image: radial-gradient(circle at 50% 50%, color-mix(in oklab, var(--ink) 34%, transparent) 0 1.1px, transparent 1.6px); background-size: 7px 7px; opacity: .35;`,
  scanlines: `background-image: repeating-linear-gradient(to bottom, rgba(0,0,0,.28) 0 1px, transparent 1px 3px), radial-gradient(120% 90% at 50% 50%, transparent 60%, rgba(0,0,0,.45)); `,
  grid: `background-image: linear-gradient(color-mix(in oklab, var(--ink) 9%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in oklab, var(--ink) 9%, transparent) 1px, transparent 1px); background-size: 36px 36px;`,
  glow: `background-image: radial-gradient(70% 60% at 50% 42%, color-mix(in oklab, var(--accent) 16%, transparent), transparent 70%); mix-blend-mode: screen;`,
};

export function textureCss(texture) {
  const body = OVERLAYS[texture];
  return body ? `.stage::after { content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 50; ${body} }\n` : "";
}

export function rankStyles(styles, brief) {
  const have = (brief.materials ?? []).map((m) => m.toLowerCase());
  const want = brief.register ?? [];
  const fit = [];
  const out = [];
  for (const style of styles) {
    const missing = (style.needs ?? []).filter((n) => !have.includes(String(n).toLowerCase()));
    if (missing.length) { out.push({ slug: style.slug, name: style.name, why: `needs ${missing.join(", ")}` }); continue; }
    const why = [];
    let score = (FIT[brief.subject] ?? FIT.concept)[style.ui_fit] ?? 0;
    why.push(`ui_fit ${style.ui_fit}${style.ui_fit_reason ? ` (${style.ui_fit_reason})` : ""}`);
    if (style.ground === brief.ground) { score += 2; why.push(`ground ${style.ground} matches`); }
    else if (style.ground === "mixed") { score += 1; why.push("ground mixed"); }
    const shared = (style.register ?? []).filter((r) => want.includes(r));
    if (shared.length) { score += Math.min(3, shared.length * 1.5); why.push(`register ${shared.join(", ")}`); }
    const gap = Math.abs(ENERGY.indexOf(style.energy) - ENERGY.indexOf(brief.energy));
    if (ENERGY.includes(style.energy) && ENERGY.includes(brief.energy) && gap <= 1) { score += gap === 0 ? 1 : 0.5; why.push(`energy ${style.energy}`); }
    if ((style.needs ?? []).length) { score += 1; why.push(`uses ${style.needs.join(", ")}`); }
    fit.push({ slug: style.slug, name: style.name, category: style.category, score: Math.round(score * 10) / 10, why });
  }
  fit.sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug));
  return { fit, out };
}

function readCase(run) {
  const data = JSON.parse(readFileSync(join(run, "case.json"), "utf8"));
  const brief = data.style;
  if (!brief?.ground || !Array.isArray(brief.register) || !brief.energy) {
    throw new Error('case.json needs "style": { "subject": "screens|concept", "ground": "light|dark", "register": [...], "energy": "calm|measured|lively|intense", "materials": [] }');
  }
  return { data, brief };
}

export function pickStyles(run, { index = loadIndex(), top = 6 } = {}) {
  const { brief } = readCase(run);
  const ranked = rankStyles(index.styles, brief);
  const result = { brief, considered: index.styles.length, fit: ranked.fit.slice(0, top), next: ranked.fit.slice(top, top + 6).map((s) => s.slug), out: ranked.out };
  mkdirSync(join(run, "styles"), { recursive: true });
  writeFileSync(join(run, "styles", "shortlist.json"), JSON.stringify(result, null, 2));
  return result;
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function proofPage(run, { index = loadIndex(), shot = null } = {}) {
  const { data } = readCase(run);
  const shortlist = JSON.parse(readFileSync(join(run, "styles", "shortlist.json"), "utf8"));
  const bySlug = new Map(index.styles.map((s) => [s.slug, s]));
  const cards = shortlist.fit.map((entry, i) => {
    const style = bySlug.get(entry.slug);
    const t = themeOf(style);
    const vars = Object.entries(t).filter(([k]) => k !== "ground" && k !== "approx").map(([k, v]) => `--${k}:${v}`).join(";");
    return `<section class="proof" style="${esc(vars)}">
  <header><span class="rank">${i + 1}</span><b>${esc(style.name)}</b><code>${esc(entry.slug)}</code><i>score ${entry.score}</i></header>
  <div class="frame${shot ? " page" : ""}">
    <p class="eyebrow">${esc(style.category)}</p>
    <h3>${esc(data.title)}</h3>
    <p class="sub">${esc(data.tagline)}</p>
    <div class="row"><span class="chip">${esc(style.energy ?? "")}</span><span class="chip plain">${esc(style.type ?? "")}</span></div>
    ${shot ? `<img src="${esc(shot)}" alt="">` : `<div class="card"><b>${esc(style.motion ?? "")}</b><span>${esc(style.texture ?? "")}</span></div>`}
  </div>
  <footer>${t.bg} · ${t.ink} · ${t.accent}${t.approx ? " · colours approximated from the style's colour words" : ""}<br>${esc(entry.why.join(" · "))}</footer>
</section>`;
  }).join("\n");
  const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><title>${esc(data.title)} style proof</title>
<style>
body{margin:0;padding:28px;background:#77777c;font:15px/1.4 "Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif;display:grid;grid-template-columns:repeat(3,1fr);gap:22px}
.proof{background:#1c1c20;color:#eee;border-radius:14px;overflow:hidden}
.proof header{display:flex;gap:10px;align-items:baseline;padding:12px 16px}
.proof header code{opacity:.6}.proof header i{margin-left:auto;opacity:.7;font-style:normal}
.rank{font-weight:800}
.frame{aspect-ratio:16/10;background:var(--bg);color:var(--ink);font-family:var(--font);padding:7% 7% 0;overflow:hidden;position:relative}
.frame .eyebrow{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--accent);margin:0;font-weight:700}
.frame h3{font-size:40px;line-height:1.05;letter-spacing:-.03em;margin:10px 0 0;font-weight:800}
.frame .sub{color:var(--muted);font-size:17px;margin:10px 0 0}
.row{display:flex;gap:8px;margin-top:16px}
.chip{background:var(--accent-soft);color:var(--accent);border-radius:99px;padding:6px 12px;font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:60%}
.chip.plain{background:var(--bg-2);color:var(--muted);border:1px solid var(--line)}
.frame img{display:block;width:100%;margin-top:22px;border-radius:10px 10px 0 0;border:1px solid var(--line);box-shadow:0 20px 50px -20px rgba(0,0,0,.5)}
.card{margin-top:22px;background:var(--bg-2);border:1px solid var(--line);border-radius:12px;padding:16px;display:grid;gap:4px}
.card span{color:var(--muted)}
.frame.page{background:#fbfaff;color:#16141f;text-align:center;background-image:radial-gradient(55% 46% at 10% 90%,color-mix(in oklab,var(--accent) 30%,transparent),transparent 70%),radial-gradient(60% 50% at 90% 90%,color-mix(in oklch,var(--accent),#ff6fae 60%) 0%,transparent 70%)}
.frame.page .eyebrow{color:color-mix(in oklab,var(--accent) 58%,#16141f)}
.frame.page .sub{color:#5e5a6b}
.frame.page .row{justify-content:center}
.frame.page .chip{background:var(--accent);color:#111}
.frame.page .chip.plain{background:#fff;color:#16141f;border-color:rgba(22,20,31,.08)}
.frame.page img{border:6px solid #14121c;border-bottom:0;border-radius:14px 14px 0 0}
.proof footer{padding:10px 16px 14px;font-size:12px;opacity:.75}
</style>
${cards}
</html>`;
  const file = join(run, "styles", "proof.html");
  writeFileSync(file, html);
  return file;
}

export function applyStyle(run, slug, { index = loadIndex(), library = LIBRARY } = {}) {
  const style = index.styles.find((s) => s.slug === slug);
  if (!style) throw new Error(`no style ${slug} in the index`);
  const theme = themeOf(style);
  const vars = Object.entries(theme).filter(([k]) => k !== "ground" && k !== "approx").map(([k, v]) => `  --${k}: ${v};`).join("\n");
  mkdirSync(join(run, "scenes"), { recursive: true });
  const texture = textureOf(style);
  const motion = motionOf(style);
  writeFileSync(join(run, "scenes", "theme.css"), `:root, html[data-theme="dark"], html[data-theme="light"] {\n${vars}\n  --motion: ${motion};\n}\n${textureCss(texture)}`);
  const doc = join(library, slug, "STYLE.md");
  if (existsSync(doc)) {
    mkdirSync(join(run, "styles"), { recursive: true });
    copyFileSync(doc, join(run, "styles", "STYLE.md"));
  }
  writeFileSync(join(run, "style.json"), JSON.stringify({ slug, name: style.name, source: style.path, texture, motion, theme }, null, 2));
  return theme;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [mode, runArg, ...rest] = process.argv.slice(2);
  const run = runArg && resolve(runArg);
  const flag = (name) => { const i = rest.indexOf(`--${name}`); return i >= 0 ? rest[i + 1] : null; };
  try {
    if (mode === "pick" && run) {
      const r = pickStyles(run, { top: Number(flag("top") ?? 6) });
      console.log(`considered ${r.considered}, left out ${r.out.length}`);
      for (const s of r.fit) console.log(`${s.score}\t${s.slug}\t${s.name}\t${s.why.join("; ")}`);
      console.log(`next\t${r.next.join(", ")}`);
    } else if (mode === "proof" && run) console.log(proofPage(run, { shot: flag("shot") }));
    else if (mode === "apply" && run && rest[0]) console.log(JSON.stringify(applyStyle(run, rest[0])));
    else if (mode === "list") {
      const index = loadIndex();
      for (const s of index.styles) console.log(`${s.slug}\t${s.category}\t${s.ground}\t${s.ui_fit}\t${s.name}`);
    } else {
      console.error("usage: styles.mjs list\n       styles.mjs pick <run> [--top 6]\n       styles.mjs proof <run> [--shot <image path relative to styles/>]\n       styles.mjs apply <run> <slug>");
      process.exitCode = 2;
    }
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
