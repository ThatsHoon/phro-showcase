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
| `plugin` | Claude Code 플러그인, skill 모음, agent 도구 | 레포를 clone해 workflow를 `path:line` 근거와 함께 이해하고, 필요성과 쓸모를 보여 주는 scenario를 짠 뒤, 핵심 workflow를 골라 `flow` skill로 3~5초짜리 motion flow로 그려 페이지에 넣습니다. |
| `material` | 발표자료, 사진, 영상만 남은 프로젝트 (로봇, 하드웨어, 끝난 팀 프로젝트) | 열어 볼 제품이 없을 때 쓴다. 영상에서 동작이 보이는 순간의 frame을 뽑고, 관제 화면·구성도·측정 수치와 조합해 slot 형식별 frame을 만든다. |
| `flow` | workflow 하나 | workflow 하나를 3~5초짜리 motion flow로 그려 MP4, GIF, poster로 만듭니다. `plugin` skill이 장면마다 부르고, 따로 불러 flow 하나만 만들 수도 있습니다. |

`service`와 `plugin`은 한 run이 `showcase/<name>/` 폴더 하나이고, gate를 통과해야 build됩니다.

| Gate | 검사 |
|---|---|
| G1 | 크기와 비율 (desktop 2400px 이상, mobile 1170px 이상, flow poster 1920px) |
| G2 | 장면 QA 등급과 시각 강도 |
| G3, G4 | 이야기 구성, 만든 이유(`origin`)와 그 출처, 수치의 출처, takeaway 3개 |
| G5 | 1440·1024·400 너비, light·dark에서 넘침·이미지·script 오류 |
| G8, G9 | 기능 목록 coverage, 근거 줄이 레포에 실제로 있는지 |
| G10 | flow마다 마지막 수정 뒤에 통과한 check와 render 결과(poster, MP4)가 있는지 |
| G11 | 어필 포인트: core 2개 이상, hero와 첫 장면은 core, core 장면은 조작해서 얻은 결과 상태, support는 workflow의 1/3 이하 |
| G12 | 문구 review: 맥락 없는 reviewer가 지금 문구를 읽었고 남은 지적과 안 읽힌 줄이 없음 |
| G13 | 시각 review: 맥락 없는 reviewer가 지금 이미지를 전부 보고 pass를 줌 (`references/visual-review.md`) |
| G14 | 근거 review: 인용한 줄이 claim을 실제로 뒷받침한다고 reviewer가 확인함 (`references/evidence-review.md`) |
| G15 | plugin run에 도구를 실제로 실행해 얻은 결과물 shot이 1개 이상 있음 |

## 프로젝트 세션이 만든 참조자료 (`showcase-source/`)

각 프로젝트 폴더에서 연 세션이 `references/source-guide.md`를 따라 `showcase-source/`에 파일 4개(`features.md`, `facts.md`, `paths.md`, `decisions.md`)를 쓴다. 코드와 실제 동작에서 확인한 사실만 담는다.

```
node scripts/source.mjs check <showcase-source 경로>
node scripts/source.mjs intake <run> <showcase-source 경로>
```

`check`는 run을 만들지 않고 폴더만 읽어 경고를 보여 준다. 세션마다 표기가 조금씩 달라도(메타 줄의 대시, `##`/`###` 블록 제목, key별 제목으로 쓴 화면 정리 항목, `필드`/`항목` 표 머리글) 읽는다.

run에 `features.md`(G8 검사용), `source.json`, `plan.md`를 쓴다. `plan.md`에는 core 결과마다 도달 경로, 새로 탐사해야 하는 page, 출처가 있는 수치, 사용자에게 물을 것이 정리된다. 경로가 적힌 core 기능은 `explore`를 건너뛰고 그 경로대로 조작해 확인한다. 형식이 어긋난 줄, 경로 없는 core, 출처 없는 수치, credential로 보이는 줄은 경고로 나온다.

## Frame: slot 형식별 장면

사이트는 넓은 hero, 정사각 tile, 세로 card, banner처럼 모양이 다른 slot에 작업을 놓는다. 캡처 한 장을 다섯 번 잘라 쓰지 않고, 같은 장면을 모양마다 다시 구성한다(`references/frames.md`).

| 형식 | 비율 | canvas | slot |
|---|---|---|---|
| `wide` | 16:9 | 1920x1080 | hero, split, 상세 gallery |
| `square` | 1:1 | 1080x1080 | card tile |
| `portrait` | 4:5 | 1080x1350 | shelf card, spotlight |
| `tall` | 2:3 | 1080x1620 | poster column |
| `banner` | 3:1 | 2400x800 | banner strip |

내용 종류(`service-result`, `service-made`, `service-board`, `tool-workflow`, `material`)마다 형식별로 어떤 조각을 넣고 무엇을 잘라낼지가 정해져 있다. 계산형 서비스의 `wide`는 입력 패널과 결과 패널을 나란히 놓고 값을 표시하며, `square`는 결과 패널만 값 주변으로 잘라 쓴다. 도구는 `wide`가 flow 자체이고 나머지는 실제 출력물로 구성한다. 자료만 있는 프로젝트는 영상 frame, 관제 화면, 구성도를 조합한다.

