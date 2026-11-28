# F10: the gate reads each key entry exactly as rhachet does, no stricter and no looser

## .the fork
reviewers ask the gate to refuse odd entries keyrack accepts: a record with a non-string `key`, a keyless record such as `{ grade, reaches }`, an empty name.
- (a) mirror rhachet's `parseKeyEntry` branch for branch: a string is its own name; a record's string `key`, else its first field name; an empty record refuses
- (b) refuse more shapes than rhachet does

## .taken
(a). the gate's job is to pick, from what keyrack reads, the keys the repo owns. if it reads an entry differently from keyrack, the two disagree on which key the entry names: (b) would refuse a manifest keyrack accepts and halt a boot keyrack would allow. with (a), keyrack's own bulk source and the gate demand the same key for every shape, odd ones included. the table tests pin each shape; the reseed dream asks rhachet for an option that retires the mirror.

## .rework
clean: a stricter branch lands in `asKeyrackKeyNameFromEntry` alone.

## .confidence
88%. the open part is whether rhachet itself should refuse such entries; that is rhachet's call.

## .where
`src/practices/tests-node/best-practice/src/.test/useKeyrack.ts`, `asKeyrackKeyNameFromEntry`

## .verdict
open — for the director at the end.
