# F04 — the long-footer clamp, under warn-140

- **fork:** the wish's clamp says a long-footer commit on the pull reads red. under #886 (`footer-max-line-length: [1, 'always', 140]`), a long footer warns and exits 0
  - (a) prove the range with an error-grade defect (malformed header). assert a long footer on the pull shows its `⚠`
  - (b) re-raise the footer rule to error, which reverses #886
  - (c) assert red on a long footer, which fails under the shipped config
- **taken:** (a)
- **why:** the wish's intent is that the check reaches the pull's own commits and only those. an error-grade defect proves both sides with teeth: the same scene reds under the old range. (b) is out of scope and reopens #860's cause
- **rework:** clean. the clamp's fixture swaps
- **confidence 70%, why low:** the wish names the footer literally; the wisher may have meant (b)
- **where:** `case=1`, `case=2`; `commitlint-squash-body.declapract.integration.test.ts` `[case3]`
- **verdict:** ruled by the wisher at vision approval, 2026-12-01: (a) stands. the clamp proves the range with an error-grade defect; a long footer on the pull shows its `⚠`
