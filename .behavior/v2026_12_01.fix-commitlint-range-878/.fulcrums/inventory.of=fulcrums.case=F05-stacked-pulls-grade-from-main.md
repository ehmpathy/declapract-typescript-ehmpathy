# F05 — a stacked pull grades from main, not from its parent pull

- **fork:** a pull B cut from pull A's branch. the wish promises no pull reads red for a commit it did not author; for B, that promise fails
  - (a) accept: B's range runs from main and includes A's commits
  - (b) read B's true base from a `pull_request` event (`GITHUB_BASE_REF`), which `test.yml` does not subscribe to
  - (c) a declared base override in the command
- **taken:** (a), demoed as case=8
- **why:**
  - the commit check runs on `push`, which carries no base branch
  - measured 2026-12-01: 0 of 2,184 pulls across five provisioned repos (`declapract-typescript-ehmpathy` 500, `rhachet` 500, `rhachet-roles-ehmpathy` 500, `rhachet-roles-bhrain` 394, `rhachet-roles-bhuild` 290) target a base other than `main`
  - A's commits are graded on A's own pull, so a red on B names a real defect that A must fix anyway, and it never passes in silence
  - (b) changes the trigger of a shared workflow, which is out of nano scope
- **rework:** clean. the range anchor is one token
- **confidence 85%, why not higher:** the five repos are the busiest, not all of them; other orgs were not swept. and the wish's promise is literal, so the wisher may prefer (b) despite the frequency
- **where:** `case=_.md` (on-parent-pull entries); `case=8`; yield `.evaluation`
- **verdict:** ruled by the wisher at vision approval, 2026-12-01: (a) stands. a stacked pull grades from main; no `pull_request` trigger in this round
