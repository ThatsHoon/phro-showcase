# Showcase 참조자료 작성 지침 (프로젝트 세션용)

이 문서는 각 프로젝트 폴더에서 연 Claude Code 세션(이하 프로젝트 세션)이 따른다.
목적은 하나다. phro-showcase가 그 프로젝트의 핵심 기능과 특징을 정확히 찍고 쓸 수 있도록, **실제 코드와 실제 동작에서 확인한 사실만** 모아 넘기는 것이다.

프로젝트 세션은 페이지 문구를 쓰지 않는다. 캡션, 카피, 스타일은 phro-net 세션이 phro-showcase로 만든다. 프로젝트 세션의 산출물은 그 재료다.

## 0. 산출물

프로젝트 루트에 `showcase-source/` 폴더 하나를 만들고 파일 4개를 둔다. 하위 폴더는 만들지 않는다.

| 파일 | 내용 | 받는 곳 |
|---|---|---|
| `features.md` | 기능 명세. 기능마다 ID 하나 | showcase `features.md` (G8 coverage 검사) |
| `facts.md` | Product fact sheet. 수치·사실과 출처 | showcase `case.json` `meta`·`outcomes`, phro-net `projects.js`, `cases.js`의 `tldr`·`kpis` |
| `paths.md` | 핵심 결과에 도달하는 조작 경로, 화면 정리, 막힌 곳, 기존 media | showcase `appeal.json` `proof`, `storyboard.json` `actions`·`ready`·`hide` |
| `decisions.md` | 구조와 기술 결정. 문제, 결정, 결과, 근거 | phro-net `cases.js`의 `arch`·`decision`·`retro`, plugin run의 `notes.md` |

끝나면 phro-net 세션이 `node S/source.mjs intake <run> <showcase-source 경로>`로 읽어 들여 run을 시작한다. 이 명령은 형식이 어긋난 줄, 경로가 없는 core 기능, 출처 없는 수치, credential로 보이는 줄을 알려 준다.

## 1. 공통 원칙

1. **코드가 1차 출처다.** README, 기획서, 기억은 단서일 뿐이다. README의 주장은 코드에서 다시 확인하고, 다르면 코드 쪽을 적고 차이를 메모한다.
2. **모든 사실에 출처를 단다.** 형식은 다음 중 하나다.
   - `path:line` (프로젝트 루트 기준 상대 경로)
   - `commit <hash>`
   - `run: <명령>` + 출력에서 그 값이 나온 줄
   - `log: <파일>:<line>` 또는 측정 기록 파일
   - `user: <날짜>` (사용자에게 직접 받은 답)
   출처가 없는 값은 `UNVERIFIED`로 표시한다. showcase는 출처 없는 수치를 싣지 않는다.
3. **인용하기 전에 그 줄을 다시 연다.** 줄 번호는 커밋마다 움직인다. 기록하는 시점의 HEAD를 각 파일 맨 위에 `HEAD: <hash>`로 적는다.
4. **실행해서 얻을 수 있는 값은 실행해서 얻는다.** test, build, local 실행, benchmark script처럼 안전한 것만 실행한다. 운영 DB 쓰기, 결제, 메일·메시지 발송, 파괴적인 명령, 유료 API 대량 호출은 하지 않는다. 필요하면 사용자에게 묻는다.
5. **비밀과 개인정보는 옮기지 않는다.** API key, token, 비밀번호, 내부 IP, 접속 주소의 credential, 실사용자 데이터는 적지 않는다. 팀원 이름은 `김OO`처럼 가린다.
6. **사실만 쓴다.** "혁신적", "강력한", "seamless" 같은 평가어를 쓰지 않는다. 문장은 한국어 합니다체로 담백하게 쓰고, 기술 용어는 영어 그대로 둔다.
7. **만든 이유(`origin`)는 대신 쓰지 않는다.** 동기, 감정, 일화는 사용자의 말로만 들어간다. 이미 글로 남은 것(README, 회고 문서)이 있으면 그 위치만 `facts.md`에 적는다. 없으면 질문으로 남긴다.

## 2. 진행 순서

