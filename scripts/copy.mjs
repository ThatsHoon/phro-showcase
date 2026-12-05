import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export function copyOf(dir) {
  const read = (name) => (existsSync(join(dir, name)) ? JSON.parse(readFileSync(join(dir, name), "utf8")) : {});
  const data = read("case.json");
  const board = read("storyboard.json");
  const items = [];
  const add = (key, text) => { if (String(text ?? "").trim()) items.push({ key, text: String(text).trim() }); };
  add("tagline", data.tagline);
  add("workflow_title", data.workflow_title);
  add("mobile_title", data.mobile_title);
  (data.meta ?? []).forEach((m, i) => add(`meta.${i}`, `${m.label}: ${m.value}`));
  (data.outcomes ?? []).forEach((o, i) => add(`outcome.${i}`, `${o.label}: ${o.value}`));
  add("origin.title", data.origin?.title);
  (data.origin?.body ?? []).forEach((p, i) => add(`origin.${i}`, p));
  (data.takeaways ?? []).forEach((t, i) => add(`takeaway.${i}`, t));
  for (const shot of board.shots ?? []) {
    add(`${shot.id}.caption`, shot.caption);
    add(`${shot.id}.body`, shot.body);
    add(`${shot.id}.claim`, shot.claim);
    (shot.annotations ?? []).forEach((a, i) => add(`${shot.id}.label.${i}`, a.label));
    (shot.parts ?? []).forEach((p) => add(`${shot.id}.part.${p.id}`, p.label));
    const drawn = shot.flow ? join(dir, shot.flow, "out", "texts.json") : null;
    if (drawn && existsSync(drawn)) JSON.parse(readFileSync(drawn, "utf8")).filter((t) => /\p{Script=Hangul}/u.test(t)).forEach((t, i) => add(`${shot.id}.flow.${i}`, t));
  }
  const hash = createHash("sha256").update(items.map((i) => `${i.key}\t${i.text}`).join("\n")).digest("hex").slice(0, 16);
  return { items, hash };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const dir = process.argv[2] && resolve(process.argv[2]);
  if (!dir) {
    console.error("usage: copy.mjs <run>");
    process.exit(2);
  }
  const { items, hash } = copyOf(dir);
  const title = JSON.parse(readFileSync(join(dir, "case.json"), "utf8")).title;
  writeFileSync(join(dir, "copy.md"), `# ${title}\n\n${items.map((i) => `- \`${i.key}\` ${i.text}`).join("\n")}\n`);
  console.log(`${join(dir, "copy.md")}\t${items.length} lines\thash ${hash}`);
}
