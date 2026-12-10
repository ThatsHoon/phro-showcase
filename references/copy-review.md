# Copy review

Every line a visitor reads (tagline, titles, captions, bodies, labels, takeaways) is read by a reviewer who knows nothing about the run, and rewritten until that reviewer finds nothing. The writer cannot do this alone: text reads natural to the one who wrote it. G12 fails a build whose text was not reviewed as it stands.

## How the text reads

Write for a visitor who has never used the product and gives each line one read. Rough and easy to picture beats exact and complete.

- Say what happened in everyday words, in one or two short sentences. "네 번 다 올랐는데도 채택을 미뤘습니다", not "seed 4쌍의 delta 평균은 +0.0471이고 95% CI가 0을 걸쳐 undecided로 기록했습니다".
- Keep out of captions, bodies, the tagline and takeaways: names of runs, files, functions, topics and tables, statistics and domain terms the visitor would have to look up, version numbers, and strings of figures.
- A number stays only when it is the point of the line ("전송량이 97% 줄었습니다"). The exact values live in the image, the outcome tiles and the `claim`.
- `claim` is the exception: it is the image's alt text and what the evidence review checks, so it stays exact. The body under it says the same thing the way you would tell a friend.
- When a term cannot be avoided, say what it does in the same sentence.

## Loop

1. `node S/copy.mjs <run>` writes `copy.md`: one line per text with its key, and prints the hash of the text.
2. Spawn a clean reviewer: a fresh subagent that inherits no conversation. Its brief is the block below and the path of `copy.md`, nothing else. Do not tell it what the product is beyond what `copy.md` says, which lines you doubt, or what you expect.
3. Rewrite every line it flagged. Keep what happened true; drop detail the visitor does not need (see above). A rewrite must still pass the caption rule (30 characters, a verb and what the viewer gets).
4. Run `copy.mjs` again and send the new `copy.md` to a new clean reviewer, not the same one: the first has seen the old text.
5. Stop when a round returns no finding, or after 3 rounds. `findings` counts the flagged rows; a `SET:` pattern counts as one more. If the third round still found something, fix it and send only those lines to one more reviewer; a line no reviewer has read after its last edit is listed in `"unreviewed": [keys]`, and the build stops while that list is not empty (G12). A finding you decide to keep (the service's own wording, a proper noun) is recorded with the reason.
6. Write `copy-review.json`:

```json
{ "hash": "<from copy.mjs>", "rounds": [{ "findings": 7, "fixed": 7 }, { "findings": 0, "fixed": 0 }],
  "open": [{ "key": "tagline", "why": "...", "kept": "the service's own slogan" }] }
```

Any edit to the text after this changes the hash, and the changed lines go through the loop again.

## Reviewer brief

Send this text as it is, with the file path in place of `<copy.md>`.

> Read `<copy.md>`. It is the text of a web page that shows off a product, one line per text, each with a key in backticks. You have no other information and need none.
>
> Find every line that reads as written by an AI model and not by a person who makes and uses this product. Judge each line in the language it is written in. Mark a line when it shows any of these:
>
> 1. Translated phrasing: a sentence built in another language's order, nominal chains ("~의 ~의 ~"), passive where a person would say it actively, "~을 통해", "~에 대한", "~함으로써", "~를 제공합니다", "~가 가능합니다".
> 2. Vocabulary nobody says aloud: words chosen to sound precise or elevated where a plain everyday word exists, invented compounds, a term the product's users would not use for that thing.
> 3. Empty claims: a line that could sit on any product's page unchanged ("한눈에", "손쉽게", "직관적으로", "효율적으로", "강력한", "다양한", "최적의"), praise with no fact in it.
> 4. Mechanical shape: every line the same length and ending, three items where the content has two or four, pairs built for symmetry ("A는 물론 B까지"), a colon or dash joining two half-sentences, a line that announces what the next one says.
> 5. Explaining instead of saying: a caption that describes the screen ("~하는 화면입니다"), a body that repeats its caption in more words, a hedge with no uncertainty behind it.
> 6. Register slips: endings that change between neighbours (합니다/한다/해요) without reason, a stiff formal line next to a casual one, English kept where the users say it in their language or the reverse.
> 7. Too much detail for a first read: names of runs, files or functions, unexplained statistics or domain terms, or several exact figures in a row where one plain sentence would say what happened. Lines whose key ends in `.claim` are exempt.
> 8. Anything else that made you stop and think a person would not have written it. Say what.
>
> Do not rewrite for taste and do not flag a line for being short or plain: plain is the goal.
>
> Reply with one row per flagged line and nothing else: the key, the words that gave it away quoted exactly, the number of the reason above, why in one sentence, and how a person who uses the product would say it. If no line qualifies, reply `NONE`. After the rows add one line, `SET:`, naming any pattern that only shows across lines (same ending everywhere, same rhythm), or `SET: none`.

## Rewrite rules

- Say it the way the product's users say it to each other. Take the words from the service's own screens.
- One fact per line, in words a first-time visitor knows. If a line has none, delete the line.
- Vary the endings and lengths where the reviewer named a set pattern; do not vary them at random.
- Never fix a flagged word by swapping in a synonym of the same kind. Change what the line says.