1. **유형을 정한다.** 아래 중 하나 이상이다. 유형에 따라 3장의 추가 항목을 채운다.
   - `service`: 브라우저로 열리는 웹 서비스 (tarot.phro.net, phro.love, work.phro.net 등)
   - `plugin`: Claude Code plugin, skill 모음, agent 도구
   - `robotics`: 로봇·시뮬레이션 프로젝트. 전시용 데모 페이지와 녹화 영상이 주된 증거
   - `app`: 그 밖의 앱 (desktop, CLI, 챗봇 등)
2. **구조를 훑는다.** 진입점(router, page, main, launch file, skill·hook 목록), 데이터 저장소, 외부 연동, 배포 설정을 먼저 찾는다. 전체 파일을 다 읽지 않는다. 사용자가 하는 일이 어디서 시작해 어떤 결과로 끝나는지 따라간다.
3. **`features.md`를 쓴다.** (4장)
4. **실제로 돌려 본다.** 각 핵심 기능을 끝까지 조작해 결과 화면이나 출력에 도달한다. 이때 얻은 값과 경로를 `paths.md`와 `facts.md`에 적는다.
5. **`facts.md`, `paths.md`, `decisions.md`를 쓴다.** (5–7장)
6. **완료 점검표(8장)를 확인하고** 사용자에게 남은 질문과 `UNVERIFIED` 목록을 보고한다.

## 3. 유형별 추가 항목

| 유형 | 추가로 확인할 것 |
|---|---|
| `service` | 메뉴 전체와 각 page의 URL. 로그인·결제 없이 볼 수 있는 범위. 결과를 계산·생성하는 기능의 입력값과 출력 예시. rate limit이나 재계산 대기 시간. 광고·배너·쿠키 바·채팅 버블의 selector |
| `plugin` | skill, hook, agent, command, MCP server 목록과 각 파일 경로. 사용자가 요청하는 말과 돌아오는 결과. 단계 중 **코드가 결정하는 것**(hook, gate, script check)과 모델이 판단하는 것의 구분. 작은 실제 작업 하나를 돌려 얻은 결과물 파일(G15용) |
| `robotics` | node·topic·launch 구성. 실측 수치의 측정 조건(하드웨어, 횟수, 환경). 데모 페이지 URL과 그 페이지가 실제 데이터인지 재생·mock인지. 녹화 영상·사진 원본 위치와 각 장면이 보여 주는 기능. 팀 프로젝트면 본인 담당 범위 |
| `app` | 실행 방법. 결과 화면을 재현하는 입력. 화면을 찍을 수 없으면 대신 보여 줄 출력(로그, 리포트 파일) |

## 4. `features.md`: 기능 명세

showcase의 `check.mjs`가 그대로 읽는다. 형식을 바꾸지 않는다.

- `## <Section> /<path>`: 기능 묶음 이름과 그 기능이 있는 page 경로. 경로가 없는 유형(plugin, robotics)은 경로를 빼거나 대표 파일 경로를 쓴다.
- `- <ID> <설명>`: ID는 `[A-Z]+-\d+` 형식이다 (예: `CALC-01`). 대문자 접두어와 하이픈과 숫자 외의 문자를 쓰지 않는다.
- 설명은 한 줄이다. 사용자가 무엇을 넣고 무엇을 얻는지를 쓴다. 화면 이름만 쓰지 않는다.
- 각 기능 줄 바로 아래에 공백 2칸으로 들여쓴 메타 줄을 단다 (`  - kind: core`). 대시 없이 `  kind: core`로 써도 읽힌다. `check.mjs`는 이 줄을 무시하고, phro-net 세션이 appeal 표를 만들 때 읽는다.
  - `kind`: `core`, `support`, `drop` 중 추정값. 기준은 아래와 같다.
    - `core`: 손으로 하면 느리거나 어렵고, 눈에 보이는 결과(계산, 시뮬레이션, 비교, 생성된 리포트, 자동 판정)로 끝난다.
    - `support`: core에 가기 위해 필요하지만 그 자체가 오는 이유는 아니다 (DB, 조회, 설정, picker).
    - `drop`: 같은 종류의 제품이면 다 있는 것 (로그인, 목록, 검색, 저장된 값을 다시 보여 주는 상세 화면).
  - `by_hand`: 이 제품 없이 같은 결과를 얻으려면 무엇을 얼마나 해야 하는지.
  - `payoff`: 끝에 사용자가 쥐는 것 (숫자, 순위, 리포트, 판정).
  - `src`: 구현 위치 `path:line`.

