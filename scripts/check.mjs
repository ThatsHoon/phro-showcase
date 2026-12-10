import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { evidenceOf, lookOf } from "./review.mjs";
import { copyOf } from "./copy.mjs";
import { directionProblems } from "./direction.mjs";
import { readBrief } from "./flow.mjs";
import {
  DISPLAY_WIDTH, MIN_SCALE, MAX_ANNOTATIONS, MAX_CAPTION_CHARS,
  MIN_WORKFLOW_SHOTS, PASSING_GRADES, STRONG_VISUALS, JOINERS, PLACEHOLDERS, MOBILE_WIDTH, MOBILE_SCALE, FLOW_WIDTH, MAX_PARTS, MIN_PART_WIDTH, MAX_ORIGIN_PARAGRAPHS } from "./spec.mjs";

export function imageSize(buf) {
  if (buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf.length >= 4 && buf.readUInt16BE(0) === 0xffd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i += 1; continue; }
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
      }
      i += 2 + len;
    }
  }
  return null;
}

function readJson(dir, name) {
  return JSON.parse(readFileSync(join(dir, name), "utf8"));
}

function graphemes(text) {
  return [...new Intl.Segmenter("ko", { granularity: "grapheme" }).segment(text)].length;
}

function gate(gateId, problems) {
  return { gate: gateId, ok: problems.length === 0, problems };
}

export function readFeatures(dir) {
  const path = join(dir, "features.md");
  if (!existsSync(path)) return null;
  const features = [];
  let section = "";
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const head = line.match(/^##\s+(.+?)\s*$/);
    if (head) { section = head[1].replace(/\s+\/\S*$/, ""); continue; }
    const item = line.match(/^[-*]\s+([A-Z]+-\d+)\s+(.+?)\s*$/);
    if (item) features.push({ id: item[1], section, text: item[2] });
  }
  return features;
}

function coverage(features, board) {
  if (!features) return [];
  const problems = [];
  const known = new Set(features.map((f) => f.id));
  const handled = new Set();
  for (const shot of board.shots ?? []) {
    const ids = shot.features ?? [];
    if (shot.section === "workflow" && ids.length === 0) problems.push(`${shot.id}: cites no feature from features.md`);
    for (const id of ids) {
      if (!known.has(id)) problems.push(`${shot.id}: feature ${id} is not in features.md`);
      handled.add(id);
    }
  }
  for (const [i, skip] of (board.skip ?? []).entries()) {
    if (!String(skip.reason ?? "").trim()) problems.push(`skip ${i + 1} (${(skip.ids ?? []).join(",")}): no reason`);
    for (const id of skip.ids ?? []) {
      if (!known.has(id)) problems.push(`skip ${i + 1}: feature ${id} is not in features.md`);
      handled.add(id);
    }
  }
  const open = features.filter((f) => !handled.has(f.id)).map((f) => f.id);
  if (open.length) problems.push(`features neither shown nor skipped: ${open.join(", ")}`);
  return problems;
}

function evidence(dir, board) {
  const repo = join(dir, "repo");
  if (!existsSync(repo)) return [];
  const problems = [];
  for (const shot of board.shots ?? []) {
    const cites = shot.evidence ?? [];
    if (shot.section === "workflow" && cites.length === 0) problems.push(`${shot.id}: cites no file:line from the repo`);
    for (const cite of cites) {
      const m = String(cite).match(/^(.+):(\d+)$/);
      const path = m && join(repo, m[1]);
      if (!m || !existsSync(path)) { problems.push(`${shot.id}: evidence ${cite} is not a file:line in the repo`); continue; }
      const lines = readFileSync(path, "utf8").split(/\r?\n/).length;
      if (Number(m[2]) < 1 || Number(m[2]) > lines) problems.push(`${shot.id}: evidence ${cite} is past the file's ${lines} lines`);
    }
  }
  return problems;
}

