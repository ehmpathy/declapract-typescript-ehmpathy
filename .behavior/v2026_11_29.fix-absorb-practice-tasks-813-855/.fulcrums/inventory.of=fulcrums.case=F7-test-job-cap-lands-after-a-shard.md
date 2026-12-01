# F7 — #831: the 7-min cap lands as asked, with its measured margin named

## .the fork
- ship `timeout-minutes: 7` on every `test-*` job, as #831 asks
- ship a looser cap (e.g. 10) on the shard lanes, and 7 on the fast lanes

## .taken
7 on every job, as asked. #831's own rule is that a job that cannot answer in 7 min is a defect to split, never a reason to raise the cap, and the shard seam (`jest.*.shards.jsonc`, `dynamic.shards`) already ships.

the measure says the cap bites on day one:
- rhachet-roles-ehmpathy, green run 46261758546: the one dynamic acceptance shard ran 6m36s, a 24 s margin; integration shards ran 1m03s to 3m48s
- this repo's own `test-integration` ran 5m58s to 6m45s in three green runs, though this repo's `.github/workflows/.test.yml` is not the template's (`diff -q` differs, no shards file), so the cap does not reach it this release

so an adopter near the line goes red on variance after the upgrade, with github's timeout line and the cap's comment, which names the cure: raise `dynamic.shards` by one. that is consumer-fixable in one number. the release notes name rhachet-roles-ehmpathy's acceptance lane as the known case.

## .rework
clean: one number per job.

## .confidence
60%. low because two of two measured repos sit within ~60 s of the cap, and the cost of a too-tight cap is a red on a healthy suite.

## .where
`src/practices/cicd-common/best-practice/.github/workflows/.test.yml`.

## .verdict
ruled 2026-11-30 by the director: the lean stands. the 7-min cap ships; the pr body names rhachet-roles-ehmpathy's 6m36s lane and its cure, `dynamic.shards: 2`.
