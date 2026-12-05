import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { execFileSync } from "node:child_process";
import { scanRepo, cloneRepo } from "../scripts/repo.mjs";
import { checkRun } from "../scripts/check.mjs";
import { baseline, writeRun } from "./helpers.mjs";

function put(root, path, text) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "showcase-repo-"));
  put(root, ".claude-plugin/plugin.json", JSON.stringify({ name: "acme-tool", version: "1.2.0", description: "Does one thing well", license: "MIT" }));
  put(root, "README.md", "# acme-tool\n\nIntro line.\n\n## Install\n\ntext\n\n## Usage\n");
  put(root, "LICENSE", "MIT License\n");
  put(root, "skills/dig/SKILL.md", "---\nname: dig\ndescription: Digs a field down\n  to its sources.\n---\n\n# dig\n\n## Intake\n\nAsk first.\n\n## Modes\n\nRead `references/modes.md`.\n");
  put(root, "skills/dig/references/modes.md", "# modes\n");
  put(root, "agents/verifier.md", "---\nname: verifier\ndescription: \"Checks one claim\"\ntools: WebSearch, WebFetch\nmodel: sonnet\n---\nbody\n");
  put(root, "commands/go.md", "---\ndescription: Start a run\n---\nDo it.\n");
  put(root, "hooks/hooks.json", JSON.stringify({ hooks: { PreToolUse: [{ matcher: "WebSearch|WebFetch", hooks: [{ type: "command", command: "sh ${CLAUDE_PLUGIN_ROOT}/hooks/egress.sh" }] }], SessionStart: [{ hooks: [{ type: "command", command: "node start.js" }] }] } }));
  put(root, ".mcp.json", JSON.stringify({ mcpServers: { board: { command: "node", args: ["server.js"] } } }));
  put(root, "scripts/fetch.py", "print(1)\n");
  put(root, "tests/test_fetch.py", "def test_a(): pass\n");
  put(root, "node_modules/x/SKILL.md", "---\nname: ignored\n---\n");
  return root;
}

test("scanRepo lists a plugin's manifest, skills, agents, commands, hooks and servers with file and line", () => {
  const inv = scanRepo(fixture());
  assert.equal(inv.manifest.name, "acme-tool");
  assert.equal(inv.manifest.version, "1.2.0");
  assert.equal(inv.license, "MIT");
  assert.deepEqual(inv.skills.map((s) => s.name), ["dig"]);
  const dig = inv.skills[0];
  assert.equal(dig.description, "Digs a field down to its sources.");
  assert.equal(dig.file, "skills/dig/SKILL.md");
  assert.deepEqual(dig.headings, [{ text: "dig", level: 1, line: 7 }, { text: "Intake", level: 2, line: 9 }, { text: "Modes", level: 2, line: 13 }]);
  assert.deepEqual(dig.files, ["skills/dig/references/modes.md"]);
  assert.deepEqual(inv.agents, [{ name: "verifier", description: "Checks one claim", tools: "WebSearch, WebFetch", model: "sonnet", file: "agents/verifier.md" }]);
  assert.deepEqual(inv.commands, [{ name: "go", description: "Start a run", file: "commands/go.md" }]);
  assert.deepEqual(inv.hooks, [
    { event: "PreToolUse", matcher: "WebSearch|WebFetch", command: "sh ${CLAUDE_PLUGIN_ROOT}/hooks/egress.sh", file: "hooks/hooks.json" },
    { event: "SessionStart", matcher: null, command: "node start.js", file: "hooks/hooks.json" },
  ]);
  assert.deepEqual(inv.mcp, [{ name: "board", file: ".mcp.json" }]);
  assert.deepEqual(inv.readme.headings.map((h) => h.text), ["acme-tool", "Install", "Usage"]);
  assert.equal(inv.counts.scripts, 1);
  assert.equal(inv.counts.tests, 1);
});

test("cloneRepo copies a local git repo into the run and writes inventory.json", () => {
  const src = fixture();
  const git = (...args) => execFileSync("git", ["-C", src, ...args], { stdio: "ignore" });
  git("init", "-q");
  git("add", "-A");
  git("-c", "user.name=t", "-c", "user.email=t@example.test", "commit", "-q", "-m", "init");
  const run = mkdtempSync(join(tmpdir(), "showcase-prun-"));
  const inv = cloneRepo(src, run);
  assert.ok(existsSync(join(run, "repo", "skills", "dig", "SKILL.md")));
  assert.equal(JSON.parse(readFileSync(join(run, "inventory.json"), "utf8")).manifest.name, "acme-tool");
  assert.match(inv.commit, /^[0-9a-f]{7,40}$/);
});

function runWithRepo() {
  const spec = baseline();
  for (const shot of spec.storyboard.shots.slice(1)) shot.evidence = ["skills/dig/SKILL.md:9"];
  const dir = writeRun(spec);
  put(dir, "repo/skills/dig/SKILL.md", "---\nname: dig\n---\n\n# dig\n\n## Intake\n\nAsk first.\n");
  return { dir, spec };
}

const failed = (results) => results.filter((r) => !r.ok).map((r) => r.gate);

test("with real cited lines a repository run waits only for the evidence review and a real-output shot", () => {
  assert.deepEqual(failed(checkRun(runWithRepo().dir)), ["G14", "G15"]);
});

test("G9 fails on a workflow shot without evidence, a missing file or a line past the end", () => {
  const a = runWithRepo();
  const board = JSON.parse(readFileSync(join(a.dir, "storyboard.json"), "utf8"));
  delete board.shots[1].evidence;
  board.shots[2].evidence = ["skills/none/SKILL.md:1"];
  board.shots[3].evidence = ["skills/dig/SKILL.md:400"];
  writeFileSync(join(a.dir, "storyboard.json"), JSON.stringify(board));
  const g9 = checkRun(a.dir).find((r) => r.gate === "G9");
  assert.equal(g9.ok, false);
  assert.equal(g9.problems.length, 3);
});

test("a skill folder named build is scanned, and skills under test fixtures are not counted", () => {
  const root = mkdtempSync(join(tmpdir(), "showcase-repo-"));
  const put = (file, text) => { mkdirSync(join(root, file, ".."), { recursive: true }); writeFileSync(join(root, file), text); };
  put("skills/build/SKILL.md", "---\nname: build\ndescription: builds\n---\n\n# build\n");
  put("tests/fixtures/skills/fake/SKILL.md", "---\nname: fake\ndescription: fixture\n---\n\n# fake\n");
  put("build/out.md", "generated");
  const names = scanRepo(root).skills.map((k) => k.name);
  assert.deepEqual(names, ["build"]);
});