function appeal(dir, shots) {
  const path = join(dir, "appeal.json");
  if (!existsSync(path)) return ["no appeal.json: decide what persuades the viewer before the storyboard"];
  let data;
  try {
    data = JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    return [`cannot read appeal.json: ${err.message}`];
  }
  const problems = [];
  for (const key of ["viewer", "job"]) if (!String(data[key] ?? "").trim()) problems.push(`appeal.json: no ${key}`);
  const points = new Map((data.points ?? []).map((p) => [p.id, p]));
  const core = [...points.values()].filter((p) => p.kind === "core");
  if (core.length < 2) problems.push(`${core.length} core points, needs at least 2`);
  for (const p of core) {
    for (const key of ["by_hand", "payoff", "proof"]) if (!String(p[key] ?? "").trim()) problems.push(`${p.id}: no ${key}`);
  }
  const story = shots.filter((s) => s.section === "hero" || s.section === "workflow");
  const flow = story.filter((s) => s.section === "workflow");
  const shown = new Set();
  for (const shot of story) {
    if (!shot.appeal) { problems.push(`${shot.id}: names no appeal point`); continue; }
    const point = points.get(shot.appeal);
    if (!point) { problems.push(`${shot.id}: unknown appeal point ${shot.appeal}`); continue; }
    shown.add(point.id);
    const lead = shot.section === "hero" || shot === flow[0];
    if (lead && point.kind !== "core") problems.push(`${shot.id}: the ${shot.section === "hero" ? "hero" : "first workflow shot"} shows a supporting point, lead with a core one`);
    if (point.kind === "core" && shot.url && !(shot.actions ?? []).length && !String(point.static ?? "").trim()) {
      problems.push(`${shot.id}: shows a core point but has no actions; operate the service to the finished result, or give the point a "static" reason`);
    }
  }
  for (const p of core) if (!shown.has(p.id)) problems.push(`${p.id}: no shot shows this core point`);
  const support = flow.filter((s) => points.get(s.appeal)?.kind === "support").length;
  if (flow.length && support * 3 > flow.length) problems.push(`${support} of ${flow.length} workflow shots show supporting points, at most a third may`);
  return problems;
}

function copyReview(dir) {
  const path = join(dir, "copy-review.json");
  if (!existsSync(path)) return ["no copy-review.json: have a reviewer with no context read copy.md, fix what it finds, then record the review"];
  let data;
  try {
    data = JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    return [`cannot read copy-review.json: ${err.message}`];
  }
  const problems = [];
  if (!(data.rounds ?? []).length) problems.push("copy-review.json: no review round recorded");
  if (data.hash !== copyOf(dir).hash) problems.push("the text changed since the review: run copy.mjs again and have the changed lines reviewed");
  for (const item of data.open ?? []) {
    if (!String(item.kept ?? "").trim()) problems.push(`${item.key}: finding left open (${item.why ?? "no reason"}); fix it or give "kept" a reason`);
  }
  const unread = data.unreviewed ?? [];
  if (unread.length) problems.push(`${unread.length} line${unread.length > 1 ? "s" : ""} not read by a reviewer: ${unread.join(", ")}; send them through the review`);
  return problems;
}

function verdicts(dir, name, how) {
  const path = join(dir, name);
  if (!existsSync(path)) return { problems: [`no ${name}: ${how}`] };
  try {
    const data = JSON.parse(readFileSync(path, "utf8"));
    return { data, by: new Map((data.shots ?? []).map((s) => [s.id, s])), problems: [] };
  } catch (err) {
    return { problems: [`cannot read ${name}: ${err.message}`] };
  }
}

function lookReview(dir) {
  const { items, hash } = lookOf(dir);
  const { data, by, problems } = verdicts(dir, "visual-review.json", "run review.mjs look, have a reviewer with no context look at every image, then record the verdicts");
  if (!data) return problems;
  if (data.hash !== hash) return ["an image changed since the review: run review.mjs look again and have the shots looked at again"];
  for (const item of items) {
    const v = by.get(item.id);
    if (!v) problems.push(`${item.id}: no verdict`);
    else if (v.verdict !== "pass") problems.push(`${item.id}: the reviewer did not pass it (${v.why ?? "no reason"})`);
  }
  return problems;
}

function evidenceReview(dir) {
  const { items, hash } = evidenceOf(dir);
  if (!items.length) return [];
  const { data, by, problems } = verdicts(dir, "evidence-review.json", "run review.mjs evidence, have a reviewer with no context read each claim against its cited lines, then record the verdicts");
  if (!data) return problems;
  if (data.hash !== hash) return ["a claim or a cited line changed since the review: run review.mjs evidence again and have them read again"];
  for (const item of items) {
    const v = by.get(item.id);
    if (!v) problems.push(`${item.id}: no verdict`);
    else if (v.verdict !== "supports") problems.push(`${item.id}: the cited lines do not back the claim (${v.why ?? "no reason"})`);
  }
  return problems;
}

