import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { readFeatures } from "../scripts/check.mjs";
import { findSecrets, intake, parseFacts, parseFeatures, parsePaths, planText, readSource } from "../scripts/source.mjs";

const FEATURES = `HEAD: 3f2a9c1

## 데미지 계산 /calc
- CALC-01 캐릭터를 고르면 콤보 1회의 DPS를 계산한다
  - kind: core
  - by_hand: 스프레드시트로 30분
  - payoff: DPS 수치와 스킬별 막대
  - src: app/calc/engine.ts:42
- CALC-02 팀 3명의 합산 DPS를 비교한다
  - kind: core
  - by_hand: 조합마다 다시 계산
  - payoff: 팀 순위표
  - src: app/team/rank.ts:10
- CALC-03 캐릭터 기본 스탯을 조회한다
  - kind: drop
  - src: app/calc/page.tsx:18

## 데이터 /db
- DB-01 무기 목록에서 고른다
  - kind: support
`;

const PATHS = `HEAD: 3f2a9c1

### CALC-01
- url: https://example.test/calc
- steps:
  1. 캐릭터 선택 버튼 클릭
  2. "계산" 클릭
- ready: 텍스트 "총 DPS"
- result: 총 DPS 7,538
- panel: section.result

## Stage
- hide: .ad:has(iframe)
- hide: #cookie
- loading: 불러오는 중
- walls: 저장 기능은 로그인 뒤
`;

const FACTS = `| 필드 | 값 | 출처 |
|---|---|---|
| \`name\` | PhroLove | package.json:2 |
| \`kr\` | 명조 계산기 | user: 2026-12-06 |
| \`share\` | UNVERIFIED | |

| 값 | 단위 | 무엇 | 조건 | 출처 |
|---|---|---|---|---|
| 7538 | DPS | 콤보 1회 | 기본 세팅 | run: npm run bench |
| 40 | % | 속도 향상 | | |

- \`problem\`: 계산이 번거로웠습니다.
- \`outcome\`: 한 번에 계산합니다.

### 5.5 사용자에게 물을 것
- 만든 이유
`;

function folder(files) {
  const dir = mkdtempSync(join(tmpdir(), "source-test-"));
  for (const [name, body] of Object.entries(files)) writeFileSync(join(dir, name), body);
  return dir;
}

test("features keep their page, kind and reasons, and the gate's parser reads the same ids", () => {
  const { features, problems } = parseFeatures(FEATURES);
  assert.deepEqual(features.map((f) => f.id), ["CALC-01", "CALC-02", "CALC-03", "DB-01"]);
  assert.equal(features[0].path, "/calc");
  assert.equal(features[0].kind, "core");
  assert.equal(features[0].src, "app/calc/engine.ts:42");
  assert.deepEqual(problems, []);
  const dir = folder({ "features.md": FEATURES });
  assert.deepEqual(readFeatures(dir).map((f) => f.id), features.map((f) => f.id));
});

test("a feature line with a bad id, a core without reasons and a single core are reported", () => {
  const { problems } = parseFeatures("## A\n- calc-1 소문자 id\n- X-01 하나뿐인 core\n  - kind: core\n");
  assert.ok(problems.some((p) => /is not "- ID text"/.test(p)));
  assert.ok(problems.some((p) => /core X-01 has no by_hand/.test(p)));
  assert.ok(problems.some((p) => /fewer than 2 usable core/.test(p)));
});

test("a path block keeps its steps in order and the stage notes repeat", () => {
  const { paths, stage } = parsePaths(PATHS);
  assert.deepEqual(paths["CALC-01"].steps, ["캐릭터 선택 버튼 클릭", '"계산" 클릭']);
  assert.equal(paths["CALC-01"].ready, '텍스트 "총 DPS"');
  assert.deepEqual(stage.hide, [".ad:has(iframe)", "#cookie"]);
  assert.deepEqual(stage.walls, ["저장 기능은 로그인 뒤"]);
});

test("a number without a source or a condition does not become a fact", () => {
  const facts = parseFacts(FACTS);
  assert.equal(facts.fields.name.value, "PhroLove");
  assert.deepEqual(facts.numbers.map((n) => n.value), ["7538"]);
  assert.ok(facts.unverified.includes("share") && facts.unverified.some((u) => u.startsWith("40%")));
  assert.equal(facts.tldr.problem, "계산이 번거로웠습니다.");
  assert.deepEqual(facts.questions, ["만든 이유"]);
});

test("a credential in the source is flagged with its line", () => {
  assert.deepEqual(findSecrets("facts.md", "ok\npassword: hunter2hunter2\n"), ["facts.md:2 looks like a credential; remove it from the source folder before going on"]);
  assert.deepEqual(findSecrets("facts.md", "비밀번호는 옮기지 않는다"), []);
});

