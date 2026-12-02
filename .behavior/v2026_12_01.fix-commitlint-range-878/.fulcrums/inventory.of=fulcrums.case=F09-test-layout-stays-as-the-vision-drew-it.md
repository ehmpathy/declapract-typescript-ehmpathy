# F09 — the squash-body test file and the adopter fixture keep their names and place

- **fork:** a peer reviewer asks to move the git scene builders and runners into `.test/`, to split the range cases into their own test file, and to rename the adopter fixture
  - (a) restructure the test layout in this pull
  - (b) keep the layout: the range cases stay in the squash-body test beside the commit-body cases, and the fixture keeps its name
- **taken:** (b)
- **why:**
  - the wish is nano: a one-line command fix and its clamp. a test restructure of a 700-line file is a larger change than the fix it rides with
  - one shared reader already moved to `.test/getOneTestCommitsCommand.ts`, where two other tests needed it; a builder that one file uses has no second reader to move it for
  - the fixture name says what it is: a repo whose `test:commits` grades from the last tag. the adopter-upgrade test names the fixture's role in its header
- **revisit when:** the first of the two caught dreams (grade pull titles before squash; root changed since `origin/main`) needs the git scene builder: move `genRepoWithPull` to `.test/` and the range cases to their own test file then
- **rework:** clean. the move is a rename of files and imports, with no change in what the cases assert
- **confidence 80%, why not higher:** the file is long, and the next range case adds to it
- **where:** `src/practices/conventional-commits/commitlint-squash-body.declapract.integration.test.ts` · `src/practices/conventional-commits/.test/assets/repo-with-last-tag-range/`
- **verdict:** open
