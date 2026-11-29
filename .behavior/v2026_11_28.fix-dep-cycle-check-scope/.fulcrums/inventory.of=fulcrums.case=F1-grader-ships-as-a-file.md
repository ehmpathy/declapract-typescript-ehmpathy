# F1 — the grader ships as a file in the adopter repo

## .the fork
where does the logic that splits dpdm's cycles by location live?
- (a) a file the lint practice declares: `.dpdm/grade.cycles.cjs`, run by `node` after dpdm
- (b) a `node -e` inline in the `test:lint:cycles` command
- (c) a small published package (e.g. `dpdm-grade`) the practice adds as a devDep

## .taken
(a). the logic needs a parse, a path split, a package.json read per dep, and a treestruct render: too much for (b), which would be decode friction in a json string no one can test. (c) adds a release surface and a repo for ~80 lines. (a) is a plain file the practice owns, testable from `__dirname` the way `lint-cycles-command` tests the command today, and an adopter can read it.

## .rework
clean. the gate's contract (exit code, output) does not change across (a) and (c); a later move to a package swaps one path in the command.

## .confidence
70%. `.cjs` in a typescript repo is unusual; a reviewer may prefer a `.ts` run via a loader the adopter already has. the dir name `.dpdm/` is also a guess.

## .where
`1.vision.yield.md` § the contract

## .verdict
ruled by the director at vision approval (seed S1): (a) stands — the shipped `.cjs` grader.
