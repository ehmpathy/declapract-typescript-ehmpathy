# F5 — #814 #817: `private` comes from what the repo already says

## .the fork
- refuse for every npm-package with no `private` key, and name both values
- infer: a repo whose package is on the npm registry, or whose github visibility is public, gets `false`

## .taken
infer from local signals only: a `publishConfig.access: public`, or a use case whose practices include `cicd-package` (`context.projectPractices`, the input `defineExpectedNpmrcContents.ts:62` already reads; `declapract.use.yml` names only the `useCase`), means `false`. where no signal reads, refuse with a ConstraintError that names `"private": false` (keep public) and `"private": true` (make private). no network read at apply: a declapract check must stay deterministic offline. a service keeps the fail-closed `true`.

## .rework
clean: the inference sits in one transformer.

## .confidence
80%. low because the signal set is a guess at what each package repo carries.

## .where
`src/practices/provision-github/bad-practices/implicit-package-privacy/package.json.declapract.ts:105,118,126-131`.

## .verdict
ruled 2026-11-30 by the director: the lean stands.
