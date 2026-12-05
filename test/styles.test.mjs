import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { applyStyle, contrast, motionOf, pickStyles, proofPage, rankStyles, textureOf, themeOf } from "../scripts/styles.mjs";

const style = (slug, over = {}) => ({
  slug, name: slug, category: "test", path: `styles/${slug}/STYLE.md`, summary: `${slug} look`,
  palette: ["#101018", "#f4f1e8", "#ff5a36"], ground: "dark", type: "geometric sans", motion: "snappy cuts", texture: "flat",
  energy: "lively", register: ["technical"], needs: [], ui_fit: "high", ui_fit_reason: "built for interface panels", demo: null, ...over,
});

const index = {
  count: 5,
  styles: [
    style("blueprint"),
    style("paper", { ground: "light", palette: ["#f6f1e4", "#1b1a17", "#b3261e"], register: ["editorial", "handmade"], energy: "calm", type: "old-style serif" }),
    style("orbit", { needs: ["satellite imagery"], register: ["documentary"] }),
    style("oil", { ui_fit: "low", register: ["handmade"], energy: "calm" }),
    style("ghost", { palette: ["charcoal", "bone"], register: ["technical"] }),
  ],
};

test("ranking puts the style that matches ground, register and energy first and says why", () => {
  const ranked = rankStyles(index.styles, { ground: "dark", register: ["technical"], energy: "lively", materials: [] });
  assert.equal(ranked.fit[0].slug, "blueprint");
  assert.ok(ranked.fit[0].why.some((w) => w.includes("ground")));
  assert.ok(ranked.fit.findIndex((s) => s.slug === "oil") > ranked.fit.findIndex((s) => s.slug === "blueprint"));
});

test("a style that needs material the target does not have is left out with the reason", () => {
  const ranked = rankStyles(index.styles, { ground: "dark", register: ["documentary"], energy: "lively", materials: [] });
  assert.ok(!ranked.fit.some((s) => s.slug === "orbit"));
  assert.match(ranked.out.find((s) => s.slug === "orbit").why, /satellite imagery/);
  const withMaterial = rankStyles(index.styles, { ground: "dark", register: ["documentary"], energy: "lively", materials: ["satellite imagery"] });
  assert.equal(withMaterial.fit[0].slug, "orbit");
});

test("a theme takes its ground from the palette and keeps text readable", () => {
  const dark = themeOf(index.styles[0]);
  assert.equal(dark.bg, "#101018");
  assert.equal(dark.accent, "#ff5a36");
  assert.ok(contrast(dark.ink, dark.bg) >= 7);
  const light = themeOf(index.styles[1]);
  assert.equal(light.bg, "#f6f1e4");
  assert.ok(contrast(light.ink, light.bg) >= 7);
  assert.match(light.font, /serif/);
  const worded = themeOf(index.styles[4]);
  assert.equal(worded.approx, true);
  assert.ok(contrast(worded.ink, worded.bg) >= 7);
  const accentsOnly = themeOf(style("keynote", { palette: ["near-black", "#b7f34a", "#8b7cff"], type: "neutral UI sans, monospace labels" }));
  assert.ok(contrast("#ffffff", accentsOnly.bg) >= 12, "a dark style with only accent hexes gets a dark ground");
  assert.equal(accentsOnly.accent, "#b7f34a");
  assert.match(accentsOnly.font, /Pretendard/);
  assert.equal(themeOf(style("amber", { palette: ["black", "amber phosphor"] })).accent, "#ffb000");
});

function run(brief) {
  const dir = mkdtempSync(join(tmpdir(), "styles-run-"));
  writeFileSync(join(dir, "case.json"), JSON.stringify({ title: "Acme", tagline: "보드", style: brief }));
  return dir;
}

test("pick writes a shortlist for the run and refuses a run with no style brief", () => {
  const dir = run({ ground: "light", register: ["editorial"], energy: "calm" });
  const picked = pickStyles(dir, { index, top: 2 });
  assert.equal(picked.fit.length, 2);
  assert.equal(picked.fit[0].slug, "paper");
  assert.deepEqual(JSON.parse(readFileSync(join(dir, "styles", "shortlist.json"), "utf8")).fit.map((s) => s.slug), picked.fit.map((s) => s.slug));
  assert.throws(() => pickStyles(run(undefined), { index }), /style/);
});

