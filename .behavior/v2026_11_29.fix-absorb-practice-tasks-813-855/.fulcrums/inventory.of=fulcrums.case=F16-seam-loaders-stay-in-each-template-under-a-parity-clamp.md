# F16 — the seam loaders stay in each template under a parity clamp; a shared seams leaf ships as its own change

## .the fork
the i006 arch-defects review (item 5) found the excludes loader and the repo-prepare loader copied into four shipped templates (the integration config and the prepare file, in tests-node and tests-expo), kept equal by a parity test.
- (a) ship one `jest.integration.seams.ts` leaf now, with `getAllExcludes()` and `runRepoPrepare()`, import it from all four templates, and retire the parity test
- (b) keep the loaders in each template this release, clamp them equal from the practices' common ancestor, and ship the leaf as its own change

## .taken
(b). the leaf rewrites all four templates again, so every shipped-value list the addition guard reads (keys, ignore entries, owned hooks) gains a new revision, and each needs its walk and clamp. it also adds a fifth file every adopter receives and a fifth template the guard must cover (F15). the parity clamp sits in `src/`, beside the other cross-practice tests (declapract reads each entry at the root of `src/practices/` as a practice, so no file may sit there), so a drift between copies reddens before it ships.

## .rework
clean: the leaf is one new template per practice plus one import line in each of the four; no adopter seam file (`jest.integration.excludes.ts`, `jest.integration.prepare.repo.ts`) changes name or shape, so no repo's own file moves.

## .confidence
75%: a reader could weigh one shared file above the copy, since a fix to a loader still lands twice; the clamp makes the second edit loud, never silent

## .where
`src/jest.integration.seams.parity.declapract.integration.test.ts`; the four templates under `src/practices/tests-{node,expo}/best-practice/jest.integration.{config,prepare}.ts`; dream `.dream/v2026_12_03.followup.jest-integration-seams-leaf.md`

## .verdict
open