```markdown
HEAD: 3f2a9c1

## 데미지 계산 /calc
- CALC-01 캐릭터·무기·에코를 고르면 콤보 1회의 DPS와 스킬별 비중을 계산한다
  - kind: core
  - by_hand: 위키 수치를 스프레드시트에 옮겨 계수를 곱한다. 조합 하나에 30분 이상
  - payoff: DPS 수치와 스킬별 데미지 막대
  - src: app/calc/engine.ts:42
- CALC-02 캐릭터 기본 스탯을 조회한다
  - kind: drop
  - src: app/calc/page.tsx:18
```

결과를 직접 보지 못한 기능은 `payoff: UNVERIFIED (이유)`로 적는다. 그런 기능은 core 후보에서 빠지고 사용자에게 묻는 항목이 된다.

core 후보가 2개 미만이면 분석이 덜 된 것이다. 기능을 더 조작해 보거나 사용자에게 묻는다.

## 5. `facts.md`: Product fact sheet

표 하나와 짧은 목록 몇 개로 쓴다. 값마다 `출처` 칸을 채운다.

### 5.1 기본 정보

phro-net `projects.js` 필드와 같은 이름을 쓴다.

| 필드 | 값 | 출처 |
|---|---|---|
| `name` | 영문 표기 이름 | |
| `kr` | 한 줄 한국어 설명 (무엇인지) | |
| `category` | Web Service / Tool / Robotics / App | |
| `period` | 기간 (예: `2026.05 · 2주`, `2024 – 운영 중`) | commit 범위나 user |
| `team` | 인원과 소속 | user |
| `share` | 본인 기여 비율 | user, 또는 `git shortlog` 결과 |
| `role` | 본인 역할 | user |
| `stack` | 실제로 import·설치된 것만. 버전 포함 | `package.json:line`, `requirements.txt:line` 등 |
| `live` | 접속 주소 또는 데모 경로 | |
| `repo` | 공개 저장소 주소. 비공개면 비운다 | |

### 5.2 수치

`[값, 단위, 무엇을 잰 것인지, 측정 조건, 출처]` 순서로 쓴다. 측정 조건이 없는 수치는 쓰지 않는다.

| 값 | 단위 | 무엇 | 조건 | 출처 |
|---|---|---|---|---|
| 0.57 | MB/s | 11채널 영상 전송량 | RGB 640×360 5fps JPEG q50, Depth 2fps PNG, 10분 평균 | `log: bench/bw.csv:1` |

- 출처가 임시 폴더(scratchpad, `/tmp`)의 파일이면 다시 열어 볼 수 없다. 저장소 안 파일이나 다시 실행할 수 있는 명령으로 바꿔 적는다. 임시 출처의 수치는 성과로 실리지 않는다.
- 표 칸 안에 `|`가 필요하면 `\|`로 쓴다. 값이 길면 표에는 `아래 목록`이라고 쓰고 `### <필드 이름>` 제목 아래에 목록으로 적는다.
- 팀 전체 성과와 본인 성과를 구분한다. 팀 성과는 `(팀)`을 붙인다.
- 운영 서비스의 사용자 수, 매출, 트래픽은 사용자가 공개를 허락한 값만 쓴다. 허락 여부를 모르면 `UNVERIFIED`로 두고 질문 목록에 올린다.

### 5.3 한 줄 요약 재료

`cases.js`의 `tldr`이 쓰는 3개 항목이다. 각 2문장 이내, 사실만 쓴다.

- `problem`: 이 프로젝트가 풀려던 문제. 누가 무엇 때문에 불편했는지
- `built`: 무엇을 만들었는지. 구성 요소와 연결 방식
- `outcome`: 결과. 5.2의 수치를 인용한다

### 5.4 차별점

같은 종류의 다른 제품이나 흔한 구현과 비교해 이 프로젝트에만 있는 것. 항목마다 그것을 보여 주는 코드나 화면 위치를 단다. 근거 없는 비교("다른 계산기보다 정확함")는 쓰지 않는다.

### 5.5 사용자에게 물을 것

- 만든 이유 (origin). 질문 문장: "이걸 왜 만들게 됐나요? 그때 뭐가 불편했나요?"
- `UNVERIFIED`로 남은 값
- 공개해도 되는지 모르는 값

