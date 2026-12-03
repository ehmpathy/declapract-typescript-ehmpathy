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
`src/utils/getOnePackagePrivacySignal.ts`; `src/practices/provision-github/bad-practices/implicit-package-privacy{,-unknowable}/package.json.declapract.ts`.

## .verdict
ruled 2026-11-30 by the director: the lean stands.

## .amendment
amended 2026-12-03; the director's read is owed. the public half of the lean conflicts with `rule.forbid.fail-open-publicity`, which names a practice write of `"private": false`, or any public value inferred from aught but the repo's own per-repo value, a blocker. the review at i003 r001 cited it, and the rule is right: a wrong private costs one line to open, a wrong public cannot be unseen.

so the practice writes only `true`, and only for a `cicd-service` repo with no public sign. a public sign (`publishConfig.access: public`, or `cicd-package`) no longer writes `false`; it flags the file for the owner's manual choice, as a repo with no signal does. the #814 #817 harm stays cured: no public package gets `true`.

rework: clean. one transformer and its two callers. to restore the inference is a revert of that transformer, plus a rule amendment.
