import { copyOf } from "../scripts/copy.mjs";
import { confirmDirection } from "../scripts/direction.mjs";
import { lookOf } from "../scripts/review.mjs";
import { mkdtempSync, mkdirSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function pngHeader(width, height) {
  const buf = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  buf.writeUInt32BE(13, 8);
  buf.write("IHDR", 12, "ascii");
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  return buf;
}

export function jpegHeader(width, height) {
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x04, 0x00, 0x00]);
  const sof = Buffer.alloc(19);
  sof.writeUInt16BE(0xffc0, 0);
  sof.writeUInt16BE(17, 2);
  sof.writeUInt8(8, 4);
  sof.writeUInt16BE(height, 5);
  sof.writeUInt16BE(width, 7);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof]);
}

export function baseline() {
  return {
    case: {
      title: "Acme Board",
      tagline: "팀 작업을 한 화면에서 정리하는 보드",
      url: "https://example.test",
      accent: "#6d5dfc",
      meta: [
        { label: "Role", value: "Web · Server" },
        { label: "Period", value: "2026" },
      ],
      outcomes: [{ value: "1,200", label: "등록된 작업", source: "운영 DB 집계 2026-11" }],
      takeaways: ["첫째 요점", "둘째 요점", "셋째 요점"],
      origin: { title: "회의가 길어져서 만들었습니다", body: ["회의 때마다 누가 뭘 하는지 다시 물었습니다.", "그래서 보드 한 장에 다 올려 두기로 했습니다."], by: "만든 사람", source: "사용자 답변 2026-12-05" },
      origin: { title: "회의가 길어져서 만들었습니다", body: ["회의 때마다 누가 뭘 하는지 다시 물었습니다.", "그래서 보드 한 장에 다 올려 두기로 했습니다."], by: "만든 사람", source: "사용자 답변 2026-12-05" },
    },
    storyboard: {
      shots: [
        { id: "01-hero", section: "hero", appeal: "board", actions: [{ click: "#all" }], claim: "보드 전체가 한눈에 보임", caption: "모든 작업을 한 보드에", url: "https://example.test/", theme: "light", annotations: [], qa: { grade: "Great", visual: "board" } },
        { id: "02-add", section: "workflow", appeal: "board", actions: [{ click: "#add" }], claim: "작업 추가가 한 번에 끝남", caption: "작업 추가", body: "이름만 넣으면 바로 보드에 올라감", url: "https://example.test/new", theme: "light", annotations: [{ x: 10, y: 10, w: 20, h: 10, label: "추가 버튼" }], qa: { grade: "Great", visual: "board" } },
        { id: "03-move", section: "workflow", appeal: "move", claim: "상태 이동이 drag 한 번", caption: "상태 옮기기", body: "카드를 끌어 다음 단계로 보냄", url: "https://example.test/", theme: "light", annotations: [], qa: { grade: "Usable", visual: "card-grid" } },
        { id: "04-done", section: "workflow", appeal: "summary", actions: [{ click: "#week" }], claim: "완료 작업이 주간 요약으로 모임", caption: "주간 요약", body: "끝난 작업이 요약 화면에 모임", url: "https://example.test/summary", theme: "light", annotations: [], qa: { grade: "Great", visual: "board" } },
      ],
    },
    appeal: {
      viewer: "작업 관리 도구를 고르는 팀장",
      job: "흩어진 작업을 한곳에서 정리한다",
      points: [
        { id: "board", kind: "core", title: "보드 한 장", by_hand: "시트와 메신저를 오가며 상태를 맞춘다", payoff: "모든 작업의 상태가 한 화면에 있다", proof: "칼럼마다 카드가 채워진 보드" },
        { id: "summary", kind: "core", title: "주간 요약", by_hand: "금요일마다 끝난 일을 손으로 모은다", payoff: "끝난 작업이 자동으로 모인 요약", proof: "요약 화면의 완료 목록" },
        { id: "move", kind: "support", title: "상태 옮기기", by_hand: "", payoff: "drag 한 번", proof: "카드 이동" },
      ],
    },
    images: { "01-hero": [2880, 1800], "02-add": [2880, 1800], "03-move": [2880, 1800], "04-done": [2880, 1800] },
  };
}

