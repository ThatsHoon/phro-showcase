# Origin

The page opens with the hero and then one cut of words: why this was made. It is there so the viewer meets a person before the features. G3 fails a run without it.

## Where the words come from

1. Ask the maker: "이걸 왜 만들게 됐나요? 그때 뭐가 불편했나요?" One question, their answer in their own words.
2. If they point to something already written (a README, an about page, a post), take it from there and cite `path:line` or the URL.
3. Never write it for them. No motive, feeling or anecdote that the maker did not say. If there is no answer yet, stop and ask; do not build with a guess.

## Shape

- 2 to 4 short paragraphs, first person, past tense: what was happening, what was annoying or missing, what they decided to make. An optional one-line title.
- Plain and unhurried. Keep the maker's wording, including rough edges. Trim only repetition and anything private.
- No praise of the product, no numbers, no feature list, no slogan, no "그래서 탄생했습니다". The features speak later in the page.
- No picture in this cut. Words only.

## case.json

```json
"origin": {
  "title": "one line, optional",
  "body": ["paragraph", "paragraph"],
  "by": "who is speaking, as they want to be named",
  "source": "사용자 답변 2026-12-05, or README.md:12"
}
```

The lines go through the copy review with the rest. A finding on a line the maker said in exactly those words is kept, with `kept: "만든 사람의 말 그대로"`; a finding on your trimming is fixed.
