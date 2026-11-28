# F11: each own manifest is parsed twice, with one error surface

## .the fork
a reviewer asks the walk to return parsed records, so the key read never parses again.
- (a) keep text as the shape the leaves pass: the walk parses each manifest for its extends; the key read parses it again
- (b) thread parsed `{ path, record }` values from the walk into the key read

## .taken
(a). the walk parses every manifest before any key read, so a bad yaml always refuses in the walk, with the same ConstraintError: one surface in practice. the second parse costs microseconds per boot. (b) widens the exported `getAllKeyrackKeyNamesForEnv` contract from text to a parsed record and reshapes its table tests. the consolidation is caught as the dream `v2026_11_28.refactor.useKeyrack-one-yaml-parse`, beside the hand-rolled read in `isAwsAuthDeclared` (F4).

## .rework
clean: the leaves are private to one template file, plus one exported transformer and its tests.

## .confidence
85%. the open part is whether the director wants the one-parse refactor in this pr.

## .where
`src/practices/tests-node/best-practice/src/.test/useKeyrack.ts`

## .verdict
open — for the director at the end.
