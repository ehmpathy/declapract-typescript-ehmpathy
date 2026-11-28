# F2: role keys still bulk-sourced lenient, not dropped

## .the fork
- (a) one lenient bulk source over the merged manifest, then keyed strict sources for own keys
- (b) keyed sources for own keys only; role keys never enter the test env

## .taken
(a). a granted role key lands in `process.env` exactly as today, so no extant test that reads one changes behavior. the strict promise narrows; the injection set does not.

## .rework
clean: drop the bulk line to get (b).

## .confidence
85%. (b) is purer (a test env sees only what the repo declared), but it could break a repo whose tests read a role key it never declared — unknown count.

## .where
`src/practices/tests-node/best-practice/src/.test/useKeyrack.ts`

## .verdict
ruled: stands — the director approved the vision with F1, F2, F3 as guessed (seed S1).
