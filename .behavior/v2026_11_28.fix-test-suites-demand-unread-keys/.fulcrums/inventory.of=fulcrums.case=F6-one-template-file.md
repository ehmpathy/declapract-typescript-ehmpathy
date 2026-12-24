# F6: the own-key leaves stay inside the one `useKeyrack.ts` template

## .the fork
two peer reviewers (decomposition, scopeleaks) ask for one operation per file.
- (a) keep every leaf in `src/.test/useKeyrack.ts`, beside the orchestrator
- (b) split each leaf into its own file under `src/.test/`

## .taken
(a). `useKeyrack.ts` is an EQUALS template: declapract writes the whole file into each consumer. the file is the unit a consumer receives and the unit the practice versions. a split would add 8+ template files to every node consumer, each with its own EQUALS check, for leaves no consumer calls on its own. the file already contained private leaves (`isAwsAuthDeclared`, the aws export) before this change, so (a) follows the shape in place.

## .rework
clean: a later split moves functions into new template files and updates one import block; no caller outside the template.

## .confidence
85%. the open part is whether the director prefers per-file leaves in templates despite the consumer file count.

## .where
`src/practices/tests-node/best-practice/src/.test/useKeyrack.ts`

## .verdict
open — for the director at the end.
