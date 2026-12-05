import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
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
    },
    storyboard: {
      shots: [
        { id: "01-hero", section: "hero", claim: "보드 전체가 한눈에 보임", caption: "모든 작업을 한 보드에", url: "https://example.test/", theme: "light", annotations: [], qa: { grade: "Great", visual: "board" } },
        { id: "02-add", section: "workflow", claim: "작업 추가가 한 번에 끝남", caption: "작업 추가", body: "이름만 넣으면 바로 보드에 올라감", url: "https://example.test/new", theme: "light", annotations: [{ x: 10, y: 10, w: 20, h: 10, label: "추가 버튼" }], qa: { grade: "Great", visual: "board" } },
        { id: "03-move", section: "workflow", claim: "상태 이동이 drag 한 번", caption: "상태 옮기기", body: "카드를 끌어 다음 단계로 보냄", url: "https://example.test/", theme: "light", annotations: [], qa: { grade: "Usable", visual: "card-grid" } },
        { id: "04-done", section: "workflow", claim: "완료 작업이 주간 요약으로 모임", caption: "주간 요약", body: "끝난 작업이 요약 화면에 모임", url: "https://example.test/summary", theme: "light", annotations: [], qa: { grade: "Great", visual: "board" } },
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
  writeFileSync(join(dir, "case.json"), JSON.stringify(spec.case));
  writeFileSync(join(dir, "storyboard.json"), JSON.stringify(spec.storyboard));
  writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest));
  if (spec.features) writeFileSync(join(dir, "features.md"), spec.features);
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
