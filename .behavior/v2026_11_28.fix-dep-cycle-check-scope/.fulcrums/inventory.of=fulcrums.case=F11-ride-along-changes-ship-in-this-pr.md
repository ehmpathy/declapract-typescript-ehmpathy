# F11 — the ride-along changes ship in this pr, declared, not split out

## .the fork
the branch carries changes the wish does not name:
- the `test-fns.temp.free` skill, its `boot.yml` ref, and `repoSkills` case8 and case9
- the `declapract.walk` skill's cleanup, `--keep`, refusal steps, and `repoSkills` case10 (the walk is this wish's proof tool; the catalog flags it in `case=_` `.outside this catalog`)
- test-fns autoprune `globalSetup` / `globalTeardown` in all three jest configs
- the rhachet and role bumps, `declapract` 0.13.27, the self devDep, the `prepare:rhachet` flags, and the lockfile and actor settings they regenerate
- the root `.husky/check.lockfile.sh` pnpm line (F8)

two peer lanes (r10, r11) asked to split them out.
- (a) keep them here, each declared in the yield and the pr body, with its reason
- (b) move them to a separate chore pr, and keep this pr to `lint/**`, `pg-pool-patch`, and `typecheckBestPracticeTemplates`

## .taken
(a), each for its own reason:
- the skill and the autoprune wire answer a director fire (disk at 86% from temp dirs `/tmp/test-fns` never freed). the integration suites this wish added wrote those dirs; the wire frees them at suite end
- the rhachet and role bumps came from `npm run upgrade:rhachet` on this branch, before the wish's work; they carry the review guards this route ran under
- the husky line is the practice's own self-application (F8)

## .rework
clean. each group is its own set of files, with no caller in the lint work; a split is a cherry-pick per group onto a chore branch.

## .confidence
75%. a reviewer who reads the pr by its title will meet unrelated files; the yield and pr body now name each group, but a split pr reads cleaner.

## .where
yield `## what changed` · `.foreman/draft.pr-body.md` `## also in this pr` · peer review r10 item 1, r11 blocker 1

## .verdict
open — for the director.
