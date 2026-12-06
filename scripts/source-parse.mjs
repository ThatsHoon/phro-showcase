// Pure parsing of a project's showcase-source files. No imports: the same code reads the files on disk
// (source.mjs) and can be run wherever the text is. Sessions write these files in slightly different
// hands, so every reader here accepts the variants seen in real folders and reports what it could not use.

const KINDS = ["core", "support", "drop"];
const STAGE = ["hide", "loading", "walls", "mobile", "media"];
const SECRET = [/\bsk-[A-Za-z0-9_-]{20,}/, /\bAKIA[0-9A-Z]{16}\b/, /\bgh[pousr]_[A-Za-z0-9]{30,}/, /(password|passwd|비밀번호|secret|token)\s*[:=]\s*\S{6,}/i, /-----BEGIN [A-Z ]*PRIVATE KEY-----/];
const ID = "[A-Z]+-\\d+";

const clean = (s) => s.trim().replace(/^`(.*)`$/, "$1").trim();
const cells = (line) => line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
const isRule = (line) => /^\s*\|?\s*:?-{2,}/.test(line);
const none = (s) => !s || /^(—|-|없음|none|n\/a)(?=$|[\s.,(])/i.test(s.trim());
const unverified = (s) => /UNVERIFIED/i.test(s ?? "");
const no = (s) => !s || /^(아니오|아니요|없음|no\b|none\b|false\b)/i.test(s.trim());

export const headOf = (text) => text.match(/^HEAD:\s*([0-9a-f]{6,40})/m)?.[1] ?? null;

export function findSecrets(name, text) {
  return text.split(/\r?\n/).flatMap((line, i) => (SECRET.some((re) => re.test(line)) ? [`${name}:${i + 1} looks like a credential; remove it from the source folder before going on`] : []));
}

// `## Section /path` then `- ID text`, each followed by indented `kind:`, `by_hand:`, `payoff:`, `src:`
// lines, with or without a list dash.
export function parseFeatures(text) {
  const features = [], problems = [];
  let section = "", path = null, last = null;
  for (const line of text.split(/\r?\n/)) {
    const head = line.match(/^##\s+(.+?)\s*$/);
    if (head) {
      const at = head[1].match(/^(.*?)\s+(\/\S*)$/);
      [section, path] = at ? [at[1], at[2]] : [head[1], null];
      last = null;
      continue;
    }
    const item = line.match(new RegExp(`^[-*]\\s+(${ID})\\s+(.+?)\\s*$`));
    if (item) { last = { id: item[1], section, path, text: item[2] }; features.push(last); continue; }
    const meta = line.match(/^\s+(?:[-*]\s+)?(kind|by_hand|payoff|src)\s*:\s*(.+?)\s*$/);
    if (meta && last) { if (!none(meta[2])) last[meta[1]] = clean(meta[2]); continue; }
    if (/^[-*]\s+\S/.test(line)) problems.push(`features.md: "${line.trim().slice(0, 50)}" is not "- ID text" (ID like CALC-01), so it will not be counted`);
  }
  const seen = new Set();
  for (const f of features) {
    if (seen.has(f.id)) problems.push(`features.md: ${f.id} is listed twice`);
    seen.add(f.id);
    if (!f.kind) problems.push(`features.md: ${f.id} has no kind`);
    else if (!KINDS.includes(f.kind)) problems.push(`features.md: ${f.id} kind "${f.kind}" is not core, support or drop`);
    if (f.kind === "core") {
      for (const k of ["by_hand", "payoff", "src"]) if (!f[k]) problems.push(`features.md: core ${f.id} has no ${k}`);
      if (unverified(f.payoff)) { f.blocked = "its payoff was not seen (UNVERIFIED)"; problems.push(`features.md: core ${f.id} payoff is UNVERIFIED; it cannot be a core point until the result is seen`); }
    }
  }
  if (features.filter((f) => f.kind === "core" && !f.blocked).length < 2) problems.push("features.md: fewer than 2 usable core candidates; the appeal step needs at least 2");
  return { features, problems };
}

// A heading `## ID` or `### ID` opens a block of `- key: value` lines; a key with no value collects the
// numbered or bulleted lines under it. Stage notes come either as `## Stage` with `- hide: value` lines
// or as one heading per note (`## hide`, `## loading`, ...) with plain bullets under it.
export function parsePaths(text) {
  const paths = {}, stage = Object.fromEntries(STAGE.map((k) => [k, []])), notes = [];
  let block = null, list = null, stageKey = null, inStage = false, started = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^```/.test(line)) continue;
    const id = line.match(new RegExp(`^#{2,3}\\s+(${ID})\\b`));
    if (id) { block = paths[id[1]] = {}; list = null; inStage = false; stageKey = null; started = true; continue; }
    const h = line.match(/^#{2,3}\s+(.+?)\s*$/);
    if (h) {
      block = null; list = null; started = true;
      const key = h[1].toLowerCase();
      stageKey = STAGE.includes(key) ? key : null;
      inStage = !stageKey && /^stage$/i.test(h[1]);
      continue;
    }
    const kv = line.match(/^[-*]\s+\**([a-z_]+)\**\s*:\s*(.*?)\s*$/i);
    if (kv && (block || (inStage && STAGE.includes(kv[1].toLowerCase())))) {
      const key = kv[1].toLowerCase(), value = kv[2];
      if (block) { if (value) { block[key] = value; list = null; } else list = block[key] = []; }
      else { if (value && !none(value)) stage[key].push(value); list = null; }
      continue;
    }
    const sub = line.match(/^\s*(?:\d+[.)]|[-*])\s+(.+?)\s*$/);
    if (sub && block && list) { list.push(sub[1]); continue; }
    if (sub && stageKey) { if (!none(sub[1])) stage[stageKey].push(sub[1]); continue; }
    if (!started && line.trim() && !/^HEAD:/.test(line)) notes.push(line.trim());
  }
  for (const [pid, p] of Object.entries(paths)) {
    const seen = [p.result, p.end, ...(Array.isArray(p.steps) ? p.steps : [p.steps])].filter(Boolean).join(" ");
    if (unverified(p.result) || unverified(typeof p.steps === "string" ? p.steps : "") || (!p.result && !p.end)) p.blocked = unverified(seen) ? "not operated to its result (UNVERIFIED)" : "no result written";
    p.mode = p.beats || p.in ? "tool" : "service";
    if (no(p.static)) delete p.static;
    p.id = pid;
  }
  return { paths, stage, notes };
}

function tables(text) {
  const out = [];
  let rows = null;
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*\|/.test(line)) { if (!isRule(line)) (rows ??= []).push(cells(line)); }
    else if (rows) { out.push(rows); rows = null; }
  }
  if (rows) out.push(rows);
  return out;
}

