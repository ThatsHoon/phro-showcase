# phro-showcase

운영 중인 서비스와 AI 도구 레포를 포트폴리오용 showcase 페이지로 만드는 Claude Code 플러그인입니다. 설치할 것은 없습니다. Node 22 이상과 로컬 Chrome 또는 Edge만 씁니다.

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
| G3, G4 | 이야기 구성, 수치의 출처, takeaway 3개 |
| G5 | 1440·1024·400 너비, light·dark에서 넘침·이미지·script 오류 |
| G8, G9 | 기능 목록 coverage, 근거 줄이 레포에 실제로 있는지 |
| G10 | 장면 계약, 같은 시각에 같은 frame, 글을 읽을 시간, 1440x900 안 |

## Style

`assets/styles/index.json`은 lemo-opuscar style 99개를 색, 글꼴, 움직임, 바탕, 분위기, UI 적합도로 색인한 것입니다. `scripts/styles.mjs pick`이 run의 brief로 순위를 매기고, `proof`가 같은 제목과 hero를 후보 style마다 입혀 보여 주며, `apply`가 고른 style을 장면과 페이지에 적용합니다.

## 개발

```
npm test
```

## 출처와 라이선스

이 플러그인의 code는 MIT입니다.

- 장면 제작 방식(시간만으로 그리는 장면, storyboard, style 선정)과 style 목록은 [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar)에서 가져왔습니다. 그쪽 Markdown은 CC BY-NC 4.0이라 문장은 옮기지 않았고, 색인의 설명은 직접 다시 썼습니다. style 이름, slug, 색 값만 사실로 남겼습니다.
- 장면 처리 순서와 frame 규칙은 직접 실행해 본 도구들의 결과에서 얻었습니다: shotkit, mockupgen, snapframe, vanilla-tilt.js, react-parallax-tilt, drei, moceen, Monkr, studio-mcp, Github-README-Site-Preview, 그리고 app store screenshot 계열 skill들. 이 도구들의 code는 들어 있지 않습니다.
