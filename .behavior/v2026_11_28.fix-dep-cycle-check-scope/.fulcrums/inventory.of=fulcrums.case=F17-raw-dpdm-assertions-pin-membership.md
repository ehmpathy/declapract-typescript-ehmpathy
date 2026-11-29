# F17 — tests on raw dpdm output pin which files form a loop, never its order or blank lines

## .the fork
- (a) a test that reads dpdm's own report or the gate's raw run output pins which files form each loop, and the verdict lines with blank lines cut. the grader's own suite pins its exact stdout, blank lines kept
- (b) pin the start file of each raw loop, and every blank line of the raw run output

## .taken
(a). dpdm starts each loop at whichever member its walk met first, and that start shifts from run to run (cell c25). a test on the start would flake, not catch a defect. a real install's raw output also carries pnpm's and dpdm's own blank lines, and those vary with the tool versions. the layout the adopter reads is the grader's, and `grade.cycles.cjs.declapract.integration.test.ts` snaps it byte for byte, blank lines kept. a stray blank line in the tree shows there.

## .rework
clean. a tighter pin is a test edit in two suites, with no change to the grader or the command.

## .confidence
88%. the doubt left is whether a reviewer wants the raw runs to pin the layout as well, at the cost of churn on each tool bump.

## .where
`persist-with-rds/pg-pool-patch` case6 (`asCycleCheckLines`, the [t1] report check) · `lint/grade.cycles.cjs.journey` (`asVerdictLines`)

## .verdict
open (best-guess stands; awaits review)