test("the proof page shows every shortlisted style in its own colours", () => {
  const dir = run({ ground: "dark", register: ["technical"], energy: "lively" });
  pickStyles(dir, { index, top: 3 });
  const html = readFileSync(proofPage(dir, { index }), "utf8");
  assert.ok(html.includes("blueprint"));
  assert.ok(html.includes("#ff5a36"));
  assert.ok(html.includes("Acme"));
});

test("apply writes the theme for scenes and records the choice", () => {
  const dir = run({ ground: "dark", register: ["technical"], energy: "lively" });
  mkdirSync(join(dir, "scenes"));
  applyStyle(dir, "blueprint", { index });
  const css = readFileSync(join(dir, "scenes", "theme.css"), "utf8");
  assert.match(css, /--bg:\s*#101018/);
  assert.match(css, /--accent:\s*#ff5a36/);
  assert.equal(JSON.parse(readFileSync(join(dir, "style.json"), "utf8")).slug, "blueprint");
  applyStyle(dir, "ghost", { index });
  assert.equal(JSON.parse(readFileSync(join(dir, "style.json"), "utf8")).theme.approx, true);
  assert.throws(() => applyStyle(dir, "nope", { index }), /no style/);
  assert.ok(existsSync(join(dir, "scenes", "theme.css")));
});

test("when screenshots are the subject, a style that cannot carry flat UI ranks below one that can", () => {
  const styles = [
    style("carrier", { ui_fit: "medium", register: [], energy: "calm", ground: "light" }),
    style("sculpture", { ui_fit: "low", register: ["technical"], energy: "lively", ground: "dark" }),
  ];
  const brief = { ground: "dark", register: ["technical"], energy: "lively", materials: [] };
  assert.equal(rankStyles(styles, { ...brief, subject: "screens" }).fit[0].slug, "carrier");
  assert.equal(rankStyles(styles, { ...brief, subject: "concept" }).fit[0].slug, "sculpture");
});

test("texture and motion presets come from the style's own words and ignore what it rules out", () => {
  assert.equal(textureOf(style("a", { texture: "paper tooth and fibres, light grain" })), "paper");
  assert.equal(textureOf(style("b", { texture: "flat opaque vector, no grain or blur" })), "flat");
  assert.equal(textureOf(style("c", { texture: "phosphor glow, scanlines" })), "scanlines");
  assert.equal(textureOf(style("d", { texture: "halftone dots on newsprint" })), "halftone");
  assert.equal(textureOf(style("e", { texture: "clean package layer, film grain" })), "grain");
  assert.equal(motionOf(style("a", { motion: "puppets on twos with camera slides on ones" })), "twos");
  assert.equal(motionOf(style("b", { motion: "pieces dropping with damped overshoot and squash" })), "spring");
  assert.equal(motionOf(style("c", { motion: "hard cuts on a half-beat grid, stamp slams" })), "cut");
  assert.equal(motionOf(style("d", { motion: "smooth glides across the table, held pauses" })), "glide");
  assert.equal(motionOf(style("e", { motion: "wiped labels" })), "ease");
});

test("apply carries the style's texture, motion and its full document into the run", () => {
  const dir = run({ ground: "dark", register: ["technical"], energy: "lively" });
  const library = mkdtempSync(join(tmpdir(), "styles-lib-"));
  mkdirSync(join(library, "blueprint"));
  writeFileSync(join(library, "blueprint", "STYLE.md"), "# Blueprint" + String.fromCharCode(10) + "## 8. Native moves");
  const idx = { ...index, styles: [style("blueprint", { texture: "drafting grid, light grain", motion: "hard cuts" })] };
  applyStyle(dir, "blueprint", { index: idx, library });
  const css = readFileSync(join(dir, "scenes", "theme.css"), "utf8");
  assert.match(css, /--motion:\s*cut/);
  assert.match(css, /\.stage::after/);
  const saved = JSON.parse(readFileSync(join(dir, "style.json"), "utf8"));
  assert.equal(saved.texture, "grid");
  assert.equal(saved.motion, "cut");
  assert.match(readFileSync(join(dir, "styles", "STYLE.md"), "utf8"), /Native moves/);
});

test("with a screenshot the proof shows the light page with the style's accent and font, not the style's ground", () => {
  const dir = run({ ground: "dark", register: ["technical"], energy: "lively" });
  pickStyles(dir, { index, top: 3 });
  const html = readFileSync(proofPage(dir, { index, shot: "../shots/hero.png" }), "utf8");
  assert.match(html, /<div class="frame page"/);
  assert.match(html, /\.frame\.page\{[^}]*background:#fbfaff/);
  assert.ok(html.includes("../shots/hero.png"));
});
