# phro-showcase

운영 중인 서비스와 AI 도구 레포를 포트폴리오용 showcase 페이지로 만드는 Claude Code 플러그인입니다. 설치할 것은 없습니다. Node 22 이상과 로컬 Chrome 또는 Edge만 씁니다.

## 설치

```
/plugin marketplace add ThatsHoon/phro-showcase
/plugin install phro-showcase@phro-showcase
```

## Skill

| Skill | 대상 | 하는 일 |
|---|---|---|
| `service` | 웹 서비스, 웹 앱 | 실제 서비스에 접속해 버튼과 메뉴를 눌러 flow를 파악하고, 전시할 장면을 골라 2x로 찍어 페이지로 만듭니다. 기능 인벤토리나 팩트시트를 첨부하면 그 목록대로 탐사하고 빠진 기능이 없는지 검사합니다. |
| `plugin` | Claude Code 플러그인, skill 모음, agent 도구 | 레포를 clone해 workflow를 `path:line` 근거와 함께 이해하고, 필요성과 쓸모를 보여 주는 scenario를 짠 뒤, 장면을 code로 그린 motion graphic으로 만들어 페이지에 넣습니다. |

두 skill 모두 한 run이 `showcase/<name>/` 폴더 하나이고, gate를 통과해야 build됩니다.

| Gate | 검사 |
|---|---|
| G1 | 크기와 비율 (desktop 2400px 이상, mobile 1170px 이상) |
| G2 | 장면 QA 등급과 시각 강도 |
| G3, G4 | 이야기 구성, 만든 이유(`origin`)와 그 출처, 수치의 출처, takeaway 3개 |
| G5 | 1440·1024·400 너비, light·dark에서 넘침·이미지·script 오류 |
| G8, G9 | 기능 목록 coverage, 근거 줄이 레포에 실제로 있는지 |
| G10 | 장면 계약, 같은 시각에 같은 frame, 글을 읽을 시간, 1440x900 안 |
| G11 | 어필 포인트: core 2개 이상, hero와 첫 장면은 core, core 장면은 조작해서 얻은 결과 상태, support는 workflow의 1/3 이하 |
| G12 | 문구 review: 맥락 없는 reviewer가 지금 문구를 읽었고 남은 지적이 없음 |

## 문구 review

페이지에 나가는 문구는 쓴 쪽이 스스로 고르지 않습니다. `scripts/copy.mjs`가 문구를 한 파일로 뽑고, 대화 맥락을 물려받지 않은 reviewer가 `references/copy-review.md`의 지침으로 AI가 쓴 티가 나는 줄을 짚습니다. 고친 뒤에는 새 reviewer가 다시 읽고, 지적이 없을 때까지(최대 3회) 되풀이합니다. 문구를 고치면 hash가 달라져 다시 review를 받아야 build됩니다.

## 어필 포인트

storyboard 전에 `appeal.json`을 씁니다(`references/appeal.md`). 보는 사람이 누구인지, 기능마다 손으로 하면 무엇이 드는지와 끝에 무엇을 쥐는지를 적고 core, support, drop으로 나눕니다. 조회 화면이나 저장된 수치를 다시 보여 주는 화면은 core가 될 수 없고, 서비스가 계산하거나 만들어 주는 결과가 core입니다. core 장면은 빈 입력 화면이 아니라 실제로 조작해 얻은 결과 상태로 찍습니다.

## 페이지 구성

밝은 pastel 바탕의 landing page 형식입니다. 순서는 hero(제목, 문구, 화면 frame), 만든 이유, 핵심 카드 3장, workflow 카드, 숫자, 모바일, 마무리입니다. style은 accent와 글꼴만 정하고 바탕은 페이지가 정합니다(`?theme=dark`로 어두운 바탕).

만든 이유(`references/origin.md`)는 만든 사람에게 물어 그 말 그대로 2~4문단을 싣습니다. 대신 지어 쓰지 않고, 없으면 build가 멈춥니다.

## 장면 구성

- 화면 전체 대신 UI 부분만 따로 찍어(`parts`) 한 frame에 조합할 수 있습니다.
- 선택지(`references/options.md`): 기울인 hero, 모바일 section, SNS 비율 카드(16:9, 1:1, 4:5).
- plugin 장면의 출력(`skills/plugin/references/scenes.md`): 상태를 보여 주는 beat는 `scene.mjs still`로 PNG 한 장, workflow를 보여 주는 beat는 `scene.mjs gif`로 반복 GIF(ffmpeg 필요)를 만들고, shot의 `play`(`still`, `gif`, `live`)로 페이지에 어떻게 넣을지 정합니다.
- storyboard(`references/storyboard.md`): 고른 style의 문서를 읽고 shot list를 쓴 뒤 `scene.mjs board`로 key frame을 한 장에 모아 승인받습니다.

## Style

`assets/styles/index.json`은 lemo-opuscar style 99개를 색, 글꼴, 움직임, 바탕, 분위기, UI 적합도로 색인한 것입니다. `scripts/styles.mjs pick`이 run의 brief로 순위를 매기고, `proof`가 같은 제목과 hero를 후보 style마다 입혀 보여 주며, `apply`가 고른 style의 색, 글꼴, 바탕, 질감(flat, grain, paper, halftone, scanlines, grid, glow)과 움직임(ease, glide, cut, spring, twos)을 장면과 페이지에 적용하고 style 원문을 run에 복사합니다.

## 개발

```
npm test
```

## 출처와 라이선스

이 플러그인의 code는 MIT입니다.

- 장면 제작 방식(시간만으로 그리는 장면, storyboard, style 선정)과 style 99개의 문서(`assets/styles/library/`)는 [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar)에서 가져왔습니다. 그 문서들은 MIT가 아니라 CC BY-NC 4.0이며(`assets/styles/library/NOTICE.md`), 비상업 용도와 출처 표시 조건이 붙습니다.
- 장면 처리 순서와 frame 규칙은 직접 실행해 본 도구들의 결과에서 얻었습니다: shotkit, mockupgen, snapframe, vanilla-tilt.js, react-parallax-tilt, drei, moceen, Monkr, studio-mcp, Github-README-Site-Preview, 그리고 app store screenshot 계열 skill들. 이 도구들의 code는 들어 있지 않습니다.
