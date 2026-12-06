import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { initKeyvisual, readSpec, renderKeyvisual } from "../scripts/keyvisual.mjs";
import { parsePart, pick } from "../scripts/record.mjs";
import { confirmed } from "./helpers.mjs";

const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAIAAABxZ0isAAAAEklEQVR4nGNgYGD4jwMzDEYJAFP9R7mCVNQsAAAAAElFTkSuQmCC", "base64");
const run = (spec) => {
  const dir = mkdtempSync(join(tmpdir(), "keyvisual-test-"));
  mkdirSync(join(dir, "shots"));
  writeFileSync(join(dir, "shots", "a.png"), PIXEL);
  if (spec) writeFileSync(join(dir, "keyvisual.json"), JSON.stringify(spec));
  return dir;
};
const piece = { file: "shots/a.png" };

test("init writes a start for each format and refuses to overwrite one", () => {
  const dir = run();
  initKeyvisual(dir, ["wide", "square"]);
  const spec = JSON.parse(readFileSync(join(dir, "keyvisual.json"), "utf8"));
  assert.deepEqual(Object.keys(spec.formats), ["wide", "square"]);
  assert.throws(() => initKeyvisual(dir, ["wide"]), /already there/);
  assert.throws(() => initKeyvisual(run(), ["cinema"]), /no format cinema/);
});

test("a piece has to be a file inside the run, and every placed piece has to be listed", () => {
  const at = { lead: [50, 50, 80, 0] };
  assert.throws(() => readSpec(run({ tone: "#8B6CFF", pieces: { lead: { file: "../elsewhere.png" } }, formats: { square: { at } } })), /outside the run/);
  assert.throws(() => readSpec(run({ tone: "#8B6CFF", pieces: { lead: { file: "shots/none.png" } }, formats: { square: { at } } })), /no file shots\/none.png/);
  assert.throws(() => readSpec(run({ tone: "#8B6CFF", pieces: { lead: piece }, formats: { square: { at: { side: [50, 50, 80, 0] } } } })), /side is not in pieces/);
  assert.throws(() => readSpec(run({ tone: "#8B6CFF", pieces: { lead: { ...piece, cut: [0.5, 0, 0.8, 1] } }, formats: { square: { at } } })), /cut is/);
  assert.throws(() => readSpec(run({ tone: "purple", pieces: { lead: piece }, formats: { square: { at } } })), /tone/);
});

test("each format is drawn at its own size and listed for the site; a piece left outside the frame fails", async () => {
  const dir = run({ tone: "#8B6CFF", pieces: { lead: { ...piece, cut: [0, 0, 0.5, 1], ratio: 1 }, far: piece },
    formats: { square: { at: { lead: [50, 50, 80, -3] } }, portrait: { stage: "rotate(-3deg)", at: { lead: [50, 40, 90, 0] } }, wide: { at: { far: [140, 50, 30, 0] } } } });
  await assert.rejects(renderKeyvisual(dir), /no direction\.md/, "nothing is drawn before the direction is confirmed");
  const { made, problems } = await renderKeyvisual(confirmed(dir));
  assert.deepEqual(made.map((m) => m.format), ["square", "portrait"]);
  assert.match(problems.join("\n"), /wide: far: less than a quarter/);
  const png = readFileSync(join(dir, "site", "keyvisual", "portrait.png"));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350]);
  assert.ok(!existsSync(join(dir, "site", "keyvisual", "wide.png")));
  assert.ok(!existsSync(join(dir, "keyvisual-page.html")), "the working page is removed");
  const list = JSON.parse(readFileSync(join(dir, "site", "keyvisual", "keyvisual.json"), "utf8"));
  assert.deepEqual(list.map((k) => [k.format, k.file, k.pieces]), [["square", "keyvisual/square.png", ["shots/a.png"]], ["portrait", "keyvisual/portrait.png", ["shots/a.png"]]]);
});

test("a cut plays each part at its speed and holds the last recorded frame through a gap", () => {
  assert.deepEqual(parsePart("29-32.5"), { from: 29, to: 32.5, speed: 1 });
  assert.deepEqual(parsePart("32.5-42.5@3"), { from: 32.5, to: 42.5, speed: 3 });
  assert.throws(() => parsePart("5-2"), /ends after it starts/);
  assert.throws(() => parsePart("fast"), /from-to/);
  const frames = [0, 0.5, 1, 3].map((t, i) => ({ t, file: `r${i}` }));
  assert.deepEqual(pick(frames, [{ from: 0, to: 1, speed: 1 }], 2), ["r0", "r1"]);
  assert.deepEqual(pick(frames, [{ from: 0, to: 4, speed: 2 }], 2), ["r0", "r2", "r2", "r3"]);
  assert.deepEqual(pick(frames, [{ from: 3, to: 3.5, speed: 1 }, { from: 0, to: 0.5, speed: 1 }], 2), ["r3", "r0"]);
});