```
node scripts/frames.mjs init <run> <id> wide,square,portrait --kind service-result
node scripts/frames.mjs grab <video> <seconds> <out.png>
node scripts/frames.mjs collect <run>
```

`collect`는 check를 통과한 frame만 `site/frames/`에 모으고 `frames.json`을 쓴다. 지금은 `dark-keynote` theme만 다섯 형식을 지원하고, `whiteboard`, `iso-infographic`, `swiss-motion`은 `wide`만 지원한다.

## 방향 확인: 만들기 전에 받는 승인

장면을 글로 잡은 뒤, 캡처하거나 그리기 전에 `direction.md`를 써서 사용자에게 보여 주고 승인을 받는다(`references/confirm.md`). 어떤 흐름을 중심으로 잡았는지(key flow), 장면을 어떤 순서와 이유로 엮는지, 무엇을 만들고 무엇을 뺐는지, 확신이 없는 선택이 들어간다. flow를 그리는 run은 `Theme`에 사용자가 고른 theme와 보여 준 후보를 적는다. theme는 항상 후보의 starter frame을 보여 주고 사용자가 고른다.

```
node scripts/direction.mjs init <run>
node scripts/direction.mjs confirm <run> "<사용자의 말>"
node scripts/direction.mjs check <run>
```

승인은 `direction.json`에 그 글의 hash와 사용자의 말로 남는다. 승인이 없거나 승인 뒤에 `direction.md`가 바뀌면 G16이 build를 막고, `keyvisual.mjs`, `record.mjs cut`, `frames.mjs collect`도 쓰기를 거부한다.

## Key visual: slot을 채우는 대표 그림

frame은 장면 하나를 문구와 값으로 설명한다. key visual은 설명하지 않고, 프로젝트를 대표하는 그림 한 장으로 slot을 채운다. run에 이미 있는 조각(캡처한 UI 패널, 영상 still, flow poster)을 겹치고 기울여 만들며 글자는 넣지 않는다(`references/keyvisual.md`).

slot에 들어갈 작업이면 visual review 뒤에 다음을 판단하고, 하나라도 맞으면 묻지 않고 만든다.

- slot이 이름과 문구를 따로 보여 준다 (card, split, 글 칸이 있는 banner)
- 캡처 한 장으로는 요점이 안 담기거나, 가장 나은 캡처가 밋밋한 화면이다 (form, 글 표, 빈 상태)
- hero 캡처를 slot 비율로 자르면 어떤 제품인지 알아볼 수 없다
- 요점이 움직임이다 (이 경우 실제 서비스를 녹화한 clip을 만든다)

```
node scripts/keyvisual.mjs init <run> wide,square,portrait
node scripts/keyvisual.mjs <run> [--only format,format]
node scripts/record.mjs record <run> <shot id>
node scripts/record.mjs cut <run> <shot id> <name> 29-32.5 32.5-42.5@3 ... [--poster seconds]
```

`keyvisual.mjs`는 `keyvisual.json`(tone, 조각, 형식별 배치)을 읽어 `site/keyvisual/<format>.png`와 목록 `keyvisual.json`을 쓴다. run 밖의 파일, 불러오지 못한 이미지, frame 밖으로 나간 조각은 거부한다. `record.mjs`는 storyboard shot의 동작을 motion을 켠 채 실행해 녹화하고, 구간별 배속으로 이어 붙여 `site/keyvisual/<name>.mp4`와 poster를 만든다. encoder는 ffmpeg, 없으면 GStreamer(`x264enc`)를 쓴다.

## 문구 review

페이지에 나가는 문구는 쓴 쪽이 스스로 고르지 않습니다. `scripts/copy.mjs`가 문구를 한 파일로 뽑고, 대화 맥락을 물려받지 않은 reviewer가 `references/copy-review.md`의 지침으로 AI가 쓴 티가 나는 줄을 짚습니다. 고친 뒤에는 새 reviewer가 다시 읽고, 지적이 없을 때까지(최대 3회) 되풀이합니다. 문구를 고치면 hash가 달라져 다시 review를 받아야 build됩니다. 문구는 제품을 처음 보는 사람이 한 번 읽고 이해하도록 일상어로 짧게 씁니다. 실행 이름, 파일 이름, 통계 용어, 숫자 나열은 본문에 넣지 않고, 정확한 값은 이미지와 숫자 칸, `claim`에 둡니다.

## 어필 포인트

storyboard 전에 `appeal.json`을 씁니다(`references/appeal.md`). 보는 사람이 누구인지, 기능마다 손으로 하면 무엇이 드는지와 끝에 무엇을 쥐는지를 적고 core, support, drop으로 나눕니다. 조회 화면이나 저장된 수치를 다시 보여 주는 화면은 core가 될 수 없고, 서비스가 계산하거나 만들어 주는 결과가 core입니다. core 장면은 빈 입력 화면이 아니라 실제로 조작해 얻은 결과 상태로 찍습니다.