function realOutput(dir, board) {
  if (!existsSync(join(dir, "repo"))) return [];
  const real = (board.shots ?? []).filter((s) => s.output);
  if (!real.length) return ['no shot shows real output: run the tool once, keep what it wrote under output/, and give one shot "output" and "ran"'];
  const problems = [];
  for (const shot of real) {
    const path = join(dir, shot.output);
    if (!existsSync(path) || statSync(path).size === 0) problems.push(`${shot.id}: no file at ${shot.output}`);
    if (shot.flow) problems.push(`${shot.id}: a drawn flow is not real output; capture the output file itself`);
    if (!String(shot.ran ?? "").trim()) problems.push(`${shot.id}: "ran" does not say what was run`);
  }
  return problems;
}

function drawnFlows(dir, board) {
  const problems = [];
  for (const shot of (board.shots ?? []).filter((s) => s.flow)) {
    const base = join(dir, shot.flow), out = join(base, "out"), report = join(out, "check.json");
    const loop = (shot.play ?? "loop") === "loop";
    if (!loop && shot.play !== "still") problems.push(`${shot.id}: play is "${shot.play}", use loop or still`);
    if (!existsSync(join(base, "flow.js"))) { problems.push(`${shot.id}: no flow at ${shot.flow}`); continue; }
    if (!existsSync(report) || !JSON.parse(readFileSync(report, "utf8")).ok) { problems.push(`${shot.id}: the flow has no passing check; run flow.mjs check on ${shot.flow}`); continue; }
    const checked = statSync(report).mtimeMs;
    const changed = readdirSync(base).filter((f) => statSync(join(base, f)).isFile() && statSync(join(base, f)).mtimeMs > checked);
    if (changed.length) { problems.push(`${shot.id}: ${changed.join(", ")} changed after the flow was checked; check and render it again`); continue; }
    for (const name of ["poster.png", ...(loop ? ["flow.mp4"] : [])]) {
      if (!existsSync(join(out, name)) || statSync(join(out, name)).mtimeMs < checked) problems.push(`${shot.id}: ${name} is missing or older than the check; run flow.mjs render on ${shot.flow}`);
    }
  }
  const moves = new Map();
  for (const shot of (board.shots ?? []).filter((s) => s.flow)) {
    const move = readBrief(join(dir, shot.flow))?.move;
    if (move) moves.set(move, [...(moves.get(move) ?? []), shot.id]);
  }
  for (const [move, ids] of moves) if (ids.length > 2) problems.push(`${ids.join(", ")}: ${ids.length} flows use the move "${move}"; a page that repeats one move reads as one diagram, redraw all but two with another`);
  return problems;
}

