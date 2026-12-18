# F01 — the ghlitch floor raise stays out of this pr

## .the fork
- A: this pr raises only `declastruct-aws` in `cicd-service` (the wish's bound)
- B: this pr also raises `rhachet-roles-ghlitch` in `rhachet/best-practice/package.json` (today `0.3.0`), once ghlitch ships a pin of the #145 release

## .taken
A. the wish bounds the diff to the one minVersion line. B waits on a third release (ghlitch), which would stall this pr past the moment #145 ships, against the wish's "live at the same time as the fix".

## .rework
clean: B is one more minVersion line plus the `rhachet` snapshots that assert `0.3.0` (`src/practices/rhachet/__snapshots__/.declapract.integration.test.ts.snap:37`). it fits a follow-up pr with no ripple to this one.

## .confidence — 60%, why low
the wish's outcome (adopters stop `TargetNotConnected` on the first ci job after a wake) is NOT reached by A alone: the ci tunnel runs ghlitch's own `declastruct-aws@1.5.2`, and none of this repo's tunnel steps (`.deploy-sls.yml:117`, `.sql-schema-control.yml:88,157`) wake through the root copy. A is near a no-op for the stated symptom. the commander may prefer one pr that waits for ghlitch.

## .where
`1.vision.yield.md` § evaluation; `1.vision.experience.case=2.ci-tunnel-via-ghlitch-still-races.md`.

## .verdict
ruled A by the commander (S01): ship this pr the moment the #145 release is on npm; do not wait for ghlitch. the ghlitch bump is a follow-up the commander dispatches, conditional on a read that proves ghlitch loads its own copy.
