# F4 — decline 5.3 review points, each with its evidence

## .the fork

the 5.3 lanes raised points whose fix either cannot run on this seat or costs more than it buys in a p0 config fix. take each, or decline each with a reason a reviewer can check.

## .taken: decline, per point

| point | lane | why declined | evidence |
|---|---|---|---|
| case=4 (an open pr cut before the fix) has no test | r4 | its cure is a github ci rerun on a branch, outside any local test. its cause is tested: `[case2]` [t0] [t2] reproduce #860's exact ✖ under the pre-sync config. the cure is proven where it lives, by #860's and #861's checks, read after merge and reported to the director | `5.3.verification.yield.md` journey entry case=4; `[case2]` FOOTER_RED_860 |
| no `.acceptance.test.ts` for these journeys | r4 | this repo tests a practice's behavior via `.declapract.integration.test.ts` beside it, with real cli spawns and snapshots; its acceptance suites cover the declapract plan/apply pipeline as a whole, and they passed (336) with this change | `.agent/repo=.this/role=any/briefs/rule.require.declapract-integration-tests.md`; `rhx git.repo.test --what acceptance` run in this round, 336 passed |
| `npm run test:commits` on this repo is owed to ci, not run locally | r4 | a raw `npm run test:commits` or `npx commitlint` is not a sanctioned command on this seat; the director declined the ask. `[case3]` runs the root command, byte for byte, under `sh -c`, over a real git range with the #843 squash. the real-repo run is the pr's `test-commits` check, read green before the pr is called green | `[case3]` the root test:commits command, [t0]–[t3]; the reply cites the check |
| stderr is never snapped | r4 nitpick | commitlint writes its report to stdout. a run that cannot load fails fast: `runCommitlint` throws `MalfunctionError` with stderr attached on an empty stdout or a dead child, so a stderr-only failure never passes silently | `runCommitlint`, `runTestCommits` guards |
| root-command snaps run under the template config, and repeat the template's | r10 nitpick, round 2 | the drift clamp ties the root config to the template byte for byte, and now snaps the root text, so a separate root-config run reads the same bytes. the twin snaps prove the two shipped commands agree; a red in one names its command | `self-application…test.ts` [t0] [t1] |
| other template rules (`type-enum`, `header-max-length`, `subject-exclamation-mark`) have no verdict snaps | r10 nitpick, round 2 | this diff does not touch them; the reviewer graded it advisory. a sweep of the whole config is beyond the p0 | the template diff is two comment lines plus the extant rule |
| no test of a consumer with a stale config | r10 nitpick, round 2 | the file has no `.declapract.ts`, so its check is `EQUALS`. the adopter walk shows the full path: plan `FIX_AUTOMATIC commitlint.config.js` → apply → final plan `NO_CHANGE` | `.log/declapract.walk/npm-package/{1.plan,2.apply,4.plan.final}.log`; `declapract-default-check-equals.md` |
| the #843 body repeats across 7 snaps | r11 nitpick, round 2 | each snap is the cli's verbatim stdout, the input echo included; a trimmed snap would no longer prove what the cli printed for that range | `rule.require.snapshots` — snap the real output |
| `package.json` and the lockfile bumps look like scope creep | r12 nitpick, round 2 | they are pre-session harness bumps, not part of this pr: the commit stages named paths only, and the pr diff is read before the push | the staged path list in the commit step |
| no journey for a repo with no tag at all | r10 nitpick, round 3 | outside the wish; the `rev-list --max-parents=0` fallback shipped before this diff and this pr does not touch it | the reviewer's own note: "outside the wish and shipped before this diff" |
| the `.agent/.actors/**` settings changes are unrelated | r12 nitpick, round 3 | live harness config, never staged: the commit names its paths, and the pr diff is read before the push | the staged path list in the commit step |
| the two `[case3]` loops build twin git repos | r4 nitpick | each command gets its own repo, so a defect in one cannot leak into the other's verdict; the whole suite runs in ~10s | scoped run: `19 passed`, 9–10s |

## .rework

clean: each is a local edit to one test, should a human prefer it.

## .confidence

85%. the lowest is the local `test:commits` run (75%): a human may prefer a sanctioned local form of it; the pr check stands in.

## .where

`.reviews/peer/5.3.verification._.review.i001.*.r004` taken.
