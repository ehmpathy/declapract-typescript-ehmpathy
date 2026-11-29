# F4 — an own-source cycle exits 2, not dpdm's 1

## .the fork
- (a) exit 2 with `✋ ConstraintError` — the caller must fix their code (`rule.require.exit-code-semantics`)
- (b) exit 1, as `--exit-code circular:1` does today

## .taken
(a). a cycle in `src/` is the caller's to fix; a broken run (case=4) exits 1. a direct call (a cicd step, a route stone) then tells the two kinds of red apart by code. the class headers (`✋` vs `💥`) are the primary signal; the code is secondary.

## .rework
clean. every caller (husky, cicd, `npm run test`) treats any non-zero as a fail.

## .confidence
95%. the nested hop is verified (below); the doubt left is whether a caller prefers one fail code for every red.

## .where
`case=1`, `case=4`

## .verified at execution
the shipped `test:lint` aggregate, run as `pnpm run test:lint` (which runs `npm run test:lint:cycles` one hop down), exits exactly 2 on an own-source cycle and 0 on a tree whose only cycle is in a dep (pg-pool-patch case6 [t2] and [t1], asserted). one `pnpm run test:lint:cycles` exits exactly 2 on an own-source cycle and exactly 1 on a dpdm crash ([t2], [t3]); the grader alone exits 2 (grade.cycles.cjs case1). the code survives both hops.

## .verdict
ruled: taken (director, via the vision's approval). the approved vision names the code outright: `1.vision.yield.md` grades the repo's own source as **fail**, exit 2, and the case=1 and case=5 demos each assert `exits 2, with ✋ ConstraintError`. the wish's "fails …, as today" binds the fail, which is unchanged; the code is the vision's to set, and it set 2. the one doubt left, that a nested hop might swallow the code, is closed by the verification above. a revert to 1 stays a clean rework if the director prefers one fail code for every red.