## 6. `paths.md`: 결과까지 가는 경로

phro-showcase는 빈 입력 화면이 아니라 **결과가 채워진 상태**를 찍는다. 그 상태에 가는 방법을 적는다. core 기능마다 블록 하나를 쓴다.

```markdown
### CALC-01
- url: https://phro.love/calc
- steps:
  1. 캐릭터 선택 버튼 클릭 (`[data-testid=char-pick]`, 텍스트 "캐릭터 선택")
  2. "카멜리아" 클릭
  3. "계산" 클릭
- ready: 텍스트 "총 DPS"가 보이면 결과 완료
- result: 총 DPS 7,538, 스킬별 막대 5개 (조작 일시 2026-12-06)
- panel: 결과만 따로 찍을 영역 `section.result`
- wait: 같은 IP에서 연속 계산 시 3초 대기 (`app/api/calc/route.ts:12`)
- static: 주소만으로 결과 상태가 열리면 그 주소와 이유
```

- 블록 제목은 `### <ID>` 한 줄이다. `url`은 전체 주소나 `/path`로 쓰고, 앞 블록과 같으면 `url: READ-01과 같다`처럼 그 ID로 시작한다.
- `static`은 주소만으로 결과 상태가 열릴 때만 그 주소와 이유를 쓴다. 조작이 필요하면 `static: 아니오`.
- selector는 화면이 바뀌어도 살아남는 것을 우선한다: `data-*` 속성, `id`, 버튼 텍스트 순서. 자동 생성 class 이름은 피한다.
- 기본값을 그대로 둬도 결과가 좋으면 그렇게 적는다. 일부러 화려한 입력을 고르지 않는다. 일반 사용자가 고를 법한 값을 쓴다.

core 블록 다음에 `## Stage` 제목을 두고, 그 아래에 `- key: 값` 한 줄씩 적는다. 같은 key를 여러 줄 써도 된다.

```markdown
## Stage
- hide: .ad:has(iframe, ins)
- hide: #cookie-bar
- loading: 불러오는 중
- walls: 계산 결과 저장은 로그인 뒤 (테스트 계정: fixtures/users.json)
- mobile: /calc
- media: docs/demo.mp4 — CALC-01, 1920x1080, 42초, 0:18에 결과 화면
```

- 값이 없으면 그 key를 쓰지 않는다. `## hide`, `## loading`처럼 key마다 제목을 두고 그 아래에 목록으로 써도 읽힌다.
- `hide`: 장면에서 숨길 요소의 selector를 backtick으로 감싼다 (`` `.promo` ``). backtick 안이 selector일 때만 숨김 목록에 들어간다.
- `loading`의 문구는 큰따옴표로 감싼다 ("불러오는 중…"). 버튼 옆에 늘 떠 있는 안내는 로딩 문구가 아니다.
- (아래는 각 key의 뜻)
- `hide`: 장면에서 숨길 요소의 selector. 광고, 고정 배너, 쿠키 바, 채팅 버블, 개발용 badge
- `loading`: 화면이 아직 로딩 중임을 뜻하는 텍스트나 selector (skeleton, "불러오는 중")
- `walls`: 로그인, 결제, 관리자 권한 뒤에 있어 바로 볼 수 없는 기능. 테스트 계정이 프로젝트 seed·fixture에 있으면 그 파일 위치만 적고 값은 옮기지 않는다
- `mobile`: 모바일 화면이 따로 의미 있는 page
- `media`: 이미 있는 스크린샷, 녹화 영상, 발표자료, 다이어그램의 경로와 각각이 보여 주는 기능 ID. 해상도와 길이, 영상이면 그 기능이 보이는 시각도 적는다. robotics 유형은 이 목록이 핵심 증거다. 발표자료는 슬라이드 번호와 그 슬라이드에서 쓸 부분(다이어그램, 사진, 표)을 적는다

`plugin` 유형은 클릭 경로 대신 workflow 단위로 쓴다. 웹 서비스와 plugin이 한 프로젝트에 같이 있으면 두 방식의 블록을 한 `paths.md`에 함께 쓴다. `output`은 실제로 한 번 돌려 얻은 파일 경로이고, 돌리지 못했으면 `UNVERIFIED`와 이유를 쓴다.

