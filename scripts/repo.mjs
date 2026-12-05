import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const SKIP_DIRS = new Set([".git", "node_modules", ".venv", "venv", "__pycache__", ".next"]);
const SKIP_AT_ROOT = new Set(["dist", "build", "target"]);
const SCRIPT_EXT = /\.(mjs|cjs|js|ts|py|sh|ps1|rb|go|rs)$/i;
const TEST_PATH = /(^|\/)(tests?|__tests__|spec|evals?|hooktests)\//i;
const TEST_NAME = /(^test_.*|.*\.test\.[a-z]+|.*_test\.[a-z]+|.*\.spec\.[a-z]+)$/i;

function walk(root, dir = root, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name) && !(dir === root && SKIP_AT_ROOT.has(entry.name))) walk(root, join(dir, entry.name), out);
    } else if (entry.isFile()) {
      out.push(relative(root, join(dir, entry.name)).replaceAll("\\", "/"));
    }
  }
  return out;
}

export function frontmatter(text) {
  const lines = text.split(/\r?\n/);
  const meta = {};
  if (lines[0]?.trim() !== "---") return { meta, bodyLine: 1 };
  const end = lines.indexOf("---", 1);
  if (end < 0) return { meta, bodyLine: 1 };
  let key = null;
  for (const line of lines.slice(1, end)) {
    const pair = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (pair) {
      key = pair[1];
      meta[key] = /^[>|][+-]?$/.test(pair[2]) ? "" : pair[2];
    } else if (key && /^\s+\S/.test(line)) {
      meta[key] = `${meta[key]} ${line.trim()}`.trim();
    }
  }
  for (const k of Object.keys(meta)) meta[k] = meta[k].trim().replace(/^(["'])(.*)\1$/, "$2");
  return { meta, bodyLine: end + 2 };
}

function headings(text) {
  const out = [];
  let fenced = false;
  text.split(/\r?\n/).forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    const m = !fenced && line.match(/^(#{1,3})\s+(.+?)\s*#*\s*$/);
    if (m) out.push({ text: m[2], level: m[1].length, line: i + 1 });
  });
  return out;
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
}

function licenseName(root, manifest, files) {
  if (manifest?.license) return manifest.license;
  const file = files.find((f) => /^(LICENSE|LICENCE|COPYING)(\.[a-z]+)?$/i.test(f));
  if (!file) return null;
  const head = readFileSync(join(root, file), "utf8").slice(0, 400);
  const known = [[/MIT License/i, "MIT"], [/Apache License/i, "Apache-2.0"], [/GNU GENERAL PUBLIC/i, "GPL"], [/BSD/i, "BSD"], [/Mozilla Public/i, "MPL-2.0"]];
  return known.find(([re]) => re.test(head))?.[1] ?? file;
}

export function scanRepo(root) {
  const files = walk(root).sort();
  const read = (f) => readFileSync(join(root, f), "utf8");
  const manifestFile = files.find((f) => f.endsWith(".claude-plugin/plugin.json"));
  const manifest = manifestFile ? { ...readJson(join(root, manifestFile)), file: manifestFile } : null;

  const skills = files.filter((f) => basename(f) === "SKILL.md" && !TEST_PATH.test(f)).map((file) => {
    const text = read(file);
    const { meta } = frontmatter(text);
    const dir = dirname(file);
    return {
      name: meta.name ?? basename(dir),
      description: meta.description ?? "",
      file,
      lines: text.split(/\r?\n/).length,
      headings: headings(text),
      files: files.filter((f) => f.startsWith(`${dir}/`) && f !== file),
    };
  });

  const inFolder = (folder) => files.filter((f) => new RegExp(`(^|/)${folder}/[^/]+\\.md$`).test(f) && !/readme\.md$/i.test(f) && !TEST_PATH.test(f));
  const agents = inFolder("agents").map((file) => {
    const { meta } = frontmatter(read(file));
    return { name: meta.name ?? basename(file, ".md"), description: meta.description ?? "", tools: meta.tools ?? null, model: meta.model ?? null, file };
  });
  const commands = inFolder("commands").map((file) => {
    const { meta } = frontmatter(read(file));
    return { name: basename(file, ".md"), description: meta.description ?? "", file };
  });

  const hooks = [];
  for (const file of files.filter((f) => /(^|\/)hooks\/hooks\.json$/.test(f))) {
    const events = readJson(join(root, file))?.hooks ?? {};
    for (const [event, groups] of Object.entries(events)) {
      for (const group of groups ?? []) {
        for (const hook of group.hooks ?? []) hooks.push({ event, matcher: group.matcher ?? null, command: hook.command ?? hook.type ?? null, file });
      }
    }
  }

  const mcp = [];
  for (const file of files.filter((f) => /(^|\/)\.mcp\.json$/.test(f))) {
    for (const name of Object.keys(readJson(join(root, file))?.mcpServers ?? {})) mcp.push({ name, file });
  }

  const readmeFile = files.find((f) => /^readme\.md$/i.test(f));
  const tests = files.filter((f) => TEST_PATH.test(f) || TEST_NAME.test(basename(f)));
  const scripts = files.filter((f) => SCRIPT_EXT.test(f) && !tests.includes(f));

  return {
    manifest,
    license: licenseName(root, manifest, files),
    readme: readmeFile ? { file: readmeFile, headings: headings(read(readmeFile)) } : null,
    skills,
    agents,
    commands,
    hooks,
    mcp,
    counts: { files: files.length, scripts: scripts.length, tests: tests.length },
    docs: files.filter((f) => /\.md$/i.test(f) && basename(f) !== "SKILL.md" && !agents.some((a) => a.file === f) && !commands.some((c) => c.file === f)),
  };
}

export function cloneRepo(source, run) {
  const dest = join(run, "repo");
  if (existsSync(dest)) throw new Error(`${dest} already exists; remove it or run "scan"`);
  mkdirSync(run, { recursive: true });
  const local = existsSync(source) && statSync(source).isDirectory();
  execFileSync("git", ["clone", "--quiet", "--depth", "1", local ? pathToFileURL(resolve(source)).href : source, dest], { stdio: ["ignore", "ignore", "inherit"] });
  return writeInventory(run, source);
}

export function writeInventory(run, source = null) {
  const dest = join(run, "repo");
  const previous = readJson(join(run, "inventory.json"));
  const commit = execFileSync("git", ["-C", dest, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  const inventory = { source: source ?? previous?.source ?? null, commit, scanned_at: new Date().toISOString(), ...scanRepo(dest) };
  writeFileSync(join(run, "inventory.json"), JSON.stringify(inventory, null, 2));
  return inventory;
}

function summary(inv) {
  const rows = [
    `NAME\t${inv.manifest?.name ?? "-"}\t${inv.manifest?.version ?? "-"}\t${inv.license ?? "no license"}`,
    `COMMIT\t${inv.commit}`,
    `COUNTS\tfiles ${inv.counts.files}\tscripts ${inv.counts.scripts}\ttests ${inv.counts.tests}`,
  ];
  for (const s of inv.skills) rows.push(`SKILL\t${s.name}\t${s.file}\t${s.lines} lines\t${s.files.length} files`);
  for (const a of inv.agents) rows.push(`AGENT\t${a.name}\t${a.file}\t${a.model ?? "-"}`);
  for (const c of inv.commands) rows.push(`COMMAND\t${c.name}\t${c.file}`);
  for (const h of inv.hooks) rows.push(`HOOK\t${h.event}\t${h.matcher ?? "*"}\t${h.file}`);
  for (const m of inv.mcp) rows.push(`MCP\t${m.name}\t${m.file}`);
  return rows.join("\n");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [mode, a, b] = process.argv.slice(2);
  try {
    if (mode === "clone" && a && b) console.log(summary(cloneRepo(a, resolve(b))));
    else if (mode === "scan" && a) console.log(summary(writeInventory(resolve(a))));
    else {
      console.error("usage: repo.mjs clone <git url or local path> <run>\n       repo.mjs scan <run>");
      process.exitCode = 2;
    }
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
