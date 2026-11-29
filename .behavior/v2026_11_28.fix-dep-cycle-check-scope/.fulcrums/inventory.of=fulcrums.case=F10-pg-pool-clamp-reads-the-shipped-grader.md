# F10 — the pg-pool clamp reads lint's shipped grader by its shipped path

## .the fork
peer review (arch-smell-scopeleaks nitpick.1) flagged persist-with-rds's test as a reach into lint's `best-practice/.dpdm/`.
- (a) read the shipped grader at the path the shipped command calls
- (b) route the read through a shared helper that resolves another practice's template by name

## .taken
(a). the grader is surface an adopter sees: it lands in every adopter repo, and `test:lint:cycles` calls it by that path. the clamp must run what an adopter runs; a relocation breaks the shipped command and this clamp together, which is the right failure.

## .rework
clean. a helper swap at one call site.

## .confidence
85%. a shared resolver would ease a future rename of the practice dirs.

## .where
`src/practices/persist-with-rds/pg-pool-patch.declapract.integration.test.ts` (`getOneShippedCycleCheck`)

## .verdict
open — for the director.
