# F16 · the two single-template integration clamps stay at the practice root

- fork: collocate each beside its template inside `best-practice/` · keep each at the practice root
- taken: keep at the practice root
  - `rule.require.collocate-clamp-tests` splits by suffix: a `.declapract.test.ts` unit clamp collocates, because compile strips it; a `.declapract.integration.test.ts` clamp stays at the practice root, because compile does not strip it and a collocated one would ship as an EQUALS template to every adopter
  - both clamps are integration clamps (`connection-config-sources-keyrack…` and `tsconfig-build-excludes-usekeyrack…`), so the rule's own caveat places them at the root, each pointed back at its template by path
  - the extant `practiceTestFileLocation` clamp reddens on any integration test under `best-practice/`, so a collocated copy would fail a suite
- rework: clean — a move of two files and their snapshots, once the compile filter strips the integration suffix
- confidence 90%
- where: `src/practices/persist-with-rds/connection-config-sources-keyrack.declapract.integration.test.ts`, `src/practices/typescript-node/tsconfig-build-excludes-usekeyrack.declapract.integration.test.ts`
- verdict: _awaits the commander's pr review_
