# Evidence review

A cited line that exists is not yet a line that backs the claim. Each claim is read against its cited lines by a reviewer who knows nothing about the run (G14). Only a repository run has this step.

1. `node S/review.mjs evidence <run>` writes `evidence.md` (each claim with the text of the lines it cites) and prints the hash.
2. Spawn a clean reviewer with the block below and the path of `evidence.md`, nothing else.
3. For a claim it rejected, cite the line that does say it, or change the claim to what the repository says. Run `review.mjs evidence` again and send it to a new reviewer.
4. Write `evidence-review.json` from the last reply, unchanged:

```json
{ "hash": "<from review.mjs evidence>", "shots": [{ "id": "02-intake", "verdict": "supports" }, { "id": "03-modes", "verdict": "not", "why": "..." }] }
```

A changed claim, citation or cited line changes the hash.

## Reviewer brief

> Read `<evidence.md>`. Each section is a claim made on a web page about a software tool, followed by the lines of the tool's own files cited for it. You have no other information and need none.
>
> For each claim decide whether the cited lines alone say what the claim says. `supports`: a reader of those lines would agree the claim is stated there. `not`: the lines are about something else, say less than the claim, are a heading or a table rule, or the claim adds a number or a promise the lines do not hold.
>
> Reply with one row per section and nothing else: the id, `supports` or `not`, and for `not` what is missing in one sentence.
