# F11 · the repoint reads `src/**/*.ts` importers only

- fork, raised by the repo-rules peer lane on execution (`rule.forbid.glob-not-catchall`): a `.js` or `.tsx` file under `src/` that imports a removed copy would keep a dead path
  - option a: widen the bad-practice to every source extension (a declaration per glob: `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`)
  - option b: keep `src/**/*.ts`, and name the bound
- taken: b
  - surveyed `ahbode/*` for `useKeyrack` one extension at a time: `src/**/*.js` 0 matches, `src/**/*.tsx` 0 matches. positive control: `provision/**/*.js` hits svc-jobs' `connection.config.js`, so the search reads `.js`
  - the one `.js` importer known, `provision/schema/connection.config.js`, sits outside `src/` and is a `persist-with-rds` `EQUALS` template, rewritten whole to `../../src/infra/useKeyrack.prep`
  - a dead import is not silent: the consumer's `tsc` or its first `require` fails loud, and names the path
- rework: clean — one more declaration file per extension, each a re-export of the same check and fix
- confidence 85%:
  - a react-native adopter could one day import it from a `.tsx`; none does today
- where: `src/practices/tests-node/bad-practices/usekeyrack-outside-src-infra/src/**/*.ts.declapract.ts`
- verdict: _awaits the commander's pr review_