export function writeRun(spec) {
  const dir = mkdtempSync(join(tmpdir(), "showcase-run-"));
  mkdirSync(join(dir, "shots"));
  const manifest = { shots: [] };
  for (const [id, [w, h]] of Object.entries(spec.images)) {
    const file = `shots/${id}.png`;
    writeFileSync(join(dir, file), pngHeader(w, h));
    manifest.shots.push({ id, file, url: "https://example.test/", captured_at: "2026-12-05T00:00:00Z" });
  }
  for (const [id, parts] of Object.entries(spec.parts ?? {})) {
    manifest.shots.find((e) => e.id === id).parts = parts.map(([part, w, h]) => {
      const file = `shots/${id}--${part}.png`;
      writeFileSync(join(dir, file), pngHeader(w, h));
      return { id: part, file };
    });
  }
  writeFileSync(join(dir, "case.json"), JSON.stringify(spec.case));
  writeFileSync(join(dir, "storyboard.json"), JSON.stringify(spec.storyboard));
  writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest));
  if (spec.features) writeFileSync(join(dir, "features.md"), spec.features);
  if (spec.appeal) writeFileSync(join(dir, "appeal.json"), JSON.stringify(spec.appeal));
  if (spec.review !== false) {
    writeFileSync(join(dir, "copy-review.json"), JSON.stringify({ hash: copyOf(dir).hash, rounds: [{ findings: 0, fixed: 0 }], open: [], ...(spec.review ?? {}) }));
  }
  if (spec.direction !== false) confirmed(dir);
  if (spec.look !== false) {
    const { hash, items } = lookOf(dir);
    writeFileSync(join(dir, "visual-review.json"), JSON.stringify({ hash, shots: items.map((i) => ({ id: i.id, verdict: "pass" })) }));
  }
  return dir;
}

export function withFeatures(spec) {
  spec.features = "# Acme 기능 목록\n\n## A. 보드\n\n- A-01 보드에서 모든 작업을 본다\n- A-02 작업을 추가한다\n- A-03 카드를 끌어 상태를 옮긴다\n\n## B. 요약\n\n- B-01 주간 요약을 본다\n- B-02 요약을 CSV로 내려받는다\n";
  const [hero, add, move, done] = spec.storyboard.shots;
  hero.features = ["A-01"];
  add.features = ["A-02"];
  move.features = ["A-03"];
  done.features = ["B-01"];
  spec.storyboard.skip = [{ ids: ["B-02"], reason: "파일 다운로드라 화면에 남는 장면이 없음" }];
  return spec;
}

export function addFlow(dir, id, { checked = true, video = true } = {}) {
  const base = join(dir, "flows", id), out = join(base, "out");
  mkdirSync(out, { recursive: true });
  const put = (file, body, seconds) => { writeFileSync(file, body); utimesSync(file, seconds, seconds); };
  put(join(base, "flow.js"), "flow", 1000);
  if (checked) put(join(out, "check.json"), JSON.stringify({ ok: true }), 2000);
  put(join(out, "poster.png"), pngHeader(1920, 1080), 3000);
  if (video) put(join(out, "flow.mp4"), "mp4", 3000);
  return base;
}

// A run whose direction the user confirmed, as every run that makes something needs.
export function confirmed(dir) {
  writeFileSync(join(dir, "direction.md"), "# Direction\n\n## Key flow\n\nAdd a task, move it, see it done.\n\n## Direction\n\nThe board first, then how little it takes.\n\n## What will be made\n\nThe page.\n\n## Theme\n\ndark-keynote, chosen by the user. Shown: dark-keynote, whiteboard.\n");
  confirmDirection(dir, "좋아, 진행해");
  return dir;
}
