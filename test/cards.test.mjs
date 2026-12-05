import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { baseline, writeRun } from "./helpers.mjs";
import { cardHtml, makeCards, RATIOS } from "../scripts/cards.mjs";
import { imageSize } from "../scripts/check.mjs";

test("a card centres its crop on the annotated box and falls back to the top left", () => {
  const spec = baseline();
  const marked = cardHtml(spec.case, spec.storyboard.shots[1], "a.png", "square", null);
  assert.match(marked, /object-position: 20% 15%/);
  assert.match(cardHtml(spec.case, spec.storyboard.shots[2], "a.png", "square", null), /object-position: 0% 0%/);
  assert.ok(marked.includes("작업 추가"));
});

test("cards come out at the exact size of each ratio, for hero and workflow shots only", async () => {
  const spec = baseline();
  spec.storyboard.shots.push({ id: "m1", section: "mobile", viewport: "mobile", claim: "c", caption: "c", url: "https://example.test/", annotations: [], qa: { grade: "Great", visual: "board" } });
  spec.images.m1 = [1170, 2532];
  const made = await makeCards(writeRun(spec), { only: ["02-add", "m1"] });
  assert.deepEqual(made.map((f) => basename(f)).sort(), ["02-add-square.png", "02-add-tall.png", "02-add-wide.png"]);
  for (const file of made) {
    const ratio = basename(file, ".png").split("-").pop();
    assert.deepEqual(imageSize(readFileSync(file)), RATIOS[ratio]);
  }
});
