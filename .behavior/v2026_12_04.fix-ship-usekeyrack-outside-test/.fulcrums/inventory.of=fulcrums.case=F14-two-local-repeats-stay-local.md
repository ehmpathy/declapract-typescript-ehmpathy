# F14 · the import-position finder and the `src/infra/useKeyrack.prep` path literal stay local

- fork: extract one shared module-specifier leaf and one path constant now · keep each local until a second caller needs it
- taken: keep local
  - the peer repoint utils read a different shape: `withGetDatabaseConnectionRepointed` and `withPgClientSslDeclared` read top-level import statements; none reads `require`, a dynamic `import()`, or a `jest.*` call
  - the path literal sits in five places that differ in kind: a transformer, a js config, two prepares, a predicate; a shared constant cannot reach a js template. the build config names no path, since `**/*.prep.ts` covers it by suffix
  - each place is tied by a clamp: the converge integration and the connection config clamp; the tsconfig clamp asserts the suffix line
  - `rule.prefer.wet-over-dry`: a second shape of the finder shows what the shared leaf must be
- rework: clean — extract the leaf when a second caller reads call positions
- confidence 82%
- where: `src/utils/asSourceWithUseKeyrackRepointed.ts`
- verdict: _awaits the commander's pr review_
