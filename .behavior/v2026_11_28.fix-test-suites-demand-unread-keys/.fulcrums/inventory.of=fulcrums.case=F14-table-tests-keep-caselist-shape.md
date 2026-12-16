# F14: the new table tests keep the file's bare `test()` caselist shape

## .the fork
a reviewer asks that the `getAllOwnKeyrackManifestPaths` and `getAllKeyrackKeyNamesForEnv` tables use given/when/then rather than `TEST_CASES` with bare `test()`.
- (a) keep the caselist shape
- (b) wrap each table entry in `given` / `when` / `then`

## .taken
(a). `rule.prefer.data-driven` (mechanic) prescribes exactly this shape for transformer unit tests: a `TEST_CASES` array, then `test(thisCase.description, ...)`. the same file's extant `isAwsAuthDeclared` table, on `main`, uses it. `rule.require.given-when-then` marks given/when/then as recommended, not required, for unit tests. (b) would make two shapes for one kind of table in one file.

## .rework
clean: a wrap per table, no change to the cases.

## .confidence
88%. the open part is whether the director prefers given/when/then everywhere, tables included.

## .where
`src/practices/tests-node/best-practice/src/.test/useKeyrack.ts.declapract.test.ts`

## .verdict
open — for the director at the end.