test("intake fills the run: features for the gate, a plan, drafts, and only a core page without a path to explore", () => {
  const from = folder({ "features.md": FEATURES, "paths.md": PATHS, "facts.md": FACTS, "decisions.md": "HEAD: 3f2a9c1\n" });
  const run = join(mkdtempSync(join(tmpdir(), "source-run-")), "showcase", "x");
  mkdirSync(run, { recursive: true });
  const s = intake(run, from);
  assert.ok(existsSync(join(run, "features.md")) && existsSync(join(run, "source", "paths.md")));
  assert.deepEqual(s.pages.map((p) => [p.url, p.explore]), [["https://example.test/calc", false], ["/calc", true]], "CALC-02 has no written path; the support page is not explored");
  assert.ok(s.problems.some((p) => /core CALC-02 has no path/.test(p)));
  assert.deepEqual(s.draft.storyboard.skip, [{ ids: ["CALC-03"], reason: "같은 종류의 제품에 다 있는 기능" }]);
  assert.equal(s.draft.appeal.points.find((p) => p.id === "calc-01").proof, "총 DPS 7,538");
  assert.equal(s.draft.case.outcomes[0].source, "facts.md: run: npm run bench");
  const plan = readFileSync(join(run, "plan.md"), "utf8");
  assert.match(plan, /### CALC-01/);
  assert.match(plan, /1\. 캐릭터 선택 버튼 클릭/);
  assert.match(plan, /UNVERIFIED: share/);
  assert.throws(() => intake(run, folder({ "facts.md": FACTS })), /no features\.md/);
});

// The three hands below are taken from real source folders written by three project sessions.
test("meta lines without a dash, path blocks under ##, and one heading per stage note are read", () => {
  const { features } = parseFeatures("## 팀 /team-simulator\n- TEAM-01 팀 DPS를 계산합니다.\n  kind: core\n  by_hand: 손으로 합산\n  payoff: 팀 DPS 29,528\n  src: web/app/page.tsx:505\n- TEAM-02 x\n  kind: support\n  by_hand: 없음\n");
  assert.equal(features[0].kind, "core");
  assert.equal(features[0].payoff, "팀 DPS 29,528");
  assert.equal(features[1].by_hand, undefined, "없음 is no value");
  const { paths, stage, notes } = parsePaths(`HEAD: 3dc756c
(관찰: 2026-12-06, 비로그인)

## TEAM-01
- url: /team-simulator
- steps:
  1. "예시 팀으로 시작" 버튼을 누릅니다.
  2. "팀 계산" 버튼을 누릅니다.
- result: 팀 DPS 29,528
- static: 아니오 (버튼 조작 필요)

## ECHO-01
- url: /echo-calculator/camellya
- steps:
  1. 페이지를 엽니다.
- result: 점수 63.7
- static: 예 (URL만으로 결과가 나옵니다)

## MATRIX-01
- url: /matrix-calculator
- steps: UNVERIFIED (로그인 필요)
- result: UNVERIFIED

## hide
- 광고: \`ins.adsbygoogle[data-ad-slot]\`, 하단 고정 광고 \`fixed bottom-0 z-50\`
- 쿠키 배너는 관찰되지 않았습니다.

## loading
- 공통 로딩 문구 "불러오는 중…".

## walls
- /matrix-calculator: Google 로그인 필요
## media
- 없음
`);
  assert.deepEqual(Object.keys(paths), ["TEAM-01", "ECHO-01", "MATRIX-01"]);
  assert.equal(paths["TEAM-01"].steps.length, 2);
  assert.equal(paths["TEAM-01"].static, undefined, "아니오 is not a static state");
  assert.match(paths["ECHO-01"].static, /^예/);
  assert.match(paths["MATRIX-01"].blocked, /UNVERIFIED/);
  assert.equal(stage.hide.length, 2);
  assert.deepEqual(stage.walls, ["/matrix-calculator: Google 로그인 필요"]);
  assert.deepEqual(stage.media, []);
  assert.deepEqual(notes, ["(관찰: 2026-12-06, 비로그인)"]);
});

test("a relative or borrowed address resolves, a blocked core is not a point, and a tool workflow is told apart", () => {
  const s = readSource({
    "features.md": `HEAD: 4944a7a (작업 트리에 변경 있음)
## 리딩 /
- READ-01 리딩을 받는다
  - kind: core
  - by_hand: 해설서 대조
  - payoff: 리딩 한 건
  - src: backend/views.py:454
- READ-03 채팅으로 잇는다
  - kind: core
  - by_hand: 다시 설명
  - payoff: 1~3문장 답
  - src: backend/views.py:595
- MATRIX-01 자동 배치
  - kind: core
  - by_hand: 조합 탐색
  - payoff: UNVERIFIED (로그인 벽)
  - src: web/app.py:480
## 플러그인 (Claude Code)
- PLUGIN-02 답변 속 용어를 모은다
  - kind: core
  - by_hand: 메모장에 옮겨 적기
  - payoff: 용어 패널 목록
  - src: plugin:hooks/register.tsx:1487
`,
    "paths.md": `HEAD: 4944a7a
### READ-01
- url: https://tarot.example/?lang=ko
- steps:
  1. 버튼을 누른다
- result: 첫 답 "옮겨도 좋다."
- static: 없음. 새로고침하면 처음으로 돌아간다
### READ-03
- url: READ-01 결과 상태에서
- steps:
  1. "점술사와 상담하기"를 누른다
- result: 답 한 건
### PLUGIN-02
- in: 사용자가 질문하고 Claude가 답을 마칩니다
- beats:
  1. hook이 후보를 고릅니다
  2. 무시 목록을 뺍니다
- end: 용어 패널 목록
- by_code: 1, 2단계는 hook이 결정합니다
- output: UNVERIFIED. 실제로 돌리지 않았습니다
## hide
- \`.promo\`: 체험판 안내 띠
## loading
- 텍스트 "불러오는 중" (진입 화면)
`,
    "facts.md": `| 항목 | 값 | 출처 |
|---|---|---|
| name | Tarot | docs/README.md:3 |
| kr | 한 줄 | UNVERIFIED (사용자 확인 필요) |
| share | UNVERIFIED | — |
| live | https://tarot.example | log: 접속 |

| 값 | 단위 | 무엇 | 조건 | 출처 |
|---|---|---|---|---|
| 37 | 개 | 에코 세트 | — | simulator/echoes.py:1 |
| 847 | 개 | 테스트 | 110개 파일 | run: \`grep -h 'a\\|b' x \\| wc -l\` |
| 45 | 건 | 위반 수 | 10건 합계 | log: scratchpad \`sonnet/*.json\` 재집계 |
| UNVERIFIED | 명 | 사용자 수 | 공개 허락 필요 | docs/x.md:8 |

- problem: UNVERIFIED (사용자가 작성)
- built:
  - 엔진을 Flask가 호출합니다.
  - route가 프록시합니다.

## 5.5 질문

1. 만든 이유를 적어 주세요.
2. 혼자 만들었나요?
`,
    "decisions.md": "HEAD: 4944a7a\n## 7.2 결정\n### D1. 파생 데이터 관리\n- problem: 낡은 파일\n- result: 재생성. 측정값은 UNVERIFIED입니다.\n### 02 격리\n- problem: 맥락 섞임\n- result: 930토큰\n",
  });
  assert.equal(s.head, "4944a7a");
  assert.deepEqual(s.modes.sort(), ["service", "tool"]);
  assert.equal(s.paths["READ-03"].open, "https://tarot.example/?lang=ko", "the address is borrowed from READ-01");
  assert.equal(s.paths["READ-01"].static, undefined);
  assert.ok(s.features.find((f) => f.id === "MATRIX-01").blocked);
  assert.deepEqual(s.draft.appeal.points.map((p) => p.id), ["read-01", "read-03", "plugin-02"], "a blocked core is not offered as a point");
  assert.deepEqual(s.pages.map((p) => p.features), [["READ-01", "READ-03"]], "one page, opened once; the tool workflow has no page");
  assert.deepEqual(s.draft.storyboard.hide, [".promo"]);
  assert.deepEqual(s.draft.storyboard.loading, ["불러오는 중"]);
  assert.deepEqual(Object.keys(s.facts.fields), ["name", "live"]);
  assert.deepEqual(s.facts.numbers.map((n) => [n.value, n.condition, !!n.volatile]), [["37", null, false], ["847", "110개 파일", false], ["45", "10건 합계", true]]);
  assert.match(s.facts.numbers[1].source, /a\\\|b|a\|b/, "an escaped pipe stays inside its cell");
  assert.deepEqual(s.draft.case.outcomes.map((o) => o.value), ["37", "847"], "a number whose source is a scratch file is not an outcome");
  assert.equal(s.facts.tldr.built, "엔진을 Flask가 호출합니다. route가 프록시합니다.");
  assert.ok(s.facts.unverified.includes("problem") && s.facts.unverified.includes("kr") && s.facts.unverified.includes("명 사용자 수"));
  assert.deepEqual(s.facts.questions, ["만든 이유를 적어 주세요.", "혼자 만들었나요?"]);
  assert.deepEqual(s.decisions.map((d) => [d.n, d.title, !!d.open]), [["01", "파생 데이터 관리", true], ["02", "격리", false]]);
  assert.ok(s.problems.some((p) => /PLUGIN-02 has no real output yet/.test(p)));
  assert.ok(s.problems.some((p) => /scratch file/.test(p)));
  const plan = planText(s);
  assert.match(plan, /## Core workflows to draw \(tool\)/);
  assert.match(plan, /blocked: its payoff was not seen/);
});
