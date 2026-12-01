# F10 — #842: the replan subset check keys on the resource, not the resource + action

## .the fork
- key on class + slug + action: a gate `CREATE` that a partial apply left half-made returns as a fresh `UPDATE`, and halts; the failed-only rerun the vision promises does not converge for that resource
- key on class + slug: a fresh change to any resource the gate showed as changed may apply, whatever its action; a resource the gate showed as `KEEP` or `OMIT`, or never named, halts

## .taken, why
class + slug. the wish behind both plans is the same, so the gate already showed the reviewed target of each resource it named as changed; a fresh action on that resource moves the remote toward that same target. the halt still catches every resource the reviewer never saw change, which is the case #842 must refuse.

## .rework
clean: one jq key in the compare step and one test.

## .confidence
80%. low because a fresh `DESTROY` on a resource the gate showed as `CREATE` would also pass; it can only arise if the remote moved outside this run, and the wish still names that target.

## .where
`src/practices/cicd-common/best-practice/.github/workflows/.declastruct.yml`, step `compare fresh plan to gate plan`; tests `[#842]` in `src/practices/cicd-common/workflows.declapract.integration.test.ts`.

## .verdict
open — a best-guess.
