# F4: `isAwsAuthDeclared` keeps its hand-rolled yaml read; not moved to the `yaml` library this round

## .the fork
- (a) leave `isAwsAuthDeclared` on its line regex; the new own-key gate alone uses `yaml`
- (b) move `isAwsAuthDeclared` onto `yaml` too, so the template has one parse mechanism

## .taken
(a). (b) flips the verdict of a security gate: a flow-style `awsAccountId` record, today read as no account, would turn on strict mode and the metadata bar. a correct flip, but a behavior this wish did not come for. caught as `.dream/v2026_11_28.refactor.useKeyrack-one-yaml-parse.md`.

## .rework
clean: the three regex leaves sit in one file with their own table tests; a swap touches no caller.

## .confidence
85%. the new gate could not use the regex style (keyrack manifests nest `- key:` records), so the split is forced from this side; the open part is only whether the director wants (b) merged into this pr.

## .where
`src/practices/tests-node/best-practice/src/.test/useKeyrack.ts` — `isAwsAuthDeclared` and its leaves

## .verdict
open — for the director at the end.