```markdown
### GATE-01
- in: 사용자가 "/deploy" 입력
- beats:
  1. `hooks/pre-deploy.sh:8`가 test 결과를 읽는다
  2. 실패가 있으면 배포를 막고 실패 목록을 보여 준다
  3. 통과하면 배포 명령을 실행한다
- end: 배포가 막힌 화면과 실패 목록 (`examples/blocked.txt`)
- by_code: 1, 2단계는 hook이 결정한다. 모델이 판단하지 않는다
- output: 실제로 한 번 돌린 결과 파일 경로와 실행한 명령
```

## 7. `decisions.md`: 구조와 기술 결정

### 7.1 구조

구성 요소를 3개 안팎의 묶음(lane)으로 나누고, 묶음 사이에 오가는 것을 적는다. `cases.js`의 `arch` 블록이 이 모양을 쓴다.

```markdown
- lane: C2 PC (지휘통제)
  - ros_bridge · FastAPI :8100  — `c2/bridge/main.py:1`
  - Next.js 14 C2 콘솔 — `c2/web/app/page.tsx:1`
- link: MAIN PC → C2 PC : /camera/streams, /telemetry 5Hz
```

### 7.2 결정

이 프로젝트에서 실제로 부딪힌 문제와 그 해결을 3–5개 고른다. 형식은 문제, 결정, 결과, 근거다.

```markdown
### 01 11채널 영상 대역폭 줄이기
- problem: 원본 영상이 평균 17.9 MB/s여서 DDS 링크로 그대로 보낼 수 없었습니다.
- decision: 용도별로 해상도와 주기를 나눠 시뮬레이터 쪽에서 압축했습니다.
- result: 0.57 MB/s, 97% 감소
- evidence: `sim/sensor_bridge.py:88`, `log: bench/bw.csv:1`, commit a1b2c3d
- media: 이 결정을 보여 주는 화면이나 영상 경로
- team: 본인이 한 일이 아니면 true
```

- 고르는 기준은 "이 결정이 없었다면 기능이 안 돌았거나 수치가 나빴는가"이다. 라이브러리를 골랐다는 사실만으로는 결정이 아니다.
- 결과에는 수치나 관찰 가능한 변화를 쓴다. 그것이 없으면 `UNVERIFIED`로 둔다.
- commit 메시지, issue, PR 설명, 회고 문서를 찾아보면 당시 문제와 이유가 남아 있는 경우가 많다. 인용할 때 출처를 단다.

### 7.3 회고

- `good`: 잘된 점. 다음에도 그대로 할 것
- `next`: 끝내지 못한 것과 그 이유, 다시 한다면 바꿀 것

각 2–3개, 사실에 근거해 쓴다.

## 8. 완료 점검표

- [ ] `showcase-source/`에 파일 4개가 있고, 각 파일 맨 위에 `HEAD: <hash>`가 있다
- [ ] `node <phro-showcase>/scripts/source.mjs check showcase-source`를 돌릴 수 있으면 돌려서 경고를 확인했다
- [ ] `features.md`의 모든 기능 줄이 `- [A-Z]+-\d+ 설명` 형식이다
- [ ] core 후보가 2개 이상이고, 각각 `by_hand`, `payoff`, `src`가 있다
- [ ] core 후보마다 `paths.md`에 결과 상태까지 가는 경로(또는 plugin workflow)가 있고, 직접 조작해 결과 값을 확인했다
- [ ] `facts.md`의 모든 수치에 측정 조건과 출처가 있다. 없는 것은 `UNVERIFIED`다
- [ ] 인용한 `path:line`을 마지막에 한 번 더 열어 확인했다
- [ ] API key, token, 비밀번호, 내부 IP, 실사용자 데이터, 팀원 실명이 들어 있지 않다
- [ ] origin을 대신 쓰지 않았고, 질문 목록에 남겼다
- [ ] 평가어나 홍보 문구가 없다

## 9. 보고

작업이 끝나면 사용자에게 다음만 보고한다.

1. `showcase-source/` 경로
2. core 후보 ID와 한 줄 설명
3. 사용자에게 물을 것 (5.5)
4. 확인하지 못한 것과 그 이유 (막힌 기능, 실행할 수 없었던 측정)
