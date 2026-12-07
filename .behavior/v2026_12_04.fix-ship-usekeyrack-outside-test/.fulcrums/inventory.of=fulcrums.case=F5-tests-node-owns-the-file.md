# F5 · `tests-node` owns the file; `persist-with-rds` only calls it

- fork: `tests-node` ships it · `persist-with-rds` ships it · `commands` ships it
- taken: `tests-node`
  - its jest prepares are the one caller every node usecase has
  - `persist-with-rds` sits only in `lambda-service-with-rds`, which extends `typescript-project`, so `tests-node` is always present beside it
  - one practice declares the file; two would race the same path
- rework: clean — move one template between practice dirs
- confidence 90%: an npm package also gets `src/infra/useKeyrack.prep.ts`, used only by its tests. that is harmless only while the build skips it: a source dir is compiled into a published `dist/`, so F8 excludes every `*.prep.ts`
- where: `src/practices/tests-node/best-practice/src/infra/useKeyrack.prep.ts`
