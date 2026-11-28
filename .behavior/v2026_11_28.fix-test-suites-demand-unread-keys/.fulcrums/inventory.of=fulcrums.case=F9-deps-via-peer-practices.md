# F9: tests-node takes `yaml` from the lint practice, as it takes `rhachet` and `helpful-errors` from theirs

## .the fork
the template now imports `yaml`. two level-3 reviewers ask tests-node to declare it.
- (a) leave `yaml` to the `lint` practice, which already declares it for every node usecase
- (b) declare `yaml` in `tests-node/best-practice/package.json` too

## .taken
(a). the template already imports `rhachet/keyrack` and `helpful-errors`, and tests-node declares neither: each arrives from the practice that owns it (`rhachet`, `errors`) in the usecase chain that carries tests-node. (b) would make `yaml` the one dependency with two declarers, and split its version pin across two practices. `typecheckBestPracticeTemplates` compiles the template in all 79 usecases, so no usecase lacks it. the same reason covers the rhachet floor: the `rhachet` practice owns `minVersion('1.49.2')`.

## .rework
clean: one line in `tests-node/best-practice/package.json` if the director prefers each practice to declare its own imports; then `rhachet` and `helpful-errors` would want the same.

## .confidence
85%. the open part is whether the repo wants per-practice self-sufficiency over one declarer per dependency.

## .where
`src/practices/tests-node/best-practice/package.json` (unchanged)

## .verdict
open — for the director at the end.
