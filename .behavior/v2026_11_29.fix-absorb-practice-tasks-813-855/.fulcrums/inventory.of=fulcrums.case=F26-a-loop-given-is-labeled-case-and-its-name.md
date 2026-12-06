# F26 — a loop-generated given is labeled `[case]` plus the name it iterates

## .the fork
the 5.3 mech-given-when-then review (i003, nitpick.1): five suites label a loop-generated `given` as ``[case] ${name}``, with no index.
- (a) number each, ``[case${index + 1}] ${name}``
- (b) keep ``[case] ${name}``, the form this repo's loop suites already use

## .taken
(b). the label is unique: each loop reads a closed list (the twin practices, the seams, the template history), and the interpolated name differs per entry, so `-t` selects one case by its name. the same form sits in 15+ suites on main (`livedb-wake-prepare`, `catch-cause-narrowed`, `test-kind-seam`, `autoprune-hooks`, `practiceTemplateImportsDeclared`, …). an index would also rename every snapshot key under these cases and tie each label to list order, so an insert renumbers the rest.

where a loop gave every case the SAME label (`dir-move-guard`, `[case1]` for each mover), that was a defect, fixed with the loop index.

## .rework
clean: one label per suite and a resnap.

## .confidence
85%: the howto asks for `[caseN]`; the extant suites read it as a unique case label, which the interpolated name supplies

## .where
`src/practices/tests-any/jest-integration-excludes…`, `jest-integration-prepare-repo…`, `jest-integration-config-guard…`, `src/jest.integration.seams.parity…`, `src/jestIntegrationConfigShippedHistory.parity…`

## .verdict
open
