# F14 — the globalSetup cure is a `jest.integration.prepare.repo.ts` seam

## .the fork
#821's refusal told a repo to wire its own setup into `jest.integration.prepare.ts`. that template is checked EQUALS and overwritten whole on each apply, so the wired setup lasted one upgrade, then stopped in silence.
- (a) a `.declapract.ts` on the prepare that keeps a repo-added call: a parse of the repo's edit, per upgrade
- (b) an optional `jest.integration.prepare.repo.ts` beside the prepare, which the prepare runs and the practice never writes; the same shape as the `jest.integration.excludes.ts` seam
- the name: `.repo` (the repo's own prepare) over `.local` (reads as local-vs-ci) and `.extra` (names no owner)

## .taken
(b), named `.repo`. one seam per addition is the extant pattern (F6); a seam needs no parse of a repo's edits, and its absent case is a no-op. it runs after keyrack, so a seed has the test-access creds, and before autoprune mints the run id. a non-function export refuses by name.

## .rework
clean: a rename of the seam file touches two prepare templates, one refusal string, and one test.

## .confidence
75%: the seam itself is the extant pattern; the name and the slot in the call order are best guesses

## .where
`src/practices/tests-{node,expo}/best-practice/jest.integration.prepare.ts`; `src/utils/genJestIntegrationConfigDeclaration.ts`; `src/practices/tests-any/jest-integration-prepare-repo.declapract.integration.test.ts`

## .verdict
open
