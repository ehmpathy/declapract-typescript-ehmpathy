# F3 — decline four 5.1 review points, each with its evidence

## .the fork

the 5.1 lanes raised points (four at first, more by round 3; the file name keeps its first count) whose fix i judge to cost more than it buys in a p0 config fix. take each, or decline each with a reason a reviewer can check.

## .taken: decline, per point

| point | lane | why declined | evidence |
|---|---|---|---|
| a cold cli could flake past jest's 5s default | r10 | the default is not in force | `jest.integration.env.ts:8` — `jest.setTimeout(90000)`; each spawn is bound at 60s, so the spawn bound fires first |
| move "read two files and compare" into a shared leaf | r11 | two copies, one line each (`husky/`, `conventional-commits/`); a shared leaf for two one-liners is the premature lift `rule.prefer.wet-over-dry` warns of. the dream `self-plan-gate-for-every-practice` names the real cure, which retires both copies | `getOneFileText` + one `toEqual` per file |
| `const MAX_LINE = 140` in the template config | r11 | the template is checked by EQUALS in every consumer, so any byte change there makes every consumer's `declapract plan` flag a fix — a contract ripple for a cosmetic gain, outside this wish | `declapract-default-check-equals.md`; the config has no `.declapract.ts` |
| a nitpick whose rule, text, and snippet all read `placeholder` | r2, round 2 | it names no code, so no repair exists | `...i002...r002._.given.by_peer.mech-failhides.report.md` |
| a committed red-scenario test for the drift clamp, via an extracted compare op | r10, round 3 | the clamp is one `toEqual`; jest prints the diff on a red, and the title carries the sync command, so a tidy that drops the hint is a visible title edit in review. a test of `toEqual` would test jest | the bite run in the 5.1 yield: root put back to HEAD → red |
| clamp the root `test:commits` command to the template's | r11, round 3 | the two differ today (`npx`, quote), so a clamp is red until a sync, and the sync edits root `package.json`, which #861 edits too — the conflict the route set out to avoid. `[case3]` runs both commands as shipped, so a break in either reds now | the dream `self-plan-gate-for-every-practice`; vision `.what is awkward` |
| the snap lacks the root `[case3] [t1]` key, so `--ci` reds | r1, round 3 | false: the key is present. the review read the snap before the last resnap | `__snapshots__/commitlint-squash-body...snap:301` — `given: [case3] the root test:commits command ... when: [t1] ...`; 8 `[case3]` keys in all |
| edit the vision so it says how the root is covered, and that the cause config adds the body rule | r8, r9, r10, rounds 1–4 | `1.vision.yield.md` is the human-approved record of stone 1; an edit risks a rewind of that approval on a p0. the execution yield, which a reader of the built work reads, says both truths | `5.1.execution.from_vision.yield.md` — `.how the root is covered`, `.deviation from the vision` |
| move the squash fixtures to a module | r11 | one file reads them; locality wins, and a test asset beside `src` code is the shape `rule.forbid.test-assets-in-src` steers away from | the fixtures are used only in `commitlint-squash-body...test.ts` |

## .rework

clean: each is a local edit to one test or a one-line config change, should a human prefer it.

## .confidence

85%. the lowest is MAX_LINE (75%): a human may prefer the const and accept the consumer ripple in a later release.

## .where

`.reviews/peer/5.1.execution.from_vision._.review.i002.*.r010` and `.r011` takens.