export function parseFacts(text) {
  const fields = {}, numbers = [], open = [];
  for (const rows of tables(text)) {
    const head = rows[0].map((c) => c.toLowerCase());
    if (head.length === 3 && /필드|항목|field/.test(head[0])) {
      for (const [k, v, src] of rows.slice(1)) {
        const key = clean(k);
        if (unverified(v) || unverified(src) || none(v)) { open.push(key); continue; }
        fields[key] = { value: v, source: none(src) ? null : src };
      }
    } else if (head.length >= 5 && /값|value/.test(head[0])) {
      for (const row of rows.slice(1)) {
        const [value, unit, what, condition, source] = row;
        if (none(source) || unverified(row.join(" "))) { open.push(`${value === "UNVERIFIED" ? "" : value}${unit} ${what}`.trim()); continue; }
        const n = { value, unit, what, condition: none(condition) ? null : condition, source };
        // A source that lives in a scratch folder cannot be opened again by a reader.
        // "같은 파일", "위와 같음" point at the row above and share its fate.
        if (/scratchpad|임시 폴더|\/tmp\//.test(source) || (/^(log:\s*)?(같은|위와)/.test(source) && numbers.at(-1)?.volatile)) n.volatile = true;
        numbers.push(n);
      }
    }
  }
  const tldr = {};
  const lines = text.split(/\r?\n/);
  // A field too long for its cell is written as a list under `### <field>`.
  for (let i = 0; i < lines.length; i++) {
    const key = lines[i].match(/^###\s+`?([a-z_]+)`?\s*$/)?.[1];
    if (!key || !(key in fields)) continue;
    const parts = [];
    while (lines[i + 1] !== undefined && !lines[i + 1].trim()) i++;
    while (/^[-*]\s+/.test(lines[i + 1] ?? "")) parts.push(lines[++i].replace(/^[-*]\s+/, "").trim());
    if (parts.length) fields[key] = { value: parts.join(" / "), source: "facts.md (list)" };
  }
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^[-*]\s+`?(problem|built|outcome)`?\s*:\s*(.*?)\s*$/);
    if (!m) continue;
    let value = m[2];
    if (!value) { const parts = []; while (/^\s+[-*]\s+/.test(lines[i + 1] ?? "")) parts.push(lines[++i].replace(/^\s+[-*]\s+/, "").trim()); value = parts.join(" "); }
    if (unverified(value.slice(0, 40))) open.push(m[1]); else if (value) tldr[m[1]] = value;
  }
  const questions = [];
  const at = lines.findIndex((l) => /^#{2,3}\s+.*(물을 것|질문|questions)/i.test(l));
  if (at >= 0) for (const l of lines.slice(at + 1)) {
    if (/^#{1,3}\s/.test(l)) break;
    const q = l.match(/^(?:[-*]|\d+[.)])\s+(.+?)\s*$/);
    if (q) questions.push(q[1]);
  }
  return { fields, numbers, tldr, questions, unverified: open };
}

// `### 01 Title` or `### D1. Title`, then `- problem:`, `- decision:`, `- result:`, `- evidence:`, `- media:`, `- team:`.
export function parseDecisions(text) {
  const decisions = [];
  let cur = null;
  for (const line of text.split(/\r?\n/)) {
    const h = line.match(/^###\s+(D?\d+)\.?\s+(.+?)\s*$/);
    if (h) { cur = { n: h[1].replace(/^D/, "").padStart(2, "0"), title: h[2] }; decisions.push(cur); continue; }
    if (/^#{1,3}\s/.test(line)) { cur = null; continue; }
    const kv = line.match(/^[-*]\s+(problem|decision|result|evidence|media|team)\s*:\s*(.+?)\s*$/);
    if (kv && cur && !none(kv[2])) cur[kv[1]] = kv[2];
  }
  for (const d of decisions) if (unverified(d.result)) d.open = "its result has a part marked UNVERIFIED";
  return decisions;
}

const selectors = (line) => [...line.matchAll(/`([^`]+)`/g)].map((m) => m[1]).filter((s) => /^[.#\[]/.test(s) || /^[a-z][a-z0-9-]*[.#\[:]/.test(s));
const quoted = (line) => [...line.matchAll(/"([^"]{2,40})"/g)].map((m) => m[1]);
// Text that means "still loading" ends in an ellipsis or "중"; a standing notice beside a button does not.
const loadingText = (line) => quoted(line).filter((t) => /(중|\.\.\.|…)$|loading/i.test(t));

// Everything a run needs from the folder's text: { "features.md": "...", ... }.
export function readSource(text) {
  const names = ["features.md", "facts.md", "paths.md", "decisions.md"];
  const problems = names.filter((f) => !text[f]).map((f) => `${f} is missing`);
  for (const [name, body] of Object.entries(text)) problems.push(...findSecrets(name, body));
  const { features, problems: fp } = parseFeatures(text["features.md"] ?? "");
  problems.push(...fp);
  const { paths, stage, notes } = parsePaths(text["paths.md"] ?? "");
  const facts = parseFacts(text["facts.md"] ?? "");
  const decisions = parseDecisions(text["decisions.md"] ?? "");
  const byId = new Map(features.map((f) => [f.id, f]));
  for (const id of Object.keys(paths)) if (!byId.has(id)) problems.push(`paths.md: ${id} is not in features.md`);

  // A path's address may be relative to the live site, or point at another block ("READ-01과 같다").
  const live = (facts.fields.live?.value.match(/https?:\/\/\S+/)?.[0] ?? "").replace(/\/$/, "");
  const urlOf = (p, depth = 0) => {
    const u = (p?.url ?? "").trim();
    if (/^https?:\/\//.test(u)) return u.split(/\s/)[0];
    if (u.startsWith("/")) return live ? live + u.split(/\s/)[0] : u.split(/\s/)[0];
    const ref = u.match(new RegExp(`^(${ID})`))?.[1];
    return ref && paths[ref] && depth < 3 ? urlOf(paths[ref], depth + 1) : null;
  };
  for (const p of Object.values(paths)) if (p.mode === "service") p.open = urlOf(p);

  for (const f of features.filter((x) => x.kind === "core")) {
    const p = paths[f.id];
    if (!p) problems.push(`paths.md: core ${f.id} has no path to its result; explore its page and operate it`);
    else if (p.blocked && !f.blocked) { f.blocked = p.blocked; problems.push(`paths.md: core ${f.id} was ${p.blocked}`); }
    if (p?.mode === "tool" && unverified(p.output)) problems.push(`paths.md: ${f.id} has no real output yet (output is UNVERIFIED); a tool scene needs one run`);
  }
  const heads = new Set(Object.values(text).map(headOf).filter(Boolean));
  if (heads.size > 1) problems.push(`the files were written at different commits (${[...heads].join(", ")}); cited lines may have moved`);
  for (const n of facts.numbers.filter((x) => x.volatile)) problems.push(`facts.md: "${n.value}${n.unit} ${n.what}" cites a scratch file that will not survive; ask for a durable source before showing it`);

  const usable = features.filter((f) => (f.kind === "core" && !f.blocked) || f.kind === "support");
  const draft = {
    appeal: {
      viewer: "", job: "",
      points: usable.filter((f) => f.kind === "core" || paths[f.id]).map((f) => ({
        id: f.id.toLowerCase(), kind: f.kind, title: f.text, ...(f.by_hand ? { by_hand: f.by_hand } : {}), payoff: f.payoff ?? "",
        proof: paths[f.id]?.result ?? paths[f.id]?.end ?? "", ...(paths[f.id]?.static ? { static: paths[f.id].static } : {}), features: [f.id],
      })),
    },
    storyboard: {
      loading: [...new Set(stage.loading.flatMap(loadingText))], hide: [...new Set(stage.hide.flatMap(selectors))],
      skip: features.some((f) => f.kind === "drop") ? [{ ids: features.filter((f) => f.kind === "drop").map((f) => f.id), reason: "같은 종류의 제품에 다 있는 기능" }] : [],
    },
    case: {
      title: facts.fields.name?.value ?? "", tagline: facts.fields.kr?.value ?? "", url: live || (facts.fields.repo?.value ?? ""),
      outcomes: facts.numbers.filter((n) => !n.volatile).map((n) => ({ value: n.value, unit: n.unit, label: n.what, source: `facts.md: ${n.source}` })),
    },
  };

  // Pages to open. A core result with a written path is operated from it. Only a core feature
  // without one sends its page to explore; supporting features are shot from what the core paths pass.
  const pages = new Map();
  for (const f of features.filter((x) => x.kind === "core" && !x.blocked)) {
    const p = paths[f.id];
    if (p?.mode === "tool") continue;
    const url = p?.open ?? (f.path ? (live && !/[<>]/.test(f.path) ? live + f.path : f.path) : null);
    if (!url) continue;
    const page = pages.get(url) ?? { url, features: [], explore: false };
    page.features.push(f.id);
    if (!p) page.explore = true;
    pages.set(url, page);
  }
  const modes = [...new Set(Object.values(paths).map((p) => p.mode))];
  return { head: [...heads][0] ?? null, modes, live, notes, features, paths, stage, facts, decisions, pages: [...pages.values()], draft, problems };
}

export function planText(s) {
  const by = (k) => s.features.filter((f) => f.kind === k);
  const out = [`# Plan from showcase-source${s.head ? ` (HEAD ${s.head})` : ""}`, "",
    "Made by `source.mjs intake`. The source files are in `source/`; the parsed form is `source.json`.",
    "What the source says is a claim until this run has seen it: operate each core path once and compare the result.", ""];
  if (s.notes.length) out.push("## How it was observed", "", ...s.notes.map((n) => `- ${n}`), "");
  const block = (f) => {
    const p = s.paths[f.id];
    out.push(`### ${f.id} ${f.text}`, `- payoff: ${f.payoff ?? "(not given)"}`);
    if (f.blocked) out.push(`- blocked: ${f.blocked}. Ask the user before using it.`);
    if (!p) { out.push("- path: none written. Explore the page and operate it to the result.", ""); return; }
    if (p.open) out.push(`- open: ${p.open}`);
    if (p.in) out.push(`- in: ${p.in}`);
    for (const [i, step] of [p.steps ?? p.beats ?? []].flat().entries()) out.push(`  ${i + 1}. ${step}`);
    for (const k of ["ready", "result", "panel", "wait", "static", "end", "by_code", "output"]) if (typeof p[k] === "string") out.push(`- ${k}: ${p[k]}`);
    out.push("");
  };
  const core = by("core"), tool = (f) => s.paths[f.id]?.mode === "tool";
  out.push("## Core results to reach (service)", "");
  core.filter((f) => !tool(f)).forEach(block);
  if (core.some(tool)) { out.push("## Core workflows to draw (tool)", "", "These have no screen. They go to a `tool-workflow` scene: a flow, with one real output.", ""); core.filter(tool).forEach(block); }
  const explore = s.pages.filter((p) => p.explore);
  out.push("## Pages to explore", "", explore.length ? "Only these need `explore.mjs`; every other core result is reached from a written path." : "None. Every usable core feature has a written path.", "");
  for (const p of explore) out.push(`- ${p.url} (${p.features.join(", ")})`);
  const withPath = by("support").filter((f) => s.paths[f.id]);
  out.push("", `## Supporting points (${by("support").length})`, "", "At most a third of the workflow. Prefer the ones a core path already passes.", "",
    ...by("support").map((f) => `- ${f.id} ${f.text}${withPath.includes(f) ? " (path written)" : ""}`), "",
    `## Skipped as common (${by("drop").length})`, "", by("drop").map((f) => f.id).join(", "), "");
  out.push("## Stage", "", ...["hide", "loading", "walls", "mobile", "media"].flatMap((k) => s.stage[k].map((v) => `- ${k}: ${v}`)), "");
  out.push("## Numbers with a source", "", ...s.facts.numbers.map((n) => `- ${n.value} ${n.unit} ${n.what}${n.condition ? ` (${n.condition})` : ""} — ${n.source}${n.volatile ? " [scratch source: confirm before use]" : ""}`), "");
  if (s.decisions.length) out.push("## Decisions on record", "", ...s.decisions.map((d) => `- ${d.n} ${d.title}${d.open ? ` [${d.open}]` : ""}`), "");
  out.push("## Ask the user", "", ...s.facts.questions.map((q) => `- ${q}`), ...s.facts.unverified.map((u) => `- UNVERIFIED: ${u}`), ...s.stage.walls.map((w) => `- behind a wall: ${w}`), "");
  if (s.problems.length) out.push("## Problems in the source", "", ...s.problems.map((p) => `- ${p}`), "");
  return out.join("\n");
}

export function summary(s) {
  const n = (k) => s.features.filter((f) => f.kind === k).length;
  const blocked = s.features.filter((f) => f.kind === "core" && f.blocked).length;
  return `${s.features.length} features (core ${n("core")}${blocked ? `, ${blocked} blocked` : ""}, support ${n("support")}, drop ${n("drop")})\t${Object.keys(s.paths).length} paths (${s.modes.join("+") || "none"})\t${s.pages.filter((p) => p.explore).length} pages to explore\t${s.facts.numbers.length} sourced numbers\t${s.decisions.length} decisions\t${s.facts.questions.length + s.facts.unverified.length} to ask`;
}
