# F10 — #842: the replan subset check keys on resource + action, widened only for a half-made create

## .the fork
- key on class + slug + action alone: a gate `CREATE` that a partial apply left half-made returns as a fresh `UPDATE`, and halts; the failed-only rerun the vision promises does not converge for that resource
- key on class + slug alone: a fresh change to any resource the gate showed as changed may apply, whatever its action, so a reviewed `UPDATE` that returns as a `DESTROY` or `REPLACE` applies unreviewed
- key on class + slug + action, plus one widen: a gate `CREATE` also admits a fresh `UPDATE` of the same resource

## .taken, why
the third. a destructive action the reviewer never saw is the case #842 must refuse, so the action is part of the key. the one widen is the half-made create, which moves the remote toward the target the gate already showed, and converges.

## .rework
clean: one jq expression in the compare step and its tests.

## .confidence
85%. a declastruct action outside CREATE / UPDATE / DESTROY / REPLACE / KEEP / OMIT would halt until named, which errs safe.

## .where
`src/practices/cicd-common/best-practice/.github/workflows/.declastruct.yml`, step `compare fresh plan to gate plan`; tests `[#842]` in `src/practices/cicd-common/workflows.declapract.integration.test.ts`.

## .verdict
open — a best-guess. amended after a peer review showed an action escalation passed under the class + slug key.
