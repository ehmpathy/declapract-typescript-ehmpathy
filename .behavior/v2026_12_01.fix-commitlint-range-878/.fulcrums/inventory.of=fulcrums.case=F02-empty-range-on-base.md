# F02 — HEAD on main grades 0 commits

- **fork:** on main, grade 0 commits · grade HEAD alone · keep the last-tag range on main only
- **taken:** 0 commits. it falls out of the merge-base range with no branch in the command
- **why:** each commit on main entered through a pull whose own commits passed. a last-tag range on main would let one squash body stall every deploy until the next tag, which is the same defect one hop over
- **rework:** clean. a base-branch case in the command
- **confidence 75%, why low:** a squash (github composes it, its header from the pull's title) is then graded nowhere. the wisher may want it graded at deploy. a red at deploy, after merge, is too late to fix the title, so the caught dream (a title check before merge) is the better home
- **where:** `best-practice/package.json`; `case=5`
- **verdict:** —
