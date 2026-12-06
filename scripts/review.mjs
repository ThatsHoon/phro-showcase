import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const read = (dir, name) => (existsSync(join(dir, name)) ? JSON.parse(readFileSync(join(dir, name), "utf8")) : {});
const digest = (hash) => hash.digest("hex").slice(0, 16);

export function lookOf(dir) {
  const entries = new Map((read(dir, "manifest.json").shots ?? []).map((s) => [s.id, s]));
  const hash = createHash("sha256");
  const items = [];
  for (const shot of read(dir, "storyboard.json").shots ?? []) {
    const entry = entries.get(shot.id);
    const image = entry?.file ?? null;
    // A shot with parts is shown on the page as those parts, not as the full screen, so they are what gets looked at.
    const wanted = new Set((shot.parts ?? []).map((p) => p.id));
    const parts = (entry?.parts ?? []).filter((p) => wanted.has(p.id)).map((p) => p.file);
    const sheet = shot.flow && existsSync(join(dir, shot.flow, "out", "sheet.jpg")) ? `${shot.flow}/out/sheet.jpg` : null;
    hash.update(shot.id).update("\0");
    for (const file of [image, ...parts]) {
      if (file && existsSync(join(dir, file))) hash.update(readFileSync(join(dir, file)));
      hash.update("\0");
    }
    items.push({ id: shot.id, claim: shot.claim ?? "", caption: shot.caption ?? "", image, parts, sheet });
  }
  return { items, hash: digest(hash) };
}

export function evidenceOf(dir) {
  const repo = join(dir, "repo");
  const hash = createHash("sha256");
  const items = [];
  if (!existsSync(repo)) return { items, hash: digest(hash) };
  for (const shot of read(dir, "storyboard.json").shots ?? []) {
    if (!(shot.evidence ?? []).length) continue;
    const cites = shot.evidence.map((cite) => {
      const m = String(cite).match(/^(.+):(\d+)$/);
      const path = m && join(repo, m[1]);
      const text = path && existsSync(path) ? (readFileSync(path, "utf8").split(/\r?\n/)[Number(m[2]) - 1] ?? "").trim() : "";
      return { cite: String(cite), text };
    });
    const item = { id: shot.id, claim: shot.claim ?? "", cites };
    hash.update(JSON.stringify(item)).update("\0");
    items.push(item);
  }
  return { items, hash: digest(hash) };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [kind, target] = process.argv.slice(2);
  const dir = target && resolve(target);
  if (!dir || !["look", "evidence"].includes(kind)) {
    console.error("usage: review.mjs look|evidence <run>");
    process.exit(2);
  }
  if (kind === "look") {
    const { items, hash } = lookOf(dir);
    const rows = items.map((i) => `## ${i.id}\n\n- claim: ${i.claim}\n- caption: ${i.caption}\n${i.parts.length ? `- parts, shown together in one frame in place of the full screen: ${i.parts.map((f) => join(dir, f)).join(", ")}` : `- image: ${i.image ? join(dir, i.image) : "none"}`}${i.sheet ? `\n- frames in order: ${join(dir, i.sheet)}` : ""}`);
    writeFileSync(join(dir, "look.md"), `# Shots\n\n${rows.join("\n\n")}\n`);
    console.log(`${join(dir, "look.md")}\t${items.length} shots\thash ${hash}`);
  } else {
    const { items, hash } = evidenceOf(dir);
    const rows = items.map((i) => `## ${i.id}\n\n- claim: ${i.claim}\n${i.cites.map((c) => `- \`${c.cite}\` ${c.text}`).join("\n")}`);
    writeFileSync(join(dir, "evidence.md"), `# Claims and the lines cited for them\n\n${rows.join("\n\n")}\n`);
    console.log(`${join(dir, "evidence.md")}\t${items.length} claims\thash ${hash}`);
  }
}
