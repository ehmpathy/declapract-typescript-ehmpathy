# F9 — the below-the-floor path is walked through jest, not the real cli

## .the fork

- the 5.3 frictionless review asks for a real cli runthrough of each critical path. case=1 (an
  adopter at `0.1.5`) is the critipath. `declapract.walk` seeds only a bare repo, and
  `npx declapract plan|apply` is not paved alone
- options: (a) add `--seed-dep <name>@<version>` to `declapract.walk` now, and walk case=1 through
  the cli · (b) walk the absent path through the cli (`--usecase lambda-service`), prove case=1 and
  case=2 through the floor suite's `executePlan` / `executeApply` on a temp repo, and catch (a) as a
  dream

## .taken, why

- (b). the cli is a thin wrapper: `declapract plan` and `apply` call the same `executePlan` and
  `executeApply` the floor suite calls, on a real temp adopter, and the plan text the suite snaps is
  the text the cli prints
- (a) moves the walk's help snapshot and its acceptance cases (`repoSkills…[case8]`, `[case10]`), a
  ripple outside a dep-floor pr that the CLEAN test refuses (`rule.always.fix-forward-under-scouts-honor`)

## .rework

- clean: one flag in one skill, one acceptance case, one re-snap; no caller depends on its absence

## .confidence: 88%, why not higher

- the cli adds config load and stdout routes the jest path skips. the walk proves those for the
  absent cell on the same build, so the gap is the seed only, but it is a gap

## .where

- `review/self/for.5.3.verification._.has-critical-paths-frictionless.md`
- dream: `.dream/v2026_12_07.feature.declapract-walk-seed-dep.md`

## .verdict

- awaits council
