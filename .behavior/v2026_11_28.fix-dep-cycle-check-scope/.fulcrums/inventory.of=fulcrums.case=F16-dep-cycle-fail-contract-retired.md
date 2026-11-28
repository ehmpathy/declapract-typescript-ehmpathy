# F16 — the contract "a dep cycle fails the gate" is retired, not relaxed

## .the fork
tests that once asserted a red gate on a dep cycle now assert green: `pg-pool-patch` case6 [t1] (exit 1 → 0), three `typecheckBestPracticeTemplates` usecases (status 1 → 0), and the own-cycle exit (dpdm's 1 → the grader's 2, F4). a test-intent reviewer reads each flip as a weakened test.
- (a) the flips are the wish: retire the old contract on record, and keep each guarantee the old tests stood for
- (b) revert the flips and keep a dep cycle red

## .taken
(a). the wish is the scope fix itself: grade own source only, list dep cycles without a fail. the director approved the vision that says so (`1.vision.stamp`); cells c03, c04, c06 demo a dep cycle that passes. the 5.1 yield names the retired contract by its test (`## replaced contract`), and the pr draft names both flips under `## proof`.

what the old tests stood for is still true, each proven:
- an own cycle still fails: `pg-pool-patch` case6 [t2], `grade.cycles.cjs` case1, the journey suite [t1]
- the pg-pool patch still cures the loop: the dpdm report in case6 [t1] still has the file-level `pg/lib/index.js ↔ pg-pool/index.js` loop without the patch, and [t0] has none with it

## .rework
dirty. (b) reverses the wish: the grader, the command, the vision, and every snap built on it.

## .confidence
97%. ruled in effect by the vision's approval; recorded here so a test-intent lane can cite it.

## .where
`pg-pool-patch` case6 · `typecheckBestPracticeTemplates` snap · `lint-cycles-command` case1 · 5.1 yield `## replaced contract` · peer review 5.3 i001 r8, i002 r12

## .verdict
ruled: taken, by the director's approval of the vision.
