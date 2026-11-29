# F5 — the json report lands at `.temp/dpdm.cycles.json`

## .the fork
- (a) `.temp/dpdm.cycles.json` — `.temp` is in the git practice's ignore list
- (b) `.cache/`, also ignored
- (c) the os temp dir via `mktemp`

## .taken
(a). already ignored by the git practice (`src/practices/git/best-practice/.gitignore.declapract.ts`), visible to a human who wants to read it, and plain to pass as one flag. each run overwrites it.

## .rework
clean. one path in the command.

## .confidence
85%. a repo off the git practice would see the file as untracked.

## .where
`case=4`

## .verdict
open
