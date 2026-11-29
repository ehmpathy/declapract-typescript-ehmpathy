# F18 — a generated file in `src/` stays in the cycle check's scope

## .the fork
on svc-jobs (ahbode/svc-jobs#223), the scope fix clears 82 of 186 cycles. the other 104 run through `src/access/daos/.generated/queryFunctions.ts`, the file sql-code-generator writes at the path the persist-with-rds practice declares (`codegen.sql.types.yml`).
- (a) **in scope.** a loop through a generated file grades as own and fails the gate. the cure is the generator's output shape: ehmpathy/sql-code-generator#98 and ehmpathy/sql-dao-generator#64. svc-jobs stays red on 104 until both release and it regenerates
- (b) **carve out by path.** the grader lists a loop that touches a declared generated path (e.g. `**/.generated/**`) under `upstream`, named with its generator, not graded. svc-jobs goes green now
- (c) **carve out per repo** via a `.dpdmrc.yaml` exclude. refused: that is the shape `rule.forbid.dpdm-exclude-change` forbids, and it would also hide the hand-written half of each loop

## .taken
(a), lean only. the decision is the commander's.
- the wish binds it: "the check fails on a cycle in the repo's own source, as today". the generated file is committed in `src/`, built into the deployed artifact, and loaded in the repo's own process. it is own source, and it is graded today
- the line this pr draws is **where the loop runs**, not who typed the file. a dep cycle ships to the repo whether or not its gate is red; a generated cycle is one the repo ships, and can cure with a regeneration
- the hole in (b) is wide. `queryFunctions.ts` imports every query in the dao layer, so it is a hub. a carve-out of each loop that touches it exempts nearly every loop in the data layer, hand-written ones included, the moment one of them routes through the hub. the 104 are proof of that reach, not of 104 generator defects
- the cure already exists upstream (#98, #64), so (a) asks for a release, not a redesign

## .rework
clean. (b) is a grader change: a declared list of generated globs, a fourth section, its tests. no change to the command or the template. it can also ship later as its own pr if the generator releases slip.

## .confidence
75%. the doubt: (a) keeps svc-jobs red until two upstream releases land, and a crew blocked on another repo's queue is the same halt this wish set out to end. if the commander weighs the unblock above the hole, (b) with the carve-out bounded to loops whose own members are *all* generated files is the narrow form, and it would still fail on any hand-written file in the loop.

## .where
`src/practices/lint/best-practice/.dpdm/grade.cycles.cjs` (own vs dep sort) · `src/practices/persist-with-rds/best-practice/codegen.sql.types.yml` (the generated path)

## .verdict
open (lean stands; awaits the commander at review of #861)
