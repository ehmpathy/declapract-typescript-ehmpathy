# F2 — a peer lane blind to `.json` cannot see a version-pin change

## .the fork

- the `behavior-intent-coverage` lane (execution, round 1) raised blocker.1: "the practice floors
  are absent from the diff; only the snapshots moved"
- its own header names its scope: `diffs: since-main`, `paths: **/*.{ts,sh,md,snap}`,
  `join: intersect`. every `.json` file is outside it, so the three `package.json` edits never
  reached the reviewer
- options: (a) concede and "fix" — but the floors are already in the diff; there is no code to
  change · (b) widen the lane's glob in the guard — the root-cause fix, but the guard is sealed and
  `rhx route.mutate grant get` → `blocked` · (c) dispute with evidence, and name the guard edit a
  human can grant

## .taken, why

- (c). the claim is false on the record:
  `git diff src/practices/environments/best-practice/package.json` → line 5 `0.1.5` → `0.1.7`;
  `git diff src/practices/logs/best-practice/package.json` → line 3 the same;
  `git diff package.json` → `"sdk-environment": "0.1.7"`
- and its downstream inference is false too: the suites that own the snapshots pass (environments
  21, logs 12), which could not happen if the source still said `0.1.5` — the clamp run proves a
  `0.1.5` source turns the logs suite red

## .what the blind lanes' verdicts are worth

- every l1 lane globs `**/*.{ts,sh,md,snap}`, so an l1 `approved` says naught about the floors,
  only about the snapshots and prose. the floors were read by the two l3 lanes, which work from
  the whole diff: both confirm the floors, the snapshots, and the root pin read `0.1.7`
- the new floor suite (`environments/sdk-environment-floor`) is the evidence that does not depend
  on any reviewer's glob: real plan + apply against the declared floor

## .rework

- clean. if the council rules the lane must see `.json`, a human runs
  `rhx route.mutate grant allow`, then the lane's `--paths-with` gains `**/*.json` and it re-runs.
  no code changes either way

## .confidence: 99%, why not 100

- certain the claim is false. the 1% is whether the council wants the lane re-run on a widened glob
  before passage, rather than a verdict on the record

## .where

- `.reviews/peer/5.1.execution.from_vision._.review.i001.*.r008._.given.by_peer.behavior-intent-coverage.report.md`
- the template-level gap is caught: `dreams/v2026_12_07.reseed.behaver-lanes-blind-to-json.md`

## .verdict

- awaits council
