# Appeal

Done before any storyboard or scenario, and written to `appeal.json` in the run. A showcase persuades when it shows the thing a viewer would want and could not easily get elsewhere. A tour of every screen does not.

## 1. Viewer and job

- `viewer`: who opens this page and what they doubt. One sentence. ("명조를 하는 사람, 계산기는 많다고 생각함")
- `job`: what a user comes to the product to get done, in their words, and what it costs them without it (the spreadsheet, the wiki tabs, the manual steps, the time).

## 2. Candidates

List every capability: from the menus, the explore run, `features.md`, the fact sheet, or for a repository the skills, hooks and scripts. For each one answer four things.

| Field | Question |
|---|---|
| `by_hand` | What does a person do to get this without the product, and how long does it take? |
| `payoff` | What do they hold when it is done: a number, a ranking, a report, a decision? |
| `proof` | Which state of the screen shows that payoff with real values in it? |
| rarity | Does every product of this kind have it? |

The product's own words count as evidence. A line on its pages such as "아주 상세한 결과 보고서가 출력됩니다" says what its maker thinks the point is; start there.

## 3. Sort

- **core**: hard or slow by hand, and ends in a result the viewer can see. Computation, simulation, comparison, generated reports, anything the product works out for the user.
- **support**: needed to reach a core point but not the reason to come: databases, lookups, settings, pickers.
- **drop**: what every product of this kind has (lists, search, detail pages that restate stored data, login). It gets no scene.

Two tests for a core point. A point that fails either is support or dropped.

1. Could the same caption be written about a wiki page or a spreadsheet? Then it is not core. ("기초 스탯을 한눈에 본다" fails: a wiki shows that.)
2. Would a viewer who has never used the product say "I want that" from the scene alone?

At least 2 core points. If there are fewer, the analysis is not finished: operate the product further.

## 4. Reach the payoff

A core point is shown in its finished state, never as an empty form or a starting screen.

- Operate the service to the result: pick the inputs a typical user would (or keep its defaults), run it, wait for the result, open the deeper view (the breakdown, the report).
- Write that path into the shot's `actions`: `click_text` with `within` to press the right control, `ready: { "text": "..." }` to wait for the result, `scroll_text` to bring the result under the header.
- When the result is one panel of a busy screen, capture that panel as a part (`parts` on the shot) and compose it with the panel that explains it. The viewer should read the value without hunting for it.
- A result behind a login or a payment goes to the user as a question.
- For a repository the finished state is what the user holds at the end of the workflow (the report, the gate verdict, the generated file), drawn from the repository's own example or format. There is nothing to click: `proof` names the flow and the state inside it that shows the payoff ("gate flow에서 승인 뒤 선이 지나간 상태"), and the steps above about `actions` and `parts` do not apply.

## 5. Say it

- Claim: the outcome plus one real value from the screen ("콤보 한 번의 DPS 7,538이 바로 나온다").
- Caption: a verb and the benefit. Ask "so what?" of it twice; keep the last answer.
- Never caption what the screen is ("캐릭터 상세 화면"). Caption what the viewer gets.

## 6. Order

1. Hero: the strongest result, in its finished state.
2. First workflow shot: the same core point from the start, so the viewer sees how little it takes. For a repository this shot is the need (what goes wrong without the tool) and belongs to the core point it leads into, which may differ from the hero's.
3. The deeper results: the breakdown, the what-if, the report.
4. Supporting points last, and no more than a third of the workflow.

## 7. Agree

Show the table (point, kind, by hand, payoff, proof) to the user before the storyboard. They know which point sells; a point they promote or cut is final.

## appeal.json

```json
{
  "viewer": "...",
  "job": "...",
  "points": [
    { "id": "dps", "kind": "core", "title": "...", "by_hand": "...", "payoff": "...", "proof": "..." },
    { "id": "db", "kind": "support", "title": "...", "payoff": "...", "proof": "..." }
  ]
}
```

Every hero and workflow shot carries `"appeal": "<id>"`. G11 checks: at least 2 core points, each with `by_hand`, `payoff` and `proof`; the hero and the first workflow shot show core points; every core point has a shot; a core shot of a live service has `actions` (or the point has `"static": "<why the address alone opens the finished state>"`); supporting points take at most a third of the workflow.