## 페이지 구성

밝은 pastel 바탕의 landing page 형식입니다. 순서는 hero(제목, 문구, 화면 frame), 만든 이유, 핵심 카드 3장, workflow 카드, 숫자, 모바일, 마무리입니다. style은 accent와 글꼴만 정하고 바탕은 페이지가 정합니다(`?theme=dark`로 어두운 바탕).

만든 이유(`references/origin.md`)는 만든 사람에게 물어 그 말 그대로 2~4문단을 싣습니다. 대신 지어 쓰지 않고, 없으면 build가 멈춥니다.

## 장면 구성

- 화면 전체 대신 UI 부분만 따로 찍어(`parts`) 한 frame에 조합할 수 있습니다.
- 선택지(`references/options.md`): 기울인 hero, 모바일 section, SNS 비율 카드(16:9, 1:1, 4:5).
- plugin의 flow: storyboard에서 고른 핵심 workflow마다 `flows/<id>/flow.md` brief를 쓰고, `flow/themes`의 theme 하나로 3~5초 flow를 그립니다. shot의 `play`가 `loop`면 MP4가 poster 위에서 반복 재생되고 `still`이면 poster만 보입니다.
- storyboard(`references/storyboard.md`): shot list와 flow brief를 쓰고 theme의 starter frame과 함께 승인받습니다.

## Flow

flow는 1920x1080 canvas에 시각 `t`만으로 그리는 3~5초짜리 장면입니다. lemo-opuscar의 style engine(Canvas 2D)을 가져와 flow 하나에 맞게 줄였습니다. Chrome 또는 Edge(`SHOWCASE_BROWSER`)와 encoder가 필요합니다. ffmpeg(`SHOWCASE_FFMPEG`)를 쓰고, 없으면 GStreamer(`gst-launch-1.0`과 `x264enc`)로 MP4와 poster만 만듭니다(GIF 없음).

```
node scripts/flow.mjs themes
node scripts/flow.mjs formats
node scripts/flow.mjs init <dir> <theme> [format] [--kind flow|frame]
node scripts/flow.mjs sheet <dir> [frames]
node scripts/flow.mjs still <dir> [t]
node scripts/flow.mjs check <dir>
node scripts/flow.mjs render <dir>
```

| theme | 바탕 | 맞는 경우 |
|---|---|---|
| `dark-keynote` | dark | 개발 도구나 제품 UI. 패널, 터미널, 파일, accent 하나 |
| `whiteboard` | light | 단계별로 설명하는 과정. 손으로 그린 상자와 화살표 |
| `iso-infographic` | light | station을 따라 무언가 이동하며 바뀌는 pipeline |
| `swiss-motion` | light | 규칙, 단계, 검사를 하나씩 적용하는 과정. 12단 grid, 평면 막대, 큰 숫자와 작은 주석, signal 색 하나 |

`check`는 길이(3~5초), 같은 `t`에 같은 frame, 0.75초 넘게 멈춘 구간, 첫 frame과 마지막 frame의 차이, 글이 frame 안에 있고 읽을 시간만큼 떠 있는지를 봅니다. `render`는 check를 통과한 뒤 고치지 않은 flow만 받아 `out/`에 `poster.png`, `flow.mp4`(30 fps, 끝에서 1.2초 멈춤), `flow.gif`(960 px, 15 fps, ffmpeg가 있을 때만), `texts.json`을 씁니다. 절차는 `skills/flow/SKILL.md`, theme 추가 방법은 `skills/flow/references/themes.md`에 있습니다.

## Style

`assets/styles/index.json`은 lemo-opuscar style 99개를 색, 글꼴, 바탕, 분위기, UI 적합도로 색인한 것입니다. service run은 `scripts/styles.mjs pick`으로 순위를 매기고 `proof`로 후보를 비교한 뒤 `apply`로 고른 style의 accent와 글꼴을 페이지에 적용합니다. plugin run은 `flow/themes`의 theme을 고르고 같은 이름의 style을 `apply`합니다.

## 개발

```
npm test
```

## 출처와 라이선스

이 플러그인의 code는 MIT입니다.

- storyboard와 style 선정 방식, style 99개의 문서(`assets/styles/library/`)는 [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar)에서 가져왔습니다. 그 문서들은 MIT가 아니라 CC BY-NC 4.0이며(`assets/styles/library/NOTICE.md`), 비상업 용도와 출처 표시 조건이 붙습니다.
- flow의 engine(`flow/core/lib.js`, `flow/themes/<slug>/engine.js`)은 lemo-opuscar의 MIT code를 고친 것이고, theme마다 있는 `STYLE.md`는 CC BY-NC 4.0입니다(`NOTICE`).
- 장면 처리 순서와 frame 규칙은 직접 실행해 본 도구들의 결과에서 얻었습니다: shotkit, mockupgen, snapframe, vanilla-tilt.js, react-parallax-tilt, drei, moceen, Monkr, studio-mcp, Github-README-Site-Preview, 그리고 app store screenshot 계열 skill들. 이 도구들의 code는 들어 있지 않습니다.