export function checkRun(dir) {
  let caseData, board, manifest;
  try {
    caseData = readJson(dir, "case.json");
    board = readJson(dir, "storyboard.json");
    manifest = readJson(dir, "manifest.json");
  } catch (err) {
    return [gate("input", [`cannot read run files: ${err.message}`])];
  }
  const shots = board.shots ?? [];
  const files = new Map((manifest.shots ?? []).map((s) => [s.id, s.file]));
  const entries = new Map((manifest.shots ?? []).map((s) => [s.id, s]));

  const g1 = [];
  if (shots.length === 0) g1.push("no shots in storyboard");
  const ratios = [];
  for (const shot of shots) {
    const file = files.get(shot.id);
    const path = file && join(dir, file);
    if (!path || !existsSync(path)) { g1.push(`${shot.id}: no captured file`); continue; }
    const size = imageSize(readFileSync(path));
    if (!size) { g1.push(`${shot.id}: unreadable image ${file}`); continue; }
    const mobile = shot.viewport === "mobile";
    const need = shot.flow ? FLOW_WIDTH : mobile ? MOBILE_WIDTH * MOBILE_SCALE : DISPLAY_WIDTH * MIN_SCALE;
    if (size.width < need) g1.push(`${shot.id}: ${size.width}px wide, needs ${need}px`);
    ratios.push([shot.id, size.width / size.height, mobile]);
    const declared = shot.parts ?? [];
    if (declared.length > MAX_PARTS) g1.push(`${shot.id}: ${declared.length} parts, at most ${MAX_PARTS} fit one frame`);
    const captured = new Map((entries.get(shot.id)?.parts ?? []).map((p) => [p.id, p.file]));
    for (const part of declared) {
      const partPath = captured.has(part.id) && join(dir, captured.get(part.id));
      if (!partPath || !existsSync(partPath)) { g1.push(`${shot.id}: part ${part.id} not captured`); continue; }
      const partSize = imageSize(readFileSync(partPath));
      if (!partSize || partSize.width < MIN_PART_WIDTH) g1.push(`${shot.id}: part ${part.id} is ${partSize?.width ?? 0}px wide, needs ${MIN_PART_WIDTH}px`);
    }
  }
  for (const group of [ratios.filter((r) => !r[2]), ratios.filter((r) => r[2])]) {
    if (group.length < 2) continue;
    const [, first] = group[0];
    for (const [id, r] of group) {
      if (Math.abs(r - first) / first > 0.01) g1.push(`${id}: aspect ${r.toFixed(3)} differs from ${first.toFixed(3)}`);
    }
  }

  const g2 = [];
  for (const shot of shots) {
    if (!PASSING_GRADES.includes(shot.qa?.grade)) g2.push(`${shot.id}: QA grade ${shot.qa?.grade ?? "missing"}`);
    if (!STRONG_VISUALS.includes(shot.qa?.visual)) {
      g2.push(`${shot.id}: visual "${shot.qa?.visual ?? "missing"}" is not one of ${STRONG_VISUALS.join("|")}`);
    }
    const visible = [shot.caption, shot.body, ...(shot.annotations ?? []).map((a) => a.label)].filter(Boolean).join(" ");
    for (const p of PLACEHOLDERS) if (p.test(visible)) g2.push(`${shot.id}: placeholder text ${p}`);
  }
  const caseText = [caseData.title, caseData.tagline, ...(caseData.takeaways ?? []), caseData.origin?.title, ...(caseData.origin?.body ?? []), caseData.origin?.by].join(" ");
  for (const p of PLACEHOLDERS) if (p.test(caseText)) g2.push(`case: placeholder text ${p}`);

  const g3 = [];
  const heroes = shots.filter((s) => s.section === "hero").length;
  const flows = shots.filter((s) => s.section === "workflow").length;
  if (heroes !== 1) g3.push(`${heroes} hero shots, needs 1`);
  if (flows < MIN_WORKFLOW_SHOTS) g3.push(`${flows} workflow shots, needs ${MIN_WORKFLOW_SHOTS}`);
  for (const shot of shots) {
    if (!shot.claim?.trim()) g3.push(`${shot.id}: no claim`);
    const caption = shot.caption ?? "";
    if (!caption.trim()) g3.push(`${shot.id}: no caption`);
    if (graphemes(caption) > MAX_CAPTION_CHARS) g3.push(`${shot.id}: caption over ${MAX_CAPTION_CHARS} chars`);
    for (const j of JOINERS) if (j.test(caption)) g3.push(`${shot.id}: caption joins two ideas`);
    if ((shot.annotations ?? []).length > MAX_ANNOTATIONS) g3.push(`${shot.id}: more than ${MAX_ANNOTATIONS} annotations`);
  }

  const origin = caseData.origin;
  const why = Array.isArray(origin?.body) ? origin.body.filter((p) => String(p).trim()) : [];
  if (why.length === 0) g3.push("no origin: ask the maker why this was made and put their words in case.json origin.body");
  else {
    if (why.length > MAX_ORIGIN_PARAGRAPHS) g3.push(`origin: ${why.length} paragraphs, at most ${MAX_ORIGIN_PARAGRAPHS}`);
    if (!String(origin.source ?? "").trim()) g3.push("origin: no source; say who said it and when, or cite the file and line it comes from");
  }

  const g4 = [];
  for (const [i, o] of (caseData.outcomes ?? []).entries()) {
    if (!String(o.source ?? "").trim()) g4.push(`outcome ${i + 1} (${o.label}): no source`);
  }
  if ((caseData.takeaways ?? []).length !== 3) g4.push(`${(caseData.takeaways ?? []).length} takeaways, needs 3`);

  let g8;
  try {
    g8 = coverage(readFeatures(dir), board);
  } catch (err) {
    g8 = [`cannot read features.md: ${err.message}`];
  }

  return [gate("G1", g1), gate("G2", g2), gate("G3", g3), gate("G4", g4), gate("G8", g8), gate("G9", evidence(dir, board)), gate("G10", drawnFlows(dir, board)), gate("G11", appeal(dir, shots)), gate("G12", copyReview(dir)), gate("G13", lookReview(dir)), gate("G14", evidenceReview(dir)), gate("G15", realOutput(dir, board)), gate("G16", directionProblems(dir))];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const dir = resolve(process.argv[2] ?? ".");
  const results = checkRun(dir);
  for (const r of results) {
    console.log(`${r.gate}\t${r.ok ? "OK" : "FAIL"}`);
    for (const p of r.problems) console.log(`\t${p}`);
  }
  process.exitCode = results.every((r) => r.ok) ? 0 : 1;
}
