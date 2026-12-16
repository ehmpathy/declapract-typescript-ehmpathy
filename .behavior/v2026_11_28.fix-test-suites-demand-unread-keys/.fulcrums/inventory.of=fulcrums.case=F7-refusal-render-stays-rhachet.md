# F7: the own-key refusal render stays rhachet's

## .the fork
the ergonomist reviewer flags two traits of the refusal a human sees on an absent own key: rhachet's trailer `hint: use mode: 'lenient' if partial results are acceptable` (wrong advice for an own key), and one absent key named per run (each keyed source exits on its first refusal).
- (a) keep rhachet's refusal as is; snap it; catch the fix upstream
- (b) source each own key lenient, collect the absent ones, and throw one practice-side ConstraintError that names all of them

## .taken
(a). (b) re-implements rhachet's grant decision in the template: `is-optional-if-has` waivers, vault status, the per-key tip. a second copy drifts from rhachet's (the same reach F1 ruled against). the hint and the one-per-run limit are rhachet's text and control flow; the reseed dream `v2026_11_28.reseed.rhachet-keyrack-source-strict-over-own-keys` carries both upstream. the real block is now snapped (`useKeyrack-own-key-gate.declapract.integration.test.ts`), so drift is visible in review.

## .rework
clean: once rhachet ships a fix, the template needs no change; if the director prefers (b), it lands inside the strict branch of `useKeyrack` alone.

## .confidence
80%. the open part is how much a multi-own-key repo pays in re-runs before upstream lands.

## .where
`src/practices/tests-node/best-practice/src/.test/useKeyrack.ts`, the strict branch.

## .verdict
open — for the director at the end.
